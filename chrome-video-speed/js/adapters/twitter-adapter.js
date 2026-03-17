/**
 * Twitter/X 视频控制适配器
 * 处理 Twitter/X 的视频播放控制逻辑，支持时间线多视频场景
 * @version 3.1.0
 */

class TwitterAdapter extends SiteAdapter {
  constructor() {
    super('Twitter/X');

    this.config = {
      videoSelectors: [
        '[data-testid="videoPlayer"] video',
        'video'
      ],
      playerContainers: [
        '[data-testid="videoPlayer"]'
      ],
      inputSelectors: []
    };

    this.lastKnownUrl = location.href;
    this.scrollThrottleTimer = null;
  }

  /**
   * 检测是否为 Twitter/X
   * @returns {boolean}
   */
  isMatch() {
    return location.hostname.includes('x.com') ||
           location.hostname.includes('twitter.com');
  }

  /**
   * 查找视频元素
   * 时间线上可能同时存在多个视频，通过视口可见度智能选择
   * @returns {HTMLVideoElement|null}
   */
  findVideoElement() {
    const allVideos = Array.from(document.querySelectorAll('video'));
    if (allVideos.length === 0) return null;

    // 计算元素在视口中的可见比例
    const visibilityRatio = (el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 100 || rect.height < 60) return 0;
      const visibleTop = Math.max(0, rect.top);
      const visibleBottom = Math.min(window.innerHeight, rect.bottom);
      const visibleLeft = Math.max(0, rect.left);
      const visibleRight = Math.min(window.innerWidth, rect.right);
      const visibleH = Math.max(0, visibleBottom - visibleTop);
      const visibleW = Math.max(0, visibleRight - visibleLeft);
      const visibleArea = visibleW * visibleH;
      const totalArea = rect.width * rect.height;
      return totalArea > 0 ? visibleArea / totalArea : 0;
    };

    // 优先：正在播放且可见度最高的
    const playingVideos = allVideos.filter(v => !v.paused);
    if (playingVideos.length > 0) {
      return playingVideos.reduce((best, v) => {
        return visibilityRatio(v) >= visibilityRatio(best) ? v : best;
      });
    }

    // 次优：可见度最高且有 src 的（尺寸 > 100x60）
    const candidates = allVideos.filter(v => {
      const rect = v.getBoundingClientRect();
      return v.src && rect.width > 100 && rect.height > 60;
    });
    if (candidates.length > 0) {
      return candidates.reduce((best, v) => {
        return visibilityRatio(v) >= visibilityRatio(best) ? v : best;
      });
    }

    return allVideos[0] || null;
  }

  /**
   * 查找播放器容器
   * @returns {HTMLElement|null}
   */
  findPlayerContainer() {
    // 先尝试 data-testid="videoPlayer"
    const video = this.findVideoElement();
    if (!video) return null;

    // 向上查找 videoPlayer 容器
    let node = video.parentElement;
    while (node && node !== document.body) {
      if (node.dataset && node.dataset.testid === 'videoPlayer') {
        return node;
      }
      node = node.parentElement;
    }

    // 退而求其次：找尺寸合理的容器
    node = video.parentElement;
    while (node && node !== document.body) {
      const rect = node.getBoundingClientRect();
      if (rect.width > 200 && rect.height > 100) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  /**
   * 焦点处理
   * Twitter 使用 contenteditable 推文编辑器、搜索框、DM 输入框
   */
  setupFocusHandlers() {
    document.addEventListener('focusin', (e) => {
      const target = e.target;
      if (!target || !this.videoController) return;
      const tag = target.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA';
      const isEditable = target.contentEditable === 'true';
      const isRole = target.getAttribute('role') === 'textbox';
      if (isInput || isEditable || isRole) {
        this.videoController.setActive(false);
      }
    });

    document.addEventListener('focusout', (e) => {
      const target = e.target;
      if (!target || !this.videoController) return;
      const tag = target.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA';
      const isEditable = target.contentEditable === 'true';
      const isRole = target.getAttribute('role') === 'textbox';
      if (isInput || isEditable || isRole) {
        this.videoController.setActive(true);
      }
    });
  }

  /**
   * 将提示元素附加到当前视频的容器
   * 每次调用都强制移动 tip，确保跟随当前帖子而非停留在旧容器
   * @param {HTMLElement} tipElement
   */
  attachTipToPlayer(tipElement) {
    const container = this.findPlayerContainer();
    if (!container) {
      super.attachTipToPlayer(tipElement);
      return;
    }

    // 如果 tip 已经在正确的容器里，无需移动
    if (tipElement.parentElement === container) return;

    // 从旧容器移除，再挂到新容器
    if (tipElement.parentElement) {
      tipElement.parentElement.removeChild(tipElement);
    }

    try {
      if (getComputedStyle(container).position === 'static') {
        container.style.position = 'relative';
      }
      tipElement.style.zIndex = '2147483647';
      container.appendChild(tipElement);
    } catch (e) {
      super.attachTipToPlayer(tipElement);
    }
  }

  /**
   * 初始化 Twitter 特有逻辑
   */
  initialize() {
    console.log('Twitter/X 视频控制适配器已初始化');
    super.initialize();
    this.observeTwitterPageChanges();
    this.setupScrollHandler();
  }

  /**
   * 节流 scroll 监听：滚动停止后重新检测最可见的视频
   */
  setupScrollHandler() {
    window.addEventListener('scroll', () => {
      if (this.scrollThrottleTimer) return;
      this.scrollThrottleTimer = setTimeout(() => {
        this.scrollThrottleTimer = null;
        this.handlePageChange();
      }, 500);
    }, { passive: true });
  }

  /**
   * 监听 Twitter SPA 页面变化
   */
  observeTwitterPageChanges() {
    // URL 轮询检测路由变化
    const checkUrlChange = () => {
      if (location.href !== this.lastKnownUrl) {
        this.lastKnownUrl = location.href;
        console.log('Twitter/X 页面已切换，重新初始化');
        setTimeout(() => {
          this.handlePageChange();
        }, 1000);
      }
    };
    setInterval(checkUrlChange, 1000);

    // MutationObserver：检测新 videoPlayer 或 video 元素插入
    const observer = new MutationObserver((mutations) => {
      let shouldUpdate = false;
      for (const mutation of mutations) {
        if (mutation.type !== 'childList') continue;
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          const isVideoPlayer = node.dataset && node.dataset.testid === 'videoPlayer';
          const hasVideo = node.tagName === 'VIDEO' ||
                          (node.querySelector && node.querySelector('video, [data-testid="videoPlayer"]'));
          if (isVideoPlayer || hasVideo) {
            shouldUpdate = true;
            break;
          }
        }
        if (shouldUpdate) break;
      }

      if (shouldUpdate) {
        setTimeout(() => {
          this.handlePageChange();
        }, 600);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TwitterAdapter;
} else {
  window.TwitterAdapter = TwitterAdapter;
}
