/**
 * 内容脚本 - 模块化音视频倍速调整插件
 * 作为模块加载器和协调器，根据当前网站加载对应的专用模块
 */

/**
 * 主控制器类 - 负责协调核心模块和网站专用模块
 */
class SpeedControlManager {
  constructor() {
    // 管理器状态
    this.state = {
      isInitialized: false,        // 是否已初始化
      currentWebsite: null,        // 当前网站类型
      coreModule: null,            // 核心功能模块实例
      websiteModule: null,         // 网站专用模块实例
      isPluginActive: true,        // 插件是否激活
    };

    // 绑定方法的this上下文
    this.initialize = this.initialize.bind(this);
    this.cleanup = this.cleanup.bind(this);
  }

  /**
   * 初始化管理器
   */
  async initialize() {
    if (this.state.isInitialized) {
      console.log('🎵🎵🎵 管理器已初始化，跳过重复初始化');
      return;
    }

    try {
      console.log('🎵🎵🎵 开始初始化音视频倍速调整插件管理器');

      // 检测当前网站类型
      this.state.currentWebsite = this.detectWebsiteType();
      console.log('🎵🎵🎵 检测到网站类型:', this.state.currentWebsite);

      // 等待模块加载完成
      await this.waitForModules();

      // 初始化核心模块
      await this.initializeCoreModule();

      // 初始化网站专用模块
      await this.initializeWebsiteModule();

      // 设置页面卸载清理
      this.setupCleanup();

      this.state.isInitialized = true;
      console.log('🎵🎵🎵 插件管理器初始化完成');

    } catch (error) {
      console.error('🎵🎵🎵 插件管理器初始化失败:', error);
    }
  }

  /**
   * 检测当前网站类型
   * @returns {string} 网站类型
   */
  detectWebsiteType() {
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;

    // 检测飞书网站
    if (hostname.includes('feishu.cn') && pathname.includes('/minutes/')) {
      return 'feishu';
    }

    // 检测通义千问网站
    if (hostname.includes('tongyi.com') && pathname.includes('/efficiency')) {
      return 'tongyi';
    }

    // 默认为通用网站
    return 'general';
  }

  /**
   * 等待模块加载完成
   */
  async waitForModules() {
    const maxWaitTime = 5000; // 最大等待5秒
    const checkInterval = 100; // 每100ms检查一次
    let waitTime = 0;

    return new Promise((resolve) => {
      const checkModules = () => {
        // 检查核心模块是否加载
        if (typeof SpeedControlCore !== 'undefined') {
          console.log('🎵🎵🎵 核心模块已加载');
          resolve();
          return;
        }

        waitTime += checkInterval;
        if (waitTime >= maxWaitTime) {
          console.warn('🎵🎵🎵 模块加载超时，使用降级方案');
          resolve();
          return;
        }

        setTimeout(checkModules, checkInterval);
      };

      checkModules();
    });
  }

  /**
   * 初始化核心模块
   */
  async initializeCoreModule() {
    if (typeof SpeedControlCore === 'undefined') {
      console.error('🎵🎵🎵 核心模块未加载，无法初始化');
      return;
    }

    // 创建核心模块实例
    this.state.coreModule = new SpeedControlCore();

    // 设置回调函数
    const options = {
      onSpeedChange: (speed) => {
        console.log('🎵🎵🎵 管理器收到速度变化通知:', speed);
        // 通知网站专用模块
        if (this.state.websiteModule && this.state.websiteModule.onSpeedChange) {
          this.state.websiteModule.onSpeedChange(speed);
        }
      },
      onMediaFound: (count) => {
        console.log('🎵🎵🎵 管理器收到媒体发现通知:', count, '个');
        // 通知网站专用模块
        if (this.state.websiteModule && this.state.websiteModule.onMediaFound) {
          this.state.websiteModule.onMediaFound(count);
        }
      }
    };

    // 初始化核心模块
    await this.state.coreModule.initialize(options);
    console.log('🎵🎵🎵 核心模块初始化完成');
  }

