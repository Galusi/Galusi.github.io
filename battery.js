/**
 * ALUSI LAB — Battery Engineering Knowledge Station (/battery/)
 * Plan A Redesign: Persistent Left Knowledge Tree + 4 Plain-Language Explorable Guides
 * + Distilled 4-Knob Physics Sandbox + Clean Swiss Directory & Borderless Entry Reader.
 */

// ============================================================================
// 1. Theme & Mobile Rail Drawer
// ============================================================================
const themeBtn = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");

function setTheme(theme) {
  const next = theme === "ink" ? "ink" : "paper";
  document.documentElement.setAttribute("data-theme", next);
  try {
    localStorage.setItem("alusi-theme", next);
  } catch {}
  if (themeLabel) themeLabel.textContent = next === "ink" ? "PAPER" : "INK";
}

setTheme(
  (() => {
    try {
      return localStorage.getItem("alusi-theme") || "paper";
    } catch {
      return "paper";
    }
  })()
);

themeBtn?.addEventListener("click", () => {
  const cur = document.documentElement.getAttribute("data-theme");
  setTheme(cur === "ink" ? "paper" : "ink");
});

const railEl = document.getElementById("knowledge-rail");
const railBackdrop = document.getElementById("rail-backdrop");
const railToggleBtn = document.getElementById("rail-toggle-btn");

function setMobileRail(open) {
  if (!railEl || !railBackdrop) return;
  railEl.classList.toggle("is-open", open);
  railBackdrop.hidden = !open;
  railToggleBtn?.setAttribute("aria-expanded", open ? "true" : "false");
}

railToggleBtn?.addEventListener("click", () => {
  setMobileRail(!railEl?.classList.contains("is-open"));
});
railBackdrop?.addEventListener("click", () => setMobileRail(false));

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripArrow(str) {
  return String(str ?? "").replace(/^\s*[↑↓]\s*/, "");
}

// ============================================================================
// 2. State, Guides Registry & Simulator Presets
// ============================================================================
const GUIDES = [
  {
    id: "overview",
    num: "全景",
    shortTitle: "五级物理尺度全景图",
    title: "动力电池工程知识全景地图",
    readTime: "2 分钟导览",
    desc: "从微观材料晶格、极片涂布辊压、电芯九层结构、十道制造工序到 BMS 管理，一张图建立完整坐标系。",
  },
  {
    id: "guide-01",
    num: "01",
    shortTitle: "克容量 · 涂布 CW · 压实 PD",
    title: "一文看懂极片三剑客：克容量、涂布重量 CW 与压实密度 PD",
    readTime: "6 分钟 · 含手算实例与互动沙盒",
    desc: "用“往金属箔摊面糊再擀实”讲透三者物理本质，一步步手算厚度、孔隙率与 N/P 比，再亲手拨动 4 个核心旋钮。",
  },
  {
    id: "guide-02",
    num: "02",
    shortTitle: "电芯类型、九层结构与成组",
    title: "电芯是怎么搭出来的：九层内部横截面、Overhang 与主流形态体系",
    readTime: "5 分钟 · 含九层互动剖面图",
    desc: "逐层拆开铝箔、正负极涂层、隔膜与 SEI/CEI，看懂为什么负极必须比正极大，以及 LFP/三元、圆柱/方形/软包/CTP 怎么选。",
  },
  {
    id: "guide-03",
    num: "03",
    shortTitle: "十道制造工序与极片缺陷",
    title: "一颗电芯的诞生：十道通用制造工序与极片缺陷失效链",
    readTime: "5 分钟 · 含工序步进器",
    desc: "串起制浆、涂布、辊压、分切、卷叠、烘烤注液到阶梯化成与 K 值筛查，看懂针孔、漏箔、毛刺为何会诱发析锂短路。",
  },
  {
    id: "guide-04",
    num: "04",
    shortTitle: "老化机理、无损体检与 BMS",
    title: "电池怎么变老、BMS 怎么管：SEI/析锂跳水、dQ/dV & EIS 与系统控制",
    readTime: "6 分钟 · 连接电化学与算法",
    desc: "讲清 LLI/LAM 衰退与容量跳水拐点，如何用 dQ/dV 和 EIS 不拆电芯看病，以及 BMS 压差均衡、EKF 与阶梯快充 Map。",
  },
];

const MODULE_TO_GUIDE = {
  m1: { id: "guide-01", label: "导读 01 · 克容量、CW 与 PD" },
  m2: { id: "guide-01", label: "导读 01 · 克容量、CW 与 PD" },
  m3: { id: "guide-02", label: "导读 02 · 电芯类型与九层结构" },
  m4: { id: "guide-02", label: "导读 02 · 电芯类型与九层结构" },
  m5: { id: "guide-03", label: "导读 03 · 十道工序与极片缺陷" },
  m6: { id: "guide-04", label: "导读 04 · 老化体检与 BMS" },
  m7: { id: "guide-04", label: "导读 04 · 老化体检与 BMS" },
  m8: { id: "guide-04", label: "导读 04 · 老化体检与 BMS" },
};

const SIM_PRESETS = {
  lfp: {
    label: "LFP + 石墨 (动力/储能)",
    qsCa: 158,
    wCa: 96.5,
    rhoCa: 3.50,
    cwCa: 21.5,
    pdCa: 2.45,
    vNom: 3.20,
    qsAn: 355,
    wAn: 95.5,
    rhoAn: 2.22,
    cwAn: 10.8,
    pdAn: 1.55,
    deltaPct: 1.5,
  },
  ncm811: {
    label: "高镍三元 + 硅碳 (长续航)",
    qsCa: 202,
    wCa: 97.0,
    rhoCa: 4.65,
    cwCa: 19.5,
    pdCa: 3.42,
    vNom: 3.72,
    qsAn: 420,
    wAn: 94.5,
    rhoAn: 2.24,
    cwAn: 10.6,
    pdAn: 1.60,
    deltaPct: 1.5,
  },
  fastcharge: {
    label: "薄涂快充三元 + 快充石墨",
    qsCa: 178,
    wCa: 95.0,
    rhoCa: 4.55,
    cwCa: 13.5,
    pdCa: 3.15,
    vNom: 3.68,
    qsAn: 348,
    wAn: 94.5,
    rhoAn: 2.22,
    cwAn: 7.8,
    pdAn: 1.42,
    deltaPct: 1.5,
  },
};

const CAUSAL_CHAIN = [
  {
    col: "1. 材料先天本征",
    nodes: [
      { id: "qs", sym: "q_s", name: "克容量", cardId: "specific-capacity", note: "1g 活性粉最多存多少锂 (mAh/g)" },
      { id: "w_act", sym: "w_act", name: "活性物占比", cardId: "formulation-ratio", note: "干涂层里活性粉的质量比例 (%)" },
      { id: "rho", sym: "ρ_true", name: "无孔真密度", cardId: "true-density", note: "零气孔时的固相极限密度 (g/cm³)" },
    ],
  },
  {
    col: "2. 极片工艺旋钮",
    nodes: [
      { id: "cw", sym: "CW", name: "涂布重量", cardId: "cw", note: "每 cm² 铺多少干料 (1 mg/cm² = 10 g/m²)" },
      { id: "pd", sym: "PD", name: "压实密度", cardId: "pd", note: "辊压把涂层擀到多紧实 (g/cm³)" },
    ],
  },
  {
    col: "3. 微孔几何与传输",
    nodes: [
      { id: "q_area", sym: "Q_area", name: "单面面容量", cardId: "areal-capacity", note: "Q_area = CW × w_act × q_s ÷ 1000" },
      { id: "thick", sym: "L", name: "单面涂层厚度", cardId: "coating-thickness", note: "L (μm) = 10 × CW ÷ PD" },
      { id: "eps", sym: "ε", name: "极片孔隙率", cardId: "porosity", note: "ε = 1 − PD ÷ ρ_true (装电解液的气孔)" },
      { id: "tau", sym: "τ · κ_eff", name: "迂曲度与有效电导", cardId: "tortuosity", note: "孔越少绕路越远，有效电导按 ε^1.5 衰减" },
    ],
  },
  {
    col: "4. 电芯匹配与表现",
    nodes: [
      { id: "np", sym: "N/P", name: "正负极容量配比", cardId: "np-ratio", note: "N/P = Q_负 ÷ Q_正 (通常 1.05–1.15)" },
      { id: "energy", sym: "Wh/kg·Wh/L", name: "质量与体积比能量", cardId: "energy-density", note: "CW 摊薄铜铝箔死重，PD 压缩总厚度" },
      { id: "plating", sym: "防析锂边界", name: "倍率极化与析锂风险", cardId: "lithium-plating", note: "受涂厚 L、迂曲度 τ 与局部 N/P_min 共同制约" },
    ],
  },
];

const CAUSAL_EDGES = [
  ["qs", "q_area"],
  ["w_act", "q_area"],
  ["w_act", "rho"],
  ["cw", "q_area"],
  ["cw", "thick"],
  ["pd", "thick"],
  ["rho", "eps"],
  ["pd", "eps"],
  ["eps", "tau"],
  ["q_area", "np"],
  ["q_area", "energy"],
  ["thick", "energy"],
  ["pd", "energy"],
  ["thick", "plating"],
  ["tau", "plating"],
  ["np", "plating"],
];

const BLUEPRINT_LAYERS = [
  {
    id: "overhang",
    pill: "09 Overhang 阶梯包覆",
    title: "边缘 Overhang 阶梯包覆（隔膜 > 负极 > 正极）",
    scale: "负极单边比正极宽 0.5–2.0 mm ； 隔膜单边再比负极宽 1.0–2.5 mm",
    role: "正极边缘电场线会向外发散，且卷绕/叠片存在 ±0.1–0.3 mm 机械对位公差。让负极全向包住正极，才能保证正极边缘脱出的每一颗 Li⁺ 对面都有负极晶格接住；隔膜最宽则防止正负极边缘直接碰触短路。",
    risk: "一旦切偏或叠偏导致负极包不住正极（Overhang ≤ 0），正极边缘过来的锂无处可嵌，充电瞬间就会在边缘长出针状金属锂枝晶刺穿隔膜。",
    cardIds: ["overhang", "np-ratio", "lithium-plating"],
  },
  {
    id: "housing",
    pill: "01 外壳/铝塑膜",
    title: "外壳与铝塑膜气密封装层",
    scale: "方形铝壳 0.4–1.0 mm ｜ 圆柱钢壳 0.2–0.6 mm ｜ 软包铝塑膜 113–153 μm",
    role: "隔绝空气中的水分渗入（水分遇到电解液锂盐 LiPF₆ 会水解成强腐蚀性氢氟酸 HF），并为电芯内部提供机械约束与防爆泄压通道。",
    risk: "封口不良或铝塑膜磕碰破损会导致慢性进水产气鼓包、电解液漏液及寿命骤降。",
    cardIds: ["prismatic-blade", "cylindrical-tabless", "pouch-al-film", "tabs-vent-cid"],
  },
  {
    id: "al-foil",
    pill: "02 正极铝箔",
    title: "正极集流体 · 铝箔 (Al)",
    scale: "厚度 10–15 μm（部分涂覆 1 μm 导电炭底涂降低接触内阻）",
    role: "正极处于 3.0–4.35 V 高电位，铝表面会生成致密钝化膜而不被氧化溶解，负责把电子汇集导流至外电路。",
    risk: "不能与铜互换（铜在 >3.1 V 会迅速氧化溶解）；分切若留下超标铝毛刺刺穿隔膜，会引发高发热危险内短路。",
    cardIds: ["current-collectors", "proc-slitting"],
  },
  {
    id: "cathode",
    pill: "03 正极涂层",
    title: "正极多孔活性涂层",
    scale: "单面厚度 55–110 μm ｜ 孔隙率 22%–34%",
    role: "全电池活性锂离子的“原生水源”。由正极颗粒（LFP 或三元）存锂，导电炭黑/碳纳米管（SP/CNT）搭电子高速公路，PVDF 粘结剂固定骨架，孔隙灌满电解液跑离子。",
    risk: "涂得太厚或压得太死会堵住液相离子通道；高电压下过渡金属溶出还会漂到负极破坏 SEI 膜。",
    cardIds: ["lfp-lmfp", "ncm-nca", "cw", "pd", "conductive-agents", "binders"],
  },
  {
    id: "cei",
    pill: "04 正极 CEI 膜",
    title: "正极电解质界面膜 (CEI)",
    scale: "纳米级钝化膜 2–15 nm",
    role: "在高电位正极表面阻挡碳酸酯溶剂被持续催化氧化产气，同时允许 Li⁺ 穿过。",
    risk: "高温或过充导致 CEI 破裂时，产气与界面电荷转移内阻 R_ct 会快速上升。",
    cardIds: ["sei-cei", "electrolyte-additives"],
  },
  {
    id: "separator",
    pill: "05 涂覆隔膜",
    title: "聚烯烃微孔基膜 + 陶瓷涂覆层",
    scale: "PE/PP 基膜 5–12 μm + 氧化铝/勃姆石陶瓷层 1.5–4 μm（孔隙率 ~42%）",
    role: "绝对绝缘电子以防正负极短路，同时靠浸满电解液的亚微米微孔导通 Li⁺。约 130 °C 时 PE 热熔闭孔切断电流，陶瓷骨架则把高温热收缩破膜防线撑到 170 °C 以上。",
    risk: "被毛刺、粉尘异物或锂枝晶刺穿，或超高温熔毁收缩后引发大面积内短路。",
    cardIds: ["separator", "thermal-runaway"],
  },
  {
    id: "sei",
    pill: "06 负极 SEI 膜",
    title: "负极固体电解质界面膜 (SEI)",
    scale: "厚度 5–50 nm（内层致密无机 LiF/Li₂CO₃ + 外层多孔有机锂盐）",
    role: "在首周化成工序生成，具有“只让 Li⁺ 过、不让电子和溶剂分子过”的神奇特性，保护低电位石墨不被溶剂剥离，是决定电池寿命的核心保护膜。",
    risk: "循环膨胀使 SEI 反复破裂重长，会不断吃掉宝贵的活性锂（LLI）；升温到 70–120 °C 时 SEI 最先放热分解，是热失控的第一导火索 T1。",
    cardIds: ["sei-cei", "proc-formation", "lli", "thermal-runaway"],
  },
  {
    id: "anode",
    pill: "07 负极涂层",
    title: "负极多孔涂层（石墨 / 硅碳）",
    scale: "单面厚度 45–90 μm ｜ 压实密度 1.45–1.70 g/cm³ ｜ 孔隙率 25%–35%",
    role: "充电时接纳正极跑过来的 Li⁺（每 6 个碳原子夹住 1 个锂形成 LiC₆），维持接近 0.1 V 的低电位以撑开全电池电压差。",
    risk: "满电电位离 0 V（金属锂析出线）只有不到 0.1 V 的安全距离，低温或猛充极化一大就会跨过 0 V 析出金属锂。",
    cardIds: ["graphite-anode", "silicon-anode", "lithium-plating"],
  },
  {
    id: "cu-foil",
    pill: "08 负极铜箔",
    title: "负极集流体 · 电解铜箔 (Cu)",
    scale: "厚度 4.5–8 μm",
    role: "在接近 0 V 的低电位下，铝会和锂发生合金化反应直接粉化碎裂，唯独铜不与锂合金化，因此负极必须用铜箔。",
    risk: "电池深度亏电过放（单体跌破 ~1.5 V）会把负极电位反拉到 >3.1 V，导致铜箔溶解进电解液，下次一充电就长出铜枝晶把隔膜扎穿！",
    cardIds: ["current-collectors", "bms-voltage-window"],
  },
];

