// 主题切换：全局一份，事件委托
function updateThemeIcons(btn, isDark) {
  const light = btn.querySelector(".light-icon");
  const dark = btn.querySelector(".dark-icon");
  if (!light || !dark) return;
  light.classList.toggle("hidden", isDark);
  dark.classList.toggle("hidden", !isDark);
}
function syncThemeIcons() {
  const theme = window.__SITE_THEME || {};
  const isDark = document.documentElement.getAttribute("data-theme") === theme.dark;
  document.querySelectorAll("[data-theme-toggle]").forEach((b) => updateThemeIcons(b, isDark));
}
if (!window.__ryuchanThemeToggleBound) {
window.__ryuchanThemeToggleBound = true;
document.addEventListener("astro:page-load", syncThemeIcons);
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-theme-toggle]");
  if (!btn) return;
  const theme = window.__SITE_THEME || {};
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === theme.light ? theme.dark : theme.light;
  btn.classList.add("animate-spin-once");
  document.documentElement.setAttribute("data-theme", next);
  document.documentElement.setAttribute("data-theme-type", next === theme.dark ? "dark" : "light");
  try { localStorage.setItem("theme", next); } catch {}
  syncThemeIcons();
  setTimeout(() => btn.classList.remove("animate-spin-once"), 300);
});
}
