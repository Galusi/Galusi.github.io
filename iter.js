(() => {
  // Theme sync with ALUSI LAB homepage
  const themeBtn = document.getElementById("theme-toggle");
  const themeLabel = document.getElementById("theme-label");
  function setTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem("alusi-theme", t);
    themeLabel.textContent = t === "ink" ? "PAPER" : "INK";
  }
  setTheme(localStorage.getItem("alusi-theme") || "paper");
  themeBtn.addEventListener("click", () => {
    setTheme(document.documentElement.getAttribute("data-theme") === "ink" ? "paper" : "ink");
  });

  // Shared auth keys with /draft/ so unlocking once works across both private tools
  const STORAGE_TOKEN = "alusi-pad-token";
  const STORAGE_GIST_ID = "alusi-pad-gist-id";
  const DRAFT_FILENAME = "alusi-draft-boxes.json";
  const ITER_FILENAME = "alusi-iter-hub.json";
  const GIST_DESCRIPTION = "ALUSI LAB — Workspace Draft Notes";
  const API_BASE = "https://api.github.com";

  const STATUS_META = {
    testing: { label: "待实测", cls: "testing" },
    reported: { label: "已回传", cls: "reported" },
    archived: { label: "已归档", cls: "archived" },
    baseline: { label: "基线", cls: "baseline" },
  };

  const BRANCH_PRESETS = [
    { code: "P0-A", desc: "色域稳赢" },
    { code: "P0-B", desc: "灰黑重叠" },
    { code: "P0-C", desc: "反光重叠" },
    { code: "P0-D", desc: "纯色域难分" },
    { code: "P12-WIN", desc: "全面提升" },
    { code: "P12-AREA_ERR", desc: "面积/拆层偏差" },
    { code: "P12-FP_HIGH", desc: "反光误报高" },
    { code: "P12-DARK_MISS", desc: "灰黑漏检" },
  ];

  let token = localStorage.getItem(STORAGE_TOKEN) || sessionStorage.getItem(STORAGE_TOKEN) || "";
  let gistId = localStorage.getItem(STORAGE_GIST_ID) || sessionStorage.getItem(STORAGE_GIST_ID) || "";
  let hubData = { schemaVersion: 1, updatedAt: null, activeProjectId: "", projects: [] };
  let activeProjectId = "";
  let activeVersionId = "";
  let activePane = "version"; // "version" | "pitfalls"
  let editingSpec = false;
  let dirtyFeedback = false;
  let busy = false;

  // DOM refs
  const gateView = document.getElementById("gate-view");
  const iterView = document.getElementById("iter-view");
  const lockBtn = document.getElementById("lock-btn");
  const keyInput = document.getElementById("key-input");
  const rememberBox = document.getElementById("remember-key");
  const unlockBtn = document.getElementById("unlock-btn");
  const gateErr = document.getElementById("gate-err");

  const projectSelect = document.getElementById("project-select");
  const projectSubtitle = document.getElementById("project-subtitle");
  const globalStatus = document.getElementById("global-status");
  const refreshBtn = document.getElementById("refresh-btn");
  const newProjectBtn = document.getElementById("new-project-btn");
  const newProjectPanel = document.getElementById("new-project-panel");
  const npName = document.getElementById("np-name");
  const npSub = document.getElementById("np-sub");
  const npCreateBtn = document.getElementById("np-create-btn");
  const npCancelBtn = document.getElementById("np-cancel-btn");

  const versionListEl = document.getElementById("version-list");
  const newVersionBtn = document.getElementById("new-version-btn");
  const pitfallsNavBtn = document.getElementById("pitfalls-nav-btn");
  const pitfallCountEl = document.getElementById("pitfall-count");

  const versionDetailPane = document.getElementById("version-detail-pane");
  const pitfallsPane = document.getElementById("pitfalls-pane");

  const verBadge = document.getElementById("ver-badge");
  const verTitle = document.getElementById("ver-title");
  const verSubmeta = document.getElementById("ver-submeta");
  const verSummaryBar = document.getElementById("ver-summary-bar");
  const specRendered = document.getElementById("spec-rendered");
  const specEditorWrap = document.getElementById("spec-editor-wrap");
  const copyPromptBtn = document.getElementById("copy-prompt-btn");
  const copySpecBtn = document.getElementById("copy-spec-btn");
  const toggleEditSpecBtn = document.getElementById("toggle-edit-spec-btn");

  const editVerTitle = document.getElementById("edit-ver-title");
  const editVerStatus = document.getElementById("edit-ver-status");
  const editVerSummary = document.getElementById("edit-ver-summary");
  const editVerPrompt = document.getElementById("edit-ver-prompt");
  const editVerSpec = document.getElementById("edit-ver-spec");
  const saveSpecBtn = document.getElementById("save-spec-btn");
  const cancelSpecBtn = document.getElementById("cancel-spec-btn");

  const fbHeading = document.getElementById("fb-heading");
  const fbSavedMeta = document.getElementById("fb-saved-meta");
  const branchChipsEl = document.getElementById("branch-chips");
  const fbMetrics = document.getElementById("fb-metrics");
  const fbReport = document.getElementById("fb-report");
  const fbMarkReported = document.getElementById("fb-mark-reported");
  const copyFbBtn = document.getElementById("copy-fb-btn");
  const saveFbBtn = document.getElementById("save-fb-btn");

  const addPitfallToggle = document.getElementById("add-pitfall-toggle");
  const addPitfallForm = document.getElementById("add-pitfall-form");
  const pfTag = document.getElementById("pf-tag");
  const pfVer = document.getElementById("pf-ver");
  const pfTitle = document.getElementById("pf-title");
  const pfDetail = document.getElementById("pf-detail");
  const pfSaveBtn = document.getElementById("pf-save-btn");
  const pfCancelBtn = document.getElementById("pf-cancel-btn");
  const pitfallsListEl = document.getElementById("pitfalls-list");

  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  function setStatus(msg, cls = "") {
    globalStatus.textContent = msg;
    globalStatus.className = "status-badge mono" + (cls ? " " + cls : "");
  }

  function showGateErr(msg) {
    if (!msg) {
      gateErr.hidden = true;
      gateErr.textContent = "";
      return;
    }
    gateErr.hidden = false;
    gateErr.textContent = msg;
  }

  function fmtTime(iso) {
    if (!iso) return "尚未保存";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
  }

  function todayStr() {
    return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date());
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function inlineMd(text) {
    let out = escapeHtml(text);
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    out = out.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
    return out;
  }

  function parseTableRow(line) {
    return line
      .trim()
      .slice(1, -1)
      .split("|")
      .map((c) => c.trim());
  }

  function isTableSep(line) {
    const cells = parseTableRow(line);
    return cells.length > 0 && cells.every((c) => /^:?-{1,}:?$/.test(c));
  }

  // Zero-dependency Markdown renderer with per-code-block copy button
  function renderMarkdown(md) {
    const lines = String(md || "").split(/\r?\n/);
    const html = [];
    let inCode = false;
    let codeLang = "";
    let codeLines = [];
    let listTag = null;
    let blockIdx = 0;

    const closeList = () => {
      if (listTag) {
        html.push(`</${listTag}>`);
        listTag = null;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().startsWith("```")) {
        closeList();
        if (!inCode) {
          inCode = true;
          codeLang = line.trim().slice(3).trim() || "text";
          codeLines = [];
        } else {
          const rawCode = codeLines.join("\n");
          const id = `cb_${blockIdx++}`;
          html.push(
            `<div class="code-block-wrap"><div class="code-block-bar mono"><span>${escapeHtml(
              codeLang
            )}</span><button type="button" class="code-copy-btn mono" data-copy-id="${id}">复制</button></div><pre><code id="${id}">${escapeHtml(
              rawCode
            )}</code></pre></div>`
          );
          inCode = false;
        }
        continue;
      }
      if (inCode) {
        codeLines.push(line);
        continue;
      }

      const trimmed = line.trim();
      if (!trimmed) {
        closeList();
        continue;
      }

      // GFM Table
      if (trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.length >= 2) {
        const tbl = [trimmed];
        let j = i + 1;
        while (j < lines.length) {
          const nt = lines[j].trim();
          if (nt.startsWith("|") && nt.endsWith("|") && nt.length >= 2) {
            tbl.push(nt);
            j++;
          } else {
            break;
          }
        }
        if (tbl.length >= 2 && isTableSep(tbl[1])) {
          closeList();
          const headers = parseTableRow(tbl[0]);
          const rows = tbl.slice(2).map(parseTableRow);
          html.push(
            `<div class="tbl-wrap"><table><thead><tr>${headers
              .map((h) => `<th>${inlineMd(h)}</th>`)
              .join("")}</tr></thead><tbody>${rows
              .map((r) => `<tr>${r.map((c) => `<td>${inlineMd(c)}</td>`).join("")}</tr>`)
              .join("")}</tbody></table></div>`
          );
          i = j - 1;
          continue;
        }
      }

      if (trimmed.startsWith("#### ")) {
        closeList();
        html.push(`<h4>${inlineMd(trimmed.slice(5))}</h4>`);
      } else if (trimmed.startsWith("### ")) {
        closeList();
        html.push(`<h3>${inlineMd(trimmed.slice(4))}</h3>`);
      } else if (trimmed.startsWith("## ")) {
        closeList();
        html.push(`<h2>${inlineMd(trimmed.slice(3))}</h2>`);
      } else if (trimmed.startsWith("# ")) {
        closeList();
        html.push(`<h1>${inlineMd(trimmed.slice(2))}</h1>`);
      } else if (trimmed.startsWith("> ")) {
        closeList();
        html.push(`<blockquote>${inlineMd(trimmed.slice(2))}</blockquote>`);
      } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        if (listTag && listTag !== "ul") closeList();
        if (!listTag) {
          html.push("<ul>");
          listTag = "ul";
        }
        html.push(`<li>${inlineMd(trimmed.slice(2))}</li>`);
      } else if (/^\d+\.\s+/.test(trimmed)) {
        if (listTag && listTag !== "ol") closeList();
        if (!listTag) {
          html.push("<ol>");
          listTag = "ol";
        }
        html.push(`<li>${inlineMd(trimmed.replace(/^\d+\.\s+/, ""))}</li>`);
      } else if (/^---+$/.test(trimmed)) {
        closeList();
        html.push("<hr />");
      } else {
        closeList();
        html.push(`<p>${inlineMd(trimmed)}</p>`);
      }
    }
    closeList();
    return html.join("\n");
  }

  async function copyText(txt, okMsg = "已复制") {
    try {
      await navigator.clipboard.writeText(txt);
      toast(okMsg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = txt;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      toast(okMsg);
    }
  }

  function persistAuth() {
    const store = rememberBox.checked ? localStorage : sessionStorage;
    const other = rememberBox.checked ? sessionStorage : localStorage;
    other.removeItem(STORAGE_TOKEN);
    other.removeItem(STORAGE_GIST_ID);
    store.setItem(STORAGE_TOKEN, token);
    if (gistId) store.setItem(STORAGE_GIST_ID, gistId);
  }

  function clearAuth() {
    token = "";
    gistId = "";
    localStorage.removeItem(STORAGE_TOKEN);
    localStorage.removeItem(STORAGE_GIST_ID);
    sessionStorage.removeItem(STORAGE_TOKEN);
    sessionStorage.removeItem(STORAGE_GIST_ID);
  }

  async function ghFetch(path, method = "GET", body = null) {
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const opts = { method, headers, cache: "no-store" };
    if (body !== null) {
      headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const resp = await fetch(API_BASE + path, opts);
    let data = null;
    try {
      data = await resp.json();
    } catch {
      data = null;
    }
    return { status: resp.status, ok: resp.ok, data };
  }

  async function findOrCreateGist() {
    if (gistId) {
      const check = await ghFetch(`/gists/${gistId}`);
      if (check.ok && check.data) return check.data;
      if (check.status === 401 || check.status === 403) {
        throw new Error("Token 无效或缺少 gist 权限");
      }
      gistId = "";
    }

    const listRes = await ghFetch("/gists?per_page=100");
    if (!listRes.ok) {
      throw new Error(listRes.status === 401 ? "Token 无效或已过期" : `读取 Gist 失败 (${listRes.status})`);
    }
    const matched = (listRes.data || []).find(
      (g) => g.files && (g.files[ITER_FILENAME] || g.files[DRAFT_FILENAME])
    );
    if (matched) {
      gistId = matched.id;
      const full = await ghFetch(`/gists/${gistId}`);
      if (!full.ok) throw new Error(`读取 Gist 详情失败 (${full.status})`);
      return full.data;
    }

    const initHub = createDefaultHub();
    const createRes = await ghFetch("/gists", "POST", {
      description: GIST_DESCRIPTION,
      public: false,
      files: {
        [ITER_FILENAME]: { content: JSON.stringify(initHub, null, 2) + "\n" },
      },
    });
    if (!createRes.ok) throw new Error(`创建私有 Gist 失败 (${createRes.status})`);
    gistId = createRes.data.id;
    return createRes.data;
  }

  function createDefaultHub() {
    return {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      activeProjectId: "proj_default",
      projects: [
        {
          id: "proj_default",
          name: "默认课题",
          subtitle: "点击 + 新课题 或由本机同步脚本推送方案",
          pitfalls: [],
          versions: [
            {
              id: "v1.0",
              label: "v1.0",
              title: "初始化版本",
              status: "testing",
              date: todayStr(),
              summary: "等待推送第一版技术方案",
              specMarkdown: "# 初始化版本\n\n尚未推送方案正文。",
              promptText: "",
              feedback: { branchCodes: [], metricsNote: "", rawReport: "", updatedAt: null },
            },
          ],
        },
      ],
    };
  }

  async function saveHubToGist(statusOkMsg = "已同步") {
    if (busy) return false;
    busy = true;
    setStatus("SAVING...");
    try {
      hubData.updatedAt = new Date().toISOString();
      hubData.activeProjectId = activeProjectId;
      const res = await ghFetch(`/gists/${gistId}`, "PATCH", {
        files: {
          [ITER_FILENAME]: { content: JSON.stringify(hubData, null, 2) + "\n" },
        },
      });
      if (!res.ok) throw new Error(`保存失败 (${res.status})`);
      setStatus(statusOkMsg, "ok");
      dirtyFeedback = false;
      return true;
    } catch (err) {
      setStatus(err.message || "保存失败", "err");
      toast(err.message || "保存失败");
      return false;
    } finally {
      busy = false;
    }
  }

  function getActiveProject() {
    return (hubData.projects || []).find((p) => p.id === activeProjectId) || (hubData.projects || [])[0] || null;
  }

  function getActiveVersion() {
    const p = getActiveProject();
    if (!p) return null;
    return (p.versions || []).find((v) => v.id === activeVersionId) || (p.versions || [])[0] || null;
  }

  function renderAll() {
    const projects = hubData.projects || [];
    if (!projects.length) {
      hubData = createDefaultHub();
    }
    const proj = getActiveProject();
    activeProjectId = proj.id;

    // Project selector
    projectSelect.innerHTML = (hubData.projects || [])
      .map((p) => `<option value="${escapeHtml(p.id)}"${p.id === activeProjectId ? " selected" : ""}>${escapeHtml(p.name)}</option>`)
      .join("");
    projectSubtitle.textContent = proj.subtitle || "";

    // Version list
    const versions = proj.versions || [];
    if (!versions.some((v) => v.id === activeVersionId)) {
      activeVersionId = versions[0]?.id || "";
    }

    versionListEl.innerHTML = versions
      .map((v) => {
        const st = STATUS_META[v.status] || STATUS_META.testing;
        const isActive = activePane === "version" && v.id === activeVersionId;
        const hasFb = Boolean(v.feedback && (v.feedback.rawReport || v.feedback.metricsNote || (v.feedback.branchCodes || []).length));
        return `
          <button type="button" class="ver-item${isActive ? " active" : ""}" data-ver-id="${escapeHtml(v.id)}">
            <div class="ver-item-top">
              <span class="ver-item-label mono">${escapeHtml(v.label || v.id)}</span>
              <span class="ver-status ${st.cls} mono">${st.label}</span>
            </div>
            <div class="ver-item-title">${escapeHtml(v.title || "")}</div>
            <div class="ver-item-foot mono">
              <span>${escapeHtml(v.date || "")}</span>
              <span>${hasFb ? "✓ 含战报" : ""}</span>
            </div>
          </button>`;
      })
      .join("");

    // Pitfalls nav
    const pfCount = (proj.pitfalls || []).length;
    pitfallCountEl.textContent = String(pfCount);
    pitfallsNavBtn.classList.toggle("active", activePane === "pitfalls");

    if (activePane === "pitfalls") {
      versionDetailPane.hidden = true;
      pitfallsPane.hidden = false;
      renderPitfalls(proj);
    } else {
      versionDetailPane.hidden = false;
      pitfallsPane.hidden = true;
      renderVersionDetail(getActiveVersion());
    }
  }

  function renderVersionDetail(ver) {
    if (!ver) return;
    const st = STATUS_META[ver.status] || STATUS_META.testing;
    verBadge.textContent = ver.label || ver.id;
    verTitle.textContent = ver.title || ver.id;
    verSubmeta.textContent = `${ver.date || ""} · 状态：${st.label}`;

    if (ver.summary) {
      verSummaryBar.hidden = false;
      verSummaryBar.textContent = ver.summary;
    } else {
      verSummaryBar.hidden = true;
    }

    copyPromptBtn.hidden = !ver.promptText;

    if (editingSpec) {
      specRendered.hidden = true;
      specEditorWrap.hidden = false;
      toggleEditSpecBtn.textContent = "返回阅读";
      editVerTitle.value = ver.title || "";
      editVerStatus.value = ver.status || "testing";
      editVerSummary.value = ver.summary || "";
      editVerPrompt.value = ver.promptText || "";
      editVerSpec.value = ver.specMarkdown || "";
    } else {
      specRendered.hidden = false;
      specEditorWrap.hidden = true;
      toggleEditSpecBtn.textContent = "编辑源码";
      specRendered.innerHTML = renderMarkdown(ver.specMarkdown || "");
    }

    // Feedback area
    const fb = ver.feedback || { branchCodes: [], metricsNote: "", rawReport: "", updatedAt: null };
    fbHeading.textContent = `本轮实测反馈与战报回传（${ver.label || ver.id}）`;
    fbSavedMeta.textContent = fb.updatedAt ? `上次保存：${fmtTime(fb.updatedAt)}` : "尚未回传";
    fbMetrics.value = fb.metricsNote || "";
    fbReport.value = fb.rawReport || "";
    const selectedCodes = new Set(fb.branchCodes || []);
    branchChipsEl.innerHTML = BRANCH_PRESETS.map(
      (b) =>
        `<button type="button" class="branch-chip mono${selectedCodes.has(b.code) ? " active" : ""}" data-code="${
          b.code
        }">${b.code} · ${b.desc}</button>`
    ).join("");
    dirtyFeedback = false;
  }

  function renderPitfalls(proj) {
    const items = proj.pitfalls || [];
    if (!items.length) {
      pitfallsListEl.innerHTML = `<div class="fb-hint">暂无避坑记录。每当某个方向被实测证伪，记在这里防止以后重走弯路。</div>`;
      return;
    }
    pitfallsListEl.innerHTML = items
      .map(
        (pf) => `
      <div class="pitfall-card">
        <div class="pitfall-card-top">
          <div class="pitfall-badges mono">
            <span class="pf-tag">${escapeHtml(pf.tag || "已踩坑")}</span>
            ${pf.version ? `<span class="pf-ver">${escapeHtml(pf.version)}</span>` : ""}
            ${pf.date ? `<span class="pf-ver">${escapeHtml(pf.date)}</span>` : ""}
          </div>
          <button type="button" class="mini-btn" data-del-pf="${escapeHtml(pf.id)}">删除</button>
        </div>
        <h4 class="pitfall-title">${escapeHtml(pf.title || "")}</h4>
        <p class="pitfall-detail">${escapeHtml(pf.detail || "")}</p>
      </div>`
      )
      .join("");
  }

  async function loadAndUnlock(interactive = false) {
    if (interactive) {
      token = keyInput.value.trim();
      if (!token) {
        showGateErr("请粘贴 GitHub Gist Token");
        return;
      }
    }
    showGateErr("");
    unlockBtn.disabled = true;
    setStatus("SYNCING...");
    try {
      const gist = await findOrCreateGist();
      const fileObj = gist.files && gist.files[ITER_FILENAME];
      if (fileObj && fileObj.content) {
        hubData = JSON.parse(fileObj.content);
      } else {
        hubData = createDefaultHub();
        await ghFetch(`/gists/${gistId}`, "PATCH", {
          files: {
            [ITER_FILENAME]: { content: JSON.stringify(hubData, null, 2) + "\n" },
          },
        });
      }
      if (interactive) persistAuth();
      activeProjectId = hubData.activeProjectId || (hubData.projects && hubData.projects[0]?.id) || "";
      gateView.hidden = true;
      iterView.hidden = false;
      lockBtn.hidden = false;
      renderAll();
      setStatus(`SYNCED · ${fmtTime(hubData.updatedAt)}`, "ok");
    } catch (err) {
      if (interactive) {
        showGateErr(err.message || "解锁失败");
      } else {
        gateView.hidden = false;
        iterView.hidden = true;
      }
      setStatus("ERROR", "err");
    } finally {
      unlockBtn.disabled = false;
    }
  }

  // Event bindings
  unlockBtn.addEventListener("click", () => loadAndUnlock(true));
  keyInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadAndUnlock(true);
  });

  lockBtn.addEventListener("click", () => {
    clearAuth();
    keyInput.value = "";
    iterView.hidden = true;
    gateView.hidden = false;
    lockBtn.hidden = true;
    toast("已锁定并清除本地密钥");
  });

  refreshBtn.addEventListener("click", async () => {
    if (dirtyFeedback && !confirm("下方反馈区有未保存内容，刷新将覆盖当前编辑，确定吗？")) return;
    await loadAndUnlock(false);
    toast("已拉取最新云端版本");
  });

  projectSelect.addEventListener("change", () => {
    if (dirtyFeedback && !confirm("当前版本反馈未保存，切换课题会丢失未保存内容，继续吗？")) {
      projectSelect.value = activeProjectId;
      return;
    }
    activeProjectId = projectSelect.value;
    activeVersionId = "";
    activePane = "version";
    editingSpec = false;
    renderAll();
  });

  // New project
  newProjectBtn.addEventListener("click", () => {
    newProjectPanel.hidden = !newProjectPanel.hidden;
    if (!newProjectPanel.hidden) npName.focus();
  });
  npCancelBtn.addEventListener("click", () => {
    newProjectPanel.hidden = true;
  });
  npCreateBtn.addEventListener("click", async () => {
    const name = npName.value.trim();
    if (!name) {
      toast("请填写课题名称");
      return;
    }
    const id = "proj_" + Date.now().toString(36);
    hubData.projects.unshift({
      id,
      name,
      subtitle: npSub.value.trim(),
      pitfalls: [],
      versions: [
        {
          id: "v1.0",
          label: "v1.0",
          title: "初始版本",
          status: "testing",
          date: todayStr(),
          summary: "新建课题起始版本",
          specMarkdown: `# ${name} — v1.0\n\n在此编写或由本机脚本同步方案。`,
          promptText: "",
          feedback: { branchCodes: [], metricsNote: "", rawReport: "", updatedAt: null },
        },
      ],
    });
    activeProjectId = id;
    activeVersionId = "v1.0";
    activePane = "version";
    newProjectPanel.hidden = true;
    npName.value = "";
    npSub.value = "";
    renderAll();
    if (await saveHubToGist("已创建新课题")) toast(`已创建课题「${name}」`);
  });

  // Version switching
  versionListEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".ver-item");
    if (!btn) return;
    if (dirtyFeedback && !confirm("当前反馈未保存，切换版本会丢失未保存内容，继续吗？")) return;
    activeVersionId = btn.dataset.verId;
    activePane = "version";
    editingSpec = false;
    renderAll();
  });

  // Manual new version
  newVersionBtn.addEventListener("click", async () => {
    const proj = getActiveProject();
    if (!proj) return;
    const label = prompt("输入新版本号（例如 v1.2 或 v2.0）：", "v1.2");
    if (!label || !label.trim()) return;
    const clean = label.trim();
    const title = prompt("一句话版本标题：", "新一轮迭代方案") || clean;
    const curVer = getActiveVersion();
    proj.versions.unshift({
      id: clean + "_" + Date.now().toString(36).slice(-3),
      label: clean,
      title: title.trim(),
      status: "testing",
      date: todayStr(),
      summary: "",
      specMarkdown: curVer ? curVer.specMarkdown : `# ${clean}\n`,
      promptText: curVer ? curVer.promptText : "",
      feedback: { branchCodes: [], metricsNote: "", rawReport: "", updatedAt: null },
    });
    activeVersionId = proj.versions[0].id;
    activePane = "version";
    editingSpec = true;
    renderAll();
    await saveHubToGist(`已新建 ${clean}`);
  });

  // Pitfalls tab
  pitfallsNavBtn.addEventListener("click", () => {
    if (dirtyFeedback && !confirm("当前反馈未保存，切换页面会丢失未保存内容，继续吗？")) return;
    activePane = "pitfalls";
    renderAll();
  });

  // Copy buttons
  copyPromptBtn.addEventListener("click", () => {
    const ver = getActiveVersion();
    if (!ver || !ver.promptText) return;
    copyText(ver.promptText, "已复制启动 Prompt（可直接粘给 GLM-5.3）");
  });

  copySpecBtn.addEventListener("click", () => {
    const ver = getActiveVersion();
    if (!ver) return;
    copyText(ver.specMarkdown || "", `已复制 ${ver.label} 完整方案`);
  });

  specRendered.addEventListener("click", (e) => {
    const btn = e.target.closest(".code-copy-btn");
    if (!btn) return;
    const codeEl = document.getElementById(btn.dataset.copyId);
    if (codeEl) copyText(codeEl.textContent || "", "已复制代码块");
  });

  // Edit spec
  toggleEditSpecBtn.addEventListener("click", () => {
    editingSpec = !editingSpec;
    renderVersionDetail(getActiveVersion());
  });
  cancelSpecBtn.addEventListener("click", () => {
    editingSpec = false;
    renderVersionDetail(getActiveVersion());
  });
  saveSpecBtn.addEventListener("click", async () => {
    const ver = getActiveVersion();
    if (!ver) return;
    ver.title = editVerTitle.value.trim() || ver.label;
    ver.status = editVerStatus.value;
    ver.summary = editVerSummary.value.trim();
    ver.promptText = editVerPrompt.value;
    ver.specMarkdown = editVerSpec.value;
    editingSpec = false;
    renderAll();
    if (await saveHubToGist("方案已保存")) toast("方案修改已同步至云端");
  });

  // Feedback interactions
  branchChipsEl.addEventListener("click", (e) => {
    const chip = e.target.closest(".branch-chip");
    if (!chip) return;
    chip.classList.toggle("active");
    dirtyFeedback = true;
    setStatus("UNSAVED");
  });
  fbMetrics.addEventListener("input", () => {
    dirtyFeedback = true;
    setStatus("UNSAVED");
  });
  fbReport.addEventListener("input", () => {
    dirtyFeedback = true;
    setStatus("UNSAVED");
  });

  async function saveCurrentFeedback() {
    const ver = getActiveVersion();
    if (!ver) return;
    const codes = Array.from(branchChipsEl.querySelectorAll(".branch-chip.active")).map((el) => el.dataset.code);
    const metricsNote = fbMetrics.value.trim();
    const rawReport = fbReport.value.trim();
    ver.feedback = {
      branchCodes: codes,
      metricsNote,
      rawReport,
      updatedAt: new Date().toISOString(),
    };
    if (fbMarkReported.checked && (codes.length || metricsNote || rawReport)) {
      ver.status = "reported";
    }
    renderAll();
    if (await saveHubToGist("战报已回传")) toast(`已保存 ${ver.label} 实测战报`);
  }

  saveFbBtn.addEventListener("click", saveCurrentFeedback);
  copyFbBtn.addEventListener("click", () => {
    const codes = Array.from(branchChipsEl.querySelectorAll(".branch-chip.active")).map((el) => el.dataset.code);
    const out = [
      codes.length ? `诊断分支码: ${codes.join(", ")}` : "",
      fbMetrics.value.trim() ? `指标速记: ${fbMetrics.value.trim()}` : "",
      fbReport.value.trim(),
    ]
      .filter(Boolean)
      .join("\n\n");
    copyText(out || "(空)", "已复制本轮反馈");
  });

  // Pitfalls CRUD
  addPitfallToggle.addEventListener("click", () => {
    addPitfallForm.hidden = !addPitfallForm.hidden;
    if (!addPitfallForm.hidden) pfTitle.focus();
  });
  pfCancelBtn.addEventListener("click", () => {
    addPitfallForm.hidden = true;
  });
  pfSaveBtn.addEventListener("click", async () => {
    const proj = getActiveProject();
    if (!proj) return;
    const title = pfTitle.value.trim();
    const detail = pfDetail.value.trim();
    if (!title) {
      toast("请填写踩坑标题");
      return;
    }
    proj.pitfalls = proj.pitfalls || [];
    proj.pitfalls.unshift({
      id: "pf_" + Date.now().toString(36),
      tag: pfTag.value.trim() || "已踩坑",
      version: pfVer.value.trim(),
      date: todayStr(),
      title,
      detail,
    });
    pfTitle.value = "";
    pfDetail.value = "";
    addPitfallForm.hidden = true;
    renderAll();
    if (await saveHubToGist("已记录红线")) toast("已写入避坑红线墙");
  });

  pitfallsListEl.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-del-pf]");
    if (!btn) return;
    if (!confirm("确定删除这条避坑记录吗？")) return;
    const proj = getActiveProject();
    if (!proj) return;
    proj.pitfalls = (proj.pitfalls || []).filter((p) => p.id !== btn.dataset.delPf);
    renderAll();
    await saveHubToGist("已更新红线墙");
  });

  // Keyboard Cmd/Ctrl+S shortcut
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && !iterView.hidden && activePane === "version") {
      e.preventDefault();
      if (editingSpec) {
        saveSpecBtn.click();
      } else {
        saveCurrentFeedback();
      }
    }
  });

  // Auto-unlock if token already cached from /draft/ or previous session
  if (token) {
    loadAndUnlock(false);
  }
})();
