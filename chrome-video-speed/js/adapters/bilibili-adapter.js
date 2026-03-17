/**
 * B站视频控制适配器
 * 专门处理B站的视频播放控制逻辑
 * @version 3.1.0
 */

class BilibiliAdapter extends SiteAdapter {
  constructor() {
    super('B站');
    
    // B站特定配置
    this.config = {
      videoSelectors: [
        'video',
        '.bilibili-player-video video',
        '#player_module video',
        '.bpx-player-video-wrap video',
        'bwp-video'
      ],
      playerContainers: [
        '.bpx-player-container',
        '.bilibili-player-video'
      ],
      inputSelectors: [
        '.reply-box-textarea',
        '.bpx-player-dm-input',
        '.nav-search-input'
      ],
      wideScreenSelector: '.bpx-player-ctrl-wide',
      speedDisplaySelector: '.bpx-player-ctrl-playbackrate-result'
    };
    
    // B站特有的状态
    this.speedSyncInterval = null;
  }

  /**
   * 检测是否为B站
   * @returns {boolean} 是否匹配B站
   */
  isMatch() {
    return location.hostname.includes('bilibili.com');
  }

  /**
   * B站特有的速度同步逻辑
   * 监听B站原生速度控制变化
   */
  syncSpeedDisplay() {
    const rateDisplay = document.querySelector(this.config.speedDisplaySelector);
    if (rateDisplay && this.videoController && this.videoController.video) {
      const displayText = rateDisplay.textContent.replace('x', '');
      const val = parseFloat(displayText);
      if (!isNaN(val)) {
        const newRate = Math.round(val * 10);
        if (newRate !== this.videoController.currentRate) {
          this.videoController.currentRate = newRate;
        }
      }
    }
    
    // 调用父类的默认同步逻辑作为备用
    super.syncSpeedDisplay();
  }

  /**
   * B站特有的播放器容器查找逻辑
   * @returns {HTMLElement|null} 播放器容器
   */
  findPlayerContainer() {
    // 优先查找B站特有的播放器容器
    for (const selector of this.config.playerContainers) {
      const container = document.querySelector(selector);
      if (container) {
        return container;
      }
    }
    
    // 如果没找到，尝试通过视频元素查找
    const video = this.findVideoElement();
    if (video) {
      let parent = video.parentElement;
      while (parent && parent !== document.body) {
        // B站播放器容器通常包含这些类名
        if (parent.classList.contains('bpx-player-container') ||
            parent.classList.contains('bilibili-player-video') ||
            parent.classList.contains('player-wrap')) {
          return parent;
        }
        parent = parent.parentElement;
      }
    }
    
    return null;
  }

  /**
   * B站特有的视频元素查找逻辑
   * @returns {HTMLVideoElement|null} 视频元素
   */
  findVideoElement() {
    // B站可能有多个video元素，需要找到正在播放的那个
    const videos = [];
    
    for (const selector of this.config.videoSelectors) {
      const elements = document.querySelectorAll(selector);
      videos.push(...elements);
    }
    
    // 优先返回有src或正在播放的视频
    for (const video of videos) {
      if (video.src || video.currentTime > 0 || !video.paused) {
        return video;
      }
    }
    
    // 如果都没有，返回第一个可见的视频元素
    for (const video of videos) {
      const rect = video.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return video;
      }
    }
    
