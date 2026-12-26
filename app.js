(() => {
  // 1. Theme toggle (Paper / Ink)
  const themeBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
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

  // 2. Mobile Navigation Drawer & Live Academy Progress Hydration
  const mobileNavBtn = document.getElementById("mobile-nav-btn");
  const mobileNavDrawer = document.getElementById("mobile-nav-drawer");
  if (mobileNavBtn && mobileNavDrawer) {
    mobileNavBtn.addEventListener("click", () => {
      const nextOpen = mobileNavDrawer.hidden;
      mobileNavDrawer.hidden = !nextOpen;
      mobileNavBtn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
    });
    mobileNavDrawer.addEventListener("click", (e) => {
      if (e.target.closest("a")) {
        mobileNavDrawer.hidden = true;
        mobileNavBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  function refreshLocalLearnProgress(totalCount = 31) {
    try {
      const raw = localStorage.getItem("alusi-learn-done");
      const doneArr = raw ? JSON.parse(raw) : [];
      const doneCount = Array.isArray(doneArr) ? doneArr.length : 0;
      const badge = document.getElementById("learn-progress-badge");
      const heroSub = document.getElementById("hero-stat-lessons-sub");
      if (doneCount > 0) {
        if (badge) badge.textContent = `已掌握 ${doneCount}/${totalCount} 讲`;
        if (heroSub) heroSub.textContent = `真 Python 互动课（已掌握 ${doneCount}/${totalCount}）`;
      }
    } catch {}
  }
  refreshLocalLearnProgress(31);

  // 3. Tool tabs
  const toolTabs = document.querySelectorAll(".tool-tab");
  const toolPanels = document.querySelectorAll(".tool-panel");
  function openTool(id) {
    toolTabs.forEach((t) => t.classList.toggle("active", t.dataset.tool === id));
    toolPanels.forEach((p) => p.classList.toggle("active", p.id === `tool-${id}`));
  }
  toolTabs.forEach((t) => t.addEventListener("click", () => openTool(t.dataset.tool)));

  // Tool 1: JSON Formatter
  const jsonInput = document.getElementById("json-input");
  const jsonStatus = document.getElementById("json-status");
  function setJsonStatus(text, cls = "") {
    jsonStatus.textContent = text;
    jsonStatus.className = `mono status-badge ${cls}`;
  }
  document.getElementById("json-format").addEventListener("click", () => {
    try {
      const obj = JSON.parse(jsonInput.value);
      jsonInput.value = JSON.stringify(obj, null, 2);
      setJsonStatus(`VALID · ${jsonInput.value.length} CHARS`, "ok");
    } catch (e) {
      setJsonStatus(`SYNTAX ERROR: ${e.message}`, "err");
    }
  });
  document.getElementById("json-minify").addEventListener("click", () => {
    try {
      const obj = JSON.parse(jsonInput.value);
      jsonInput.value = JSON.stringify(obj);
      setJsonStatus(`MINIFIED · ${jsonInput.value.length} CHARS`, "ok");
    } catch (e) {
      setJsonStatus(`SYNTAX ERROR: ${e.message}`, "err");
    }
  });
  document.getElementById("json-sample").addEventListener("click", () => {
    jsonInput.value = JSON.stringify(
      {
        site: "alusi.cn",
        style: "Swiss Editorial",
        modules: ["Interactive Field", "Pocket Toolkit", "Lab Journal"],
        edge: { provider: "Cloudflare", trackers: 0 },
      },
      null,
      2
    );
    setJsonStatus("SAMPLE LOADED", "ok");
  });
  document.getElementById("json-copy").addEventListener("click", async () => {
    await navigator.clipboard.writeText(jsonInput.value || "");
    setJsonStatus("COPIED TO CLIPBOARD", "ok");
  });

  // Tool 2: Codec & Timestamp
  const codecSrc = document.getElementById("codec-src");
  const codecOut = document.getElementById("codec-out");
  document.getElementById("b64-enc").addEventListener("click", () => {
    try {
      const bytes = new TextEncoder().encode(codecSrc.value);
      let bin = "";
      bytes.forEach((b) => (bin += String.fromCharCode(b)));
      codecOut.value = btoa(bin);
    } catch (e) {
      codecOut.value = `错误: ${e.message}`;
    }
  });
  document.getElementById("b64-dec").addEventListener("click", () => {
    try {
      const bin = atob(codecSrc.value.trim());
      const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
      codecOut.value = new TextDecoder().decode(bytes);
    } catch (e) {
      codecOut.value = `解码失败: ${e.message}`;
    }
  });
  document.getElementById("url-enc").addEventListener("click", () => {
    codecOut.value = encodeURIComponent(codecSrc.value);
  });
  document.getElementById("url-dec").addEventListener("click", () => {
    try {
      codecOut.value = decodeURIComponent(codecSrc.value);
    } catch (e) {
      codecOut.value = `解码失败: ${e.message}`;
    }
  });
  document.getElementById("codec-swap").addEventListener("click", () => {
    const tmp = codecSrc.value;
    codecSrc.value = codecOut.value;
    codecOut.value = tmp;
  });

  const tsSecBtn = document.getElementById("ts-sec-now");
  const tsMsBtn = document.getElementById("ts-ms-now");
  const tsInput = document.getElementById("ts-input");
  const tsResult = document.getElementById("ts-result");
  function refreshTs() {
    const ms = Date.now();
    tsSecBtn.textContent = Math.floor(ms / 1000);
    tsMsBtn.textContent = ms;
  }
  refreshTs();
  setInterval(refreshTs, 1000);
  document.getElementById("ts-now-btn").addEventListener("click", refreshTs);
  [tsSecBtn, tsMsBtn].forEach((btn) => {
    btn.addEventListener("click", async () => {
      const val = btn.textContent;
      await navigator.clipboard.writeText(val);
      btn.textContent = "已复制!";
      setTimeout(refreshTs, 900);
    });
  });
  document.getElementById("ts-convert").addEventListener("click", () => {
    const raw = tsInput.value.trim();
    if (!raw) return;
    let date;
    if (/^\d{10}$/.test(raw)) {
      date = new Date(Number(raw) * 1000);
    } else if (/^\d{13}$/.test(raw)) {
      date = new Date(Number(raw));
    } else {
      date = new Date(raw.replace(/-/g, "/"));
    }
    if (Number.isNaN(date.getTime())) {
      tsResult.textContent = "无法识别的时间格式。";
      return;
    }
    const cst = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);
    tsResult.textContent =
      `北京时间 (CST): ${cst}\nISO 8601 (UTC): ${date.toISOString()}\n秒级时间戳: ${Math.floor(date.getTime() / 1000)}\n毫秒时间戳: ${date.getTime()}`;
  });

  // Tool 3: Markdown Live Preview
  const mdSrc = document.getElementById("md-src");
  const mdPreview = document.getElementById("md-preview");
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function inlineMd(s) {
    return escapeHtml(s)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function parseTableRow(rowLine) {
    return rowLine.trim().slice(1, -1).split("|").map((c) => c.trim());
  }
  function isTableSeparator(rowLine) {
    const cells = parseTableRow(rowLine);
    return cells.length > 0 && cells.every((c) => /^:?-{1,}:?$/.test(c));
  }
  function renderMd(md) {
    const lines = md.split(/\r?\n/);
    const out = [];
    let inCode = false;
    let codeBuf = [];
    let listTag = null;
    const endList = () => {
      if (listTag) {
        out.push(`</${listTag}>`);
        listTag = null;
      }
    };
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().startsWith("```")) {
        endList();
        if (!inCode) {
          inCode = true;
          codeBuf = [];
        } else {
          out.push(`<pre><code>${escapeHtml(codeBuf.join("\n"))}</code></pre>`);
          inCode = false;
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(line);
        continue;
      }
      const t = line.trim();
      if (!t) {
        endList();
        continue;
      }
      if (t.startsWith("|") && t.endsWith("|") && t.length >= 2) {
        const tableLines = [t];
        let j = i + 1;
        while (j < lines.length) {
          const nt = lines[j].trim();
          if (nt.startsWith("|") && nt.endsWith("|") && nt.length >= 2) {
            tableLines.push(nt);
            j++;
          } else {
            break;
          }
        }
        if (tableLines.length >= 2 && isTableSeparator(tableLines[1])) {
          endList();
          const headers = parseTableRow(tableLines[0]);
          const bodyRows = tableLines.slice(2).map(parseTableRow);
          const thead = `<thead><tr>${headers.map((h) => `<th>${inlineMd(h)}</th>`).join("")}</tr></thead>`;
          const tbody = `<tbody>${bodyRows.map((row) => `<tr>${row.map((c) => `<td>${inlineMd(c)}</td>`).join("")}</tr>`).join("")}</tbody>`;
          out.push(`<div class="tbl-wrap"><table>${thead}${tbody}</table></div>`);
          i = j - 1;
          continue;
        }
      }
      if (t.startsWith("#### ")) {
        endList();
        out.push(`<h4>${inlineMd(t.slice(5))}</h4>`);
      } else if (t.startsWith("### ")) {
        endList();
        out.push(`<h3>${inlineMd(t.slice(4))}</h3>`);
      } else if (t.startsWith("## ")) {
        endList();
        out.push(`<h2>${inlineMd(t.slice(3))}</h2>`);
      } else if (t.startsWith("> ")) {
        endList();
        out.push(`<blockquote>${inlineMd(t.slice(2))}</blockquote>`);
      } else if (t.startsWith("- ") || t.startsWith("* ")) {
        if (listTag && listTag !== "ul") endList();
        if (!listTag) {
          out.push("<ul>");
          listTag = "ul";
        }
        out.push(`<li>${inlineMd(t.slice(2))}</li>`);
      } else if (/^\d+\.\s+/.test(t)) {
        if (listTag && listTag !== "ol") endList();
        if (!listTag) {
          out.push("<ol>");
          listTag = "ol";
        }
        out.push(`<li>${inlineMd(t.replace(/^\d+\.\s+/, ""))}</li>`);
      } else if (/^---+$/.test(t)) {
        endList();
        out.push("<hr />");
      } else {
        endList();
        out.push(`<p>${inlineMd(t)}</p>`);
      }
    }
    endList();
    return out.join("\n");
  }
  function updateMd() {
    mdPreview.innerHTML = renderMd(mdSrc.value);
  }
  mdSrc.addEventListener("input", updateMd);
  updateMd();
  document.getElementById("md-copy-html").addEventListener("click", async (e) => {
    await navigator.clipboard.writeText(mdPreview.innerHTML);
    e.target.textContent = "已复制 HTML";
    setTimeout(() => (e.target.textContent = "复制 HTML"), 1200);
  });

  // Tool 4: Pomodoro + Web Audio Pink Noise
  const pomoDisplay = document.getElementById("pomo-display");
  const pomoStart = document.getElementById("pomo-start");
  let pomoSeconds = 25 * 60;
  let pomoPreset = 25 * 60;
  let pomoTimer = null;

  function drawPomo() {
    const m = String(Math.floor(pomoSeconds / 60)).padStart(2, "0");
    const s = String(pomoSeconds % 60).padStart(2, "0");
    pomoDisplay.textContent = `${m}:${s}`;
  }
  pomoStart.addEventListener("click", () => {
    if (pomoTimer) {
      clearInterval(pomoTimer);
      pomoTimer = null;
      pomoStart.textContent = "继续专注";
      return;
    }
    pomoStart.textContent = "暂停";
    pomoTimer = setInterval(() => {
      if (pomoSeconds > 0) {
        pomoSeconds--;
        drawPomo();
      } else {
        clearInterval(pomoTimer);
        pomoTimer = null;
        pomoStart.textContent = "完成 · 重新开始";
      }
    }, 1000);
  });
  document.getElementById("pomo-reset").addEventListener("click", () => {
    clearInterval(pomoTimer);
    pomoTimer = null;
    pomoSeconds = pomoPreset;
    pomoStart.textContent = "开始专注";
    drawPomo();
  });
  document.querySelectorAll(".pomo-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      clearInterval(pomoTimer);
      pomoTimer = null;
      pomoPreset = Number(btn.dataset.min) * 60;
      pomoSeconds = pomoPreset;
      pomoStart.textContent = "开始专注";
      drawPomo();
    });
  });

  // Synthesized soft pink noise
  let audioCtx = null;
  let noiseGain = null;
  let noiseOn = false;
  const noiseToggle = document.getElementById("noise-toggle");
  const noiseVol = document.getElementById("noise-vol");
  noiseToggle.addEventListener("click", () => {
    if (!noiseOn) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const bufferSize = 2 * audioCtx.sampleRate;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1100;
      noiseGain = audioCtx.createGain();
      noiseGain.gain.value = (Number(noiseVol.value) / 100) * 0.4;
      source.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(audioCtx.destination);
      source.start();
      noiseOn = true;
      noiseToggle.textContent = "关闭雨噪";
      noiseToggle.classList.add("primary");
    } else {
      audioCtx?.close();
      audioCtx = null;
      noiseOn = false;
      noiseToggle.textContent = "开启柔和雨噪";
      noiseToggle.classList.remove("primary");
    }
  });
  noiseVol.addEventListener("input", () => {
    if (noiseGain) noiseGain.gain.value = (Number(noiseVol.value) / 100) * 0.4;
  });

  // Tool 5: Battery & Electrical Quick Calc
  const calcInputs = ["calc-ah", "calc-v", "calc-c", "calc-kg", "ohm-i", "ohm-r"];
  function updateCalc() {
    const ah = Number(document.getElementById("calc-ah").value) || 0;
    const v = Number(document.getElementById("calc-v").value) || 0;
    const c = Number(document.getElementById("calc-c").value) || 0;
    const kg = Number(document.getElementById("calc-kg").value) || 0;
    const wh = ah * v;
    const current = ah * c;
    const power = current * v;
    const minutes = c > 0 ? 60 / c : 0;
    const ged = kg > 0 ? wh / kg : 0;
    document.getElementById("calc-battery-out").textContent =
      `标称能量: ${wh.toFixed(1)} Wh (${(wh / 1000).toFixed(3)} kWh)\n` +
      `对应电流: ${current.toFixed(1)} A  ·  功率: ${power.toFixed(1)} W\n` +
      `理论时长: ${minutes > 0 ? `${minutes.toFixed(1)} 分钟 (${(minutes / 60).toFixed(2)} 小时)` : "--"}\n` +
      `质量能量密度: ${ged > 0 ? `${ged.toFixed(1)} Wh/kg` : "--"}`;

    const i = Number(document.getElementById("ohm-i").value) || 0;
    const rMilli = Number(document.getElementById("ohm-r").value) || 0;
    const rOhm = rMilli / 1000;
    const vDrop = i * rOhm;
    const pHeat = i * i * rOhm;
    document.getElementById("calc-ohm-out").textContent =
      `压降 ΔU = I·R: ${(vDrop * 1000).toFixed(2)} mV (${vDrop.toFixed(4)} V)\n` +
      `焦耳热功率 P = I²·R: ${pHeat.toFixed(2)} W`;
  }
  calcInputs.forEach((id) => document.getElementById(id).addEventListener("input", updateCalc));
  updateCalc();

  // 4. Lab Notes Journal + Featured Deep Reading Shelf
  let allNotes = [];
  let allReadings = [];
  let allCourses = [];
  let activeCat = "ALL";
  const notesList = document.getElementById("notes-list");
  const filterWrap = document.getElementById("note-filters");
  const readingShelfList = document.getElementById("reading-shelf-list");

  const READ_BASE = window.ALUSI_READ_BASE || "/read/";

  function openReader(note) {
    if (note.readingId) {
      location.href = `${READ_BASE}?id=${encodeURIComponent(note.readingId)}`;
      return;
    }
    location.href = `${READ_BASE}?note=${encodeURIComponent(note.id)}`;
  }

  fetch("/readings-index.json")
    .then((r) => (r.ok ? r.json() : { readings: [] }))
    .then((data) => {
      allReadings = data.readings || [];
      if (!allReadings.length || !readingShelfList) return;
      readingShelfList.innerHTML = allReadings
        .map(
          (r) => `
          <a class="pillar-row-link" href="${READ_BASE}?id=${encodeURIComponent(r.id)}">
            <span class="mono pillar-code">NO.${escapeHtml(r.issue)}</span>
            <span>${escapeHtml(r.titleEn)}</span>
            <span class="mono pillar-count">${escapeHtml((r.publishedDate || "").slice(0, 4))}</span>
          </a>`
        )
        .join("");
    })
    .catch(() => {});

  function renderNotes() {
    const filtered = activeCat === "ALL" ? allNotes : allNotes.filter((n) => n.category === activeCat);
    if (!filtered.length) {
      notesList.innerHTML = '<div class="journal-empty mono">暂无匹配条目。</div>';
      return;
    }
    notesList.innerHTML = "";
    for (const note of filtered) {
      const row = document.createElement("div");
      row.className = "journal-item";
      row.tabIndex = 0;
      row.innerHTML = `
        <div class="journal-num mono">NO.${note.issue}</div>
        <div class="journal-cat mono">${note.category}</div>
        <div>
          <h3 class="journal-title">${note.title}</h3>
          <p class="journal-summary">${note.summary}</p>
        </div>
        <div class="journal-meta mono">${note.readTime}<br/>${note.date}</div>
      `;
      row.addEventListener("click", () => openReader(note));
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter") openReader(note);
      });
      notesList.appendChild(row);
    }
  }

  fetch("/notes.json")
    .then((r) => r.json())
    .then((data) => {
      allNotes = data.notes || [];
      const cats = [...new Set(allNotes.map((n) => n.category))];
      for (const cat of cats) {
        const b = document.createElement("button");
        b.className = "filter-pill";
        b.dataset.cat = cat;
        b.textContent = cat;
        filterWrap.appendChild(b);
      }
      filterWrap.addEventListener("click", (e) => {
        if (!e.target.matches(".filter-pill")) return;
        activeCat = e.target.dataset.cat;
        filterWrap.querySelectorAll(".filter-pill").forEach((p) => p.classList.toggle("active", p === e.target));
        renderNotes();
      });
      renderNotes();
    })
    .catch(() => {
      notesList.innerHTML = '<div class="journal-empty mono">未能加载笔记索引。</div>';
    });

  fetch("/lessons/curriculum.json")
    .then((r) => (r.ok ? r.json() : { tracks: [] }))
    .then((data) => {
      allCourses = data.tracks || [];
      const totalLessons = allCourses.reduce((acc, c) => acc + (c.stages || []).reduce((s, st) => s + (st.lessons || []).length, 0), 0);
      if (totalLessons > 0) refreshLocalLearnProgress(totalLessons);
    })
    .catch(() => {});

  let allBatteryCards = [];
  let batteryIndexPromise = null;
  let allAiCards = [];
  let allAiOssCount = 36;
  let aiIndexPromise = null;

  function syncHomepageDynamicCounts() {
    const aiLen = allAiCards.length || 70;
    const batLen = allBatteryCards.length || 70;
    const totalCards = aiLen + batLen;
    const statCardsEl = document.getElementById("hero-stat-cards");
    if (statCardsEl) statCardsEl.textContent = `${totalCards} 张`;
    const searchCountEl = document.getElementById("hero-search-count");
    if (searchCountEl) {
      searchCountEl.textContent = `检索 ${totalCards} 张 AI / 锂电词条、31 节互动课与 ${allAiOssCount} 个开源选型…`;
    }
    const aiOssEl = document.getElementById("ai-foot-oss");
    if (aiOssEl) aiOssEl.textContent = `${allAiOssCount} 开源选型表`;
    const aiDictEl = document.getElementById("ai-foot-dict");
    if (aiDictEl) aiDictEl.textContent = `全 ${aiLen} 词典`;
    const batDictEl = document.getElementById("bat-foot-dict");
    if (batDictEl) batDictEl.textContent = `全 ${batLen} 词典`;
  }

  function ensureBatteryIndex() {
    if (batteryIndexPromise) return batteryIndexPromise;
    batteryIndexPromise = fetch("/battery-codex.json")
      .then((r) => (r.ok ? r.json() : { cards: [] }))
      .then((data) => {
        allBatteryCards = data.cards || [];
        syncHomepageDynamicCounts();
        if (cmdModal && !cmdModal.hidden) renderCmds(cmdInput.value);
      })
      .catch(() => {});
    return batteryIndexPromise;
  }

  function ensureAiIndex() {
    if (aiIndexPromise) return aiIndexPromise;
    aiIndexPromise = fetch("/ai-codex.json")
      .then((r) => (r.ok ? r.json() : { cards: [] }))
      .then((data) => {
        allAiCards = data.cards || [];
        if (Array.isArray(data.openSourceMatrix) && data.openSourceMatrix.length) {
          allAiOssCount = data.openSourceMatrix.length;
        }
        syncHomepageDynamicCounts();
        if (cmdModal && !cmdModal.hidden) renderCmds(cmdInput.value);
      })
      .catch(() => {});
    return aiIndexPromise;
  }

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => { ensureBatteryIndex(); ensureAiIndex(); }, { timeout: 3000 });
  } else {
    setTimeout(() => { ensureBatteryIndex(); ensureAiIndex(); }, 1800);
  }

  // 5. Command Palette (/ or Cmd+K)
  const cmdModal = document.getElementById("cmd-modal");
  const cmdInput = document.getElementById("cmd-input");
  const cmdList = document.getElementById("cmd-list");

  function getCommands() {
    const base = [
      { label: "切换实验台：01 A* / Dijkstra / BFS 寻路对比", tag: "LAB", run: () => { window.ALUSI_LAB_SET_MODE?.("path"); location.hash = "#lab"; } },
      { label: "切换实验台：02 经典排序可视化（快排 / 归并 / 堆排）", tag: "LAB", run: () => { window.ALUSI_LAB_SET_MODE?.("sort"); location.hash = "#lab"; } },
      { label: "切换实验台：03 Transformer 自注意力与 √d_k 缩放", tag: "LAB", run: () => { window.ALUSI_LAB_SET_MODE?.("attn"); location.hash = "#lab"; } },
      { label: "切换实验台：04 优化器赛跑（SGD / Momentum / Adam）", tag: "LAB", run: () => { window.ALUSI_LAB_SET_MODE?.("opt"); location.hash = "#lab"; } },
      { label: "切换实验台：05 无监督聚类（K-Means vs DBSCAN）", tag: "LAB", run: () => { window.ALUSI_LAB_SET_MODE?.("cluster"); location.hash = "#lab"; } },
      { label: "切换实验台：06 一维高斯过程与贝叶斯优化（GP + UCB）", tag: "LAB", run: () => { window.ALUSI_LAB_SET_MODE?.("bo"); location.hash = "#lab"; } },
      { label: "进入互动课堂（4 门系统机理课 + 真 Python 沙盒）", tag: "LEARN", run: () => { location.href = "/learn/"; } },
      { label: "进入 AI 演进与能力图鉴（2017→2026 时间轴 × 八大能力星图 + 全量词条）", tag: "AI", run: () => { location.href = "/ai/"; } },
      { label: "AI 图鉴：2017.06 → 2026 精确到月关键技术里程碑编年史时间轴", tag: "AI", run: () => { location.href = "/ai/#timeline"; } },
      { label: "AI 图鉴：200K 上下文预算、Prefix Cache 与 Context Rot 仿真仪", tag: "AI", run: () => { location.href = "/ai/#context-simulator"; } },
      { label: "AI 图鉴：Computer Use 四代环境交互对比沙盒（Vision Pixel vs AXTree vs CLI/MCP）", tag: "AI", run: () => { location.href = "/ai/#cua-sandbox"; } },
      { label: "进入电池工程百科（CW/PD/NP 极片耦合推演台 + 电芯剖面 + 系统检索）", tag: "BATTERY", run: () => { location.href = "/battery/"; } },
      { label: "电池百科：极片-电芯参数耦合实时推演台（克容量 / CW / PD / 孔隙率 / N/P）", tag: "BATTERY", run: () => { location.href = "/battery/#workbench"; } },
      { label: "进入交互式知识图谱（机器学习 / 大数据 / 工业视觉 / 动力电池）", tag: "ATLAS", run: () => { window.open("https://galusi.github.io/atlas/", "_blank", "noopener,noreferrer"); } },
      { label: "打开私密草稿本（跨设备 Gist 同步草稿箱）", tag: "DRAFT", run: () => { location.href = "/draft/"; } },
      { label: "打开工具：JSON 格式化", tag: "TOOL", run: () => { openTool("json"); location.hash = "#toolkit"; } },
      { label: "打开工具：Base64 / URL / 时间戳", tag: "TOOL", run: () => { openTool("codec"); location.hash = "#toolkit"; } },
      { label: "打开工具：Markdown 实时预览", tag: "TOOL", run: () => { openTool("markdown"); location.hash = "#toolkit"; } },
      { label: "打开工具：番茄钟 & 柔和白噪音", tag: "TOOL", run: () => { openTool("focus"); location.hash = "#toolkit"; } },
      { label: "打开工具：电性能 & C-rate 速算", tag: "TOOL", run: () => { openTool("calc"); location.hash = "#toolkit"; } },
      { label: "进入全屏精读馆（英文原文 + 双语 + 伴读批注）", tag: "READ", run: () => { location.href = READ_BASE; } },
      { label: "查看每日 GitHub 热门雷达", tag: "RADAR", run: () => { location.hash = "#radar"; } },
      { label: "切换配色：米白纸感 ⇄ 深墨暗色", tag: "THEME", run: () => themeBtn.click() },
    ];
    for (const c of allCourses) {
      base.push({
        label: `课程 · ${c.title}`,
        tag: "COURSE",
        run: () => { location.href = `/learn/?course=${encodeURIComponent(c.id)}`; },
      });
      const lessons = (c.stages || []).flatMap((s) => s.lessons || []);
      for (const ls of lessons) {
        base.push({
          label: `课堂 ${c.id.toUpperCase()}-${ls.num} · ${ls.title}`,
          tag: "LESSON",
          run: () => {
            location.href = ls.status === "reading" && ls.href ? ls.href : `/learn/?id=${encodeURIComponent(ls.id)}`;
          },
        });
      }
    }
    for (const r of allReadings) {
      base.push({ label: `精读原文 NO.${r.issue} · ${r.titleEn}`, tag: "READ", run: () => { location.href = `${READ_BASE}?id=${encodeURIComponent(r.id)}`; } });
    }
    for (const n of allNotes) {
      base.push({ label: `阅读 NO.${n.issue} · ${n.title}`, tag: "NOTE", run: () => openReader(n) });
    }
    for (const ac of allAiCards) {
      const aliasStr = Array.isArray(ac.aliases) && ac.aliases.length ? ` (${ac.aliases.slice(0, 2).join(" / ")})` : "";
      base.push({
        label: `AI 图鉴 [${ac.abbr}] · ${ac.titleZh} — ${ac.titleEn}${aliasStr}`,
        searchText: `${ac.id} ${ac.abbr} ${ac.titleZh} ${ac.titleEn} ${(ac.aliases || []).join(" ")} ${ac.intuition || ""} ${ac.casesAndRepos || ""}`.toLowerCase(),
        hideOnEmpty: true,
        tag: "AI",
        run: () => { location.href = `/ai/#${encodeURIComponent(ac.id)}`; },
      });
    }
    for (const bc of allBatteryCards) {
      const aliasStr = Array.isArray(bc.aliases) && bc.aliases.length ? ` (${bc.aliases.slice(0, 2).join(" / ")})` : "";
      base.push({
        label: `电池百科 [${bc.abbr}] · ${bc.titleZh} — ${bc.titleEn}${aliasStr}`,
        searchText: `${bc.id} ${bc.abbr} ${bc.titleZh} ${bc.titleEn} ${(bc.aliases || []).join(" ")} ${bc.intuition || ""} ${bc.formula || ""}`.toLowerCase(),
        hideOnEmpty: true,
        tag: "BATTERY",
        run: () => { location.href = `/battery/#${encodeURIComponent(bc.id)}`; },
      });
    }
    return base;
  }

  function renderCmds(q = "") {
    const query = q.trim().toLowerCase();
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const list = getCommands().filter((c) => {
      if (!tokens.length) return !c.hideOnEmpty;
      const hay = `${c.searchText || ""} ${c.label.toLowerCase()} ${c.tag.toLowerCase()}`;
      return tokens.every((tk) => hay.includes(tk));
    });
    cmdList.innerHTML = "";
    for (const item of list) {
      const btn = document.createElement("button");
      btn.className = "cmd-row";
      btn.type = "button";
      btn.innerHTML = `<span>${escapeHtml(item.label)}</span><span class="mono">${escapeHtml(item.tag)}</span>`;
      btn.addEventListener("click", () => {
        closeCmd();
        item.run();
      });
      cmdList.appendChild(btn);
    }
  }

  function openCmd(initialQuery = "") {
    ensureBatteryIndex();
    ensureAiIndex();
    cmdModal.hidden = false;
    cmdInput.value = initialQuery;
    renderCmds(initialQuery);
    setTimeout(() => cmdInput.focus(), 10);
  }
  function closeCmd() {
    cmdModal.hidden = true;
  }

  document.getElementById("cmd-trigger").addEventListener("click", () => openCmd(""));
  document.getElementById("hero-search-trigger")?.addEventListener("click", () => openCmd(""));
  document.querySelectorAll("[data-quick-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => openCmd(btn.dataset.quickCmd || ""));
  });
  cmdInput.addEventListener("input", () => renderCmds(cmdInput.value));
  cmdModal.addEventListener("click", (e) => {
    if (e.target === cmdModal) closeCmd();
  });

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      cmdModal.hidden ? openCmd() : closeCmd();
    } else if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      openCmd();
    } else if (e.key === "Escape") {
      closeCmd();
    }
  });

  // 6. Daily GitHub Radar (Dynamic from /api/radar)
  const radarGrid = document.getElementById("radar-grid");
  const radarDates = document.getElementById("radar-dates");
  const radarUpdated = document.getElementById("radar-updated");
  let radarIssues = [];

  function renderRadarIssue(issue) {
    if (!issue || !issue.items || !issue.items.length) {
      radarGrid.innerHTML = '<div class="journal-empty mono">本期暂无项目。</div>';
      return;
    }
    radarGrid.innerHTML = "";
    for (const item of issue.items) {
      const a = document.createElement("a");
      a.className = "radar-card";
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.innerHTML = `
        <div>
          <div class="radar-card-top">
            <span class="radar-cat mono">${escapeHtml(item.category || "TECH")}</span>
            <div class="radar-badges mono">
              ${item.stars ? `<span class="star-badge"><svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" style="vertical-align:-1px;margin-right:3px;"><path d="M8 1.5l1.95 4.08 4.5.62-3.27 3.14.79 4.46L8 11.68l-3.97 2.12.79-4.46L1.55 6.2l4.5-.62L8 1.5z"/></svg>${escapeHtml(item.stars)}</span>` : ""}
              ${item.gain ? `<span class="gain-badge">${escapeHtml(item.gain)}</span>` : ""}
            </div>
          </div>
          <h3 class="radar-repo">${escapeHtml(item.repo)}</h3>
          <p class="radar-summary">${escapeHtml(item.summary)}</p>
        </div>
        <div class="radar-foot mono">
          <span>${escapeHtml(issue.date)}</span>
          <span>GitHub 仓库</span>
        </div>
      `;
      radarGrid.appendChild(a);
    }
  }

  const isGhPages = location.hostname.endsWith("github.io");
  const loadStaticRadar = () => fetch("/radar.json").then((r2) => (r2.ok ? r2.json() : { issues: [] }));
  (isGhPages
    ? loadStaticRadar()
    : fetch("/api/radar")
        .then((r) => (r.ok ? r.json() : loadStaticRadar()))
        .catch(loadStaticRadar))
    .then((data) => {
      radarIssues = data.issues || [];
      if (!radarIssues.length) {
        radarGrid.innerHTML = '<div class="journal-empty mono">等待第一期 GitHub 雷达推送…</div>';
        return;
      }
      if (data.updatedAt) {
        radarUpdated.textContent = `最近更新 · ${data.updatedAt.slice(0, 10)} · 共存档 ${radarIssues.length} 期`;
      }
      radarDates.innerHTML = "";
      radarIssues.slice(0, 7).forEach((issue, idx) => {
        const btn = document.createElement("button");
        btn.className = `filter-pill${idx === 0 ? " active" : ""}`;
        btn.type = "button";
        btn.textContent = issue.date;
        btn.addEventListener("click", () => {
          radarDates.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          renderRadarIssue(issue);
        });
        radarDates.appendChild(btn);
      });
      renderRadarIssue(radarIssues[0]);
    })
    .catch(() => {
      radarGrid.innerHTML = '<div class="journal-empty mono">雷达接口暂不可用，请稍后刷新。</div>';
    });

  // 7. GitHub Pages mirror colophon adaptation
  if (location.hostname.endsWith("github.io")) {
    const domainEl = document.getElementById("colophon-domain");
    const runtimeEl = document.getElementById("colophon-runtime");
    if (domainEl) domainEl.textContent = "galusi.github.io";
    if (runtimeEl) runtimeEl.textContent = "INTERACTIVE SYSTEMS & ENGINEERING LAB · GITHUB PAGES MIRROR";
  }
})();
