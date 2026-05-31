/**
 * 网站适配器基类
 * 定义各个网站需要实现的通用接口
 * @version 3.1.0
 */

class SiteAdapter {
  constructor(name) {
    this.name = name;
    this.videoController = null;
    this.config = {
      videoSelectors: ['video'],
      playerContainers: ['video'],
      inputSelectors: ['input[type="text"]', 'textarea'],
      wideScreenSelector: null,
      speedDisplaySelector: null
    };
  }

  /**
   * 设置视频控制器
   * @param {VideoController} controller - 视频控制器实例
   */
  setVideoController(controller) {
    this.videoController = controller;
  }

  /**
   * 获取网站配置
   * @returns {Object} 网站配置对象
   */
  getConfig() {
    return this.config;
  }

  /**
   * 检测是否匹配当前网站
   * @returns {boolean} 是否匹配
   */
  isMatch() {
    // 子类需要实现此方法
    throw new Error('isMatch 方法需要在子类中实现');
  }

  /**
   * 查找视频元素
   * @returns {HTMLVideoElement|null} 视频元素
   */
  findVideoElement() {
    for (const selector of this.config.videoSelectors) {
      const videoElement = document.querySelector(selector);
      if (videoElement) {
        return videoElement;
      }
    }
    return null;
  }

  /**
   * 查找播放器容器
   * @returns {HTMLElement|null} 播放器容器元素
   */
  findPlayerContainer() {
    for (const selector of this.config.playerContainers) {
      const container = document.querySelector(selector);
      if (container) {
        return container;
      }
    }
    return null;
  }

  /**
   * 设置输入框焦点处理
   */
  setupFocusHandlers() {
    const inputs = [
      ...this.config.inputSelectors.map(sel => document.querySelector(sel)).filter(Boolean),
      ...document.querySelectorAll('input[type="text"]'),
      ...document.querySelectorAll('textarea')
    ];
    
    inputs.forEach(input => {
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
   * 将提示元素附加到播放器容器
   * @param {HTMLElement} tipElement - 提示元素
   */
  attachTipToPlayer(tipElement) {
    if (tipElement.parentElement && tipElement.isConnected) return;
    
    let player = this.findPlayerContainer();
    
    // 如果没找到，使用视频元素的父元素
    if (!player && this.videoController && this.videoController.video) {
      player = this.videoController.video.parentElement;
      // 向上查找，直到找到一个有足够大小的容器
      while (player && player !== document.body) {
        const rect = player.getBoundingClientRect();
        if (rect.width > 300 && rect.height > 200) {
          break;
        }
        player = player.parentElement;
      }
    }
    
    // 如果找到了合适的容器
    if (player && player.appendChild && player !== document.body) {
      try {
        if (getComputedStyle(player).position === 'static') {
          player.style.position = 'relative';
        }
        player.appendChild(tipElement);
      } catch (e) {
        console.log('无法附加tip到播放器容器');
      }
    }
  }

  /**
   * 宽屏切换功能
   */
  toggleWideScreen() {
    if (this.config.wideScreenSelector) {
      const wideBtn = document.querySelector(this.config.wideScreenSelector);
      if (wideBtn) {
        wideBtn.click();
      }
    }
  }

  /**
   * 同步播放速度显示
   * 子类可以重写此方法来实现网站特定的速度同步逻辑
   */
  syncSpeedDisplay() {
    // 默认实现：直接从video元素获取播放速度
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
   * 初始化网站特定功能
   * 子类可以重写此方法来实现网站特定的初始化逻辑
   */
  initialize() {
    console.log(`${this.name}适配器已初始化`);
    
    // 设置焦点处理
    this.setupFocusHandlers();
    
    // 重写视频控制器的attachTipToPlayer方法
    if (this.videoController) {
      this.videoController.attachTipToPlayer = () => {
        this.attachTipToPlayer(this.videoController.tip);
      };
    }
    
    // 延迟查找视频元素，确保页面已加载
    setTimeout(() => {
      this.updateVideoElement();
    }, 1000);
    
    // 启动速度同步
    this.startSpeedSync();
  }

  /**
   * 启动速度同步定时器
   */
  startSpeedSync() {
    // 每秒同步一次播放速度
    setInterval(() => {
      this.syncSpeedDisplay();
    }, 1000);
  }

  /**
   * 更新视频元素
   * @returns {HTMLVideoElement|null} 视频元素
   */
  updateVideoElement() {
    const videoElement = this.findVideoElement();
    if (videoElement && this.videoController) {
      this.videoController.setVideoElement(videoElement);
    }
    return videoElement;
  }

  /**
   * 处理页面变化
   * 当页面DOM发生变化时调用
   */
  handlePageChange() {
    this.updateVideoElement();
    this.setupFocusHandlers();
    
    // 重新附加提示元素
    if (this.videoController && this.videoController.tip) {
      this.attachTipToPlayer(this.videoController.tip);
    }
  }

  /**
   * 销毁适配器
   * 清理资源和事件监听器
   */
  destroy() {
    console.log(`${this.name}适配器已销毁`);
  }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SiteAdapter;
} else {
  window.SiteAdapter = SiteAdapter;
}
