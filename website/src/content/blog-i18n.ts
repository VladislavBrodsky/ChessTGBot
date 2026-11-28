import type { BlogCategory } from "./blog-taxonomy";

/**
 * Languages an article can be written in. English is the default; a Russian or Spanish
 * article sets `lang` and names its other-language versions in `translations`, which the
 * article page turns into hreflang alternates.
 */
export const ARTICLE_LANGUAGES = ["en", "ru", "es"] as const;
export type ArticleLanguage = (typeof ARTICLE_LANGUAGES)[number];

export const LANGUAGE_META: Record<
  ArticleLanguage,
  { tag: string; openGraph: string; name: string; dateLocale: string }
> = {
  en: { tag: "en-US", openGraph: "en_US", name: "English", dateLocale: "en-US" },
  ru: { tag: "ru", openGraph: "ru_RU", name: "Русский", dateLocale: "ru-RU" },
  es: { tag: "es", openGraph: "es_ES", name: "Español", dateLocale: "es-ES" },
};

export interface ArticleLabels {
  home: string;
  blog: string;
  updated: string;
  takeaways: string;
  onThisPage: string;
  sources: string;
  practiceTitle: string;
  practiceBody: string;
  related: string;
  viewAll: string;
  share: {
    heading: string;
    copy: string;
    copied: string;
    copyFallback: string;
    shareOnX: string;
    link: string;
  };
  categories: Record<BlogCategory, string>;
}

export const ARTICLE_LABELS: Record<ArticleLanguage, ArticleLabels> = {
  en: {
    home: "Home",
    blog: "Blog",
    updated: "Updated",
    takeaways: "Key takeaways",
    onThisPage: "On this page",
    sources: "Sources and further reading",
    practiceTitle: "Put the idea into practice",
    practiceBody: "Build your next chess decision around what you learned.",
    related: "Related Articles",
    viewAll: "View all articles",
    share: {
      heading: "Share this story",
      copy: "Copy link",
      copied: "Link copied. Your friend is up next.",
      copyFallback: "Select and copy the link below.",
      shareOnX: "Share on X",
      link: "Challenge link",
    },
    categories: {
      Tactics: "Tactics",
      Openings: "Openings",
      Academy: "Academy",
      "Chess News": "Chess News",
      "Chess Culture": "Chess Culture",
      Product: "Product",
      "Match Rules": "Match Rules",
    },
  },
  ru: {
    home: "Главная",
    blog: "Блог",
    updated: "Обновлено",
    takeaways: "Главное",
    onThisPage: "На этой странице",
    sources: "Источники",
    practiceTitle: "Попробуйте сами",
    practiceBody: "Откройте доску и сыграйте первую партию.",
    related: "Читайте также (на английском)",
    viewAll: "Все статьи",
    share: {
      heading: "Поделиться",
      copy: "Скопировать ссылку",
      copied: "Ссылка скопирована.",
      copyFallback: "Выделите и скопируйте ссылку ниже.",
      shareOnX: "Поделиться в X",
      link: "Ссылка",
    },
    categories: {
      Tactics: "Тактика",
      Openings: "Дебюты",
      Academy: "Академия",
      "Chess News": "Новости",
      "Chess Culture": "Шахматная культура",
      Product: "Продукт",
      "Match Rules": "Правила матчей",
    },
  },
  es: {
    home: "Inicio",
    blog: "Blog",
    updated: "Actualizado",
    takeaways: "Lo esencial",
    onThisPage: "En esta página",
    sources: "Fuentes",
    practiceTitle: "Pruébalo tú",
    practiceBody: "Abre el tablero y juega tu primera partida.",
    related: "Más artículos (en inglés)",
    viewAll: "Todos los artículos",
    share: {
      heading: "Compartir",
      copy: "Copiar enlace",
      copied: "Enlace copiado.",
      copyFallback: "Selecciona y copia el enlace de abajo.",
      shareOnX: "Compartir en X",
      link: "Enlace",
    },
    categories: {
      Tactics: "Táctica",
      Openings: "Aperturas",
      Academy: "Academia",
      "Chess News": "Noticias",
      "Chess Culture": "Cultura ajedrecística",
      Product: "Producto",
      "Match Rules": "Reglas de partidas",
    },
  },
};

const dateFormats = new Map<ArticleLanguage, Intl.DateTimeFormat>();

/** "2026-11-28" in the article's language, read as a UTC calendar date like everywhere on the site. */
export function formatArticleDate(value: string, lang: ArticleLanguage): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  let format = dateFormats.get(lang);
  if (!format) {
    format = new Intl.DateTimeFormat(LANGUAGE_META[lang].dateLocale, {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    dateFormats.set(lang, format);
  }
  return format.format(date);
}