const state = {
  modules: [],
  moduleMap: new Map(),
  quickQuestions: [],
  chemistries: [],
  formFactors: [],
  pipeline: [],
  cards: [],
  cardMap: new Map(),

  // Navigation View:
  // { kind: "overview" } | { kind: "guide", id: "guide-01".."guide-04" }
  // | { kind: "dict", mod: "all"|"m1".."m8", qFilterIds: null|string[], qTitle: "" }
  // | { kind: "card", id: "<cardId>" }
  view: { kind: "overview" },
  openModules: new Set(["m2"]),

  // Search Dropdown State
  searchText: "",
  dropdownIdx: 0,

  // Guide 01 Sandbox & Causal Chain State
  preset: "lfp",
  cwUnit: "mg_cm2",
  cwSide: "single",
  advOpen: false,
  causalNode: "cw",
  sim: { ...SIM_PRESETS.lfp },

  // Guide 02 & Guide 03 Interactive State
  flowMode: "charge",
  bpLayer: "overhang",
  stepIdx: 1, // default highlight Step 02 Coating
};

// ============================================================================
// 3. Search Engine (Guides + 68 Cards)
// ============================================================================
function scoreCard(card, rawQ) {
  const q = String(rawQ || "").toLowerCase().replace(/[·•]/g, " ").trim();
  if (!q) return 1;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (!tokens.length) return 1;

  const idLow = card.id.toLowerCase();
  const abbrLow = (card.abbr || "").toLowerCase();
  const abbrCompact = abbrLow.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
  const zhLow = (card.titleZh || "").toLowerCase();
  const enLow = (card.titleEn || "").toLowerCase();
  const aliasesLow = (card.aliases || []).map((a) => a.toLowerCase());

  for (const tk of tokens) {
    const tkCompact = tk.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
    if (!card._hay.includes(tk) && !(tkCompact.length >= 2 && abbrCompact.includes(tkCompact))) {
      return 0;
    }
  }

  let sc = 10;
  const qCompact = q.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
  if (abbrLow === q || idLow === q || (qCompact && abbrCompact === qCompact)) sc += 120;
  else if (abbrLow.startsWith(q) || idLow.startsWith(q)) sc += 80;

  if (zhLow === q || enLow === q || aliasesLow.some((a) => a === q)) sc += 100;
  else if (zhLow.includes(q) || aliasesLow.some((a) => a.includes(q))) sc += 55;
  else if (enLow.includes(q)) sc += 40;

  if ((card.formula || "").toLowerCase().includes(q)) sc += 20;
  if ((card.intuition || "").toLowerCase().includes(q)) sc += 15;
  return sc;
}

function queryAll(rawQ) {
  const q = String(rawQ || "").trim().toLowerCase();
  if (!q) return [];

  const results = [];
  for (const g of GUIDES) {
    if (g.id === "overview") continue;
    const hay = `${g.shortTitle} ${g.title} ${g.desc}`.toLowerCase();
    if (q.split(/\s+/).every((tk) => hay.includes(tk))) {
      results.push({
        type: "guide",
        id: g.id,
        abbr: `导读 ${g.num}`,
        title: g.shortTitle,
        modLabel: "主线导读",
        desc: g.desc,
        sc: 95,
      });
    }
  }

  for (const c of state.cards) {
    const sc = scoreCard(c, rawQ);
    if (sc > 0) {
      const mod = state.moduleMap.get(c.module);
      results.push({
        type: "card",
        id: c.id,
        abbr: c.abbr,
        title: c.titleZh,
        modLabel: mod ? `${mod.code} ${mod.title}` : c.module.toUpperCase(),
        desc: c.intuition,
        sc,
      });
    }
  }

  results.sort((a, b) => b.sc - a.sc);
  return results.slice(0, 14);
}

// ============================================================================
// 4. Left Persistent Knowledge Tree Rail
// ============================================================================
function renderRail() {
  const guidesNav = document.getElementById("rail-guides-nav");
  if (guidesNav) {
    guidesNav.innerHTML = GUIDES.map((g) => {
      const active =
        (g.id === "overview" && state.view.kind === "overview") ||
        (state.view.kind === "guide" && state.view.id === g.id);
      return `
        <button class="rail-item ${active ? "is-active" : ""}" type="button" data-nav-guide="${escapeHtml(g.id)}">
          <span class="rail-num mono">${escapeHtml(g.num)}</span>
          <span>${escapeHtml(g.shortTitle)}</span>
        </button>`;
    }).join("");
  }

  const allDictBtn = document.getElementById("rail-all-dict-btn");
  if (allDictBtn) {
    allDictBtn.textContent = `全部 ${state.cards.length}`;
  }

  const modNav = document.getElementById("rail-modules-nav");
  if (modNav) {
    modNav.innerHTML = state.modules
      .map((m) => {
        const modCards = state.cards.filter((c) => c.module === m.id);
        const isOpen = state.openModules.has(m.id);
        const isModActive = state.view.kind === "dict" && state.view.mod === m.id;
        return `
        <div class="tree-mod ${isOpen ? "is-open" : ""}" data-tree-mod="${escapeHtml(m.id)}">
          <button class="tree-mod-head ${isModActive ? "is-active" : ""}" type="button" data-click-mod="${escapeHtml(m.id)}">
            <span class="tree-mod-left">
              <svg class="tree-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M6 4L10 8L6 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span class="tree-mod-code mono">${escapeHtml(m.code)}</span>
              <span>${escapeHtml(m.title)}</span>
            </span>
            <span class="tree-mod-count mono">${modCards.length}</span>
          </button>
          <div class="tree-children">
            ${modCards
              .map((c) => {
                const isLeafActive = state.view.kind === "card" && state.view.id === c.id;
                return `
                <button class="tree-leaf ${isLeafActive ? "is-active" : ""}" type="button" data-open-card="${escapeHtml(c.id)}">
                  <span class="tree-leaf-abbr mono">${escapeHtml(c.abbr)}</span>
                  <span>${escapeHtml(c.titleZh)}</span>
                </button>`;
              })
              .join("")}
          </div>
        </div>`;
      })
      .join("");
  }
}

