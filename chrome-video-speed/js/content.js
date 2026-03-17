/**
 * 视频倍速控制扩展 - 主入口文件
 * 模块化架构，支持多网站适配
 * @version 3.1.0
 */

console.log('视频倍速控制扩展已加载 - 模块化版本 v3.1.1');

// 全局管理器实例
let videoControlManager = null;

/**
 * 初始化模块化视频控制系统
 */
function initializeVideoControl() {
  try {
    console.log('开始初始化视频控制管理器');
    
    // 检查所有必需的类是否已加载
    if (typeof VideoController === 'undefined' || 
        typeof SiteAdapter === 'undefined' || 
        typeof VideoControlManager === 'undefined') {
      throw new Error('核心模块未正确加载');
    }
    
    // 创建管理器实例
    videoControlManager = new VideoControlManager();
    
    // 注册网站适配器
    if (typeof BilibiliAdapter !== 'undefined') {
      videoControlManager.registerAdapter(new BilibiliAdapter());
    }
    if (typeof YouTubeAdapter !== 'undefined') {
      videoControlManager.registerAdapter(new YouTubeAdapter());
    }
    if (typeof XiaohongshuAdapter !== 'undefined') {
      videoControlManager.registerAdapter(new XiaohongshuAdapter());
    }
    if (typeof TwitterAdapter !== 'undefined') {
      videoControlManager.registerAdapter(new TwitterAdapter());
    }

    // 初始化管理器
    videoControlManager.initialize();
    
    console.log('视频控制系统初始化完成');
    
    // 添加调试接口到全局
    window.videoControlDebug = () => {
      if (videoControlManager) {
        videoControlManager.debug();
      }
    };
    
  } catch (error) {
    console.error('视频控制系统初始化失败:', error);
    // 如果模块化加载失败，回退到简单模式
    initializeFallbackMode();
  }
}

/**
 * 回退模式初始化
 * 当模块化加载失败时使用的简化版本，保持原有核心功能
 */
function initializeFallbackMode() {
  console.log('启动回退模式 - 保持原有功能的简化版视频控制');
  
  // 简化的视频控制逻辑
  let video = null;
  let currentRate = 10;
  let lastRate = 20; // 默认切换目标：2.0x
  let isActive = true;
  let tipTimer = null;
  
  const MIN_RATE = 2; // 0.2x
  const MAX_RATE = 80; // 8.0x
  
  // 创建提示元素
  const tip = document.createElement('div');
  tip.style.cssText = `
    position: fixed !important;
    left: 50% !important;
    top: 50% !important;
    transform: translate(-50%, -50%) !important;
    background: rgba(0, 0, 0, 0.85) !important;
    color: #fff !important;
    padding: 12px 24px !important;
    border-radius: 8px !important;
    font-size: 16px !important;
    z-index: 2147483647 !important;
    opacity: 0 !important;
    transition: opacity 0.3s ease !important;
    pointer-events: none !important;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
  `;
  document.body.appendChild(tip);
  
  // 显示提示
  function showTip(text) {
    const rate = parseFloat(text.match(/([\d.]+)x/)?.[1] || '1.0');
    let color = '#fff';
    if (rate < 1) color = '#87CEEB';
    else if (rate > 2) color = '#FFB6C1';
    
    tip.style.color = color;
    tip.textContent = text;
    tip.style.opacity = '1';
    
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => {
      tip.style.opacity = '0';
    }, 1500);
  }
  
  // 查找视频元素
  function findVideo() {
    return document.querySelector('video');
  }
  
  // 智能步长计算
  function getStep(rate10, isIncreasing = true) {
    const real = rate10 / 10;
    
    if (isIncreasing) {
      if (real < 1) return 1;
      if (real < 3) return 2;
      if (real < 5) return 5;
      return 10;
    } else {
      if (real <= 1) return 1;
      if (real <= 3) return 2;
      if (real <= 5) return 5;
      return 10;
    }
  }
  
  // 设置播放速度
  function setSpeed(rate10) {
    video = findVideo();
    if (video) {
      const realRate = rate10 / 10;
      video.playbackRate = realRate;
      currentRate = rate10;
      showTip(`播放速度: ${realRate.toFixed(1)}x`);
    }
  }
  
  // 减速功能
  function decreaseSpeed() {
    video = findVideo();
    if (!video) return;
    
    currentRate = Math.round(10 * video.playbackRate);
    const step = getStep(currentRate, false);
    let newRate = currentRate - step;
    
    if (currentRate > 30 && newRate < 30) newRate = 30;
    if (currentRate > 10 && newRate < 10) newRate = 10;
    
    newRate = Math.max(newRate, MIN_RATE);
    setSpeed(newRate);
    lastRate = newRate;
  }
  
  // 加速功能
  function increaseSpeed() {
    video = findVideo();
    if (!video) return;
    
    currentRate = Math.round(10 * video.playbackRate);
    const step = getStep(currentRate, true);
    let newRate = currentRate + step;
    
    if (currentRate < 10 && newRate > 10) newRate = 10;
    if (currentRate < 30 && newRate > 30) newRate = 30;
    
    newRate = Math.min(newRate, MAX_RATE);
    setSpeed(newRate);
    lastRate = newRate;
  }
  
  // 切换速度
  function toggleSpeed() {
    video = findVideo();
    if (!video) return;
    
    const newRate = video.playbackRate === 1.0 ? lastRate : 10;
    setSpeed(newRate);
  }
  
  // 键盘事件处理
  document.addEventListener('keydown', (e) => {
    if (!isActive || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    
    let handled = false;
    switch (e.code) {
      case 'KeyX':
        e.preventDefault();
        decreaseSpeed();
        handled = true;
        break;
      case 'KeyC':
        e.preventDefault();
        increaseSpeed();
        handled = true;
        break;
      case 'KeyZ':
        e.preventDefault();
        toggleSpeed();
        handled = true;
        break;
    }
    
    if (handled) {
      e.stopPropagation();
    }
  }, true);
  
  // 输入框焦点处理
  document.addEventListener('focusin', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      isActive = false;
    }
  });
  
  document.addEventListener('focusout', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      isActive = true;
    }
  });
  
  // 定期同步播放速度（保持与原有实现一致）
  setInterval(() => {
    if (video) {
      const expectedSpeed = currentRate / 10;
      if (Math.abs(video.playbackRate - expectedSpeed) > 0.01) {
        video.playbackRate = expectedSpeed;
      }
    }
  }, 600);
  
  console.log('回退模式已启动，保持原有核心功能');
}

// 启动系统 - 确保在适当的时机初始化
function startSystem() {
  // 延迟启动，确保所有模块都已加载
  setTimeout(() => {
    initializeVideoControl();
  }, 500);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startSystem);
} else {
  startSystem();
}

// 监听来自 background.js 的扩展快捷键消息（统一入口，避免重复注册）
if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((message) => {
    const controller = videoControlManager && videoControlManager.getVideoController();
    if (!controller) return;

    switch (message.action) {
      case 'decrease-speed': controller.decreaseSpeed(); break;
      case 'increase-speed': controller.increaseSpeed(); break;
      case 'toggle-speed':   controller.toggleSpeed();   break;
      case 'reset-speed':    controller.resetSpeed();    break;
    }
  });
}

// 调试信息
console.log('模块化视频倍速控制扩展加载完成');
console.log('使用 videoControlDebug() 查看系统状态');