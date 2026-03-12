/**
 * float_preload.js
 * - 悬浮窗口的预加载脚本
 */

const { ipcRenderer } = require('electron')

// 存储要输入的文本
let inputText = ''

// 监听主窗口发来的文本
ipcRenderer.on('set-text', (event, text) => {
  inputText = text
})

// 点击按钮开始输入
window.startInput = async () => {
  if (!inputText) {
    return false
  }

  // 执行键盘输入
  const success = window.utools.hideMainWindowTypeString(inputText)

  // 通知主窗口输入完成
  ipcRenderer.sendToParent('input-done', success)

  return success
}