  /**
   * 初始化网站专用模块
   */
  async initializeWebsiteModule() {
    switch (this.state.currentWebsite) {
      case 'feishu':
        await this.initializeFeishuModule();
        break;
      case 'tongyi':
        await this.initializeTongyiModule();
        break;
      default:
        console.log('🎵🎵🎵 通用网站，不加载专用模块');
        break;
    }
  }

  /**
   * 初始化飞书专用模块
   */
  async initializeFeishuModule() {
    if (typeof FeishuSpeedControl === 'undefined') {
      console.warn('🎵🎵🎵 飞书专用模块未加载，跳过初始化');
      return;
    }

    // 创建飞书专用模块实例
    this.state.websiteModule = new FeishuSpeedControl(this.state.coreModule);

    // 初始化飞书专用模块
    await this.state.websiteModule.initialize();
    console.log('🎵🎵🎵 飞书专用模块初始化完成');
  }

  /**
   * 初始化通义千问专用模块
   */
  async initializeTongyiModule() {
    if (typeof TongyiSpeedControl === 'undefined') {
      console.warn('🎵🎵🎵 通义千问专用模块未加载，跳过初始化');
      return;
    }

    // 创建通义千问专用模块实例
    this.state.websiteModule = new TongyiSpeedControl(this.state.coreModule);

    // 初始化通义千问专用模块
    await this.state.websiteModule.initialize();
    console.log('🎵🎵🎵 通义千问专用模块初始化完成');
  }

  /**
   * 设置页面卸载清理
   */
  setupCleanup() {
    window.addEventListener('beforeunload', this.cleanup);
  }

  /**
   * 清理所有资源
   */
  cleanup() {
    console.log('🎵🎵🎵 开始清理插件管理器资源');

    // 清理网站专用模块
    if (this.state.websiteModule && this.state.websiteModule.cleanup) {
      this.state.websiteModule.cleanup();
      this.state.websiteModule = null;
    }

    // 清理核心模块
    if (this.state.coreModule && this.state.coreModule.cleanup) {
      this.state.coreModule.cleanup();
      this.state.coreModule = null;
    }

    // 重置状态
    this.state.isInitialized = false;
    this.state.currentWebsite = null;
    this.state.isPluginActive = false;

    console.log('🎵🎵🎵 插件管理器资源清理完成');
  }

  /**
   * 获取管理器状态
   * @returns {Object} 管理器状态
   */
  getState() {
    return {
      isInitialized: this.state.isInitialized,
      currentWebsite: this.state.currentWebsite,
      isPluginActive: this.state.isPluginActive,
      coreModuleState: this.state.coreModule ? this.state.coreModule.getState() : null,
      websiteModuleState: this.getWebsiteModuleState()
    };
  }

  /**
   * 获取网站专用模块状态
   * @returns {Object|null} 网站专用模块状态
   */
  getWebsiteModuleState() {
    if (!this.state.websiteModule) {
      return null;
    }

    switch (this.state.currentWebsite) {
      case 'feishu':
        return this.state.websiteModule.getFeishuState ? 
               this.state.websiteModule.getFeishuState() : null;
      case 'tongyi':
        return this.state.websiteModule.getTongyiState ? 
               this.state.websiteModule.getTongyiState() : null;
      default:
        return null;
    }
  }
}

// 创建全局管理器实例
const speedControlManager = new SpeedControlManager();

/**
 * 初始化插件管理器
 * 确保在合适的时机启动插件功能
 */
function initializePlugin() {
  // 立即开始工作
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    speedControlManager.initialize();
  } else {
    // 页面尚未完全加载时，等待 DOMContentLoaded 事件
    document.addEventListener('DOMContentLoaded', () => {
      speedControlManager.initialize();
    });
  }
}

// 启动初始化流程
initializePlugin();

// 为了向后兼容，保留一些全局函数
// 这些函数将委托给管理器处理
window.getSpeedControlState = function() {
  return speedControlManager.getState();
};

// 调试用的全局访问接口
window.speedControlManager = speedControlManager;

// 注意：所有的具体功能实现现在都在模块中：
// - 核心功能：modules/core.js (SpeedControlCore 类)
// - 飞书专用：modules/feishu.js (FeishuSpeedControl 类)
// - 通义千问专用：modules/tongyi.js (TongyiSpeedControl 类)