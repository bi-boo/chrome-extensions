/**
 * YouTube视频控制适配器
 * 专门处理YouTube的视频播放控制逻辑
 * @version 3.1.0
 */

class YouTubeAdapter extends SiteAdapter {
  constructor() {
    super('YouTube');
    
    // YouTube特定配置
    this.config = {
      videoSelectors: [
        'video',
        '.html5-video-player video',
        '#movie_player video'
      ],
      playerContainers: [
        '.html5-video-player',
        '#movie_player',
        '.ytp-player-content'
      ],
      inputSelectors: [
        '#contenteditable-root',
        '.yt-uix-form-input-textarea',
        '#search',
        'input[id="search"]',
        '.ytd-searchbox input'
      ],
      wideScreenSelector: '.ytp-size-button',
      speedDisplaySelector: '.ytp-settings-menu'
    };
    
    // YouTube特有的状态
    this.speedSyncInterval = null;
    this.lastKnownUrl = location.href;
  }

  /**
   * 检测是否为YouTube
   * @returns {boolean} 是否匹配YouTube
   */
  isMatch() {
    return location.hostname.includes('youtube.com');
  }

  /**
   * YouTube特有的速度同步逻辑
   * YouTube的速度控制比较复杂，需要特殊处理
   */
  syncSpeedDisplay() {
    // YouTube主要通过video元素的playbackRate属性控制速度
    if (this.videoController && this.videoController.video && this.videoController.video.playbackRate) {
      const newRate = Math.round(this.videoController.video.playbackRate * 10);
      if (newRate !== this.videoController.currentRate && 
          newRate >= this.videoController.MIN_RATE && 
          newRate <= this.videoController.MAX_RATE) {
        this.videoController.currentRate = newRate;
      }
    }
  }

