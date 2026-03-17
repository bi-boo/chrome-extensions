/**
 * 飞书网站专用模块 - 处理飞书网站特有的DOM结构和交互逻辑
 * 专门针对 https://*.feishu.cn/minutes/* 页面优化
 */

// 导出飞书专用功能类
class FeishuSpeedControl {
  constructor(core) {
    // 引用核心功能模块
    this.core = core;
    
    // 飞书特有的状态
    this.feishuState = {
      isFeishuPage: false,           // 是否为飞书页面
      meetingContainer: null,        // 会议容器元素
      playerContainer: null,         // 播放器容器元素
      customObserver: null,          // 飞书专用观察器
      lastDetectionTime: 0,          // 上次检测时间
      detectionInterval: null,       // 检测定时器
    };

    // 绑定方法的this上下文
    this.detectFeishuMedia = this.detectFeishuMedia.bind(this);
    this.handleFeishuPlayerChange = this.handleFeishuPlayerChange.bind(this);
  }

  /**
   * 初始化飞书专用功能
   */
  async initialize() {
    // 检查是否为飞书页面
    if (!this.isFeishuPage()) {
      console.log('🎵🎵🎵 非飞书页面，跳过飞书模块初始化');
      return;
    }

    this.feishuState.isFeishuPage = true;
    console.log('🎵🎵🎵 检测到飞书页面，启动飞书专用优化');

    // 设置飞书特有的媒体检测
    this.setupFeishuMediaDetection();
    
    // 设置飞书播放器监听
    this.setupFeishuPlayerListener();
    
    // 延迟检测，因为飞书页面可能需要时间加载
    setTimeout(() => {
      this.detectFeishuMedia();
      console.log('🎵🎵🎵 飞书延迟媒体检测完成');
    }, 2000);

    // 再次延迟检测，确保捕获所有媒体元素
    setTimeout(() => {
      this.detectFeishuMedia();
      console.log('🎵🎵🎵 飞书二次延迟媒体检测完成');
    }, 5000);

    console.log('🎵🎵🎵 飞书模块初始化完成');
  }

  /**
   * 检查是否为飞书页面
   * @returns {boolean} 是否为飞书页面
   */
  isFeishuPage() {
    return window.location.hostname.includes('feishu.cn') && 
           window.location.pathname.includes('/minutes/');
  }

