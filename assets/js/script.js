const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelector(".nav-links");
const currentPage = document.body.dataset.page;
const themeToggle = document.querySelector(".theme-toggle");
const randomLink = document.querySelector("[data-random-link]");
const themeStorageKey = "akvius-theme";
const themeParamKey = "theme";
const validThemes = ["light", "dark"];
const siteData = window.AkviusData;
const siteStats = window.AkviusStats;
const visitSessionKey = "akvius-visit-counted";
const languageStorageKey = "akvius-language";
const validLanguages = ["en", "zh-hans", "zh-hant", "ug-trad", "ug-latn"];

const normalizeVisibleText = (root = document.body) => {
  if (!root || typeof String.prototype.normalize !== "function") return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/i.test(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  textNodes.forEach((node) => {
    const normalized = node.nodeValue.normalize("NFC");
    if (node.nodeValue !== normalized) node.nodeValue = normalized;
  });
};

const normalizeSavedLanguage = (language) => {
  if (language === "zh") return "zh-hans";
  if (language === "ug-ar") return "ug-trad";
  return validLanguages.includes(language) ? language : null;
};

const getSavedLanguage = () => {
  try {
    return normalizeSavedLanguage(localStorage.getItem(languageStorageKey));
  } catch {
    return null;
  }
};

const saveLanguage = (language) => {
  try {
    localStorage.setItem(languageStorageKey, language);
  } catch {
    // Language switching should still work when storage is unavailable.
  }
};

const activeLanguage = getSavedLanguage() || "en";

const {
  translations = {},
  languageMeta = { en: { short: "EN", labelKey: "languageEn", htmlLang: "en" } },
  languageGroups = [],
  toTraditionalChinese = (text) => String(text ?? ""),
  uyghurArabicToLatin = (text) => String(text ?? ""),
} = window.AkviusTranslations || {};

const t = (key) => {
  const entry = translations[key];
  if (!entry) return key;
  const english = entry.en || "";
  const simplifiedChinese = entry.zhHans || entry.zh || english;
  const traditionalUyghur = entry.ugTrad || entry.ug || english;

  if (activeLanguage === "zh-hans") return simplifiedChinese;
  if (activeLanguage === "zh-hant") return entry.zhHant || toTraditionalChinese(simplifiedChinese);
  if (activeLanguage === "ug-trad") return traditionalUyghur;
  if (activeLanguage === "ug-latn") return entry.ugLatn || uyghurArabicToLatin(traditionalUyghur);
  return entry.en || "";
};

const translateOptional = (key) => {
  if (!key) return "";
  const translated = t(key);
  return translated && translated !== key ? translated : "";
};

const getLocalizedPostTitle = (post) => {
  const translated = translateOptional(post?.translationKeys?.title);
  if (translated) return translated;
  if (post?.key === "post-chaghatay-dictionary") return t("postDictionaryTitle");
  return post?.title || "";
};

const getLocalizedPostSummary = (post) => {
  const translated = translateOptional(post?.translationKeys?.summary);
  if (translated) return translated;
  if (post?.key === "post-chaghatay-dictionary") return t("postDictionaryOverviewText");
  return post?.summary || "Latest published post.";
};

const getLocalizedTagTitle = (tag) => {
  const tagKey = String(tag || "").trim().toLowerCase();
  const translationKey =
    {
      chaghatay: "tagChaghatay",
      dictionary: "tagDictionary",
      tool: "tagTool",
      project: "tagProject",
      uyghur: "tagUyghur",
      vocabulary: "tagVocabulary",
    }[tagKey] || "";
  const translated = translationKey ? t(translationKey) : "";
  return translated && translated !== translationKey ? translated : String(tag || "");
};

const getLocalizedVersionNote = (version) => {
  const key = String(version?.key || "").replace(/-/g, "").toUpperCase();
  const translationKey = key ? `log${key}Text` : "";
  const translated = translationKey ? t(translationKey) : "";
  if (translated && translated !== translationKey) return translated;
  return (version?.notes || []).join("; ");
};

const getLocalizedVersionNotes = (version) => {
  const key = String(version?.key || "").replace(/-/g, "").toUpperCase();
  const notes = version?.notes || [];
  return notes.map((note, index) => {
    const translationKey = key ? `log${key}Note${index + 1}` : "";
    const translated = translationKey ? t(translationKey) : "";
    return translated && translated !== translationKey ? translated : note;
  });
};

const getLocalizedCountLabel = (key, count) => {
  if (key === "tags") return t(count === 1 ? "unitTag" : "unitTags");
  if (key === "tools") return t(count === 1 ? "unitItem" : "unitItems");
  if (key === "logs") return t(count === 1 ? "unitLog" : "unitLogs");
  return t(count === 1 ? "unitPost" : "unitPosts");
};

const getUrlTheme = () => {
  const theme = new URLSearchParams(window.location.search).get(themeParamKey);
  return validThemes.includes(theme) ? theme : null;
};

const getSavedTheme = () => {
  try {
    return localStorage.getItem(themeStorageKey);
  } catch {
    return null;
  }
};

const saveTheme = (theme) => {
  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // Theme switching should still work when storage is unavailable.
  }
};

