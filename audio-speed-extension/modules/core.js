/**
 * 核心功能模块 - 提供通用的音视频倍速调整功能
 * 包含速度控制、键盘监听、媒体检测等基础功能
 */

// 导出核心功能类
class SpeedControlCore {
  constructor() {
    // 全局状态管理
    this.state = {
      currentSpeed: 1.0,           // 当前播放速度
      lastCustomSpeed: 1.5,        // 上次自定义速度
      mediaElements: new Set(),     // 媒体元素集合
      mediaListeners: new Map(),    // 媒体监听器映射
      isPluginActive: true,         // 插件是否激活
      isInitialized: false,         // 是否已初始化
      observer: null,               // DOM变化观察器
      keyboardListeners: [],        // 键盘监听器数组
    };

    // 绑定方法的this上下文
    this.handleKeyPress = this.handleKeyPress.bind(this);
    this.findAllMedia = this.findAllMedia.bind(this);
  }

  /**
   * 初始化核心功能
   * @param {Object} options - 初始化选项
   * @param {Function} options.onSpeedChange - 速度变化回调函数
   * @param {Function} options.onMediaFound - 发现媒体元素回调函数
   */
  async initialize(options = {}) {
    if (this.state.isInitialized) {
      console.log('🎵🎵🎵 核心模块已初始化，跳过重复初始化');
      return;
    }

    try {
      // 检查插件启用状态
      const result = await this.getStorageData(['enabled']);
      if (result.enabled === false) {
        this.state.isPluginActive = false;
        console.log('🎵🎵🎵 插件已禁用，核心模块不启动');
        return;
      }

      // 设置回调函数
      this.onSpeedChange = options.onSpeedChange || (() => {});
      this.onMediaFound = options.onMediaFound || (() => {});

      // 启动核心功能
      this.setupKeyboardListeners();
      this.startMediaDetection();
      await this.restoreSettings();
      this.setupStorageListener();

      this.state.isInitialized = true;
      console.log('🎵🎵🎵 核心模块初始化完成');

    } catch (error) {
      console.error('🎵🎵🎵 核心模块初始化失败:', error);
    }
  }

  /**
   * 获取存储数据的Promise封装
   * @param {Array} keys - 要获取的键名数组
   * @returns {Promise} 返回存储数据的Promise
   */
  getStorageData(keys) {
    return new Promise((resolve) => {
      chrome.storage.sync.get(keys, resolve);
    });
  }

  /**
   * 设置键盘监听器
   * 使用多重监听策略确保在各种网站环境下都能正常工作
   */
  setupKeyboardListeners() {
    // 清理之前的监听器
    this.removeKeyboardListeners();

    // 仅使用 document capture 阶段，确保优先拦截
    document.addEventListener('keydown', this.handleKeyPress, true);
    this.state.keyboardListeners.push({ target: document, useCapture: true });

    console.log('🎵🎵🎵 核心模块键盘监听器已设置');
  }

  /**
   * 移除键盘监听器
   */
  removeKeyboardListeners() {
    this.state.keyboardListeners.forEach(({ target, useCapture }) => {
      target.removeEventListener('keydown', this.handleKeyPress, useCapture);
    });
    this.state.keyboardListeners = [];
  }

  /**
   * 处理键盘按键事件
   * @param {KeyboardEvent} event - 键盘事件对象
   */
  handleKeyPress(event) {
    // 检查插件是否启用
    if (!this.state.isPluginActive) {
      return;
    }

    // 检查是否在输入框或编辑器中
    if (this.isInInputContext(event.target)) {
      return;
    }

    let handled = false;

    // Z键：切换速度（在1.0x和记忆速度之间切换）
    if (event.key.toLowerCase() === 'z' && !this.hasModifierKeys(event)) {
      this.preventEventPropagation(event);
      this.toggleSpeed();
      handled = true;
    }
    // X键：减速
    else if (event.key.toLowerCase() === 'x' && !this.hasModifierKeys(event)) {
      this.preventEventPropagation(event);
      this.decreaseSpeed();
      handled = true;
    }
    // C键：加速
    else if (event.key.toLowerCase() === 'c' && !this.hasModifierKeys(event)) {
      this.preventEventPropagation(event);
      this.increaseSpeed();
      handled = true;
    }
    // Ctrl + Shift + 数字键：快速设置特定速度
    else if (event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey) {
      const speedMap = {
        '1': 0.5, '2': 0.75, '3': 1.0, '4': 1.25,
        '5': 1.5, '6': 2.0, '7': 2.5, '8': 3.0
      };

      if (speedMap[event.key]) {
        this.preventEventPropagation(event);
        this.setSpeed(speedMap[event.key]);
        handled = true;
      }
    }

    if (handled) {
      // 延迟重新检测媒体元素
      setTimeout(() => this.findAllMedia(), 100);
      console.log('🎵🎵🎵 核心模块处理快捷键:', event.key, '当前速度:', this.state.currentSpeed);
    }
  }