  /**
   * 设置飞书特有的媒体检测
   */
  setupFeishuMediaDetection() {
    // 监听飞书特有的DOM变化
    this.feishuState.customObserver = new MutationObserver((mutations) => {
      let shouldDetect = false;
      
      mutations.forEach((mutation) => {
        // 检查是否有新的媒体相关节点添加
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // 检查是否包含媒体元素或播放器相关类名
              if (node.querySelector && (
                node.querySelector('video, audio') ||
                node.classList.contains('player') ||
                node.classList.contains('video') ||
                node.classList.contains('audio') ||
                node.querySelector('[class*="player"]') ||
                node.querySelector('[class*="video"]') ||
                node.querySelector('[class*="audio"]')
              )) {
                shouldDetect = true;
              }
            }
          });
        }
        
        // 检查属性变化（可能是播放器状态变化）
        if (mutation.type === 'attributes') {
          const target = mutation.target;
          if (target.tagName === 'VIDEO' || target.tagName === 'AUDIO') {
            shouldDetect = true;
          }
        }
      });
      
      if (shouldDetect) {
        // 防抖处理，避免频繁检测
        const now = Date.now();
        if (now - this.feishuState.lastDetectionTime > 500) {
          this.feishuState.lastDetectionTime = now;
          setTimeout(() => this.detectFeishuMedia(), 100);
        }
      }
    });

    // 开始观察整个文档
    this.feishuState.customObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'class', 'style']
    });
  }

  /**
   * 设置飞书播放器监听
   */
  setupFeishuPlayerListener() {
    // 定期检测飞书播放器容器
    this.feishuState.detectionInterval = setInterval(() => {
      this.detectFeishuContainers();
    }, 3000);
  }

  /**
   * 检测飞书容器元素
   */
  detectFeishuContainers() {
    // 查找飞书会议容器
    const meetingSelectors = [
      '[class*="meeting"]',
      '[class*="conference"]',
      '[class*="room"]',
      '[data-testid*="meeting"]',
      '[data-testid*="player"]'
    ];

    for (const selector of meetingSelectors) {
      const container = document.querySelector(selector);
      if (container && container !== this.feishuState.meetingContainer) {
        this.feishuState.meetingContainer = container;
        console.log('🎵🎵🎵 飞书发现会议容器:', selector);
        this.detectFeishuMedia();
        break;
      }
    }

    // 查找飞书播放器容器
    const playerSelectors = [
      '[class*="player"]',
      '[class*="video-player"]',
      '[class*="audio-player"]',
      '[class*="media-player"]',
      '.player-container',
      '.video-container',
      '.audio-container'
    ];

    for (const selector of playerSelectors) {
      const container = document.querySelector(selector);
      if (container && container !== this.feishuState.playerContainer) {
        this.feishuState.playerContainer = container;
        console.log('🎵🎵🎵 飞书发现播放器容器:', selector);
        this.detectFeishuMedia();
        break;
      }
    }
  }

  /**
   * 检测飞书特有的媒体元素
   */
  detectFeishuMedia() {
    try {
      let foundCount = 0;

      // 1. 检测标准的video和audio元素
      const standardMedia = document.querySelectorAll('video, audio');
      standardMedia.forEach(media => {
        if (this.isValidFeishuMedia(media)) {
          this.core.controlMedia(media);
          foundCount++;
        }
      });

      // 2. 检测飞书特有的媒体容器中的元素
      if (this.feishuState.meetingContainer) {
        const meetingMedia = this.feishuState.meetingContainer.querySelectorAll('video, audio');
        meetingMedia.forEach(media => {
          if (this.isValidFeishuMedia(media)) {
            this.core.controlMedia(media);
            foundCount++;
          }
        });
      }

      if (this.feishuState.playerContainer) {
        const playerMedia = this.feishuState.playerContainer.querySelectorAll('video, audio');
        playerMedia.forEach(media => {
          if (this.isValidFeishuMedia(media)) {
            this.core.controlMedia(media);
            foundCount++;
          }
        });
      }

      // 3. 检测可能隐藏在iframe中的媒体元素
      foundCount += this.detectFeishuIframeMedia();

      // 4. 检测可能的Shadow DOM媒体元素
      foundCount += this.detectFeishuShadowMedia();

      if (foundCount > 0) {
        console.log('🎵🎵🎵 飞书模块找到媒体元素:', foundCount, '个');
      }

      return foundCount;

    } catch (error) {
      console.error('🎵🎵🎵 飞书模块检测媒体元素出错:', error);
      return 0;
    }
  }

  /**
   * 检查是否为有效的飞书媒体元素
   * @param {HTMLMediaElement} media - 媒体元素
   * @returns {boolean} 是否有效
   */
  isValidFeishuMedia(media) {
    if (!media || typeof media.playbackRate === 'undefined') {
      return false;
    }

    // 检查媒体元素是否可见（飞书可能有隐藏的媒体元素）
    const style = window.getComputedStyle(media);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }

    // 检查媒体元素是否有有效的源
    if (!media.src && !media.currentSrc && media.children.length === 0) {
      return false;
    }

    return true;
  }

  /**
   * 检测飞书iframe中的媒体元素
   * @returns {number} 找到的媒体元素数量
   */
  detectFeishuIframeMedia() {
    let count = 0;
    const iframes = document.querySelectorAll('iframe');
    
    iframes.forEach(iframe => {
      try {
        // 检查iframe是否来自飞书域名或相关域名
        if (iframe.src && (
          iframe.src.includes('feishu') ||
          iframe.src.includes('bytedance') ||
          iframe.src.includes('lark')
        )) {
          if (iframe.contentDocument) {
            const iframeMedia = iframe.contentDocument.querySelectorAll('video, audio');
            iframeMedia.forEach(media => {
              if (this.isValidFeishuMedia(media)) {
                this.core.controlMedia(media);
                count++;
              }
            });
          }
        }
      } catch (e) {
        // 跨域iframe，忽略错误
      }
    });

    return count;
  }

  /**
   * 检测飞书Shadow DOM中的媒体元素
   * @returns {number} 找到的媒体元素数量
   */
  detectFeishuShadowMedia() {
    let count = 0;
    
    // 查找可能包含Shadow DOM的飞书组件
    const feishuComponents = document.querySelectorAll(
      '[class*="feishu"], [class*="lark"], [class*="meeting"], [class*="player"]'
    );
    
    feishuComponents.forEach(component => {
      if (component.shadowRoot) {
        try {
          const shadowMedia = component.shadowRoot.querySelectorAll('video, audio');
          shadowMedia.forEach(media => {
            if (this.isValidFeishuMedia(media)) {
              this.core.controlMedia(media);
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
   * 处理飞书播放器变化
   */
  handleFeishuPlayerChange() {
    // 当飞书播放器状态发生变化时，重新检测媒体元素
    setTimeout(() => {
      this.detectFeishuMedia();
    }, 500);
  }

  /**
   * 飞书特有的速度变化处理
   * @param {number} speed - 新的播放速度
   */
  onSpeedChange(speed) {
    // 飞书可能有自己的播放器控件，需要特殊处理
    console.log('🎵🎵🎵 飞书模块速度变化:', speed);
    
    // 检查是否有飞书自定义的速度控件需要同步
    this.syncFeishuSpeedControls(speed);
  }

  /**
   * 同步飞书自定义速度控件
   * @param {number} speed - 当前速度
   */
  syncFeishuSpeedControls(speed) {
    // 查找飞书可能的速度控制按钮或显示元素
    const speedControls = document.querySelectorAll(
      '[class*="speed"], [class*="rate"], [data-testid*="speed"], [data-testid*="rate"]'
    );
    
    speedControls.forEach(control => {
      // 如果是显示速度的元素，更新其文本
      if (control.textContent && control.textContent.includes('x')) {
        const newText = control.textContent.replace(/[\d.]+x/, `${speed.toFixed(1)}x`);
        if (newText !== control.textContent) {
          control.textContent = newText;
        }
      }
    });
  }

  /**
   * 飞书特有的媒体发现处理
   * @param {number} count - 发现的媒体元素数量
   */
  onMediaFound(count) {
    console.log('🎵🎵🎵 飞书模块发现媒体元素:', count, '个');
    
    // 飞书特有的处理逻辑
    if (count > 0) {
      // 可能需要调整飞书界面或通知用户
      this.adjustFeishuInterface();
    }
  }

  /**
   * 调整飞书界面
   */
  adjustFeishuInterface() {
    // 这里可以添加飞书特有的界面调整逻辑
    // 比如隐藏飞书自带的速度控制，避免冲突
    const feishuSpeedButtons = document.querySelectorAll(
      '[class*="speed-button"], [class*="playback-rate"]'
    );
    
    feishuSpeedButtons.forEach(button => {
      // 可以选择隐藏或禁用飞书自带的速度控制
      // button.style.display = 'none';
    });
  }

  /**
   * 获取飞书模块状态
   * @returns {Object} 飞书模块状态
   */
  getFeishuState() {
    return {
      isFeishuPage: this.feishuState.isFeishuPage,
      hasMeetingContainer: !!this.feishuState.meetingContainer,
      hasPlayerContainer: !!this.feishuState.playerContainer,
      lastDetectionTime: this.feishuState.lastDetectionTime
    };
  }

  /**
   * 清理飞书模块资源
   */
  cleanup() {
    // 停止飞书专用观察器
    if (this.feishuState.customObserver) {
      this.feishuState.customObserver.disconnect();
      this.feishuState.customObserver = null;
    }

    // 清理检测定时器
    if (this.feishuState.detectionInterval) {
      clearInterval(this.feishuState.detectionInterval);
      this.feishuState.detectionInterval = null;
    }

    // 重置状态
    this.feishuState.meetingContainer = null;
    this.feishuState.playerContainer = null;
    this.feishuState.lastDetectionTime = 0;

    console.log('🎵🎵🎵 飞书模块资源已清理');
  }
}

// 导出飞书专用功能类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FeishuSpeedControl;
} else {
  window.FeishuSpeedControl = FeishuSpeedControl;
}