const applyTheme = (theme) => {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = theme;
  themeToggle?.setAttribute("aria-pressed", String(isDark));
  themeToggle?.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
};

const preferredTheme =
  getUrlTheme() || getSavedTheme() || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

applyTheme(preferredTheme);
saveTheme(preferredTheme);

const withCurrentTheme = (href) => {
  const currentTheme = document.documentElement.dataset.theme;
  if (!validThemes.includes(currentTheme)) return href;

  try {
    const url = new URL(href, window.location.href);
    const isSameSiteFile = url.protocol === "file:";
    const isSameOriginHttp = url.protocol !== "file:" && url.origin === window.location.origin;

    if (!isSameSiteFile && (!isSameOriginHttp || getSavedTheme() === currentTheme)) return href;

    const [pathAndSearch, hash = ""] = href.split("#");
    const [path, search = ""] = pathAndSearch.split("?");
    const params = new URLSearchParams(search);
    params.set(themeParamKey, currentTheme);
    return `${path}?${params.toString()}${hash ? `#${hash}` : ""}`;
  } catch {
    return href;
  }
};

const getRootPrefix = () => {
  const stylesheet = document.querySelector('link[rel="stylesheet"]')?.getAttribute("href") || "";
  return stylesheet.replace(/assets\/css\/styles\.css$/, "");
};

const rootPrefix = getRootPrefix();

const localHref = (path) => withCurrentTheme(`${rootPrefix}${path}`);

