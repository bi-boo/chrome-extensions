# 视频倍速控制扩展

一个轻量级 Chrome 扩展，通过键盘快捷键（Z / X / C）快速控制 B 站、YouTube 等视频网站的播放速度。模块化架构，易于扩展新网站支持。

## ✨ 新特性 (v3.1.1)

- 🏗️ **模块化架构**: 采用全新的模块化设计，每个网站单独实现适配器
- 🎯 **网站特定优化**: 针对B站和YouTube的特殊功能进行了专门优化
- 🎨 **主题支持**: 支持深色/浅色模式，响应式设计
- 🔧 **更好的兼容性**: 改进的DOM监听和页面变化处理
- 🚀 **性能优化**: 更高效的资源管理和事件处理
- 🛡️ **回退机制**: 模块加载失败时自动启用简化模式

## 🚀 功能特性

### 快捷键控制
- **Z键**: 切换播放速度（正常速度 ↔ 上次设置的速度）
- **X键**: 减慢播放速度
- **C键**: 加快播放速度
- **T键**: 宽屏模式切换（部分网站支持）

### 扩展全局快捷键（可在 Chrome 扩展页面自定义）
- **Ctrl+Shift+Z**: 切换播放速度
- **Ctrl+Shift+X**: 减慢播放速度
- **Ctrl+Shift+U**: 加快播放速度

### 智能速度控制
- 🎯 智能步长调整：根据当前速度自动选择合适的调整幅度
- 📊 预设速度点：0.5x, 0.7x, 1.0x, 1.2x, 1.5x, 2.0x, 2.5x, 3.0x, 4.0x, 5.0x, 6.0x, 8.0x
- 🔄 速度记忆：记住上次设置的播放速度
- 💡 视觉提示：实时显示当前播放速度

## 🏗️ 架构设计

### 模块结构
```
js/
├── core/                          # 核心模块
│   ├── video-controller.js        # 视频控制器基类
│   ├── site-adapter.js           # 网站适配器基类
│   └── video-control-manager.js   # 控制管理器
├── adapters/                      # 网站适配器
│   ├── bilibili-adapter.js       # B站适配器
│   └── youtube-adapter.js        # YouTube适配器
├── content.js                     # 主入口文件
└── background.js                  # 后台脚本
```

### 核心组件

#### VideoController (视频控制器)
- 提供通用的视频播放速度控制功能
- 管理播放速度状态和提示显示
- 实现智能步长计算和速度调整

#### SiteAdapter (网站适配器基类)
- 定义网站特定功能的通用接口
- 处理视频元素查找和播放器容器定位
- 管理输入框焦点状态和键盘事件

#### VideoControlManager (控制管理器)
- 统一管理所有网站适配器
- 自动检测当前网站并激活对应适配器
- 处理键盘事件和扩展消息

### 网站适配器

#### BilibiliAdapter (B站适配器)
- 支持B站特有的播放器结构
- 监听B站原生速度控制变化
- 处理B站SPA路由变化
- 优化弹幕输入框焦点处理

#### YouTubeAdapter (YouTube适配器)
- 适配YouTube播放器API
- 监听YouTube页面导航事件
- 处理YouTube特有的DOM结构
- 支持YouTube剧场模式切换

## 🎨 样式系统

### 主题支持
- **自动主题**: 根据系统设置自动切换深色/浅色模式
- **网站主题**: B站蓝色主题、YouTube红色主题
- **响应式设计**: 适配不同屏幕尺寸
- **无障碍支持**: 高对比度模式、减少动画模式

### 视觉提示
- 🎯 智能定位：自动附加到播放器容器
- 🌈 状态颜色：不同速度显示不同颜色
- ✨ 流畅动画：淡入淡出效果
- 📱 响应式：移动端适配

## 🔧 开发指南

### 添加新网站支持

1. 创建新的适配器文件：
```javascript
// js/adapters/example-adapter.js
class ExampleAdapter extends SiteAdapter {
  constructor() {
    super('示例网站');
    this.config = {
      videoSelectors: ['video'],
      playerContainers: ['.player'],
      // ... 其他配置
    };
  }
  
  isMatch() {
    return location.hostname.includes('example.com');
  }
  
  // 实现网站特定的方法
}
```

2. 在主入口文件中注册适配器：
```javascript
// js/content.js
videoControlManager.registerAdapter(new ExampleAdapter());
```

### 调试功能

在浏览器控制台中使用以下命令进行调试：

```javascript
// 查看系统状态
videoControlDebug();

// 获取当前适配器
videoControlManager.getCurrentAdapter();

// 获取视频控制器
videoControlManager.getVideoController();
```

## 📦 安装方法

### 开发者模式安装
1. 打开Chrome浏览器，进入 `chrome://extensions/`
2. 开启右上角的「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择项目文件夹
5. 扩展安装完成

### 使用方法
1. 打开支持的视频网站（B站、YouTube等）
2. 播放视频
3. 使用快捷键控制播放速度：
   - `Z` - 切换速度
   - `X` - 减速
   - `C` - 加速
   - `T` - 宽屏切换

## 🌐 支持的网站

- ✅ **Bilibili (哔哩哔哩)**: 完整支持，包括弹幕输入框处理
- ✅ **YouTube**: 完整支持，包括剧场模式切换
- ✅ **通用网站**: 基础视频播放速度控制

## 🔄 版本历史

### v3.1.1 (当前版本)
- 🐛 修复全局快捷键与系统复制/剪切/撤销冲突（改为 Ctrl+Shift）
- 🐛 修复消息监听器重复注册导致速度命令执行两次的问题
- 🐛 修复 Z 键在初始状态下切换无效的问题（默认目标速度改为 2.0x）
- ⚡ MutationObserver 增加 300ms 防抖，降低 SPA 页面 CPU 占用
- 🔧 删除未使用的 `adjustToNearestPreset` 方法

### v3.1.0
- 🏗️ 重构为模块化架构
- 🎯 为每个网站实现专用适配器
- 🎨 优化CSS样式，支持主题切换
- 🔧 改进错误处理和回退机制

### v3.0
- 基础功能实现，支持B站和YouTube
- 键盘快捷键控制

## 🤝 贡献指南

欢迎提交Issue和Pull Request！

### 开发环境
1. Clone项目到本地
2. 在Chrome中加载扩展
3. 修改代码后刷新扩展
4. 测试功能是否正常

### 代码规范
- 使用中文注释
- 遵循模块化设计原则
- 保持代码简洁易读
- 添加适当的错误处理

## 📄 许可证

本项目采用 MIT 许可证。

## 🙏 致谢

感谢所有为这个项目做出贡献的开发者！

---

**享受更流畅的视频观看体验！** 🎬✨