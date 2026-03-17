# Chrome 扩展合集

我日常使用的 Chrome 扩展，解决自己遇到的效率问题。代码开源，欢迎取用。

---

## 扩展列表

### 1. 视频倍速控制 · chrome-video-speed

**Z / X / C 快捷键控制 B 站、YouTube 播放速度**

- `Z` 切换速度（正常 ↔ 上次速度）
- `X` 减速 / `C` 加速，智能步长自动适配
- 支持 B 站、YouTube、小红书、Twitter 视频
- 模块化适配器架构，易于扩展新网站

→ [`chrome-video-speed/`](./chrome-video-speed)

---

### 2. 音频快捷倍速 · audio-speed-extension

**Z / X / C 控制飞书妙记、通义千问的音视频速度**

- 功能与快捷键和「视频倍速控制」一致
- 专门适配飞书妙记和通义千问效率的播放器
- 支持 `Ctrl+Shift+数字` 快速跳转预设速度

→ [`audio-speed-extension/`](./audio-speed-extension)

---

### 3. 对话框动感光圈 · ai-input-glow

**为 ChatGPT、Gemini、Grok 输入框加上彩色流光描边**

- 输入框边框显示彩色渐变流光动画
- 亮色 / 暗色模式自动适配
- 极简实现：1 个 CSS + 1 个 JS，不影响原有布局

→ [`ai-input-glow/`](./ai-input-glow)

---

## 安装方法

所有扩展均通过 Chrome 开发者模式安装（尚未上架 Chrome 商店）：

1. 下载本仓库（`Code → Download ZIP` 解压，或 `git clone`）
2. 打开 Chrome，进入 `chrome://extensions/`
3. 开启右上角「开发者模式」
4. 点击「加载已解压的扩展程序」
5. 选择对应插件的子目录（如 `chrome-video-speed/`）

---

## License

MIT