const formatDisplayDate = (value) => {
  const date = new Date(value + "T00:00:00Z");
  if (Number.isNaN(date.getTime()) || activeLanguage.startsWith("ug-")) return value;
  return date.toLocaleDateString(languageMeta[activeLanguage].htmlLang, {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
};

const getNavigationMarkup = () => `
    <a href="${localHref("index.html")}" data-page="home">${t("navHome")}</a>
    <div class="nav-item nav-item-has-panel">
      <a href="${localHref("categories/index.html")}" data-page="categories">${t("navCategories")}</a>
      <button class="nav-panel-trigger" type="button" aria-label="${t("navAllCategories")}" aria-expanded="false"></button>
      <div class="nav-panel" aria-label="${t("navCategories")}">
        <a class="nav-panel-overview" href="${localHref("categories/index.html")}">${t("navAllCategories")}</a>
        <div class="nav-panel-group">
          <a class="nav-panel-title" href="${localHref("categories/languages/index.html")}">${t("navLanguages")}</a>
          <a href="${localHref("categories/languages/uyghur/index.html")}">${t("navUyghur")}</a>
          <a href="${localHref("categories/languages/turkish/index.html")}">${t("navTurkish")}</a>
          <a href="${localHref("categories/languages/chaghatay/index.html")}">${t("navChaghatay")}</a>
        </div>
        <div class="nav-panel-group">
          <a class="nav-panel-title" href="${localHref("categories/music/index.html")}">${t("navMusic")}</a>
          <a href="${localHref("categories/music/posts/index.html")}">${t("navPosts")}</a>
        </div>
        <div class="nav-panel-group">
          <a class="nav-panel-title" href="${localHref("categories/notes/index.html")}">${t("navNotes")}</a>
          <a href="${localHref("categories/notes/index.html")}">${t("navPosts")}</a>
        </div>
        <div class="nav-panel-group">
          <a class="nav-panel-title" href="${localHref("categories/tools/index.html")}">${t("navTools")}</a>
          <a href="${localHref("categories/tools/apps/chaghatay-dictionary/index.html")}">${t("navDictionary")}</a>
          <a href="${localHref("categories/tools/apps/uyghur-vocabulary-trainer/index.html")}">${t("postUyghurVocabTitle")}</a>
        </div>
        <div class="nav-panel-group">
          <a class="nav-panel-title" href="${localHref("categories/tags/index.html")}">${t("navTags")}</a>
          <a href="${localHref("categories/tags/chaghatay/index.html")}">#${t("tagChaghatay")}</a>
          <a href="${localHref("categories/tags/dictionary/index.html")}">#${t("tagDictionary")}</a>
          <a href="${localHref("categories/tags/tool/index.html")}">#${t("tagTool")}</a>
        </div>
        <a class="nav-panel-overview" href="${localHref("categories/logs/index.html")}">${t("navLogs")}</a>
      </div>
    </div>
    <a href="${localHref("categories/tools/index.html")}" data-page="tools">${t("navTools")}</a>
    <a href="${localHref("stats/index.html")}" data-page="stats">${t("navStats")}</a>
    <a href="${localHref("timeline/index.html")}" data-page="timeline">${t("navTimeline")}</a>
  `;

navLinks.innerHTML = getNavigationMarkup();

const languageSwitcherMarkup = () => `
  <div class="language-switcher">
    <button class="language-toggle" type="button" aria-label="${t("languageLabel")}" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.1" ry="9.5"/><path d="M3 12h18"/></svg>
      <span>${languageMeta[activeLanguage].short}</span>
    </button>
    <div class="language-menu" role="menu" aria-label="${t("languageLabel")}">
      <button type="button" role="menuitemradio" data-language-option="en" aria-checked="${activeLanguage === "en"}">
        <strong>${languageMeta.en.short}</strong>
        <span>${t(languageMeta.en.labelKey)}</span>
      </button>
      ${languageGroups
        .map(
          (group) => `
            <div class="language-menu-group">
              <span class="language-menu-group-label">${t(group.labelKey)}</span>
              <div class="language-menu-options">
                ${group.languages
                  .map(
                    (language) => `
                      <button type="button" role="menuitemradio" data-language-option="${language}" aria-checked="${language === activeLanguage}">
                        <strong>${languageMeta[language].short}</strong>
                        <span>${t(languageMeta[language].labelKey)}</span>
                      </button>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          `,
        )
        .join("")}
    </div>
  </div>
`;

const renderLanguageSwitcher = () => {
  if (!themeToggle || document.querySelector(".language-switcher")) return;
  themeToggle.insertAdjacentHTML("beforebegin", languageSwitcherMarkup());

  const switcher = document.querySelector(".language-switcher");
  switcher?.querySelectorAll("[data-language-option]").forEach((button) => {
    button.addEventListener("click", () => {
      const nextLanguage = button.dataset.languageOption;
      if (!validLanguages.includes(nextLanguage)) return;
      saveLanguage(nextLanguage);
      if (location.protocol === "file:" && getUrlTheme() && getUrlTheme() !== document.documentElement.dataset.theme) {
        location.replace(withCurrentTheme(location.href));
        return;
      }
      window.location.reload();
    });
  });
};

renderLanguageSwitcher();

const staticTextBindings = [
  [".hero-copy .eyebrow", "homeEyebrow"],
  [".hero-copy .hero-text", "homeText"],
  [".hero-status > span", "location"],
  [".mood-status p", "mood"],
  [".khagan-name > span", "khaganLabel"],
  [".template-category-index .section-heading .eyebrow", "categoriesEyebrow"],
  [".template-category-index .section-heading .page-title", "categoriesTitle"],
  [".site-search-field span", "searchLabel"],
  ["#languages h3", "navLanguages"],
  ["#languages > p", "categoryLanguagesDesc"],
  ["#music h3", "navMusic"],
  ["#music > p", "categoryMusicDesc"],
  ["#notes h3", "navNotes"],
  ["#notes > p", "categoryNotesDesc"],
  ["#tools h3", "navTools"],
  ["#tools > p", "categoryToolsDesc"],
  ["#tags h3", "navTags"],
  ["#tags > p", "categoryTagsDesc"],
  ["#logs h3", "navLogs"],
  ["#logs > p", "categoryLogsDesc"],
  [".stats-copy .eyebrow", "statsEyebrow"],
  [".stats-copy .page-title", "statsTitle"],
  [".stats-copy > p:not(.eyebrow)", "statsText"],
  ['[href*="timeline/index.html"][aria-label="Open timeline"] > p', "sinceFounded"],
  ["[data-current-version-card] > p", "currentVersion"],
  ["[data-top-liked-card] > p", "mostLikedPost"],
  ["[data-top-liked-title]", "noLikedPost"],
  ["[data-trending-tag-card] > p", "trendingTag"],
  ["[data-trending-tag-meta]", "noTagData"],
  ["[data-recent-update-card] > p", "recentUpdate"],
  ["[data-recent-update-title]", "noPostYet"],
  [".timeline-intro .eyebrow", "timelineEyebrow"],
  [".timeline-intro .page-title", "timelineTitle"],
  [".timeline-intro > p:not(.eyebrow)", "timelineText"],
  [".timeline-updates > span", "newUpdates"],
  ["[data-log-page-title]", "logPageTitle"],
  [".article-toc-label", "contents"],
];

const articleTextBindings = {
  postDictionaryTitle: [
    ['.article-toc-panel a[href="#overview"]', "postDictionaryOverview"],
    ['.article-toc-panel a[href="#notes"]', "postDictionaryNotes"],
    ['.article-toc-panel a[href="#features"]', "postDictionaryFeatures"],
    ['.article-toc-panel a[href="#links"]', "postDictionaryLinks"],
    [".article-reading-header .page-title", "postDictionaryTitle"],
    ['.article-story-section#overview h2', "postDictionaryOverview"],
    ['.article-story-section#overview p', "postDictionaryOverviewText"],
    ['.article-story-section#notes h2', "postDictionaryNotes"],
    ['.article-story-section#notes p:nth-of-type(1)', "postDictionaryNotesText1"],
    ['.article-story-section#notes p:nth-of-type(2)', "postDictionaryNotesText2"],
    ['.article-story-section#notes p:nth-of-type(3)', "postDictionaryNotesText3"],
    ['.article-story-section#features h2', "postDictionaryFeatures"],
    ['.article-story-section#features li:nth-of-type(1)', "postDictionaryFeatureSearch"],
    ['.article-story-section#features li:nth-of-type(2)', "postDictionaryFeatureConverter"],
    ['.article-story-section#links h2', "postDictionaryLinks"],
    [".article-link-card strong", "postDictionaryTool"],
    [".article-link-card span", "postDictionaryToolText"],
  ],
  postUyghurVocabTitle: [
    ['.article-toc-panel a[href="#overview"]', "postDictionaryOverview"],
    ['.article-toc-panel a[href="#notes"]', "postDictionaryNotes"],
    ['.article-toc-panel a[href="#features"]', "postDictionaryFeatures"],
    ['.article-toc-panel a[href="#links"]', "postDictionaryLinks"],
    [".article-reading-header .page-title", "postUyghurVocabTitle"],
    ['.article-story-section#overview h2', "postDictionaryOverview"],
    ['.article-story-section#overview p', "postUyghurVocabOverviewLong"],
    ['.article-story-section#notes h2', "postDictionaryNotes"],
    ['.article-story-section#notes p:nth-of-type(1)', "postUyghurVocabNotesText1"],
    ['.article-story-section#notes p:nth-of-type(2)', "postUyghurVocabNotesText2"],
    ['.article-story-section#features h2', "postDictionaryFeatures"],
    ['.article-story-section#features li:nth-of-type(1)', "postUyghurVocabFeatureCards"],
    ['.article-story-section#features li:nth-of-type(2)', "postUyghurVocabFeatureQuiz"],
    ['.article-story-section#features li:nth-of-type(3)', "postUyghurVocabFeatureProgress"],
    ['.article-story-section#links h2', "postDictionaryLinks"],
    [".article-link-card strong", "postUyghurVocabTitle"],
    [".article-link-card span", "postUyghurVocabToolText"],
  ],
};

const applyLanguage = () => {
  const meta = languageMeta[activeLanguage] || languageMeta.en;
  document.documentElement.lang = meta.htmlLang;
  document.documentElement.dir = activeLanguage === "ug-trad" ? "rtl" : "ltr";
  const headline = document.querySelector(".hero-copy h1");
  if (headline && activeLanguage !== "en") headline.textContent = t("homeTitle");
  document.documentElement.dataset.language = activeLanguage;

  document.querySelectorAll(".language-toggle span").forEach((node) => {
    node.textContent = meta.short;
  });

  document.querySelectorAll("[data-language-option]").forEach((button) => {
    button.setAttribute("aria-checked", String(button.dataset.languageOption === activeLanguage));
  });

  staticTextBindings.forEach(([selector, key]) => {
    document.querySelectorAll(selector).forEach((node) => {
      node.textContent = t(key);
    });
  });

  const articleTitleKey = document.querySelector(".article-reading-header .page-title")?.dataset.textKey || "";
  (articleTextBindings[articleTitleKey] || []).forEach(([selector, key]) => {
    document.querySelectorAll(selector).forEach((node) => {
      node.textContent = t(key);
    });
  });

  document.querySelectorAll("[data-text-key]").forEach((node) => {
    node.textContent = t(node.dataset.textKey);
  });

  document.querySelectorAll("[data-site-search]").forEach((input) => {
    input.setAttribute("placeholder", t("searchPlaceholder"));
  });

  document.querySelectorAll("[data-post-title]").forEach((node) => {
    const post = siteData.postTargets.find((item) => item.key === node.dataset.postTitle);
    node.textContent = getLocalizedPostTitle(post);
  });

  document.querySelectorAll("[data-post-summary]").forEach((node) => {
    const post = siteData.postTargets.find((item) => item.key === node.dataset.postSummary);
    node.textContent = getLocalizedPostSummary(post);
  });

  document.querySelectorAll("[data-tag-title]").forEach((node) => {
    node.textContent = `#${getLocalizedTagTitle(node.dataset.tagTitle)}`;
  });

  document.querySelectorAll("[data-tag-heading]").forEach((node) => {
    node.textContent = `#${getLocalizedTagTitle(node.dataset.tagHeading)} ${t("navPosts")}`;
  });

  document.querySelectorAll("[data-post-count-label]").forEach((node) => {
    const count = Number(node.dataset.postCountLabel || 0);
    node.textContent = `${siteData.formatCount(count)} ${t(count === 1 ? "unitPost" : "unitPosts")}`;
  });

  document.querySelectorAll("[data-version-note]").forEach((node) => {
    const version = siteData.versions.find((item) => item.key === node.dataset.versionNote);
    if (node.matches("ul")) {
      node.innerHTML = "";
      getLocalizedVersionNotes(version).forEach((note) => {
        const item = document.createElement("li");
        item.textContent = note;
        node.appendChild(item);
      });
      return;
    }
    node.textContent = getLocalizedVersionNote(version);
  });

  document.querySelectorAll("time[datetime]").forEach((time) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(time.dateTime)) time.textContent = formatDisplayDate(time.dateTime);
  });

  normalizeVisibleText();
};

