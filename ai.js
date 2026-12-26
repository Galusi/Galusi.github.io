/**
 * ALUSI LAB — AI Evolution & Agent Capability Chronicle (/ai/)
 * Aesthetic Direction: Systems Telemetry Observatory × Calm Editorial Field Guide
 * - Instrument 0: 2017–2026 (5 Eras) × D1–D8 (8 Capability Dimensions) 2D Interactive Matrix
 * - Instrument 1: 200K Context Window Budget, Prefix Cache Cliff & Context Rot Simulator
 * - Instrument 2: Skills 3-Stage Progressive Disclosure vs Eager MCP Bloat Cutaway
 * - Instrument 3: Computer Use 4-Generation Observation & Cost/Robustness Sandbox
 * - Instrument 4: Agent Harness Compound Reliability & Pass@k vs Pass^k Simulator
 */

const CORE_CARD_IDS = new Set([
  "self-attention",
  "kv-cache-gqa-mla",
  "context-rot",
  "test-time-compute",
  "rlvr-grpo",
  "four-layer-memory",
  "karpathy-llm-wiki",
  "function-calling-json",
  "mcp-protocol",
  "agent-skills",
  "vision-pixel-cua",
  "cli-first-hybrid-cua",
  "five-workflow-patterns",
  "harness-engineering",
  "os-lightweight-sandbox",
  "swe-bench-verified",
]);

const GUIDES = [
  {
    id: "overview",
    step: "全景",
    title: "2017→2026 时间 × 八大能力星图",
    simTag: "5 代际 × 8 能力矩阵",
    desc: "在一张二维演化坐标系里串联从 Transformer 涌现到 2026 生产级 Agentic Harness 的全部关键拐点。",
  },
  {
    id: "timeline",
    step: "编年",
    title: "2017.06→2026 里程碑时间轴",
    simTag: "精确到月因果编年史",
    desc: "按 YYYY.MM 严格时间顺序纵向穿透九年技术演进链，直观审视每一项技术如何解决上一代瓶颈及持续增量更新日志。",
  },
  {
    id: "guide-01",
    step: "01",
    title: "基座窗口预算与慢思考推理",
    simTag: "200K 上下文 & Context Rot 仿真",
    desc: "为什么 200K 塞满反而变笨？亲手推演工具 Schema 膨胀、前缀缓存跳崖与 GRPO 思考预算。",
  },
  {
    id: "guide-02",
    step: "02",
    title: "四层记忆、MCP 总线与 Skills",
    simTag: "三级渐进披露内存解剖仪",
    desc: "讲透朴素 RAG vs Karpathy LLM Wiki vs 四层记忆边界，以及 MCP 连通手脚与 Skills 沉淀 SOP 的黄金分工。",
  },
  {
    id: "guide-03",
    step: "03",
    title: "Computer Use 四代环境交互",
    simTag: "视觉像素 vs AXTree vs CLI 沙盒",
    desc: "直观对比模型在 RPA 选择器、无障碍树快照、纯视觉像素点击与 2026 CLI 优先混合范式下的视野与账本。",
  },
  {
    id: "guide-04",
    step: "04",
    title: "编排决策、微沙盒与闭环评测",
    simTag: "Harness 自愈 & Pass^k 可靠性仪",
    desc: "量化无护栏自主循环的指数级误差崩塌，确立 Workflow 选型边界、OS 原生微沙盒防线与 SWE-bench/Pass^k 回归体系。",
  },
];

const READING_TITLES = {
  "attention-is-all-you-need": "NO.01 · Attention Is All You Need (2017 原文双语精读)",
  "anthropic-agent-memory": "NO.02 · Anthropic Agent Memory & Dreaming 记忆架构精读",
  "building-effective-agents": "NO.03 · Building Effective Agents (Anthropic 编排范式精读)",
};

const state = {
  data: null,
  cardMap: new Map(),
  dimMap: new Map(),
  eraMap: new Map(),
  view: { kind: "overview" },
  openDims: new Set(["d1", "d3", "d4", "d5"]),
  peekCardId: null,
  matrixFocus: { type: "all", id: "all" },
  searchActiveIdx: -1,
  searchHits: [],
};

/* ==========================================================================
   1. Theme, Escaping & Badge Helpers
   ========================================================================== */

function setTheme(theme) {
  const clean = theme === "ink" ? "ink" : "paper";
  document.documentElement.setAttribute("data-theme", clean);
  try {
    localStorage.setItem("alusi-theme", clean);
  } catch (e) {}
  const lbl = document.getElementById("theme-label");
  if (lbl) lbl.textContent = clean === "ink" ? "PAPER" : "INK";
}

function initTheme() {
  const cur = document.documentElement.getAttribute("data-theme") || "paper";
  const lbl = document.getElementById("theme-label");
  if (lbl) lbl.textContent = cur === "ink" ? "PAPER" : "INK";
}

function setMobileRail(open) {
  const rail = document.getElementById("knowledge-rail");
  const backdrop = document.getElementById("rail-backdrop");
  const btn = document.getElementById("rail-toggle-btn");
  if (!rail || !backdrop) return;
  rail.classList.toggle("is-open", open);
  backdrop.hidden = !open;
  if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getCardTier(card) {
  if (CORE_CARD_IDS.has(card.id)) return "core";
  if (card.kind === "开源标杆") return "oss";
  return "adv";
}

function renderTierBadge(card) {
  const tier = getCardTier(card);
  if (tier === "core") return `<span class="badge-tier is-core">必懂 16</span>`;
  if (tier === "oss") return `<span class="badge-tier is-oss">开源标杆</span>`;
  return `<span class="badge-tier is-adv">${escapeHtml(card.kind || "工程进阶")}</span>`;
}

function getStatusClass(st) {
  if (st === "现役基石") return "st-active";
  if (st === "前沿主流") return "st-frontier";
  return "st-legacy";
}

function renderStatusBadge(st) {
  const cls = getStatusClass(st);
  return `<span class="badge-status ${cls}"><span class="status-dot" aria-hidden="true"></span>${escapeHtml(st || "现役基石")}</span>`;
}

function peekBtn(id, label) {
  const card = state.cardMap.get(id);
  const text = label || (card ? `${card.abbr} · ${card.titleZh}` : id);
  return `<button type="button" class="peek-trigger" data-peek="${escapeHtml(id)}">${escapeHtml(text)}</button>`;
}

/* ==========================================================================
   2. Non-Disruptive Right-Side Peek Drawer
   ========================================================================== */

function openPeekDrawer(cardId) {
  const card = state.cardMap.get(cardId);
  if (!card) return;
  state.peekCardId = cardId;
  const drawer = document.getElementById("peek-drawer");
  const scrim = document.getElementById("peek-scrim");
  const tierWrap = document.getElementById("peek-tier-wrap");
  const body = document.getElementById("peek-body");
  if (!drawer || !scrim || !body) return;

  const dim = state.dimMap.get(card.dimension);
  tierWrap.innerHTML = `
    <span class="badge-dim mono">${escapeHtml(dim ? dim.code : card.dimension.toUpperCase())} · ${escapeHtml(card.eraYear || "")}</span>
    ${renderTierBadge(card)}
    ${renderStatusBadge(card.status2026)}
  `;

  const relBtns = (card.related || [])
    .filter((rid) => state.cardMap.has(rid))
    .map((rid) => {
      const rc = state.cardMap.get(rid);
      return `<button type="button" class="quiet-btn" data-peek="${escapeHtml(rid)}">${escapeHtml(rc.abbr)} · ${escapeHtml(rc.titleZh)}</button>`;
    })
    .join("");

  const flywheel = [];
  if (card.learnId) {
    flywheel.push(`<a class="quiet-btn" href="/learn/?id=${encodeURIComponent(card.learnId)}">互动课堂 · ${escapeHtml(card.learnId.toUpperCase())}</a>`);
  }
  if (card.readingId) {
    flywheel.push(`<a class="quiet-btn" href="/read/?id=${encodeURIComponent(card.readingId)}">双语精读 · ${escapeHtml(READING_TITLES[card.readingId] || card.readingId)}</a>`);
  }

  body.innerHTML = `
    <div class="mono" style="font-size:12px;color:var(--accent);font-weight:650;margin-bottom:4px;">${escapeHtml(card.abbr)}</div>
    <h2 class="peek-title">${escapeHtml(card.titleZh)}</h2>
    <div class="peek-en">${escapeHtml(card.titleEn)}</div>

    <div class="formula-banner">${escapeHtml(card.formula || "")}</div>

    <div class="peek-sec">
      <div class="peek-sec-title">为什么诞生（核心直觉）</div>
      <p>${escapeHtml(card.intuition)}</p>
    </div>

    <div class="peek-sec">
      <div class="peek-sec-title">底层机理与架构闭环</div>
      <p>${escapeHtml(card.mechanism)}</p>
    </div>

    <div class="peek-sec">
      <div class="peek-sec-title">适用场景</div>
      <p>${escapeHtml(card.boundaries?.useWhen || "")}</p>
    </div>

    <div class="peek-sec">
      <div class="peek-sec-title">工程反模式与避坑红线</div>
      <p>${escapeHtml(card.boundaries?.pitfalls || "")}</p>
    </div>

    <div class="peek-sec">
      <div class="peek-sec-title">代表案例与开源标杆</div>
      <p>${escapeHtml(card.casesAndRepos || "")}</p>
    </div>

    ${relBtns ? `<div class="peek-sec"><div class="peek-sec-title">关联演进节点</div><div class="flywheel-links">${relBtns}</div></div>` : ""}
    ${flywheel.length ? `<div class="peek-sec"><div class="peek-sec-title">站内联动深潜</div><div class="flywheel-links">${flywheel.join("")}</div></div>` : ""}
  `;

  scrim.hidden = false;
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  body.scrollTop = 0;
}

function closePeekDrawer() {
  const drawer = document.getElementById("peek-drawer");
  const scrim = document.getElementById("peek-scrim");
  if (!drawer || !scrim) return;
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  scrim.hidden = true;
  state.peekCardId = null;
}

/* ==========================================================================
   3. Instant Search Engine & Left Persistent Knowledge Tree Rail
   ========================================================================== */

function scoreCard(card, rawQ) {
  const q = rawQ.trim().toLowerCase();
  if (!q) return 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  const idLow = card.id.toLowerCase();
  const abbrLow = (card.abbr || "").toLowerCase();
  const zhLow = (card.titleZh || "").toLowerCase();
  const enLow = (card.titleEn || "").toLowerCase();
  const aliases = (card.aliases || []).map((a) => a.toLowerCase());
  const hay = `${idLow} ${abbrLow} ${zhLow} ${enLow} ${aliases.join(" ")} ${(card.casesAndRepos || "").toLowerCase()} ${(card.intuition || "").toLowerCase()} ${(card.mechanism || "").toLowerCase()}`;

  for (const tk of tokens) {
    if (!hay.includes(tk)) return 0;
  }

  let score = 10;
  if (abbrLow === q || idLow === q || aliases.some((a) => a === q)) score += 160;
  if (zhLow === q || enLow === q) score += 150;
  if (abbrLow.startsWith(q) || aliases.some((a) => a.startsWith(q))) score += 95;
  if (zhLow.includes(q) || enLow.includes(q)) score += 75;
  if (aliases.some((a) => a.includes(q))) score += 65;
  if ((card.casesAndRepos || "").toLowerCase().includes(q)) score += 45;
  if (CORE_CARD_IDS.has(card.id)) score += 8;
  return score;
}

function queryAll(rawQ) {
  const q = rawQ.trim().toLowerCase();
  if (!q || !state.data) return [];

  const cardHits = [];
  for (const c of state.data.cards) {
    const sc = scoreCard(c, q);
    if (sc > 0) cardHits.push({ type: "card", score: sc, card: c });
  }
  cardHits.sort((a, b) => b.score - a.score);

  const ossHits = [];
  for (const row of state.data.openSourceMatrix || []) {
    const hay = `${row.repo} ${row.category} ${row.positioning} ${row.bestFor}`.toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.every((t) => hay.includes(t))) {
      const exactRepo = row.repo.toLowerCase().includes(q) ? 115 : 55;
      ossHits.push({ type: "oss", score: exactRepo, row });
    }
  }
  ossHits.sort((a, b) => b.score - a.score);

  const qaHits = [];
  for (const qa of state.data.quickQuestions || []) {
    const hay = `${qa.q} ${qa.answer}`.toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.every((t) => hay.includes(t))) {
      qaHits.push({ type: "qa", score: qa.q.toLowerCase().includes(q) ? 80 : 40, qa });
    }
  }

  return [...cardHits.slice(0, 7), ...ossHits.slice(0, 3), ...qaHits.slice(0, 2)];
}

function renderRail() {
  const guidesNav = document.getElementById("rail-guides-nav");
  const dimsNav = document.getElementById("rail-dims-nav");
  const coreBtn = document.getElementById("rail-core-dict-btn");
  const ossBtn = document.getElementById("rail-oss-btn");
  const allBtn = document.getElementById("rail-all-dict-btn");
  if (!guidesNav || !dimsNav || !state.data) return;

  guidesNav.innerHTML = GUIDES.map((g) => {
    const isActive =
      (g.id === "overview" && state.view.kind === "overview") ||
      (g.id === "timeline" && state.view.kind === "timeline") ||
      (state.view.kind === "guide" && state.view.id === g.id);
    return `
      <button type="button" class="rail-guide-link ${isActive ? "is-active" : ""}" data-nav-guide="${escapeHtml(g.id)}">
        <span class="rail-step-tag mono">${escapeHtml(g.step)}</span>
        <span>${escapeHtml(g.title)}</span>
      </button>
    `;
  }).join("");

  if (coreBtn) coreBtn.classList.toggle("is-active", state.view.kind === "dict" && state.view.tier === "core");
  if (ossBtn) {
    ossBtn.textContent = `开源 ${(state.data.openSourceMatrix || []).length}`;
    ossBtn.classList.toggle("is-active", state.view.kind === "oss");
  }
  if (allBtn) {
    allBtn.textContent = `全 ${state.data.cards.length}`;
    allBtn.classList.toggle("is-active", state.view.kind === "dict" && state.view.tier === "all" && state.view.dim === "all");
  }

  dimsNav.innerHTML = state.data.dimensions
    .map((d) => {
      const cards = state.data.cards
        .filter((c) => c.dimension === d.id)
        .sort((a, b) => String(a.milestoneDate || "").localeCompare(String(b.milestoneDate || "")));
      const isOpen = state.openDims.has(d.id) || (state.view.kind === "card" && state.cardMap.get(state.view.id)?.dimension === d.id);
      return `
        <details class="rail-dim" data-dim-id="${escapeHtml(d.id)}" ${isOpen ? "open" : ""}>
          <summary>
            <span class="rail-dim-left">
              <span class="rail-dim-code mono">${escapeHtml(d.code)}</span>
              <span>${escapeHtml(d.title)}</span>
            </span>
            <span class="rail-dim-count mono">${cards.length}</span>
          </summary>
          <div class="rail-card-list">
            ${cards
              .map((c) => {
                const active = state.view.kind === "card" && state.view.id === c.id;
                const isCore = CORE_CARD_IDS.has(c.id);
                return `
                  <button type="button" class="rail-card-btn ${active ? "is-active" : ""}" data-open-card="${escapeHtml(c.id)}">
                    <span>${escapeHtml(c.abbr)} · ${escapeHtml(c.titleZh)}</span>
                    ${isCore ? `<span class="rail-core-dot" title="必懂 16 核心基石"></span>` : ""}
                  </button>
                `;
              })
              .join("")}
          </div>
        </details>
      `;
    })
    .join("");

  dimsNav.querySelectorAll("details.rail-dim").forEach((det) => {
    det.addEventListener("toggle", () => {
      const id = det.dataset.dimId;
      if (det.open) state.openDims.add(id);
      else state.openDims.delete(id);
    });
  });
}

/* ==========================================================================
   4. View Builders (Overview + 4 Interactive Guides + OSS Matrix + Dict + Card)
   ========================================================================== */

function navigateTo(nextView, { updateHash = true } = {}) {
  state.view = nextView;
  setMobileRail(false);

  if (updateHash) {
    let hash = "#overview";
    if (nextView.kind === "timeline") hash = "#timeline";
    else if (nextView.kind === "guide") hash = `#${nextView.id}`;
    else if (nextView.kind === "oss") hash = "#oss";
    else if (nextView.kind === "dict") {
      if (nextView.tier === "core") hash = "#core";
      else if (nextView.dim && nextView.dim !== "all") hash = `#${nextView.dim}`;
      else hash = "#dictionary";
    } else if (nextView.kind === "card") {
      hash = `#${encodeURIComponent(nextView.id)}`;
    }
    if (location.hash !== hash) {
      history.pushState(null, "", hash);
    }
  }

  renderRail();
  renderStage();
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
}

function renderStage() {
  const wrap = document.getElementById("stage-content");
  if (!wrap || !state.data) return;

  const v = state.view;
  if (v.kind === "overview") {
    wrap.innerHTML = buildOverviewHtml();
    hydrateOverviewMatrix();
  } else if (v.kind === "timeline") {
    wrap.innerHTML = buildTimelineHtml(v);
  } else if (v.kind === "guide" && v.id === "guide-01") {
    wrap.innerHTML = buildGuide01Html();
    hydrateInstrument1ContextSim();
  } else if (v.kind === "guide" && v.id === "guide-02") {
    wrap.innerHTML = buildGuide02Html();
    hydrateInstrument2SkillsBench();
  } else if (v.kind === "guide" && v.id === "guide-03") {
    wrap.innerHTML = buildGuide03Html();
    hydrateInstrument3CuaSandbox();
  } else if (v.kind === "guide" && v.id === "guide-04") {
    wrap.innerHTML = buildGuide04Html();
    hydrateInstrument4HarnessSim();
  } else if (v.kind === "oss") {
    wrap.innerHTML = buildOssMatrixHtml(v.dim || "all");
  } else if (v.kind === "dict") {
    wrap.innerHTML = buildDictionaryHtml(v);
  } else if (v.kind === "card") {
    wrap.innerHTML = buildCardSheetHtml(v.id);
  }
}

