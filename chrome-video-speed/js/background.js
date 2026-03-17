// 插件安装或更新时触发
chrome.runtime.onInstalled.addListener(() => {
  console.log('视频快捷倍速扩展已安装或更新');
});

// 监听快捷键命令
chrome.commands.onCommand.addListener((command) => {
  // 向当前活动标签页发送消息
  chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
    if (tabs[0]) {
      // 根据不同的命令发送对应的消息
      if (command === 'decrease-speed') {
        chrome.tabs.sendMessage(tabs[0].id, {action: 'decrease-speed'});
      } else if (command === 'increase-speed') {
        chrome.tabs.sendMessage(tabs[0].id, {action: 'increase-speed'});
      } else if (command === 'toggle-speed') {
        chrome.tabs.sendMessage(tabs[0].id, {action: 'toggle-speed'});
      }
    }
  });
});