applyLanguage();

const shouldRecordVisit = (() => {
  try {
    if (sessionStorage.getItem(visitSessionKey)) return false;
    sessionStorage.setItem(visitSessionKey, "1");
    return true;
  } catch {
    return true;
  }
})();

let siteVisitState = siteData.getVisitState();

const menus = [
  [navToggle, navLinks],
  [document.querySelector(".nav-panel-trigger"), document.querySelector(".nav-item")],
  [document.querySelector(".language-toggle"), document.querySelector(".language-switcher")],
];

const setMenu = (trigger, panel, open) => {
  trigger.setAttribute("aria-expanded", String(open));
  panel.classList.toggle("open", open);
};

menus.forEach(([trigger, panel]) => {
  trigger.addEventListener("click", () => {
    setMenu(trigger, panel, !panel.classList.contains("open"));
  });
});

const closeOutside = (event) => {
  menus.forEach(([trigger, panel]) => {
    if (!trigger.contains(event.target) && !panel.contains(event.target)) setMenu(trigger, panel, false);
  });
};
document.addEventListener("click", closeOutside);
document.addEventListener("focusin", closeOutside);
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const menu = menus.findLast(([, panel]) => panel.classList.contains("open"));
  if (menu) {
    setMenu(...menu, false);
    menu[0].focus();
  }
});

