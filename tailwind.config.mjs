/** @type {import('tailwindcss').Config} */
import { addDynamicIconSelectors } from "@iconify/tailwind";
import typography from "@tailwindcss/typography";
import daisyUI from "daisyui";
import tailwindcssAnimate from "tailwindcss-animate";
import { SITE_THEME } from "./src/config";

export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "neu-base": "var(--neu-base)",
        "neu-text": "var(--neu-text)",
        "neu-accent": "var(--neu-accent)",
        "neu-border": "var(--neu-border)",
        "neu-btn-bg": "var(--neu-btn-bg)",
        "neu-btn-text": "var(--neu-btn-text)",
        "neu-text-muted": "var(--neu-text-muted)",
      },
      boxShadow: {
        "neu-out": "var(--shadow-neu-out)",
        "neu-in": "var(--shadow-neu-in)",
      },
      fontFamily: {
        sans: ['"Nunito"', '"Noto Sans SC"', '"PingFang SC"', '"Hiragino Sans GB"', '"Microsoft YaHei"', "sans-serif"],
        banner: ['"ZCOOL KuaiLe"', "cursive"],
        mono: ['"JetBrains Mono"', '"Noto Sans Mono CJK SC"', '"Microsoft YaHei"', "monospace"],
      },
    },
  },
  safelist: [
    "alert",
    "alert-info",
    "alert-success",
    "alert-warning",
    "alert-error",
  ],
  plugins: [daisyUI, typography, addDynamicIconSelectors(), tailwindcssAnimate],
  daisyui: {
        themes: [
      "light", "dark", "cupcake", "bumblebee", "emerald", "corporate", "synthwave", "retro",
      "cyberpunk", "valentine", "halloween", "garden", "forest", "aqua", "lofi", "pastel",
      "fantasy", "wireframe", "black", "luxury", "dracula", "cmyk", "autumn", "business",
      "acid", "lemonade", "night", "coffee", "winter", "dim", "nord", "sunset",
      // daisyUI 5 新增三主题（官网 5.8.3 配色），daisyUI 4 以自定义主题接入，共 35 个
      { caramellatte: { "color-scheme": "light", primary: "oklch(0% 0 0)", "primary-content": "oklch(100% 0 0)", secondary: "oklch(22.45% 0.075 37.85)", "secondary-content": "oklch(90% 0.076 70.697)", accent: "oklch(46.44% 0.111 37.85)", "accent-content": "oklch(90% 0.076 70.697)", neutral: "oklch(55% 0.195 38.402)", "neutral-content": "oklch(98% 0.016 73.684)", "base-100": "oklch(98% 0.016 73.684)", "base-200": "oklch(95% 0.038 75.164)", "base-300": "oklch(90% 0.076 70.697)", "base-content": "oklch(40% 0.123 38.172)", info: "oklch(42% 0.199 265.638)", success: "oklch(43% 0.095 166.913)", warning: "oklch(82% 0.189 84.429)", error: "oklch(70% 0.191 22.216)" } },
      { abyss: { "color-scheme": "dark", primary: "oklch(92% 0.2653 125)", "primary-content": "oklch(50% 0.2653 125)", secondary: "oklch(83.27% 0.0764 298.3)", "secondary-content": "oklch(43.27% 0.0764 298.3)", accent: "oklch(43% 0 0)", "accent-content": "oklch(98% 0 0)", neutral: "oklch(30% 0.08 209)", "neutral-content": "oklch(90% 0.076 70.697)", "base-100": "oklch(20% 0.08 209)", "base-200": "oklch(15% 0.08 209)", "base-300": "oklch(10% 0.08 209)", "base-content": "oklch(90% 0.076 70.697)", info: "oklch(74% 0.16 232.661)", success: "oklch(79% 0.209 151.711)", warning: "oklch(84.8% 0.1962 84.62)", error: "oklch(65% 0.1985 24.22)" } },
      { silk: { "color-scheme": "light", primary: "oklch(23.27% 0.0249 284.3)", "primary-content": "oklch(94.22% 0.2505 117.44)", secondary: "oklch(23.27% 0.0249 284.3)", "secondary-content": "oklch(73.92% 0.2135 50.94)", accent: "oklch(23.27% 0.0249 284.3)", "accent-content": "oklch(88.92% 0.2061 189.9)", neutral: "oklch(20% 0 0)", "neutral-content": "oklch(80% 0.0081 61.42)", "base-100": "oklch(97% 0.0035 67.78)", "base-200": "oklch(95% 0.0081 61.42)", "base-300": "oklch(90% 0.0081 61.42)", "base-content": "oklch(40% 0.0081 61.42)", info: "oklch(80.39% 0.1148 241.68)", success: "oklch(83.92% 0.0901 136.87)", warning: "oklch(83.92% 0.1085 80)", error: "oklch(75.1% 0.1814 22.37)" } },
    ],
    darkTheme: SITE_THEME.dark, // name of one of the included themes for dark mode
    logs: false, // Shows info about daisyUI version and used config in the console when building your CSS
  },
};
