  (function () {
    if (window.__ryuchanLayoutInit) return;
    window.__ryuchanLayoutInit = true;

    function currentLayout() {
      let stored = {};
      try { stored = JSON.parse(localStorage.getItem("ryuchan-layout") || "{}"); } catch {}
      return {
        navbar: ["top", "rail", "dock"].includes(stored.navbar) ? stored.navbar : window.__SITE_LAYOUT.navbar,
        posts: ["list", "grid", "magazine", "magazine-list"].includes(stored.posts) ? stored.posts : window.__SITE_LAYOUT.posts,
        autohide: typeof stored.autohide === "boolean" ? stored.autohide : window.__SITE_LAYOUT.autohide,
        railSide: ["left", "right"].includes(stored.railSide) ? stored.railSide : window.__SITE_LAYOUT.railSide,
        showStats: stored.showStats !== false,
      };
    }
    function apply(layout) {
      const el = document.documentElement;
      el.setAttribute("data-navbar", layout.navbar);
      el.setAttribute("data-posts", layout.posts);
      el.setAttribute("data-autohide", String(layout.autohide));
      el.setAttribute("data-rail-side", layout.railSide);
      el.setAttribute("data-show-stats", String(layout.showStats));
      const pos = layout.navbar === "rail" ? layout.railSide : layout.navbar;
      document.querySelectorAll("[data-navpos]").forEach((btn) =>
        btn.classList.toggle("on", btn.getAttribute("data-navpos") === pos));
      document.querySelectorAll("[data-layout-key]").forEach((btn) => {
        const key = btn.getAttribute("data-layout-key");
        btn.classList.toggle("on", btn.getAttribute("data-layout-value") === String(layout[key]));
      });
    }
    function save(layout) {
      localStorage.setItem("ryuchan-layout", JSON.stringify(layout));
      apply(layout);
    }

    document.addEventListener("astro:page-load", () => {
      apply(currentLayout());
      document.querySelectorAll("[data-layout-toggle]").forEach((btn, i) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = "1";
        const ownPanel = btn.closest(".layout-settings")?.querySelector("[data-layout-panel]");
        if (ownPanel) ownPanel.id = "layout-panel-" + Math.random().toString(36).slice(2, 9);
        btn.dataset.panelId = ownPanel?.id || ""; btn._panel = ownPanel;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const panel = btn._panel || document.getElementById(btn.dataset.panelId);
          const willOpen = panel?.hasAttribute("hidden");
          document.querySelectorAll("[data-layout-panel], [data-rail-stats-pop]").forEach((p) => p.setAttribute("hidden", ""));
          document.querySelectorAll("[data-layout-toggle]").forEach((b) => b.classList.remove("layout-open"));
          if (willOpen && panel) {
            // 面板移到 body，避免被左栏 overflow/transform 裁剪
            document.body.appendChild(panel);
            panel.removeAttribute("hidden");
            btn.classList.add("layout-open");
          }
        });
      });
      document.querySelectorAll("[data-navpos]").forEach((btn) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => {
          const layout = currentLayout();
          const pos = btn.getAttribute("data-navpos");
          if (pos === "left" || pos === "right") { layout.navbar = "rail"; layout.railSide = pos; }
          else layout.navbar = pos;
          save(layout);
        });
      });
      document.querySelectorAll("[data-layout-key]").forEach((btn) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => {
          const layout = currentLayout();
          const key = btn.getAttribute("data-layout-key");
          const value = btn.getAttribute("data-layout-value");
          layout[key] = (key === "autohide" || key === "showStats") ? value === "true" : value;
          save(layout);
        });
      });
      const syncBannerSeg = () => {
        const mode = document.documentElement.getAttribute("data-banner-mode") || "normal";
        document.querySelectorAll("[data-banner-seg]").forEach((b) =>
          b.classList.toggle("on", b.getAttribute("data-banner-seg") === mode));
      };
      syncBannerSeg();
      document.querySelectorAll("[data-banner-seg]").forEach((btn) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => {
          const mode = btn.getAttribute("data-banner-seg");
          document.documentElement.setAttribute("data-banner-mode", mode);
          localStorage.setItem("banner-mode", mode);
          syncBannerSeg();
        });
      });
      const syncPanelTheme = () => {
        const cur = document.documentElement.getAttribute("data-theme");
        document.querySelectorAll("[data-panel-theme]").forEach((b) =>
          b.classList.toggle("on", b.getAttribute("data-panel-theme") === cur));
      };
      syncPanelTheme();
      document.querySelectorAll("[data-panel-theme]").forEach((btn) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => {
          const theme = btn.getAttribute("data-panel-theme");
          document.documentElement.setAttribute("data-theme", theme);
          localStorage.setItem("theme", theme);
          const isDark = ["dark","synthwave","halloween","forest","black","luxury","dracula","business","night","coffee"].includes(theme);
          document.documentElement.setAttribute("data-theme-type", isDark ? "dark" : "light");
          syncPanelTheme();
        });
      });
      document.querySelectorAll("[data-layout-reset]").forEach((btn) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = "1";
        btn.addEventListener("click", () => {
          localStorage.removeItem("ryuchan-layout");
          apply(currentLayout());
        });
      });
    });
    const closePanels = () => {
      document.querySelectorAll("[data-layout-panel]").forEach((p) => p.setAttribute("hidden", ""));
      document.querySelectorAll("[data-layout-toggle]").forEach((b) => b.classList.remove("layout-open"));
    };
    document.addEventListener("astro:before-swap", () => { closePanels(); document.querySelectorAll("body > [data-layout-panel]").forEach((p) => { const owner=[...document.querySelectorAll("[data-layout-toggle]")].find(b=>b._panel===p); if(owner) owner.querySelector(".layout-settings")?.appendChild(p) || owner.closest(".layout-settings")?.appendChild(p); else p.remove(); }); });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".layout-settings, [data-layout-panel]")) closePanels();
    });
  })();

// 搜索页预热：聚焦搜索框时预取
if (!window.__ryuchanSearchPrefetchBound) {
window.__ryuchanSearchPrefetchBound = true;
document.addEventListener("focusin", (e) => {
  if (!e.target.closest?.(".rail-search, form[action='/blog/search']")) return;
  if (document.querySelector('link[data-search-prefetch]')) return;
  const link = document.createElement("link");
  link.rel = "prefetch";
  link.href = "/blog/search";
  link.dataset.searchPrefetch = "1";
  document.head.appendChild(link);
});
}

// 空闲时逐个预取导航页，切页命中缓存
if (!window.__ryuchanIdlePrefetchBound) {
window.__ryuchanIdlePrefetchBound = true;
(function idlePrefetchNav() {
  const run = () => {
    const hrefs = [...new Set(
      [...document.querySelectorAll(".rail-item[href], .dock-item[href]")]
        .map((a) => a.getAttribute("href"))
        .filter((h) => h && h.startsWith("/") && h !== location.pathname)
    )];
    let i = 0;
    const next = () => {
      if (i >= hrefs.length) return;
      const link = document.createElement("link");
      link.rel = "prefetch";
      link.href = hrefs[i++];
      link.onload = link.onerror = () => setTimeout(next, 300);
      document.head.appendChild(link);
    };
    next();
  };
  if ("requestIdleCallback" in window) requestIdleCallback(run, { timeout: 5000 });
  else setTimeout(run, 3000);
})();
}
