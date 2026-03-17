# 音频快捷倍速 - Chrome 扩展

通过键盘快捷键快速调整飞书妙记、通义千问等网页的音视频播放速度。

## 功能特性

- **一键切换**：`Z` 键在正常速度与上次使用速度之间快速切换
- **精细调速**：`X` 减速、`C` 加速，自动适配步长
- **Ctrl+Shift+数字**：快速跳转到预设速度（0.5x ～ 3.0x）
- **速度记忆**：记住上次使用的自定义速度，切换更顺手
- **实时生效**：选项页修改设置后无需刷新页面立即生效
- **模块化架构**：核心模块 + 网站适配器，易于扩展新站点

## 支持站点

| 网站 | 地址 |
|------|------|
| 飞书妙记 | `https://*.feishu.cn/minutes/*` |
| 通义千问效率 | `https://www.tongyi.com/efficiency/*` |

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Z` | 切换正常速度 / 上次自定义速度 |
| `X` | 减速（步长 0.1x，超过 2x 后步长 0.2x） |
| `C` | 加速（步长 0.1x，超过 2x 后步长 0.2x） |
| `Ctrl+Shift+1` | 0.5x |
| `Ctrl+Shift+2` | 0.75x |
| `Ctrl+Shift+3` | 1.0x（正常速度） |
| `Ctrl+Shift+4` | 1.25x |
| `Ctrl+Shift+5` | 1.5x |
| `Ctrl+Shift+6` | 2.0x |
| `Ctrl+Shift+7` | 2.5x |
| `Ctrl+Shift+8` | 3.0x |

## 安装方法

### 从源码安装（开发者模式）

1. 下载本仓库：点击右上角 **Code → Download ZIP** 并解压，或使用 `git clone`
2. 打开 Chrome，进入 `chrome://extensions/`
3. 开启右上角「开发者模式」
4. 点击「加载已解压的扩展程序」，选择解压后的文件夹
5. 扩展图标出现在工具栏后即可使用

## 项目结构

```
.
├── manifest.json          # 扩展配置（Manifest V3）
├── background/
│   └── background.js      # Service Worker，管理存储初始化
├── content/
│   └── content.js         # 内容脚本主入口，协调各模块
├── modules/
│   ├── core.js            # 核心模块：键盘监听、媒体检测、速度控制
│   ├── feishu.js          # 飞书妙记专用适配器
│   └── tongyi.js          # 通义千问专用适配器
├── options/
│   ├── options.html       # 选项页面
│   └── options.js         # 选项页逻辑
└── icons/                 # 扩展图标
```

## 扩展支持新站点

在 `modules/` 下新建适配器文件，参照 `feishu.js` 或 `tongyi.js` 实现，再在 `manifest.json` 的 `content_scripts.matches` 和 `content_scripts.js` 中注册即可。

## License

[MIT](LICENSE)
