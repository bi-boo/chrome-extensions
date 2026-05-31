/**
 * 小红书视频控制适配器
 * 处理小红书的视频播放控制逻辑，重点支持弹窗浮层场景
 * @version 3.1.0
 */

class XiaohongshuAdapter extends SiteAdapter {
  constructor() {
    super('小红书');

    this.config = {
      videoSelectors: ['video'],
      playerContainers: ['video'],
      inputSelectors: []
    };

    this.lastKnownUrl = location.href;
    this.scrollThrottleTimer = null;
  }

  /**
   * 检测是否为小红书
   * @returns {boolean}
   */
  isMatch() {
    return location.hostname.includes('xiaohongshu.com') ||
           location.hostname.includes('xhslink.com');
  }

  /**
   * 查找视频元素
   * 优先选弹窗浮层中的视频，其次选正在播放的，再选有 src 的，最后选可见面积最大的
   * @returns {HTMLVideoElement|null}
   */
  findVideoElement() {
    const allVideos = Array.from(document.querySelectorAll('video'));
    if (allVideos.length === 0) return null;

    // 判断元素是否处于弹窗/浮层中（祖先有 fixed/absolute 定位且 z-index 较高）
    const isInOverlay = (el) => {
      let node = el.parentElement;
      while (node && node !== document.body) {
        const style = getComputedStyle(node);
        const zIndex = parseInt(style.zIndex, 10);
        if ((style.position === 'fixed' || style.position === 'absolute') &&
            !isNaN(zIndex) && zIndex > 10) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    // 优先：弹窗中正在播放的
    const overlayPlaying = allVideos.find(v => isInOverlay(v) && !v.paused);
    if (overlayPlaying) return overlayPlaying;

    // 次优：弹窗中有 src 的
    const overlayWithSrc = allVideos.find(v => isInOverlay(v) && v.src);
    if (overlayWithSrc) return overlayWithSrc;

    // 其次：任意正在播放的
    const playing = allVideos.find(v => !v.paused);
    if (playing) return playing;

    // 再次：有 src 的
    const withSrc = allVideos.find(v => v.src);
    if (withSrc) return withSrc;

    // 最后：可见面积最大的
    let best = null;
    let bestArea = 0;
    for (const v of allVideos) {
      const rect = v.getBoundingClientRect();
      const area = rect.width * rect.height;
      if (area > bestArea) {
        bestArea = area;
        best = v;
      }
    }
    return best;
  }

  /**
   * 查找播放器容器
   * 从视频元素向上找到尺寸合理的容器
   * @returns {HTMLElement|null}
   */
  findPlayerContainer() {
    const video = this.findVideoElement();
    if (!video) return null;

    let parent = video.parentElement;
    while (parent && parent !== document.body) {
      const rect = parent.getBoundingClientRect();
      if (rect.width > 200 && rect.height > 150) {
        return parent;
      }
      parent = parent.parentElement;
    }
    return null;
  }

  /**
   * 焦点处理
   * 使用事件委托在 document 级处理 contenteditable、input、textarea
   */
  setupFocusHandlers() {
    document.addEventListener('focusin', (e) => {
      const target = e.target;
      if (!target) return;
      const tag = target.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA';
      const isEditable = target.contentEditable === 'true';
      if ((isInput || isEditable) && this.videoController) {
        this.videoController.setActive(false);
      }
    });

    document.addEventListener('focusout', (e) => {
      const target = e.target;
      if (!target) return;
      const tag = target.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA';
      const isEditable = target.contentEditable === 'true';
      if ((isInput || isEditable) && this.videoController) {
        this.videoController.setActive(true);
      }
    });
  }

  /**
   * 将提示元素附加到播放器，确保弹窗场景下 z-index 足够高
   * @param {HTMLElement} tipElement
   */
  attachTipToPlayer(tipElement) {
    const container = this.findPlayerContainer();
    if (!container) {
      super.attachTipToPlayer(tipElement);
      return;
    }

    if (tipElement.parentElement === container && tipElement.isConnected) return;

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
   * 初始化小红书特有逻辑
   */
  initialize() {
    console.log('小红书视频控制适配器已初始化');
    super.initialize();
    this.observeXhsPageChanges();
  }

  /**
   * 监听小红书页面变化（SPA + 弹窗浮层）
   */
  observeXhsPageChanges() {
    // URL 轮询检测路由变化
    const checkUrlChange = () => {
      if (location.href !== this.lastKnownUrl) {
        this.lastKnownUrl = location.href;
        console.log('小红书页面已切换，重新初始化');
        setTimeout(() => {
          this.handlePageChange();
        }, 800);
      }
    };
    setInterval(checkUrlChange, 1000);

    // MutationObserver：检测新 video 元素或弹窗浮层插入
    const observer = new MutationObserver((mutations) => {
      let shouldUpdate = false;
      for (const mutation of mutations) {
        if (mutation.type !== 'childList') continue;
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          if (node.tagName === 'VIDEO' ||
              (node.querySelector && node.querySelector('video'))) {
            shouldUpdate = true;
            break;
          }
        }
        if (shouldUpdate) break;
      }

      if (shouldUpdate) {
        setTimeout(() => {
          this.handlePageChange();
        }, 500);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }
}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = XiaohongshuAdapter;
} else {
  window.XiaohongshuAdapter = XiaohongshuAdapter;
}