    // 最后返回第一个找到的视频元素
    return videos[0] || null;
  }

  /**
   * B站特有的焦点处理
   * 包含B站特有的输入框和弹幕输入框
   */
  setupFocusHandlers() {
    // 调用父类方法
    super.setupFocusHandlers();
    
    // B站特有的弹幕输入框处理
    const dmInputs = document.querySelectorAll('.bpx-player-dm-input, .bilibili-player-video-danmaku-input');
    dmInputs.forEach(input => {
      if (input && !input.hasAttribute('data-speed-handler')) {
        input.setAttribute('data-speed-handler', 'true');
        input.addEventListener('focus', () => {
          if (this.videoController) {
            this.videoController.setActive(false);
          }
        });
        input.addEventListener('blur', () => {
          if (this.videoController) {
            this.videoController.setActive(true);
          }
        });
      }
    });
  }

  /**
   * B站特有的宽屏切换
   */
  toggleWideScreen() {
    // 尝试多个可能的宽屏按钮选择器
    const selectors = [
      '.bpx-player-ctrl-wide',
      '.bilibili-player-video-btn-widescreen',
      '.bpx-player-ctrl-btn[data-text="宽屏模式"]'
    ];
    
    for (const selector of selectors) {
      const wideBtn = document.querySelector(selector);
      if (wideBtn) {
        wideBtn.click();
        return;
      }
    }
  }

  /**
   * B站特有的初始化逻辑
   */
  initialize() {
    console.log('B站视频控制适配器已初始化');
    
    // 调用父类初始化
    super.initialize();
    
    // B站特有的初始化逻辑
    this.initBilibiliSpecific();
    
    // 监听B站页面变化（B站是SPA应用）
    this.observeBilibiliPageChanges();
  }

  /**
   * B站特有的初始化逻辑
   */
  initBilibiliSpecific() {
    // 等待B站播放器加载完成
    const waitForPlayer = () => {
      const video = this.findVideoElement();
      if (video) {
        if (this.videoController) {
          this.videoController.setVideoElement(video);
        }
        
        // 设置B站特有的速度同步
        this.startBilibiliSpeedSync();
      } else {
        // 如果还没找到视频，继续等待
        setTimeout(waitForPlayer, 500);
      }
    };
    
    waitForPlayer();
  }

  /**
   * 启动B站特有的速度同步
   */
  startBilibiliSpeedSync() {
    // 清除之前的定时器
    if (this.speedSyncInterval) {
      clearInterval(this.speedSyncInterval);
    }
    
    // B站需要更频繁的同步，因为用户可能通过原生控件改变速度
    this.speedSyncInterval = setInterval(() => {
      this.syncSpeedDisplay();
    }, 2000); // 每2秒同步一次
  }

  /**
   * 监听B站页面变化
   * B站是单页应用，需要监听路由变化
   */
  observeBilibiliPageChanges() {
    // 监听URL变化
    let currentUrl = location.href;
    const checkUrlChange = () => {
      if (location.href !== currentUrl) {
        currentUrl = location.href;
        console.log('B站页面已切换，重新初始化');
        
        // 延迟重新初始化，等待新页面加载
        setTimeout(() => {
          this.handlePageChange();
          this.initBilibiliSpecific();
        }, 1000);
      }
    };
    
    // 每秒检查一次URL变化
    setInterval(checkUrlChange, 1000);
    
    // 监听DOM变化
    const observer = new MutationObserver((mutations) => {
      let shouldUpdate = false;
      
      mutations.forEach((mutation) => {
        // 检查是否有新的视频元素或播放器容器添加
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.tagName === 'VIDEO' || 
                  node.querySelector && node.querySelector('video') ||
                  node.classList && (node.classList.contains('bpx-player-container') ||
                                   node.classList.contains('bilibili-player-video'))) {
                shouldUpdate = true;
              }
            }
          });
        }
      });
      
      if (shouldUpdate) {
        // 延迟更新，避免频繁触发
        setTimeout(() => {
          this.handlePageChange();
        }, 500);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * 处理B站页面变化
   */
  handlePageChange() {
    super.handlePageChange();
    
    // 重新启动B站特有的速度同步
    this.startBilibiliSpeedSync();
  }

  /**
   * 销毁B站适配器
   */
  destroy() {
    if (this.speedSyncInterval) {
      clearInterval(this.speedSyncInterval);
      this.speedSyncInterval = null;
    }
    
    super.destroy();
  }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = BilibiliAdapter;
} else {
  window.BilibiliAdapter = BilibiliAdapter;
}