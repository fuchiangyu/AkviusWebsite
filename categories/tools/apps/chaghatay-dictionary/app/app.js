(() => {
  "use strict";

  const LATIN_TO_ARABIC = {
    "ʿ": "ع",
    "ʾ": "ء",
    b: "ب",
    p: "پ",
    t: "ت",
    d: "د",
    "d.": "ض",
    "t.": "ذ",
    r: "ر",
    z: "ز",
    "x.": "ظ",
    "ż": "ز",
    "ž": "ژ",
    s: "س",
    "s.": "ص",
    "š": "ش",
    c: "ج",
    "ǰ": "ج",
    j: "ج",
    "č": "چ",
    ç: "چ",
    f: "ف",
    q: "ق",
    k: "ک",
    g: "گ",
    "ġ": "غ",
    "ğ": "غ",
    n: "ن",
    m: "م",
    l: "ل",
    h: "ه",
    "h.": "ح",
    x: "خ",
    v: "و",
    w: "و",
    y: "ی",
    a: "ا",
    "ā": "ا",
    "ī": "ی",
    "ū": "و",
    "ä": "ە",
    e: "ە",
    i: "ی",
    "ï": "ی",
    ı: "ی",
    o: "و",
    "ö": "و",
    u: "و",
    "ü": "و",
  };

  const SHORT_VOWELS = new Set(["a", "ä", "e", "i", "ï", "ı", "o", "ö", "u", "ü"]);
  const INITIAL_VOWELS = new Set([...SHORT_VOWELS, "ā", "ī", "ū"]);

  const ARABIC_EXCEPTIONS = {
    كتاب: "kitāb",
    کتاب: "kitāb",
    دنيا: "dunyā",
    دنیا: "dunyā",
    اياغ: "ayaġ",
    ایاغ: "ayaġ",
  };

  const LATIN_ARABIC_OVERRIDES = {
    kitāb: "کتاب",
    dunyā: "دنیا",
    "muʿallim": "معلم",
    "ʿaǰab": "عجب",
    "ʿahd": "عهد",
  };

  const ARABIC_TO_LATIN = {
    ا: "a",
    آ: "a",
    ب: "b",
    پ: "p",
    ت: "t",
    ث: "s",
    ج: "ǰ",
    چ: "č",
    ح: "h.",
    خ: "x.",
    د: "d",
    ذ: "t.",
    ر: "r",
    ز: "z",
    ژ: "ž",
    س: "s",
    ش: "š",
    ص: "s.",
    ض: "d.",
    ط: "s.",
    ظ: "x.",
    ع: "ʿ",
    غ: "ġ",
    ف: "f",
    ق: "q",
    ك: "k",
    ک: "k",
    گ: "g",
    ڭ: "ñ",
    ل: "l",
    م: "m",
    ن: "n",
    و: "u",
    ه: "h",
    ھ: "h",
    ە: "ä",
    ة: "a",
    ي: "y",
    ی: "y",
    ى: "y",
  };

  const ABBREVIATIONS = {
    ABU: "Abusqa (Guzeldir 2002)",
    AH: "Kitab al-Idrak (Caferoglu 1931, Ozyetgin 2001)",
    AHkb: "quotations from the Kitab-i Baylik",
    BM: "Kitab bulgat al-mustaq (Zajaczkowski 1954, 1958)",
    BV: "Kitab baytarat al-vadih (Istanbul MS, Nissman 1969)",
    BVp: "Paris MS (Ozgur 1994)",
    "Calcutta d.": "Fadl allah Khan (1825)",
    CC: "Codex Cumanicus (Gronbech 1942, Drimba 2000, Argunsah & Guner 2015)",
    CCa: "Codex Cumanicus, German section",
    CCb: "Codex Cumanicus, Italian section",
    CCp: "Codex Cumanicus, items listed as Persian",
    CL: "Clauson (1972)",
    DK: "Dankoff & Kelly (1982)",
    DM: "ad-Durra al-mudi'a (Zajaczkowski 1965a-b, 1968, 1969; Toparli 2003)",
    DQ: "Kitab-i Dada Qorqud (Tezcan & Boeschoten 2001)",
    DQg: "Kitab-i Dada Qorqud, MS Gonbad",
    DQy: "Topkapi Sarayi Oguznamesi",
    DS: "Derleme Sozlugu",
    FK: "Harezm Turkcesi fal kitabi",
    FAZa: "text in Fazylov (1989)",
    FAZb: "text in Fazylov (1990)",
    FZ: "Turkic materials from Farhang-i Zafan-guya",
    GUL: "Gulistan bi-t-Turki",
    HAU: "Wilkens (2021)",
    HK: "Halasi Kun (1947)",
    IM: "Ibn al-Muhanna, Kitab Hilyat al-insan wa-Halbat al-lisan",
    IMa: "Ibn al-Muhanna, from Kilisli Rifat and Karagozlu",
    IMb: "Ibn al-Muhanna, from Melioranski",
    IN: "Kitab fi ilm an-nussab",
    IrM: "Irsad al-muluk va s-salatin",
    JET: "Jarring (1964)",
    KA: "Kitab al-Af'al",
    KBK: "Kasikbas Kitabi",
    KD: "Rasulid Hexaglot",
    KNagy: "Kincses-Nagy (2018)",
    KT: "Kitabi majmua-i tarjuman",
    LisAr: "Ibn Manzur, Lisan al-Arab",
    LN: "Hojandi, Latafatnama",
    MA: "Muqaddimat al-adab",
    MAv: "Muqaddimat al-adab, verbs",
    MAn: "Muqaddimat al-adab, non-verbs",
    MG: "Margin Grammar",
    MiN: "Mi'rajnama",
    MK: "Mahmud Kasgari, Divan lugati t-Turk",
    MM: "Mu'in al-Murid",
    MN: "Muhabbatnama",
    MO: "Manzum Oguzname",
    MuG: "Munyat al-guzat",
    NF: "Nahj al-Faradis",
    ON: "Oguzname",
    OTW: "Erdal (1991)",
    PdC: "Pavet de Courteille (1870)",
    QA: "Qisas al-Anbiya'",
    QAt: "Qisas al-Anbiya', Tehran MS",
    QAc: "Qisas al-Anbiya', MS Academy St. Petersburg",
    QAb: "Qisas al-Anbiya', MS National Library St. Petersburg",
    QAba: "Qisas al-Anbiya', Baku MS",
    QB: "Qutadgu Bilig",
    QK: "Qawanin al-kulliyya",
    QT1: "Rylands interlinear translation of the Quran",
    QT2: "Anonymous tafsir",
    QT3: "Interlinear translation, Turk ve Islam Eserleri Muzesi",
    QT4: "Interlinear translation, Suleymaniye Kutuphanesi",
    QT5: "Interlinear translation, MS Mashhad",
    QT6: "Interlinear translation, MS Tashkent",
    QY: "Qissa-i Yusuf",
    Radl: "Radloff (1960)",
    "Radl.": "Radloff (1960)",
    RAS: "Rasanen (1969)",
    "RÄS": "Rasanen (1969)",
    RH: "Kitab fi riyadat al-hayl",
    RR: "Rizvan Sah ile Ruh-Afza hikayesi",
    SAN: "Sanglax",
    SEV: "Sevortjan (1974-)",
    SQ: "Siraj al-Qulub",
    ST: "Steingass (1947)",
    TMEN: "Doerfer (1963-1975)",
    TN: "Tansuqnama",
    TTS: "Tarama Sozlugu",
    TZ: "at-Tuhfa az-zakiyya",
    UTIL: "Ma'rufov (red., 1981)",
    "ŬTIL": "Ma'rufov (red., 1981)",
    UW: "Uigurisches Worterbuch",
    WE: "Wehr (1971)",
    WOT: "Rona-Tas & Berta (2011)",
    XS: "Husrav u Sirin",
    "XŠ": "Husrav u Sirin",
    YL: "yarliq documents",
    ZE: "Zenker (1866-1876)",
    "abl.": "ablative",
    "acc.": "accusative",
    "adv.": "adverb",
    "alt.": "Altay Turkic",
    "aor.": "aorist",
    "ar.": "Arabic",
    "aram.": "Aramaic",
    "arm.": "Armenian",
    "aux.": "auxiliary",
    "az.": "Azerbaijani",
    "bar.": "Baraba Tatar",
    "bsk.": "Bashkir",
    "bšk.": "Bashkir",
    "chin.": "Chinese",
    "comp.": "comparative",
    "cond.": "conditional",
    "conj.": "conjunction",
    "dat.": "dative",
    "descr.": "descriptive",
    "dial.": "dialect",
    "dimin.": "diminutive",
    "dir.": "directive",
    "equ.": "equative",
    "esp.": "especially",
    "excl.": "exclamation",
    "fem.": "feminine",
    "fig.": "figurative",
    "g.": "general",
    "gen.": "genitive",
    "germ.": "German",
    "gk.": "Greek",
    Gr: "grammar",
    "hap.": "hapax legomenon",
    "hung.": "Hungarian",
    "imp.": "imperative",
    "inf.": "infinitive",
    Ioc: "in our own country",
    "iran.": "Iranian",
    "it.": "Italian",
    "itr.": "intransitive",
    "kar.": "Karaim",
    "khak.": "Khakas",
    "khwar.": "Khwarezmian (Iranic)",
    "krg.": "Kirghiz",
    "kzk.": "Kazakh",
    "l.": "line",
    "lat.": "Latin",
    "lg.": "language",
    "lit.": "Lithuanian",
    "loc.": "locative",
    "mgk.": "Middle Greek",
    "mistr.": "mistranslation",
    "misvoc.": "misvocalized",
    "mmong.": "Middle Mongolian",
    "mpers.": "Middle Persian",
    Mrg: "margin",
    "nog.": "Noghay",
    "onom.": "onomatopoeic",
    "osm.": "Ottoman / Old Anatolian Turkish",
    "ot.": "Old Turkic",
    "pers.": "Persian",
    "pl.": "plural",
    "poss.": "possessive",
    "postp.": "postposition",
    "prtcp.": "participle",
    qip: "Kipchak",
    "russ.": "Russian",
    "skr.": "Sanskrit",
    "sogd.": "Sogdian",
    "syn.": "synonym",
    "taj.": "Tajik",
    "tat.": "Volga Tatar",
    "temp.": "temporal",
    "tib.": "Tibetan",
    "tk.": "Turkic",
    tkm: "Turkmen",
    "tkm.": "modern Turkmen",
    "tokh.": "Tokharian",
    toqs: "reference in AH to an unknown tribe called Toqsuba",
    "tr.": "transitive",
    "tt.": "Turkish",
    turk: "in Turkestan",
    "ukr.": "Ukrainian",
    "uyg.": "modern Uighur",
    "uzb.": "Uzbek",
    "yak.": "Yakut",
  };

  function normalize(text) {
    return text
      .toLocaleLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "");
  }

  function latinToArabic(text) {
    const trimmed = text.trim().normalize("NFC").toLowerCase();
    if (Object.hasOwn(LATIN_ARABIC_OVERRIDES, trimmed)) return LATIN_ARABIC_OVERRIDES[trimmed];

    const clean = text
      .toLocaleLowerCase()
      .normalize("NFC")
      .replace(/[0-9=*?,;:!|\/\[\](){}<>'’‘“”"]/g, "");
    let output = "";
    let atWordStart = true;
    for (let i = 0; i < clean.length; i += 1) {
      const pair = clean.slice(i, i + 2);
      if (pair === "ng") {
        output += "نگ";
        i += 1;
        atWordStart = false;
        continue;
      }
      if (pair.endsWith(".") && Object.hasOwn(LATIN_TO_ARABIC, pair)) {
        output += LATIN_TO_ARABIC[pair];
        i += 1;
        atWordStart = false;
        continue;
      }
      const char = clean[i];
      if (char === ".") continue;
      if (/\s/u.test(char)) {
        output += char;
        atWordStart = true;
      } else if (atWordStart && INITIAL_VOWELS.has(char)) {
        output += "ا";
        atWordStart = false;
      } else if (char === "ä" || char === "e") {
        output += "ە";
        atWordStart = false;
      } else if (char === "a") {
        output += "ا";
        atWordStart = false;
      } else if (SHORT_VOWELS.has(char)) {
        atWordStart = false;
      } else {
        output += LATIN_TO_ARABIC[char] ?? char;
        atWordStart = false;
      }
    }
    return output
      .replace(/([بتدذرزژسشصضطظعغفقکگلمنهحخ])\1+/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeArabic(text) {
    return text
      .normalize("NFC")
      .replace(/[ًٌٍَُِّْٰـ]/g, "")
      .replace(/[كيى]/g, (char) => ({ ك: "ک", ي: "ی", ى: "ی" })[char]);
  }

  function arabicToLatin(text) {
    const normalized = normalizeArabic(text.trim());
    if (!normalized) return "";
    if (Object.hasOwn(ARABIC_EXCEPTIONS, normalized)) return ARABIC_EXCEPTIONS[normalized];

    const exact = entries.find(entry => entry.spelling === normalized);
    if (exact) return exact.headword;

    let output = "";
    const chars = [...normalized];
    for (let index = 0; index < chars.length; index += 1) {
      const char = chars[index];
      const previous = chars[index - 1] || "";
      if (char === "ا" || char === "آ") {
        output += index === 0 || previous === "ی" || previous === "ي" ? "a" : "ā";
      } else if (char === "و") {
        output += "u";
      } else if (char === "ی" || char === "ي" || char === "ى") {
        output += "y";
      } else {
        output += ARABIC_TO_LATIN[char] ?? char;
      }
    }
    return output.replace(/\s+/g, " ").trim();
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (char) => {
      const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
      return map[char];
    });
  }

  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function getAbbreviationNotes(text) {
    return Object.entries(ABBREVIATIONS)
      .filter(([abbr]) => {
        const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(abbr)}(?=$|[^\\p{L}\\p{N}])`, "u");
        return pattern.test(text);
      })
      .sort(([a], [b]) => a.localeCompare(b));
  }

  function renderAbbreviationNotes(text) {
    const notes = getAbbreviationNotes(text);
    if (!notes.length) return "";
    return `<section class="abbr-notes">
      <h3>${t("abbreviations")}</h3>
      <dl>
        ${notes.map(([abbr, meaning]) => `<div><dt>${escapeHtml(abbr)}</dt><dd>${escapeHtml(meaning)}</dd></div>`).join("")}
      </dl>
    </section>`;
  }

  const data = window.DICTIONARY_ENTRIES;
  if (!data?.length) return toolKit.failed();

  const entries = data.map(entry => ({
    ...entry,
    spelling: normalizeArabic(entry.arabic),
  }));
  const input = toolKit.searchField("searchInput", "lookupHint");
  const results = document.querySelector("#results");
  const detail = document.querySelector("#detail");
  const modes = document.querySelectorAll("#search-mode button");
  const latinInput = document.querySelector("#latinInput");
  const arabicInput = document.querySelector("#arabicInput");
  const pageSize = 10;
  const mobile = window.matchMedia("(max-width: 740px)");
  let filtered = entries;
  let page = 1;
  let selected;
  let headwordsOnly = false;

  function matches(query) {
    const needle = normalizeArabic(normalize(query));
    if (!needle) return entries;
    // Retain dictionary order within exact, prefix, substring and definition matches.
    const groups = [[], [], [], []];
    for (const entry of entries) {
      const { sortKey, spelling } = entry;
      if (sortKey === needle || spelling === needle) groups[0].push(entry);
      else if (sortKey.startsWith(needle) || spelling.startsWith(needle)) groups[1].push(entry);
      else if (sortKey.includes(needle) || spelling.includes(needle)) groups[2].push(entry);
      else if (!headwordsOnly && entry.searchText.includes(needle)) groups[3].push(entry);
    }
    return groups.flat();
  }

  function renderDetail() {
    if (!selected) {
      detail.innerHTML = `<p class="tool-message">${t("noWords")}</p>`;
      return;
    }

    const { id, headword, arabic, page, text } = selected;
    detail.innerHTML = `
      <a class="back-to-index" href="#word-index">${t("resultsLabel")}</a>
      <div class="entry-ref" dir="ltr">№ ${id} <span>p. ${page}</span></div>
      <header class="word-title" dir="ltr">
        <h2>${escapeHtml(headword)}</h2>
        <bdi dir="rtl" lang="chg">${escapeHtml(arabic)}</bdi>
      </header>
      <p class="spelling-note">${t("spellingNote")}</p>
      <p class="definition" dir="ltr" lang="en">${escapeHtml(text)}</p>
      ${renderAbbreviationNotes(text)}
    `;
    detail.querySelector(".back-to-index").onclick = event => {
      event.preventDefault();
      results.querySelector('[aria-current="true"]')?.focus({ preventScroll: true });
      document.querySelector("#word-index").scrollIntoView();
    };
  }

  // Keep searches in the fragment so a shared URL also works offline.
  function saveLocation() {
    const params = new URLSearchParams();
    if (input.value) params.set("q", input.value);
    if (headwordsOnly) params.set("mode", "headword");
    if (selected && selected !== filtered[0]) params.set("entry", selected.id);
    const hash = params.toString();
    const url = new URL(location.href);
    url.hash = hash;
    history.replaceState(null, "", url);
  }

  const renderPager = toolKit.pager(next => {
    showPage(next);
    saveLocation();
    document.querySelector("#word-index").scrollIntoView({block: "nearest"});
  });

  function showPage(next, index = (next - 1) * pageSize) {
    page = next;
    selected = filtered[index];
    const offset = (page - 1) * pageSize;
    results.innerHTML = filtered.slice(offset, offset + pageSize).map((entry, i) => `
      <li>
        <button type="button" data-index="${offset + i}" aria-current="${entry === selected}" dir="ltr">
          <span>${escapeHtml(entry.headword)}</span>
          <bdi dir="rtl" lang="chg">${escapeHtml(entry.arabic)}</bdi>
        </button>
      </li>`).join("");
    renderPager(page, Math.ceil(filtered.length / pageSize));
    renderDetail();
  }

  function search(id) {
    filtered = matches(input.value.trim());
    const index = id ? Math.max(0, filtered.findIndex(entry => entry.id === id)) : 0;
    document.querySelector("#entryCount").textContent = filtered.length.toLocaleString("en");
    modes.forEach(button => {
      button.setAttribute("aria-pressed", String((button.dataset.mode === "headword") === headwordsOnly));
    });
    showPage(1 + Math.floor(index / pageSize), index);
  }

  function restore() {
    const params = new URLSearchParams(location.hash.slice(1));
    input.value = params.get("q") || "";
    headwordsOnly = params.get("mode") === "headword";
    search(Number(params.get("entry")));
  }

  function readSelection() {
    if (!selected) return;
    detail.focus({preventScroll: true});
    detail.scrollIntoView({block: "nearest"});
  }

  input.addEventListener("input", () => {
    search();
    saveLocation();
  });
  input.addEventListener("keydown", event => {
    if (!event.isComposing && event.key === "Enter") readSelection();
  });
  modes.forEach(button => {
    button.addEventListener("click", () => {
      headwordsOnly = button.dataset.mode === "headword";
      search();
      saveLocation();
    });
  });

  results.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    results.querySelector('[aria-current="true"]')?.setAttribute("aria-current", "false");
    button.setAttribute("aria-current", "true");
    selected = filtered[Number(button.dataset.index)];
    renderDetail();
    saveLocation();
    if (mobile.matches || detail.getBoundingClientRect().top < 0) readSelection();
  });

  latinInput.addEventListener("input", () => {
    arabicInput.value = latinToArabic(latinInput.value);
  });
  arabicInput.addEventListener("input", () => {
    latinInput.value = arabicToLatin(arabicInput.value);
  });
  window.addEventListener("hashchange", restore);
  restore();
})();
