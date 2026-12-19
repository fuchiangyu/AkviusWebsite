(async () => {
  "use strict";

  const $ = id => document.getElementById(id);
  const bankSelect = $("bank-select");
  const levelSelect = $("level-select");
  const search = toolKit.searchField("search", "wordHint");
  const onlyDue = $("only-due");
  const shuffleOrder = $("shuffle");
  const latinToggle = $("latin-toggle");
  const card = $("word-card");
  const options = $("choices");
  const views = document.querySelectorAll("[data-view]");
  const tabs = document.querySelectorAll("#mode-tabs button");
  const pageSize = 25;
  const storageKey = "uyghur-vocab-progress-v1";
  const latinKey = "uyghur-vocab-latin-display";

  let progress = {};
  let latinDisplay = false;
  let mode = "flashcard";
  let bank;
  let selection = [];
  let session = [];
  let index = 0;
  let listPage = 1;
  let answered = false;
  let reviewLocked = false;
  let storageReady = true;

  try {
    latinDisplay = localStorage.getItem(latinKey) === "1";
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) throw new Error("Invalid progress");
    progress = saved;
  } catch {
    // A failed read must not overwrite an existing study record.
    storageReady = false;
    $("storage-message").hidden = false;
    $("local-progress").hidden = true;
    $("clear-progress").disabled = true;
  }

  function save(key, value) {
    if (!storageReady) return;
    try {
      localStorage.setItem(key, value);
      $("storage-message").hidden = true;
      $("local-progress").hidden = false;
    } catch {
      $("storage-message").hidden = false;
      $("local-progress").hidden = true;
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => {
      const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
      return entities[char];
    });
  }

  function getWordProgress(id) {
    return progress[id] || { score: 0, reviews: 0 };
  }

  function memoryState(word) {
    const score = getWordProgress(word.id).score;
    if (score >= 4) return "known";
    if (score > 0) return "fuzzy";
    return "new";
  }

  function setWordProgress(id, delta) {
    const item = getWordProgress(id);
    item.score = Math.max(0, Math.min(5, item.score + delta));
    item.reviews += 1;
    item.updatedAt = new Date().toISOString();
    progress[id] = item;
    save(storageKey, JSON.stringify(progress));
  }


  function shuffle(items) {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  function normalize(text) {
    return String(text || "").toLowerCase().normalize("NFC").trim();
  }


  function isVerb(word) {
    return word?.pos === "动";
  }

  function arabicUyghurWithVerbMarker(word) {
    const text = String(word?.ug || "").trim();
    if (!text || !isVerb(word) || text.endsWith("ـ")) return text;
    return `${text}ـ`;
  }

  const latinMap = {
    "ا": "a",
    "ە": "e",
    "ې": "é",
    "ى": "i",
    "ي": "y",
    "ۇ": "u",
    "ۈ": "ü",
    "و": "o",
    "ۆ": "ö",
    "ۋ": "w",
    "ب": "b",
    "پ": "p",
    "ت": "t",
    "ج": "j",
    "چ": "ch",
    "خ": "x",
    "د": "d",
    "ر": "r",
    "ز": "z",
    "ژ": "zh",
    "س": "s",
    "ش": "sh",
    "غ": "gh",
    "ف": "f",
    "ق": "q",
    "ك": "k",
    "گ": "g",
    "ڭ": "ng",
    "ل": "l",
    "م": "m",
    "ن": "n",
    "ھ": "h",
  };

  function toLatinUyghur(text) {
    let hasLettersInToken = false;
    let result = "";
    for (const char of String(text || "")) {
      if (char === "ئ") {
        result += hasLettersInToken ? "'" : "";
        continue;
      }
      if (char === "ـ") {
        result += "-";
        continue;
      }
      if (latinMap[char]) {
        result += latinMap[char];
        hasLettersInToken = true;
        continue;
      }
      result += char;
      if (/[\s,，،؛;:.!?؟()[\]{}"“”'‘’]/.test(char)) hasLettersInToken = false;
    }
    return result;
  }

  function displayUyghur(word) {
    const marked = arabicUyghurWithVerbMarker(word);
    return latinDisplay ? toLatinUyghur(marked) : marked;
  }

  function displayValency(word) {
    const value = String(word?.valency || "").trim();
    return latinDisplay ? toLatinUyghur(value) : value;
  }

  function normalizePayload(rawPayload) {
    const normalized = {
      ...rawPayload,
      banks: (rawPayload?.banks || []).map((bank) => {
        if (!Array.isArray(bank.rows) || !Array.isArray(bank.columns)) return bank;
        const words = bank.rows.map((row, rowIndex) => {
          const word = {};
          bank.columns.forEach((column, columnIndex) => {
            word[column] = row[columnIndex] ?? "";
          });
          if (!word.id) word.id = `${bank.id}-${rowIndex + 1}`;
          return word;
        });
        // The supplied level totals include rows that have no level.
        const levels = {};
        for (const word of words) {
          word.level ||= "ungraded";
          levels[word.level] = (levels[word.level] || 0) + 1;
        }
        return { ...bank, levels, words };
      }),
    };
    return normalized;
  }

  function levelName(level) {
    return level === "ungraded" ? t("ungraded") : level;
  }

  function selectBank() {
    bank = payload.banks[bankSelect.selectedIndex];
    $("bank-field").hidden = payload.banks.length === 1;
    $("bank-name").textContent = bankSelect.selectedOptions[0].text;
    levelSelect.replaceChildren(new Option(t("allLevels") + " (" + bank.words.length + ")", "all"));
    const levels = Object.keys(bank.levels).sort((a, b) => {
      if (a === "ungraded") return 1;
      if (b === "ungraded") return -1;
      return a.localeCompare(b);
    });
    for (const level of levels) {
      levelSelect.add(new Option(levelName(level) + " (" + bank.levels[level] + ")", level));
    }
    applyFilters();
  }

  function applyFilters() {
    const query = normalize(search.value);
    selection = bank.words.filter(word =>
      (levelSelect.value === "all" || word.level === levelSelect.value) &&
      (!query || word.searchText.includes(query))
    );
    session = selection.filter(word => !onlyDue.checked || memoryState(word) !== "known");
    if (shuffleOrder.checked && mode !== "list") session = shuffle(session);
    index = 0;
    listPage = 1;
    render();
  }

  function showProgress() {
    const counts = { known: 0, fuzzy: 0, new: 0 };
    for (const word of selection) counts[memoryState(word)]++;
    $("known-count").textContent = counts.known;
    $("learning-count").textContent = counts.fuzzy;
    $("new-count").textContent = counts.new;
    const unit = 100 / Math.max(1, selection.length);
    $("known-bar").style.width = counts.known * unit + "%";
    $("learning-bar").style.width = counts.fuzzy * unit + "%";
  }

  function showScript(element, text) {
    element.lang = latinDisplay ? "ug-Latn" : "ug-Arab";
    element.dir = latinDisplay ? "ltr" : "rtl";
    element.textContent = text;
  }

  function renderCard() {
    const word = session[index];
    $("card-level").textContent = levelName(word.level);
    $("card-pos").textContent = word.pos;
    showScript($("card-ug"), displayUyghur(word));
    showScript($("card-valency"), displayValency(word));
    $("card-zh").textContent = word.zh;
    $("card-zh").hidden = true;
    $("reveal").hidden = false;
    $("card-position").textContent = (index + 1) + " / " + session.length;
    $("prev-card").disabled = index === 0;
    $("next-card").disabled = index === session.length - 1;
  }

  function reveal() {
    $("card-zh").hidden = false;
    $("reveal").hidden = true;
  }

  function advance() {
    if (onlyDue.checked && memoryState(session[index]) === "known") {
      session.splice(index, 1);
    } else {
      index++;
    }
    if (index >= session.length) index = 0;
    render();
  }

  function review(action) {
    if (reviewLocked || !session.length || mode !== "flashcard") return;
    reviewLocked = true;
    setWordProgress(session[index].id, { again: -1, hard: 1, known: 2 }[action]);
    advance();
    setTimeout(() => { reviewLocked = false; }, 200);
  }

  // Distractors use different meanings, even for synonyms in the same word bank.
  function renderQuiz() {
    const word = session[index];
    answered = false;
    showScript($("quiz-word"), displayUyghur(word));
    $("quiz-meta").textContent = levelName(word.level) + " · " + word.pos;
    $("quiz-result").textContent = "";
    const meanings = new Set([word.zh]);
    for (const alternative of shuffle(bank.words)) {
      if (alternative.level === word.level && alternative.ug !== word.ug) meanings.add(alternative.zh);
      if (meanings.size === 4) break;
    }
    options.replaceChildren(...shuffle([...meanings]).map(meaning => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = meaning;
      return button;
    }));
  }

  function answer(button) {
    if (answered || !button || mode !== "quiz") return;
    answered = true;
    const word = session[index];
    const correct = button.textContent === word.zh;
    for (const option of options.children) {
      option.disabled = true;
      if (option.textContent === word.zh) option.classList.add("correct");
    }
    if (!correct) button.classList.add("wrong");
    $("quiz-result").textContent = correct ? t("correctAnswer") : t("answerLabel") + ": " + word.zh;
    setWordProgress(word.id, correct ? 1 : -1);
    showProgress();
    $("next-quiz").focus({preventScroll: true});
  }

  const renderPager = toolKit.pager(page => {
    listPage = page;
    renderList();
    document.querySelector(".study-head").scrollIntoView();
  });

  function renderList() {
    const start = (listPage - 1) * pageSize;
    const script = latinDisplay ? 'dir="ltr" lang="ug-Latn"' : 'dir="rtl" lang="ug-Arab"';
    $("word-table").innerHTML = session.slice(start, start + pageSize).map((word, offset) => {
      const state = memoryState(word);
      const label = t({ known: "known", fuzzy: "learning", new: "newWord" }[state]);
      return `<tr>
        <td><button type="button" data-index="${start + offset}" ${script}>${escapeHtml(displayUyghur(word))}</button>
          <small ${script}>${escapeHtml(displayValency(word))}</small></td>
        <td lang="zh" dir="ltr"><small>${escapeHtml(word.pos)}</small> ${escapeHtml(word.zh)}</td>
        <td>${escapeHtml(levelName(word.level))}</td>
        <td class="status-${state}">${label}</td>
      </tr>`;
    }).join("");
    renderPager(listPage, Math.ceil(session.length / pageSize));
  }

  function render() {
    tabs.forEach(tab => tab.setAttribute("aria-pressed", String(tab.dataset.mode === mode)));
    views.forEach(view => { view.hidden = view.dataset.view !== mode || !session.length; });
    $("no-words").hidden = session.length > 0;
    shuffleOrder.closest("label").hidden = mode === "list";
    latinToggle.setAttribute("aria-pressed", String(latinDisplay));
    latinToggle.setAttribute("aria-label", t("romanized"));
    showProgress();
    if (!session.length) {
      $("no-words").textContent = t(selection.length ? "studyComplete" : "noWords");
      return;
    }
    if (mode === "flashcard") renderCard();
    if (mode === "quiz") renderQuiz();
    if (mode === "list") renderList();
  }

  function switchMode(next, target = session[index]) {
    if (mode === next) return;
    const previous = mode;
    mode = next;
    if (onlyDue.checked) session = session.filter(word => memoryState(word) !== "known");
    if (mode === "list") {
      session.sort((a, b) => a.order - b.order);
      const row = Math.max(0, session.indexOf(target));
      listPage = Math.floor(row / pageSize) + 1;
    } else if (previous === "list" && shuffleOrder.checked) {
      session = shuffle(session);
    }
    index = Math.max(0, session.indexOf(target));
    render();
  }

  bankSelect.addEventListener("change", selectBank);
  levelSelect.addEventListener("change", applyFilters);
  search.addEventListener("input", applyFilters);
  onlyDue.addEventListener("change", applyFilters);
  shuffleOrder.addEventListener("change", applyFilters);
  tabs.forEach(tab => tab.addEventListener("click", () => switchMode(tab.dataset.mode)));
  $("word-table").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    switchMode("flashcard", session[Number(button.dataset.index)]);
    document.querySelector(".study-head").scrollIntoView();
    $("reveal").focus({preventScroll: true});
  });

  $("reveal").addEventListener("click", reveal);
  $("prev-card").addEventListener("click", () => {
    if (index > 0) { index--; renderCard(); }
  });
  $("next-card").addEventListener("click", () => {
    if (index < session.length - 1) { index++; renderCard(); }
  });
  $("next-quiz").addEventListener("click", advance);
  options.addEventListener("click", event => answer(event.target.closest("button")));
  document.querySelectorAll("[data-review]").forEach(button => {
    button.addEventListener("click", () => review(button.dataset.review));
  });
  $("clear-progress").addEventListener("click", () => {
    if (!window.confirm(t("clearConfirm"))) return;
    for (const word of bank.words) delete progress[word.id];
    save(storageKey, JSON.stringify(progress));
    applyFilters();
  });
  latinToggle.addEventListener("click", () => {
    latinDisplay = !latinDisplay;
    save(latinKey, latinDisplay ? "1" : "0");
    latinToggle.setAttribute("aria-pressed", String(latinDisplay));
    const word = session[index];
    if (!word) return;
    if (mode === "list") return renderList();
    showScript($(mode === "quiz" ? "quiz-word" : "card-ug"), displayUyghur(word));
    if (mode === "flashcard") showScript($("card-valency"), displayValency(word));
  });

  document.addEventListener("keydown", event => {
    if (!session.length || event.isComposing || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest("input, select, textarea, a, .site-header, summary")) return;
    if (mode === "flashcard") {
      if (event.code === "Space" && !event.target.closest("button")) {
        event.preventDefault();
        reveal();
      }
      if (event.key === "ArrowLeft") $("prev-card").click();
      if (event.key === "ArrowRight") $("next-card").click();
      if (/^[123]$/.test(event.key)) review(["again", "hard", "known"][Number(event.key) - 1]);
    } else if (mode === "quiz" && /^[1234]$/.test(event.key)) {
      answer(options.children[Number(event.key) - 1]);
    }
  });

  // Limit gesture capture to the word itself so the rest of the page can scroll.
  const face = card.querySelector(".word-face");
  let start = null;
  face.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || reviewLocked) return;
    start = { x: event.clientX, y: event.clientY };
    face.setPointerCapture(event.pointerId);
  });
  function dragAction(event) {
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > Math.max(75, Math.abs(dy) * 1.2)) return dx > 0 ? "known" : "again";
    if (Math.abs(dy) > Math.max(75, Math.abs(dx) * 1.2)) return "hard";
    return "";
  }
  face.addEventListener("pointermove", event => {
    if (start && event.isPrimary) card.dataset.swipe = dragAction(event);
  });
  face.addEventListener("pointerup", event => {
    if (!start || !event.isPrimary) return;
    const action = dragAction(event);
    if (action) review(action);
    else if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < 8) reveal();
  });
  face.addEventListener("lostpointercapture", () => {
    start = null;
    delete card.dataset.swipe;
  });

  let payload = window.WORD_BANKS;
  if (!payload) {
    try {
      const response = await fetch("app/data/wordbanks.json");
      if (!response.ok) return toolKit.failed();
      payload = await response.json();
    } catch {
      return toolKit.failed();
    }
  }
  if (!payload?.banks?.length) return toolKit.failed();
  payload = normalizePayload(payload);
  payload.banks.forEach(item => {
    bankSelect.add(new Option(item.id === "tq5000" && !document.documentElement.lang.startsWith("zh")
      ? "Uyghur Common 5000" : item.name, item.id));
    item.words.forEach((word, i) => {
      word.order = i;
      word.searchText = normalize([word.zh, word.ug, toLatinUyghur(word.ug), word.pos,
        word.valency, toLatinUyghur(word.valency), word.level].join(" "));
    });
  });
  if (matchMedia("(max-width: 740px)").matches) document.querySelector(".progress").open = false;
  selectBank();
})();
