/**
 * 视频控制管理器
 * 统一管理各个网站的视频控制适配器
 * @version 3.1.0
 */

class VideoControlManager {
  constructor() {
    this.videoController = null;
    this.currentAdapter = null;
    this.adapters = [];
    this.isInitialized = false;
    
    // 键盘事件处理状态
    this.keyboardHandlerAttached = false;
  }

  /**
   * 注册网站适配器
   * @param {SiteAdapter} adapter - 网站适配器实例
   */
  registerAdapter(adapter) {
    this.adapters.push(adapter);
    console.log(`已注册适配器: ${adapter.name}`);
  }

  /**
   * 初始化管理器
   */
  initialize() {
    if (this.isInitialized) {
      return;
    }
    
    console.log('视频控制管理器开始初始化');
    
    // 创建视频控制器实例
    this.videoController = new VideoController();
    
    // 检测当前网站并激活对应的适配器
    this.detectAndActivateAdapter();

    // 设置键盘事件监听
    this.setupKeyboardEvents();

    // 设置页面加载完成后的处理
    this.setupPageLoadHandler();
    
    this.isInitialized = true;
    console.log('视频控制管理器初始化完成');
  }

  /**
   * 检测当前网站并激活对应的适配器
   */
  detectAndActivateAdapter() {
    for (const adapter of this.adapters) {
      if (adapter.isMatch()) {
        this.activateAdapter(adapter);
        return;
      }
    }
    
    console.log('未找到匹配的网站适配器，使用默认配置');
    // 如果没有匹配的适配器，创建一个通用适配器
    this.createGenericAdapter();
  }

  /**
   * 激活指定的适配器
   * @param {SiteAdapter} adapter - 要激活的适配器
   */
  activateAdapter(adapter) {
    // 如果已有激活的适配器，先销毁它
    if (this.currentAdapter) {
      this.currentAdapter.destroy();
    }
    
    this.currentAdapter = adapter;
    
    // 设置视频控制器
    adapter.setVideoController(this.videoController);
    
    // 初始化适配器
    adapter.initialize();
    
    console.log(`已激活适配器: ${adapter.name}`);
  }

  /**
   * 创建通用适配器（用于不支持的网站）
   */
  createGenericAdapter() {
    const genericAdapter = new SiteAdapter('通用');
    
    // 重写isMatch方法，让它总是返回true
    genericAdapter.isMatch = () => true;
    
    this.activateAdapter(genericAdapter);
  }

  /**
   * 设置键盘事件监听
   */
  setupKeyboardEvents() {
    if (this.keyboardHandlerAttached) {
      return;
    }
    
    document.addEventListener('keydown', (e) => {
      // 检查视频控制器是否激活
      if (!this.videoController || !this.videoController.getActive()) {
        return;
      }
      
      // 检查是否按下了修饰键，如果是则不处理插件快捷键
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
        return;
      }
      
      const key = e.code;
      let handled = false;
      
      switch (key) {
        case 'KeyX':
          e.preventDefault();
          this.videoController.decreaseSpeed();
          handled = true;
          break;
          
        case 'KeyC':
          e.preventDefault();
          this.videoController.increaseSpeed();
          handled = true;
          break;
          
        case 'KeyZ':
          e.preventDefault();
          this.videoController.toggleSpeed();
          handled = true;
          break;
          
        case 'KeyT':
          // 宽屏切换（如果当前适配器支持）
          if (this.currentAdapter && this.currentAdapter.config.wideScreenSelector) {
            e.preventDefault();
            this.currentAdapter.toggleWideScreen();
            handled = true;
          }
          break;
      }
      
      if (handled) {
        e.stopPropagation();
      }
    }, true);
    
    this.keyboardHandlerAttached = true;
    console.log('键盘事件监听已设置');
  }

  /**
   * 设置页面加载完成后的处理
   */
  setupPageLoadHandler() {
    // 页面加载完成后的初始化
    const handlePageLoad = () => {
      if (this.currentAdapter) {
        this.currentAdapter.updateVideoElement();
        this.currentAdapter.setupFocusHandlers();
        
        // 重新附加提示元素
        if (this.videoController && this.videoController.tip) {
          this.currentAdapter.attachTipToPlayer(this.videoController.tip);
        }
      }
      
      console.log(`${this.currentAdapter?.name || '通用'}视频控制助手已准备就绪`);
      console.log('快捷键: Z-切换速度, X-减速, C-加速, T-宽屏切换(部分网站)');
    };
    
    if (document.readyState === 'loading') {
      window.addEventListener('load', handlePageLoad);
    } else {
      // 如果页面已经加载完成，直接执行
      setTimeout(handlePageLoad, 100);
    }
    
    // 使用MutationObserver监听页面变化（防抖 300ms，避免 SPA 频繁触发）
    let mutationDebounceTimer = null;
    const observer = new MutationObserver(() => {
      if (this.currentAdapter) {
        clearTimeout(mutationDebounceTimer);
        mutationDebounceTimer = setTimeout(() => {
          this.currentAdapter.handlePageChange();
        }, 300);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
    
    // 定期同步播放速度（保持与原有实现一致）
    setInterval(() => {
      if (this.videoController && this.videoController.video) {
        const expectedSpeed = this.videoController.currentRate / 10;
        if (Math.abs(this.videoController.video.playbackRate - expectedSpeed) > 0.01) {
          this.videoController.video.playbackRate = expectedSpeed;
        }
      }
    }, 600);
  }

  /**
   * 获取当前激活的适配器
   * @returns {SiteAdapter|null} 当前适配器
   */
  getCurrentAdapter() {
    return this.currentAdapter;
  }

  /**
   * 获取视频控制器
   * @returns {VideoController|null} 视频控制器
   */
  getVideoController() {
    return this.videoController;
  }

  /**
   * 重新检测并切换适配器
   * 用于单页应用的路由变化
   */
  recheckAdapter() {
    const previousAdapter = this.currentAdapter;
    
    // 重新检测适配器
    this.detectAndActivateAdapter();
    
    // 如果适配器发生了变化
    if (this.currentAdapter !== previousAdapter) {
      console.log(`适配器已切换: ${previousAdapter?.name || '无'} -> ${this.currentAdapter?.name || '无'}`);
    }
  }

  /**
   * 销毁管理器
   * 清理所有资源
   */
  destroy() {
    if (this.currentAdapter) {
      this.currentAdapter.destroy();
      this.currentAdapter = null;
    }
    
    this.videoController = null;
    this.adapters = [];
    this.isInitialized = false;
    
    console.log('视频控制管理器已销毁');
  }

  /**
   * 获取管理器状态信息
   * @returns {Object} 状态信息
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      currentAdapter: this.currentAdapter?.name || null,
      registeredAdapters: this.adapters.map(adapter => adapter.name),
      videoControllerActive: this.videoController?.getActive() || false,
      currentVideoElement: !!this.videoController?.video
    };
  }

  /**
   * 调试信息输出
   */
  debug() {
    const status = this.getStatus();
    console.group('视频控制管理器状态');
    console.log('初始化状态:', status.isInitialized);
    console.log('当前适配器:', status.currentAdapter);
    console.log('已注册适配器:', status.registeredAdapters);
    console.log('控制器激活状态:', status.videoControllerActive);
    console.log('视频元素存在:', status.currentVideoElement);
    
    if (this.videoController && this.videoController.video) {
      console.log('当前播放速度:', this.videoController.video.playbackRate);
      console.log('视频元素:', this.videoController.video);
    }
    
    console.groupEnd();
  }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VideoControlManager;
} else {
  window.VideoControlManager = VideoControlManager;
}