/**
 * 通义千问网站专用模块 - 处理通义千问网站特有的DOM结构和交互逻辑
 * 专门针对 https://www.tongyi.com/efficiency/* 页面优化
 */

// 导出通义千问专用功能类
class TongyiSpeedControl {
  constructor(core) {
    // 引用核心功能模块
    this.core = core;
    
    // 通义千问特有的状态
    this.tongyiState = {
      isTongyiPage: false,           // 是否为通义千问页面
      chatContainer: null,           // 聊天容器元素
      mediaContainer: null,          // 媒体容器元素
      customObserver: null,          // 通义千问专用观察器
      lastDetectionTime: 0,          // 上次检测时间
      detectionInterval: null,       // 检测定时器
      retryCount: 0,                 // 重试计数
      maxRetries: 10,                // 最大重试次数
    };

    // 绑定方法的this上下文
    this.detectTongyiMedia = this.detectTongyiMedia.bind(this);
    this.handleTongyiContentChange = this.handleTongyiContentChange.bind(this);
  }

  /**
   * 初始化通义千问专用功能
   */
  async initialize() {
    // 检查是否为通义千问页面
    if (!this.isTongyiPage()) {
      console.log('🎵🎵🎵 非通义千问页面，跳过通义千问模块初始化');
      return;
    }

    this.tongyiState.isTongyiPage = true;
    console.log('🎵🎵🎵 检测到通义千问页面，启动通义千问专用优化');

    // 设置通义千问特有的媒体检测
    this.setupTongyiMediaDetection();
    
    // 设置通义千问内容监听
    this.setupTongyiContentListener();
    
    // 延迟检测，因为通义千问页面可能动态加载媒体元素
    setTimeout(() => {
      this.detectTongyiMedia();
      console.log('🎵🎵🎵 通义千问延迟媒体检测完成');
    }, 2000);

    // 再次延迟检测，确保捕获所有可能的媒体元素
    setTimeout(() => {
      this.detectTongyiMedia();
      console.log('🎵🎵🎵 通义千问二次延迟媒体检测完成');
    }, 5000);

    console.log('🎵🎵🎵 通义千问模块初始化完成');
  }

  /**
   * 检查是否为通义千问页面
   * @returns {boolean} 是否为通义千问页面
   */
  isTongyiPage() {
    return window.location.hostname.includes('tongyi.com') && 
           window.location.pathname.includes('/efficiency');
  }

