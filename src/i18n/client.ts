// 客户端 i18n：与服务端 t() 共用同一份词条（translations.json，中/英/日三语）。
// 语言由 <html lang> 决定（BaseLayout 按 ryuchan.config.yaml 的 language 输出），
// React island 均为 client:only，渲染时 document 已就绪。
// 注意：绝不能 import @/config（node:fs 会让浏览器挂）。
import translations from "./translations.json";

type Dict = Record<string, unknown>;
const DICTS = translations as unknown as Record<string, Dict>;

export type Lang = "zh" | "en" | "ja";

export function currentLang(): Lang {
  if (typeof document !== "undefined") {
    const lang = document.documentElement.lang;
    if (lang === "en" || lang === "ja" || lang === "zh") return lang;
  }
  return "zh";
}

function lookup(dict: Dict | undefined, key: string): string | undefined {
  let result: unknown = dict;
  for (const part of key.split(".")) {
    if (!result || typeof result !== "object") return undefined;
    result = (result as Dict)[part];
  }
  return typeof result === "string" ? result : undefined;
}

/** 客户端翻译：tc("album.title")、tc("common.total", { count: 3 })，缺失回退中文，再缺失返回 key。 */
export function tc(key: string, vars?: Record<string, string | number>): string {
  const raw = lookup(DICTS[currentLang()], key) ?? lookup(DICTS.zh, key) ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`,
  );
}

/** 日期 locale，跟随当前语言。 */
export function dateLocale(): string {
  const lang = currentLang();
  return lang === "en" ? "en-US" : lang === "ja" ? "ja-JP" : "zh-CN";
}