  /**
   * 检查是否在输入上下文中（输入框、编辑器等）
   * @param {Element} target - 目标元素
   * @returns {boolean} 是否在输入上下文中
   */
  isInInputContext(target) {
    // 检查直接的输入元素
    if (target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable ||
      target.getAttribute('contenteditable') === 'true'
    )) {
      return true;
    }

    // 检查父级元素中是否有编辑器容器
    let element = target;
    while (element && element !== document.body) {
      if (element.classList.contains('editor') ||
          element.classList.contains('input') ||
          element.getAttribute('role') === 'textbox') {
        return true;
      }
      element = element.parentElement;
    }

    return false;
  }

  /**
   * 检查是否有修饰键按下
   * @param {KeyboardEvent} event - 键盘事件对象
   * @returns {boolean} 是否有修饰键
   */
  hasModifierKeys(event) {
    return event.ctrlKey || event.altKey || event.metaKey;
  }

  /**
   * 阻止事件传播
   * @param {Event} event - 事件对象
   */
  preventEventPropagation(event) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  }

  /**
   * 开始媒体检测
   * 使用MutationObserver监听DOM变化，及时发现新的媒体元素
   */
  startMediaDetection() {
    // 立即检测一次
    this.findAllMedia();

    // 使用防抖优化MutationObserver
    const debouncedFindAllMedia = this.debounce(this.findAllMedia, 300);

    // 创建DOM变化观察器
    this.state.observer = new MutationObserver(() => {
      debouncedFindAllMedia();
    });

    // 开始观察DOM变化
    this.state.observer.observe(document.body || document.documentElement, {
      childList: true,    // 监听子节点变化
      subtree: true       // 监听所有后代节点
    });

    console.log('🎵🎵🎵 核心模块媒体检测已启动');
  }

  /**
   * 防抖函数 - 优化高频事件处理
   * @param {Function} func - 需要防抖的函数
   * @param {number} delay - 延迟时间（毫秒）
   * @returns {Function} 防抖后的函数
   */
  debounce(func, delay) {
    let timeoutId;
    return function(...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func.apply(this, args);
      }, delay);
    };
  }

  /**
   * 查找所有媒体元素
   * 包括普通DOM、Shadow DOM和iframe中的媒体元素
   */
  findAllMedia() {
    try {
      let foundCount = 0;

      // 查找普通DOM中的媒体元素
      const mediaElements = document.querySelectorAll('video, audio');
      mediaElements.forEach(media => {
        if (this.isValidMediaElement(media)) {
          this.controlMedia(media);
          foundCount++;
        }
      });

      // 查找Shadow DOM中的媒体元素
      foundCount += this.findShadowDOMMedia();

      // 查找iframe中的媒体元素
      foundCount += this.findIframeMedia();

      // 通知外部模块发现了媒体元素
      if (foundCount > 0) {
        this.onMediaFound(foundCount);
        console.log('🎵🎵🎵 核心模块找到媒体元素:', foundCount, '个');
      }

    } catch (error) {
      console.error('🎵🎵🎵 核心模块查找媒体元素出错:', error);
    }
  }

  /**
   * 检查是否为有效的媒体元素
   * @param {HTMLMediaElement} media - 媒体元素
   * @returns {boolean} 是否有效
   */
  isValidMediaElement(media) {
    return media && typeof media.playbackRate !== 'undefined';
  }

  /**
   * 查找Shadow DOM中的媒体元素
   * @returns {number} 找到的媒体元素数量
   */
  findShadowDOMMedia() {
    let count = 0;
    const shadowHosts = document.querySelectorAll(
      '[class*="player"], [class*="media"], [class*="video"], [class*="audio"]'
    );
    
    shadowHosts.forEach(host => {
      if (host.shadowRoot) {
        try {
          const shadowMedia = host.shadowRoot.querySelectorAll('video, audio');
          shadowMedia.forEach(media => {
            if (this.isValidMediaElement(media)) {
              this.controlMedia(media);
              count++;
            }
          });
        } catch (e) {
          // 忽略Shadow DOM访问错误
        }
      }
    });

    return count;
  }

  /**
   * 查找iframe中的媒体元素
   * @returns {number} 找到的媒体元素数量
   */
  findIframeMedia() {
    let count = 0;
    const iframes = document.querySelectorAll('iframe');
    
    iframes.forEach(iframe => {
      try {
        if (iframe.contentDocument) {
          const iframeMedia = iframe.contentDocument.querySelectorAll('video, audio');
          iframeMedia.forEach(media => {
            if (this.isValidMediaElement(media)) {
              this.controlMedia(media);
              count++;
            }
          });
        }
      } catch (e) {
        // 跨域iframe，忽略错误
      }
    });

    return count;
  }

  /**
   * 控制单个媒体元素
   * @param {HTMLMediaElement} media - 媒体元素
   */
  controlMedia(media) {
    // 避免重复控制同一个媒体元素
    if (!media || this.state.mediaElements.has(media)) {
      return;
    }

    // 添加到媒体元素集合
    this.state.mediaElements.add(media);
    this.state.mediaListeners.set(media, []);

    // 立即设置当前速度
    if (media.playbackRate !== this.state.currentSpeed) {
      media.playbackRate = this.state.currentSpeed;
    }

    // 添加媒体事件监听器
    this.addMediaEventListeners(media);
  }

  /**
   * 为媒体元素添加事件监听器
   * @param {HTMLMediaElement} media - 媒体元素
   */
  addMediaEventListeners(media) {
    // 需要监听的媒体事件
    const events = ['loadedmetadata', 'loadeddata', 'canplay', 'play', 'playing'];
    
    events.forEach(eventName => {
      const listener = () => {
        // 确保媒体元素的播放速度与当前设置一致
        if (Math.abs(media.playbackRate - this.state.currentSpeed) > 0.01) {
          media.playbackRate = this.state.currentSpeed;
        }
      };
      
      media.addEventListener(eventName, listener);
      this.state.mediaListeners.get(media).push({ eventName, listener });
    });

    // 监听播放速度变化事件
    const rateChangeListener = () => {
      if (Math.abs(media.playbackRate - this.state.currentSpeed) > 0.01) {
        // 延迟重设速度，避免与网站播放器冲突
        setTimeout(() => {
          media.playbackRate = this.state.currentSpeed;
        }, 50);
      }
    };
    
    media.addEventListener('ratechange', rateChangeListener);
    this.state.mediaListeners.get(media).push({ 
      eventName: 'ratechange', 
      listener: rateChangeListener 
    });
  }

  /**
   * 设置播放速度
   * @param {number} speed - 目标速度
   * @param {boolean} showToast - 是否显示通知
   */
  setSpeed(speed, showToast = true) {
    // 限制速度范围在0.5x到3.0x之间
    speed = Math.max(0.5, Math.min(3.0, speed));

    // 记录非正常速度作为自定义速度
    if (speed !== 1.0) {
      this.state.lastCustomSpeed = speed;
    }

    this.state.currentSpeed = speed;

    // 应用到所有已知的媒体元素
    this.state.mediaElements.forEach(media => {
      if (this.isValidMediaElement(media)) {
        media.playbackRate = speed;
      }
    });

    // 保存设置到存储
    this.saveSettings();

    // 通知外部模块速度已变化
    this.onSpeedChange(speed);

    // 显示通知（如果需要）
    if (showToast) {
      this.showNotification(speed);
    }

    console.log('🎵🎵🎵 核心模块设置速度:', speed);
  }

  /**
   * 增加播放速度
   */
  increaseSpeed() {
    // 根据当前速度选择合适的步长
    const step = this.state.currentSpeed < 2.0 ? 0.1 : 0.2;
    let newSpeed = this.state.currentSpeed + step;
    newSpeed = Math.min(3.0, newSpeed);  // 最大3.0x
    newSpeed = Math.round(newSpeed * 10) / 10;  // 保留一位小数
    this.setSpeed(newSpeed);
  }

  /**
   * 减少播放速度
   */
  decreaseSpeed() {
    // 根据当前速度选择合适的步长
    const step = this.state.currentSpeed < 2.0 ? 0.1 : 0.2;
    let newSpeed = this.state.currentSpeed - step;
    newSpeed = Math.max(0.5, newSpeed);  // 最小0.5x
    newSpeed = Math.round(newSpeed * 10) / 10;  // 保留一位小数
    this.setSpeed(newSpeed);
  }

  /**
   * 切换播放速度（在1.0x和记忆速度之间切换）
   */
  toggleSpeed() {
    if (this.state.currentSpeed === 1.0) {
      this.setSpeed(this.state.lastCustomSpeed);
    } else {
      this.setSpeed(1.0);
    }
  }

  /**
   * 显示速度变化通知
   * @param {number} speed - 当前速度
   */
  showNotification(speed) {
    // 移除旧的通知
    const oldNotification = document.getElementById('speed-notification-plugin');
    if (oldNotification) {
      oldNotification.remove();
    }

    // 创建新的通知元素
    const notification = document.createElement('div');
    notification.id = 'speed-notification-plugin';
    notification.style.cssText = `
      position: fixed !important;
      bottom: 20px !important;
      left: 50% !important;
      transform: translateX(-50%) !important;
      background: rgba(0, 0, 0, 0.85) !important;
      color: white !important;
      padding: 12px 40px !important;
      border-radius: 6px !important;
      z-index: 999999 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif !important;
      font-size: 16px !important;
      font-weight: 500 !important;
      text-align: center !important;
      min-width: 200px !important;
      pointer-events: none !important;
    `;

    notification.textContent = `播放速度: ${speed.toFixed(1)}x`;
    document.body.appendChild(notification);

    // 1.5秒后自动移除通知
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
      }
    }, 1500);
  }

  /**
   * 恢复保存的设置
   */
  async restoreSettings() {
    try {
      const result = await this.getStorageData(['preferredSpeed', 'lastCustomSpeed']);
      
      if (result.preferredSpeed) {
        this.state.currentSpeed = result.preferredSpeed;
      }
      if (result.lastCustomSpeed) {
        this.state.lastCustomSpeed = result.lastCustomSpeed;
      }

      // 延迟应用设置到已存在的媒体元素
      setTimeout(() => {
        if (this.state.currentSpeed !== 1.0) {
          this.state.mediaElements.forEach(media => {
            if (this.isValidMediaElement(media)) {
              media.playbackRate = this.state.currentSpeed;
            }
          });
        }
      }, 1000);

      console.log('🎵🎵🎵 核心模块设置已恢复:', {
        currentSpeed: this.state.currentSpeed,
        lastCustomSpeed: this.state.lastCustomSpeed
      });

    } catch (error) {
      console.error('🎵🎵🎵 核心模块恢复设置失败:', error);
    }
  }

  /**
   * 保存当前设置
   */
  saveSettings() {
    try {
      chrome.storage.sync.set({
        'preferredSpeed': this.state.currentSpeed,
        'lastCustomSpeed': this.state.lastCustomSpeed
      });
    } catch (error) {
      console.error('🎵🎵🎵 核心模块保存设置失败:', error);
    }
  }

  /**
   * 监听存储变化
   */
  setupStorageListener() {
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'sync') {
        // 插件启用状态变化
        if (changes.enabled) {
          this.state.isPluginActive = changes.enabled.newValue;
          if (!this.state.isPluginActive) {
            // 插件被禁用，恢复所有媒体元素为正常速度
            this.state.mediaElements.forEach(media => {
              if (this.isValidMediaElement(media)) {
                media.playbackRate = 1.0;
              }
            });
          } else {
            // 插件被启用，应用当前速度设置
            this.state.mediaElements.forEach(media => {
              if (this.isValidMediaElement(media)) {
                media.playbackRate = this.state.currentSpeed;
              }
            });
          }
        }
        
        // 首选速度变化
        if (changes.preferredSpeed) {
          const newSpeed = changes.preferredSpeed.newValue;
          this.state.currentSpeed = newSpeed;
          this.setSpeed(newSpeed, false); // 更新速度但不显示通知
        }
        
        // 记忆速度变化
        if (changes.lastCustomSpeed) {
          this.state.lastCustomSpeed = changes.lastCustomSpeed.newValue;
        }
      }
    });
  }

  /**
   * 清理资源
   */
  cleanup() {
    // 移除键盘监听器
    this.removeKeyboardListeners();

    // 停止DOM观察器
    if (this.state.observer) {
      this.state.observer.disconnect();
      this.state.observer = null;
    }

    // 清理媒体元素监听器
    this.state.mediaListeners.forEach((listeners, media) => {
      listeners.forEach(({ eventName, listener }) => {
        media.removeEventListener(eventName, listener);
      });
    });

    // 清理状态
    this.state.mediaElements.clear();
    this.state.mediaListeners.clear();
    this.state.isPluginActive = false;
    this.state.isInitialized = false;

    console.log('🎵🎵🎵 核心模块资源已清理');
  }

  /**
   * 获取当前状态
   * @returns {Object} 当前状态对象
   */
  getState() {
    return {
      currentSpeed: this.state.currentSpeed,
      lastCustomSpeed: this.state.lastCustomSpeed,
      isPluginActive: this.state.isPluginActive,
      isInitialized: this.state.isInitialized,
      mediaCount: this.state.mediaElements.size
    };
  }
}

// 导出核心功能类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SpeedControlCore;
} else {
  window.SpeedControlCore = SpeedControlCore;
}