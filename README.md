# X 一键拉黑 (x-plus)

一个极简的 Chrome 扩展（Manifest V3）：在 X (Twitter) 的每条推文右上角「···」菜单前插入一个**一键拉黑**按钮，点一下即可拉黑发帖用户，省去手动展开菜单的步骤。

## 效果预览

每条推文的「···」前都会出现「拉黑」按钮：

![效果预览](./docs/screenshot.png)

## 特性

- **一键拉黑**：在每条推文上注入图标按钮，点击直接走 X 自带的屏蔽流程。
- **不碰私有 API**：不调用 X 的内部接口、不涉及鉴权，纯靠模拟点击官方的「caret → 屏蔽 → 确认」流程，最稳定。
- **保留二次确认**：保留 X 原生确认弹窗，避免误点（拉黑是有副作用的操作）。
- **动态加载兼容**：用 `MutationObserver` 监听时间线，新推文自动注入按钮。
- **多语言**：同时匹配「屏蔽」与「Block @」，并排除「取消屏蔽 / Unblock」。
- **贴合视觉**：图标按钮复刻 X 原生 caret 的圆形 hover（灰色默认、红色悬停）。

## 安装（开发者模式）

1. 下载或 `git clone` 本仓库。
2. 打开 Chrome，访问 `chrome://extensions`。
3. 打开右上角的「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择本仓库文件夹。
5. 打开 [x.com](https://x.com)，即可在每条推文上看到拉黑图标。

## 文件结构

```
x-plus/
├── manifest.json   # MV3 配置，host_permissions 含 x.com + twitter.com
├── content.js      # 全部逻辑：注入按钮 / 拉黑流程 / 轮询等待 / 扫描 + observer
├── README.md
└── LICENSE
```

## 工作原理

注入位置为每条 `article[data-testid="tweet"]`，找到 `[data-testid="caret"]` 并把自定义按钮 `insertBefore` 到它前面。点击后依次：

1. `caret.click()` 打开下拉菜单；
2. 在 `[data-testid="Dropdown"] [role="menuitem"]` 中找到「屏蔽 / Block @」并点击；
3. 等待 `[data-testid="confirmationSheetConfirm"]` 确认弹窗（**不自动跳过**，由用户确认）。

## 已知风险 / 待办

- **选择器脆弱性**：X 会不定期改 `data-testid` 与菜单文案。失效时优先检查 `caret` / `Dropdown menuitem` / `confirmationSheetConfirm` 三处（已集中在 `content.js` 的 `SEL` 常量里），并查看 console 中 `[QuickBlock]` 前缀的日志。
- **轮询等待**：当前 `waitFor` 用 80ms 轮询 + 超时静默失败，后续可改为局部 `MutationObserver`。
- **详情页验证**：MVP 主要在时间线推文测试，`/status/` 详情页的 caret 结构建议实测确认。

## 路线图（可选增强）

- 自定义确认弹框（