navLinks.querySelector(`[data-page="${currentPage}"]`)?.setAttribute("aria-current", "page");
document.querySelectorAll(".social-links a").forEach((link) => {
  link.title = link.getAttribute("aria-label");
});

themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
  saveTheme(nextTheme);
  if (getUrlTheme() && location.protocol !== "file:") {
    const url = new URL(location.href);
    url.searchParams.set(themeParamKey, nextTheme);
    history.replaceState(null, "", url);
  }
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || !link.pathname.endsWith(".html") || link.getAttribute("href").startsWith("#")) return;
  link.href = withCurrentTheme(link.getAttribute("href"));
});

document.querySelectorAll(".article-toc").forEach((toc) => {
  const toggle = toc.querySelector(".article-toc-toggle");
  const setTocOpen = (open) => {
    toc.classList.toggle("is-open", open);
    toc.setAttribute("aria-expanded", String(open));
    toggle?.setAttribute("aria-expanded", String(open));
  };

  setTocOpen(window.matchMedia("(min-width: 901px)").matches);
  toggle?.addEventListener("click", () => {
    setTocOpen(!toc.classList.contains("is-open"));
  });
});

const renderCategoryCounts = (counts) => {
  document.querySelectorAll("[data-category-count]").forEach((stat) => {
    const key = stat.dataset.categoryCount;
    const count = counts[key] ?? 0;
    stat.textContent = siteData.formatCount(count);
  });

  document.querySelectorAll("[data-category-count-label]").forEach((label) => {
    const key = label.dataset.categoryCountLabel;
    const count = counts[key] ?? 0;
    label.textContent = getLocalizedCountLabel(key, count);
  });
};

if (document.querySelector("[data-category-count]")) {
  renderCategoryCounts(siteData.categoryCounts);
}

