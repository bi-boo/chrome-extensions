/**
 * 视频控制器核心模块
 * 提供通用的视频播放速度控制功能
 * @version 3.1.0
 */

class VideoController {
  constructor() {
    // 播放速度相关配置
    this.currentRate = 10; // 使用10倍数表示，10=1.0x
    this.lastRate = 20; // 默认切换目标：2.0x
    this.MIN_RATE = 2; // 0.2x
    this.MAX_RATE = 80; // 8.0x
    
    // 预设速度数组
    this.PRESET_SPEEDS = [5, 7, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80];
    
    // 状态管理
    this.isActive = true;
    this.video = null;
    this.tipTimer = null;
    
    // 初始化提示元素
    this.initTipElement();
  }

  /**
   * 初始化提示元素
   */
  initTipElement() {
    this.tip = document.createElement('div');
    this.tip.style.cssText = `
      position: absolute !important;
      left: 50% !important;
      bottom: 60px !important;
      transform: translateX(-50%) !important;
      background: rgba(0, 0, 0, 0.85) !important;
      color: #fff !important;
      padding: 12px 24px !important;
      border-radius: 8px !important;
      font-size: 16px !important;
      line-height: 1.4 !important;
      max-width: 220px !important;
      min-width: 120px !important;
      text-align: center !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      z-index: 2147483647 !important;
      opacity: 0 !important;
      transition: opacity 0.3s ease !important;
      pointer-events: none !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif !important;
      font-weight: 500 !important;
    `;
  }

  /**
   * 设置视频元素
   * @param {HTMLVideoElement} videoElement - 视频元素
   */
  setVideoElement(videoElement) {
    this.video = videoElement;
    if (videoElement) {
      this.currentRate = Math.round(videoElement.playbackRate * 10);
    }
  }

  /**
   * 设置播放速度
   * @param {number} rate10 - 10倍数表示的速度
   */
  setPlaybackRate(rate10) {
    if (!this.video) {
      console.log('未找到视频播放器');
      return;
    }
    
    // 将10倍数转换为实际速度
    const realRate = rate10 / 10;
    
    // 设置视频播放速度
    this.video.playbackRate = realRate;
    this.currentRate = rate10;
    
    // 显示提示
    this.showTip(`播放速度: ${realRate.toFixed(1)}x`);
  }

  /**
   * 显示提示信息
   * @param {string} text - 提示文本
   */
  showTip(text) {
    if (!this.tip.parentElement || !this.tip.isConnected) {
      this.attachTipToPlayer();
    }
    
    if (!this.tip.parentElement || !this.tip.isConnected) {
      document.body.appendChild(this.tip);
      this.tip.style.position = 'fixed';
      this.tip.style.top = '50%';
      this.tip.style.left = '50%';
      this.tip.style.transform = 'translate(-50%, -50%)';
    }
    
    const rate = parseFloat(text.match(/([\d.]+)x/)?.[1] || '1.0');
    
    // 根据速度显示不同颜色
    let color = '#fff';
    if (rate < 1) color = '#87CEEB';      // 慢速 - 浅蓝色
    else if (rate > 2) color = '#FFB6C1'; // 快速 - 浅粉色
    
    this.tip.style.color = color;
    this.tip.textContent = text;
    this.tip.style.opacity = '1';
    this.tip.style.zIndex = '2147483647';
    
    clearTimeout(this.tipTimer);
    this.tipTimer = setTimeout(() => {
      this.tip.style.opacity = '0';
    }, 1500);
  }

  /**
   * 将提示附加到播放器容器
   * 默认实现，适配器可以重写此方法
   */
  attachTipToPlayer() {
    if (this.tip.parentElement) return;
    
    // 默认附加到body
    document.body.appendChild(this.tip);
    this.tip.style.position = 'fixed';
    this.tip.style.top = '50%';
    this.tip.style.left = '50%';
    this.tip.style.transform = 'translate(-50%, -50%)';
  }

  /**
   * 智能步长计算
   * @param {number} rate10 - 当前速度（10倍数）
   * @param {boolean} isIncreasing - 是否为加速
   * @returns {number} 步长
   */
  getStep(rate10, isIncreasing = true) {
    const real = rate10 / 10;
    
    if (isIncreasing) {
      // 加速时的步长
      if (real < 1) return 1;   // 0-1，步长0.1
      if (real < 3) return 2;   // 1-3，步长0.2
      if (real < 5) return 5;   // 3-5，步长0.5
      return 10;                // 5-8，步长1.0
    } else {
      // 减速时的步长
      if (real <= 1) return 1;  // 0-1，步长0.1
      if (real <= 3) return 2;  // 1-3，步长0.2
      if (real <= 5) return 5;  // 3-5，步长0.5
      return 10;                // 5-8，步长1.0
    }
  }

  /**
   * 减速功能
   */
  decreaseSpeed() {
    if (!this.video) {
      console.log('未找到视频播放器');
      return;
    }
    
    this.currentRate = Math.round(10 * this.video.playbackRate);
    const step = this.getStep(this.currentRate, false);
    let newRate = this.currentRate - step;
    
    // 确保不会跳过关键速度点
    if (this.currentRate > 30 && newRate < 30) newRate = 30; // 确保经过3.0x
    if (this.currentRate > 10 && newRate < 10) newRate = 10; // 确保经过1.0x
    
    newRate = Math.max(newRate, this.MIN_RATE);
    
    this.setPlaybackRate(newRate);
    this.lastRate = newRate;
  }

  /**
   * 加速功能
   */
  increaseSpeed() {
    if (!this.video) {
      console.log('未找到视频播放器');
      return;
    }
    
    this.currentRate = Math.round(10 * this.video.playbackRate);
    const step = this.getStep(this.currentRate, true);
    let newRate = this.currentRate + step;
    
    // 确保不会跳过关键速度点
    if (this.currentRate < 10 && newRate > 10) newRate = 10; // 确保经过1.0x
    if (this.currentRate < 30 && newRate > 30) newRate = 30; // 确保经过3.0x
    
    newRate = Math.min(newRate, this.MAX_RATE);
    
    this.setPlaybackRate(newRate);
    this.lastRate = newRate;
  }

  /**
   * 切换速度（正常速度和上次速度之间切换）
   */
  toggleSpeed() {
    if (!this.video) {
      console.log('未找到视频播放器');
      return;
    }
    
    const newRate = this.video.playbackRate === 1.0 ? this.lastRate : 10;
    this.setPlaybackRate(newRate);
  }

  /**
   * 重置播放速度
   */
  resetSpeed() {
    if (!this.video) {
      return;
    }
    
    this.setPlaybackRate(10); // 重置为1.0x
  }

  /**
   * 设置激活状态
   * @param {boolean} active - 是否激活
   */
  setActive(active) {
    this.isActive = active;
  }

  /**
   * 获取当前状态
   * @returns {boolean} 是否激活
   */
  getActive() {
    return this.isActive;
  }

}

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
  module.exports = VideoController;
} else {
  window.VideoController = VideoController;
}