/* ---------- View 0: Overview (2017->2026 × D1-D8 Matrix) ---------- */
function buildOverviewHtml() {
  const { eras, dimensions, quickQuestions, cards, openSourceMatrix } = state.data;
  const coreCards = cards.filter((c) => CORE_CARD_IDS.has(c.id));

  const eraFilterPills = [
    `<button type="button" class="scope-pill ${state.matrixFocus.type === "all" ? "is-active" : ""}" data-mtx-focus="all:all">全部坐标 (${cards.length})</button>`,
    ...eras.map(
      (e) =>
        `<button type="button" class="scope-pill ${state.matrixFocus.type === "era" && state.matrixFocus.id === e.id ? "is-active" : ""}" data-mtx-focus="era:${escapeHtml(e.id)}">${escapeHtml(e.code)}</button>`
    ),
  ].join("");

  const matrixHeaderCols = eras
    .map(
      (e) => `
      <th class="evo-era-th ${state.matrixFocus.type === "era" && state.matrixFocus.id === e.id ? "is-selected" : ""}" data-mtx-focus="era:${escapeHtml(e.id)}" title="点击高亮该代际全部突破">
        <span class="evo-era-code">${escapeHtml(e.code)}</span>
        <span class="evo-era-name">${escapeHtml(e.name)}</span>
      </th>
    `
    )
    .join("");

  const matrixRows = dimensions
    .map((d) => {
      const dimSelected = state.matrixFocus.type === "dim" && state.matrixFocus.id === d.id;
      const cells = eras
        .map((e) => {
          const cellCards = cards
            .filter((c) => c.dimension === d.id && c.era === e.id)
            .sort((a, b) => String(a.milestoneDate || "").localeCompare(String(b.milestoneDate || "")));
          const isMatch =
            state.matrixFocus.type === "all" ||
            (state.matrixFocus.type === "era" && state.matrixFocus.id === e.id) ||
            (state.matrixFocus.type === "dim" && state.matrixFocus.id === d.id);
          const cellCls =
            state.matrixFocus.type === "all"
              ? ""
              : isMatch
              ? "is-highlighted"
              : "is-dimmed";

          const chips = cellCards
            .map((c) => {
              const stCls = getStatusClass(c.status2026);
              const coreCls = CORE_CARD_IDS.has(c.id) ? "is-core-node" : "";
              return `
                <button type="button" class="evo-node-chip ${coreCls}" data-peek="${escapeHtml(c.id)}" title="${escapeHtml(c.milestoneDate || "")} · ${escapeHtml(c.titleZh)}（点击右侧抽屉速览）">
                  <span class="evo-dot ${stCls}" aria-hidden="true"></span>
                  <span class="evo-node-ym mono">${escapeHtml(c.milestoneDate || "")}</span>
                  <span>${escapeHtml(c.abbr)}</span>
                </button>
              `;
            })
            .join("");

          return `<td class="evo-cell ${cellCls}">${chips ? `<div class="evo-node-stack">${chips}</div>` : `<span class="mono" style="font-size:11px;color:rgba(148,163,184,0.3);">—</span>`}</td>`;
        })
        .join("");

      return `
        <tr>
          <th class="evo-dim-th ${dimSelected ? "is-selected" : ""}" data-mtx-focus="dim:${escapeHtml(d.id)}" title="点击追踪该能力 2017→2026 演进链">
            <span class="evo-dim-code">${escapeHtml(d.code)} · ${escapeHtml(d.group.slice(0, 2))}</span>
            <span class="evo-dim-title">${escapeHtml(d.title)}</span>
          </th>
          ${cells}
        </tr>
      `;
    })
    .join("");

  return `
    <header class="page-header">
      <h1 class="page-title">AI 演进与 Agent 能力图鉴</h1>
      <p class="page-lead">
        以 <strong>2017 → 2026 五大技术代际</strong>为横轴、<strong>八大核心工程能力（基座上下文、慢思考推理、四层记忆、MCP/Skills、Computer Use、多 Agent Harness、微沙盒与闭环评测）</strong>为纵轴的系统工程地图。点击任意节点可在右侧无损速览机理与开源实现。
      </p>
      <div class="meta-strip">
        <span class="meta-pill mono">${eras.length} 个技术代际 × ${dimensions.length} 大能力维度</span>
        <span class="meta-pill mono">${cards.length} 张精确到月原理词条</span>
        <span class="meta-pill mono">${openSourceMatrix.length} 个主流开源项目横评</span>
        <button type="button" class="quiet-btn mono" data-nav-guide="timeline">切换编年史时间轴 (2017.06→2026)</button>
        <button type="button" class="quiet-btn mono" data-open-dict="core">必懂 16 基石</button>
        <button type="button" class="quiet-btn mono" data-nav-oss="all">开源选型总表</button>
      </div>
    </header>

    <!-- Instrument 0: 2D Time × Capability Evolution Constellation -->
    <section class="lab-machine" id="evo-matrix-machine" aria-label="2017至2026 AI 能力二维演进矩阵">
      <div class="lab-machine-head">
        <div>
          <h2 class="lab-machine-title">
            <span class="scope-led" aria-hidden="true"></span>
            <span>2017 → 2026 时间 × 八大能力演进坐标仪</span>
          </h2>
          <p class="lab-machine-sub">点击上方代际或左侧维度高亮演化轨迹；点击格内节点直接在右侧抽屉查阅机理与开源仓库</p>
        </div>
        <div class="scope-pill-row" id="mtx-pill-bar">
          ${eraFilterPills}
        </div>
      </div>

      <div class="matrix-scroll">
        <table class="evo-matrix">
          <thead>
            <tr>
              <th class="evo-corner">能力维度 \\ 时间代际</th>
              ${matrixHeaderCols}
            </tr>
          </thead>
          <tbody>
            ${matrixRows}
          </tbody>
        </table>
      </div>

      <div class="scope-diagnosis" id="mtx-diagnosis">
        ${buildMatrixDiagnosisHtml()}
      </div>

      <div class="lab-machine-head" style="border-top:1px solid var(--scope-border);border-bottom:none;padding:10px 20px;">
        <div class="evo-legend-row">
          <span class="evo-legend-item"><span class="evo-dot st-active"></span> 2026 现役基石（生产标配）</span>
          <span class="evo-legend-item"><span class="evo-dot st-frontier"></span> 2026 前沿主流（快速普及）</span>
          <span class="evo-legend-item"><span class="evo-dot st-legacy"></span> 早期过渡方案（理解演进因果）</span>
          <span class="evo-legend-item"><span style="width:10px;height:10px;border-radius:3px;border:1px solid rgba(129,140,248,0.8);display:inline-block;"></span> 靛蓝描边 = 必懂 16 核心词条</span>
        </div>
      </div>
    </section>

    <!-- 4 Step-by-Step Interactive System Guides -->
    <section class="prose-section">
      <h2>四篇可交互系统仿真导读</h2>
      <p>如果不想直接啃 ${cards.length} 个零散术语，建议按下面四条工程主线顺序走一遍——每篇都配有一台实时计算的暗色系统仿真仪，亲手拨动参数看清上下文腐烂、Skills 按需加载、Computer Use 四代视野差异与多步误差累积：</p>
      <div class="guide-ledger">
        ${GUIDES.filter((g) => g.id.startsWith("guide-"))
          .map(
            (g) => `
          <button type="button" class="guide-ledger-item" data-nav-guide="${escapeHtml(g.id)}">
            <div>
              <div class="guide-ledger-top">
                <span class="guide-index-num">GUIDE ${escapeHtml(g.step)}</span>
                <span class="guide-sim-tag mono">${escapeHtml(g.simTag)}</span>
              </div>
              <div class="guide-ledger-title">${escapeHtml(g.title)}</div>
              <p class="guide-ledger-desc">${escapeHtml(g.desc)}</p>
            </div>
            <span class="guide-ledger-action">进入交互导读与仿真台</span>
          </button>
        `
          )
          .join("")}
      </div>
    </section>

    <!-- 10 High-Frequency Engineering Questions -->
    <section class="prose-section">
      <h2>高频架构选型十问速答</h2>
      <p>针对日常构建 LLM 应用与 Agent 时最容易踩坑的 10 个核心抉择，直接给出 2026 生产级工程定论与对应深潜锚点：</p>
      <div class="qa-ledger">
        ${quickQuestions
          .map(
            (item, idx) => `
          <details class="qa-item" ${idx < 2 ? "open" : ""}>
            <summary>
              <span>${escapeHtml(item.q)}</span>
              <svg class="qa-chevron" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M4 6L8 10L12 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </summary>
            <div class="qa-body">
              <div>${escapeHtml(item.answer)}</div>
              <div class="qa-links">
                ${(item.cardIds || []).map((cid) => peekBtn(cid)).join("")}
                ${
                  item.jumpView && item.jumpView !== "overview"
                    ? `<button type="button" class="quiet-btn mono" data-nav-guide="${escapeHtml(item.jumpView)}">打开对应交互仿真仪</button>`
                    : ""
                }
              </div>
            </div>
          </details>
        `
          )
          .join("")}
      </div>
    </section>

    <!-- Core 16 Must-Know List -->
    <section class="prose-section">
      <h2>必懂 16 核心基石速览</h2>
      <p>从 64 张词条中精选出的 16 个高频底座概念，横跨全部八大能力维度。点击标题进入独立全文页，或点右侧「速览」抽屉就地对照：</p>
      <div class="entry-list">
        ${coreCards.map((c) => renderEntryRowHtml(c)).join("")}
      </div>
    </section>
  `;
}

function buildMatrixDiagnosisHtml() {
  if (state.matrixFocus.type === "era") {
    const era = state.eraMap.get(state.matrixFocus.id);
    if (era) {
      return `<strong>[${escapeHtml(era.code)} · ${escapeHtml(era.name)}]</strong> 关键突破：${escapeHtml(era.breakthrough)} <br/><span style="color:#94a3b8;">已解死结：${escapeHtml(era.bottleneckSolved)} ｜ 催生下代挑战：${escapeHtml(era.nextBottleneck)}</span>`;
    }
  }
  if (state.matrixFocus.type === "dim") {
    const dim = state.dimMap.get(state.matrixFocus.id);
    if (dim) {
      return `<strong>[${escapeHtml(dim.code)} · ${escapeHtml(dim.title)}]</strong> 核心工程命题：${escapeHtml(dim.coreQuestion)} <br/><span style="color:#94a3b8;">九年演进主线：${escapeHtml(dim.summary)}</span>`;
    }
  }
  return `<strong>[全景视角 · 2017 → 2026 演进主脉络]</strong> 过去九年 AI 工程完成了三次范式跃迁：<strong>2017–2022 从序列续写到对齐对话</strong> → <strong>2023–2024 从单次问答到慢思考（Test-Time Compute）与统一工具/GUI 协议（MCP / CUA）</strong> → <strong>2025–2026 决胜模型外围 80% 的 Agentic Harness（渐进上下文、文件化记忆、微沙盒与真实环境闭环评测）</strong>。`;
}

function hydrateOverviewMatrix() {
  const machine = document.getElementById("evo-matrix-machine");
  if (!machine) return;
  machine.addEventListener("click", (e) => {
    const focusEl = e.target.closest("[data-mtx-focus]");
    if (!focusEl) return;
    const [type, id] = focusEl.dataset.mtxFocus.split(":");
    if (state.matrixFocus.type === type && state.matrixFocus.id === id && type !== "all") {
      state.matrixFocus = { type: "all", id: "all" };
    } else {
      state.matrixFocus = { type, id };
    }
    renderStage();
  });
}

/* ---------- View 1: Guide 01 (Context Window Budget & Slow Thinking) ---------- */
function buildGuide01Html() {
  return `
    <header class="page-header">
      <h1 class="page-title">基座上下文预算、前缀缓存跳崖与慢思考推理</h1>
      <p class="page-lead">
        现代大模型宣称支持 200K 甚至 1M 上下文窗口，绝不意味着你可以把几十个 MCP 工具定义、未经裁剪的检索碎片和上百轮脏日志一股脑倒进去。理解 ${peekBtn("kv-cache-gqa-mla", "KV Cache 显存墙")}、${peekBtn("prompt-prefix-caching", "Prefix Cache 缓存复用")}、${peekBtn("context-rot", "Context Rot 上下文腐烂")} 与 ${peekBtn("test-time-compute", "推理时计算预算")}，是一切高性能 AI 系统的起点。
      </p>
    </header>

    <!-- Instrument 1: Live 200K Context Budget & Context Rot Simulator -->
    <section class="lab-machine" id="ctx-sim-machine" aria-label="200K 上下文预算与 Context Rot 实时仿真仪">
      <div class="lab-machine-head">
        <div>
          <h2 class="lab-machine-title">
            <span class="scope-led" aria-hidden="true"></span>
            <span>200K 上下文内存账本与注意力衰减（Context Rot）仿真仪</span>
          </h2>
          <p class="lab-machine-sub">拨动滑块或切换预设，观察工具膨胀与动态前缀污染如何击穿召回率与首字延迟（TTFT）</p>
        </div>
        <div class="scope-pill-row">
          <button type="button" class="scope-pill" data-ctx-preset="bloated">反模式：臃肿全塞</button>
          <button type="button" class="scope-pill is-active" data-ctx-preset="best2026">2026 渐进式最佳实践</button>
          <button type="button" class="scope-pill" data-ctx-preset="deepthink">慢思考架构攻坚</button>
        </div>
      </div>

      <div class="lab-viewport">
        <svg id="ctx-sim-svg" class="lab-svg" viewBox="0 0 880 278" role="img" aria-label="200K 上下文分布条与 U 型位置召回率曲线"></svg>
      </div>

      <div class="telemetry-strip">
        <div class="telemetry-cell">
          <div class="telemetry-label">上下文总占用 / 200K</div>
          <div class="telemetry-val" id="ctx-out-used">--</div>
          <div class="telemetry-hint" id="ctx-out-used-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">中段规则有效召回率</div>
          <div class="telemetry-val" id="ctx-out-recall">--</div>
          <div class="telemetry-hint" id="ctx-out-recall-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">前缀缓存 & 首字延迟 TTFT</div>
          <div class="telemetry-val" id="ctx-out-ttft">--</div>
          <div class="telemetry-hint" id="ctx-out-ttft-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">单轮输入+思考相对账单</div>
          <div class="telemetry-val" id="ctx-out-cost">--</div>
          <div class="telemetry-hint" id="ctx-out-cost-hint">--</div>
        </div>
      </div>

      <div class="control-deck">
        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>急切常驻工具 Schema 数量（Eager MCP Tools）</span>
            <span class="ctrl-val" id="ctx-lbl-tools">8 个 (~5.6K)</span>
          </span>
          <input id="ctx-sl-tools" class="ctrl-slider" type="range" min="0" max="80" step="2" value="8" />
        </label>

        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>注入文档 / 代码切片总量（RAG / Files）</span>
            <span class="ctrl-val" id="ctx-lbl-rag">12K Tokens</span>
          </span>
          <input id="ctx-sl-rag" class="ctrl-slider" type="range" min="2" max="80" step="2" value="12" />
        </label>

        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>累积历史对话与原始工具返回日志</span>
            <span class="ctrl-val" id="ctx-lbl-hist">14K Tokens</span>
          </span>
          <input id="ctx-sl-hist" class="ctrl-slider" type="range" min="2" max="90" step="2" value="14" />
        </label>

        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>推理时慢思考预算（Thinking Budget）</span>
            <span class="ctrl-val" id="ctx-lbl-think">4K Tokens</span>
          </span>
          <input id="ctx-sl-think" class="ctrl-slider" type="range" min="0" max="32" step="2" value="4" />
        </label>

        <div class="ctrl-toggle-row">
          <label class="ctrl-checkbox-label">
            <input id="ctx-chk-bust" type="checkbox" />
            <span>模拟反模式：在 System Prompt 头部拼入动态每秒时间戳或在多轮对话早期混入未隔离巨图（击穿 Prefix Cache）</span>
          </label>
        </div>
      </div>

      <div class="scope-diagnosis" id="ctx-diagnosis"></div>
    </section>

    <section class="prose-section">
      <h2>一、从 Self-Attention 到百万窗口的三道物理墙</h2>
      <p>
        2017 年 ${peekBtn("self-attention", "Self-Attention 自注意力机制")} 用全局并行矩阵乘法淘汰了按步串行的 RNN，但原版注意力复杂度随序列长度呈 $O(N^2)$ 增长。为了让模型既能看懂十万字代码仓、又不至于在推理时显存爆炸，现代基座引擎依次攻克了三层硬件与算法瓶颈：
      </p>
      <ul class="prose-list">
        <li><strong>位置外推墙</strong>：${peekBtn("rope-long-context", "RoPE 旋转位置编码")} 在复平面用相对旋转角表达词距，配合 NTK-Aware / YaRN 高低频分治插值，让短窗口预训练模型平滑扩窗至 128K–1M。</li>
        <li><strong>HBM 显存容量与带宽墙</strong>：逐词解码（Decode）阶段卡在显存带宽而非算力。模型架构侧用 ${peekBtn("kv-cache-gqa-mla", "GQA 与 DeepSeek MLA 潜空间压缩")} 将 KV Cache 体积砍掉 75%~93%，结合 ${peekBtn("moe-sparse-scaling", "MoE 混合专家稀疏激活")} 在百亿激活参数下容纳六千亿总知识；推理引擎侧靠 ${peekBtn("flash-paged-attention", "FlashAttention SRAM 分块与 vLLM PagedAttention")} 消灭显存碎片，再叠加 ${peekBtn("quantization-speculative", "FP8 / AWQ 量化与投机采样（Speculative Decoding）")} 将吐字速度无损翻倍。</li>
        <li><strong>注意力信噪比墙（最易被业务开发者忽视）</strong>：即便显存装得下 200K，Softmax 分母里的数万个无关噪声 Token 依然会摊薄关键约束的注意力权重，形成首尾清楚、中间塌陷的 U 型遗忘曲线——即 ${peekBtn("context-rot", "Context Rot 上下文腐烂")}。<strong>上下文窗口是宝贵的 CPU L1 缓存，绝不是垃圾桶。</strong></li>
      </ul>

      <div class="insight-note">
        <div class="insight-note-head">工程铁律：死守静态前缀，拿满 90% Prefix Cache 折扣与毫秒级首字响应</div>
        <p>
          现代推理引擎（SGLang RadixAttention / vLLM Automatic Prefix Caching / 各大商业 API）会把前缀完全一致的 KV 张量直接驻留缓存。只要你把<strong>固定系统指令 + 稳定工具目录</strong>放在最前面，把每轮变化的<strong>动态时间、检索结果与用户提问</strong>严格追加在尾部，多轮 Agent 循环的 Prefill 延迟与输入费用可直降 75%~90%。反之，在 System Prompt 第一行写 <code>Current time: 14:32:07</code> 会导致每一轮从第 10 个 Token 起全量重算！
        </p>
      </div>
    </section>

    <section class="prose-section">
      <h2>二、推理范式跃迁：从 Scaling Laws 涌现、CoT 到 RLVR / GRPO 慢思考</h2>
      <p>
        2020 年 ${peekBtn("icl-scaling-laws", "Scaling Laws 幂律与 GPT-3 上下文学习（ICL）")} 首次证明预训练规模跨越临界点即可免微调学会新任务；2022 年人们发现加一句“Let's think step by step”就能激发 ${peekBtn("cot-prompting", "CoT 思维链")}，配合 ${peekBtn("sft-rlhf-dpo", "SFT 与 RLHF/DPO 对齐")} 造就了第一代对话大模型；2023–2024 年又探索了外部 ${peekBtn("tot-mcts-search", "ToT 思维树搜索")} 与打破人类自然语料枯竭墙的 ${peekBtn("synthetic-data-rlaif", "验证器拒绝采样合成数据飞轮（Synthetic Data & RLAIF）")}。
      </p>
      <p>
        真正的代际质变发生在 2024–2025 年：OpenAI o1 与 DeepSeek-R1 证明了 ${peekBtn("test-time-compute", "Test-Time Compute 推理时计算缩放")} 与 ${peekBtn("rlvr-grpo", "RLVR 可验证奖励强化学习 + GRPO")}。不再强迫模型模仿人类手写的固定解题模板，而是直接用<strong>编译器通过率、单元测试真值、数学符号验算结果</strong>作为客观奖励信号，在群体采样相对优势（无需庞大 Critic 价值网络）驱动下，模型自主涌现出了<strong>假设检验、发现矛盾、推翻重来（Backtracking）</strong>的内化慢思考能力。
      </p>
      <p>
        在 2026 生产落地中，慢思考绝非无脑全开，而是演进为两套标准架构动作：① ${peekBtn("plan-and-act", "Plan-and-Act 规划与执行解耦")}（先在只读态深度推理对齐蓝图，再切换高吞吐执行态批量改码验证）；② ${peekBtn("model-routing-distill", "快慢模型分层路由与蒸馏")}（90% 确定性解析与子查询走毫秒级轻量模型，仅将 10% 多约束难例路由给高思考预算推理模型）。
      </p>
    </section>

    ${buildOssSubtableHtml(["d1", "d2"], "基座推理与强化学习后训练开源标杆（D1–D2）")}

    <div class="guide-pager">
      <button type="button" class="pager-btn" data-nav-guide="overview">返回 2017→2026 演进全景星图</button>
      <button type="button" class="pager-btn" data-nav-guide="guide-02">下一篇：四层记忆架构、MCP 总线与 Skills 渐进披露</button>
    </div>
  `;
}

