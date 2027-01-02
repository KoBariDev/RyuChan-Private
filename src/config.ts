// 评论系统配置
import type { Config } from "@/types/site";
import * as fs from "node:fs";
import * as path from "node:path";
import yaml from "js-yaml";

// 配置文件路径
const configPath = path.resolve("ryuchan.config.yaml");
// 翻译文件路径
const translationsPath = path.resolve("src/i18n/translations.json");
// 读取并解析 YAML 文件
const config = yaml.load(fs.readFileSync(configPath, "utf8")) as Config;
// 读取并解析翻译文件
const translationsConfig = yaml.load(fs.readFileSync(translationsPath, "utf8")) as Record<string, any>;

// 网站基本信息
export const SITE_TAB = config.site.tab;
export const SITE_TITLE = config.site.title;
// 站点标题展示类型：'text' | 'image'（默认 text）
export const SITE_TITLE_TYPE = config.site.title_type || config.site.titleType || 'text';
// 可选的站点标题图片（现在保存在 user 下，便于与用户信息放在一起）
export const SITE_TITLE_IMAGE = config.user?.title_image || config.user?.titleImage || '';
export const SITE_DESCRIPTION = config.site.description;
export const SITE_LANGUAGE = config.site.language;
export const SITE_FAVICON = config.site.favicon || '/favicon.ico';
// 默认主题模式校验：light / dark / system，非法值回退 light
const DEFAULT_THEME_MODES = ['light', 'dark', 'system'] as const;
export type DefaultThemeMode = (typeof DEFAULT_THEME_MODES)[number];
export const SITE_THEME = {
  ...config.site.theme,
  default: (DEFAULT_THEME_MODES.includes(config.site.theme.default as DefaultThemeMode)
    ? config.site.theme.default
    : 'light') as DefaultThemeMode,
};
export const DATE_FORMAT = config.site.date_format;

// Banner 配置 - 使用安全访问
export const BANNER_CONFIG = config.site.banner;
// 默认 Banner 模式校验，非法值回退 normal
const BANNER_MODES = ['normal', 'fullscreen', 'background', 'hidden'] as const;
export type BannerMode = (typeof BANNER_MODES)[number];
export const BANNER_DEFAULT_MODE = (BANNER_MODES.includes(config.site.banner?.defaultMode as BannerMode)
  ? config.site.banner?.defaultMode
  : 'normal') as BannerMode;
// 布局配置校验，非法值回退 rail / magazine / true
const NAVBAR_MODES = ['rail', 'top', 'dock'] as const;
const POSTS_MODES = ['magazine', 'magazine-list', 'grid', 'list'] as const;
export const SITE_LAYOUT = {
  navbar: (NAVBAR_MODES.includes(config.site.layout?.navbar as any)
    ? config.site.layout?.navbar
    : 'rail') as (typeof NAVBAR_MODES)[number],
  posts: (POSTS_MODES.includes(config.site.layout?.posts as any)
    ? config.site.layout?.posts
    : 'magazine-list') as (typeof POSTS_MODES)[number],
  autohide: config.site.layout?.autohide ?? true,
  railSide: (config.site.layout?.railSide === 'right' ? 'right' : 'left') as 'left' | 'right',
};
export const BANNER_IMAGES = config.site.banner?.images || [];
export const BANNER_HEIGHT = config.site.banner?.height || "60vh";
export const SITE_PAGES = config.site.pages || {};
// 在现有导出后添加  
export const TYPEWRITER_TEXTS = config.site.pages?.home?.typewriterTexts || [];
export const TYPEWRITER_API = config.site.pages?.home?.typewriterApi ?? true;
export const TYPEWRITER_MAX_LENGTH = config.site.pages?.home?.typewriterMaxLength ?? 16;
export const TYPEWRITER_API_URL = config.site.pages?.home?.typewriterApiUrl || 'https://v1.hitokoto.cn/?c=i&c=d';

// 博客配置
export const BLOG_CONFIG = config.site.blog;
export const BLOG_PAGE_SIZE = config.site.blog.pageSize;

// TMDB 配置
export const TMDB_CONFIG = config.anime?.tmdb;

// Bilibili 配置
export const BILIBILI_CONFIG = config.anime?.bilibili;

// GitHub 配置

// 代码块的主题
export const CODE_THEME = config.site.theme.code;
export const CODE_THEME_DARK = config.site.theme.codeDark || "tokyo-night";

// 用户个人信息
export const USER_NAME = config.user.name;
export const USER_DESCRIPTION = config.user.description;
export const USER_SITE = config.user.site;
export const USER_AVATAR = config.user.avatar;
export const USER_QR_WECHAT = config.user.qr_wechat || '/WeChat.jpg';
export const USER_QR_ALIPAY = config.user.qr_alipay || '/Alipay.jpg';

// 社交图标配置（侧边栏和页脚）
export const USER_SIDEBAR_SOCIAL_ICONS = config.user.sidebar.social;
export const USER_FOOTER_SOCIAL_ICONS = config.user.footer.social;

// 网站菜单项配置
export const SITE_MENU = config.site.menu;

// 备案信息
export const SITE_ICP = config.site.icp || "";
export const SITE_ICP_LINK = config.site.icp_link || "https://beian.miit.gov.cn/";

// 多语言文本配置
export const TRANSLATIONS = translationsConfig;

// 评论系统配置
export const commentsConfig = config.comments;

// Music 配置
export const MUSIC_CONFIG = config.music || {
  api: 'https://music.kobari.de5.net/api',
  playlists: []
};

// 天气组件配置（Open-Meteo，免 key）
export const WEATHER_CONFIG = {
  enable: config.weather?.enable ?? true,
  city: config.weather?.city || '上海',
  latitude: config.weather?.latitude ?? 31.23,
  longitude: config.weather?.longitude ?? 121.47,
};

// 音乐 API 基址（Meting 兼容）
export const MUSIC_API = config.music?.api || 'https://music.kobari.de5.net/api';

// 创建翻译缓存
const translationCache: Record<string, string> = {};

export function t(key: string, vars?: Record<string, string | number>): string {
  if (translationCache[key] === undefined) {
    const lookup = (dict: any): string | undefined => {
      let result = dict;
      for (const part of key.split(".")) {
        if (!result || typeof result !== "object") return undefined;
        result = result[part];
      }
      return typeof result === "string" ? result : undefined;
    };
    // 当前语言缺失时回退中文，再缺失才返回 key 本身
    translationCache[key] =
      lookup(TRANSLATIONS[SITE_LANGUAGE]) ?? lookup(TRANSLATIONS.zh) ?? key;
  }
  const raw = translationCache[key];
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] !== undefined ? String(vars[name]) : `{${name}}`,
  );
}

// Umami 配置接口
export interface UmamiConfig {
  enable: boolean;
  baseUrl: string;
  shareId: string;
  dashboardUrl: string;
  websiteId: string;
  timezone: string;
}

// Umami 配置实例（从配置文件读取）
export const umamiConfig: UmamiConfig = {
  enable: config.umami?.enable ?? false,
  baseUrl: config.umami?.baseUrl ?? "https://umami.acofork.com",
  shareId: config.umami?.shareId ?? "CdkXbGgZr6ECKOyK",
  dashboardUrl: config.umami?.dashboardUrl ?? "",
  websiteId: config.umami?.websiteId ?? "",
  timezone: config.umami?.timezone ?? "Asia/Shanghai",
};