const siteSearchInput = document.querySelector("[data-site-search]");
const siteSearchResults = document.querySelector("[data-site-search-results]");
const escapeSearchHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const getLocalizedSearchItem = (item) => {
  const categoryKey = String(item.key || "").replace(/^category-/, "");
  const kindKey =
    {
      Category: "navCategories",
      Tag: "navTags",
      Post: "navPosts",
      Tool: "navTools",
      Log: "navLogs",
    }[item.kind] || "";

  if (item.kind === "Post") {
    return {
      kind: kindKey ? t(kindKey) : item.kind,
      title: getLocalizedPostTitle(siteData.postTargets.find((post) => post.key === item.key)),
      description: getLocalizedPostSummary(siteData.postTargets.find((post) => post.key === item.key)),
    };
  }

  if (item.key === "tool-uyghur-vocabulary-trainer") {
    return {
      kind: t("navTools"),
      title: t("postUyghurVocabTitle"),
      description: t("toolUyghurVocabDesc"),
    };
  }

  if (item.key === "tool-chaghatay-dictionary") {
    return {
      kind: kindKey ? t(kindKey) : item.kind,
      title: t("navDictionary"),
      description: t("toolDictionaryDesc"),
    };
  }

  if (item.key?.startsWith("tag-")) {
    const tag = item.key.replace(/^tag-/, "");
    const count = siteData.tagIndex?.[tag]?.posts?.length || 0;
    return {
      kind: kindKey ? t(kindKey) : item.kind,
      title: `#${getLocalizedTagTitle(tag)}`,
      description: `${siteData.formatCount(count)} ${t(count === 1 ? "unitPost" : "unitPosts")}`,
    };
  }

  if (item.key?.startsWith("category-")) {
    const titleKey =
      {
        languages: "navLanguages",
        music: "navMusic",
        notes: "navNotes",
        tools: "navTools",
        tags: "navTags",
        logs: "navLogs",
      }[categoryKey] || "";
    const descriptionKey =
      {
        languages: "categoryLanguagesDesc",
        music: "categoryMusicDesc",
        notes: "categoryNotesDesc",
        tools: "categoryToolsDesc",
        tags: "categoryTagsDesc",
        logs: "categoryLogsDesc",
      }[categoryKey] || "";
    return {
      kind: kindKey ? t(kindKey) : item.kind,
      title: titleKey ? t(titleKey) : item.title,
      description: descriptionKey ? t(descriptionKey) : item.description,
    };
  }

  if (item.key?.startsWith("log-")) {
    const version = siteData.versions.find((entry) => `log-${entry.key}` === item.key);
    return {
      kind: kindKey ? t(kindKey) : item.kind,
      title: item.title,
      description: getLocalizedVersionNote(version),
    };
  }

  return {
    kind: kindKey ? t(kindKey) : item.kind,
    title: item.title,
    description: item.description,
  };
};

const renderSiteSearch = () => {
  if (!siteSearchInput || !siteSearchResults) return;

  const query = siteSearchInput.value.trim().toLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);

  if (!terms.length) {
    siteSearchResults.hidden = true;
    siteSearchResults.innerHTML = "";
    return;
  }

  const results = (siteData.searchIndex || [])
    .map((item) => {
      const display = getLocalizedSearchItem(item);
      const title = `${item.title || ""} ${display.title || ""}`.toLowerCase();
      const text = `${item.searchText || ""} ${item.description || ""} ${display.kind || ""} ${display.description || ""}`.toLowerCase();
      const matched = terms.every((term) => title.includes(term) || text.includes(term));
      if (!matched) return null;

      const titleScore = terms.reduce((score, term) => score + (title.includes(term) ? 2 : 0), 0);
      const textScore = terms.reduce((score, term) => score + (text.includes(term) ? 1 : 0), 0);
      return { ...item, display, score: titleScore + textScore };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, 8);

  siteSearchResults.hidden = false;

  if (!results.length) {
    siteSearchResults.innerHTML = `<p class="site-search-empty">${escapeSearchHtml(t("noSearchResults"))}</p>`;
    return;
  }

  siteSearchResults.innerHTML = results
    .map((item) => {
      const display = item.display || getLocalizedSearchItem(item);
      return `
        <a class="site-search-result" href="${localHref(item.href)}">
          <span>${escapeSearchHtml(display.kind)}</span>
          <strong>${escapeSearchHtml(display.title)}</strong>
          <em>${escapeSearchHtml(display.description)}</em>
        </a>
      `;
    })
    .join("");
};

siteSearchInput?.addEventListener("input", renderSiteSearch);
if (siteSearchResults) {
  siteSearchInput.addEventListener("focus", renderSiteSearch);
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-search")) siteSearchResults.hidden = true;
  });
  document.querySelector(".site-search").addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      siteSearchInput.focus();
      siteSearchResults.hidden = true;
    }
  });
}

document.querySelectorAll("[data-sort-posts]").forEach((list) => {
  [...list.querySelectorAll(".article-card")]
    .sort((a, b) => {
      const aTime = new Date(a.querySelector("time")?.dateTime || 0).getTime();
      const bTime = new Date(b.querySelector("time")?.dateTime || 0).getTime();
      return bTime - aTime;
    })
    .forEach((card) => list.appendChild(card));
});

randomLink?.addEventListener("click", (event) => {
  const targets = siteData.postTargets;
  const target = targets[Math.floor(Math.random() * targets.length)]?.href;
  if (!target) return;

  event.preventDefault();
  window.location.href = withCurrentTheme(target);
});

const likeButtons = [...document.querySelectorAll("[data-like-key]")];

const renderLikeButton = (button, count) => {
  const value = button.querySelector("[data-like-value]");
  if (!value) return;

  value.textContent = siteData.formatCount(count);
  button.setAttribute(
    "aria-label",
    count != null && Number.isFinite(Number(count)) ? `Like this page. ${Number(count).toLocaleString("en-US")} likes` : "Like this page. Likes unavailable",
  );
};

const renderLikeButtons = () => {
  likeButtons.forEach((button) => {
    const key = button.dataset.likeKey;
    renderLikeButton(button, siteData.getLikeCount(key));
  });
};

renderLikeButtons();

