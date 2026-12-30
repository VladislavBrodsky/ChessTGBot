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
  academyPracticeTitle: string;
  academyPracticeBody: string;
  academyPrimaryCta: string;
  academySecondaryCta: string;
  playPrimaryCta: string;
  playSecondaryCta: string;
  railAcademyOverline: string;
  railAcademyTitle: string;
  railAcademyBody: string;
  railPlayOverline: string;
  railPlayTitle: string;
  railPlayBody: string;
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
    academyPracticeTitle: "Train this pattern in the free Academy",
    academyPracticeBody: "Solve 100 engine-verified tactical levels and today's free +75 XP multi-move Daily Challenge inside Telegram.",
    academyPrimaryCta: "Open Academy in Telegram",
    academySecondaryCta: "Try today's tactical drill",
    playPrimaryCta: "Play in Telegram",
    playSecondaryCta: "Practise free with Free Coach",
    railAcademyOverline: "100 Levels · +75 XP Daily",
    railAcademyTitle: "Train inside Telegram",
    railAcademyBody: "Levels 1–10 open free, progressive hints, and daily multi-move drills.",
    railPlayOverline: "Free Coach · 95% Pot",
    railPlayTitle: "Play inside Telegram",
    railPlayBody: "Practice free or enter optional USDT matches with zero downloads.",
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
    academyPracticeTitle: "Отработайте приём в бесплатной Академии",
    academyPracticeBody: "100 проверенных движком уровней и бесплатная ежедневная задача (+75 XP) прямо в Telegram.",
    academyPrimaryCta: "Открыть Академию в Telegram",
    academySecondaryCta: "Решить задачу дня",
    playPrimaryCta: "Играть в Telegram",
    playSecondaryCta: "Тренировка с Бесплатным тренером",
    railAcademyOverline: "100 уровней · +75 XP в день",
    railAcademyTitle: "Академия в Telegram",
    railAcademyBody: "Уровни 1–10 бесплатны, подсказки тренера и ежедневные комбинации.",
    railPlayOverline: "Бесплатный тренер · 95% банк",
    railPlayTitle: "Играть в Telegram",
    railPlayBody: "Бесплатная практика или матчи с соперниками без скачивания приложений.",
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
    academyPracticeTitle: "Entrena este patrón en la Academia gratuita",
    academyPracticeBody: "Resuelve 100 niveles tácticos verificados y el reto diario gratuito (+75 XP) directamente en Telegram.",
    academyPrimaryCta: "Abrir Academia en Telegram",
    academySecondaryCta: "Probar el reto táctico",
    playPrimaryCta: "Jugar en Telegram",
    playSecondaryCta: "Practicar con Entrenador gratuito",
    railAcademyOverline: "100 niveles · +75 XP diarios",
    railAcademyTitle: "Entrena en Telegram",
    railAcademyBody: "Niveles 1–10 gratis, pistas progresivas y combinaciones diarias.",
    railPlayOverline: "Entrenador gratis · 95% bote",
    railPlayTitle: "Juega en Telegram",
    railPlayBody: "Practica gratis o juega partidas competitivas sin descargas.",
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