// ============================================================================
// 5. View Renderers (Overview, 4 Explorable Guides, Swiss Directory, Entry)
// ============================================================================
function navigateTo(nextView, { updateHash = true, scrollToId = null } = {}) {
  state.view = nextView;
  setMobileRail(false);

  if (nextView.kind === "card") {
    const c = state.cardMap.get(nextView.id);
    if (c) state.openModules.add(c.module);
  } else if (nextView.kind === "dict" && nextView.mod !== "all") {
    state.openModules.add(nextView.mod);
  }

  if (updateHash) {
    let hash = "";
    if (nextView.kind === "overview") hash = "";
    else if (nextView.kind === "guide") hash = `#${nextView.id}`;
    else if (nextView.kind === "dict") hash = nextView.mod === "all" ? "#codex" : `#${nextView.mod}`;
    else if (nextView.kind === "card") hash = `#${encodeURIComponent(nextView.id)}`;
    history.replaceState(null, "", hash || location.pathname);
  }

  renderRail();
  renderStage();

  requestAnimationFrame(() => {
    if (scrollToId) {
      const target = document.getElementById(scrollToId);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    if (nextView.kind === "card") {
      const activeLeaf = railEl?.querySelector(".tree-leaf.is-active");
      activeLeaf?.scrollIntoView({ block: "nearest" });
    }
  });
}

function renderStage() {
  const root = document.getElementById("stage-content");
  if (!root) return;

  const v = state.view;
  if (v.kind === "overview") root.innerHTML = buildOverviewHtml();
  else if (v.kind === "guide") {
    if (v.id === "guide-01") root.innerHTML = buildGuide01Html();
    else if (v.id === "guide-02") root.innerHTML = buildGuide02Html();
    else if (v.id === "guide-03") root.innerHTML = buildGuide03Html();
    else root.innerHTML = buildGuide04Html();
  } else if (v.kind === "dict") {
    root.innerHTML = buildDictionaryHtml(v);
  } else if (v.kind === "card") {
    root.innerHTML = buildCardSheetHtml(v.id);
  }

  // Hydrate interactive widgets inside active guide
  if (v.kind === "guide" && v.id === "guide-01") {
    hydrateGuide01Sandbox();
  } else if (v.kind === "guide" && v.id === "guide-02") {
    hydrateGuide02Blueprint();
  } else if (v.kind === "guide" && v.id === "guide-03") {
    hydrateGuide03Pipeline();
  }
}

// ----------------------------------------------------------------------------
// View 0: Overview (5-Scale Physical Map + 4 Core Guides + Common Questions)
// ----------------------------------------------------------------------------
function buildOverviewHtml() {
  const coreGuides = GUIDES.filter((g) => g.id !== "overview");
  const scales = [
    {
      name: "1. 材料晶格层",
      sub: "决定先天上限 (M3)",
      desc: "正极提供锂源、负极接纳嵌锂、隔膜阻电子导离子、电解液充当离子介质。材料晶体结构直接锁死了每克粉末最多能存多少电（克容量）和输出几伏电压。",
      terms: [
        ["specific-capacity", "克容量 q_s"],
        ["lfp-lmfp", "LFP 磷酸铁锂"],
        ["ncm-nca", "NCM 三元正极"],
        ["graphite-anode", "石墨负极"],
        ["silicon-anode", "硅碳负极"],
        ["separator", "涂覆隔膜"],
      ],
      guideId: "guide-02",
      guideLabel: "导读 02 →",
    },
    {
      name: "2. 极片涂层层",
      sub: "能量与倍率博弈 (M2)",
      desc: "把活性粉体涂到铜/铝箔上（涂布重量 CW），再用钢辊擀实（压实密度 PD）。涂得越厚能量越高但离子跑得慢；压得越实体积越小但气孔率 ε 越低，还得留足 N/P 配比与 Overhang 余量防析锂。",
      terms: [
        ["cw", "CW 涂布重量"],
        ["pd", "PD 压实密度"],
        ["porosity", "孔隙率 ε"],
        ["tortuosity", "迂曲度 τ"],
        ["np-ratio", "N/P 配比"],
        ["overhang", "Overhang 包覆"],
      ],
      guideId: "guide-01",
      guideLabel: "导读 01 →",
    },
    {
      name: "3. 电芯与成组层",
      sub: "几何形态与性能 (M1·M4)",
      desc: "通过卷绕或 Z 字叠片组装成圆柱（含全极耳）、方形铝壳或软包铝塑膜电芯，对外表现为容量 Ah、内阻 DCR/ACIR 与倍率能力，并经 CTP/CTB 集成为电池包。",
      terms: [
        ["energy-density", "比能量 Wh/kg·Wh/L"],
        ["dcr-acir", "内阻 DCR/ACIR"],
        ["cylindrical-tabless", "圆柱与全极耳"],
        ["prismatic-blade", "方形铝壳"],
        ["winding-vs-stacking", "卷绕 vs 叠片"],
        ["ctp-ctb-ctc", "CTP / CTB 成组"],
      ],
      guideId: "guide-02",
      guideLabel: "导读 02 →",
    },
    {
      name: "4. 十道制造工序层",
      sub: "图纸变实物 (M5·M7)",
      desc: "前段做极片（制浆·涂布·辊压·分切）→ 中段搭电芯（卷叠·焊接真空除水·注液）→ 后段激活定标（阶梯化成·老化筛 K 值·分容）。任何针孔、漏箔或分切毛刺都会埋下析锂短路隐患。",
      terms: [
        ["proc-coating", "涂布与干燥"],
        ["proc-calendering", "辊压致密化"],
        ["proc-formation", "阶梯化成除气"],
        ["self-discharge-k", "自放电 K 值"],
        ["coating-defects", "涂布缺陷图谱"],
        ["calendering-slitting-defects", "波浪边与毛刺"],
      ],
      guideId: "guide-03",
      guideLabel: "导读 03 →",
    },
    {
      name: "5. 老化与 BMS 层",
      sub: "全生命周期管控 (M6·M8)",
      desc: "使用中 SEI 增厚耗锂（LLI）与析锂正反馈会诱发容量跳水；实验室用 dQ/dV 和 EIS 无损诊断病因，实车靠 BMS 把守电压窗口、主被动均衡、EKF 估 SOC、SOP 限功率与阶梯快充防线。",
      terms: [
        ["sei-cei", "SEI 界面膜"],
        ["lithium-plating", "负极析锂"],
        ["dq-dv-ica", "dQ/dV 峰判读"],
        ["eis-drt", "EIS 阻抗谱"],
        ["soc-estimation-ekf", "EKF 估 SOC"],
        ["fast-charge-map", "阶梯快充 Map"],
      ],
      guideId: "guide-04",
      guideLabel: "导读 04 →",
    },
  ];

  const qRouteMap = {
    q1: { kind: "guide", id: "guide-01" },
    q2: { kind: "guide", id: "guide-01" },
    q3: { kind: "card", id: "np-ratio" },
    q4: { kind: "guide", id: "guide-02" },
    q5: { kind: "guide", id: "guide-02" },
    q6: { kind: "card", id: "conductive-agents" },
    q7: { kind: "guide", id: "guide-02" },
    q8: { kind: "guide", id: "guide-03" },
    q9: { kind: "guide", id: "guide-04" },
    q10: { kind: "guide", id: "guide-04" },
  };

  return `
    <h1 class="doc-title">动力电池工程知识站</h1>
    <p class="doc-subtitle">
      这里不堆砌孤立的行业黑话。整套知识按「材料晶格 → 极片涂层 → 电芯结构 → 十道工序 → 老化与 BMS」五级尺度组织：建议先花 15 分钟顺读 4 篇大白话图文导读把骨架串通，平时遇到具体缩写再随时按 <code class="mono">⌘K</code> 或左侧目录秒查 68 个工程词条。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">第一步：四篇主线导读（把零散概念串成因果链）</h2>
      <div class="guide-entry-list">
        ${coreGuides
          .map(
            (g) => `
          <button class="guide-entry" type="button" data-nav-guide="${escapeHtml(g.id)}">
            <div>
              <div class="ge-top">
                <span class="ge-num mono">导读 ${escapeHtml(g.num)}</span>
                <span class="mono">${escapeHtml(g.readTime)}</span>
              </div>
              <h3 class="ge-title">${escapeHtml(g.shortTitle)}</h3>
              <p class="ge-desc">${escapeHtml(g.desc)}</p>
            </div>
          </button>`
          )
          .join("")}
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">第二步：五级物理尺度全景地图（点任意概念直达）</h2>
      <div class="scale-map">
        ${scales
          .map(
            (s) => `
          <div class="scale-row">
            <div>
              <div class="scale-name">${escapeHtml(s.name)}</div>
              <span class="scale-sub mono">${escapeHtml(s.sub)}</span>
            </div>
            <div class="scale-body">
              <div>${escapeHtml(s.desc)}</div>
              <div class="scale-terms">
                ${s.terms
                  .map(
                    ([cid, label]) =>
                      `<button class="text-chip mono" type="button" data-open-card="${escapeHtml(cid)}">${escapeHtml(label)}</button>`
                  )
                  .join("")}
              </div>
            </div>
            <div>
              <button class="quiet-btn mono" type="button" data-nav-guide="${escapeHtml(s.guideId)}">${escapeHtml(s.guideLabel)}</button>
            </div>
          </div>`
          )
          .join("")}
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">高频工程问题直达</h2>
      <div class="faq-list">
        ${state.quickQuestions
          .map((q) => {
            const target = qRouteMap[q.id] || { kind: "dict", mod: "all" };
            const attr =
              target.kind === "guide"
                ? `data-nav-guide="${escapeHtml(target.id)}"`
                : `data-open-card="${escapeHtml(target.id)}"`;
            return `
            <button class="faq-row" type="button" ${attr}>
              <div>
                <div class="faq-q">${escapeHtml(q.q)}</div>
                <span class="faq-a">${escapeHtml(q.answerHint)}</span>
              </div>
              <span class="faq-go mono">查看详解 →</span>
            </button>`;
          })
          .join("")}
      </div>
    </section>
  `;
}

// ----------------------------------------------------------------------------
// View 1: Guide 01 — 克容量 q_s · 涂布重量 CW · 压实密度 PD 耦合导读
// ----------------------------------------------------------------------------
function termBtn(id, text) {
  return `<button class="term-link" type="button" data-open-card="${escapeHtml(id)}">${escapeHtml(text)}</button>`;
}

function buildGuide01Html() {
  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">电池百科全景</button>
        <span>/</span>
        <span>主线导读 01</span>
      </div>
      <div class="doc-actions">
        <span class="mono">预计阅读 6 分钟</span>
      </div>
    </div>

    <h1 class="doc-title">一文看懂极片三剑客：克容量、涂布重量 CW 与压实密度 PD</h1>
    <p class="doc-subtitle">
      为什么改一个涂布或辊压参数，电芯的容量、厚度、内阻和快充析锂风险会跟着一起动？先把生僻公式放一边，我们用最直观的物理画面和一组手算数字把它们彻底串起来。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 物理直觉：往金属箔上「摊面糊，再拿擀面杖压实」</h2>
      <p class="prose-p">
        制造电池极片的过程，本质上就是把活性材料粉末（如磷酸铁锂或三元材料）、导电炭黑和胶水搅成浆料，均匀涂在薄铝箔/铜箔上烘干，最后用大钢辊压紧。<strong>克容量、CW 和 PD 恰好对应这件事的三个步骤</strong>：
      </p>
      <ul class="prose-list">
        <li>
          <strong>${termBtn("specific-capacity", "克容量 q_s")}（单位 <code class="mono">mAh/g</code>）= 粉末本身的“含锂天花板”</strong>：代表 1 克活性粉末最多能可逆吞吐多少毫安时电量。它由材料晶体基因决定——例如磷酸铁锂（LFP）实测约 <code class="mono">158 mAh/g</code>，高镍三元（NCM811）约 <code class="mono">202 mAh/g</code>，石墨负极约 <code class="mono">355 mAh/g</code>。
        </li>
        <li>
          <strong>${termBtn("cw", "涂布重量 CW")}（常称面密度，单位 <code class="mono">mg/cm²</code> 或 <code class="mono">g/m²</code>）= 每平方厘米摊了多少干料</strong>：摊得越多，单位面积能装的电量（${termBtn("areal-capacity", "面容量 Q_area")}）就越大，铜铝箔和隔膜这些“不存电的死重”占比就越低。<strong>看规格书必记两条铁律</strong>：① <code class="mono">1 mg/cm² = 10 g/m²</code>；② 必须问清是<strong>单面净涂重</strong>还是<strong>双面总涂重</strong>（以及含不含集流体箔重）。
        </li>
        <li>
          <strong>${termBtn("pd", "压实密度 PD")}（单位 <code class="mono">g/cm³</code>）= 烘干后拿辊压机擀得多紧实</strong>：刚烘干的涂层像松软的面包，气孔占了一半以上；辊压把它压薄后，表观密度 <code class="mono">PD = 涂重 CW ÷ 涂厚 L</code> 升高。压得越实，同样电量的电芯体积越小（体积能量密度越高），颗粒之间导电接触也越好；但<strong>压太狠会把留给电解液钻进去的气孔挤死</strong>。
        </li>
      </ul>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">2. 一组真实数字，四步手算打通所有公式</h2>
      <p class="prose-p">
        光看字母公式容易晕，我们直接拿产线上最常见的一片 <strong>LFP 磷酸铁锂正极片</strong>手算一遍。假设已知材料参数：克容量 <code class="mono">q_s = 158 mAh/g</code>，配方里活性粉占 <code class="mono">w_act = 96.5%</code>（其余 3.5% 是导电剂和粘结剂），完全没有气孔时的固相${termBtn("true-density", "真密度 ρ_true")}为 <code class="mono">3.50 g/cm³</code>。现在涂布设定<strong>单面干重 <code class="mono">CW = 20.0 mg/cm²</code></strong>（即 <code class="mono">200 g/m²</code>），辊压设定<strong>压实密度 <code class="mono">PD = 2.50 g/cm³</code></strong>：
      </p>

      <div class="worked-sheet">
        <div class="worked-head">手算推演单：从 20 mg/cm² 涂重推导出整芯核心指标</div>
        <div class="worked-steps">
          <div class="worked-step">
            <strong>第一步 · 算每平方厘米能存多少电（面容量 Q_area）</strong>
            <code class="worked-math mono">Q_area = 20.0 mg/cm² × 96.5% × 158 mAh/g ÷ 1000 = 3.05 mAh/cm²</code>
            <span class="worked-note">只有活性粉存电，所以要乘 96.5%；除以 1000 是把毫克 mg 换算成克 g。</span>
          </div>
          <div class="worked-step">
            <strong>第二步 · 算压完之后单面涂层有多厚（涂厚 L）</strong>
            <code class="worked-math mono">L = 10 × CW (mg/cm²) ÷ PD (g/cm³) = 10 × 20.0 ÷ 2.50 = 80.0 μm</code>
            <span class="worked-note">小窍门：如果把 CW 写成 200 g/m²，直接除以 2.50 g/cm³ 就是 80 μm！双面涂布再加上中间 13 μm 铝箔，整张极片总厚 = 80×2 + 13 = 173 μm。</span>
          </div>
          <div class="worked-step">
            <strong>第三步 · 算涂层里还剩多少气孔装电解液（${termBtn("porosity", "孔隙率 ε")} 与 ${termBtn("tortuosity", "迂曲度 τ")}）</strong>
            <code class="worked-math mono">ε = 1 − PD ÷ ρ_true = 1 − 2.50 ÷ 3.50 = 28.6%</code>
            <span class="worked-note">意思是这 80 μm 涂层体积里，71.4% 是固体颗粒，剩下 28.6% 是贯通微孔。若强行把 PD 压到 2.90，孔隙率会跌到 17.1%，电解液吸不进去，锂离子绕路倍数 τ 暴增，快充立刻瘫痪。</span>
          </div>
          <div class="worked-step">
            <strong>第四步 · 算对面石墨负极要铺多少料来接住锂（${termBtn("np-ratio", "N/P 比")}）</strong>
            <code class="worked-math mono">目标 Q_负极 = Q_正极 × N/P (取 1.10) = 3.05 × 1.10 = 3.36 mAh/cm² ⇒ 负极单面 CW ≈ 9.9 mg/cm²</code>
            <span class="worked-note">负极必须多留约 10% 的“空座位”（N/P = 1.08–1.15）。因为产线涂布有 ±1.5% 波动，万一某处正极涂厚了 1.5%、对面负极刚好涂薄了 1.5%，座位一旦小于 1.0，多出来的锂没地方钻，就会在负极表面直接变成金属锂枝晶（${termBtn("lithium-plating", "析锂")}）！</span>
          </div>
        </div>
      </div>
    </section>

    <section id="inline-sandbox" class="prose-section">
      <h2 class="sec-h2">3. 动手推演：拨动 4 个核心工艺旋钮</h2>
      <p class="prose-p">
        试着调高下方的<strong>正极涂重 CW</strong>（观察比能量上升但极片变厚），或者把<strong>正极压实 PD</strong> 一路往右推到底（观察孔隙率跌破 18% 触发孔道闭死红线），也可以切换右上角的单位感受 <code class="mono">mg/cm²</code> 与 <code class="mono">g/m²</code> 的对应关系：
      </p>

      <div class="instrument-frame">
        <div class="inst-toolbar">
          <div id="sb-presets" class="seg-bar" role="group" aria-label="典型体系预设">
            <button class="seg-opt is-active" type="button" data-preset="lfp">LFP + 石墨</button>
            <button class="seg-opt" type="button" data-preset="ncm811">高镍三元 + 硅碳</button>
            <button class="seg-opt" type="button" data-preset="fastcharge">快充薄涂三元</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <div id="sb-unit" class="seg-bar" role="group" aria-label="CW 单位切换">
              <button class="seg-opt is-active mono" type="button" data-unit="mg_cm2">mg/cm²</button>
              <button class="seg-opt mono" type="button" data-unit="g_m2">g/m² (×10)</button>
            </div>
            <div id="sb-side" class="seg-bar" role="group" aria-label="单双面口径">
              <button class="seg-opt is-active" type="button" data-side="single">单面</button>
              <button class="seg-opt" type="button" data-side="double">双面</button>
            </div>
          </div>
        </div>

        <div class="sandbox-cols">
          <!-- Left: 4 Primary Knobs + Progressive Disclosure Advanced Knobs -->
          <div>
            <div class="knob-group">
              <div class="knob-row">
                <label for="k-cw-ca"><span>正极涂布重量 <code class="mono">CW_正</code></span><span id="v-cw-ca" class="knob-val mono"></span></label>
                <input id="k-cw-ca" type="range" min="8.0" max="32.0" step="0.1" />
                <div class="knob-hint mono"><span id="h-cw-min">薄涂快充</span><span id="h-cw-max">厚涂高能量</span></div>
              </div>

              <div class="knob-row">
                <label for="k-pd-ca"><span>正极压实密度 <code class="mono">PD_正</code></span><span id="v-pd-ca" class="knob-val mono"></span></label>
                <input id="k-pd-ca" type="range" min="1.80" max="2.98" step="0.01" />
                <div class="knob-hint mono"><span id="h-pd-min">松散高孔隙</span><span id="h-pd-max">逼近真密度极限</span></div>
              </div>

              <div class="knob-row">
                <label for="k-cw-an"><span>负极涂布重量 <code class="mono">CW_负</code></span><span id="v-cw-an" class="knob-val mono"></span></label>
                <input id="k-cw-an" type="range" min="4.0" max="22.0" step="0.1" />
                <div class="knob-hint mono"><span>调低易致 N/P 不足析锂</span><span>调高增加负极冗余</span></div>
              </div>

              <div class="knob-row">
                <label for="k-delta"><span>产线涂布波动公差 <code class="mono">±δ</code></span><span id="v-delta" class="knob-val mono"></span></label>
                <input id="k-delta" type="range" min="0.5" max="5.0" step="0.1" />
                <div class="knob-hint mono"><span>±0.5% 精密闭环</span><span>±5.0% 宽幅失控</span></div>
              </div>
            </div>

            <details id="sb-adv-details" class="adv-drawer">
              <summary>展开材料本征与负极压实参数（q_s / w_act / PD_负）</summary>
              <div class="adv-knobs">
                <div class="knob-row">
                  <label for="k-qs-ca"><span>正极克容量 <code class="mono">q_s,正</code></span><span id="v-qs-ca" class="knob-val mono"></span></label>
                  <input id="k-qs-ca" type="range" min="135" max="225" step="1" />
                </div>
                <div class="knob-row">
                  <label for="k-w-ca"><span>正极活性物占比 <code class="mono">w_act,正</code></span><span id="v-w-ca" class="knob-val mono"></span></label>
                  <input id="k-w-ca" type="range" min="90.0" max="98.5" step="0.1" />
                </div>
                <div class="knob-row">
                  <label for="k-qs-an"><span>负极克容量 <code class="mono">q_s,负</code> (石墨→硅碳)</span><span id="v-qs-an" class="knob-val mono"></span></label>
                  <input id="k-qs-an" type="range" min="320" max="620" step="1" />
                </div>
                <div class="knob-row">
                  <label for="k-pd-an"><span>负极压实密度 <code class="mono">PD_负</code></span><span id="v-pd-an" class="knob-val mono"></span></label>
                  <input id="k-pd-an" type="range" min="1.20" max="1.82" step="0.01" />
                </div>
              </div>
            </details>
          </div>

          <!-- Right: Clean Swiss Hairline Telemetry -->
          <div>
            <div class="readout-hero">
              <div>
                <div class="rh-label">名义 N/P 配比</div>
                <div id="ro-np" class="rh-val mono">--</div>
                <div id="ro-np-min" class="rh-sub mono">--</div>
              </div>
              <div>
                <div class="rh-label">叠片单元推演比能量</div>
                <div id="ro-whkg" class="rh-val mono">--</div>
                <div id="ro-whl" class="rh-sub mono">--</div>
              </div>
            </div>

            <div class="np-bar-wrap" aria-hidden="true">
              <div class="np-bar-track">
                <span class="np-seg-low"></span>
                <span class="np-seg-ok"></span>
                <span class="np-seg-high"></span>
                <span id="pin-np-min" class="np-pin np-pin-min" title="公差叠加最恶局部 N/P_min"></span>
                <span id="pin-np-nom" class="np-pin np-pin-nom" title="名义 N/P"></span>
              </div>
              <div class="np-bar-scale mono">
                <span>0.95</span>
                <span>1.02 析锂红线</span>
                <span>1.12 理想</span>
                <span>1.20 偏冗余</span>
                <span>1.30</span>
              </div>
            </div>

            <div class="readout-rows mono">
              <div class="ro-row ro-head">
                <span>耦合输出指标</span>
                <span>正极 (Al 13μm)</span>
                <span>负极 (Cu 6μm)</span>
              </div>
              <div class="ro-row">
                <span>单面面容量 Q_area</span>
                <span id="ro-q-ca">--</span>
                <span id="ro-q-an">--</span>
              </div>
              <div class="ro-row">
                <span>单面涂厚 L</span>
                <span id="ro-l-ca">--</span>
                <span id="ro-l-an">--</span>
              </div>
              <div class="ro-row">
                <span>孔隙率 ε</span>
                <span id="ro-eps-ca">--</span>
                <span id="ro-eps-an">--</span>
              </div>
              <div class="ro-row">
                <span>迂曲度 τ / 有效电导</span>
                <span id="ro-tau-ca">--</span>
                <span id="ro-tau-an">--</span>
              </div>
            </div>

            <div id="ro-stack-strip" class="stack-strip" aria-label="重复单元厚度比例"></div>
            <div class="stack-caption mono">
              <span>蓝:正极涂层 · 灰白:隔膜 · 深灰:负极涂层 · 黄:铜箔</span>
              <span id="ro-stack-h">总厚 -- μm</span>
            </div>

            <div id="ro-status" class="status-notice" aria-live="polite"></div>
          </div>
        </div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">4. 全局参数传导速查：点任意节点看“谁决定它、它影响谁”</h2>
      <p class="prose-p">
        把上面涉及的 12 个核心参数排成四列因果链——点击任意一个参数，绿框代表它的<strong>上游决定因素</strong>，橙框代表它<strong>向下游牵动的指标</strong>：
      </p>
      <div id="causal-grid" class="causal-chain-grid"></div>
      <div id="causal-caption" class="detail-readout"></div>
    </section>

    <div class="entry-pager">
      <button class="quiet-btn" type="button" data-nav-guide="overview">← 返回五级全景地图</button>
      <button class="quiet-btn" type="button" data-nav-guide="guide-02">下一篇：02 电芯类型、九层结构与成组 →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 2: Guide 02 — 电芯类型、九层内部结构与成组演进
// ----------------------------------------------------------------------------
function buildGuide02Html() {
  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">电池百科全景</button>
        <span>/</span>
        <span>主线导读 02</span>
      </div>
      <div class="doc-actions">
        <span class="mono">预计阅读 5 分钟</span>
      </div>
    </div>

    <h1 class="doc-title">电芯是怎么搭出来的：九层内部横截面、Overhang 与主流形态体系</h1>
    <p class="doc-subtitle">
      上一篇看懂了单片极片怎么涂、怎么压；这一篇把正极、隔膜、负极和外壳真正叠在一起，看清电芯肚子里的九层结构，以及市面上常说的铁锂/三元、圆柱全极耳/方形/软包和 CTP 到底是什么关系。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 微观横截面解剖：摇椅式穿梭与三个刚性设计铁律</h2>
      <p class="prose-p">
        不论外面的壳子是圆是方，任何锂离子电芯切开后的<strong>最小重复三明治单元</strong>都长下面这样。阅读这张图只需先记住三条工程铁律：
      </p>
      <ul class="prose-list">
        <li><strong>为什么正极必须用铝箔、负极必须用铜箔？</strong> 因为铝在接近 <code class="mono">0 V</code> 的负极低电位下会直接和锂合金化碎成粉末；而铜在 <code class="mono">&gt;3.1 V</code> 的正极高电位下会迅速氧化溶解（这也是电池深度亏电过放会溶铜短路的根源）。</li>
        <li><strong>内电路走离子、外电路走电子</strong>：中间的${termBtn("separator", "微孔隔膜")}只允许电解液里的 <code class="mono">Li⁺</code> 钻过去，严禁电子穿过；电子必须绕道外电路做功。</li>
        <li><strong>边缘阶梯包覆（${termBtn("overhang", "Overhang")}）：隔膜宽度 &gt; 负极宽度 &gt; 正极宽度</strong>。负极每边必须比正极多伸出 <code class="mono">0.5–2.0 mm</code>，确保正极边缘斜着飞出来的锂离子也有负极座位接住，绝不悬空析锂。</li>
      </ul>

      <div class="instrument-frame">
        <div class="inst-toolbar">
          <span style="font-size:13px;color:var(--ink-muted);">点击下方剖面图中的任意层或编号标签查看职责：</span>
          <div id="bp-flow-bar" class="seg-bar" role="group" aria-label="充放电切换">
            <button class="seg-opt is-active" type="button" data-flow="charge">充电态 (Li⁺ 正 → 负)</button>
            <button class="seg-opt" type="button" data-flow="discharge">放电态 (Li⁺ 负 → 正)</button>
          </div>
        </div>

        <div class="bp-svg-box">
          <svg id="bp-svg" class="bp-svg" viewBox="0 0 740 330" role="img" aria-label="锂离子电芯九层横截面与边缘 Overhang 解剖图">
            <defs>
              <marker id="arr-ion" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--accent)" />
              </marker>
              <marker id="arr-el" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="var(--ink-muted)" />
              </marker>
            </defs>

            <!-- External Wire -->
            <g pointer-events="none">
              <path d="M 110 105 L 110 26 L 315 26 M 425 26 L 630 26 L 630 85" fill="none" stroke="var(--rule-strong)" stroke-width="1.6" stroke-dasharray="4 3" />
              <rect x="315" y="13" width="110" height="26" rx="13" fill="var(--surface)" stroke="var(--rule-strong)" />
              <text id="bp-dev-text" x="370" y="30" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="var(--ink)">外部充电机</text>
              <line id="bp-e-line" x1="160" y1="20" x2="285" y2="20" stroke="var(--ink-muted)" stroke-width="1.6" marker-end="url(#arr-el)" />
              <text id="bp-e-text" x="222" y="15" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">电子 e⁻ →</text>
            </g>

            <!-- 01 Housing -->
            <g class="bp-region" data-layer="housing">
              <path d="M 40 54 H 82 V 298 H 658 V 54 H 700 V 314 H 40 Z" fill="var(--bp-housing)" stroke="var(--rule-strong)" />
              <text x="61" y="190" text-anchor="middle" transform="rotate(-90 61 190)" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink-muted)">01 外壳 / 铝塑膜</text>
            </g>

            <!-- 02 Al Foil (y=106..290) -->
            <g class="bp-region" data-layer="al-foil">
              <rect x="88" y="106" width="40" height="184" rx="3" fill="var(--bp-al)" stroke="var(--rule-strong)" />
              <text x="108" y="202" text-anchor="middle" transform="rotate(-90 108 202)" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink)">02 正极铝箔 Al</text>
            </g>

            <!-- 03 Cathode Coating (y=106..290, shortest!) -->
            <g class="bp-region" data-layer="cathode">
              <rect x="130" y="106" width="150" height="184" rx="3" fill="var(--bp-cathode)" stroke="var(--rule-strong)" />
              <g fill="var(--bp-cathode-dot)" stroke="var(--accent)" stroke-opacity="0.35" pointer-events="none">
                <circle cx="166" cy="146" r="16" /><circle cx="208" cy="142" r="14" /><circle cx="248" cy="152" r="16" />
                <circle cx="162" cy="196" r="15" /><circle cx="206" cy="194" r="18" /><circle cx="250" cy="202" r="14" />
                <circle cx="170" cy="246" r="16" /><circle cx="214" cy="248" r="15" /><circle cx="252" cy="248" r="15" />
              </g>
              <text x="205" y="122" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ink)">03 正极涂层</text>
              <text x="205" y="282" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">LFP/三元 + SP/CNT</text>
            </g>

            <!-- 04 CEI -->
            <g class="bp-region" data-layer="cei">
              <rect x="282" y="106" width="22" height="184" rx="2" fill="var(--bp-interphase)" stroke="var(--rule-strong)" />
              <text x="293" y="200" text-anchor="middle" transform="rotate(-90 293 200)" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">04 CEI 膜</text>
            </g>

            <!-- 05 Separator (y=62..294, tallest!) -->
            <g class="bp-region" data-layer="separator">
              <rect x="306" y="62" width="112" height="232" rx="4" fill="var(--bp-sep)" stroke="var(--rule-strong)" />
              <line x1="322" y1="66" x2="322" y2="290" stroke="var(--rule-strong)" stroke-dasharray="3 3" />
              <line x1="402" y1="66" x2="402" y2="290" stroke="var(--rule-strong)" stroke-dasharray="3 3" />
              <text x="362" y="80" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ink)">05 涂覆隔膜</text>
              <text x="362" y="282" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">导 Li⁺ / 绝电子</text>
            </g>

            <!-- 06 SEI (y=84..290) -->
            <g class="bp-region" data-layer="sei">
              <rect x="420" y="84" width="24" height="206" rx="2" fill="var(--bp-interphase)" stroke="var(--rule-strong)" />
              <text x="432" y="192" text-anchor="middle" transform="rotate(-90 432 192)" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">06 SEI 界面膜</text>
            </g>

            <!-- 07 Anode Coating (y=84..290, wider than cathode!) -->
            <g class="bp-region" data-layer="anode">
              <rect x="446" y="84" width="160" height="206" rx="3" fill="var(--bp-anode)" stroke="var(--rule-strong)" />
              <g fill="var(--bp-anode-dot)" stroke="var(--ink-subtle)" stroke-opacity="0.4" pointer-events="none">
                <rect x="466" y="128" width="50" height="22" rx="4" /><rect x="534" y="128" width="50" height="22" rx="4" />
                <rect x="466" y="180" width="50" height="22" rx="4" /><rect x="534" y="180" width="50" height="22" rx="4" />
                <rect x="466" y="232" width="50" height="22" rx="4" /><rect x="534" y="232" width="50" height="22" rx="4" />
              </g>
              <text x="526" y="102" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ink)">07 负极涂层</text>
              <text x="526" y="282" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">层状石墨 / 硅碳</text>
            </g>

            <!-- 08 Cu Foil (y=84..290) -->
            <g class="bp-region" data-layer="cu-foil">
              <rect x="608" y="84" width="40" height="206" rx="3" fill="var(--bp-cu)" stroke="var(--rule-strong)" />
              <text x="628" y="192" text-anchor="middle" transform="rotate(90 628 192)" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink)">08 负极铜箔 Cu</text>
            </g>

            <!-- 09 Stepped Overhang Zone -->
            <g class="bp-region is-selected" data-layer="overhang">
              <rect x="128" y="48" width="480" height="56" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray="4 3" />
              <line x1="132" y1="84" x2="446" y2="84" stroke="var(--accent)" stroke-width="1.1" stroke-dasharray="3 3" />
              <text x="212" y="66" text-anchor="middle" font-size="11" font-weight="650" fill="var(--accent)">09 Overhang 阶梯包覆</text>
              <text x="212" y="80" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">负极高出正极 +0.5~2mm</text>
              <text x="526" y="70" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--ink-muted)">隔膜最高 &gt; 负极 &gt; 正极</text>
            </g>

            <!-- Internal Li+ Shuttle Arrows -->
            <g pointer-events="none">
              <line id="bp-li-1" x1="250" y1="168" x2="485" y2="168" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arr-ion)" />
              <line id="bp-li-2" x1="250" y1="218" x2="485" y2="218" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#arr-ion)" />
              <circle cx="362" cy="168" r="10" fill="var(--accent)" />
              <text x="362" y="171.5" text-anchor="middle" font-size="9.5" font-weight="700" font-family="var(--font-mono)" fill="var(--accent-ink)">Li⁺</text>
              <circle cx="362" cy="218" r="10" fill="var(--accent)" />
              <text x="362" y="221.5" text-anchor="middle" font-size="9.5" font-weight="700" font-family="var(--font-mono)" fill="var(--accent-ink)">Li⁺</text>
            </g>
          </svg>
        </div>

        <div id="bp-pill-list" class="bp-pills"></div>
        <div id="bp-inspector" class="detail-readout" aria-live="polite"></div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">2. 化学体系怎么分：磷酸铁锂、锰铁锂、三元与石墨/硅碳负极</h2>
      <p class="prose-p">
        常说的“铁锂电池”和“三元电池”指的是<strong>正极活性材料</strong>的不同（它们的负极绝大多数都是石墨，高比能车型会在石墨里混掺 5%–15% 的硅碳/硅氧）。点击下表任一行可直接打开对应深度词条：
      </p>
      <div class="table-scroll">
        <table class="swiss-table">
          <thead>
            <tr>
              <th>材料体系</th>
              <th>角色与晶体结构</th>
              <th>实测克容量</th>
              <th>电压平台</th>
              <th>典型压实 PD</th>
              <th>一句话定位与工程短板</th>
            </tr>
          </thead>
          <tbody>
            ${state.chemistries
              .map(
                (c) => `
              <tr class="is-clickable" data-open-card="${escapeHtml(c.cardId)}">
                <td><span class="dict-title">${escapeHtml(c.name)}</span></td>
                <td>${escapeHtml(c.role)} · ${escapeHtml(c.structure)}</td>
                <td class="mono">${escapeHtml(c.practicalQs)}</td>
                <td class="mono">${escapeHtml(c.nominalV)}</td>
                <td class="mono">${escapeHtml(c.typicalPd)}</td>
                <td><strong>优：</strong>${escapeHtml(c.pros)}<br/><strong>短：</strong>${escapeHtml(c.cons)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">3. 外形结构与成组：圆柱全极耳、方形铝壳、软包与 CTP / CTB</h2>
      <p class="prose-p">
        选好材料后，把极片做成电芯有两种内部成型工艺——<strong>${termBtn("winding-vs-stacking", "卷绕（像卷卫生纸一样高速旋转）vs 叠片（像叠扑克牌一样 Z 字堆叠）")}</strong>，再装进三种主流外壳，并一步步省掉冗余模组外壳演进为车电一体化：
      </p>
      <div class="table-scroll">
        <table class="swiss-table">
          <thead>
            <tr>
              <th>电芯形态 / 成组代际</th>
              <th>封装与内部集流</th>
              <th>典型指标</th>
              <th>核心优势与工程取舍</th>
            </tr>
          </thead>
          <tbody>
            ${state.formFactors
              .map(
                (f) => `
              <tr class="is-clickable" data-open-card="${escapeHtml(f.cardId)}">
                <td><span class="dict-title">${escapeHtml(f.name)}</span><span class="dict-en mono">${escapeHtml(f.en)}</span></td>
                <td>${escapeHtml(f.housing)}；${escapeHtml(f.coreStructure)}</td>
                <td class="mono">${escapeHtml(f.metrics)}</td>
                <td><strong>长板：</strong>${escapeHtml(f.pros)}<br/><strong>取舍：</strong>${escapeHtml(f.tradeoffs)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>

    <div class="entry-pager">
      <button class="quiet-btn" type="button" data-nav-guide="guide-01">← 上一篇：01 克容量、涂布 CW 与压实 PD</button>
      <button class="quiet-btn" type="button" data-nav-guide="guide-03">下一篇：03 十道制造工序与极片缺陷链 →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 3: Guide 03 — 十道制造工序与极片缺陷因果链
// ----------------------------------------------------------------------------
function buildGuide03Html() {
  const defectRows = [
    ["针孔 / 气泡", "涂布 (Step 02)", "合浆脱泡不彻底或基材微气泡破裂，露出点状凹坑", "正极针孔减少局部容量；负极针孔使局部 N/P 跌破 1.0，充电在此定点析锂"],
    ["漏箔 / 露白", "涂布 (Step 02)", "供料断流或异物卡模头，直接裸露出亮色铜箔/铝箔", "正极裸铝箔若正对负极极易引发大发热内短路；负极漏铜箔使对面正极脱出锂无处嵌入而严重析锂"],
    ["颗粒划痕", "涂布 (Step 02)", "大团聚颗粒或结皮卡在模头唇口，沿走带方向拉出长条沟槽", "沟槽处涂层减薄，若发生在负极即形成一条连续的局部低 N/P 析锂带"],
    ["厚边 / 肥边", "涂布 (Step 02)", "边缘表面张力与干燥横向回流使极片两侧边缘隆起偏厚", "辊压时边缘承受极端线压力造成颗粒压碎与铝铜箔波浪边，卷绕后边缘内应力集中"],
    ["波浪边 / 颗粒压碎", "辊压 (Step 03)", "涂覆区被轧延拉长而留白极耳区未受压，延展率差使极片边缘呈荷叶波浪状", "卷叠对齐度失控（侵蚀 Overhang）；压碎产生的新鲜裸露表面在循环中疯狂副反应耗锂产气"],
    ["断面金属毛刺", "分切 (Step 04)", "圆刀磨损、间隙不当或激光飞溅，在切口留下 >10–15 μm 尖锐铜/铝毛刺", "卷绕加压后直接刺穿仅十余微米厚的隔膜，轻则自放电 K 值超标，重则触发热失控"],
  ];

  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">电池百科全景</button>
        <span>/</span>
        <span>主线导读 03</span>
      </div>
      <div class="doc-actions">
        <span class="mono">预计阅读 5 分钟</span>
      </div>
    </div>

    <h1 class="doc-title">一颗电芯的诞生：十道通用制造工序与极片缺陷失效链</h1>
    <p class="doc-subtitle">
      电芯的每一项设计指标都是在特定制造工序被永久“锁死”的：涂布锁死 CW，辊压锁死 PD，真空烘烤锁死残余水分，化成锁死 SEI 膜质量，老化锁死自放电 K 值。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 前、中、后三段十道工序交互导览</h2>
      <p class="prose-p">
        整条产线清晰分为三段：<strong>前段（01–04）把粉体做成合格极片</strong>，<strong>中段（05–07）把极片组装入壳并灌满电解液（此阶段电芯还没电）</strong>，<strong>后段（08–10）首次通小电流激活长出 SEI 保护膜，并静置揪出暗藏微短路的次品</strong>。点击下方工序编号逐道查看：
      </p>

      <div class="instrument-frame">
        <div id="step-pill-bar" class="step-pills" role="tablist" aria-label="十道制造工序"></div>
        <div id="step-inspector" class="detail-readout" aria-live="polite"></div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">2. 为什么产线对「水分」和「首次阶梯化成」如此苛刻？</h2>
      <ul class="prose-list">
        <li>
          <strong>高真空烘烤除水红线（&lt; 100–200 ppm）</strong>：在步骤 06 注液前必须抽高真空反复烘烤。因为主流锂盐 <code class="mono">LiPF₆</code> 一遇到微量水就会水解生成强腐蚀性的<strong>氢氟酸（<code class="mono">HF</code>）</strong>，既腐蚀正极溶出金属离子，又啃烂负极 SEI 膜并持续产气。
        </li>
        <li>
          <strong>${termBtn("proc-formation", "阶梯小电流化成")}与负压/加压除气（Step 08）</strong>：刚注完液的电芯负极还是裸露石墨。第一次充电必须用极小倍率（如 <code class="mono">0.02C → 0.05C → 0.1C</code>）慢慢抬升电位，让成膜添加剂（${termBtn("electrolyte-additives", "VC / FEC")}）抢在主溶剂之前均匀还原，织出一层薄而致密的 ${termBtn("sei-cei", "SEI 膜")}；同时必须一边热压一边把成膜产生的乙烯/二氧化碳气泡挤出去，否则气泡卡在极片中间就会形成“无液干斑”，一快充就在气泡边缘析锂。
        </li>
        <li>
          <strong>${termBtn("proc-aging", "静置老化筛 K 值")}（Step 09）</strong>：化成分容后让电芯开路静置数天至十余天，用高精度毫伏表测量每天电压掉多少（${termBtn("self-discharge-k", "压降速率 K = ΔOCV / Δt")}）。凡是 K 值偏离同批均值 <code class="mono">3σ</code> 的离群电芯，肚子里大概率藏着微米级金属毛刺或磁性异物微短路，必须在出厂前拦截剔除。
        </li>
      </ul>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">3. 极片视觉检测（CCD）高频缺陷 → 电化学后果对照表</h2>
      <p class="prose-p">
        做工业视觉或质量分析时，最关键的是看懂<strong>“相机拍到的一个微米/毫米级外观缺陷，装进电芯通电后会引发什么物理灾难”</strong>（详见词条 ${termBtn("coating-defects", "涂布外观缺陷")} 与 ${termBtn("calendering-slitting-defects", "辊压分切缺陷")}）：
      </p>
      <div class="table-scroll">
        <table class="swiss-table">
          <thead>
            <tr>
              <th>典型外观缺陷</th>
              <th>产生工序</th>
              <th>物理成因与视觉特征</th>
              <th>入壳通电后的电化学失效链路</th>
            </tr>
          </thead>
          <tbody>
            ${defectRows
              .map(
                ([name, step, cause, effect]) => `
              <tr>
                <td><strong style="color:var(--ink)">${escapeHtml(name)}</strong></td>
                <td class="mono">${escapeHtml(step)}</td>
                <td>${escapeHtml(cause)}</td>
                <td>${escapeHtml(effect)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>

    <div class="entry-pager">
      <button class="quiet-btn" type="button" data-nav-guide="guide-02">← 上一篇：02 电芯类型、九层结构与成组</button>
      <button class="quiet-btn" type="button" data-nav-guide="guide-04">下一篇：04 老化衰退、无损体检与 BMS →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 4: Guide 04 — 老化衰退、无损体检与 BMS 系统管理
// ----------------------------------------------------------------------------
function buildGuide04Html() {
  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">电池百科全景</button>
        <span>/</span>
        <span>主线导读 04</span>
      </div>
      <div class="doc-actions">
        <span class="mono">预计阅读 6 分钟</span>
      </div>
    </div>

    <h1 class="doc-title">电池怎么变老、BMS 怎么管：老化跳水、无损体检与系统控制</h1>
    <p class="doc-subtitle">
      打通从实验室电化学机理到实车/储能软件控制的最后一公里：电芯寿命衰减的三大元凶是什么？不拆壳怎么做无损体检？BMS 每天在芯片里算的核心参数又是什么？
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 电池变老与“容量跳水”的三大物理元凶</h2>
      <p class="prose-p">
        所有复杂的电池容量衰减（SOH 下降），归根结底都可以拆解为三种基础退化模式，外加一个危险的非线性正反馈拐点：
      </p>
      <ul class="prose-list">
        <li><strong>${termBtn("lli", "活性锂库存损失 (LLI)")} = “往返跑腿的锂离子被扣留了”</strong>：正负极晶格本身还没坏，但循环中 SEI 膜不断破裂重修，或快充析出的金属锂脱离电子接触变成“死锂”，把原本在正负极之间来回搬运电量的活锂永久消耗掉了（初期温和老化大多符合 <code class="mono">√t</code> 平方根规律）。</li>
        <li><strong>${termBtn("lam", "活性物质损失 (LAM)")} = “存锂的停车场塌了”</strong>：颗粒充放电膨胀开裂粉化、粘结剂失效脱落或导电网络断联，导致一部分正极或负极颗粒彻底失联，再也装不进锂。</li>
        <li><strong>${termBtn("conductivity-loss", "阻抗增长与导电损失 (CL)")} = “进出收费站堵车了”</strong>：电解液干涸、界面膜变厚、极耳腐蚀导致内阻 ${termBtn("dcr-acir", "DCR")} 翻倍。哪怕慢放还有容量，一踩大油门电压瞬间掉穿下限，可用功率（SOP）大幅缩水。</li>
        <li><strong>${termBtn("knee-point", "容量非线性跳水拐点 (Knee Point)")}</strong>：前几百圈掉电很慢，突然某几十圈容量断崖暴跌——根源通常是<strong>微孔被副反应产物堵住或电解液局部干涸 → 有效反应面积骤减 → 剩余孔道局部电流密度暴增 → 触发加速析锂 → 死锂进一步堵死孔道</strong>的恶性循环正反馈！</li>
      </ul>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">2. 不拆电芯怎么查病因？三大无损电化学体检表</h2>
      <div class="table-scroll">
        <table class="swiss-table">
          <thead>
            <tr>
              <th>表征方法</th>
              <th>怎么测</th>
              <th>图谱长什么样 &amp; 怎么一眼看出病灶</th>
            </tr>
          </thead>
          <tbody>
            <tr class="is-clickable" data-open-card="dq-dv-ica">
              <td><span class="dict-title">dQ/dV 容量增量分析</span><span class="dict-en mono">ICA / DVA</span></td>
              <td>用 0.05C 极慢倍率恒流充放电，对容量与电压求导</td>
              <td>把平坦的电压平台变成清晰的<strong>相变尖峰</strong>：所有峰整体平移 = <strong>LLI 缺锂</strong>；某个特征峰高度/面积萎缩 = <strong>对应电极发生 LAM</strong>；峰向高电压整体横移且充放对称拉开 = <strong>欧姆内阻升高</strong>。</td>
            </tr>
            <tr class="is-clickable" data-open-card="eis-drt">
              <td><span class="dict-title">EIS 电化学阻抗谱</span><span class="dict-en mono">Nyquist / DRT</span></td>
              <td>从 10 kHz 到 0.01 Hz 施加毫伏级正弦小信号扫频</td>
              <td>按响应快慢把内阻切片成四段：高频实轴截距 = <strong>欧姆内阻 R_ohm</strong>（电解液/集流体）；中高频第一个半圆 = <strong>SEI 膜阻抗</strong>；中低频第二个半圆 = <strong>电荷转移阻抗 R_ct</strong>；低频 45° 斜线 = <strong>固相扩散 Warburg 阻抗</strong>。</td>
            </tr>
            <tr class="is-clickable" data-open-card="hppc">
              <td><span class="dict-title">HPPC 混合脉冲测试</span><span class="dict-en mono">10s / 30s Pulse</span></td>
              <td>在 10%–90% 各 SOC 点和不同温度下打充放电大电流方波脉冲</td>
              <td>由瞬时压降与弛豫曲线标定不同温度、不同 SOC 下的<strong>动态充放电 DCR 与等效电路 RC 参数表</strong>，是电芯厂交付给 BMS 团队最核心的底层参数表。</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">3. BMS 电池管理系统核心管哪五件事？</h2>
      <p class="prose-p">
        把几百颗电芯串并联装进电动车或储能集装箱后，BMS 就是贴身驻守在车载芯片里的“电化学管家”，所有控制算法围绕五条主线展开：
      </p>
      <ul class="prose-list">
        <li>
          <strong>① 守住电压生死护栏（${termBtn("bms-voltage-window", "工作与截止电压窗口")}）</strong>：LFP 通常守 <code class="mono">2.50–3.65 V</code>，三元守 <code class="mono">2.75–4.20/4.35 V</code>。冲顶过充会压塌正极晶格释氧引发${termBtn("thermal-runaway", "热失控")}；跌穿底线深度过放则会把负极铜箔溶解成 <code class="mono">Cu²⁺</code>，下次充电还原出铜枝晶造成内短路。
        </li>
        <li>
          <strong>② 对抗串联木桶效应（${termBtn("cell-consistency-dv", "压差 ΔV")} 与 ${termBtn("cell-balancing", "主被动均衡")}）</strong>：串联包充电时只要最满的 1 颗撞上限就得全包停充，放电时最空的 1 颗见底就得全包断电。<strong>特别避坑</strong>：LFP 在 20%–80% SOC 平台区电压极平，微小采样误差就会骗过阈值，因此 <strong>LFP 严禁在平坦平台区开均衡，只能在充电末端电压陡升膝部（&gt;3.40 V）做末端对齐均衡</strong>。
        </li>
        <li>
          <strong>③ 算准还剩多少电（${termBtn("soc-estimation-ekf", "安时积分 + OCV + EKF 卡尔曼滤波")}）</strong>：单靠电流积分（数步子）会随传感器零漂越积越歪；单查开路电压 OCV 表又受限于需要长时间静置、LFP 平台平坦和充放电迟滞。工程上用 ${termBtn("ecm-p2d-modeling", "Thevenin 1RC/2RC 等效电路")}配合扩展卡尔曼滤波（EKF），一边积分一边拿实测端电压误差实时闭环纠偏。
        </li>
        <li>
          <strong>④ 提前算出未来 10 秒能踩多大油门（${termBtn("sop-power-map", "SOP 峰值功率脉谱")}）</strong>：在电压不越界、电流不超限、SOC 留有余量、温度不析锂四道约束下实时取交集最小值，告诉整车控制器此刻最多允许输出多少千瓦放电功率或回收多少千瓦制动功率。
        </li>
        <li>
          <strong>⑤ 控温差与无析锂快充（${termBtn("thermal-management-dt", "包内温差 ΔT ≤ 3–5 °C")} + ${termBtn("fast-charge-map", "多段阶梯快充 Map")}）</strong>：温度每差 10 °C 老化速度差一倍，温差大会迅速撕裂整包一致性；快充时也不是一根恒流线充到底，而是依据三电极实测与 P2D 仿真标定的二维查表 <code class="mono">I_target(SOC, T)</code>，在低 SOC 大电流猛充，随 SOC 升高负极电位逼近 <code class="mono">0 V</code> 析锂悬崖前逐级踩刹车降流。
        </li>
      </ul>
    </section>

    <div class="entry-pager">
      <button class="quiet-btn" type="button" data-nav-guide="guide-03">← 上一篇：03 十道制造工序与极片缺陷链</button>
      <button class="quiet-btn" type="button" data-open-dict="all">进入八大模块 68 词条速查名录 →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 5: Clean Swiss Dictionary Index Table (All 68 or Per-Module M1..M8)
// ----------------------------------------------------------------------------
function buildDictionaryHtml(v) {
  const activeMod = v.mod || "all";
  const modObj = activeMod !== "all" ? state.moduleMap.get(activeMod) : null;

  const title = modObj ? `${modObj.code} · ${modObj.title}` : "八大模块工程速查词典（全 68 条）";
  const subtitle = modObj
    ? `${modObj.subtitle}。点击表中任一词条进入无框单栏详解页。`
    : "按物理与工程模块归类的一屏速查名录。支持顶部 ⌘K 搜索任意中英文缩写，点击任一行展开完整计算公式与工程控制要点。";

  const modulesToRender = modObj ? [modObj] : state.modules;

  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">电池百科全景</button>
        <span>/</span>
        ${
          modObj
            ? `<button class="crumb-btn" type="button" data-open-dict="all">速查词典</button><span>/</span><span>${escapeHtml(modObj.code)}</span>`
            : `<span>速查词典总表</span>`
        }
      </div>
      <div class="doc-actions">
        <div class="seg-bar" role="tablist" aria-label="模块筛选">
          <button class="seg-opt ${activeMod === "all" ? "is-active" : ""}" type="button" data-open-dict="all">全部</button>
          ${state.modules
            .map(
              (m) =>
                `<button class="seg-opt mono ${activeMod === m.id ? "is-active" : ""}" type="button" data-open-dict="${escapeHtml(m.id)}">${escapeHtml(m.code)}</button>`
            )
            .join("")}
        </div>
      </div>
    </div>

    <h1 class="doc-title">${escapeHtml(title)}</h1>
    <p class="doc-subtitle">${escapeHtml(subtitle)}</p>

    ${modulesToRender
      .map((m) => {
        const list = state.cards.filter((c) => c.module === m.id);
        return `
        <section class="prose-section">
          ${
            !modObj
              ? `<h2 class="sec-h2"><span class="mono" style="color:var(--accent);margin-right:6px;">${escapeHtml(m.code)}</span>${escapeHtml(m.title)} <span class="mono" style="font-size:13px;font-weight:400;color:var(--ink-subtle);">(${list.length})</span></h2>`
              : ""
          }
          <div class="table-scroll">
            <table class="swiss-table">
              <thead>
                <tr>
                  <th style="width:128px;">缩写 / 符号</th>
                  <th style="width:220px;">标准术语</th>
                  <th>一句话人话定义</th>
                </tr>
              </thead>
              <tbody>
                ${list
                  .map(
                    (c) => `
                  <tr class="is-clickable" data-open-card="${escapeHtml(c.id)}">
                    <td class="dict-abbr mono">${escapeHtml(c.abbr)}</td>
                    <td>
                      <span class="dict-title">${escapeHtml(c.titleZh)}</span>
                      <span class="dict-en mono">${escapeHtml(c.titleEn)}</span>
                    </td>
                    <td>${escapeHtml(c.intuition)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>`;
      })
      .join("")}
  `;
}

// ----------------------------------------------------------------------------
// View 6: Single Dictionary Entry Editorial Sheet (Zero Box-in-Box, 66ch)
// ----------------------------------------------------------------------------
function buildCardSheetHtml(cardId) {
  const card = state.cardMap.get(cardId);
  if (!card) return buildOverviewHtml();

  const mod = state.moduleMap.get(card.module);
  const guideBridge = MODULE_TO_GUIDE[card.module];
  const idx = state.cards.findIndex((c) => c.id === card.id);
  const prevCard = idx > 0 ? state.cards[idx - 1] : null;
  const nextCard = idx >= 0 && idx < state.cards.length - 1 ? state.cards[idx + 1] : null;

  const aliasesStr =
    Array.isArray(card.aliases) && card.aliases.length ? ` · 常用叫法：${card.aliases.join(" / ")}` : "";

  const relatedChips = (card.related || [])
    .map((rid) => state.cardMap.get(rid))
    .filter(Boolean)
    .map(
      (rc) =>
        `<button class="text-chip mono" type="button" data-open-card="${escapeHtml(rc.id)}">${escapeHtml(rc.abbr)} · ${escapeHtml(rc.titleZh)}</button>`
    )
    .join("");

  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">全景</button>
        <span>/</span>
        <button class="crumb-btn" type="button" data-open-dict="all">词典</button>
        <span>/</span>
        <button class="crumb-btn" type="button" data-open-dict="${escapeHtml(card.module)}">${escapeHtml(mod ? `${mod.code} ${mod.title}` : card.module)}</button>
      </div>
      <div class="doc-actions">
        <button class="quiet-btn mono" type="button" data-copy-link="${escapeHtml(card.id)}">复制链接</button>
        <button class="quiet-btn" type="button" data-save-note="${escapeHtml(card.id)}">摘录至随手记</button>
      </div>
    </div>

    <h1 class="doc-title">${escapeHtml(card.titleZh)}</h1>
    <p class="doc-subtitle mono" style="font-size:13.5px;">
      <strong style="color:var(--accent)">${escapeHtml(card.abbr)}</strong> · ${escapeHtml(card.titleEn)}${escapeHtml(aliasesStr)}
    </p>

    <p class="entry-lead">${escapeHtml(card.intuition)}</p>

    <section class="prose-section">
      <h2 class="sec-h2">单位换算与公开典型区间</h2>
      <p class="prose-p">${escapeHtml(card.unitAndRange)}</p>

      <h3 class="sec-h3">核心定量关系</h3>
      <pre class="entry-equation mono">${escapeHtml(card.formula)}</pre>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">双向调参取舍</h2>
      <div class="entry-tradeoffs">
        <div>
          <div class="et-col-title">↑ 调高 / 偏大时</div>
          <p class="et-col-body">${escapeHtml(stripArrow(card.tradeoffs?.up))}</p>
        </div>
        <div>
          <div class="et-col-title">↓ 调低 / 偏小时</div>
          <p class="et-col-body">${escapeHtml(stripArrow(card.tradeoffs?.down))}</p>
        </div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">产线过程控制、测试表征与工程落地</h2>
      <p class="prose-p">${escapeHtml(card.engineering)}</p>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">上下游耦合词条与配套导读</h2>
      <div class="scale-terms" style="margin-bottom:14px;">
        ${relatedChips}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        ${
          guideBridge
            ? `<button class="quiet-btn" type="button" data-nav-guide="${escapeHtml(guideBridge.id)}">串联阅读：${escapeHtml(guideBridge.label)} →</button>`
            : ""
        }
        ${
          card.learnId
            ? `<a class="quiet-btn mono" style="text-decoration:none;" href="/learn/?id=${encodeURIComponent(card.learnId)}">前往互动机理课 (${escapeHtml(card.learnId.toUpperCase())}) ↗</a>`
            : ""
        }
      </div>
    </section>

    <div class="entry-pager">
      ${
        prevCard
          ? `<button class="quiet-btn" type="button" data-open-card="${escapeHtml(prevCard.id)}">← ${escapeHtml(prevCard.abbr)} · ${escapeHtml(prevCard.titleZh)}</button>`
          : `<span></span>`
      }
      ${
        nextCard
          ? `<button class="quiet-btn" type="button" data-open-card="${escapeHtml(nextCard.id)}">${escapeHtml(nextCard.abbr)} · ${escapeHtml(nextCard.titleZh)} →</button>`
          : `<span></span>`
      }
    </div>
  `;
}

// ============================================================================
// 6. Interactive Widget Hydration (Guide 01 Sandbox, Guide 02 SVG, Guide 03)
// ============================================================================
function fmtCw(singleMg, withSide = false) {
  const mult = (state.cwSide === "double" ? 2 : 1) * (state.cwUnit === "g_m2" ? 10 : 1);
  const dec = state.cwUnit === "g_m2" ? 0 : 1;
  const unit = state.cwUnit === "g_m2" ? "g/m²" : "mg/cm²";
  const tag = withSide ? (state.cwSide === "double" ? " (双面)" : " (单面)") : "";
  return `${(singleMg * mult).toFixed(dec)} ${unit}${tag}`;
}

function hydrateGuide01Sandbox() {
  const syncControls = () => {
    const s = state.sim;
    const pdSlider = document.getElementById("k-pd-ca");
    if (pdSlider) {
      const minPd = s.rhoCa <= 3.75 ? 1.80 : 2.40;
      const maxPd = Number((s.rhoCa * 0.85).toFixed(2));
      pdSlider.min = minPd.toFixed(2);
      pdSlider.max = maxPd.toFixed(2);
      if (s.pdCa > maxPd) s.pdCa = maxPd;
      if (s.pdCa < minPd) s.pdCa = minPd;
      const minEl = document.getElementById("h-pd-min");
      const maxEl = document.getElementById("h-pd-max");
      if (minEl) minEl.textContent = `${minPd.toFixed(2)} 松散高孔隙`;
      if (maxEl) maxEl.textContent = `${maxPd.toFixed(2)} 过压闭孔极限`;
    }

    const pairs = [
      ["k-cw-ca", s.cwCa],
      ["k-pd-ca", s.pdCa],
      ["k-cw-an", s.cwAn],
      ["k-delta", s.deltaPct],
      ["k-qs-ca", s.qsCa],
      ["k-w-ca", s.wCa],
      ["k-qs-an", s.qsAn],
      ["k-pd-an", s.pdAn],
    ];
    for (const [id, val] of pairs) {
      const el = document.getElementById(id);
      if (el) el.value = String(val);
    }

    const hMin = document.getElementById("h-cw-min");
    const hMax = document.getElementById("h-cw-max");
    if (hMin) hMin.textContent = `${fmtCw(8.0)} 薄涂快充`;
    if (hMax) hMax.textContent = `${fmtCw(32.0)} 厚涂高比能`;

    document.querySelectorAll("#sb-presets .seg-opt").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.preset === state.preset);
    });
    document.querySelectorAll("#sb-unit .seg-opt").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.unit === state.cwUnit);
    });
    document.querySelectorAll("#sb-side .seg-opt").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.side === state.cwSide);
    });
  };

  const recompute = () => {
    const s = state.sim;
    const delta = s.deltaPct / 100;
    const lCa = (10 * s.cwCa) / s.pdCa;
    const lAn = (10 * s.cwAn) / s.pdAn;
    const hCa = 2 * lCa + 13;
    const hAn = 2 * lAn + 6;

    const rawEpsCa = 1 - s.pdCa / s.rhoCa;
    const rawEpsAn = 1 - s.pdAn / s.rhoAn;
    const epsCa = Math.max(0.03, rawEpsCa);
    const epsAn = Math.max(0.03, rawEpsAn);
    const tauCa = Math.pow(epsCa, -0.5);
    const tauAn = Math.pow(epsAn, -0.5);
    const kapCa = Math.pow(epsCa, 1.5);
    const kapAn = Math.pow(epsAn, 1.5);

    const qCa = (s.cwCa * (s.wCa / 100) * s.qsCa) / 1000;
    const qAn = (s.cwAn * (s.wAn / 100) * s.qsAn) / 1000;
    const np = qAn / Math.max(1e-6, qCa);
    const npMin = np * ((1 - delta) / (1 + delta));

    const eMWh = 2 * qCa * s.vNom;
    const poreVol = (2 * lCa * epsCa + 2 * lAn * epsAn + 24 * 0.42) * 1e-4;
    const elyteMg = poreVol * 1.22 * 1.25 * 1000;
    const massG = (2 * s.cwCa + 2 * s.cwAn + 3.51 + 5.376 + 1.30 + elyteMg) / 1000 / 0.85;
    const stackUm = hCa + hAn + 24;
    const thickCm = (stackUm * 1e-4) / 0.82;
    const whKg = eMWh / massG;
    const whL = eMWh / thickCm;

    const setT = (id, t) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };

    setT("v-cw-ca", fmtCw(s.cwCa, true));
    setT("v-pd-ca", `${s.pdCa.toFixed(2)} g/cm³`);
    setT("v-cw-an", fmtCw(s.cwAn, true));
    setT("v-delta", `±${s.deltaPct.toFixed(1)}%`);
    setT("v-qs-ca", `${s.qsCa} mAh/g`);
    setT("v-w-ca", `${s.wCa.toFixed(1)}%`);
    setT("v-qs-an", `${s.qsAn} mAh/g`);
    setT("v-pd-an", `${s.pdAn.toFixed(2)} g/cm³`);

    setT("ro-np", np.toFixed(2));
    setT("ro-np-min", `叠加公差最恶局部 N/P_min = ${npMin.toFixed(2)}`);
    setT("ro-whkg", `${Math.round(whKg)} Wh/kg`);
    setT("ro-whl", `体积比能量 ≈ ${Math.round(whL)} Wh/L`);

    const toPct = (v) => Math.max(1, Math.min(99, ((v - 0.95) / 0.35) * 100));
    const pMin = document.getElementById("pin-np-min");
    const pNom = document.getElementById("pin-np-nom");
    if (pMin) pMin.style.left = `${toPct(npMin).toFixed(1)}%`;
    if (pNom) pNom.style.left = `${toPct(np).toFixed(1)}%`;

    setT("ro-q-ca", `${qCa.toFixed(2)} mAh/cm²`);
    setT("ro-q-an", `${qAn.toFixed(2)} mAh/cm²`);
    setT("ro-l-ca", `${lCa.toFixed(1)} μm`);
    setT("ro-l-an", `${lAn.toFixed(1)} μm`);
    setT("ro-eps-ca", `${(epsCa * 100).toFixed(1)}%`);
    setT("ro-eps-an", `${(epsAn * 100).toFixed(1)}%`);
    setT("ro-tau-ca", `${tauCa.toFixed(2)} (${(kapCa * 100).toFixed(0)}%)`);
    setT("ro-tau-an", `${tauAn.toFixed(2)} (${(kapAn * 100).toFixed(0)}%)`);
    setT("ro-stack-h", `双面重复单元总厚 ${stackUm.toFixed(0)} μm`);

    const strip = document.getElementById("ro-stack-strip");
    if (strip) {
      const segs = [
        ["st-al", (13 / stackUm) * 100],
        ["st-ca", ((2 * lCa) / stackUm) * 100],
        ["st-sep", (24 / stackUm) * 100],
        ["st-an", ((2 * lAn) / stackUm) * 100],
        ["st-cu", (6 / stackUm) * 100],
      ];
      strip.innerHTML = segs
        .map(([cls, w]) => `<span class="${cls}" style="width:${w.toFixed(2)}%"></span>`)
        .join("");
    }

    const statusEl = document.getElementById("ro-status");
    if (statusEl) {
      if (npMin < 1.02) {
        statusEl.className = "status-notice is-err";
        statusEl.textContent = `析锂红线警告：虽然名义 N/P 为 ${np.toFixed(2)}，但扣除 ±${s.deltaPct.toFixed(1)}% 涂布公差后最恶局部 N/P_min 跌至 ${npMin.toFixed(2)} (<1.02)，满充或低温快充极易在局部析出金属锂枝晶。`;
      } else if (rawEpsCa < 0.18 || rawEpsAn < 0.20) {
        statusEl.className = "status-notice is-err";
        statusEl.textContent = `过压孔道闭死警告：压实密度过高导致孔隙率跌至 ${(Math.min(epsCa, epsAn) * 100).toFixed(1)}%，有效液相离子电导仅剩体相电解液的 ${(Math.min(kapCa, kapAn) * 100).toFixed(1)}%，极易引发注液干斑与颗粒压碎。`;
      } else if (np > 1.20) {
        statusEl.className = "status-notice is-warn";
        statusEl.textContent = `配比偏冗余提示：N/P = ${np.toFixed(2)} (>1.20)，富余过多的负极在首周化成会多长 SEI 膜白白消耗正极锂源，拉低首效与比能量。`;
      } else if (lCa > 105 || lAn > 95) {
        statusEl.className = "status-notice is-warn";
        statusEl.textContent = `厚极片扩散提示：单面涂厚达 ${Math.max(lCa, lAn).toFixed(1)} μm，适合低倍率高能量场景；大倍率快充下液相浓差极化会显著增大。`;
      } else {
        statusEl.className = "status-notice is-ok";
        statusEl.textContent = `工程窗口均衡：局部最恶 N/P_min = ${npMin.toFixed(2)} 安全防析锂，正负极孔隙率（${(epsCa * 100).toFixed(1)}% / ${(epsAn * 100).toFixed(1)}%）兼顾电解液浸润与体积能量密度。`;
      }
    }
  };

  const renderCausalChain = () => {
    const grid = document.getElementById("causal-grid");
    const cap = document.getElementById("causal-caption");
    if (!grid || !cap) return;

    const sel = state.causalNode;
    const up = new Set();
    const down = new Set();
    const q1 = [sel];
    while (q1.length) {
      const cur = q1.shift();
      for (const [f, t] of CAUSAL_EDGES) {
        if (t === cur && !up.has(f)) {
          up.add(f);
          q1.push(f);
        }
      }
    }
    const q2 = [sel];
    while (q2.length) {
      const cur = q2.shift();
      for (const [f, t] of CAUSAL_EDGES) {
        if (f === cur && !down.has(t)) {
          down.add(t);
          q2.push(t);
        }
      }
    }

    let selObj = null;
    grid.innerHTML = CAUSAL_CHAIN.map(
      (c) => `
      <div>
        <div class="cc-col-title">${escapeHtml(c.col)}</div>
        ${c.nodes
          .map((n) => {
            if (n.id === sel) selObj = n;
            const cls =
              n.id === sel
                ? "is-sel"
                : up.has(n.id)
                ? "is-up"
                : down.has(n.id)
                ? "is-down"
                : "is-dim";
            const role =
              n.id === sel
                ? "当前选中"
                : up.has(n.id)
                ? "↑ 上游决定因素"
                : down.has(n.id)
                ? "↓ 下游传导影响"
                : "点击查看传导";
            return `
            <button class="cc-node-btn ${cls}" type="button" data-causal-node="${escapeHtml(n.id)}">
              <span><code class="mono">${escapeHtml(n.sym)}</code> ${escapeHtml(n.name)}</span>
              <span class="cc-node-role mono">${role}</span>
            </button>`;
          })
          .join("")}
      </div>`
    ).join("");

    if (selObj) {
      cap.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <div>
            <strong><code class="mono">${escapeHtml(selObj.sym)}</code> ${escapeHtml(selObj.name)}</strong>：${escapeHtml(selObj.note)}
          </div>
          <button class="quiet-btn mono" type="button" data-open-card="${escapeHtml(selObj.cardId)}">查看词条完整公式与控制 →</button>
        </div>`;
    }
  };

  document.getElementById("sb-presets")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-preset]");
    if (!b || !SIM_PRESETS[b.dataset.preset]) return;
    state.preset = b.dataset.preset;
    Object.assign(state.sim, SIM_PRESETS[state.preset]);
    syncControls();
    recompute();
  });

  document.getElementById("sb-unit")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-unit]");
    if (!b) return;
    state.cwUnit = b.dataset.unit;
    syncControls();
    recompute();
  });

  document.getElementById("sb-side")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-side]");
    if (!b) return;
    state.cwSide = b.dataset.side;
    syncControls();
    recompute();
  });

  const knobBindings = [
    ["k-cw-ca", "cwCa"],
    ["k-pd-ca", "pdCa"],
    ["k-cw-an", "cwAn"],
    ["k-delta", "deltaPct"],
    ["k-qs-ca", "qsCa"],
    ["k-w-ca", "wCa"],
    ["k-qs-an", "qsAn"],
    ["k-pd-an", "pdAn"],
  ];
  for (const [id, key] of knobBindings) {
    document.getElementById(id)?.addEventListener("input", (e) => {
      state.sim[key] = Number(e.target.value);
      recompute();
    });
  }

  document.getElementById("causal-grid")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-causal-node]");
    if (!b) return;
    state.causalNode = b.dataset.causalNode;
    renderCausalChain();
  });

  syncControls();
  recompute();
  renderCausalChain();
}

function hydrateGuide02Blueprint() {
  const pillWrap = document.getElementById("bp-pill-list");
  const inspector = document.getElementById("bp-inspector");
  const svg = document.getElementById("bp-svg");

  const renderLayer = () => {
    const layer = BLUEPRINT_LAYERS.find((l) => l.id === state.bpLayer) || BLUEPRINT_LAYERS[0];
    svg?.querySelectorAll(".bp-region").forEach((g) => {
      g.classList.toggle("is-selected", g.dataset.layer === layer.id);
    });
    if (pillWrap) {
      pillWrap.innerHTML = BLUEPRINT_LAYERS.map(
        (l) =>
          `<button class="step-pill ${l.id === layer.id ? "is-active" : ""}" type="button" data-bp-pill="${escapeHtml(l.id)}">${escapeHtml(l.pill)}</button>`
      ).join("");
    }
    if (inspector) {
      const links = layer.cardIds
        .map((cid) => state.cardMap.get(cid))
        .filter(Boolean)
        .map(
          (c) =>
            `<button class="text-chip mono" type="button" data-open-card="${escapeHtml(c.id)}">${escapeHtml(c.abbr)} · ${escapeHtml(c.titleZh)} →</button>`
        )
        .join("");
      inspector.innerHTML = `
        <div><strong>${escapeHtml(layer.title)}</strong> <span class="mono" style="font-size:12.5px;color:var(--ink-subtle);margin-left:8px;">${escapeHtml(layer.scale)}</span></div>
        <div class="dr-grid">
          <div><strong>物理职责：</strong>${escapeHtml(layer.role)}</div>
          <div><strong>失效隐患：</strong>${escapeHtml(layer.risk)}</div>
        </div>
        <div class="scale-terms" style="margin-top:12px;">${links}</div>
      `;
    }
  };

  const renderFlow = () => {
    const chg = state.flowMode === "charge";
    document.querySelectorAll("#bp-flow-bar .seg-opt").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.flow === state.flowMode);
    });
    const dev = document.getElementById("bp-dev-text");
    const eLine = document.getElementById("bp-e-line");
    const eText = document.getElementById("bp-e-text");
    const li1 = document.getElementById("bp-li-1");
    const li2 = document.getElementById("bp-li-2");
    if (dev) dev.textContent = chg ? "外部充电机" : "外部电机 / 负载";
    if (eLine && eText) {
      eLine.setAttribute("x1", chg ? "160" : "285");
      eLine.setAttribute("x2", chg ? "285" : "160");
      eText.textContent = chg ? "电子 e⁻ →" : "← 电子 e⁻";
    }
    if (li1 && li2) {
      li1.setAttribute("x1", chg ? "250" : "485");
      li1.setAttribute("x2", chg ? "485" : "250");
      li2.setAttribute("x1", chg ? "250" : "485");
      li2.setAttribute("x2", chg ? "485" : "250");
    }
  };

  svg?.addEventListener("click", (e) => {
    const g = e.target.closest(".bp-region[data-layer]");
    if (!g) return;
    state.bpLayer = g.dataset.layer;
    renderLayer();
  });
  pillWrap?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-bp-pill]");
    if (!b) return;
    state.bpLayer = b.dataset.bpPill;
    renderLayer();
  });
  document.getElementById("bp-flow-bar")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-flow]");
    if (!b) return;
    state.flowMode = b.dataset.flow;
    renderFlow();
  });

  renderLayer();
  renderFlow();
}

function hydrateGuide03Pipeline() {
  const bar = document.getElementById("step-pill-bar");
  const inspector = document.getElementById("step-inspector");
  if (!bar || !inspector || !state.pipeline.length) return;

  const renderStep = () => {
    const st = state.pipeline[state.stepIdx] || state.pipeline[0];
    bar.innerHTML = state.pipeline
      .map(
        (p, i) =>
          `<button class="step-pill ${i === state.stepIdx ? "is-active" : ""}" type="button" data-step-i="${i}"><span class="mono">${escapeHtml(p.step)}</span> ${escapeHtml(p.name)}</button>`
      )
      .join("");

    const locked = (st.lockedMetrics || [])
      .map((cid) => state.cardMap.get(cid))
      .filter(Boolean)
      .map(
        (c) =>
          `<button class="text-chip mono" type="button" data-open-card="${escapeHtml(c.id)}">${escapeHtml(c.abbr)} · ${escapeHtml(c.titleZh)}</button>`
      )
      .join("");

    inspector.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <div>
          <strong style="font-size:16px;">${escapeHtml(st.step)} · ${escapeHtml(st.name)}</strong>
          <span class="mono" style="font-size:12px;color:var(--ink-subtle);margin-left:8px;">${escapeHtml(st.phase)} · ${escapeHtml(st.en)}</span>
        </div>
        <button class="quiet-btn mono" type="button" data-open-card="${escapeHtml(st.cardId)}">打开该工序深度词条 →</button>
      </div>
      <p style="margin:0 0 10px;color:var(--ink-secondary);">${escapeHtml(st.summary)}</p>
      <div class="dr-grid">
        <div><strong>关键受控参数：</strong>${escapeHtml(st.coreControl)}</div>
        <div><strong>失控典型缺陷：</strong>${escapeHtml(st.defectRisks)}</div>
      </div>
      <div class="scale-terms" style="margin-top:12px;">
        <span style="font-size:12px;color:var(--ink-subtle);align-self:center;">本工序锁定的指标：</span>
        ${locked}
      </div>
    `;
  };

  bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-step-i]");
    if (!b) return;
    state.stepIdx = Number(b.dataset.stepI) || 0;
    renderStep();
  });

  renderStep();
}

