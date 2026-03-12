/**
 * preload.js
 * - 运行于 Electron 预加载环境（preload），可使用：Node.js API、Electron 渲染进程 API、Web API、第三方 Node.js 模块
 * - 通过 window.services 向前端 UI 暴露封装后的服务接口
 *
 * 功能：解决禁止粘贴的限制
 * 原理：通过模拟键盘输入（与输入法原理类似），逐字输入剪贴板内容
 */

const { clipboard, ipcRenderer } = require('electron')

// 存储悬浮窗口引用
let floatWindow = null

// 存储要输入的文本
let floatInputText = ''

// 监听悬浮球发来的输入请求
ipcRenderer.on('float-input', (event, text) => {
  doInput(text)
})

// 执行输入
function doInput(text) {
  if (text) {
    // 执行键盘输入
    window.utools.hideMainWindowTypeString(text)
    // 关闭悬浮球
    if (floatWindow && !floatWindow.isDestroyed()) {
      floatWindow.close()
    }
  }
}

// 触发输入（供快捷键使用）
function triggerInput() {
  if (floatInputText) {
    doInput(floatInputText)
  }
}

window.services = {
  /**
   * 获取剪贴板文本内容
   */
  getClipboardText: () => {
    try {
      const text = clipboard.readText()
      return text || ''
    } catch (e) {
      console.error('读取剪贴板失败:', e)
      return ''
    }
  },

  /**
   * 通过模拟键盘输入文本
   */
  typeString: (text) => {
    try {
      if (!text || text.length === 0) {
        return false
      }
      return window.utools.hideMainWindowTypeString(text)
    } catch (e) {
      console.error('模拟键盘输入失败:', e)
      return false
    }
  },

  /**
   * 远程桌面模式 - 创建悬浮球
   */
  showFloatBall: (text, onInputDone) => {
    // 如果已有悬浮窗口，先关闭
    if (floatWindow && !floatWindow.isDestroyed()) {
      floatWindow.close()
    }

    // 隐藏主窗口
    window.utools.hideMainWindow()

    // 存储文本
    floatInputText = text

    // 对文本进行 URL 编码
    const encodedText = encodeURIComponent(text)

    // 创建悬浮窗口
    floatWindow = window.utools.createBrowserWindow(
      'float.html?text=' + encodedText,
      {
        width: 56,
        height: 56,
        x: 100,
        y: 100,
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        movable: true,
        closeable: true,
        show: false,
        focusable: false
      },
      () => {
        floatWindow.show()
        // 持续移除焦点，保持窗口可见但不失焦其他应用
        const blurInterval = setInterval(() => {
          if (floatWindow && !floatWindow.isDestroyed()) {
            floatWindow.blur()
          } else {
            clearInterval(blurInterval)
          }
        }, 500)
      }
    )

    // 监听悬浮窗口关闭
    floatWindow.on('closed', () => {
      floatWindow = null
      floatInputText = ''
    })

    // 存储回调
    window._floatCallback = onInputDone
  },

  /**
   * 触发输入（快捷键用）
   */
  triggerInput: () => {
    triggerInput()
  },

  /**
   * 获取悬浮球要输入的文本
   */
  getFloatText: () => floatInputText,

  /**
   * 关闭悬浮球
   */
  closeFloatBall: () => {
    if (floatWindow && !floatWindow.isDestroyed()) {
      floatWindow.close()
    }
    floatWindow = null
    floatInputText = ''
  }
}
