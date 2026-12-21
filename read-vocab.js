(() => {
  const body = document.body;
  const VOCAB_STORE_KEY = "alusi-vocab-book";
  const VOCAB_MODE_KEY = "alusi-read-vocab-mode";
  const TOKEN_KEY = "alusi-pad-token";
  const VOCAB_GIST_ID_KEY = "alusi-vocab-gist-id";
  const VOCAB_GIST_FILE = "alusi-vocab-book.json";
  const VOCAB_GIST_DESC = "ALUSI LAB — Vocabulary Notebook";
  const API_BASE = "https://api.github.com";

  // UI elements
  const modeBtn = document.getElementById("vocab-mode-toggle");
  const modeState = document.getElementById("vocab-mode-state");
  const drawerBtn = document.getElementById("vocab-drawer-toggle");
  const countBadge = document.getElementById("vocab-count-badge");
  const popover = document.getElementById("vocab-popover");
  const vpWord = document.getElementById("vp-word");
  const vpLemma = document.getElementById("vp-lemma");
  const vpPhonetic = document.getElementById("vp-phonetic");
  const vpTags = document.getElementById("vp-tags");
  const vpZh = document.getElementById("vp-zh");
  const vpCtxBox = document.getElementById("vp-ctx-box");
  const vpCtx = document.getElementById("vp-ctx");
  const vpSpeak = document.getElementById("vp-speak");
  const vpClose = document.getElementById("vp-close");
  const vpSave = document.getElementById("vp-save");
  const vpCopy = document.getElementById("vp-copy");

  const drawer = document.getElementById("vocab-drawer");
  const drawerScrim = document.getElementById("vocab-scrim");
  const vdClose = document.getElementById("vd-close");
  const vdTotal = document.getElementById("vd-total");
  const vdList = document.getElementById("vd-list");
  const vdSearch = document.getElementById("vd-search");
  const vdStatus = document.getElementById("vd-status");
  const vdSyncBtn = document.getElementById("vd-gist-sync");
  const vdSyncPanel = document.getElementById("vd-sync-panel");
  const vdTokenInput = document.getElementById("vd-token-input");
  const vdTokenSave = document.getElementById("vd-token-save");
  const vdExportMd = document.getElementById("vd-export-md");
  const vdExportCsv = document.getElementById("vd-export-csv");

  if (!popover || !drawer || !modeBtn) return;

  // State
  let ctxDict = {};
  let baseDict = null;
  let baseDictPromise = null;
  let ctxLoaded = false;
  let currentArticle = { id: "", titleEn: "", titleZh: "" };
  let activeLookup = null;
  let drawerFilter = "all";
  let drawerSearch = "";
  let vocabBook = loadVocabBook();
  let pointerDown = null;

  // 1. Vocab click-to-learn mode (default ON)
  function setVocabMode(on) {
    body.classList.toggle("vocab-on", on);
    localStorage.setItem(VOCAB_MODE_KEY, on ? "on" : "off");
    modeBtn.classList.toggle("active", on);
    modeState.textContent = on ? "ON" : "OFF";
  }
  setVocabMode((localStorage.getItem(VOCAB_MODE_KEY) || "on") !== "off");
  modeBtn.addEventListener("click", () => {
    setVocabMode(!body.classList.contains("vocab-on"));
  });

  // 2. Local Vocab Book storage
  function loadVocabBook() {
    try {
      const raw = JSON.parse(localStorage.getItem(VOCAB_STORE_KEY) || "[]");
      if (Array.isArray(raw)) return raw;
    } catch {}
    return [];
  }

  function saveVocabBook() {
    localStorage.setItem(VOCAB_STORE_KEY, JSON.stringify(vocabBook));
    updateVocabBadges();
    refreshSavedHighlights();
  }

  function getActiveWords() {
    return vocabBook.filter((w) => !w.deleted);
  }

  function findSavedWord(key) {
    const k = String(key || "").toLowerCase();
    return vocabBook.find((w) => !w.deleted && w.key === k);
  }

  function updateVocabBadges() {
    const active = getActiveWords();
    countBadge.textContent = String(active.length);
    vdTotal.textContent = String(active.length);
  }
  updateVocabBadges();

  // 3. Dictionary Loading (Context 43KB fast + Full 15k ECDICT lazy background)
  function loadContextDict() {
    return fetch("/vocab-context.json")
      .then((r) => (r.ok ? r.json() : { shared: {} }))
      .then((data) => {
        ctxDict = (data && data.shared) || {};
        ctxLoaded = true;
        decorateCurrentArticle();
      })
      .catch(() => {
        ctxDict = {};
        ctxLoaded = true;
      });
  }

  function ensureBaseDict() {
    window.removeEventListener("scroll", onScrollPreload);
    if (baseDict) return Promise.resolve(baseDict);
    if (!baseDictPromise) {
      baseDictPromise = fetch("/vocab-dict.json")
        .then((r) => (r.ok ? r.json() : {}))
        .then((data) => {
          baseDict = data || {};
          return baseDict;
        })
        .catch(() => {
          baseDict = {};
          return baseDict;
        });
    }
    return baseDictPromise;
  }

  // Start loading context immediately; defer 1.3MB full dict until user scrolls into article or clicks a word
  function onScrollPreload() {
    if (window.scrollY > 240) {
      window.removeEventListener("scroll", onScrollPreload);
      ensureBaseDict();
    }
  }
  loadContextDict();
  window.addEventListener("scroll", onScrollPreload, { passive: true });

  // 4. Smart Lookup & English Lemmatizer
  function resolveCtx(word) {
    let entry = ctxDict[word];
    if (!entry) return null;
    if (entry.ref && ctxDict[entry.ref]) {
      return { ...ctxDict[entry.ref], lemma: entry.ref };
    }
    return { ...entry, lemma: word };
  }

  function resolveBase(word) {
    if (!baseDict) return null;
    const raw = baseDict[word];
    if (!raw) return null;
    const [ph, zh, tag, lemma] = raw;
    let finalPh = ph || "";
    let finalTag = tag || "";
    let finalZh = zh || "";
    if (lemma && baseDict[lemma]) {
      const [lph, lzh, ltag] = baseDict[lemma];
      if (!finalPh) finalPh = lph || "";
      if (!finalTag) finalTag = ltag || "";
      if (lzh && (!finalZh || finalZh.length < 6)) finalZh = lzh;
    }
    return { ph: finalPh, zh: finalZh, tag: finalTag, lemma: lemma || word };
  }

  function candidateForms(w) {
    const out = [w];
    const push = (s) => {
      if (s && s.length >= 2 && !out.includes(s)) out.push(s);
    };
    if (w.endsWith("'s") || w.endsWith("’s")) push(w.slice(0, -2));
    if (w.endsWith("ies") && w.length > 4) push(w.slice(0, -3) + "y");
    if (w.endsWith("ied") && w.length > 4) push(w.slice(0, -3) + "y");
    if (w.endsWith("ves") && w.length > 4) {
      push(w.slice(0, -3) + "f");
      push(w.slice(0, -3) + "fe");
    }
    if (w.endsWith("es") && w.length > 3) push(w.slice(0, -2));
    if (w.endsWith("s") && w.length > 3) push(w.slice(0, -1));
    if (w.endsWith("ing") && w.length > 5) {
      const stem = w.slice(0, -3);
      push(stem);
      push(stem + "e");
      if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
        push(stem.slice(0, -1));
      }
    }
    if (w.endsWith("ed") && w.length > 4) {
      const stem = w.slice(0, -2);
      push(stem);
      push(stem + "e");
      if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
        push(stem.slice(0, -1));
      }
    }
    if (w.endsWith("ily") && w.length > 5) push(w.slice(0, -3) + "y");
    if (w.endsWith("ly") && w.length > 4) push(w.slice(0, -2));
    if (w.endsWith("er") && w.length > 4) {
      push(w.slice(0, -2));
      push(w.slice(0, -1));
    }
    if (w.endsWith("est") && w.length > 5) {
      push(w.slice(0, -3));
      push(w.slice(0, -2));
    }
    return out;
  }

  async function lookupWord(rawWord, subPart = "") {
    await ensureBaseDict();
    const cleaned = String(rawWord || "")
      .replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, "")
      .toLowerCase();
    if (!cleaned || cleaned.length < 2) return null;

    const tryKeys = [...candidateForms(cleaned)];
    if (subPart && subPart !== cleaned) {
      for (const c of candidateForms(subPart.toLowerCase())) {
        if (!tryKeys.includes(c)) tryKeys.push(c);
      }
    }
    if (cleaned.includes("-")) {
      for (const p of cleaned.split("-")) {
        if (p.length >= 3 && !tryKeys.includes(p)) {
          for (const c of candidateForms(p)) {
            if (!tryKeys.includes(c)) tryKeys.push(c);
          }
        }
      }
    }

    let ctxHit = null;
    let baseHit = null;
    let matchedKey = cleaned;

    for (const k of tryKeys) {
      if (!ctxHit) {
        const c = resolveCtx(k);
        if (c) {
          ctxHit = c;
          matchedKey = k;
        }
      }
      if (!baseHit) {
        const b = resolveBase(k);
        if (b) {
          baseHit = b;
          if (!ctxHit) matchedKey = k;
        }
      }
      if (ctxHit && baseHit) break;
    }

    if (!ctxHit && !baseHit) {
      return {
        word: cleaned,
        key: cleaned,
        lemma: "",
        ph: "",
        zh: "本地词库暂未收录该词（可能是专有名词、人名或缩写）；仍可加入生词本记录例句。",
        ctx: "",
        tags: [],
        found: false,
      };
    }

    const canonical = (ctxHit && ctxHit.lemma) || (baseHit && baseHit.lemma) || matchedKey;
    const ph = (ctxHit && ctxHit.ph) || (baseHit && baseHit.ph) || "";
    const zh = (ctxHit && ctxHit.zh) || (baseHit && baseHit.zh) || "";
    const ctx = (ctxHit && ctxHit.ctx) || "";
    const tags = [];
    if (ctxHit && ctxHit.tag) tags.push(ctxHit.tag);
    if (baseHit && baseHit.tag) {
      for (const t of baseHit.tag.split("·")) {
        if (t && !tags.includes(t)) tags.push(t);
      }
    }

    return {
      word: cleaned,
      key: canonical,
      lemma: canonical !== cleaned ? canonical : "",
      ph,
      zh,
      ctx,
      tags: tags.slice(0, 4),
      found: true,
    };
  }

  // 5. Speech Synthesis (100% offline browser TTS)
  function speakWord(text) {
    if (!text || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = 0.92;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /Samantha|Google US English|Alex|Aaron/i.test(v.name)) ||
        voices.find((v) => v.lang === "en-US") ||
        voices.find((v) => v.lang && v.lang.startsWith("en"));
      if (preferred) u.voice = preferred;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  // 6. Decorate Curated & Saved Words inside English Reading Blocks
  let highlightRegex = null;
  function buildHighlightRegex() {
    const keys = new Set(Object.keys(ctxDict));
    for (const item of getActiveWords()) {
      if (item.word && /^[a-z][a-z-]{2,}$/i.test(item.word)) keys.add(item.word.toLowerCase());
      if (item.key && /^[a-z][a-z-]{2,}$/i.test(item.key)) keys.add(item.key.toLowerCase());
    }
    const sorted = [...keys].filter((k) => k.length >= 4).sort((a, b) => b.length - a.length);
    if (!sorted.length) {
      highlightRegex = null;
      return;
    }
    const escaped = sorted.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    highlightRegex = new RegExp(`(?<![A-Za-z-])(${escaped.join("|")})(?![A-Za-z-])`, "gi");
  }

  function decorateContainer(root) {
    if (!root || !highlightRegex) return;
    const savedSet = new Set(getActiveWords().flatMap((w) => [w.key, w.word].filter(Boolean)));
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue || !node.nodeValue.trim()) continue;
      if (node.parentElement?.closest(".vw, code, button, a")) continue;
      textNodes.push(node);
    }
    for (const tn of textNodes) {
      const text = tn.nodeValue;
      highlightRegex.lastIndex = 0;
      if (!highlightRegex.test(text)) continue;
      highlightRegex.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let match;
      while ((match = highlightRegex.exec(text)) !== null) {
        if (match.index > lastIdx) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
        }
        const wordText = match[0];
        const low = wordText.toLowerCase();
        const span = document.createElement("span");
        const isCtx = Boolean(ctxDict[low]);
        const isSaved = savedSet.has(low) || (ctxDict[low]?.ref && savedSet.has(ctxDict[low].ref));
        span.className = "vw" + (isCtx ? " vw-ctx" : "") + (isSaved ? " vw-saved" : "");
        span.dataset.word = low;
        span.textContent = wordText;
        frag.appendChild(span);
        lastIdx = match.index + wordText.length;
      }
      if (lastIdx < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIdx)));
      }
      tn.parentNode.replaceChild(frag, tn);
    }
  }

  function decorateCurrentArticle() {
    if (!ctxLoaded) return;
    buildHighlightRegex();
    const targets = document.querySelectorAll("#art-sections .para-en, #art-sections .fig-en, #ack-en");
    targets.forEach((el) => {
      if (el.dataset.vocabDecorated === "1") return;
      decorateContainer(el);
      el.dataset.vocabDecorated = "1";
    });
    refreshSavedHighlights();
  }

  function refreshSavedHighlights() {
    const savedSet = new Set(getActiveWords().flatMap((w) => [w.key, w.word].filter(Boolean)));
    document.querySelectorAll(".vw").forEach((el) => {
      const low = el.dataset.word || "";
      const ref = ctxDict[low]?.ref || "";
      el.classList.toggle("vw-saved", savedSet.has(low) || (ref && savedSet.has(ref)));
    });
  }

  window.addEventListener("alusi:article-rendered", (e) => {
    currentArticle = e.detail || { id: "", titleEn: "", titleZh: "" };
    hidePopover();
    decorateCurrentArticle();
  });

  // 7. Caret Word & Sentence Extraction (works on 100% of words without wrapping every word!)
  const EN_SELECTORS = ".para-en, .fig-en, .sec-title-en, .art-title-en, .subsec-en, #ack-en";

  function extractSentence(container, word) {
    const full = (container?.textContent || "").replace(/\s+/g, " ").trim();
    if (!full) return "";
    const parts = full.match(/[^.!?]+[.!?]?/g) || [full];
    const re = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    const hit = parts.find((s) => re.test(s)) || parts[0];
    return hit.trim().slice(0, 260);
  }

  function getWordAtPoint(clientX, clientY) {
    let node = null;
    let offset = 0;
    if (document.caretRangeFromPoint) {
      const range = document.caretRangeFromPoint(clientX, clientY);
      if (!range) return null;
      node = range.startContainer;
      offset = range.startOffset;
    } else if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(clientX, clientY);
      if (!pos) return null;
      node = pos.offsetNode;
      offset = pos.offset;
    }
    if (!node || node.nodeType !== Node.TEXT_NODE) return null;
    const text = node.nodeValue || "";
    if (!text) return null;

    const isWordChar = (ch) => /[A-Za-z'-]/.test(ch);
    let idx = Math.min(offset, text.length - 1);
    if (idx > 0 && !isWordChar(text[idx]) && isWordChar(text[idx - 1])) idx--;
    if (!isWordChar(text[idx])) return null;

    let start = idx;
    let end = idx;
    while (start > 0 && isWordChar(text[start - 1])) start--;
    while (end < text.length && isWordChar(text[end])) end++;

    const raw = text.slice(start, end).replace(/^['-]+|['-]+$/g, "");
    if (!raw || raw.length < 2) return null;

    // Also extract sub-word if hyphenated
    let subPart = "";
    if (raw.includes("-")) {
      let s2 = idx;
      let e2 = idx;
      while (s2 > 0 && /[A-Za-z]/.test(text[s2 - 1])) s2--;
      while (e2 < text.length && /[A-Za-z]/.test(text[e2])) e2++;
      subPart = text.slice(s2, e2);
    }

    const r = document.createRange();
    r.setStart(node, start);
    r.setEnd(node, end);
    const rect = r.getBoundingClientRect();
    // Ignore clicks far from actual word bounding box (e.g., blank margin right of line end)
    if (clientX < rect.left - 8 || clientX > rect.right + 8 || clientY < rect.top - 8 || clientY > rect.bottom + 8) {
      return null;
    }
    return { word: raw, subPart, rect };
  }

  // 8. Popover Rendering & Smart Viewport Positioning
  function positionPopover(rect) {
    popover.hidden = false;
    popover.style.visibility = "hidden";
    popover.style.left = "0px";
    popover.style.top = "0px";

    const popW = Math.min(340, window.innerWidth - 24);
    popover.style.width = `${popW}px`;
    const popRect = popover.getBoundingClientRect();
    const gap = 10;

    let left = rect.left + rect.width / 2 - popW / 2;
    left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));

    let top = rect.bottom + gap;
    if (top + popRect.height > window.innerHeight - 12) {
      const above = rect.top - popRect.height - gap;
      if (above >= 60) top = above;
      else top = Math.max(64, window.innerHeight - popRect.height - 12);
    }

    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
    popover.style.visibility = "visible";
  }

  function hidePopover() {
    popover.hidden = true;
    activeLookup = null;
  }

  function updateSaveButtonState() {
    if (!activeLookup) return;
    const saved = Boolean(findSavedWord(activeLookup.key));
    vpSave.classList.toggle("saved", saved);
    vpSave.textContent = saved ? "★ 已在生词本" : "☆ 加入生词本";
  }

  async function openLookup(word, rect, containerEl, subPart = "") {
    const info = await lookupWord(word, subPart);
    if (!info) return;

    const sentence = extractSentence(containerEl, info.word);
    activeLookup = {
      ...info,
      sentence,
      articleId: currentArticle.id || "",
      articleTitle: currentArticle.titleEn || document.title,
    };

    vpWord.textContent = info.word;
    if (info.lemma) {
      vpLemma.textContent = `← ${info.lemma}`;
      vpLemma.hidden = false;
    } else {
      vpLemma.hidden = true;
    }

    if (info.ph) {
      vpPhonetic.textContent = `/${info.ph}/`;
      vpPhonetic.hidden = false;
    } else {
      vpPhonetic.hidden = true;
    }

    vpTags.innerHTML = (info.tags || [])
      .map((t, i) => `<span class="vp-tag${i === 0 && info.ctx ? " accent" : ""}">${escapeHtml(t)}</span>`)
      .join("");

    vpZh.textContent = info.zh;
    if (info.ctx) {
      vpCtx.textContent = info.ctx;
      vpCtxBox.hidden = false;
    } else {
      vpCtxBox.hidden = true;
    }

    vpSpeak.hidden = !("speechSynthesis" in window);
    updateSaveButtonState();
    positionPopover(rect);
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Click / Double-click Listeners on Reader Canvas
  const articleEl = document.getElementById("read-article");
  if (articleEl) {
    articleEl.addEventListener("mousedown", (e) => {
      pointerDown = { x: e.clientX, y: e.clientY };
    });

    articleEl.addEventListener("click", (e) => {
      if (!body.classList.contains("vocab-on")) return;
      if (e.target.closest("button, a, .fig-frame, .overview-card")) return;

      const enBlock = e.target.closest(EN_SELECTORS);
      if (!enBlock) return;

      // Ignore drag selections so copy-paste works undisturbed
      const sel = window.getSelection()?.toString().trim() || "";
      if (sel.length > 0) return;
      if (pointerDown && Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y) > 6) return;

      const vwSpan = e.target.closest(".vw");
      if (vwSpan) {
        openLookup(vwSpan.textContent, vwSpan.getBoundingClientRect(), enBlock);
        return;
      }

      const hit = getWordAtPoint(e.clientX, e.clientY);
      if (hit) {
        openLookup(hit.word, hit.rect, enBlock, hit.subPart);
      }
    });

    // Double-click ALWAYS works even when click-to-learn mode is OFF
    articleEl.addEventListener("dblclick", (e) => {
      if (e.target.closest("button, a, .fig-frame")) return;
      const enBlock = e.target.closest(EN_SELECTORS);
      if (!enBlock) return;

      const sel = window.getSelection();
      const selText = (sel?.toString() || "").trim();
      if (selText && /^[A-Za-z][A-Za-z'-]{1,28}$/.test(selText) && sel.rangeCount > 0) {
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        openLookup(selText, rect, enBlock);
        return;
      }
      const hit = getWordAtPoint(e.clientX, e.clientY);
      if (hit) openLookup(hit.word, hit.rect, enBlock, hit.subPart);
    });
  }

  // Dismiss popover on outside click or scroll
  document.addEventListener("click", (e) => {
    if (popover.hidden) return;
    if (e.target.closest("#vocab-popover")) return;
    if (body.classList.contains("vocab-on") && e.target.closest(EN_SELECTORS)) return;
    hidePopover();
  });

  window.addEventListener(
    "scroll",
    () => {
      if (!popover.hidden) hidePopover();
    },
    { passive: true }
  );

  vpClose.addEventListener("click", hidePopover);
  vpSpeak.addEventListener("click", () => {
    if (activeLookup) speakWord(activeLookup.word);
  });

  vpCopy.addEventListener("click", async () => {
    if (!activeLookup) return;
    const text = `${activeLookup.word}${activeLookup.ph ? ` /${activeLookup.ph}/` : ""} — ${activeLookup.zh}${activeLookup.ctx ? `（${activeLookup.ctx}）` : ""}`;
    try {
      await navigator.clipboard.writeText(text);
      vpCopy.textContent = "已复制";
      setTimeout(() => {
        vpCopy.textContent = "复制";
      }, 1200);
    } catch {}
  });

  vpSave.addEventListener("click", () => {
    if (!activeLookup) return;
    const now = new Date().toISOString();
    const existing = vocabBook.find((w) => w.key === activeLookup.key);
    if (existing && !existing.deleted) {
      existing.deleted = true;
      existing.updatedAt = now;
    } else if (existing && existing.deleted) {
      existing.deleted = false;
      existing.word = activeLookup.word;
      existing.ph = activeLookup.ph;
      existing.zh = activeLookup.zh;
      existing.ctx = activeLookup.ctx;
      existing.tags = activeLookup.tags;
      existing.sentence = activeLookup.sentence || existing.sentence;
      existing.articleId = activeLookup.articleId;
      existing.articleTitle = activeLookup.articleTitle;
      existing.updatedAt = now;
    } else {
      vocabBook.unshift({
        key: activeLookup.key,
        word: activeLookup.word,
        lemma: activeLookup.lemma || "",
        ph: activeLookup.ph || "",
        zh: activeLookup.zh || "",
        ctx: activeLookup.ctx || "",
        tags: activeLookup.tags || [],
        sentence: activeLookup.sentence || "",
        articleId: activeLookup.articleId || "",
        articleTitle: activeLookup.articleTitle || "",
        mastered: false,
        deleted: false,
        addedAt: now,
        updatedAt: now,
      });
    }
    saveVocabBook();
    updateSaveButtonState();
    if (!drawer.hidden) renderDrawerList();
  });

  // 9. Vocab Book Drawer
  function openDrawer() {
    hidePopover();
    drawer.hidden = false;
    drawerScrim.hidden = false;
    renderDrawerList();
  }

  function closeDrawer() {
    drawer.hidden = true;
    drawerScrim.hidden = true;
    vdSyncPanel.hidden = true;
  }

  drawerBtn.addEventListener("click", () => (drawer.hidden ? openDrawer() : closeDrawer()));
  vdClose.addEventListener("click", closeDrawer);
  drawerScrim.addEventListener("click", closeDrawer);

  document.querySelectorAll("[data-vfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      drawerFilter = btn.dataset.vfilter;
      document.querySelectorAll("[data-vfilter]").forEach((b) => b.classList.toggle("active", b === btn));
      renderDrawerList();
    });
  });

  vdSearch.addEventListener("input", () => {
    drawerSearch = vdSearch.value.trim().toLowerCase();
    renderDrawerList();
  });

  function highlightSentenceWord(sentence, word) {
    const safe = escapeHtml(sentence);
    if (!word) return safe;
    const re = new RegExp(`(${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
    return safe.replace(re, "<mark>$1</mark>");
  }

  function renderDrawerList() {
    const active = getActiveWords();
    const filtered = active.filter((item) => {
      if (drawerFilter === "learning" && item.mastered) return false;
      if (drawerFilter === "mastered" && !item.mastered) return false;
      if (drawerSearch) {
        const hay = `${item.word} ${item.key} ${item.zh} ${item.ctx} ${item.sentence}`.toLowerCase();
        if (!hay.includes(drawerSearch)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      vdList.innerHTML = `<div class="vd-empty">${
        active.length
          ? "当前筛选条件下暂无生词。"
          : "还没有收藏生词。<br/>在阅读英文原文时，直接<b>单击</b>或<b>双击</b>任意单词，点「☆ 加入生词本」即可连同原文例句一起记下来。"
      }</div>`;
      return;
    }

    vdList.innerHTML = filtered
      .map(
        (item) => `
      <article class="vd-card${item.mastered ? " mastered" : ""}" data-key="${escapeHtml(item.key)}">
        <div class="vd-card-top">
          <div class="vd-card-word-wrap">
            <span class="vd-card-word">${escapeHtml(item.word)}</span>
            ${item.ph ? `<span class="vd-card-ph mono">/${escapeHtml(item.ph)}/</span>` : ""}
          </div>
          <div class="vd-card-actions">
            <button class="vp-icon-btn vd-speak-btn" type="button" title="发音">🔊</button>
            <button class="vd-mini-btn vd-master-btn" type="button">${item.mastered ? "已掌握" : "标已掌握"}</button>
            <button class="vd-mini-btn danger vd-del-btn" type="button">删</button>
          </div>
        </div>
        <p class="vd-card-zh">${escapeHtml(item.zh)}</p>
        ${item.ctx ? `<p class="vd-card-ctx"><b>语境：</b>${escapeHtml(item.ctx)}</p>` : ""}
        ${item.sentence ? `<blockquote class="vd-card-sent">${highlightSentenceWord(item.sentence, item.word)}</blockquote>` : ""}
        <div class="vd-card-meta mono">${escapeHtml(item.articleTitle || "ALUSI 精读馆")}</div>
      </article>
    `
      )
      .join("");

    vdList.querySelectorAll(".vd-card").forEach((card) => {
      const k = card.dataset.key;
      const item = vocabBook.find((w) => w.key === k && !w.deleted);
      if (!item) return;

      card.querySelector(".vd-speak-btn")?.addEventListener("click", () => speakWord(item.word));
      card.querySelector(".vd-master-btn")?.addEventListener("click", () => {
        item.mastered = !item.mastered;
        item.updatedAt = new Date().toISOString();
        saveVocabBook();
        renderDrawerList();
      });
      card.querySelector(".vd-del-btn")?.addEventListener("click", () => {
        item.deleted = true;
        item.updatedAt = new Date().toISOString();
        saveVocabBook();
        renderDrawerList();
      });
    });
  }

  // 10. Export Markdown (Obsidian-ready) & Anki CSV
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  vdExportMd.addEventListener("click", () => {
    const active = getActiveWords();
    if (!active.length) {
      vdStatus.textContent = "生词本为空，暂无可导出内容";
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      "---",
      `created: ${today}`,
      "tags: [english, vocabulary, deep-reading]",
      "---",
      "",
      `# 精读馆生词本（${today}）`,
      "",
      "| 单词 | 音标 | 释义 | 本文语境 | 状态 |",
      "|---|---|---|---|---|",
    ];
    for (const w of active) {
      const esc = (s) => String(s || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
      lines.push(`| **${esc(w.word)}** | ${w.ph ? `/${esc(w.ph)}/` : ""} | ${esc(w.zh)} | ${esc(w.ctx)} | ${w.mastered ? "✅ 已掌握" : "📖 学习中"} |`);
    }
    lines.push("", "## 原文例句摘录", "");
    for (const w of active) {
      if (w.sentence) {
        lines.push(`- **${w.word}**（${w.articleTitle || "精读馆"}）：> ${w.sentence}`);
      }
    }
    downloadFile(`ALUSI-生词本-${today}.md`, lines.join("\n") + "\n", "text/markdown;charset=utf-8");
    vdStatus.textContent = `已导出 ${active.length} 个生词为 Markdown`;
  });

  vdExportCsv.addEventListener("click", () => {
    const active = getActiveWords();
    if (!active.length) {
      vdStatus.textContent = "生词本为空，暂无可导出内容";
      return;
    }
    const csvCell = (s) => `"${String(s || "").replace(/"/g, '""')}"`;
    const rows = [["Word", "Phonetic", "Meaning", "PaperContext", "Sentence", "Source"].map(csvCell).join(",")];
    for (const w of active) {
      rows.push([w.word, w.ph ? `/${w.ph}/` : "", w.zh, w.ctx, w.sentence, w.articleTitle].map(csvCell).join(","));
    }
    const today = new Date().toISOString().slice(0, 10);
    downloadFile(`ALUSI-Anki-${today}.csv`, "\uFEFF" + rows.join("\n") + "\n", "text/csv;charset=utf-8");
    vdStatus.textContent = `已导出 ${active.length} 张 Anki CSV 词卡`;
  });

  // 11. Optional Private GitHub Gist Bidirectional Sync (reuses /draft/ token!)
  function getStoredToken() {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
  }

  async function ghReq(token, path, method = "GET", bodyObj = null) {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const opts = { method, headers, cache: "no-store" };
    if (bodyObj !== null) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(bodyObj);
    }
    const resp = await fetch(API_BASE + path, opts);
    let data = null;
    try {
      data = await resp.json();
    } catch {}
    return { ok: resp.ok, status: resp.status, data };
  }

  function mergeVocabLists(localList, remoteList) {
    const map = new Map();
    for (const item of [...remoteList, ...localList]) {
      if (!item || !item.key) continue;
      const prev = map.get(item.key);
      if (!prev) {
        map.set(item.key, item);
      } else {
        const tNew = Date.parse(item.updatedAt || item.addedAt || 0) || 0;
        const tOld = Date.parse(prev.updatedAt || prev.addedAt || 0) || 0;
        if (tNew >= tOld) map.set(item.key, item);
      }
    }
    return [...map.values()].sort((a, b) => (Date.parse(b.addedAt || 0) || 0) - (Date.parse(a.addedAt || 0) || 0));
  }

  async function syncWithGist(token) {
    vdStatus.textContent = "正在与私密 Gist 双向同步…";
    vdSyncBtn.disabled = true;
    try {
      let gid = localStorage.getItem(VOCAB_GIST_ID_KEY) || "";
      let gist = null;
      if (gid) {
        const res = await ghReq(token, `/gists/${encodeURIComponent(gid)}`);
        if (res.status === 401 || res.status === 403) {
          vdStatus.textContent = "Token 无效或缺少 gist 权限";
          vdSyncPanel.hidden = false;
          return;
        }
        if (res.ok && res.data?.files?.[VOCAB_GIST_FILE]) gist = res.data;
        else gid = "";
      }

      if (!gist) {
        const list = await ghReq(token, "/gists?per_page=100");
        if (list.status === 401 || list.status === 403) {
          vdStatus.textContent = "Token 无效或缺少 gist 权限";
          vdSyncPanel.hidden = false;
          return;
        }
        if (!list.ok || !Array.isArray(list.data)) {
          vdStatus.textContent = `同步失败 (${list.status})`;
          return;
        }
        const found = list.data.find((g) => g?.files && Object.prototype.hasOwnProperty.call(g.files, VOCAB_GIST_FILE));
        if (found) {
          gid = found.id;
          const detail = await ghReq(token, `/gists/${encodeURIComponent(gid)}`);
          if (detail.ok) gist = detail.data;
        }
      }

      let remoteWords = [];
      if (gist?.files?.[VOCAB_GIST_FILE]?.content) {
        try {
          const parsed = JSON.parse(gist.files[VOCAB_GIST_FILE].content);
          if (Array.isArray(parsed.words)) remoteWords = parsed.words;
        } catch {}
      }

      const merged = mergeVocabLists(vocabBook, remoteWords);
      const payload = {
        updatedAt: new Date().toISOString(),
        words: merged,
      };
      const contentStr = JSON.stringify(payload, null, 2) + "\n";

      if (gid) {
        const put = await ghReq(token, `/gists/${encodeURIComponent(gid)}`, "PATCH", {
          files: { [VOCAB_GIST_FILE]: { content: contentStr } },
        });
        if (!put.ok) {
          vdStatus.textContent = `写入 Gist 失败 (${put.status})`;
          return;
        }
      } else {
        const created = await ghReq(token, "/gists", "POST", {
          description: VOCAB_GIST_DESC,
          public: false,
          files: { [VOCAB_GIST_FILE]: { content: contentStr } },
        });
        if (!created.ok || !created.data?.id) {
          vdStatus.textContent = `创建私密生词本 Gist 失败 (${created.status})`;
          return;
        }
        gid = created.data.id;
      }

      localStorage.setItem(VOCAB_GIST_ID_KEY, gid);
      vocabBook = merged;
      saveVocabBook();
      renderDrawerList();
      vdSyncPanel.hidden = true;
      vdStatus.textContent = `✓ 已与私密 Gist 同步（共 ${getActiveWords().length} 个生词）`;
      window.AlusiSync?.syncProgress(token).catch(() => {});
    } catch {
      vdStatus.textContent = "网络异常，已保留本地生词本";
    } finally {
      vdSyncBtn.disabled = false;
    }
  }

  vdSyncBtn.addEventListener("click", () => {
    const token = getStoredToken();
    if (!token) {
      vdSyncPanel.hidden = !vdSyncPanel.hidden;
      if (!vdSyncPanel.hidden) vdTokenInput.focus();
      return;
    }
    syncWithGist(token);
  });

  vdTokenSave.addEventListener("click", () => {
    const val = vdTokenInput.value.trim();
    if (!val) return;
    localStorage.setItem(TOKEN_KEY, val);
    vdTokenInput.value = "";
    syncWithGist(val);
  });

  // 12. Keyboard shortcuts (V = toggle click lookup, W = vocab drawer, ESC = close)
  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    if (e.key === "Escape") {
      hidePopover();
      closeDrawer();
    } else if (e.key.toLowerCase() === "v") {
      modeBtn.click();
    } else if (e.key.toLowerCase() === "w") {
      drawer.hidden ? openDrawer() : closeDrawer();
    }
  });
})();
