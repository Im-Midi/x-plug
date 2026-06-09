(function () {
  "use strict";

  const BTN_FLAG = "data-quickblock-injected";

  // ---- 选择器集中配置：X 改版时优先改这里 ----
  const SEL = {
    tweet: 'article[data-testid="tweet"]',
    caret: '[data-testid="caret"]',
    menuItem: '[data-testid="Dropdown"] [role="menuitem"]',
    confirm: '[data-testid="confirmationSheetConfirm"]',
  };
  // 菜单文案：命中「屏蔽 / Block @」，排除「取消屏蔽 / Unblock」
  const RE_BLOCK = /屏蔽|Block @/;
  const RE_UNBLOCK = /取消屏蔽|Unblock/;

  const log = (...args) => console.debug("[QuickBlock]", ...args);

  // ---- 图标 SVG：circle-slash（禁止/拉黑），用 currentColor 控色 ----
  const BLOCK_ICON =
    '<svg viewBox="0 0 24 24" width="18.75" height="18.75" aria-hidden="true" ' +
    'style="fill:none;stroke:currentColor;stroke-width:2;">' +
    '<circle cx="12" cy="12" r="9.25"></circle>' +
    '<line x1="5.4" y1="5.4" x2="18.6" y2="18.6"></line>' +
    "</svg>";

  // 给单条推文注入按钮
  function injectButton(tweet) {
    try {
      if (tweet.getAttribute(BTN_FLAG)) return;

      const caret = tweet.querySelector(SEL.caret);
      if (!caret || !caret.parentElement) return;

      tweet.setAttribute(BTN_FLAG, "1");

      const btn = document.createElement("div");
      btn.setAttribute("role", "button");
      btn.setAttribute("tabindex", "0");
      btn.setAttribute("aria-label", "一键拉黑该用户");
      btn.title = "一键拉黑该用户";
      btn.className = "quickblock-btn";
      btn.innerHTML = BLOCK_ICON;

      const onActivate = (e) => {
        e.preventDefault();
        e.stopPropagation();
        blockUser(tweet, caret);
      };
      btn.addEventListener("click", onActivate);
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") onActivate(e);
      });

      // 插到 caret 前面
      caret.parentElement.insertBefore(btn, caret);
    } catch (err) {
      log("injectButton 失败:", err);
    }
  }

  // 执行拉黑流程：点 caret 打开菜单 -> 点「屏蔽」-> 确认
  function blockUser(tweet, caret) {
    try {
      caret.click(); // 打开下拉菜单

      waitFor(
        () =>
          [...document.querySelectorAll(SEL.menuItem)].find(
            (el) => RE_BLOCK.test(el.textContent) && !RE_UNBLOCK.test(el.textContent)
          ),
        (blockItem) => {
          blockItem.click();
          // 保留原生二次确认弹窗，不自动跳过
          waitFor(
            () => document.querySelector(SEL.confirm),
            (confirmBtn) => confirmBtn.click(),
            2000,
            "确认弹窗未出现"
          );
        },
        2000,
        "菜单中未找到「屏蔽」项"
      );
    } catch (err) {
      log("blockUser 失败:", err);
    }
  }

  // 轮询等待元素出现，超时打日志便于排查
  function waitFor(getter, cb, timeout, failMsg) {
    const start = Date.now();
    const timer = setInterval(() => {
      let el = null;
      try {
        el = getter();
      } catch (err) {
        log("waitFor getter 异常:", err);
      }
      if (el) {
        clearInterval(timer);
        cb(el);
      } else if (Date.now() - start > timeout) {
        clearInterval(timer);
        if (failMsg) log("超时:", failMsg);
      }
    }, 80);
  }

  function scan() {
    document.querySelectorAll(SEL.tweet).forEach(injectButton);
  }

  // ---- 一次性注入图标按钮样式：复刻 caret 圆形 hover ----
  function injectStyle() {
    if (document.getElementById("quickblock-style")) return;
    const style = document.createElement("style");
    style.id = "quickblock-style";
    style.textContent = `
      .quickblock-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 34.75px;
        height: 34.75px;
        margin: -4px 2px -4px -4px;
        border-radius: 9999px;
        color: rgb(113, 118, 123);
        cursor: pointer;
        user-select: none;
        transition: color .15s ease, background-color .15s ease;
        flex-shrink: 0;
      }
      .quickblock-btn:hover {
        color: rgb(244, 33, 46);
        background-color: rgba(244, 33, 46, 0.1);
      }
      .quickblock-btn:active { background-color: rgba(244, 33, 46, 0.2); }
      .quickblock-btn:focus-visible {
        outline: 2px solid rgba(244, 33, 46, 0.5);
        outline-offset: 1px;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  injectStyle();

  // 监听动态加载的推文
  const observer = new MutationObserver(scan);
  observer.observe(document.body, { childList: true, subtree: true });
  scan();
})();
