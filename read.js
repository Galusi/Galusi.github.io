(() => {
  const body = document.body;
  const progressBar = document.getElementById("read-progress");
  const themeBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
  const sidebar = document.getElementById("read-sidebar");
  const scrim = document.getElementById("sidebar-scrim");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const sidebarClose = document.getElementById("sidebar-close");
  const notesToggle = document.getElementById("notes-toggle");
  const notesToggleState = document.getElementById("notes-toggle-state");
  const enHintBar = document.getElementById("en-hint-bar");

  // 1. Sync Theme (Paper / Ink) with main site
  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("alusi-theme", theme);
    themeLabel.textContent = theme === "ink" ? "PAPER" : "INK";
  }
  setTheme(localStorage.getItem("alusi-theme") || "paper");
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    setTheme(cur === "ink" ? "paper" : "ink");
  });

  // 2. Language mode (bilingual | en | zh)
  const langBtns = document.querySelectorAll(".seg-btn[data-lang]");
  function setLang(mode) {
    body.setAttribute("data-lang", mode);
    localStorage.setItem("alusi-read-lang", mode);
    langBtns.forEach((b) => b.classList.toggle("active", b.dataset.lang === mode));
    enHintBar.hidden = mode !== "en";
  }
  setLang(localStorage.getItem("alusi-read-lang") || "bilingual");
  langBtns.forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

  // 3. Marginalia toggle
  function setNotesVisible(show) {
    body.classList.toggle("notes-off", !show);
    localStorage.setItem("alusi-read-notes", show ? "on" : "off");
    notesToggle.classList.toggle("active", show);
    notesToggleState.textContent = show ? "ON" : "OFF";
  }
  setNotesVisible((localStorage.getItem("alusi-read-notes") || "on") !== "off");
  notesToggle.addEventListener("click", () => {
    setNotesVisible(body.classList.contains("notes-off"));
  });

  // 4. Font size
  const fontSizes = [15.5, 17.5, 19.5, 21];
  let fontIdx = Number(localStorage.getItem("alusi-read-font") || 1);
  if (Number.isNaN(fontIdx) || fontIdx < 0 || fontIdx >= fontSizes.length) fontIdx = 1;
  function applyFont() {
    body.style.setProperty("--reader-font-size", `${fontSizes[fontIdx]}px`);
    localStorage.setItem("alusi-read-font", String(fontIdx));
  }
  applyFont();
  document.getElementById("font-dec").addEventListener("click", () => {
    if (fontIdx > 0) {
      fontIdx--;
      applyFont();
    }
  });
  document.getElementById("font-inc").addEventListener("click", () => {
    if (fontIdx < fontSizes.length - 1) {
      fontIdx++;
      applyFont();
    }
  });

  // 5. Sidebar & Tabs
  function openSidebar(tab) {
    sidebar.hidden = false;
    scrim.hidden = false;
    sidebarToggle.setAttribute("aria-expanded", "true");
    if (tab) switchSidebarTab(tab);
  }
  function closeSidebar() {
    sidebar.hidden = true;
    scrim.hidden = true;
    sidebarToggle.setAttribute("aria-expanded", "false");
  }
  function switchSidebarTab(tab) {
    document.querySelectorAll(".sidebar-tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
    document.getElementById("sidebar-outline").classList.toggle("active", tab === "outline");
    document.getElementById("sidebar-library").classList.toggle("active", tab === "library");
  }
  sidebarToggle.addEventListener("click", () => (sidebar.hidden ? openSidebar() : closeSidebar()));
  sidebarClose.addEventListener("click", closeSidebar);
  scrim.addEventListener("click", closeSidebar);
  document.querySelectorAll(".sidebar-tab").forEach((t) => {
    t.addEventListener("click", () => switchSidebarTab(t.dataset.tab));
  });

  // 6. Overview collapse
  const ovToggle = document.getElementById("overview-toggle");
  const ovBody = document.getElementById("overview-body");
  ovToggle.addEventListener("click", () => {
    const collapsed = ovBody.hidden;
    ovBody.hidden = !collapsed;
    ovToggle.textContent = collapsed ? "收起导览" : "展开导览";
  });

  document.getElementById("back-top-btn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // 7. Scroll Progress, TOC Spy & Auto-Resume Position
  let sectionEls = [];
  let currentArticleKey = "";
  let savePosTimer = null;
  const resumeBanner = document.getElementById("resume-banner");
  const resumeText = document.getElementById("resume-text");

  function restoreScrollPosition(key) {
    currentArticleKey = key;
    if (location.hash) return;
    const saved = Number(localStorage.getItem(`alusi-read-pos:${key}`) || 0);
    if (saved > 320) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: saved, behavior: "instant" });
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(99, Math.round((saved / docH) * 100)) : 0;
        if (resumeText) resumeText.textContent = `已自动恢复至上次阅读进度（约 ${pct}%）`;
        if (resumeBanner) resumeBanner.hidden = false;
      });
    }
  }

  document.getElementById("resume-top")?.addEventListener("click", () => {
    if (resumeBanner) resumeBanner.hidden = true;
    if (currentArticleKey) localStorage.removeItem(`alusi-read-pos:${currentArticleKey}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("resume-dismiss")?.addEventListener("click", () => {
    if (resumeBanner) resumeBanner.hidden = true;
  });

  function updateProgress() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressBar.style.width = `${pct}%`;

    if (currentArticleKey) {
      clearTimeout(savePosTimer);
      savePosTimer = setTimeout(() => {
        const posKey = `alusi-read-pos:${currentArticleKey}`;
        if (scrollTop < 120) {
          localStorage.removeItem(posKey);
        } else {
          localStorage.setItem(posKey, String(Math.round(scrollTop)));
          try {
            const tsMap = JSON.parse(localStorage.getItem("alusi-read-pos-ts") || "{}");
            tsMap[posKey] = new Date().toISOString();
            localStorage.setItem("alusi-read-pos-ts", JSON.stringify(tsMap));
          } catch {}
          window.AlusiSync?.scheduleAutoSync();
        }
      }, 240);
    }

    if (sectionEls.length) {
      let currentId = sectionEls[0].id;
      for (const el of sectionEls) {
        if (el.getBoundingClientRect().top <= 130) currentId = el.id;
      }
      document.querySelectorAll(".toc-link, .rail-link").forEach((a) => {
        a.classList.toggle("active", a.dataset.target === currentId);
      });
    }
  }
  window.addEventListener("scroll", updateProgress, { passive: true });

  // 8. Helpers
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatInlineNote(text) {
    return escapeHtml(text)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  }

  // 9. Render Deep Annotated Reading
  function renderReading(doc) {
    document.title = `${doc.titleEn} · 精读馆 — ALUSI LAB`;
    document.getElementById("topbar-doc-title").textContent = doc.titleEn;
    document.getElementById("art-kicker").textContent = `DEEP READING · NO.${doc.issue} · ${doc.category}`;
    document.getElementById("art-meta-right").textContent = `${doc.author} · ${doc.publishedDate} · ${doc.readTime}`;
    document.getElementById("art-title-en").textContent = doc.titleEn;
    document.getElementById("art-title-zh").textContent = doc.titleZh;
    document.getElementById("art-summary").textContent = doc.summary;
    document.getElementById("art-tags").innerHTML = (doc.tags || []).map((t) => `<span>#${escapeHtml(t)}</span>`).join("");

    const srcLink = document.getElementById("art-source-link");
    if (doc.sourceUrl) {
      srcLink.href = doc.sourceUrl;
      srcLink.hidden = false;
    } else {
      srcLink.hidden = true;
    }

    // Overview
    const ovCard = document.getElementById("art-overview");
    if (doc.overview) {
      ovCard.hidden = false;
      document.getElementById("ov-thesis").textContent = doc.overview.thesis || "";
      document.getElementById("ov-why").textContent = doc.overview.whyRead || "";
      document.getElementById("ov-highlights").innerHTML = (doc.overview.highlights || [])
        .map((h) => `<li>${escapeHtml(h)}</li>`)
        .join("");
      document.getElementById("ov-refs").innerHTML = (doc.overview.references || [])
        .map(
          (r) =>
            `<a class="ref-chip" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
              r.label
            )} ↗</a>`
        )
        .join("");
    } else {
      ovCard.hidden = true;
    }

    // Sections
    const secContainer = document.getElementById("art-sections");
    const plainContainer = document.getElementById("art-plain");
    const tocList = document.getElementById("toc-list");
    const railToc = document.getElementById("rail-toc");
    plainContainer.hidden = true;
    secContainer.hidden = false;
    secContainer.innerHTML = "";
    tocList.innerHTML = "";
    if (railToc) {
      railToc.innerHTML = '<div class="rail-head mono">OUTLINE</div>';
      railToc.hidden = false;
    }
    sectionEls = [];
    galleryItems = [];
    let noteCounter = 0;

    for (const sec of doc.sections || []) {
      const secEl = document.createElement("section");
      secEl.className = "read-section";
      secEl.id = `sec-${sec.id}`;

      const blocksHtml = (sec.blocks || [])
        .map((b) => {
          if (b.type === "h3") {
            return `
              <div class="subsec-head">
                <h3 class="subsec-en">${escapeHtml(b.en)}</h3>
                ${b.zh ? `<p class="subsec-zh">${escapeHtml(b.zh)}</p>` : ""}
              </div>
            `;
          }
          if (b.type === "formula") {
            return `
              <div class="formula-block">
                ${b.label ? `<div class="formula-label mono">${escapeHtml(b.label)}</div>` : ""}
                <div class="formula-math">${b.html || escapeHtml(b.text || "")}</div>
                ${b.zh ? `<p class="formula-zh">${escapeHtml(b.zh)}</p>` : ""}
              </div>
            `;
          }
          if (b.type === "table") {
            const thead = (b.headers || []).map((h) => `<th>${escapeHtml(h)}</th>`).join("");
            const tbody = (b.rows || [])
              .map((row) => `<tr>${row.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
              .join("");
            return `
              <div class="table-block">
                ${b.label ? `<div class="table-label mono">${escapeHtml(b.label)}</div>` : ""}
                <div class="table-scroll">
                  <table class="paper-table">
                    <thead><tr>${thead}</tr></thead>
                    <tbody>${tbody}</tbody>
                  </table>
                </div>
                ${b.captionEn ? `<p class="fig-en">${escapeHtml(b.captionEn)}</p>` : ""}
                ${b.captionZh ? `<p class="fig-zh">${escapeHtml(b.captionZh)}</p>` : ""}
              </div>
            `;
          }
          if (b.type === "figure") {
            let figIdx = -1;
            const labels = Array.isArray(b.labels) ? b.labels : [];
            if (b.img) {
              figIdx = galleryItems.length;
              galleryItems.push({
                img: b.img,
                label: b.label || `FIG. ${figIdx + 1}`,
                en: b.en || "",
                zh: b.zh || "",
                cap: b.zh || b.en || "",
                explain: b.explain || "",
                labels,
              });
            }
            const imgHtml = b.img
              ? `<div class="fig-frame" data-fig-idx="${figIdx}">
                   <img class="fig-img" src="${escapeHtml(b.img)}" alt="${escapeHtml(b.alt || b.en)}" loading="lazy" decoding="async" />
                 </div>`
              : "";
            const hasGuide = Boolean(b.explain || labels.length);
            const explainHtml = b.explain
              ? `<div class="fig-explain">
                   <span class="fig-guide-tag mono">看图解读</span>
                   <p class="fig-explain-text">${escapeHtml(b.explain)}</p>
                 </div>`
              : "";
            const labelsHtml = labels.length
              ? `<details class="fig-glossary" open>
                   <summary class="fig-glossary-sum mono">
                     <span>图中英文对照 · ${labels.length} 项</span>
                     <span class="fig-glossary-caret" aria-hidden="true">▾</span>
                   </summary>
                   <dl class="fig-labels">
                     ${labels
                       .map(
                         (it) =>
                           `<div class="fig-label-row"><dt class="mono">${escapeHtml(it.en)}</dt><dd>${escapeHtml(it.zh)}</dd></div>`
                       )
                       .join("")}
                   </dl>
                 </details>`
              : "";
            const guideHtml = hasGuide ? `<div class="fig-guide">${explainHtml}${labelsHtml}</div>` : "";
            const headRight = `
              <div class="fig-head-right">
                ${hasGuide ? '<button class="fig-peek-btn mono" type="button" title="展开/收起本图中文译注与解读">图解</button>' : ""}
                ${b.img ? '<span class="fig-zoom-hint">点击放大 · 旁注伴读 ⤢</span>' : ""}
              </div>`;
            return `
              <figure class="fig-block">
                <div class="fig-head mono">
                  <span class="fig-label">${escapeHtml(b.label || "FIGURE")}</span>
                  ${headRight}
                </div>
                ${imgHtml}
                <p class="fig-en">${escapeHtml(b.en)}</p>
                <p class="fig-zh">${escapeHtml(b.zh)}</p>
                ${guideHtml}
              </figure>
            `;
          }
          return `
            <div class="para-block">
              <div class="para-en-wrap">
                <p class="para-en">${escapeHtml(b.en)}</p>
                <button class="peek-btn mono" type="button" title="展开/收起本段中文译文">译</button>
              </div>
              <p class="para-zh">${escapeHtml(b.zh)}</p>
            </div>
          `;
        })
        .join("");

      const notesHtml = (sec.notes || [])
        .map((n) => {
          noteCounter++;
          const numStr = String(noteCounter).padStart(2, "0");
          return `
            <div class="margin-card" data-kind="${escapeHtml(n.kind)}">
              <div class="margin-kind mono">NOTE ${numStr} · ${escapeHtml(n.kind)}</div>
              <h4 class="margin-title">${escapeHtml(n.title)}</h4>
              <p class="margin-body">${formatInlineNote(n.body)}</p>
            </div>
          `;
        })
        .join("");

      const prioHtml = sec.priorityLabel
        ? `<span class="sec-prio mono" data-prio="${escapeHtml(sec.priority || "skim")}">${escapeHtml(sec.priorityLabel)}</span>`
        : "";

      secEl.innerHTML = `
        <div class="sec-head">
          <div class="sec-num-row">
            <span class="sec-num mono">SECTION ${escapeHtml(sec.num)}</span>
            ${prioHtml}
          </div>
          <h2 class="sec-title-en">${escapeHtml(sec.titleEn)}</h2>
          <p class="sec-title-zh">${escapeHtml(sec.titleZh)}</p>
        </div>
        <div class="sec-spread">
          <div class="sec-main">${blocksHtml}</div>
          <aside class="sec-margin" aria-label="伴读批注">${notesHtml}</aside>
        </div>
      `;
      secContainer.appendChild(secEl);
      sectionEls.push(secEl);

      // TOC entry
      const tocA = document.createElement("a");
      tocA.className = "toc-link";
      tocA.href = `#sec-${sec.id}`;
      tocA.dataset.target = `sec-${sec.id}`;
      tocA.innerHTML = `
        <span class="toc-num mono">${escapeHtml(sec.num)}</span>
        <div>
          <div class="toc-en">${escapeHtml(sec.titleEn)}</div>
          <div class="toc-zh">${escapeHtml(sec.titleZh)}</div>
        </div>
      `;
      tocA.addEventListener("click", () => closeSidebar());
      tocList.appendChild(tocA);

      if (railToc) {
        const rA = document.createElement("a");
        rA.className = "rail-link";
        rA.href = `#sec-${sec.id}`;
        rA.dataset.target = `sec-${sec.id}`;
        rA.innerHTML = `<span class="rail-link-num mono">${escapeHtml(sec.num)}</span><span>${escapeHtml(sec.titleZh)}</span>`;
        railToc.appendChild(rA);
      }
    }

    // Per-paragraph peek button (useful in English-only mode)
    secContainer.querySelectorAll(".peek-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const block = btn.closest(".para-block");
        block.classList.toggle("peek-zh");
        btn.textContent = block.classList.contains("peek-zh") ? "收" : "译";
      });
    });

    // Per-figure peek button (useful in English-only mode)
    secContainer.querySelectorAll(".fig-peek-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fig = btn.closest(".fig-block");
        fig.classList.toggle("peek-zh");
        btn.textContent = fig.classList.contains("peek-zh") ? "收起" : "图解";
      });
    });

    // Click-to-zoom figure lightbox with prev/next gallery
    secContainer.querySelectorAll(".fig-frame").forEach((frame) => {
      frame.addEventListener("click", () => {
        openLightboxAt(Number(frame.dataset.figIdx || 0));
      });
    });

    // Acknowledgments
    const ackBox = document.getElementById("art-ack");
    if (doc.acknowledgments) {
      ackBox.hidden = false;
      document.getElementById("ack-en").textContent = doc.acknowledgments.en || "";
      document.getElementById("ack-zh").textContent = doc.acknowledgments.zh || "";
    } else {
      ackBox.hidden = true;
    }

    document.getElementById("read-loading").hidden = true;
    document.getElementById("read-article").hidden = false;
    restoreScrollPosition(`reading:${doc.id}`);
    updateProgress();
    window.dispatchEvent(
      new CustomEvent("alusi:article-rendered", {
        detail: { id: doc.id, titleEn: doc.titleEn, titleZh: doc.titleZh, kind: "reading" },
      })
    );
    triggerInitialSync();
  }

  // 10. Render Short Lab Note in full-screen reader
  function renderPlainNote(note) {
    document.title = `${note.title} · 精读馆 — ALUSI LAB`;
    document.getElementById("topbar-doc-title").textContent = note.title;
    document.getElementById("art-kicker").textContent = `LAB JOURNAL · NO.${note.issue} · ${note.category}`;
    document.getElementById("art-meta-right").textContent = `${note.date} · ${note.readTime}`;
    document.getElementById("art-title-en").textContent = note.title;
    document.getElementById("art-title-zh").textContent = "";
    document.getElementById("art-summary").textContent = note.summary;
    document.getElementById("art-tags").innerHTML = (note.tags || []).map((t) => `<span>#${escapeHtml(t)}</span>`).join("");
    document.getElementById("art-source-link").hidden = true;
    document.getElementById("art-overview").hidden = true;
    document.getElementById("art-ack").hidden = true;
    document.getElementById("art-sections").hidden = true;

    const plain = document.getElementById("art-plain");
    plain.hidden = false;
    plain.innerHTML = note.html || "";

    // Build TOC from headings
    const tocList = document.getElementById("toc-list");
    tocList.innerHTML = "";
    sectionEls = [];
    plain.querySelectorAll("h2, h3").forEach((h, i) => {
      h.id = `h-${i}`;
      sectionEls.push(h);
      const a = document.createElement("a");
      a.className = "toc-link";
      a.href = `#h-${i}`;
      a.dataset.target = `h-${i}`;
      a.innerHTML = `<span class="toc-num mono">${String(i + 1).padStart(2, "0")}</span><div class="toc-en">${escapeHtml(h.textContent)}</div>`;
      a.addEventListener("click", () => closeSidebar());
      tocList.appendChild(a);
    });

    document.getElementById("read-loading").hidden = true;
    document.getElementById("read-article").hidden = false;
    restoreScrollPosition(`note:${note.id}`);
    updateProgress();
    window.dispatchEvent(
      new CustomEvent("alusi:article-rendered", {
        detail: { id: note.id, titleEn: note.title, titleZh: "", kind: "note" },
      })
    );
    triggerInitialSync();
  }

  let didInitialSync = false;
  function triggerInitialSync() {
    if (didInitialSync) return;
    didInitialSync = true;
    if (window.AlusiSync?.hasToken()) {
      window.AlusiSync.syncProgress().catch(() => {});
    }
  }

  function openQuickNoteFromReader() {
    const sel = window.getSelection()?.toString().trim() || "";
    const snippet = sel ? `> ${sel}\n\n` : "";
    const docTitle = document.getElementById("topbar-doc-title")?.textContent || "原文精读";
    window.AlusiSync?.openQuickNoteModal({
      sourceTitle: `精读馆 · ${docTitle}`,
      sourceUrl: location.pathname + location.search,
      snippet,
    });
  }
  document.getElementById("read-note-btn")?.addEventListener("click", openQuickNoteFromReader);

  // 11. Lightbox Gallery & Keyboard shortcuts
  const lightbox = document.getElementById("img-lightbox");
  const lightboxBody = document.getElementById("lightbox-body");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxLabel = document.getElementById("lightbox-label");
  const lightboxCapEn = document.getElementById("lightbox-cap-en");
  const lightboxCap = document.getElementById("lightbox-cap");
  const lightboxExplainBox = document.getElementById("lightbox-explain-box");
  const lightboxExplain = document.getElementById("lightbox-explain");
  const lightboxLabelsBox = document.getElementById("lightbox-labels-box");
  const lightboxLabels = document.getElementById("lightbox-labels");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  let galleryItems = [];
  let activeGalleryIdx = 0;

  function openLightboxAt(idx) {
    if (!galleryItems.length) return;
    activeGalleryIdx = (idx + galleryItems.length) % galleryItems.length;
    const item = galleryItems[activeGalleryIdx];
    lightboxImg.src = item.img;
    lightboxImg.alt = item.cap || item.label || "";
    lightboxLabel.textContent = `${item.label} · ${activeGalleryIdx + 1} / ${galleryItems.length}`;
    if (lightboxCapEn) {
      lightboxCapEn.textContent = item.en || "";
      lightboxCapEn.hidden = !item.en || item.en === item.zh;
    }
    lightboxCap.textContent = item.zh || item.en || "";
    const hasExplain = Boolean(item.explain);
    const hasLabels = Array.isArray(item.labels) && item.labels.length > 0;
    if (lightboxExplainBox && lightboxExplain) {
      lightboxExplainBox.hidden = !hasExplain;
      lightboxExplain.textContent = item.explain || "";
    }
    if (lightboxLabelsBox && lightboxLabels) {
      lightboxLabelsBox.hidden = !hasLabels;
      lightboxLabels.innerHTML = hasLabels
        ? item.labels
            .map(
              (it) =>
                `<div class="lb-label-row"><dt class="mono">${escapeHtml(it.en)}</dt><dd>${escapeHtml(it.zh)}</dd></div>`
            )
            .join("")
        : "";
    }
    lightboxBody?.classList.toggle("has-rich-aside", hasExplain || hasLabels);
    if (lightboxPrev) lightboxPrev.hidden = galleryItems.length <= 1;
    if (lightboxNext) lightboxNext.hidden = galleryItems.length <= 1;
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.src = "";
    document.body.style.overflow = "";
  }
  lightboxPrev?.addEventListener("click", () => openLightboxAt(activeGalleryIdx - 1));
  lightboxNext?.addEventListener("click", () => openLightboxAt(activeGalleryIdx + 1));
  document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  window.addEventListener("keydown", (e) => {
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    if (!lightbox.hidden) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        openLightboxAt(activeGalleryIdx - 1);
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        openLightboxAt(activeGalleryIdx + 1);
        return;
      }
    }
    if (e.key === "Escape") {
      closeLightbox();
      closeSidebar();
    } else if (e.key.toLowerCase() === "s") {
      sidebar.hidden ? openSidebar("library") : closeSidebar();
    } else if (e.key.toLowerCase() === "n") {
      notesToggle.click();
    } else if (e.key.toLowerCase() === "b") {
      const cur = body.getAttribute("data-lang");
      setLang(cur === "bilingual" ? "en" : "bilingual");
    } else if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === "e") {
      e.preventDefault();
      openQuickNoteFromReader();
    }
  });

  // 12. Bootstrap: Load Readings Index + Notes Index
  const params = new URLSearchParams(location.search);
  const reqId = params.get("id");
  const reqNote = params.get("note");

  Promise.all([
    fetch("/readings-index.json").then((r) => (r.ok ? r.json() : { readings: [] })).catch(() => ({ readings: [] })),
    fetch("/notes.json").then((r) => (r.ok ? r.json() : { notes: [] })).catch(() => ({ notes: [] })),
  ]).then(async ([readingsData, notesData]) => {
    const readings = readingsData.readings || [];
    const notes = notesData.notes || [];

    const READ_BASE = window.ALUSI_READ_BASE || "/read/";

    // Populate Library Sidebar
    const rList = document.getElementById("reading-library-list");
    rList.innerHTML = readings
      .map(
        (r) => `
          <a class="lib-card${!reqNote && (reqId === r.id || (!reqId && r === readings[0])) ? " active" : ""}" href="${READ_BASE}?id=${encodeURIComponent(r.id)}">
            <div class="lib-card-meta mono">NO.${escapeHtml(r.issue)} · ${escapeHtml(r.publishedDate)} · ${escapeHtml(r.readTime)}</div>
            <div class="lib-card-title">${escapeHtml(r.titleEn)}</div>
            <div class="lib-card-sub">${escapeHtml(r.titleZh)}</div>
          </a>
        `
      )
      .join("");

    const jList = document.getElementById("journal-library-list");
    jList.innerHTML = notes
      .filter((n) => !n.readingId)
      .map(
        (n) => `
          <a class="lib-card${reqNote === n.id ? " active" : ""}" href="${READ_BASE}?note=${encodeURIComponent(n.id)}">
            <div class="lib-card-meta mono">NO.${escapeHtml(n.issue)} · ${escapeHtml(n.category)} · ${escapeHtml(n.readTime)}</div>
            <div class="lib-card-title">${escapeHtml(n.title)}</div>
          </a>
        `
      )
      .join("");

    // Load requested article
    if (reqNote) {
      const targetNote = notes.find((n) => n.id === reqNote);
      if (targetNote) {
        if (targetNote.readingId) {
          location.replace(`${READ_BASE}?id=${encodeURIComponent(targetNote.readingId)}`);
          return;
        }
        renderPlainNote(targetNote);
        return;
      }
    }

    const targetReadingId = reqId || readings[0]?.id;
    if (!targetReadingId) {
      document.getElementById("read-loading").textContent = "暂无预设精读文章。";
      return;
    }

    try {
      const resp = await fetch(`/readings/${encodeURIComponent(targetReadingId)}.json`);
      if (!resp.ok) throw new Error("Not found");
      const doc = await resp.json();
      renderReading(doc);
    } catch {
      document.getElementById("read-loading").textContent = "未能加载该篇精读文章，请从左上角书架重新选择。";
    }
  });
})();
