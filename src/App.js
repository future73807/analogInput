import React, { useEffect, useState, useRef } from 'react'
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material'
import { Box, Typography, Paper, Button, TextField, Alert, Snackbar } from '@mui/material'
import KeyboardIcon from '@mui/icons-material/Keyboard'
import ContentPasteIcon from '@mui/icons-material/ContentPaste'
import ComputerIcon from '@mui/icons-material/Computer'

const THEME_DIC = {
  light: createTheme({
    palette: {
      mode: 'light',
      primary: {
        main: '#1976d2'
      },
      background: {
        default: '#f5f5f5'
      }
    },
    typography: {
      fontFamily: 'system-ui'
    }
  }),
  dark: createTheme({
    palette: {
      mode: 'dark',
      primary: {
        main: '#64b5f6'
      },
      background: {
        default: '#121212'
      }
    },
    typography: {
      fontFamily: 'system-ui'
    }
  })
}

export default function App () {
  const [theme, setTheme] = useState('light')
  const [clipboardText, setClipboardText] = useState('')
  const [inputText, setInputText] = useState('')
  const [loading, setLoading] = useState(false)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' })
  const snackbarRef = useRef(null)

  useEffect(() => {
    // 初始化主题
    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    setTheme(isDark ? 'dark' : 'light')

    // 监听主题变化
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
      setTheme(e.matches ? 'dark' : 'light')
    })

    // 读取剪贴板内容
    try {
      const text = window.services?.getClipboardText() || ''
      setClipboardText(text)
      setInputText(text)
    } catch (e) {
      console.error('读取剪贴板失败:', e)
      setClipboardText('')
    }

    // 监听插件进入事件
    window.utools.onPluginEnter(({ code, type, payload }) => {
      // 如果是快捷键触发 (alt+v)
      if (code === 'input' || type === 'hotkey') {
        // 读取剪贴板并直接输入
        const text = window.services?.getClipboardText() || ''
        if (text) {
          window.utools.hideMainWindow()
          setTimeout(() => {
            window.services?.typeString(text)
          }, 300)
        }
        return
      }

      // 如果有传入文本，使用传入的文本
      if (type === 'text' && payload) {
        setInputText(payload)
      } else {
        // 检查是否有待输入的文本
        const pending = window.services?.getFloatText()
        if (pending) {
          setInputText(pending)
        }
      }
    })

    // 监听插件退出事件
    window.utools.onPluginOut(() => {
      // 清理工作
    })
  }, [])

  // 处理键盘输入
  const handleTypeInput = async () => {
    if (!inputText || inputText.trim() === '') {
      setSnackbar({ open: true, message: '没有可输入的内容', severity: 'warning' })
      return
    }

    setLoading(true)

    try {
      // 先隐藏主窗口
      window.utools.hideMainWindow()

      // 等待窗口隐藏完成（远程桌面需要更长时间）
      await new Promise(resolve => setTimeout(resolve, 500))

      // 执行键盘输入
      const success = window.services?.typeString(inputText)

      if (success) {
        setSnackbar({ open: true, message: '输入成功', severity: 'success' })
      } else {
        setSnackbar({ open: true, message: '输入失败，请重试', severity: 'error' })
      }
    } catch (e) {
      console.error('输入失败:', e)
      setSnackbar({ open: true, message: '输入失败: ' + e.message, severity: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // 复制到剪贴板
  const handleCopy = () => {
    if (inputText) {
      window.utools.copyText(inputText)
      setSnackbar({ open: true, message: '已复制到剪贴板', severity: 'success' })
    }
  }

  // 远程桌面模式 - 显示悬浮球
  const handleRemoteDesktop = () => {
    if (!inputText || inputText.trim() === '') {
      setSnackbar({ open: true, message: '没有可输入的内容', severity: 'warning' })
      return
    }

    // 调用 preload 显示悬浮球
    window.services?.showFloatBall(inputText)
    setSnackbar({ open: true, message: '悬浮球已显示，点击目标输入框后点击悬浮球输入', severity: 'info' })
  }

  return (
    <ThemeProvider theme={THEME_DIC[theme]}>
      <CssBaseline />
      <Box
        sx={{
          width: '100%',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          p: 2,
          bgcolor: 'background.default'
        }}
      >
        {/* 标题 */}
        <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <KeyboardIcon color="primary" sx={{ fontSize: 28 }} />
          <Typography variant="h6" fontWeight="bold">
            键盘粘贴
          </Typography>
        </Box>

        {/* 说明 */}
        <Alert severity="info" sx={{ mb: 2 }}>
          通过模拟键盘输入，解决部分应用禁止 Ctrl+V 粘贴的限制
        </Alert>

        {/* 剪贴板内容预览 */}
        <Paper sx={{ p: 2, mb: 2, flex: 1, overflow: 'auto' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
            <ContentPasteIcon fontSize="small" color="action" />
            <Typography variant="subtitle2" color="text.secondary">
              剪贴板内容预览
            </Typography>
          </Box>
          <TextField
            fullWidth
            multiline
            rows={6}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="剪贴板为空，请先复制要粘贴的内容"
            variant="outlined"
            size="small"
            sx={{ fontFamily: 'monospace' }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
            字符数: {inputText.length}
          </Typography>
        </Paper>

        {/* 操作按钮 */}
        <Box sx={{ display: 'flex', gap: 1, flex: 'none' }}>
          <Button
            variant="contained"
            startIcon={<KeyboardIcon />}
            onClick={handleTypeInput}
            disabled={loading || !inputText}
            sx={{ flex: 1, py: 1.5 }}
          >
            {loading ? '输入中...' : '开始输入'}
          </Button>
          <Button
            variant="outlined"
            onClick={handleCopy}
            disabled={!inputText}
            sx={{ flex: 1, py: 1.5 }}
          >
            复制
          </Button>
          <Button
            variant="outlined"
            startIcon={<ComputerIcon />}
            onClick={handleRemoteDesktop}
            disabled={!inputText}
            sx={{ flex: 1, py: 1.5 }}
          >
            悬浮球
          </Button>
        </Box>

        {/* 提示信息 */}
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
          "开始输入"：直接输入 | "悬浮球"：显示悬浮球，点击后输入
        </Typography>

        {/* 消息提示 */}
        <Snackbar
          ref={snackbarRef}
          open={snackbar.open}
          autoHideDuration={3000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            onClose={() => setSnackbar({ ...snackbar, open: false })}
            severity={snackbar.severity}
            variant="filled"
          >
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </ThemeProvider>
  )
}