function hydrateInstrument1ContextSim() {
  const slTools = document.getElementById("ctx-sl-tools");
  const slRag = document.getElementById("ctx-sl-rag");
  const slHist = document.getElementById("ctx-sl-hist");
  const slThink = document.getElementById("ctx-sl-think");
  const chkBust = document.getElementById("ctx-chk-bust");
  const svg = document.getElementById("ctx-sim-svg");
  const machine = document.getElementById("ctx-sim-machine");
  if (!slTools || !svg || !machine) return;

  const PRESETS = {
    bloated: { tools: 56, rag: 44, hist: 62, think: 4, bust: true },
    best2026: { tools: 8, rag: 12, hist: 14, think: 4, bust: false },
    deepthink: { tools: 6, rag: 16, hist: 10, think: 28, bust: false },
  };

  function update() {
    const toolsCount = Number(slTools.value);
    const ragK = Number(slRag.value);
    const histK = Number(slHist.value);
    const thinkK = Number(slThink.value);
    const busted = chkBust.checked;

    const sysK = 3.2; // Base system prompt + skill YAML catalog
    const toolsK = +(toolsCount * 0.72).toFixed(1);
    const totalK = +(sysK + toolsK + ragK + histK + thinkK).toFixed(1);
    const capK = 200;
    const pct = Math.min(100, (totalK / capK) * 100);

    document.getElementById("ctx-lbl-tools").textContent = `${toolsCount} 个 (~${toolsK}K)`;
    document.getElementById("ctx-lbl-rag").textContent = `${ragK}K Tokens`;
    document.getElementById("ctx-lbl-hist").textContent = `${histK}K Tokens`;
    document.getElementById("ctx-lbl-think").textContent = thinkK === 0 ? "0K (直觉直出)" : `${thinkK}K Tokens`;

    // Noise pressure & Middle-window Recall computation
    const noiseK = Math.max(0, toolsK - 6) * 1.25 + Math.max(0, ragK - 14) * 0.85 + Math.max(0, histK - 16) * 0.9;
    const thinkBoost = Math.min(7, thinkK * 0.24);
    const midRecall = Math.max(36, Math.min(96, Math.round(94 - noiseK * 0.39 + thinkBoost * 0.45)));
    const toolAcc = Math.max(54, Math.min(98, Math.round(97 - Math.max(0, toolsCount - 10) * 0.48)));

    // Prefix Cache Hit & TTFT computation
    const stablePrefixK = sysK + toolsK + histK * 0.68;
    const inputK = sysK + toolsK + ragK + histK;
    const cacheHitPct = busted ? 0 : Math.min(90, Math.round((stablePrefixK / Math.max(1, inputK)) * 100));
    const uncachedInputK = inputK * (1 - cacheHitPct / 100);
    const prefillSec = 0.28 + uncachedInputK * 0.036 + (inputK - uncachedInputK) * 0.004;
    const thinkSec = thinkK * 0.19;
    const ttftSec = +(prefillSec + thinkSec).toFixed(1);

    // Relative cost index (1.0x = clean 2026 baseline)
    const effectiveInputBillableK = uncachedInputK + (inputK - uncachedInputK) * 0.1 + thinkK * 3.2;
    const costRatio = +(effectiveInputBillableK / 23.5).toFixed(1);

    const elUsed = document.getElementById("ctx-out-used");
    elUsed.textContent = `${totalK}K / 200K`;
    elUsed.className = `telemetry-val ${totalK > 180 ? "is-err" : totalK > 115 ? "is-warn" : "is-ok"}`;
    document.getElementById("ctx-out-used-hint").textContent =
      totalK > 200
        ? `已超载 ${(totalK - 200).toFixed(1)}K！触发强制截断或报错`
        : `空闲余量 ${(200 - totalK).toFixed(1)}K · 工具选准率 ~${toolAcc}%`;

    const elRecall = document.getElementById("ctx-out-recall");
    elRecall.textContent = `${midRecall}%`;
    elRecall.className = `telemetry-val ${midRecall >= 84 ? "is-ok" : midRecall >= 68 ? "is-warn" : "is-err"}`;
    document.getElementById("ctx-out-recall-hint").textContent =
      midRecall >= 84 ? "注意力高信噪比，中段约束稳固" : midRecall >= 68 ? "出现轻度中间迷失，建议压缩历史" : "严重 Context Rot！中段规则大面积遗忘";

    const elTtft = document.getElementById("ctx-out-ttft");
    elTtft.textContent = `${ttftSec}s (缓存 ${cacheHitPct}%)`;
    elTtft.className = `telemetry-val ${busted || ttftSec > 8 ? "is-err" : ttftSec > 4.5 ? "is-warn" : "is-cyan"}`;
    document.getElementById("ctx-out-ttft-hint").textContent = busted
      ? "动态前缀击穿缓存！每轮全量重算 Prefill"
      : thinkK >= 16
      ? `Prefill ${prefillSec.toFixed(1)}s + 慢思考推演 ${thinkSec.toFixed(1)}s`
      : `静态前缀复用命中，Prefill 仅 ${prefillSec.toFixed(1)}s`;

    const elCost = document.getElementById("ctx-out-cost");
    elCost.textContent = `${costRatio}x 基准`;
    elCost.className = `telemetry-val ${costRatio > 4.2 ? "is-err" : costRatio > 2.4 ? "is-warn" : "is-ok"}`;
    document.getElementById("ctx-out-cost-hint").textContent = `折算计费权重 ~${effectiveInputBillableK.toFixed(0)}K 等效单元`;

    // Diagnosis message
    const diag = [];
    if (toolsCount > 24) {
      diag.push(`当前急切挂载了 ${toolsCount} 个工具（吃掉 ${toolsK}K Token），工具选择准确率跌至 ~${toolAcc}%——应改用 Skills 渐进披露或 MCP Lazy Loading 将常驻目录压回 10 个以内。`);
    }
    if (busted) {
      diag.push(`检测到 System Prompt 头部动态变量污染，Prefix Cache 命中率归零，首字等待与输入账单飙升！请把时间戳移至末尾 User Message，巨图委托给独立子智能体。`);
    }
    if (histK > 40 || ragK > 36) {
      diag.push(`长对话与粗切检索堆积导致中段召回率跌至 ${midRecall}%（Lost-in-the-Middle），建议触发 /compact 摘要压缩并将大工具输出 Spill-to-Disk 按需切片读取。`);
    }
    if (!diag.length) {
      diag.push(
        thinkK >= 16
          ? `当前处于高信噪比慢思考配置：干净的 ${inputK.toFixed(1)}K 输入配合 ${thinkK}K 推理预算，非常适合复杂架构设计与多文件根因定位。`
          : `当前上下文极其健康：静态前缀命中 ${cacheHitPct}% 缓存，中段规则召回率高达 ${midRecall}%，兼顾亚秒级 Prefill 与高指令遵循度。`
      );
    }
    document.getElementById("ctx-diagnosis").innerHTML = `<strong>系统遥测诊断：</strong>${escapeHtml(diag.join(" "))}`;

    // Render SVG (Top: 200K Segmented Bar; Bottom: U-Shaped Positional Recall Curve)
    const barX = 42;
    const barW = 796;
    const scale = barW / Math.max(200, totalK);
    const segments = [
      { label: "系统&目录", k: sysK, color: "#818cf8" },
      { label: "急切工具Schema", k: toolsK, color: toolsCount > 24 ? "#fb7185" : "#38bdf8" },
      { label: "检索/文件片段", k: ragK, color: "#34d399" },
      { label: "历史&工具日志", k: histK, color: histK > 42 ? "#fbbf24" : "#60a5fa" },
      { label: "慢思考预算", k: thinkK, color: "#c084fc" },
    ];

    let curX = barX;
    const segRects = segments
      .filter((s) => s.k > 0)
      .map((s) => {
        const w = Math.max(3, s.k * scale);
        const rx = curX;
        curX += w;
        return `
          <rect x="${rx.toFixed(1)}" y="34" width="${w.toFixed(1)}" height="28" fill="${s.color}" opacity="0.9" />
          ${
            w > 64
              ? `<text x="${(rx + w / 2).toFixed(1)}" y="52" text-anchor="middle" fill="#08101d" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">${s.label} ${s.k}K</text>`
              : ""
          }
        `;
      })
      .join("");

    const limitX = barX + 200 * scale;

    // U-shaped curve across normalized window [0..1]
    const chartX = 64;
    const chartW = 752;
    const chartTop = 114;
    const chartH = 124;
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40; // 0 = prompt head, 0.5 = middle valley, 1 = recent tail
      const dip = Math.sin(Math.PI * u) ** 1.35;
      const headTailAnchor = 97 - Math.max(0, totalK - 160) * 0.12;
      const valley = midRecall;
      const recallAtU = headTailAnchor - (headTailAnchor - valley) * dip;
      const px = chartX + u * chartW;
      const py = chartTop + chartH - ((recallAtU - 30) / 70) * chartH;
      pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
    const valleyY = chartTop + chartH - ((midRecall - 30) / 70) * chartH;
    const curveColor = midRecall >= 84 ? "#34d399" : midRecall >= 68 ? "#fbbf24" : "#fb7185";

    svg.innerHTML = `
      <text x="${barX}" y="22" fill="#cbd5e1" font-size="12" font-weight="600">200K 上下文物理内存分配条（已用 ${totalK}K · ${pct.toFixed(0)}%）</text>
      <rect x="${barX}" y="34" width="${barW}" height="28" rx="6" fill="#172135" stroke="rgba(148,163,184,0.3)" />
      <g clip-path="inset(0 round 6px)">${segRects}</g>
      ${
        totalK > 200
          ? `<line x1="${limitX.toFixed(1)}" y1="28" x2="${limitX.toFixed(1)}" y2="70" stroke="#fb7185" stroke-width="2" stroke-dasharray="4 3" />
             <text x="${(limitX - 6).toFixed(1)}" y="78" text-anchor="end" fill="#fb7185" font-size="11" font-family="JetBrains Mono, monospace">200K 硬上限截断线</text>`
          : ""
      }
      <g transform="translate(${barX}, 78)">
        ${segments
          .map(
            (s, idx) => `
          <rect x="${idx * 158}" y="0" width="9" height="9" rx="2" fill="${s.color}" />
          <text x="${idx * 158 + 14}" y="8.5" fill="#94a3b8" font-size="11" font-family="JetBrains Mono, monospace">${s.label}: ${s.k}K</text>
        `
          )
          .join("")}
      </g>

      <!-- U-shaped Positional Recall Chart -->
      <text x="${chartX}" y="106" fill="#cbd5e1" font-size="12" font-weight="600">窗口不同位置的指令与事实有效召回率曲线（U 型 Lost-in-the-Middle 效应）</text>
      <line x1="${chartX}" y1="${chartTop}" x2="${chartX + chartW}" y2="${chartTop}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 3" />
      <line x1="${chartX}" y1="${chartTop + chartH / 2}" x2="${chartX + chartW}" y2="${chartTop + chartH / 2}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 3" />
      <line x1="${chartX}" y1="${chartTop + chartH}" x2="${chartX + chartW}" y2="${chartTop + chartH}" stroke="rgba(148,163,184,0.32)" />
      <text x="${chartX - 8}" y="${chartTop + 4}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-family="JetBrains Mono, monospace">100%</text>
      <text x="${chartX - 8}" y="${chartTop + chartH / 2 + 4}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-family="JetBrains Mono, monospace">65%</text>
      <text x="${chartX - 8}" y="${chartTop + chartH + 4}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-family="JetBrains Mono, monospace">30%</text>

      <polyline fill="none" stroke="${curveColor}" stroke-width="3" stroke-linecap="round" points="${pts.join(" ")}" />
      <circle cx="${chartX + chartW * 0.5}" cy="${valleyY.toFixed(1)}" r="5.5" fill="${curveColor}" />
      <text x="${chartX + chartW * 0.5}" y="${(valleyY - 10).toFixed(1)}" text-anchor="middle" fill="${curveColor}" font-size="11.5" font-weight="700" font-family="JetBrains Mono, monospace">中段波谷召回率: ${midRecall}%</text>

      <text x="${chartX}" y="258" fill="#94a3b8" font-size="11">Prompt 头部（System 指令锚点）</text>
      <text x="${chartX + chartW * 0.5}" y="258" text-anchor="middle" fill="#94a3b8" font-size="11">中段夹心区（大段工具 Schema / 历史检索最易失忆区）</text>
      <text x="${chartX + chartW}" y="258" text-anchor="end" fill="#94a3b8" font-size="11">Prompt 尾部（最新提问近因区）</text>
    `;
  }

  [slTools, slRag, slHist, slThink, chkBust].forEach((el) => el.addEventListener("input", update));
  machine.querySelectorAll("[data-ctx-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.ctxPreset];
      if (!p) return;
      machine.querySelectorAll("[data-ctx-preset]").forEach((b) => b.classList.toggle("is-active", b === btn));
      slTools.value = String(p.tools);
      slRag.value = String(p.rag);
      slHist.value = String(p.hist);
      slThink.value = String(p.think);
      chkBust.checked = p.bust;
      update();
    });
  });

  update();
}

/* ---------- View 2: Guide 02 (Memory Architecture, MCP & Skills) ---------- */
function buildGuide02Html() {
  return `
    <header class="page-header">
      <h1 class="page-title">四层记忆架构、LLM Wiki、MCP 总线与 Skills 渐进加载</h1>
      <p class="page-lead">
        大模型本身是无状态的冻结权重函数。要让它既拥有长期持续演进的领域知识（记忆能力），又能精确调用成百上千种外部系统而不撑爆上下文（工具与技能），2025–2026 工程界收敛出了<strong>「四层记忆 + 编译式 Wiki」</strong>与<strong>「底层 MCP/CLI 连通手脚 + 上层 Skills 渐进披露 SOP」</strong>的双支柱架构。
      </p>
    </header>

    <!-- Instrument 2: Skills 3-Stage Progressive Disclosure vs Eager MCP Cutaway -->
    <section class="lab-machine" id="mem-tool-machine" aria-label="Skills 三级渐进披露与 MCP 懒加载交互解剖仪">
      <div class="lab-machine-head">
        <div>
          <h2 class="lab-machine-title">
            <span class="scope-led" aria-hidden="true"></span>
            <span>Skills 三级渐进式披露 vs 全量 Eager MCP 内存解剖仪</span>
          </h2>
          <p class="lab-machine-sub">点击下方四个状态，对比拥有 40 项专业技能与 60 个外部工具时，上下文常驻开销与工具选准率的量级差异</p>
        </div>
        <div class="scope-pill-row">
          <button type="button" class="scope-pill is-active" data-skill-stage="s1">L1 启动常驻目录</button>
          <button type="button" class="scope-pill" data-skill-stage="s2">L2 命中加载 SKILL.md</button>
          <button type="button" class="scope-pill" data-skill-stage="s3">L3 脚本与懒加载 MCP</button>
          <button type="button" class="scope-pill" data-skill-stage="bloat">反模式：60 个急切 MCP</button>
        </div>
      </div>

      <div class="lab-viewport">
        <svg id="skill-bench-svg" class="lab-svg" viewBox="0 0 880 242" role="img" aria-label="Skills 三级渐进加载流水线图解"></svg>
      </div>

      <div class="telemetry-strip">
        <div class="telemetry-cell">
          <div class="telemetry-label">当前挂载工具/技能开销</div>
          <div class="telemetry-val" id="sk-out-tokens">--</div>
          <div class="telemetry-hint" id="sk-out-tokens-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">工具/动作首次选准率</div>
          <div class="telemetry-val" id="sk-out-acc">--</div>
          <div class="telemetry-hint" id="sk-out-acc-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">可扩展技能库上限</div>
          <div class="telemetry-val" id="sk-out-scale">--</div>
          <div class="telemetry-hint" id="sk-out-scale-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">职责边界定位</div>
          <div class="telemetry-val is-cyan" id="sk-out-role">--</div>
          <div class="telemetry-hint" id="sk-out-role-hint">--</div>
        </div>
      </div>

      <div class="scope-diagnosis" id="sk-diagnosis"></div>
    </section>

    <section class="prose-section">
      <h2>一、记忆能力演进：从粗暴切片 RAG 到「四层记忆 + 编译式 LLM Wiki」</h2>
      <p>
        自 2018–2019 年 ${peekBtn("pretrain-dense-embedding", "BERT 与稠密语义向量（Dense Embedding）")} 开启连续几何空间语义召回后，2023 年几乎所有团队都在搭 ${peekBtn("naive-vector-rag", "朴素固定窗口向量 RAG")}：把 PDF 按 500 字硬切塞进向量库，提问时捞 Top-5 切片。结果一遇上<strong>跨文档多跳追问</strong>、<strong>新架构文档废止旧配置</strong>或<strong>代码库全局调用链</strong>，碎块检索就频繁断章取义。随后三年记忆与检索分化出了三条清晰互补的技术路线：
      </p>
      <ul class="prose-list">
        <li><strong>大规模独立原文档案 → 升级混合检索与图谱</strong>：面对百万级客服工单、合同池与法规原文，采用 ${peekBtn("hybrid-rag-rerank", "Hybrid RAG（BM25 关键词 + 稠密向量 + Cross-Encoder 重排）")} 保住精确专有名词；面对跨多篇报告的关系推理，引入 ${peekBtn("graph-rag", "GraphRAG / LightRAG / 时序图谱 Graphiti")} 显式维护实体边与事实生效起止时间。</li>
        <li><strong>高密度演进型知识库与项目大脑 → 编译式 ${peekBtn("karpathy-llm-wiki", "Karpathy LLM Wiki 与文件即记忆")}</strong>：面对几百至几千篇持续迭代的个人知识库（如 Obsidian）或工程架构规约（<code>CLAUDE.md</code> / <code>AGENTS.md</code>），不再依赖打碎后的模糊余弦相似度，而是让 Agent 在后台直接把新资料<strong>编译综合成带目录树（<code>index.md</code>）和显式双链的交叉引用 Markdown 网络</strong>；查代码仓则直接采用 ${peekBtn("agentic-search-rag", "Agentic Search（ripgrep + AST 符号大纲）")} 按需精确深挖。</li>
        <li><strong>跨会话长周期智能体 → ${peekBtn("four-layer-memory", "Agent 四层记忆架构")} + ${peekBtn("salience-dreaming", "显著性门控与离线 Dreaming")}</strong>：将记忆严格解耦为 <strong>Working（当前上下文工作台，满载时用 ${peekBtn("context-compaction", "主动压缩 Compaction")} 瘦身）</strong>、<strong>Episodic（带时间戳的历史踩坑与决策事件簿）</strong>、<strong>Semantic（结构化用户偏好与项目事实 Wiki）</strong> 与 <strong>Procedural（沉淀为 Skills 的可复用操作肌肉记忆）</strong>。写入时先过显著性门控防垃圾堆积，闲时通过离线睡眠整合（Dreaming）自动合并同义记录、消解新旧冲突。</li>
      </ul>
    </section>

    <section class="prose-section">
      <h2>二、Tool Call → MCP → Skills → CodeAct：工具交互的四次进化</h2>
      <p>
        大模型是如何一步步长出可靠手脚的？沿着时间轴看，每一次新协议的诞生都精准命中了上一代的工程痛点：
      </p>
      <ul class="prose-list">
        <li><strong>第一阶段（2022–2023）：从正则解析到约束解码</strong> —— ${peekBtn("react-loop", "ReAct 推理行动闭环")} 奠定了「思考—调工具—看结果」的主循环；随后 ${peekBtn("function-calling-json", "原生 Tool Calling 与约束解码（CFG）")} 在采样层硬屏蔽非法 Token，终结了 JSON 少括号崩解析器的噩梦；2024 年 ${peekBtn("parallel-tool-batching", "并行批量工具调用")} 允许单轮同时发出 8 个独立读写请求，把串行等待折叠为 1 次往返。</li>
        <li><strong>第二阶段（2024.11）：${peekBtn("mcp-protocol", "MCP 模型上下文协议")} 统一 N×M 生态，却引爆 ${peekBtn("mcp-bloat-lazy", "Schema 膨胀危机")}</strong> —— MCP 让数据库、云平台、浏览器只需写一次 Server 就能接入所有客户端。但当开发者一口气挂载十几个 MCP Server（上百个工具 JSON Schema 动辄 45K Token）时，不仅每轮白烧巨额上下文，模型还经常在相似工具间张冠李戴。这直接催生了<strong>动态工具搜索与懒加载（Lazy Tool Hydration）</strong>。</li>
        <li><strong>第三阶段（2025–2026）：${peekBtn("agent-skills", "Agent Skills 三级渐进披露")} 与 ${peekBtn("codeact-codemode", "CodeAct / Code Mode")}</strong> —— <strong>MCP 提供“连通外部世界的手脚接口”，Skills 提供“把工具用对的领域 SOP 与辅助脚本”</strong>。当一次任务需要连续串联 15 次碎 API 调用并过滤中间结果时，<strong>CodeAct（如 Cloudflare Code Mode）</strong>干脆让模型在安全沙盒里直接写一段 20 行 TypeScript/Python 循环一次性跑完，省去十几次上下文往返！同时，遵循 ${peekBtn("aci-poka-yoke", "ACI 防呆设计原则")} 打磨工具参数与自愈报错提示，往往比盲目换更贵模型提分更猛。</li>
      </ul>
    </section>

    ${buildOssSubtableHtml(["d3", "d4"], "记忆框架、知识引擎与 MCP/Skills 开源选型矩阵（D3–D4）")}

    <div class="guide-pager">
      <button type="button" class="pager-btn" data-nav-guide="guide-01">上一篇：基座上下文预算与慢思考推理</button>
      <button type="button" class="pager-btn" data-nav-guide="guide-03">下一篇：Computer Use 四代环境交互对比沙盒</button>
    </div>
  `;
}

function hydrateInstrument2SkillsBench() {
  const machine = document.getElementById("mem-tool-machine");
  const svg = document.getElementById("skill-bench-svg");
  if (!machine || !svg) return;

  const STAGES = {
    s1: {
      tokens: "1.6K Tokens",
      tokensCls: "is-ok",
      tokensHint: "40 个 Skill 仅挂载一行 name + description (~40 tok/个)",
      acc: "97%",
      accCls: "is-ok",
      accHint: "意图路由目录极度清爽，几乎零误触",
      scale: "100+ 技能包",
      scaleHint: "即使安装上百个领域技能也不挤占推理工作区",
      role: "L1 索引路由层",
      roleHint: "判断当前用户请求是否命中某项专业规范",
      diag: "阶段 L1（启动常驻态）：会话刚启动时，系统绝不把冗长的部署手册或几十个 MCP 详细参数塞入上下文，仅驻留极轻量的一行触发摘要。此时 99% 的 200K 窗口完全留给你的真实代码与问题。",
      activeIdx: 0,
    },
    s2: {
      tokens: "3.4K Tokens",
      tokensCls: "is-ok",
      tokensHint: "基础目录 1.6K + 按需注入 1 份目标 SKILL.md (1.8K)",
      acc: "96%",
      accCls: "is-ok",
      accHint: "模型只聚焦当前激活的唯一领域 SOP 与红线约束",
      scale: "按需单点激活",
      scaleHint: "其余 39 个无关技能保持折叠零展开",
      role: "L2 领域 SOP 层",
      roleHint: "注入决策树、架构红线、标准校验步骤",
      diag: "阶段 L2（任务命中激活）：当用户提到“部署 Cloudflare Worker”或“处理复杂表格”时，Agent 自动调用 read_file 加载对应的 SKILL.md 正文（约 1.8K Token），立刻获得专家级操作步骤与避坑铁律。",
      activeIdx: 1,
    },
    s3: {
      tokens: "4.1K Tokens",
      tokensCls: "is-cyan",
      tokensHint: "仅按需水合 2 个目标 Lazy MCP 工具 Schema (+0.7K)",
      acc: "95%",
      accCls: "is-ok",
      accHint: "确定性脚本落盘跑重活，仅向模型回传百字校验摘要",
      scale: "无限外部脚本",
      scaleHint: "scripts/*.py 在子进程执行，源码零占用上下文",
      role: "L3 执行与懒加载",
      roleHint: "Skills 指挥 SOP + Lazy MCP/CLI 精准落地",
      diag: "阶段 L3（精准执行下钻）：SKILL.md 指引 Agent 直接在终端调用配套确定性校验脚本（源码完全不进上下文！）并仅对本次要用的 1~2 个 Lazy MCP 工具加载 JSON Schema——相较全量急切挂载省下 90%+ Token！",
      activeIdx: 2,
    },
    bloat: {
      tokens: "44.8K Tokens",
      tokensCls: "is-err",
      tokensHint: "60 个急切 MCP 工具完整 JSON Schema 每轮强制重发！",
      acc: "67%",
      accCls: "is-err",
      accHint: "十几个名称相近的 search/list/update 工具引发严重混淆",
      scale: ">30 工具即劣化",
      scaleHint: "还没开始干活已被吃掉近 1/4 窗口与大量注意力",
      role: "全量急切反模式",
      roleHint: "把所有说明书同时摊在桌面上导致认知过载",
      diag: "反模式警告（Eager Schema Bloat）：一次性常驻 60 个 MCP 工具定义会直接吃掉 ~44.8K Token！模型在高度相似的参数签名间频繁选错工具或漏填字段，且一旦工具列表动态变动还会瞬间作废全部 Prefix Cache。",
      activeIdx: 3,
    },
  };

  function render(key) {
    const st = STAGES[key] || STAGES.s1;
    const tEl = document.getElementById("sk-out-tokens");
    tEl.textContent = st.tokens;
    tEl.className = `telemetry-val ${st.tokensCls}`;
    document.getElementById("sk-out-tokens-hint").textContent = st.tokensHint;

    const aEl = document.getElementById("sk-out-acc");
    aEl.textContent = st.acc;
    aEl.className = `telemetry-val ${st.accCls}`;
    document.getElementById("sk-out-acc-hint").textContent = st.accHint;

    document.getElementById("sk-out-scale").textContent = st.scale;
    document.getElementById("sk-out-scale-hint").textContent = st.scaleHint;
    document.getElementById("sk-out-role").textContent = st.role;
    document.getElementById("sk-out-role-hint").textContent = st.roleHint;
    document.getElementById("sk-diagnosis").innerHTML = `<strong>架构解剖说明：</strong>${escapeHtml(st.diag)}`;

    if (key === "bloat") {
      svg.innerHTML = `
        <rect x="36" y="26" width="808" height="190" rx="12" fill="rgba(251,113,133,0.08)" stroke="#fb7185" stroke-width="1.5" />
        <text x="60" y="56" fill="#fb7185" font-size="13.5" font-weight="700">反模式：启动即塞入 60 个完整 MCP JSON Schema（~44,800 Tokens 常驻污染）</text>
        ${Array.from({ length: 18 })
          .map((_, i) => {
            const col = i % 6;
            const row = Math.floor(i / 6);
            const x = 60 + col * 128;
            const y = 74 + row * 38;
            return `
              <rect x="${x}" y="${y}" width="118" height="28" rx="5" fill="#1f1726" stroke="rgba(251,113,133,0.45)" />
              <text x="${x + 59}" y="${y + 18}" text-anchor="middle" fill="#fda4af" font-size="10.5" font-family="JetBrains Mono, monospace">mcp_tool_${String(i + 1).padStart(2, "0")}{...}</text>
            `;
          })
          .join("")}
        <text x="60" y="202" fill="#cbd5e1" font-size="12">后果：每轮对话重复计费 + 注意力中段严重稀释 + 同名工具频繁误调（选准率跌至 ~67%）</text>
      `;
      return;
    }

    const boxes = [
      {
        idx: 0,
        x: 36,
        title: "L1 · YAML 轻量技能目录",
        tok: "~1.6K 常驻",
        line1: "40 个技能仅暴露 name + 触发条件",
        line2: "未命中技能保持 0 正文开销",
        color: "#818cf8",
      },
      {
        idx: 1,
        x: 322,
        title: "L2 · 按需读取 SKILL.md",
        tok: "+1.8K 按需激活",
        line1: "仅加载当前命中的 1 份领域 SOP",
        line2: "注入标准流程、参数规范与红线",
        color: "#38bdf8",
      },
      {
        idx: 2,
        x: 608,
        title: "L3 · 脚本执行 + Lazy MCP",
        tok: "+0.7K 精准水合",
        line1: "子进程跑 scripts/（源码不进上下文）",
        line2: "仅水合要调用的 1~2 个 MCP 工具",
        color: "#34d399",
      },
    ];

    svg.innerHTML = `
      ${boxes
        .map((b) => {
          const active = st.activeIdx >= b.idx;
          const current = st.activeIdx === b.idx;
          const stroke = current ? b.color : active ? "rgba(148,163,184,0.45)" : "rgba(148,163,184,0.18)";
          const bg = current ? "rgba(30,41,59,0.96)" : active ? "rgba(17,24,39,0.88)" : "rgba(15,23,42,0.4)";
          const op = active ? "1" : "0.45";
          return `
            <g opacity="${op}">
              <rect x="${b.x}" y="32" width="236" height="154" rx="12" fill="${bg}" stroke="${stroke}" stroke-width="${current ? "2.2" : "1.2"}" />
              <rect x="${b.x + 16}" y="48" width="116" height="22" rx="11" fill="rgba(15,23,42,0.9)" stroke="${b.color}" stroke-width="1" />
              <text x="${b.x + 74}" y="63" text-anchor="middle" fill="${b.color}" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">${b.tok}</text>
              <text x="${b.x + 16}" y="96" fill="#f8fafc" font-size="13.5" font-weight="700">${b.title}</text>
              <text x="${b.x + 16}" y="124" fill="#cbd5e1" font-size="11.8">${b.line1}</text>
              <text x="${b.x + 16}" y="146" fill="#94a3b8" font-size="11.5">${b.line2}</text>
            </g>
          `;
        })
        .join("")}
      <path d="M278 109H314" stroke="#64748b" stroke-width="2" stroke-linecap="round" />
      <path d="M308 104L315 109L308 114" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M564 109H600" stroke="#64748b" stroke-width="2" stroke-linecap="round" />
      <path d="M594 104L601 109L594 114" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      <text x="440" y="216" text-anchor="middle" fill="#94a3b8" font-size="12" font-family="JetBrains Mono, monospace">2026 黄金分工：MCP / CLI 负责「底层连接能力」 ｜ Skills (SKILL.md) 负责「渐进式注入专家 SOP」</text>
    `;
  }

  machine.querySelectorAll("[data-skill-stage]").forEach((btn) => {
    btn.addEventListener("click", () => {
      machine.querySelectorAll("[data-skill-stage]").forEach((b) => b.classList.toggle("is-active", b === btn));
      render(btn.dataset.skillStage);
    });
  });

  render("s1");
}

/* ---------- View 3: Guide 03 (Computer Use 4-Gen Sandbox) ---------- */
function buildGuide03Html() {
  return `
    <header class="page-header">
      <h1 class="page-title">Computer Use 四代环境交互演进与 2026 混合黄金法则</h1>
      <p class="page-lead">
        当任务超越纯文本 API、要求 Agent 直接操作真实网页、桌面软件或本地研发环境时，技术路线经历了从 ${peekBtn("rpa-selector-fragility", "传统 CSS/XPath RPA")} → ${peekBtn("dom-axtree-grounding", "无障碍树 AXTree 语义快照")} → ${peekBtn("vision-pixel-cua", "原生多模态视觉像素点击 CUA")} → ${peekBtn("cli-first-hybrid-cua", "2026 CLI/MCP 优先 + AXTree + 视觉兜底混合架构")} 的四次跃迁。
      </p>
    </header>

    <!-- Instrument 3: Computer Use 4-Generation Observation & Cost Sandbox -->
    <section class="lab-machine" id="cua-sim-machine" aria-label="Computer Use 四代交互范式对比沙盒">
      <div class="lab-machine-head">
        <div>
          <h2 class="lab-machine-title">
            <span class="scope-led" aria-hidden="true"></span>
            <span>Computer Use 四代环境感知视野与工程账本对比沙盒</span>
          </h2>
          <p class="lab-machine-sub">同一任务（筛选异常批次 → 核对 Canvas 曲线峰值 → 导出补丁），切换查看模型实际“看到”的输入形态与四维指标</p>
        </div>
        <div class="scope-pill-row">
          <button type="button" class="scope-pill" data-cua-mode="rpa">Gen 1 · 传统 RPA 选择器</button>
          <button type="button" class="scope-pill" data-cua-mode="axtree">Gen 2 · AXTree 语义树 (@ref)</button>
          <button type="button" class="scope-pill" data-cua-mode="vision">Gen 3 · 纯视觉像素截图 CUA</button>
          <button type="button" class="scope-pill is-active" data-cua-mode="hybrid">Gen 4 · 2026 CLI+AXTree+视觉混合</button>
        </div>
      </div>

      <div class="lab-viewport">
        <svg id="cua-sandbox-svg" class="lab-svg" viewBox="0 0 880 264" role="img" aria-label="Computer Use 模型输入视野与四维性能对比"></svg>
      </div>

      <div class="telemetry-strip">
        <div class="telemetry-cell">
          <div class="telemetry-label">单步平均 Token 消耗</div>
          <div class="telemetry-val" id="cua-out-tok">--</div>
          <div class="telemetry-hint" id="cua-out-tok-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">单步感知+执行延迟</div>
          <div class="telemetry-val" id="cua-out-lat">--</div>
          <div class="telemetry-hint" id="cua-out-lat-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">抗前端改版鲁棒性</div>
          <div class="telemetry-val" id="cua-out-rob">--</div>
          <div class="telemetry-hint" id="cua-out-rob-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">Canvas / 任意桌面软件覆盖</div>
          <div class="telemetry-val" id="cua-out-cov">--</div>
          <div class="telemetry-hint" id="cua-out-cov-hint">--</div>
        </div>
      </div>

      <div class="scope-diagnosis" id="cua-diagnosis"></div>
    </section>

    <section class="prose-section">
      <h2>一、为什么纯视觉截图点击很惊艳，生产落地却不能“一把梭”？</h2>
      <p>
        依托 2021 年以来 ${peekBtn("clip-vlm-perception", "CLIP 跨模态图文对齐与 VLM 视觉编码器")} 赋予大模型的“视觉眼睛”，2024 年底 Anthropic Computer Use 与随后的 OpenAI Operator / CUA、开源 ${peekBtn("gui-grounding-models", "UI-TARS 与 OmniParser")} 第一次让大模型像人一样“看屏幕截图 → 算 <code>(x, y)</code> 像素坐标 → 移动虚拟鼠标点击”。它最大的历史贡献是<strong>彻底抹平了无 API 老旧桌面软件、PDF 阅读器与 WebGL/Canvas 画布的自动化死角</strong>。
      </p>
      <p>
        但在严肃生产环境里，如果连查个订单、改个配置也走纯视觉像素循环，会立刻撞上三堵墙：① <strong>Token 与延迟高昂</strong>（每步传一张高清截图并等待视觉推理，15 步表单要跑 45~60 秒）；② <strong>像素坐标抖动</strong>（DPI 缩放、滚动条偏移或突然弹出的 Toast 极易导致点偏）；③ <strong>长会话图像缓存雪崩</strong>（多张历史大图堆积迅速击穿上下文上限）。
      </p>
      <p>
        因此 2026 年业界收敛出了极其清晰的 ${peekBtn("cli-first-hybrid-cua", "四层降级黄金法则")}：
      </p>
      <ul class="prose-list">
        <li><strong>第一顺位（最快、最省、100% 确定性）：CLI / API / MCP 直连</strong> —— 能用 ${peekBtn("cli-coding-agents", "Bash 管道、REST API、gh/cf CLI 或 MCP 工具")} 一条命令办成的事，绝不打开图形界面模拟点鼠标。这也是为什么终端原生 Agent（Claude Code / Codex CLI / Gemini CLI / OpenHands）成了最强通用 Computer Use 底座。</li>
        <li><strong>第二顺位（Web 交互主力）：紧凑无障碍树快照（AXTree + <code>@ref</code>）</strong> —— 必须操作网页时，用 ${peekBtn("browser-agent-stack", "vercel-labs/agent-browser 或 browser-use")} 把几万行脏 DOM 蒸馏成几百 Token 的可交互语义元素树（如 <code>@e4 [button "导出补丁"]</code>），指哪打哪、不惧 CSS 类名混淆。</li>
        <li><strong>第三顺位（全栈自检利器）：${peekBtn("cdp-devtools-mcp", "Chrome DevTools Protocol (CDP) 闭环")}</strong> —— Agent 写完前端代码后直接通过 CDP 同时抓取 Console 报错栈、Network 失败请求、DOM 计算样式与关键视口截图，自己发现布局错位自己修。</li>
        <li><strong>第四顺位（跨桌面与 Canvas 终极兜底）：原生视觉像素 CUA</strong> —— 仅在遇到 Canvas 图表读取、验证码外无语义第三方客户端、或视觉审美验收时按需唤醒。</li>
      </ul>
    </section>

    <section class="prose-section">
      <h2>二、从“Agent 替人点屏幕”到“实时音视频流与人机共驾 UI”（Omni & AG-UI）</h2>
      <p>
        环境交互的另一半进化发生在<strong>多模态全双工感知与面向人类的交互界面</strong>：一方面，${peekBtn("native-omni-streaming", "原生 Omni 多模态与 WebRTC 实时音视频流")} 消除了传统 ASR→LLM→TTS 级联的三秒延迟，支持 300ms 级随时打断（Barge-in）与实时共享屏幕导览；另一方面，当 Agent 要修改 12 个文件或申请高危发布权限时，${peekBtn("ag-ui-mcp-apps", "AG-UI 协议与内嵌式 MCP Apps")} 直接在对话流或侧边栏渲染出<strong>共享状态树、实时交互控件与结构化审批卡片</strong>——实现真正的人机同屏双向共驾。
      </p>
    </section>

    ${buildOssSubtableHtml(["d5"], "Computer Use、浏览器自动化与终端 Agent 开源选型矩阵（D5）")}

    <div class="guide-pager">
      <button type="button" class="pager-btn" data-nav-guide="guide-02">上一篇：四层记忆、MCP 总线与 Skills</button>
      <button type="button" class="pager-btn" data-nav-guide="guide-04">下一篇：Workflow 编排、微沙盒与真实闭环评测</button>
    </div>
  `;
}

function hydrateInstrument3CuaSandbox() {
  const machine = document.getElementById("cua-sim-machine");
  const svg = document.getElementById("cua-sandbox-svg");
  if (!machine || !svg) return;

  const MODES = {
    rpa: {
      tok: "0 LLM Tok",
      tokCls: "is-ok",
      tokHint: "硬编码脚本无模型开销，但维护人力极重",
      lat: "0.04s / 步",
      latCls: "is-ok",
      latHint: "本地 DOM 查询毫秒级响应",
      rob: "15% (极脆弱)",
      robCls: "is-err",
      robHint: "前端构建哈希类名一变或弹窗遮挡即崩溃",
      cov: "22% (仅固定DOM)",
      covCls: "is-err",
      covHint: "无法理解语义，完全看不见 Canvas 曲线",
      bars: [98, 96, 15, 22],
      viewTitle: "模型/脚本视野：死板的硬编码 CSS / XPath 路径",
      codeLines: [
        "await page.click('div._panel_9f2a > button.btn-primary:nth-child(2)');",
        "// 报错：TimeoutError! 前端发版后类名变为 ._panel_c41e",
        "// Canvas 图表区域：<canvas id='chart'></canvas> -> 内部像素完全黑盒！",
      ],
      accent: "#fb7185",
      diag: "Gen 1 传统 RPA 诊断：只适合十年不改版的内部老旧固定表单。只要现代前端用 Tailwind / CSS Modules 发一次版，或者遇到异常弹窗分支，整条流水线当场瘫痪。",
    },
    axtree: {
      tok: "~920 Tok / 步",
      tokCls: "is-ok",
      tokHint: "相比 80K 原始 HTML 压缩近 98% 体积",
      lat: "1.1s / 步",
      latCls: "is-cyan",
      latHint: "纯文本紧凑快照推理极快",
      rob: "86% (抗改版)",
      robCls: "is-ok",
      robHint: "基于 ARIA 角色与语义文本，无视 CSS 类名重构",
      cov: "68% (盲于Canvas)",
      covCls: "is-warn",
      covHint: "能精准点按钮填表，但读不出 Canvas 内部峰值图像",
      bars: [85, 82, 86, 68],
      viewTitle: "Agent 视野：蒸馏后的无障碍语义树快照（agent-browser / Playwright）",
      codeLines: [
        "- heading '批次异常巡检台' [level=1]",
        "- combobox '状态筛选' @e1 [value='异常告警']",
        "- img 'Canvas 趋势图 (无内部 DOM 子节点)' @e2",
        "- button '导出修复补丁' @e3   <-- 模型直接输出: click(@e3)",
      ],
      accent: "#38bdf8",
      diag: "Gen 2 无障碍树（AXTree @ref）诊断：Web 网页自动化的高性价比主力（代表作 vercel-labs/agent-browser、browser-use）。用不到 1K Token 就解决了抗改版点击，但在纯 Canvas 画布、Figma 或原生桌面软件前需要视觉补位。",
    },
    vision: {
      tok: "~4,800 Tok / 步",
      tokCls: "is-warn",
      tokHint: "每步上传高分截图，12 步累计 ~58K 图像 Token",
      lat: "3.8s / 步",
      latCls: "is-warn",
      latHint: "截图编码 + 视觉坐标回归 + 界面重绘等待",
      rob: "79% (惧怕坐标漂移)",
      robCls: "is-warn",
      robHint: "不怕无 DOM，但高分屏缩放或滚动偏移易点歪几个像素",
      cov: "98% (全界面通吃)",
      covCls: "is-ok",
      covHint: "原生桌面 OS、Canvas 曲线峰值、PDF 扫描件全可见",
      bars: [38, 42, 79, 98],
      viewTitle: "Agent 视野：1280×800 原始屏幕像素网格 + 视觉准星 (x=742, y=418)",
      codeLines: [
        "[IMAGE 1280x800 RGB Frame] -> VLM Grounding Head",
        "识别到 Canvas 曲线在 t=14:20 出现异常尖峰 (Peak = 4.38V)",
        "预测动作：mouse_move(742, 418) -> left_click()  // 若窗口缩放变化需重截校准",
      ],
      accent: "#fbbf24",
      diag: "Gen 3 纯视觉像素 CUA 诊断（Anthropic CUA / OpenAI Operator / UI-TARS）：打破了一切软件边界，连 Canvas 波形与无 API 老工业软件都能看懂操作；但全流程步步截图又慢又贵，不宜拿来替代原本一行 CLI 就能查完的数据操作。",
    },
    hybrid: {
      tok: "~640 Tok / 步",
      tokCls: "is-ok",
      tokHint: "85% 步骤走零截图 CLI/AXTree，仅关键帧按需局部看图",
      lat: "0.75s / 步",
      latCls: "is-ok",
      latHint: "数据拉取走毫秒级 API/CLI，UI 交互走紧凑 @ref",
      rob: "96% (生产级闭环)",
      robCls: "is-ok",
      robHint: "确定性命令 + 语义引用 + CDP/视觉双重校验",
      cov: "98% (全栈无死角)",
      covCls: "is-ok",
      covHint: "平时极速省钱，遇 Canvas / 视觉验收无缝切入多模态",
      bars: [92, 91, 96, 98],
      viewTitle: "Agent 视野：2026 分层路由（CLI/MCP 直查 → AXTree 点控 → 局部视觉验图）",
      codeLines: [
        "Step 1 [CLI/MCP]:  batches --status=anomaly --json  (0.1s, 180 tok)",
        "Step 2 [Vision]:   仅对 @e2 Canvas 区域截图核验波形尖峰 (1.4s, 950 tok)",
        "Step 3 [AXTree]:   agent-browser click @e3 && verify download (0.4s, 220 tok)",
      ],
      accent: "#34d399",
      diag: "Gen 4 2026 混合黄金法则：先问“能用 CLI / MCP 直接读写吗？”→ 不能再用“AXTree @ref 操作网页”→ 遇到 Canvas 图表、无语义客户端或最终视觉审美验收时，精准唤醒“多模态视觉 CUA”。同时拿到 96% 鲁棒性与最低成本！",
    },
  };

  const METRIC_LABELS = ["Token 经济性", "响应速度", "抗改版鲁棒性", "跨界面覆盖度"];

  function render(key) {
    const m = MODES[key] || MODES.hybrid;
    const setCell = (id, val, cls, hint) => {
      const el = document.getElementById(id);
      el.textContent = val;
      el.className = `telemetry-val ${cls}`;
      document.getElementById(`${id}-hint`).textContent = hint;
    };
    setCell("cua-out-tok", m.tok, m.tokCls, m.tokHint);
    setCell("cua-out-lat", m.lat, m.latCls, m.latHint);
    setCell("cua-out-rob", m.rob, m.robCls, m.robHint);
    setCell("cua-out-cov", m.cov, m.covCls, m.covHint);
    document.getElementById("cua-diagnosis").innerHTML = `<strong>架构师选型定论：</strong>${escapeHtml(m.diag)}`;

    svg.innerHTML = `
      <!-- Left Pane: What the Agent Sees -->
      <rect x="24" y="20" width="496" height="224" rx="12" fill="#0d1526" stroke="${m.accent}" stroke-width="1.6" />
      <text x="44" y="48" fill="${m.accent}" font-size="12.5" font-weight="700">${escapeHtml(m.viewTitle)}</text>
      <line x1="44" y1="60" x2="500" y2="60" stroke="rgba(148,163,184,0.2)" />
      ${m.codeLines
        .map(
          (ln, i) => `
        <rect x="44" y="${74 + i * 48}" width="456" height="36" rx="6" fill="rgba(15,23,42,0.95)" stroke="rgba(148,163,184,0.18)" />
        <text x="56" y="${96 + i * 48}" fill="#e2e8f0" font-size="11.2" font-family="JetBrains Mono, monospace">${escapeHtml(ln)}</text>
      `
        )
        .join("")}
      <text x="44" y="230" fill="#94a3b8" font-size="11">提示：输入表达越接近业务语义（CLI JSON / @ref），单步推理越快、越不易随 UI 改版崩坏</text>

      <!-- Right Pane: 4-Axis Capability Bars -->
      <rect x="540" y="20" width="316" height="224" rx="12" fill="#111827" stroke="rgba(148,163,184,0.25)" />
      <text x="560" y="48" fill="#f1f5f9" font-size="12.5" font-weight="700">四维工程能力实测画像 (0–100)</text>
      ${m.bars
        .map((score, idx) => {
          const y = 74 + idx * 42;
          const w = Math.round((score / 100) * 184);
          const col = score >= 82 ? "#34d399" : score >= 60 ? "#fbbf24" : "#fb7185";
          return `
            <text x="560" y="${y + 12}" fill="#cbd5e1" font-size="11.5">${METRIC_LABELS[idx]}</text>
            <rect x="652" y="${y}" width="184" height="15" rx="7.5" fill="#1e293b" />
            <rect x="652" y="${y}" width="${w}" height="15" rx="7.5" fill="${col}" />
            <text x="828" y="${y - 4}" text-anchor="end" fill="${col}" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">${score}</text>
          `;
        })
        .join("")}
    `;
  }

  machine.querySelectorAll("[data-cua-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      machine.querySelectorAll("[data-cua-mode]").forEach((b) => b.classList.toggle("is-active", b === btn));
      render(btn.dataset.cuaMode);
    });
  });

  render("hybrid");
}

/* ---------- View 4: Guide 04 (Workflows, Harness, Sandboxes & Evals) ---------- */
function buildGuide04Html() {
  return `
    <header class="page-header">
      <h1 class="page-title">Workflow vs 自主 Agent 决策、微沙盒安全与真实闭环评测</h1>
      <p class="page-lead">
        2023 年 ${peekBtn("autogpt-pitfalls", "早期无护栏自主循环（AutoGPT）")} 留下的最深刻数学教训是：哪怕单步成功率高达 92%，连续裸跑 15 步不加校验，整体成功率也会暴跌至 $0.92^{15} = 28.6\\%$。把 Demo 变成每天稳定交付千万次的生产系统，靠的是 ${peekBtn("five-workflow-patterns", "确定性 Workflow")}、${peekBtn("harness-engineering", "Harness 验证与自愈骨架")}、${peekBtn("os-lightweight-sandbox", "OS 原生微沙盒隔离")} 与 ${peekBtn("pass-at-k-vs-hat-k", "Pass^k 严苛回归评测")}。
      </p>
    </header>

    <!-- Instrument 4: Compound Reliability & Pass@k vs Pass^k Simulator -->
    <section class="lab-machine" id="harness-sim-machine" aria-label="Agent 串联误差累积、Harness 自愈与 Pass^k 可靠性仿真仪">
      <div class="lab-machine-head">
        <div>
          <h2 class="lab-machine-title">
            <span class="scope-led" aria-hidden="true"></span>
            <span>多步串联误差崩塌 vs Harness 验证器自愈 & Pass@k / Pass^k 仿真仪</span>
          </h2>
          <p class="lab-machine-sub">调节单步裸准确率、任务步数与连续交付次数 k，直观对比“无护栏裸跑”与“带编译器/单测验证器自愈”的天壤之别</p>
        </div>
        <div class="scope-pill-row">
          <button type="button" class="scope-pill" data-har-preset="autogpt2023">2023 裸跑循环 (p=90%, 15步)</button>
          <button type="button" class="scope-pill is-active" data-har-preset="prod2026">2026 Harness 闭环 (p=92%, 12步)</button>
          <button type="button" class="scope-pill" data-har-preset="long25">超长程 SWE 任务 (p=94%, 24步)</button>
        </div>
      </div>

      <div class="lab-viewport">
        <svg id="harness-sim-svg" class="lab-svg" viewBox="0 0 880 252" role="img" aria-label="无护栏指数衰减曲线与带验证器 Harness 自愈曲线对比"></svg>
      </div>

      <div class="telemetry-strip">
        <div class="telemetry-cell">
          <div class="telemetry-label">无护栏裸跑单次成功率 (p^L)</div>
          <div class="telemetry-val" id="har-out-raw">--</div>
          <div class="telemetry-hint" id="har-out-raw-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">Harness 验证自愈后单次成功率</div>
          <div class="telemetry-val" id="har-out-healed">--</div>
          <div class="telemetry-hint" id="har-out-healed-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">科研上限 Pass@k（k 次对 1 次）</div>
          <div class="telemetry-val is-cyan" id="har-out-passatk">--</div>
          <div class="telemetry-hint" id="har-out-passatk-hint">--</div>
        </div>
        <div class="telemetry-cell">
          <div class="telemetry-label">生产底线 Pass^k（连续 k 次全对）</div>
          <div class="telemetry-val" id="har-out-passhatk">--</div>
          <div class="telemetry-hint" id="har-out-passhatk-hint">--</div>
        </div>
      </div>

      <div class="control-deck">
        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>模型单步动作裸准确率 (p_step)</span>
            <span class="ctrl-val" id="har-lbl-p">92%</span>
          </span>
          <input id="har-sl-p" class="ctrl-slider" type="range" min="75" max="99" step="1" value="92" />
        </label>

        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>任务串联步数 (L steps)</span>
            <span class="ctrl-val" id="har-lbl-steps">12 步</span>
          </span>
          <input id="har-sl-steps" class="ctrl-slider" type="range" min="1" max="25" step="1" value="12" />
        </label>

        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>采样 / 连续上线检验次数 (k)</span>
            <span class="ctrl-val" id="har-lbl-k">k = 5 次</span>
          </span>
          <input id="har-sl-k" class="ctrl-slider" type="range" min="1" max="10" step="1" value="5" />
        </label>

        <label class="ctrl-row">
          <span class="ctrl-head">
            <span>每步确定性验证器捕获自愈率（Linter / 单测 / Schema 校验）</span>
            <span class="ctrl-val" id="har-lbl-ver">82% 局部纠偏</span>
          </span>
          <input id="har-sl-ver" class="ctrl-slider" type="range" min="0" max="95" step="5" value="80" />
        </label>
      </div>

      <div class="scope-diagnosis" id="har-diagnosis"></div>
    </section>

    <section class="prose-section">
      <h2>一、编排克制铁律：能用单次调用与 Workflow，绝不强上多 Agent 群聊</h2>
      <p>
        面对复杂业务，最常见的架构过度设计是一上来就摆出“产品经理 Agent + 架构师 Agent + 程序员 Agent + 测试员 Agent”开群聊。Anthropic 在 ${peekBtn("workflow-vs-agent", "Workflow 与自主 Agent 选型边界")} 中给出了至今最经典的克制阶梯：
      </p>
      <ul class="prose-list">
        <li><strong>阶梯 1 · 确定性可组合 ${peekBtn("five-workflow-patterns", "五大 Workflow 模式")}</strong>：只要业务主干步骤可事先枚举，优先用代码写死控制流——串联校验门控（Prompt Chaining）、意图分类分流（Routing）、多视角并发切片（Parallelization）、主控动态派单（Orchestrator-Workers）或生成—评审循环（Evaluator-Optimizer）。可控、便宜、好排查。</li>
        <li><strong>阶梯 2 · 单智能体 + ${peekBtn("harness-engineering", "强力 Harness 骨架")}</strong>：当修复未知 Bug 需要根据报错动态决定下一步查哪个文件时，开启自主工具循环，但必须把 80% 精力花在<strong>确定性验证器回填、最大步数熔断、幂等状态快照与 ${peekBtn("human-in-the-loop", "高危动作人工审批断点")}</strong>上。</li>
        <li><strong>阶梯 3 · 真正值得拆分多 Agent 的三大正当理由</strong>：① ${peekBtn("subagent-isolation", "子智能体上下文隔离")}（让只读子代理吞掉上百次搜索长日志，只向主控汇报千字结论，保护主线程不腐烂）；② ${peekBtn("worktree-parallel-swarms", "Git Worktree 物理隔离并行改码")}（多个独立工作树并发实测不同方案互不踩踏）；③ 异构权限隔离。除此之外，谨记 ${peekBtn("a2a-multi-agent", "反过度拆分铁律")}——每多一层 Agent 转述，就会多一次有损信息压缩！</li>
      </ul>
    </section>

    <section class="prose-section">
      <h2>二、沙盒与安全边界：斩断“致命三要素（Lethal Trifecta）”</h2>
      <p>
        一旦赋予 Agent 终端执行与读写外部网页的能力，${peekBtn("prompt-injection-defense", "间接提示词注入（Indirect Prompt Injection）")} 就不再是理论威胁：攻击者只需在网页评论或开源 Issue 里藏一句隐蔽指令，若 Agent 同时具备<strong>【读私密凭证 + 看外部不可信文本 + 任意外发网络请求】</strong>三大条件，密钥就会被静默外传。2026 生产安全防线从内核、网络与动作层实施三道硬隔离：
      </p>
      <ul class="prose-list">
        <li><strong>计算隔离选型</strong>：多租户云端执行不可信代码首选硬件级 ${peekBtn("microvm-firecracker", "Firecracker 微虚拟机（如 E2B）")}；本地开发机 CLI 编码首选零 Docker 开销的 ${peekBtn("os-lightweight-sandbox", "OS 原生进程沙盒（macOS Seatbelt / Linux Bubblewrap，如 anthropics/sandbox-runtime）")}，精确限制只写当前工作目录、禁读 <code>~/.ssh</code>；纯前端教学与轻量计算直接跑 ${peekBtn("wasm-in-browser-sandbox", "WebAssembly 内存沙盒")}。</li>
        <li><strong>网络与动作护栏</strong>：搭配 ${peekBtn("egress-network-guard", "出站域名白名单代理与凭证代填（Secret Brokering）")} 让沙盒内部根本摸不到明文 API Key，并在 AST 解析层部署 ${peekBtn("destructive-action-gates", "破坏性指令分级硬门禁")} 拦截不可逆外部副作用。</li>
      </ul>
    </section>

    <section class="prose-section">
      <h2>三、真实闭环评测与可观测性：告别刷榜幻觉，盯紧 Pass^k</h2>
      <p>
        传统静态选择题因 ${peekBtn("static-bench-saturation", "题库饱和与预训练污染")} 早已失去工程指导力。现代评测全面转向真实可交互闭环环境：代码工程看 ${peekBtn("swe-bench-verified", "SWE-bench Verified（真 Docker 仓库跑单元测试）")}，跨应用 GUI 与工具链看 ${peekBtn("osworld-webarena-bfcl", "OSWorld、WebArena、TAU-bench 与 BFCL")}。
      </p>
      <p>
        在团队内部迭代时，无需等攒够上万条数据：从线上真实失败案例中提炼 30~50 条高信噪比 Golden Set，配合 ${peekBtn("trajectory-eval-judge", "结局+轨迹双重断言（Trajectory Grading）")} 与 ${peekBtn("otel-agent-tracing", "OpenTelemetry 树状全链路追踪")}，每次修改 Prompt、工具签名或切换模型前跑一遍回归，确保核心指标 ${peekBtn("pass-at-k-vs-hat-k", "Pass^k（连续 k 次运行全部稳定通过）")} 不退化。
      </p>
    </section>

    ${buildOssSubtableHtml(["d6", "d7", "d8"], "编排框架、代码沙盒与评测可观测开源选型矩阵（D6–D8）")}

    <div class="guide-pager">
      <button type="button" class="pager-btn" data-nav-guide="guide-03">上一篇：Computer Use 四代环境交互对比沙盒</button>
      <button type="button" class="pager-btn" data-nav-oss="all">查看全部 34 大开源标杆选型总表</button>
    </div>
  `;
}

function hydrateInstrument4HarnessSim() {
  const slP = document.getElementById("har-sl-p");
  const slSteps = document.getElementById("har-sl-steps");
  const slK = document.getElementById("har-sl-k");
  const slVer = document.getElementById("har-sl-ver");
  const svg = document.getElementById("harness-sim-svg");
  const machine = document.getElementById("harness-sim-machine");
  if (!slP || !svg || !machine) return;

  const PRESETS = {
    autogpt2023: { p: 90, steps: 15, k: 5, ver: 0 },
    prod2026: { p: 92, steps: 12, k: 5, ver: 80 },
    long25: { p: 94, steps: 24, k: 5, ver: 85 },
  };

  function update() {
    const p = Number(slP.value) / 100;
    const L = Number(slSteps.value);
    const k = Number(slK.value);
    const ver = Number(slVer.value) / 100;

    // Effective step reliability when a deterministic verifier catches & allows self-heal retry
    const pHealedStep = p + (1 - p) * ver * p;
    const rawTaskP = Math.pow(p, L);
    const healedTaskP = Math.pow(pHealedStep, L);

    const passAtK = 1 - Math.pow(1 - healedTaskP, k);
    const passHatK = Math.pow(healedTaskP, k);

    document.getElementById("har-lbl-p").textContent = `${Math.round(p * 100)}%`;
    document.getElementById("har-lbl-steps").textContent = `${L} 步`;
    document.getElementById("har-lbl-k").textContent = `k = ${k} 次`;
    document.getElementById("har-lbl-ver").textContent = ver === 0 ? "0% (无验证器裸跑)" : `${Math.round(ver * 100)}% 报错回填自愈`;

    const fmtPct = (v) => `${(v * 100).toFixed(1)}%`;

    const elRaw = document.getElementById("har-out-raw");
    elRaw.textContent = fmtPct(rawTaskP);
    elRaw.className = `telemetry-val ${rawTaskP >= 0.75 ? "is-ok" : rawTaskP >= 0.45 ? "is-warn" : "is-err"}`;
    document.getElementById("har-out-raw-hint").textContent = `${Math.round(p * 100)}% ^ ${L} 步指数衰减`;

    const elHeal = document.getElementById("har-out-healed");
    elHeal.textContent = fmtPct(healedTaskP);
    elHeal.className = `telemetry-val ${healedTaskP >= 0.8 ? "is-ok" : healedTaskP >= 0.55 ? "is-warn" : "is-err"}`;
    document.getElementById("har-out-healed-hint").textContent = `单步自愈后有效率 ${(pHealedStep * 100).toFixed(1)}%`;

    document.getElementById("har-out-passatk").textContent = fmtPct(passAtK);
    document.getElementById("har-out-passatk-hint").textContent = `抽样 ${k} 次至少成功 1 次（刷榜易高估）`;

    const elHat = document.getElementById("har-out-passhatk");
    elHat.textContent = fmtPct(passHatK);
    elHat.className = `telemetry-val ${passHatK >= 0.7 ? "is-ok" : passHatK >= 0.4 ? "is-warn" : "is-err"}`;
    document.getElementById("har-out-passhatk-hint").textContent = `连续 ${k} 次向用户稳定交付不翻车`;

    document.getElementById("har-diagnosis").innerHTML = `<strong>可靠性鸿沟洞察：</strong>即使经过 Harness 自愈后单次成功率达到 <strong>${fmtPct(healedTaskP)}</strong>（抽 ${k} 次蒙对 1 次的 <code>Pass@${k}</code> 高达 <strong>${fmtPct(passAtK)}</strong>），连续服务用户 ${k} 次零失误的 <code>Pass^${k}</code> 也只有 <strong>${fmtPct(passHatK)}</strong>（若无验证器裸跑，<code>Pass^${k}</code> 更是惨跌至 <strong>${fmtPct(Math.pow(rawTaskP, k))}</strong>！）。这就是为什么生产级 Agent 必须能固化 Workflow 就固化 Workflow，必须每步挂接编译器/Schema 客观验证器。`;

    // Plot curves from step 0..L
    const gx = 68;
    const gw = 510;
    const gy = 38;
    const gh = 172;
    const maxStep = Math.max(5, L);

    const rawPts = [];
    const healPts = [];
    for (let s = 0; s <= maxStep; s++) {
      const x = gx + (s / maxStep) * gw;
      const yRaw = gy + gh - Math.pow(p, s) * gh;
      const yHeal = gy + gh - Math.pow(pHealedStep, s) * gh;
      rawPts.push(`${x.toFixed(1)},${yRaw.toFixed(1)}`);
      healPts.push(`${x.toFixed(1)},${yHeal.toFixed(1)}`);
    }

    const endX = gx + (L / maxStep) * gw;
    const endRawY = gy + gh - rawTaskP * gh;
    const endHealY = gy + gh - healedTaskP * gh;

    // Right comparison bars for Pass@k vs Pass^k
    const bx = 626;
    const bw = 216;
    const wAtK = Math.round(passAtK * bw);
    const wSingle = Math.round(healedTaskP * bw);
    const wHatK = Math.round(passHatK * bw);

    svg.innerHTML = `
      <text x="${gx}" y="22" fill="#cbd5e1" font-size="12" font-weight="600">串联步数 1 → ${L} 步任务存活率曲线（无护栏裸跑 vs Harness 自愈）</text>
      <line x1="${gx}" y1="${gy}" x2="${gx + gw}" y2="${gy}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 3" />
      <line x1="${gx}" y1="${gy + gh / 2}" x2="${gx + gw}" y2="${gy + gh / 2}" stroke="rgba(148,163,184,0.16)" stroke-dasharray="3 3" />
      <line x1="${gx}" y1="${gy + gh}" x2="${gx + gw}" y2="${gy + gh}" stroke="rgba(148,163,184,0.34)" />
      <text x="${gx - 8}" y="${gy + 4}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-family="JetBrains Mono, monospace">100%</text>
      <text x="${gx - 8}" y="${gy + gh / 2 + 4}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-family="JetBrains Mono, monospace">50%</text>
      <text x="${gx - 8}" y="${gy + gh + 4}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-family="JetBrains Mono, monospace">0%</text>

      <polyline fill="none" stroke="#fb7185" stroke-width="2.4" stroke-dasharray="6 4" points="${rawPts.join(" ")}" />
      <polyline fill="none" stroke="#34d399" stroke-width="3" points="${healPts.join(" ")}" />

      <circle cx="${endX.toFixed(1)}" cy="${endRawY.toFixed(1)}" r="4.5" fill="#fb7185" />
      <circle cx="${endX.toFixed(1)}" cy="${endHealY.toFixed(1)}" r="5" fill="#34d399" />

      <text x="${gx}" y="232" fill="#34d399" font-size="11" font-family="JetBrains Mono, monospace">实线：带验证器 Harness (${fmtPct(healedTaskP)})</text>
      <text x="${gx + 245}" y="232" fill="#fb7185" font-size="11" font-family="JetBrains Mono, monospace">虚线：无护栏裸跑 p^L (${fmtPct(rawTaskP)})</text>

      <!-- Right Box: Pass@k vs Pass^k -->
      <rect x="606" y="26" width="254" height="206" rx="12" fill="#111827" stroke="rgba(148,163,184,0.25)" />
      <text x="${bx}" y="52" fill="#f1f5f9" font-size="12.2" font-weight="700">k = ${k} 次检验下的指标温差</text>

      <text x="${bx}" y="82" fill="#38bdf8" font-size="11" font-family="JetBrains Mono, monospace">探索上限 Pass@${k}: ${fmtPct(passAtK)}</text>
      <rect x="${bx}" y="90" width="${bw}" height="14" rx="7" fill="#1e293b" />
      <rect x="${bx}" y="90" width="${wAtK}" height="14" rx="7" fill="#38bdf8" />

      <text x="${bx}" y="132" fill="#34d399" font-size="11" font-family="JetBrains Mono, monospace">单次成功率 Pass@1: ${fmtPct(healedTaskP)}</text>
      <rect x="${bx}" y="140" width="${bw}" height="14" rx="7" fill="#1e293b" />
      <rect x="${bx}" y="140" width="${wSingle}" height="14" rx="7" fill="#34d399" />

      <text x="${bx}" y="182" fill="#fbbf24" font-size="11" font-family="JetBrains Mono, monospace">生产一致性 Pass^${k}: ${fmtPct(passHatK)}</text>
      <rect x="${bx}" y="190" width="${bw}" height="14" rx="7" fill="#1e293b" />
      <rect x="${bx}" y="190" width="${wHatK}" height="14" rx="7" fill="${passHatK >= 0.7 ? "#34d399" : passHatK >= 0.4 ? "#fbbf24" : "#fb7185"}" />
    `;
  }

  [slP, slSteps, slK, slVer].forEach((el) => el.addEventListener("input", update));
  machine.querySelectorAll("[data-har-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pr = PRESETS[btn.dataset.harPreset];
      if (!pr) return;
      machine.querySelectorAll("[data-har-preset]").forEach((b) => b.classList.toggle("is-active", b === btn));
      slP.value = String(pr.p);
      slSteps.value = String(pr.steps);
      slK.value = String(pr.k);
      slVer.value = String(pr.ver);
      update();
    });
  });

  update();
}

/* ---------- Shared Open-Source Subtable & Full View 5 (OSS Matrix) ---------- */
function buildOssSubtableHtml(dimIds, heading) {
  const rows = (state.data.openSourceMatrix || []).filter((r) => dimIds.includes(r.dimension));
  return `
    <section class="prose-section">
      <h2>${escapeHtml(heading)}</h2>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>开源仓库</th>
              <th>赛道分类</th>
              <th>架构定位与最佳场景</th>
              <th>选型避坑提醒</th>
              <th>原理词条</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td>
                  <a class="repo-link" href="https://github.com/${escapeHtml(r.repo)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.repo)}</a>
                </td>
                <td><span class="badge-dim">${escapeHtml(r.category)}</span></td>
                <td>
                  <strong style="color:var(--ink);">${escapeHtml(r.positioning)}</strong>
                  <div style="margin-top:4px;font-size:12.8px;color:var(--ink-muted);">适用：${escapeHtml(r.bestFor)}</div>
                </td>
                <td style="font-size:12.8px;">${escapeHtml(r.caution)}</td>
                <td>${peekBtn(r.cardId)}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function buildOssMatrixHtml(activeDim) {
  const rows = (state.data.openSourceMatrix || []).filter((r) => activeDim === "all" || r.dimension === activeDim);
  return `
    <header class="page-header">
      <h1 class="page-title">AI 与 Agent 开源标杆项目全景选型矩阵</h1>
      <p class="page-lead">
        横跨八大能力维度精选出的 ${state.data.openSourceMatrix.length} 个经受过真实生产检验的开源基础设施——明确每个项目的架构生态位、最擅长场景与工程边界，拒绝盲目追新。
      </p>
    </header>

    <div class="filter-bar">
      <button type="button" class="filter-chip ${activeDim === "all" ? "is-active" : ""}" data-nav-oss="all">全部 (${state.data.openSourceMatrix.length})</button>
      ${state.data.dimensions
        .map((d) => {
          const cnt = state.data.openSourceMatrix.filter((r) => r.dimension === d.id).length;
          return `<button type="button" class="filter-chip ${activeDim === d.id ? "is-active" : ""}" data-nav-oss="${escapeHtml(d.id)}">${escapeHtml(d.code)} · ${escapeHtml(d.title)} (${cnt})</button>`;
        })
        .join("")}
    </div>

    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>维度</th>
            <th>GitHub 仓库</th>
            <th>定位与最佳适用场景</th>
            <th>生产避坑提醒</th>
            <th>关联机理</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map((r) => {
              const d = state.dimMap.get(r.dimension);
              return `
                <tr>
                  <td><span class="badge-dim mono">${escapeHtml(d ? d.code : r.dimension)}</span></td>
                  <td>
                    <a class="repo-link" href="https://github.com/${escapeHtml(r.repo)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.repo)}</a>
                    <div style="margin-top:3px;font-size:11.5px;color:var(--ink-subtle);">${escapeHtml(r.category)}</div>
                  </td>
                  <td>
                    <strong style="color:var(--ink);">${escapeHtml(r.positioning)}</strong>
                    <div style="margin-top:4px;font-size:12.8px;color:var(--ink-muted);">最佳场景：${escapeHtml(r.bestFor)}</div>
                  </td>
                  <td style="font-size:12.8px;">${escapeHtml(r.caution)}</td>
                  <td>${peekBtn(r.cardId)}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

/* ---------- Chronological Timeline View (#timeline) ---------- */
function buildTimelineHtml(v) {
  const dim = v.dim || "all";
  const order = v.order || "asc";
  const { eras, dimensions, cards, updateBatches, updatedAt } = state.data;

  const orderedEras = order === "desc" ? [...eras].reverse() : [...eras];
  const filteredTotal = cards.filter((c) => dim === "all" || c.dimension === dim).length;

  const eraBlocks = orderedEras
    .map((e) => {
      const eraCards = cards
        .filter((c) => c.era === e.id && (dim === "all" || c.dimension === dim))
        .sort((a, b) => {
          const cmp = String(a.milestoneDate || "").localeCompare(String(b.milestoneDate || ""));
          return order === "desc" ? -cmp : cmp;
        });
      if (!eraCards.length) return "";

      return `
        <section class="timeline-era-block">
          <div class="timeline-era-banner">
            <div class="timeline-era-title">
              <span class="timeline-era-code mono">${escapeHtml(e.code)}</span>
              <span>${escapeHtml(e.name)}</span>
            </div>
            <span class="mono" style="font-size:12px;color:var(--ink-muted);">${eraCards.length} 个关键里程碑</span>
          </div>
          <div class="timeline-spine">
            ${eraCards
              .map((c) => {
                const dObj = state.dimMap.get(c.dimension);
                return `
                  <article class="timeline-row">
                    <div>
                      <div class="timeline-ym mono">${escapeHtml(c.milestoneDate || c.eraYear)}</div>
                      <span class="timeline-dim-sub mono">${escapeHtml(dObj ? `${dObj.code} · ${dObj.title}` : c.dimension)}</span>
                    </div>
                    <div>
                      <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                        <button type="button" class="entry-title-btn" data-open-card="${escapeHtml(c.id)}">${escapeHtml(c.abbr)} · ${escapeHtml(c.titleZh)}</button>
                        ${renderTierBadge(c)}
                        ${renderStatusBadge(c.status2026)}
                      </div>
                      <div class="entry-en">${escapeHtml(c.titleEn)}</div>
                      <p class="entry-intuition">${escapeHtml(c.intuition)}</p>
                    </div>
                    <div class="entry-actions">
                      <button type="button" class="quiet-btn" data-peek="${escapeHtml(c.id)}">速览</button>
                      <button type="button" class="quiet-btn mono" data-open-card="${escapeHtml(c.id)}">全文</button>
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        </section>
      `;
    })
    .join("");

  const batchesHtml =
    Array.isArray(updateBatches) && updateBatches.length
      ? updateBatches
          .map(
            (b) => `
          <tr>
            <td class="mono">${escapeHtml(b.date)}</td>
            <td class="mono">${escapeHtml(b.file)}</td>
            <td>${escapeHtml(b.note || "增量扩充更新")}</td>
            <td class="mono">+${b.cardsAddedOrPatched} 词条 / +${b.ossAddedOrPatched} 开源库</td>
          </tr>
        `
          )
          .join("")
      : "";

  return `
    <header class="page-header">
      <h1 class="page-title">2017.06 → 2026 AI 与 Agent 关键节点编年史</h1>
      <p class="page-lead">
        按精确到月的首次发表或开源引爆时间（<code>YYYY.MM</code>）纵向串联全部 ${cards.length} 个技术里程碑——清晰看懂上一代的遗留瓶颈如何直接催生下一代的架构突破。
      </p>
      <div class="meta-strip">
        <span class="meta-pill mono">最近编译同步：${escapeHtml(updatedAt || "")}</span>
        <span class="meta-pill mono">增量热更新目录：content/ai/updates/*.json</span>
        <button type="button" class="quiet-btn mono" data-nav-guide="overview">返回二维星图矩阵</button>
      </div>
    </header>

    <div class="filter-bar" aria-label="时间排序与能力维度筛选">
      <button type="button" class="filter-chip mono ${order === "asc" ? "is-active" : ""}" data-tl-order="asc">2017 → 2026 正序演进</button>
      <button type="button" class="filter-chip mono ${order === "desc" ? "is-active" : ""}" data-tl-order="desc">2026 → 2017 倒序溯源</button>
      <button type="button" class="filter-chip ${dim === "all" ? "is-active" : ""}" data-tl-dim="all">全维度 (${cards.length})</button>
      ${dimensions
        .map(
          (d) =>
            `<button type="button" class="filter-chip ${dim === d.id ? "is-active" : ""}" data-tl-dim="${escapeHtml(d.id)}">${escapeHtml(d.code)} · ${escapeHtml(d.title)}</button>`
        )
        .join("")}
    </div>

    <div class="mono" style="font-size:12.5px;color:var(--ink-muted);margin-bottom:8px;">当前时间轴展示 ${filteredTotal} 个里程碑节点</div>

    ${eraBlocks}

    ${
      batchesHtml
        ? `
      <section class="prose-section">
        <h2>图鉴持续演进与增量更新记录</h2>
        <p>本站点采用基础库与增量包解耦编译架构（<code>content/ai/updates/*.json</code> 按 ID 自动合并覆盖，支持随时追加新词条、新开源标杆、状态演进或未来新代际，全站计数与检索索引自动同步）：</p>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>更新日期</th><th>增量包文件</th><th>演进补完说明</th><th>变更规模</th></tr>
            </thead>
            <tbody>${batchesHtml}</tbody>
          </table>
        </div>
      </section>
    `
        : ""
    }
  `;
}

/* ---------- View 6 & 7: Multi-Filter Dictionary & Full Single-Entry Sheet ---------- */
function renderEntryRowHtml(c) {
  const dim = state.dimMap.get(c.dimension);
  return `
    <div class="entry-row">
      <div>
        <div class="entry-abbr">${escapeHtml(c.abbr)}</div>
        <span class="entry-era-sub">${escapeHtml(dim ? dim.code : "")} · ${escapeHtml(c.eraYear || "")}</span>
      </div>
      <div>
        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
          <button type="button" class="entry-title-btn" data-open-card="${escapeHtml(c.id)}">${escapeHtml(c.titleZh)}</button>
          ${renderTierBadge(c)}
          ${renderStatusBadge(c.status2026)}
        </div>
        <div class="entry-en">${escapeHtml(c.titleEn)}</div>
        <p class="entry-intuition">${escapeHtml(c.intuition)}</p>
      </div>
      <div class="entry-actions">
        <button type="button" class="quiet-btn" data-peek="${escapeHtml(c.id)}">速览</button>
        <button type="button" class="quiet-btn mono" data-open-card="${escapeHtml(c.id)}">全文</button>
      </div>
    </div>
  `;
}

function buildDictionaryHtml(v) {
  const dim = v.dim || "all";
  const era = v.era || "all";
  const tier = v.tier || "all";
  const status = v.status || "all";

  const filtered = state.data.cards.filter((c) => {
    if (dim !== "all" && c.dimension !== dim) return false;
    if (era !== "all" && c.era !== era) return false;
    if (tier === "core" && !CORE_CARD_IDS.has(c.id)) return false;
    if (tier === "oss" && c.kind !== "开源标杆") return false;
    if (status !== "all" && c.status2026 !== status) return false;
    return true;
  });

  const activeDimObj = dim !== "all" ? state.dimMap.get(dim) : null;
  const heading =
    tier === "core"
      ? "必懂 16 现代 AI 工程核心基石"
      : activeDimObj
      ? `${activeDimObj.code} · ${activeDimObj.title}`
      : "AI 演进与八大能力全量速查词典";

  const lead = activeDimObj
    ? `${activeDimObj.coreQuestion} — ${activeDimObj.summary}`
    : "支持按认知优先级（必懂 16 / 开源标杆）、八大能力维度、2017→2026 五大代际与 2026 时效状态组合筛选。";

  return `
    <header class="page-header">
      <h1 class="page-title">${escapeHtml(heading)}</h1>
      <p class="page-lead">${escapeHtml(lead)}</p>
    </header>

    <div class="filter-bar" aria-label="优先级与状态筛选">
      <button type="button" class="filter-chip ${tier === "all" && status === "all" ? "is-active" : ""}" data-dict-filter="tier:all">全部层级</button>
      <button type="button" class="filter-chip ${tier === "core" ? "is-active" : ""}" data-dict-filter="tier:core">必懂 16</button>
      <button type="button" class="filter-chip ${tier === "oss" ? "is-active" : ""}" data-dict-filter="tier:oss">开源标杆</button>
      <button type="button" class="filter-chip ${status === "现役基石" ? "is-active" : ""}" data-dict-filter="status:现役基石">现役基石</button>
      <button type="button" class="filter-chip ${status === "前沿主流" ? "is-active" : ""}" data-dict-filter="status:前沿主流">前沿主流</button>
      <button type="button" class="filter-chip ${status === "早期过渡" ? "is-active" : ""}" data-dict-filter="status:早期过渡">早期过渡</button>
    </div>

    <div class="filter-bar" aria-label="八大能力维度筛选">
      <button type="button" class="filter-chip ${dim === "all" ? "is-active" : ""}" data-dict-filter="dim:all">全维度 (${state.data.cards.length})</button>
      ${state.data.dimensions
        .map(
          (d) =>
            `<button type="button" class="filter-chip ${dim === d.id ? "is-active" : ""}" data-dict-filter="dim:${escapeHtml(d.id)}">${escapeHtml(d.code)} · ${escapeHtml(d.title)}</button>`
        )
        .join("")}
    </div>

    <div class="filter-bar" aria-label="时间代际筛选">
      <button type="button" class="filter-chip ${era === "all" ? "is-active" : ""}" data-dict-filter="era:all">全部年代</button>
      ${state.data.eras
        .map(
          (e) =>
            `<button type="button" class="filter-chip mono ${era === e.id ? "is-active" : ""}" data-dict-filter="era:${escapeHtml(e.id)}">${escapeHtml(e.code)}</button>`
        )
        .join("")}
    </div>

    <div style="margin:10px 0 14px;font-size:12.5px;color:var(--ink-muted);" class="mono">当前匹配 ${filtered.length} / ${state.data.cards.length} 张词条</div>

    ${
      filtered.length
        ? `<div class="entry-list">${filtered.map((c) => renderEntryRowHtml(c)).join("")}</div>`
        : `<div class="insight-note"><div class="insight-note-head">当前筛选组合下暂无词条</div><p>请点击上方「全部层级」或「全维度」重置筛选条件。</p></div>`
    }
  `;
}

function buildCardSheetHtml(cardId) {
  const card = state.cardMap.get(cardId);
  if (!card) {
    return `<div class="insight-note"><div class="insight-note-head">未找到对应词条 (${escapeHtml(cardId)})</div><p><button type="button" class="quiet-btn" data-nav-guide="overview">返回全景星图</button></p></div>`;
  }

  const dim = state.dimMap.get(card.dimension);
  const era = state.eraMap.get(card.era);
  const matchingOss = (state.data.openSourceMatrix || []).filter((r) => r.cardId === card.id);

  const idx = state.data.cards.findIndex((c) => c.id === card.id);
  const prevCard = idx > 0 ? state.data.cards[idx - 1] : null;
  const nextCard = idx >= 0 && idx < state.data.cards.length - 1 ? state.data.cards[idx + 1] : null;

  return `
    <header class="page-header">
      <div class="meta-strip" style="margin-top:0;margin-bottom:14px;">
        <button type="button" class="quiet-btn mono" data-open-dict-dim="${escapeHtml(card.dimension)}">${escapeHtml(dim ? `${dim.code} · ${dim.title}` : card.dimension)}</button>
        <span class="meta-pill mono">${escapeHtml(era ? `${era.code} (${card.eraYear})` : card.eraYear)}</span>
        ${renderTierBadge(card)}
        ${renderStatusBadge(card.status2026)}
      </div>
      <h1 class="page-title">${escapeHtml(card.titleZh)}</h1>
      <p class="page-lead" style="font-family:var(--font-mono);font-size:14px;color:var(--ink-muted);">${escapeHtml(card.abbr)} — ${escapeHtml(card.titleEn)}</p>
      <div class="meta-strip">
        ${(card.aliases || []).map((al) => `<span class="meta-pill mono">${escapeHtml(al)}</span>`).join("")}
        <button type="button" class="quiet-btn mono" data-copy-link="${escapeHtml(card.id)}">复制词条锚点</button>
        <button type="button" class="quiet-btn" data-save-note="${escapeHtml(card.id)}">摘录至随手记</button>
      </div>
    </header>

    <div class="formula-banner">${escapeHtml(card.formula || "")}</div>

    <section class="entry-sheet-block">
      <h2>一、为什么需要它（核心工程直觉）</h2>
      <p style="max-width:70ch;">${escapeHtml(card.intuition)}</p>
    </section>

    <section class="entry-sheet-block">
      <h2>二、底层机理与系统运行闭环</h2>
      <p style="max-width:70ch;">${escapeHtml(card.mechanism)}</p>
    </section>

    <section class="entry-sheet-block">
      <h2>三、适用边界与反模式红线</h2>
      <div class="boundary-split">
        <div class="boundary-pane is-use">
          <div class="boundary-pane-title">最佳适用场景（When to Use）</div>
          <p>${escapeHtml(card.boundaries?.useWhen || "")}</p>
        </div>
        <div class="boundary-pane is-pitfall">
          <div class="boundary-pane-title">常见踩坑与反模式（Pitfalls & Anti-Patterns）</div>
          <p>${escapeHtml(card.boundaries?.pitfalls || "")}</p>
        </div>
      </div>
    </section>

    <section class="entry-sheet-block">
      <h2>四、经典论文、标杆系统与开源仓库</h2>
      <p style="max-width:70ch;">${escapeHtml(card.casesAndRepos || "")}</p>
      ${
        matchingOss.length
          ? `
        <div class="data-table-wrap" style="margin-top:14px;">
          <table class="data-table">
            <thead>
              <tr><th>关联开源标杆</th><th>架构定位</th><th>最佳场景</th><th>避坑提醒</th></tr>
            </thead>
            <tbody>
              ${matchingOss
                .map(
                  (r) => `
                <tr>
                  <td><a class="repo-link" href="https://github.com/${escapeHtml(r.repo)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.repo)}</a></td>
                  <td>${escapeHtml(r.positioning)}</td>
                  <td>${escapeHtml(r.bestFor)}</td>
                  <td>${escapeHtml(r.caution)}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `
          : ""
      }
    </section>

    <section class="entry-sheet-block">
      <h2>五、关联演进节点与站内联动深潜</h2>
      <div class="flywheel-links">
        ${(card.related || [])
          .filter((rid) => state.cardMap.has(rid))
          .map((rid) => {
            const rc = state.cardMap.get(rid);
            return `<button type="button" class="quiet-btn" data-open-card="${escapeHtml(rid)}">${escapeHtml(rc.abbr)} · ${escapeHtml(rc.titleZh)}</button>`;
          })
          .join("")}
        ${
          card.learnId
            ? `<a class="quiet-btn" href="/learn/?id=${encodeURIComponent(card.learnId)}">前往互动课堂动手跑代码 (${escapeHtml(card.learnId.toUpperCase())})</a>`
            : ""
        }
        ${
          card.readingId
            ? `<a class="quiet-btn" href="/read/?id=${encodeURIComponent(card.readingId)}">前往精读馆阅读双语原文 (${escapeHtml(READING_TITLES[card.readingId] || card.readingId)})</a>`
            : ""
        }
      </div>
    </section>

    <div class="guide-pager">
      ${
        prevCard
          ? `<button type="button" class="pager-btn" data-open-card="${escapeHtml(prevCard.id)}">上一词条：${escapeHtml(prevCard.abbr)} · ${escapeHtml(prevCard.titleZh)}</button>`
          : `<button type="button" class="pager-btn" data-nav-guide="overview">返回演进全景星图</button>`
      }
      ${
        nextCard
          ? `<button type="button" class="pager-btn" data-open-card="${escapeHtml(nextCard.id)}">下一词条：${escapeHtml(nextCard.abbr)} · ${escapeHtml(nextCard.titleZh)}</button>`
          : `<button type="button" class="pager-btn" data-nav-oss="all">查阅 ${(state.data.openSourceMatrix || []).length} 大开源标杆矩阵</button>`
      }
    </div>
  `;
}

/* ==========================================================================
   5. Instant Search Dropdown, Hash Router & Global Event Delegation
   ========================================================================== */

function closeSearchDropdown() {
  const dd = document.getElementById("search-dropdown");
  if (dd) dd.hidden = true;
  state.searchActiveIdx = -1;
}

function renderSearchDropdown(rawQ) {
  const dd = document.getElementById("search-dropdown");
  if (!dd) return;
  const q = rawQ.trim();
  if (!q) {
    closeSearchDropdown();
    return;
  }

  const hits = queryAll(q);
  state.searchHits = hits;
  state.searchActiveIdx = hits.length ? 0 : -1;

  if (!hits.length) {
    dd.innerHTML = `<div class="sd-empty">未找到与「${escapeHtml(q)}」匹配的 AI 词条或开源仓库，试试搜 MCP、Skills、GRPO、Mem0、SWE-bench</div>`;
    dd.hidden = false;
    return;
  }

  dd.innerHTML = hits
    .map((h, idx) => {
      const activeCls = idx === 0 ? "is-active" : "";
      if (h.type === "card") {
        const c = h.card;
        const dim = state.dimMap.get(c.dimension);
        return `
          <button type="button" class="sd-item ${activeCls}" role="option" data-hit-idx="${idx}">
            <div class="sd-item-main">
              <div class="sd-item-title">
                <span class="mono" style="color:var(--accent);">${escapeHtml(c.abbr)}</span>
                <span>${escapeHtml(c.titleZh)}</span>
                ${renderStatusBadge(c.status2026)}
              </div>
              <div class="sd-item-sub">${escapeHtml(c.intuition)}</div>
            </div>
            <span class="badge-dim mono">${escapeHtml(dim ? dim.code : c.dimension)}</span>
          </button>
        `;
      }
      if (h.type === "oss") {
        return `
          <button type="button" class="sd-item ${activeCls}" role="option" data-hit-idx="${idx}">
            <div class="sd-item-main">
              <div class="sd-item-title">
                <span class="mono" style="color:var(--cyan-text);">${escapeHtml(h.row.repo)}</span>
                <span class="badge-tier is-oss">开源选型</span>
              </div>
              <div class="sd-item-sub">${escapeHtml(h.row.positioning)}</div>
            </div>
            <span class="badge-dim mono">${escapeHtml(h.row.dimension.toUpperCase())}</span>
          </button>
        `;
      }
      return `
        <button type="button" class="sd-item ${activeCls}" role="option" data-hit-idx="${idx}">
          <div class="sd-item-main">
            <div class="sd-item-title"><span>工程速答 · ${escapeHtml(h.qa.q)}</span></div>
            <div class="sd-item-sub">${escapeHtml(h.qa.answer)}</div>
          </div>
          <span class="badge-dim mono">Q&amp;A</span>
        </button>
      `;
    })
    .join("");
  dd.hidden = false;
}

function activateSearchHit(idx) {
  const hit = state.searchHits[idx];
  if (!hit) return;
  closeSearchDropdown();
  if (hit.type === "card") {
    navigateTo({ kind: "card", id: hit.card.id });
  } else if (hit.type === "oss") {
    navigateTo({ kind: "oss", dim: hit.row.dimension });
  } else if (hit.type === "qa") {
    const target = hit.qa.jumpView || "overview";
    navigateTo(target === "overview" ? { kind: "overview" } : { kind: "guide", id: target });
  }
}

function resolveUrlRoute() {
  if (!state.data) return;
  const raw = decodeURIComponent((location.hash || "").replace(/^#/, "").trim());
  if (!raw || raw === "overview") {
    navigateTo({ kind: "overview" }, { updateHash: false });
    return;
  }
  if (raw === "timeline" || raw === "chronology") {
    navigateTo({ kind: "timeline", dim: "all", order: "asc" }, { updateHash: false });
    return;
  }
  const ALIAS_TO_GUIDE = {
    "guide-01": "guide-01",
    "context-simulator": "guide-01",
    "guide-02": "guide-02",
    "memory-tooling": "guide-02",
    "guide-03": "guide-03",
    "cua-sandbox": "guide-03",
    "guide-04": "guide-04",
    "harness-evals": "guide-04",
  };
  if (ALIAS_TO_GUIDE[raw]) {
    navigateTo({ kind: "guide", id: ALIAS_TO_GUIDE[raw] }, { updateHash: false });
    return;
  }
  if (raw === "oss" || raw === "open-source") {
    navigateTo({ kind: "oss", dim: "all" }, { updateHash: false });
    return;
  }
  if (raw === "core") {
    navigateTo({ kind: "dict", dim: "all", era: "all", tier: "core", status: "all" }, { updateHash: false });
    return;
  }
  if (raw === "dictionary") {
    navigateTo({ kind: "dict", dim: "all", era: "all", tier: "all", status: "all" }, { updateHash: false });
    return;
  }
  if (state.dimMap.has(raw)) {
    state.openDims.add(raw);
    navigateTo({ kind: "dict", dim: raw, era: "all", tier: "all", status: "all" }, { updateHash: false });
    return;
  }
  if (state.eraMap.has(raw)) {
    navigateTo({ kind: "dict", dim: "all", era: raw, tier: "all", status: "all" }, { updateHash: false });
    return;
  }
  if (state.cardMap.has(raw)) {
    const c = state.cardMap.get(raw);
    state.openDims.add(c.dimension);
    navigateTo({ kind: "card", id: c.id }, { updateHash: false });
    return;
  }
  navigateTo({ kind: "overview" }, { updateHash: false });
}

function saveCardToQuickNote(cardId) {
  const c = state.cardMap.get(cardId);
  if (!c) return;
  if (window.AlusiSync?.openQuickNoteModal) {
    window.AlusiSync.openQuickNoteModal({
      sourceTitle: `AI 图鉴 · ${c.titleZh}`,
      sourceUrl: `${location.origin}${location.pathname}#${encodeURIComponent(c.id)}`,
      snippet: `【${c.abbr} · ${c.titleZh} (${c.titleEn})】\n• 核心直觉：${c.intuition}\n• 形式化签名：${c.formula}\n• 避坑红线：${c.boundaries?.pitfalls || ""}`,
    });
  } else {
    location.href = "/draft/";
  }
}

function wireGlobalEvents() {
  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "paper";
    setTheme(cur === "ink" ? "paper" : "ink");
  });

  document.getElementById("nav-overview-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "overview" });
  });

  document.getElementById("rail-toggle-btn")?.addEventListener("click", () => {
    const rail = document.getElementById("knowledge-rail");
    setMobileRail(!rail?.classList.contains("is-open"));
  });
  document.getElementById("rail-backdrop")?.addEventListener("click", () => setMobileRail(false));

  document.getElementById("rail-core-dict-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "dict", dim: "all", era: "all", tier: "core", status: "all" });
  });
  document.getElementById("rail-oss-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "oss", dim: "all" });
  });
  document.getElementById("rail-all-dict-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "dict", dim: "all", era: "all", tier: "all", status: "all" });
  });

  document.getElementById("quick-note-btn")?.addEventListener("click", () => {
    if (state.view.kind === "card") {
      saveCardToQuickNote(state.view.id);
      return;
    }
    if (window.AlusiSync?.openQuickNoteModal) {
      window.AlusiSync.openQuickNoteModal({
        sourceTitle: "AI 演进与 Agent 能力图鉴",
        sourceUrl: location.href,
        snippet: "",
      });
    } else {
      location.href = "/draft/";
    }
  });

  // Peek drawer controls
  document.getElementById("peek-close-btn")?.addEventListener("click", closePeekDrawer);
  document.getElementById("peek-scrim")?.addEventListener("click", closePeekDrawer);
  document.getElementById("peek-expand-btn")?.addEventListener("click", () => {
    const id = state.peekCardId;
    closePeekDrawer();
    if (id) navigateTo({ kind: "card", id });
  });
  document.getElementById("peek-note-btn")?.addEventListener("click", () => {
    if (state.peekCardId) saveCardToQuickNote(state.peekCardId);
  });

  // Search box events
  const searchInput = document.getElementById("global-search");
  const searchClear = document.getElementById("search-clear");
  const searchKbd = document.getElementById("search-kbd");
  const searchDropdown = document.getElementById("search-dropdown");

  searchInput?.addEventListener("input", () => {
    const hasVal = searchInput.value.trim().length > 0;
    if (searchClear) searchClear.hidden = !hasVal;
    if (searchKbd) searchKbd.hidden = hasVal;
    renderSearchDropdown(searchInput.value);
  });

  searchInput?.addEventListener("focus", () => {
    if (searchInput.value.trim()) renderSearchDropdown(searchInput.value);
  });

  searchInput?.addEventListener("keydown", (e) => {
    if (searchDropdown?.hidden || !state.searchHits.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      state.searchActiveIdx = (state.searchActiveIdx + 1) % state.searchHits.length;
      syncDropdownActive();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      state.searchActiveIdx = (state.searchActiveIdx - 1 + state.searchHits.length) % state.searchHits.length;
      syncDropdownActive();
    } else if (e.key === "Enter" && state.searchActiveIdx >= 0) {
      e.preventDefault();
      activateSearchHit(state.searchActiveIdx);
    }
  });

  function syncDropdownActive() {
    searchDropdown?.querySelectorAll(".sd-item").forEach((el, i) => {
      const active = i === state.searchActiveIdx;
      el.classList.toggle("is-active", active);
      if (active) el.scrollIntoView({ block: "nearest" });
    });
  }

  searchClear?.addEventListener("click", () => {
    if (!searchInput) return;
    searchInput.value = "";
    searchClear.hidden = true;
    if (searchKbd) searchKbd.hidden = false;
    closeSearchDropdown();
    searchInput.focus();
  });

  searchDropdown?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-hit-idx]");
    if (btn) activateSearchHit(Number(btn.dataset.hitIdx));
  });

  // Global keyboard shortcuts (Cmd+K / / / Esc)
  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    } else if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      searchInput?.focus();
    } else if (e.key === "Escape") {
      if (searchDropdown && !searchDropdown.hidden) {
        closeSearchDropdown();
      } else if (state.peekCardId) {
        closePeekDrawer();
      } else {
        setMobileRail(false);
      }
    }
  });

  // Global click delegation for views, peek buttons, filters
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".tb-search-wrap")) {
      closeSearchDropdown();
    }

    const peekEl = e.target.closest("[data-peek]");
    if (peekEl) {
      openPeekDrawer(peekEl.dataset.peek);
      return;
    }

    const guideEl = e.target.closest("[data-nav-guide]");
    if (guideEl) {
      const gid = guideEl.dataset.navGuide;
      if (gid === "overview") navigateTo({ kind: "overview" });
      else if (gid === "timeline") navigateTo({ kind: "timeline", dim: "all", order: "asc" });
      else navigateTo({ kind: "guide", id: gid });
      return;
    }

    const tlDimEl = e.target.closest("[data-tl-dim]");
    if (tlDimEl && state.view.kind === "timeline") {
      navigateTo({ ...state.view, dim: tlDimEl.dataset.tlDim }, { updateHash: false });
      return;
    }

    const tlOrderEl = e.target.closest("[data-tl-order]");
    if (tlOrderEl && state.view.kind === "timeline") {
      navigateTo({ ...state.view, order: tlOrderEl.dataset.tlOrder }, { updateHash: false });
      return;
    }

    const ossEl = e.target.closest("[data-nav-oss]");
    if (ossEl) {
      navigateTo({ kind: "oss", dim: ossEl.dataset.navOss || "all" });
      return;
    }

    const dictShortcut = e.target.closest("[data-open-dict]");
    if (dictShortcut) {
      const mode = dictShortcut.dataset.openDict;
      navigateTo({ kind: "dict", dim: "all", era: "all", tier: mode === "core" ? "core" : "all", status: "all" });
      return;
    }

    const dictDimBtn = e.target.closest("[data-open-dict-dim]");
    if (dictDimBtn) {
      navigateTo({ kind: "dict", dim: dictDimBtn.dataset.openDictDim, era: "all", tier: "all", status: "all" });
      return;
    }

    const filterBtn = e.target.closest("[data-dict-filter]");
    if (filterBtn && state.view.kind === "dict") {
      const [field, val] = filterBtn.dataset.dictFilter.split(":");
      const next = { ...state.view, [field]: val };
      if (field === "tier" && val === "all") next.status = "all";
      navigateTo(next, { updateHash: false });
      return;
    }

    const cardEl = e.target.closest("[data-open-card]");
    if (cardEl) {
      closePeekDrawer();
      navigateTo({ kind: "card", id: cardEl.dataset.openCard });
      return;
    }

    const copyBtn = e.target.closest("[data-copy-link]");
    if (copyBtn) {
      const cid = copyBtn.dataset.copyLink;
      const url = `${location.origin}${location.pathname}#${encodeURIComponent(cid)}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      const old = copyBtn.textContent;
      copyBtn.textContent = "已复制链接";
      setTimeout(() => {
        copyBtn.textContent = old;
      }, 1300);
      return;
    }

    const saveBtn = e.target.closest("[data-save-note]");
    if (saveBtn) {
      saveCardToQuickNote(saveBtn.dataset.saveNote);
    }
  });

  window.addEventListener("hashchange", resolveUrlRoute);
}

/* ==========================================================================
   6. Bootstrap
   ========================================================================== */

async function init() {
  initTheme();
  wireGlobalEvents();
  try {
    const resp = await fetch("/ai-codex.json");
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    state.data = data;
    state.cardMap = new Map((data.cards || []).map((c) => [c.id, c]));
    state.dimMap = new Map((data.dimensions || []).map((d) => [d.id, d]));
    state.eraMap = new Map((data.eras || []).map((e) => [e.id, e]));
    resolveUrlRoute();
  } catch (err) {
    const stage = document.getElementById("stage-content");
    if (stage) {
      stage.innerHTML = `<div class="insight-note"><div class="insight-note-head">知识库数据加载失败</div><p>无法获取 /ai-codex.json（${escapeHtml(err.message)}），请刷新页面重试。</p></div>`;
    }
  }
}

init();
