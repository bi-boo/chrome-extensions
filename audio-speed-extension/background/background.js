/**
 * 后台服务工作者 - 处理插件的后台逻辑
 */

// 插件安装时的初始化
chrome.runtime.onInstalled.addListener(function() {
  console.log('Chrome插件已安装');
  
  // 仅在 key 不存在时写入默认值，避免更新时覆盖用户设置
  chrome.storage.sync.get(['enabled'], function(result) {
    const defaults = {};
    if (result.enabled === undefined) defaults.enabled = true;
    if (Object.keys(defaults).length > 0) {
      chrome.storage.sync.set(defaults);
    }
  });
});

// 监听来自content script或popup的消息
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
  if (request.action === 'getSettings') {
    // 获取设置
    chrome.storage.sync.get(['enabled', 'autoRun'], function(result) {
      sendResponse(result);
    });
    return true; // 保持消息通道开放
  }
});