likeButtons.forEach((button) => {
  button.disabled = !siteStats?.isEnabled();
  button.addEventListener("click", async () => {
    const key = button.dataset.likeKey;
    const target = siteData.pageLikeTargets[key] || {};

    button.disabled = true;
    button.classList.remove("like-button-pulse");
    void button.offsetWidth;
    button.classList.add("like-button-pulse");
    window.setTimeout(() => button.classList.remove("like-button-pulse"), 360);

    try {
      const stats = await siteStats?.recordLike({
        key,
        title: target.title || key,
        href: target.href || window.location.pathname,
        kind: target.kind || "page",
      });
      if (stats) refreshRemoteStats(stats);
      button.removeAttribute("title");
    } catch {
      button.title = t("statsUnavailable");
      button.querySelector("[data-like-value]").textContent = t("statsUnavailable");
    } finally {
      button.disabled = false;
    }
  });
});

const liveClock = document.querySelector(".live-clock");
const visitCount = document.querySelector("[data-visit-count]");
const siteDays = document.querySelector("[data-site-days]");

const updateLiveClock = (clockFormatter) => {
  const now = new Date();
  const parts = clockFormatter.formatToParts(now);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  liveClock.textContent = `${value.year}-${value.month}-${value.day} ${value.hour}:${value.minute}:${value.second}`;
  liveClock.setAttribute("datetime", now.toISOString());
};

if (liveClock) {
  const clockFormatter = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  updateLiveClock(clockFormatter);
  setInterval(updateLiveClock, 1000, clockFormatter);
}

const updateVisitCount = () => {
  if (!visitCount) return;
  siteVisitState = siteData.getVisitState();
  document.querySelectorAll("[data-visit-count]").forEach((node) => {
    node.textContent = siteData.formatCount(siteVisitState.visits);
    node.title = siteData.hasRemoteStats() ? "" : t("statsUnavailable");
  });
};

updateVisitCount();

const renderTopLiked = () => {
  const top = siteData.getTopLikedTarget("post");
  const count = Number(top?.count || 0);
  if (!top || count <= 0) {
    const message = t(siteData.hasRemoteStats() ? "noLikedPost" : "statsUnavailable");
    document.querySelectorAll("[data-top-liked-card]").forEach((card) => {
      card.removeAttribute("href");
      card.classList.add("is-disabled");
      card.setAttribute("aria-disabled", "true");
      card.setAttribute("tabindex", "-1");
      card.setAttribute("aria-label", message);
    });

    document.querySelectorAll("[data-top-liked-count]").forEach((node) => {
      node.textContent = siteData.formatCount(siteVisitState.visits === null ? null : 0);
    });

    document.querySelectorAll("[data-top-liked-title]").forEach((node) => {
      node.textContent = message;
    });

    return;
  }

  document.querySelectorAll("[data-top-liked-card]").forEach((card) => {
    card.href = localHref(top.href);
    card.classList.remove("is-disabled");
    card.removeAttribute("aria-disabled");
    card.removeAttribute("tabindex");
    card.setAttribute("aria-label", getLocalizedPostTitle(top));
  });

  document.querySelectorAll("[data-top-liked-count]").forEach((node) => {
    node.textContent = siteData.formatCount(count);
  });

  document.querySelectorAll("[data-top-liked-title]").forEach((node) => {
    node.textContent = getLocalizedPostTitle(top);
  });
};

renderTopLiked();

const renderTrendingTag = () => {
  const tag = siteData.getTrendingTag();
  if (!tag) {
    document.querySelectorAll("[data-trending-tag-card]").forEach((card) => {
      card.href = localHref("categories/tags/index.html");
    });

    document.querySelectorAll("[data-trending-tag]").forEach((node) => {
      node.textContent = "#";
    });

    document.querySelectorAll("[data-trending-tag-meta]").forEach((node) => {
      node.textContent = t("noTagData");
    });

    return;
  }

  document.querySelectorAll("[data-trending-tag-card]").forEach((card) => {
    card.href = localHref(tag.href);
  });

  document.querySelectorAll("[data-trending-tag]").forEach((node) => {
    node.textContent = `#${getLocalizedTagTitle(tag.title)}`;
  });

  document.querySelectorAll("[data-trending-tag-meta]").forEach((node) => {
    const score = Number(tag.score || 0);
    node.textContent =
      score > 0
        ? `${siteData.formatCount(score)} ${t("statsLikesUnit")}`
        : `${tag.count} ${t(tag.count === 1 ? "unitPost" : "unitPosts")}`;
  });
};

const renderRecentUpdate = () => {
  const post = siteData.getRecentPost();
  const card = document.querySelector("[data-recent-update-card]");
  if (!card) return;
  if (!post) {
    card.removeAttribute("href");
    card.querySelector("[data-recent-update-title]").textContent = t("noPostYet");
    card.querySelector("[data-recent-update-date]").textContent = "";
    return;
  }
  card.href = localHref(post.href);
  card.querySelector("[data-recent-update-title]").textContent = getLocalizedPostTitle(post);
  card.querySelector("[data-recent-update-date]").textContent = formatDisplayDate(post.publishedAt);
};