  /**
   * YouTube特有的播放器容器查找逻辑
   * @returns {HTMLElement|null} 播放器容器
   */
  findPlayerContainer() {
    // YouTube的播放器结构比较固定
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
        // YouTube播放器容器通常包含这些类名或ID
        if (parent.classList.contains('html5-video-player') ||
            parent.classList.contains('ytp-player-content') ||
            parent.id === 'movie_player') {
          return parent;
        }
        parent = parent.parentElement;
      }
    }
    
    return null;
  }

  /**
   * YouTube特有的视频元素查找逻辑
   * @returns {HTMLVideoElement|null} 视频元素
   */
  findVideoElement() {
    // YouTube通常只有一个主要的视频元素
    for (const selector of this.config.videoSelectors) {
      const video = document.querySelector(selector);
      if (video) {
        // 确保这是主视频，而不是广告或其他视频
        const rect = video.getBoundingClientRect();
        if (rect.width > 200 && rect.height > 100) {
          return video;
        }
      }
    }
    
    return null;
  }

  /**
   * YouTube特有的焦点处理
   * 包含YouTube特有的搜索框和评论输入框
   */
  setupFocusHandlers() {
    // 调用父类方法
    super.setupFocusHandlers();
    
    // YouTube特有的输入框处理
    const ytInputs = document.querySelectorAll(
      '#contenteditable-root, .ytd-searchbox input, #chat-input, .yt-live-chat-text-input-field'
    );
    
    ytInputs.forEach(input => {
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
   * YouTube特有的宽屏切换
   */
  toggleWideScreen() {
    // YouTube的宽屏按钮选择器
    const selectors = [
      '.ytp-size-button',
      '.ytp-fullscreen-button',
      'button[data-title-no-tooltip="剧场模式"]',
      'button[data-title-no-tooltip="Theater mode"]'
    ];
    
    for (const selector of selectors) {
      const button = document.querySelector(selector);
      if (button) {
        button.click();
        return;
      }
    }
  }

  /**
   * YouTube特有的初始化逻辑
   */
  initialize() {
    console.log('YouTube视频控制适配器已初始化');
    
    // 调用父类初始化
    super.initialize();
    
    // YouTube特有的初始化逻辑
    this.initYouTubeSpecific();
    
    // 监听YouTube页面变化（YouTube是SPA应用）
    this.observeYouTubePageChanges();
  }

  /**
   * YouTube特有的初始化逻辑
   */
  initYouTubeSpecific() {
    // 等待YouTube播放器加载完成
    const waitForPlayer = () => {
      const video = this.findVideoElement();
      if (video) {
        if (this.videoController) {
          this.videoController.setVideoElement(video);
        }
        
        // 设置YouTube特有的速度同步
        this.startYouTubeSpeedSync();
        
        // 监听YouTube播放器事件
        this.setupYouTubePlayerEvents(video);
      } else {
        // 如果还没找到视频，继续等待
        setTimeout(waitForPlayer, 500);
      }
    };
    
    waitForPlayer();
  }

  /**
   * 设置YouTube播放器事件监听
   * @param {HTMLVideoElement} video - 视频元素
   */
  setupYouTubePlayerEvents(video) {
    // 监听视频加载事件
    video.addEventListener('loadstart', () => {
      console.log('YouTube视频开始加载');
      // 重新设置视频元素
      if (this.videoController) {
        this.videoController.setVideoElement(video);
      }
    });
    
    // 监听播放速度变化
    video.addEventListener('ratechange', () => {
      if (this.videoController) {
        const newRate = Math.round(video.playbackRate * 10);
        this.videoController.currentRate = newRate;
      }
    });
  }

  /**
   * 启动YouTube特有的速度同步
   */
  startYouTubeSpeedSync() {
    // 清除之前的定时器
    if (this.speedSyncInterval) {
      clearInterval(this.speedSyncInterval);
    }
    
    // YouTube的速度同步频率可以低一些，因为YouTube的API比较稳定
    this.speedSyncInterval = setInterval(() => {
      this.syncSpeedDisplay();
    }, 1000); // 每秒同步一次
  }

  /**
   * 监听YouTube页面变化
   * YouTube是单页应用，需要监听路由变化
   */
  observeYouTubePageChanges() {
    // 监听URL变化（YouTube的路由变化）
    const checkUrlChange = () => {
      if (location.href !== this.lastKnownUrl) {
        this.lastKnownUrl = location.href;
        console.log('YouTube页面已切换，重新初始化');
        
        // 延迟重新初始化，等待新页面加载
        setTimeout(() => {
          this.handlePageChange();
          this.initYouTubeSpecific();
        }, 1500); // YouTube需要更长的加载时间
      }
    };
    
    // 每秒检查一次URL变化
    setInterval(checkUrlChange, 1000);
    
    // 监听YouTube特有的页面变化事件
    window.addEventListener('yt-navigate-finish', () => {
      console.log('YouTube导航完成');
      setTimeout(() => {
        this.handlePageChange();
        this.initYouTubeSpecific();
      }, 1000);
    });
    
    // 监听DOM变化
    const observer = new MutationObserver((mutations) => {
      let shouldUpdate = false;
      
      mutations.forEach((mutation) => {
        // 检查是否有新的视频元素或播放器容器添加
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.tagName === 'VIDEO' || 
                  (node.querySelector && node.querySelector('video')) ||
                  (node.classList && (node.classList.contains('html5-video-player') ||
                                    node.id === 'movie_player'))) {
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
        }, 800);
      }
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * 处理YouTube页面变化
   */
  handlePageChange() {
    super.handlePageChange();
    
    // 重新启动YouTube特有的速度同步
    this.startYouTubeSpeedSync();
  }

  /**
   * YouTube特有的提示元素附加逻辑
   * @param {HTMLElement} tipElement - 提示元素
   */
  attachTipToPlayer(tipElement) {
    if (tipElement.parentElement) return;
    
    // YouTube播放器有特定的结构，需要特殊处理
    const player = document.querySelector('#movie_player') || 
                  document.querySelector('.html5-video-player');
    
    if (player) {
      try {
        // 确保播放器容器有相对定位
        if (getComputedStyle(player).position === 'static') {
          player.style.position = 'relative';
        }
        
        // YouTube的提示需要特殊的z-index
        tipElement.style.zIndex = '2147483647';
        player.appendChild(tipElement);
      } catch (e) {
        console.log('无法附加tip到YouTube播放器容器，使用默认方式');
        super.attachTipToPlayer(tipElement);
      }
    } else {
      super.attachTipToPlayer(tipElement);
    }
  }

  /**
   * 销毁YouTube适配器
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
  module.exports = YouTubeAdapter;
} else {
  window.YouTubeAdapter = YouTubeAdapter;
}