  /**
   * 设置通义千问特有的媒体检测
   */
  setupTongyiMediaDetection() {
    // 监听通义千问特有的DOM变化
    this.tongyiState.customObserver = new MutationObserver((mutations) => {
      let shouldDetect = false;
      
      mutations.forEach((mutation) => {
        // 检查是否有新的媒体相关节点添加
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // 检查是否包含媒体元素或相关类名
              if (node.querySelector && (
                node.querySelector('video, audio') ||
                node.classList.contains('media') ||
                node.classList.contains('player') ||
                node.classList.contains('audio') ||
                node.classList.contains('video') ||
                node.querySelector('[class*="media"]') ||
                node.querySelector('[class*="player"]') ||
                node.querySelector('[class*="audio"]') ||
                node.querySelector('[class*="video"]') ||
                node.querySelector('[data-testid*="media"]') ||
                node.querySelector('[data-testid*="player"]')
              )) {
                shouldDetect = true;
              }
            }
          });
        }
        
        // 检查属性变化（可能是媒体元素状态变化）
        if (mutation.type === 'attributes') {
          const target = mutation.target;
          if (target.tagName === 'VIDEO' || target.tagName === 'AUDIO') {
            shouldDetect = true;
          }
          
          // 检查可能的通义千问特有属性变化
          if (mutation.attributeName === 'class' || 
              mutation.attributeName === 'data-state' ||
              mutation.attributeName === 'data-status') {
            shouldDetect = true;
          }
        }
      });
      
      if (shouldDetect) {
        // 防抖处理，避免频繁检测
        const now = Date.now();
        if (now - this.tongyiState.lastDetectionTime > 300) {
          this.tongyiState.lastDetectionTime = now;
          setTimeout(() => this.detectTongyiMedia(), 100);
        }
      }
    });

    // 开始观察整个文档，特别关注可能的内容区域
    this.tongyiState.customObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src', 'class', 'style', 'data-state', 'data-status']
    });
  }

  /**
   * 设置通义千问内容监听
   */
  setupTongyiContentListener() {
    // 定期检测通义千问容器
    this.tongyiState.detectionInterval = setInterval(() => {
      this.detectTongyiContainers();
      
      // 如果重试次数未达到上限，继续检测
      if (this.tongyiState.retryCount < this.tongyiState.maxRetries) {
        this.detectTongyiMedia();
        this.tongyiState.retryCount++;
      }
    }, 2000);
  }

  /**
   * 检测通义千问容器元素
   */
  detectTongyiContainers() {
    // 查找通义千问聊天容器
    const chatSelectors = [
      '[class*="chat"]',
      '[class*="conversation"]',
      '[class*="message"]',
      '[class*="content"]',
      '[data-testid*="chat"]',
      '[data-testid*="conversation"]',
      '.chat-container',
      '.conversation-container',
      '.message-container'
    ];

    for (const selector of chatSelectors) {
      const container = document.querySelector(selector);
      if (container && container !== this.tongyiState.chatContainer) {
        this.tongyiState.chatContainer = container;
        console.log('🎵🎵🎵 通义千问发现聊天容器:', selector);
        this.detectTongyiMedia();
        break;
      }
    }

    // 查找通义千问媒体容器
    const mediaSelectors = [
      '[class*="media"]',
      '[class*="player"]',
      '[class*="audio"]',
      '[class*="video"]',
      '[data-testid*="media"]',
      '[data-testid*="player"]',
      '.media-container',
      '.player-container',
      '.audio-container',
      '.video-container'
    ];

    for (const selector of mediaSelectors) {
      const container = document.querySelector(selector);
      if (container && container !== this.tongyiState.mediaContainer) {
        this.tongyiState.mediaContainer = container;
        console.log('🎵🎵🎵 通义千问发现媒体容器:', selector);
        this.detectTongyiMedia();
        break;
      }
    }
  }

  /**
   * 检测通义千问特有的媒体元素
   */
  detectTongyiMedia() {
    try {
      let foundCount = 0;

      // 1. 检测标准的video和audio元素
      const standardMedia = document.querySelectorAll('video, audio');
      standardMedia.forEach(media => {
        if (this.isValidTongyiMedia(media)) {
          this.core.controlMedia(media);
          foundCount++;
        }
      });

      // 2. 检测通义千问特有的容器中的媒体元素
      if (this.tongyiState.chatContainer) {
        const chatMedia = this.tongyiState.chatContainer.querySelectorAll('video, audio');
        chatMedia.forEach(media => {
          if (this.isValidTongyiMedia(media)) {
            this.core.controlMedia(media);
            foundCount++;
          }
        });
      }

      if (this.tongyiState.mediaContainer) {
        const containerMedia = this.tongyiState.mediaContainer.querySelectorAll('video, audio');
        containerMedia.forEach(media => {
          if (this.isValidTongyiMedia(media)) {
            this.core.controlMedia(media);
            foundCount++;
          }
        });
      }

      // 3. 检测可能隐藏在iframe中的媒体元素
      foundCount += this.detectTongyiIframeMedia();

      // 4. 检测可能的Shadow DOM媒体元素
      foundCount += this.detectTongyiShadowMedia();

      // 5. 检测通义千问可能使用的特殊媒体元素
      foundCount += this.detectTongyiSpecialMedia();

      if (foundCount > 0) {
        console.log('🎵🎵🎵 通义千问模块找到媒体元素:', foundCount, '个');
        // 重置重试计数，因为找到了媒体元素
        this.tongyiState.retryCount = 0;
      }

      return foundCount;

    } catch (error) {
      console.error('🎵🎵🎵 通义千问模块检测媒体元素出错:', error);
      return 0;
    }
  }

  /**
   * 检查是否为有效的通义千问媒体元素
   * @param {HTMLMediaElement} media - 媒体元素
   * @returns {boolean} 是否有效
   */
  isValidTongyiMedia(media) {
    if (!media || typeof media.playbackRate === 'undefined') {
      return false;
    }

    // 检查媒体元素是否可见
    const style = window.getComputedStyle(media);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }

    // 检查媒体元素的尺寸（通义千问可能有很小的隐藏媒体元素）
    const rect = media.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) {
      return false;
    }

    // 检查媒体元素是否有有效的源
    if (!media.src && !media.currentSrc && media.children.length === 0) {
      return false;
    }

    return true;
  }

  /**
   * 检测通义千问iframe中的媒体元素
   * @returns {number} 找到的媒体元素数量
   */
  detectTongyiIframeMedia() {
    let count = 0;
    const iframes = document.querySelectorAll('iframe');
    
    iframes.forEach(iframe => {
      try {
        // 检查iframe是否来自通义千问相关域名
        if (iframe.src && (
          iframe.src.includes('tongyi') ||
          iframe.src.includes('aliyun') ||
          iframe.src.includes('alibaba')
        )) {
          if (iframe.contentDocument) {
            const iframeMedia = iframe.contentDocument.querySelectorAll('video, audio');
            iframeMedia.forEach(media => {
              if (this.isValidTongyiMedia(media)) {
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
   * 检测通义千问Shadow DOM中的媒体元素
   * @returns {number} 找到的媒体元素数量
   */
  detectTongyiShadowMedia() {
    let count = 0;
    
    // 查找可能包含Shadow DOM的通义千问组件
    const tongyiComponents = document.querySelectorAll(
      '[class*="tongyi"], [class*="qwen"], [class*="chat"], [class*="ai"], [class*="assistant"]'
    );
    
    tongyiComponents.forEach(component => {
      if (component.shadowRoot) {
        try {
          const shadowMedia = component.shadowRoot.querySelectorAll('video, audio');
          shadowMedia.forEach(media => {
            if (this.isValidTongyiMedia(media)) {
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
   * 检测通义千问特殊媒体元素
   * @returns {number} 找到的媒体元素数量
   */
  detectTongyiSpecialMedia() {
    let count = 0;
    
    // 查找可能的自定义媒体元素或组件
    const specialSelectors = [
      '[data-type="audio"]',
      '[data-type="video"]',
      '[role="audio"]',
      '[role="video"]',
      '[aria-label*="audio"]',
      '[aria-label*="video"]',
      '[aria-label*="播放"]',
      '[title*="播放"]'
    ];
    
    specialSelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        // 查找这些特殊元素内部的媒体元素
        const innerMedia = element.querySelectorAll('video, audio');
        innerMedia.forEach(media => {
          if (this.isValidTongyiMedia(media)) {
            this.core.controlMedia(media);
            count++;
          }
        });
      });
    });
    
    return count;
  }

  /**
   * 处理通义千问内容变化
   */
  handleTongyiContentChange() {
    // 当通义千问内容发生变化时，重新检测媒体元素
    setTimeout(() => {
      this.detectTongyiMedia();
    }, 500);
  }

  /**
   * 通义千问特有的速度变化处理
   * @param {number} speed - 新的播放速度
   */
  onSpeedChange(speed) {
    console.log('🎵🎵🎵 通义千问模块速度变化:', speed);
    
    // 检查是否有通义千问自定义的速度控件需要同步
    this.syncTongyiSpeedControls(speed);
  }

  /**
   * 同步通义千问自定义速度控件
   * @param {number} speed - 当前速度
   */
  syncTongyiSpeedControls(speed) {
    // 查找通义千问可能的速度控制按钮或显示元素
    const speedControls = document.querySelectorAll(
      '[class*="speed"], [class*="rate"], [class*="倍速"], [data-testid*="speed"], [data-testid*="rate"]'
    );
    
    speedControls.forEach(control => {
      // 如果是显示速度的元素，更新其文本
      if (control.textContent) {
        if (control.textContent.includes('x') || control.textContent.includes('倍')) {
          const newText = control.textContent
            .replace(/[\d.]+x/, `${speed.toFixed(1)}x`)
            .replace(/[\d.]+倍/, `${speed.toFixed(1)}倍`);
          if (newText !== control.textContent) {
            control.textContent = newText;
          }
        }
      }
    });
  }

  /**
   * 通义千问特有的媒体发现处理
   * @param {number} count - 发现的媒体元素数量
   */
  onMediaFound(count) {
    console.log('🎵🎵🎵 通义千问模块发现媒体元素:', count, '个');
    
    // 通义千问特有的处理逻辑
    if (count > 0) {
      // 可能需要调整通义千问界面或通知用户
      this.adjustTongyiInterface();
    }
  }

  /**
   * 调整通义千问界面
   */
  adjustTongyiInterface() {
    // 这里可以添加通义千问特有的界面调整逻辑
    // 比如隐藏通义千问自带的速度控制，避免冲突
    const tongyiSpeedButtons = document.querySelectorAll(
      '[class*="speed-button"], [class*="playback-rate"], [class*="倍速按钮"]'
    );
    
    tongyiSpeedButtons.forEach(button => {
      // 可以选择隐藏或禁用通义千问自带的速度控制
      // button.style.display = 'none';
    });
  }

  /**
   * 获取通义千问模块状态
   * @returns {Object} 通义千问模块状态
   */
  getTongyiState() {
    return {
      isTongyiPage: this.tongyiState.isTongyiPage,
      hasChatContainer: !!this.tongyiState.chatContainer,
      hasMediaContainer: !!this.tongyiState.mediaContainer,
      lastDetectionTime: this.tongyiState.lastDetectionTime,
      retryCount: this.tongyiState.retryCount
    };
  }

  /**
   * 清理通义千问模块资源
   */
  cleanup() {
    // 停止通义千问专用观察器
    if (this.tongyiState.customObserver) {
      this.tongyiState.customObserver.disconnect();
      this.tongyiState.customObserver = null;
    }

    // 清理检测定时器
    if (this.tongyiState.detectionInterval) {
      clearInterval(this.tongyiState.detectionInterval);
      this.tongyiState.detectionInterval = null;
    }

    // 重置状态
    this.tongyiState.chatContainer = null;
    this.tongyiState.mediaContainer = null;
    this.tongyiState.lastDetectionTime = 0;
    this.tongyiState.retryCount = 0;

    console.log('🎵🎵🎵 通义千问模块资源已清理');
  }
}

// 导出通义千问专用功能类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TongyiSpeedControl;
} else {
  window.TongyiSpeedControl = TongyiSpeedControl;
}