// ============================================================================
// 7. Topbar Search Dropdown & Global Event Delegation
// ============================================================================
const searchInput = document.getElementById("global-search");
const searchClear = document.getElementById("search-clear");
const searchKbd = document.getElementById("search-kbd");
const searchDropdown = document.getElementById("search-dropdown");

function closeSearchDropdown() {
  if (searchDropdown) searchDropdown.hidden = true;
}

function renderSearchDropdown() {
  const q = searchInput?.value || "";
  state.searchText = q;
  if (searchClear) searchClear.hidden = !q.trim();
  if (searchKbd) searchKbd.hidden = Boolean(q.trim());
  if (!searchDropdown) return;

  if (!q.trim()) {
    searchDropdown.hidden = true;
    return;
  }

  const hits = queryAll(q);
  state.dropdownIdx = 0;
  searchDropdown.hidden = false;

  if (!hits.length) {
    searchDropdown.innerHTML = `<div class="sd-empty">未检索到包含「${escapeHtml(q.trim())}」的导读或词条</div>`;
    return;
  }

  searchDropdown.innerHTML = hits
    .map(
      (h, i) => `
      <button class="sd-item ${i === 0 ? "is-active" : ""}" type="button" role="option" data-hit-type="${h.type}" data-hit-id="${escapeHtml(h.id)}">
        <div class="sd-top">
          <span class="sd-title"><span class="sd-abbr mono">${escapeHtml(h.abbr)}</span>${escapeHtml(h.title)}</span>
          <span class="sd-mod mono">${escapeHtml(h.modLabel)}</span>
        </div>
        <span class="sd-desc">${escapeHtml(h.desc)}</span>
      </button>`
    )
    .join("");
}