renderTrendingTag();
renderRecentUpdate();

const renderCurrentVersion = () => {
  const version = siteData.getCurrentVersion?.();
  if (!version) return;

  document.querySelectorAll("[data-current-version-card]").forEach((card) => {
    card.href = localHref(version.href);
  });

  document.querySelectorAll("[data-current-version]").forEach((node) => {
    node.textContent = version.title;
  });
};

renderCurrentVersion();

const renderLatest = () => {
  const articles = document.querySelector("[data-recent-posts]");
  const list = articles || document.querySelector("[data-timeline-updates]");
  if (!list) return;

  const posts = [...siteData.postTargets]
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    .slice(0, articles ? 3 : 5);

  list.innerHTML = posts.map((post) => {
    const title = escapeSearchHtml(getLocalizedPostTitle(post));
    const date = `<time datetime="${post.publishedAt}">${formatDisplayDate(post.publishedAt)}</time>`;
    const href = localHref(post.href);
    if (!articles) {
      return `<a class="timeline-update-item" href="${href}"><strong>${title}</strong>${date}</a>`;
    }
    const tag = getLocalizedTagTitle(post.tags[0] || post.category);
    const tool = siteData.pageLikeTargets[post.tool];
    const shortcut = tool?.action ? `
      <a class="entry-tool" href="${localHref(tool.href)}">
        ${t(tool.action)}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>
      </a>` : "";
    return `
      <article class="entry-row">
        ${post.cover ? `<img src="${rootPrefix}${post.cover}" width="168" height="120" alt="" />` : ""}
        <div>
          <div class="entry-meta"><span>${escapeSearchHtml(tag)}</span>${date}</div>
          <h3><a class="entry" href="${href}">${title}</a></h3>
          <p>${escapeSearchHtml(getLocalizedPostSummary(post))}</p>
          ${shortcut}
        </div>
      </article>`;
  }).join("") || escapeSearchHtml(t("noPostYet"));
};

renderLatest();

const renderTimeline = () => {
  const track = document.querySelector("[data-timeline-track]");
  if (!track) return;
  track.querySelectorAll(".timeline-node, .timeline-empty").forEach((node) => node.remove());

  const posts = [
    ...siteData.postTargets,
    ...(siteData.versions || []).map((version) => ({
      ...version,
      category: t("navLogs"),
      title: version.title,
    })),
  ].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  track.dataset.count = String(posts.length);

  if (!posts.length) {
    track.insertAdjacentHTML(
      "beforeend",
      `<p class="timeline-empty">${escapeSearchHtml(t("timelineEmpty"))}</p>`,
    );
    return;
  }

  posts.forEach((post, index) => {
    const dateLabel = formatDisplayDate(post.publishedAt);

    const tagName = post.inert ? "div" : "a";
    const hrefAttribute = post.inert ? "" : ` href="${localHref(post.href)}"`;

    track.insertAdjacentHTML(
      "beforeend",
      `
        <${tagName} class="timeline-node ${post.inert ? "timeline-node-static" : ""} ${index === 0 ? "is-active" : ""}"${hrefAttribute}>
          <span class="node-dot"></span>
          <span class="node-card">
            <span class="node-copy">
              <strong>${escapeSearchHtml(getLocalizedPostTitle(post))}</strong>
              <time datetime="${post.publishedAt}">${dateLabel}</time>
              ${post.notes ? `<span>${escapeSearchHtml(getLocalizedVersionNotes(post)[0])}</span>` : ""}
            </span>
            ${post.cover ? `<img src="${rootPrefix}${post.cover}" alt="" width="100" height="76" />` : ""}
          </span>
        </${tagName}>
      `,
    );
  });
};

renderTimeline();

const updateSiteDays = () => {
  if (!siteDays) return;

  const createdAt = new Date(siteDays.dataset.createdAt);
  const diffDays = Math.max(0, Math.floor((Date.now() - createdAt.getTime()) / 86400000));
  siteDays.textContent = `${diffDays} ${t(diffDays === 1 ? "unitDay" : "unitDays")}`;
};

updateSiteDays();

const refreshRemoteStats = (stats) => {
  siteData.setRemoteStats(stats);
  siteVisitState = siteData.getVisitState();
  updateVisitCount();
  renderLikeButtons();
  renderTopLiked();
  renderTrendingTag();
};

const syncRemoteStats = async () => {
  if (!siteStats?.isEnabled()) {
    refreshRemoteStats(null);
    return;
  }

  try {
    const stats = shouldRecordVisit
      ? await siteStats.recordVisit({
          path: window.location.pathname,
          title: document.title,
        })
      : await siteStats.getStats();
    refreshRemoteStats(stats);
  } catch {
    try {
      refreshRemoteStats(await siteStats.getStats());
    } catch {
      refreshRemoteStats(null);
    }
  }
};

syncRemoteStats();
