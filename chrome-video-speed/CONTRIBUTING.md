# 贡献指南

感谢你对本项目感兴趣！以下是参与贡献的步骤和规范。

## 开始之前

1. Fork 本仓库
2. 克隆到本地：`git clone https://github.com/<your-username>/chrome-video-speed.git`
3. 在 Chrome 中加载扩展：
   - 打开 `chrome://extensions/`
   - 开启「开发者模式」
   - 点击「加载已解压的扩展程序」，选择项目文件夹

## 添加新网站适配器

这是最常见的贡献类型。步骤如下：

**第一步**：在 `js/adapters/` 目录下新建 `<网站名>-adapter.js`：

```javascript
class ExampleAdapter extends SiteAdapter {
  constructor() {
    super('示例网站');
    this.config = {
      videoSelectors: ['video', '.player video'],
      playerContainers: ['.player-container'],
      inputSelectors: ['input[type="text"]', 'textarea'],
      wideScreenSelector: null,
    };
  }

  isMatch() {
    return location.hostname.includes('example.com');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ExampleAdapter;
} else {
  window.ExampleAdapter = ExampleAdapter;
}
```

**第二步**：在 `manifest.json` 的 `content_scripts.matches` 中添加网站域名，`js` 数组中引入新适配器文件。

**第三步**：在 `js/content.js` 的 `initializeVideoControl` 函数中注册适配器：

```javascript
if (typeof ExampleAdapter !== 'undefined') {
  videoControlManager.registerAdapter(new ExampleAdapter());
}
```

## 提交规范

- **分支命名**：`feat/网站名-adapter`、`fix/问题描述`
- **Commit 信息**：一句话说清楚做了什么，例如：
  - `feat: add NeteaseMusic adapter`
  - `fix: bilibili adapter not finding video after page switch`
- **每个 PR 只做一件事**，避免混合多个无关改动

## 提交 PR

1. 确保在目标网站上测试过基本功能（速度增减、Z 键切换、输入框焦点时不触发快捷键）
2. 在 PR 描述中说明测试过的场景
3. 如需新增权限（`manifest.json` 的 `permissions`），请在 PR 中说明原因

## 报告 Bug

请在 [Issues](../../issues) 中提交，包含：
- 浏览器版本
- 出问题的网站 URL（或网站名）
- 复现步骤
- 期望行为 vs 实际行为