function activateDropdownHit(el) {
  if (!el) return;
  const type = el.dataset.hitType;
  const id = el.dataset.hitId;
  closeSearchDropdown();
  if (searchInput) searchInput.blur();
  if (type === "guide") navigateTo({ kind: "guide", id });
  else navigateTo({ kind: "card", id });
}

function resolveUrlRoute() {
  const params = new URLSearchParams(location.search);
  const qParam = (params.get("q") || "").trim();
  const modParam = (params.get("mod") || "").trim().toLowerCase();
  const rawHash = decodeURIComponent(location.hash || "").replace(/^#/, "").trim();

  if (qParam && searchInput) {
    searchInput.value = qParam;
    const hits = queryAll(qParam);
    if (hits.length) {
      if (hits[0].type === "card") {
        navigateTo({ kind: "card", id: hits[0].id }, { updateHash: false });
        return;
      }
    }
  }

  if (!rawHash) {
    if (modParam && state.moduleMap.has(modParam)) {
      navigateTo({ kind: "dict", mod: modParam }, { updateHash: false });
    } else {
      navigateTo({ kind: "overview" }, { updateHash: false });
    }
    return;
  }

  // Backward-compatible legacy anchors from Homepage / Academy links
  if (rawHash === "overview") {
    navigateTo({ kind: "overview" }, { updateHash: false });
  } else if (rawHash === "workbench") {
    navigateTo({ kind: "guide", id: "guide-01" }, { updateHash: false, scrollToId: "inline-sandbox" });
  } else if (rawHash === "anatomy") {
    navigateTo({ kind: "guide", id: "guide-02" }, { updateHash: false });
  } else if (rawHash === "pipeline") {
    navigateTo({ kind: "guide", id: "guide-03" }, { updateHash: false });
  } else if (["guide-01", "guide-02", "guide-03", "guide-04"].includes(rawHash)) {
    navigateTo({ kind: "guide", id: rawHash }, { updateHash: false });
  } else if (rawHash === "codex" || rawHash === "dict") {
    navigateTo({ kind: "dict", mod: "all" }, { updateHash: false });
  } else if (state.moduleMap.has(rawHash)) {
    navigateTo({ kind: "dict", mod: rawHash }, { updateHash: false });
  } else {
    const cleanCard = rawHash.replace(/^card-/, "");
    if (state.cardMap.has(cleanCard)) {
      navigateTo({ kind: "card", id: cleanCard }, { updateHash: false });
    } else {
      navigateTo({ kind: "overview" }, { updateHash: false });
    }
  }
}

function wireGlobalEvents() {
  document.getElementById("nav-overview-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "overview" });
  });

  document.getElementById("rail-all-dict-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "dict", mod: "all" });
  });

  searchInput?.addEventListener("input", renderSearchDropdown);
  searchInput?.addEventListener("focus", () => {
    if (searchInput.value.trim()) renderSearchDropdown();
  });

  searchInput?.addEventListener("keydown", (e) => {
    if (!searchDropdown || searchDropdown.hidden) {
      if (e.key === "Escape") {
        searchInput.value = "";
        renderSearchDropdown();
        searchInput.blur();
      }
      return;
    }
    const items = [...searchDropdown.querySelectorAll(".sd-item")];
    if (e.key === "ArrowDown" && items.length) {
      e.preventDefault();
      state.dropdownIdx = (state.dropdownIdx + 1) % items.length;
      items.forEach((it, idx) => it.classList.toggle("is-active", idx === state.dropdownIdx));
      items[state.dropdownIdx]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp" && items.length) {
      e.preventDefault();
      state.dropdownIdx = (state.dropdownIdx - 1 + items.length) % items.length;
      items.forEach((it, idx) => it.classList.toggle("is-active", idx === state.dropdownIdx));
      items[state.dropdownIdx]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && items.length) {
      e.preventDefault();
      activateDropdownHit(items[state.dropdownIdx] || items[0]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeSearchDropdown();
      searchInput.blur();
    }
  });

  searchClear?.addEventListener("click", () => {
    if (searchInput) {
      searchInput.value = "";
      renderSearchDropdown();
      searchInput.focus();
    }
  });

  searchDropdown?.addEventListener("click", (e) => {
    const item = e.target.closest(".sd-item");
    if (item) activateDropdownHit(item);
  });

  window.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName || "";
    const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    } else if (e.key === "/" && !inField) {
      e.preventDefault();
      searchInput?.focus();
      searchInput?.select();
    }
  });

  // Topbar Quick Note
  document.getElementById("quick-note-btn")?.addEventListener("click", () => {
    let title = "电池百科 · ALUSI LAB";
    let snippet = "";
    if (state.view.kind === "card") {
      const c = state.cardMap.get(state.view.id);
      if (c) {
        title = `电池百科 · ${c.titleZh}`;
        snippet = `【${c.abbr} · ${c.titleZh}】\n直觉：${c.intuition}\n公式：${c.formula}`;
      }
    }
    window.AlusiSync?.openQuickNoteModal({
      sourceTitle: title,
      sourceUrl: location.href,
      snippet,
    });
  });

  // Delegated navigation & actions
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".tb-search-wrap")) {
      closeSearchDropdown();
    }

    const guideBtn = e.target.closest("[data-nav-guide]");
    if (guideBtn) {
      const gid = guideBtn.dataset.navGuide;
      navigateTo(gid === "overview" ? { kind: "overview" } : { kind: "guide", id: gid });
      return;
    }

    const modTreeBtn = e.target.closest("[data-click-mod]");
    if (modTreeBtn) {
      const mid = modTreeBtn.dataset.clickMod;
      const isAlreadyViewing = state.view.kind === "dict" && state.view.mod === mid;
      if (state.openModules.has(mid) && isAlreadyViewing) {
        state.openModules.delete(mid);
        renderRail();
      } else {
        state.openModules.add(mid);
        navigateTo({ kind: "dict", mod: mid });
      }
      return;
    }

    const dictBtn = e.target.closest("[data-open-dict]");
    if (dictBtn) {
      navigateTo({ kind: "dict", mod: dictBtn.dataset.openDict });
      return;
    }

    const cardBtn = e.target.closest("[data-open-card]");
    if (cardBtn) {
      navigateTo({ kind: "card", id: cardBtn.dataset.openCard });
      return;
    }

    const copyBtn = e.target.closest("[data-copy-link]");
    if (copyBtn) {
      const cid = copyBtn.dataset.copyLink;
      const url = `${location.origin}${location.pathname}#${encodeURIComponent(cid)}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      const old = copyBtn.textContent;
      copyBtn.textContent = "✓ 已复制";
      copyBtn.classList.add("is-ok");
      setTimeout(() => {
        copyBtn.textContent = old;
        copyBtn.classList.remove("is-ok");
      }, 1300);
      return;
    }

    const saveBtn = e.target.closest("[data-save-note]");
    if (saveBtn) {
      const c = state.cardMap.get(saveBtn.dataset.saveNote);
      if (!c) return;
      window.AlusiSync?.openQuickNoteModal({
        sourceTitle: `电池百科 · ${c.titleZh}`,
        sourceUrl: `${location.origin}${location.pathname}#${encodeURIComponent(c.id)}`,
        snippet: `【${c.abbr} · ${c.titleZh} (${c.titleEn})】\n• 直觉：${c.intuition}\n• 关系式：${c.formula}\n• 区间：${c.unitAndRange}`,
      });
    }
  });

  window.addEventListener("hashchange", resolveUrlRoute);
}

// ============================================================================
// 8. Bootstrap
// ============================================================================
async function init() {
  wireGlobalEvents();
  try {
    const resp = await fetch("/battery-codex.json");
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    state.modules = data.modules || [];
    state.moduleMap = new Map(state.modules.map((m) => [m.id, m]));
    state.quickQuestions = data.quickQuestions || [];
    state.chemistries = data.chemistries || [];
    state.formFactors = data.formFactors || [];
    state.pipeline = data.pipeline || [];
    state.cards = (data.cards || []).map((c) => ({
      ...c,
      _hay: [
        c.id,
        c.abbr,
        c.titleZh,
        c.titleEn,
        ...(c.aliases || []),
        c.intuition,
        c.unitAndRange,
        c.formula,
        c.tradeoffs?.up,
        c.tradeoffs?.down,
        c.engineering,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
    }));
    state.cardMap = new Map(state.cards.map((c) => [c.id, c]));

    renderRail();
    resolveUrlRoute();
  } catch (err) {
    const root = document.getElementById("stage-content");
    if (root) {
      root.innerHTML = `<div class="stage-loading">知识库数据加载失败 (${escapeHtml(err?.message || "Network Error")})，请刷新重试。</div>`;
    }
  }
}

init();
