/**
 * ALUSI LAB — Battery Engineering Interactive Field Guide (/battery/)
 * Aesthetic Direction: Precision Hardware Cutaway × Explorable Physics Canvas
 * - Instrument 1: Live Porous Electrode Micro-Compression, Tortuosity & Li-Dendrite SVG
 * - Instrument 2: LFP vs NCM Real V–SOC Plateau & Voltage-Noise Error Magnifier
 * - Instrument 3: 3-Panel Aging CT (dQ/dV + EIS Nyquist) & BMS Fast-Charge Oscilloscope
 * - Non-Disruptive Right-Side Term Peek Drawer + 3-Tier Cognitive Priority Filtering
 */

// ============================================================================
// 1. Theme, Mobile Rail & Right-Side Peek Drawer Controls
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
// 2. Cognitive Priority Tiering (16 Core Foundation Terms) & Guides Metadata
// ============================================================================
const CORE_16_IDS = new Set([
  "specific-capacity",
  "nominal-capacity",
  "energy-density",
  "ocv-working-voltage",
  "dcr-acir",
  "c-rate",
  "soc-soh-dod",
  "cw",
  "pd",
  "porosity",
  "np-ratio",
  "overhang",
  "lfp-lmfp",
  "ncm-nca",
  "graphite-anode",
  "sei-cei",
]);

function getCardTier(card) {
  if (CORE_16_IDS.has(card.id)) {
    return { key: "core", label: "核心必懂", cls: "tier-core" };
  }
  if (["m6", "m7", "m8"].includes(card.module)) {
    return { key: "adv", label: "诊断与 BMS", cls: "tier-adv" };
  }
  return { key: "process", label: "工艺与结构", cls: "tier-process" };
}

const GUIDES = [
  {
    id: "overview",
    num: "全景",
    shortTitle: "五级物理尺度全景图",
    title: "动力电池工程知识全景地图",
    readTime: "2 分钟全局导览",
    desc: "按「材料晶格 → 极片涂层 → 电芯结构 → 十道制造 → 老化与 BMS」五级尺度建立全局坐标。",
  },
  {
    id: "guide-01",
    num: "01",
    shortTitle: "克容量 · 涂布 CW · 压实 PD",
    title: "极片三剑客：克容量、涂布重量 CW 与压实密度 PD",
    readTime: "含微观动态压实截面仪",
    desc: "手算 20 mg/cm² 真实算例，并拖动滑块亲眼观察极片涂厚伸缩、辊压挤压微孔、离子绕路迂曲度与局部析锂枝晶。",
  },
  {
    id: "guide-02",
    num: "02",
    shortTitle: "类型、九层结构与电压曲线",
    title: "电芯类型、九层解剖与 LFP vs 三元电压平台曲线",
    readTime: "含九层解剖图 & V-SOC 误差仪",
    desc: "拆开九层横截面看懂铝铜箔与 Overhang 铁律，在真实电压曲线上拖动 ±10 mV 误差带秒懂铁锂与三元的本质差异。",
  },
  {
    id: "guide-03",
    num: "03",
    shortTitle: "十道制造工序与极片缺陷",
    title: "一颗电芯的诞生：十道通用制造工序与极片缺陷失效链",
    readTime: "含十道工序步进台",
    desc: "串起制浆、涂布、辊压、分切、烘烤除水到阶梯化成与 K 值筛查，看懂针孔、漏箔、毛刺为何演变成析锂短路。",
  },
  {
    id: "guide-04",
    num: "04",
    shortTitle: "老化体检示波器与 BMS",
    title: "电池老化跳水、无损 CT 体检示波器与 BMS 核心控制",
    readTime: "含 dQ/dV · EIS · 快充三联示波器",
    desc: "一键切换新电芯、缺锂 LLI、极片失活 LAM 与低温高阻工况，直观对比 dQ/dV 峰位移、EIS 半圆膨胀与阶梯快充降流。",
  },
];

const MODULE_TO_GUIDE = {
  m1: { id: "guide-01", label: "导读 01 · 极片微观压实与耦合" },
  m2: { id: "guide-01", label: "导读 01 · 极片微观压实与耦合" },
  m3: { id: "guide-02", label: "导读 02 · 电芯结构与电压平台曲线" },
  m4: { id: "guide-02", label: "导读 02 · 电芯结构与电压平台曲线" },
  m5: { id: "guide-03", label: "导读 03 · 十道工序与极片缺陷" },
  m6: { id: "guide-04", label: "导读 04 · 老化示波器与 BMS" },
  m7: { id: "guide-04", label: "导读 04 · 老化示波器与 BMS" },
  m8: { id: "guide-04", label: "导读 04 · 老化示波器与 BMS" },
};

const SIM_PRESETS = {
  lfp: {
    label: "LFP + 石墨",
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
    label: "高镍三元 + 硅碳",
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
    label: "快充薄涂三元",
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
    pill: "09 Overhang 包覆",
    title: "边缘 Overhang 阶梯包覆（隔膜 > 负极 > 正极）",
    scale: "负极单边比正极宽 0.5–2.0 mm ； 隔膜单边再比负极宽 1.0–2.5 mm",
    role: "正极边缘电场线会向外发散，且卷绕/叠片存在 ±0.1–0.3 mm 机械对位公差。让负极全向包住正极，才能保证正极边缘脱出的每一颗 Li⁺ 对面都有负极晶格接住；隔膜最宽则锁死边缘直通短路。",
    risk: "一旦切偏或叠偏导致负极包不住正极（Overhang ≤ 0），边缘飞过来的锂无处可嵌，充电瞬间长出针状金属锂枝晶刺穿隔膜。",
    cardIds: ["overhang", "np-ratio", "lithium-plating"],
  },
  {
    id: "housing",
    pill: "01 外壳封装",
    title: "外壳与铝塑膜气密封装层",
    scale: "方形铝壳 0.4–1.0 mm ｜ 圆柱钢壳 0.2–0.6 mm ｜ 软包铝塑膜 113–153 μm",
    role: "隔绝空气水分渗入（水分遇锂盐 LiPF₆ 会水解生成强腐蚀性氢氟酸 HF），并提供结构约束与防爆泄压通道。",
    risk: "封口不良或铝塑膜破损会导致慢性进水产气鼓包、漏液及寿命骤降。",
    cardIds: ["prismatic-blade", "cylindrical-tabless", "pouch-al-film", "tabs-vent-cid"],
  },
  {
    id: "al-foil",
    pill: "02 正极铝箔",
    title: "正极集流体 · 铝箔 (Al)",
    scale: "厚度 10–15 μm（部分带 1 μm 涂炭层降接触内阻）",
    role: "在 3.0–4.35 V 高电位下铝表面生成致密钝化层而不溶解，负责把电子汇集导流至外电路。",
    risk: "分切若留下超标铝毛刺刺穿隔膜，会引发高发热危险内短路。",
    cardIds: ["current-collectors", "proc-slitting"],
  },
  {
    id: "cathode",
    pill: "03 正极涂层",
    title: "正极多孔活性涂层",
    scale: "单面厚度 55–110 μm ｜ 孔隙率 22%–34%",
    role: "全电池活性锂的原生水源。正极颗粒存锂，SP/CNT 搭导电网络，PVDF 粘结骨架，微孔灌满电解液跑离子。",
    risk: "过厚或过压会堵死液相孔道；高电压过渡金属溶出还会迁移毒化负极 SEI。",
    cardIds: ["lfp-lmfp", "ncm-nca", "cw", "pd", "conductive-agents", "binders"],
  },
  {
    id: "cei",
    pill: "04 正极 CEI 膜",
    title: "正极电解质界面膜 (CEI)",
    scale: "纳米级钝化膜 2–15 nm",
    role: "在高电位正极表面阻挡溶剂被持续催化氧化产气，同时允许 Li⁺ 穿过。",
    risk: "高温或过充破裂时产气与界面电荷转移内阻 R_ct 快速上升。",
    cardIds: ["sei-cei", "electrolyte-additives"],
  },
  {
    id: "separator",
    pill: "05 涂覆隔膜",
    title: "聚烯烃微孔基膜 + 陶瓷涂覆层",
    scale: "PE/PP 基膜 5–12 μm + 氧化铝陶瓷层 1.5–4 μm",
    role: "绝对绝缘电子防短路，靠微孔导通 Li⁺；~130 °C 时 PE 热熔闭孔断流，陶瓷骨架把破膜防线撑到 170 °C+。",
    risk: "被毛刺、异物或枝晶刺穿，或超高温收缩熔毁引发内短路。",
    cardIds: ["separator", "thermal-runaway"],
  },
  {
    id: "sei",
    pill: "06 负极 SEI 膜",
    title: "负极固体电解质界面膜 (SEI)",
    scale: "厚度 5–50 nm（致密无机内层 LiF/Li₂CO₃ + 多孔有机外层）",
    role: "首周化成生成，“导 Li⁺ 而绝缘电子”，阻止溶剂共嵌入剥离石墨片层，决定日历与循环寿命。",
    risk: "反复破裂重长会持续吞噬活性锂（LLI）；70–120 °C 时最先放热分解，是热失控起点 T1。",
    cardIds: ["sei-cei", "proc-formation", "lli", "thermal-runaway"],
  },
  {
    id: "anode",
    pill: "07 负极涂层",
    title: "负极多孔涂层（石墨 / 硅碳）",
    scale: "单面厚度 45–90 μm ｜ 压实密度 1.45–1.70 g/cm³",
    role: "充电接纳 Li⁺（LiC₆），维持 ~0.1 V 低电位以撑大整芯输出电压。",
    risk: "满嵌电位距 0 V 析锂线仅 ~0.08 V，低温或猛充极化过大即跨过 0 V 析出金属锂。",
    cardIds: ["graphite-anode", "silicon-anode", "lithium-plating"],
  },
  {
    id: "cu-foil",
    pill: "08 负极铜箔",
    title: "负极集流体 · 电解铜箔 (Cu)",
    scale: "厚度 4.5–8 μm",
    role: "低电位下铝会与锂合金化粉化，唯独铜不与锂合金化，因此负极必须用铜箔。",
    risk: "深度亏电过放（<1.5 V）会把负极电位反拉至 >3.1 V 使铜溶解，复充时还原成铜枝晶刺穿隔膜。",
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

  // View: { kind: "overview" } | { kind: "guide", id } | { kind: "dict", mod, tier } | { kind: "card", id }
  view: { kind: "overview" },
  openModules: new Set(["m2"]),
  peekCardId: null,

  // Search
  dropdownIdx: 0,

  // Instrument 1 (Guide 01 Micro-Compression & Sandbox)
  preset: "lfp",
  cwUnit: "mg_cm2",
  cwSide: "single",
  causalNode: "cw",
  sim: { ...SIM_PRESETS.lfp },

  // Instrument 2 (Guide 02 V-SOC Plateau & Blueprint)
  vsocTarget: 52, // % SOC
  vsocErrMv: 10, // ±mV
  flowMode: "charge",
  bpLayer: "overhang",

  // Guide 03 Stepper
  stepIdx: 1,

  // Instrument 3 (Guide 04 3-Panel CT & BMS Oscilloscope)
  ctMode: "bol", // "bol" | "lli" | "lam" | "cold"
};

// ============================================================================
// 3. Non-Disruptive Right-Side Term Peek Drawer
// ============================================================================
const peekDrawer = document.getElementById("peek-drawer");
const peekScrim = document.getElementById("peek-scrim");
const peekBody = document.getElementById("peek-body");
const peekTierWrap = document.getElementById("peek-tier-wrap");

function openPeekDrawer(cardId) {
  const card = state.cardMap.get(cardId);
  if (!card || !peekDrawer || !peekBody || !peekScrim) return;

  state.peekCardId = card.id;
  const mod = state.moduleMap.get(card.module);
  const tier = getCardTier(card);

  if (peekTierWrap) {
    peekTierWrap.innerHTML = `
      <span class="tier-pill ${tier.cls}">${escapeHtml(tier.label)}</span>
      <span class="mono" style="font-size:11.5px;color:var(--ink-subtle);margin-left:6px;">${escapeHtml(mod ? `${mod.code} ${mod.title}` : card.module)}</span>
    `;
  }

  const relHtml = (card.related || [])
    .map((rid) => state.cardMap.get(rid))
    .filter(Boolean)
    .map(
      (rc) =>
        `<button class="text-chip mono" type="button" data-peek-card="${escapeHtml(rc.id)}">${escapeHtml(rc.abbr)} · ${escapeHtml(rc.titleZh)}</button>`
    )
    .join("");

  peekBody.innerHTML = `
    <h2 class="peek-title">${escapeHtml(card.titleZh)}</h2>
    <div class="peek-sub mono"><strong style="color:var(--accent)">${escapeHtml(card.abbr)}</strong> · ${escapeHtml(card.titleEn)}</div>

    <p class="peek-lead">${escapeHtml(card.intuition)}</p>

    <div class="peek-sec">
      <h3 class="peek-sec-h">单位换算与典型区间</h3>
      <p class="peek-p">${escapeHtml(card.unitAndRange)}</p>
    </div>

    <div class="peek-sec">
      <h3 class="peek-sec-h">核心定量关系</h3>
      <pre class="entry-equation mono" style="margin-top:6px;">${escapeHtml(card.formula)}</pre>
    </div>

    <div class="peek-sec">
      <h3 class="peek-sec-h">双向调参取舍</h3>
      <p class="peek-p" style="margin-bottom:8px;"><strong>↑ 调高：</strong>${escapeHtml(stripArrow(card.tradeoffs?.up))}</p>
      <p class="peek-p"><strong>↓ 调低：</strong>${escapeHtml(stripArrow(card.tradeoffs?.down))}</p>
    </div>

    <div class="peek-sec">
      <h3 class="peek-sec-h">工程控制与测试要点</h3>
      <p class="peek-p">${escapeHtml(card.engineering)}</p>
    </div>

    <div class="peek-sec">
      <h3 class="peek-sec-h">继续顺藤摸瓜（点击在抽屉内直接切换）</h3>
      <div class="scale-terms">${relHtml}</div>
    </div>
  `;

  peekScrim.hidden = false;
  peekDrawer.classList.add("is-open");
  peekDrawer.setAttribute("aria-hidden", "false");
  peekBody.scrollTop = 0;
}

function closePeekDrawer() {
  if (!peekDrawer || !peekScrim) return;
  peekDrawer.classList.remove("is-open");
  peekDrawer.setAttribute("aria-hidden", "true");
  peekScrim.hidden = true;
  state.peekCardId = null;
}

document.getElementById("peek-close-btn")?.addEventListener("click", closePeekDrawer);
peekScrim?.addEventListener("click", closePeekDrawer);
document.getElementById("peek-expand-btn")?.addEventListener("click", () => {
  const id = state.peekCardId;
  closePeekDrawer();
  if (id) navigateTo({ kind: "card", id });
});
document.getElementById("peek-note-btn")?.addEventListener("click", () => {
  const c = state.cardMap.get(state.peekCardId);
  if (!c) return;
  window.AlusiSync?.openQuickNoteModal({
    sourceTitle: `电池百科 · ${c.titleZh}`,
    sourceUrl: `${location.origin}${location.pathname}#${encodeURIComponent(c.id)}`,
    snippet: `【${c.abbr} · ${c.titleZh} (${c.titleEn})】\n• 直觉：${c.intuition}\n• 公式：${c.formula}`,
  });
});

// ============================================================================
// 4. Search Engine & Left Persistent Knowledge Tree Rail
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
        modLabel: "主线图解",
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

  const coreBtn = document.getElementById("rail-core-dict-btn");
  const allBtn = document.getElementById("rail-all-dict-btn");
  if (coreBtn) {
    coreBtn.classList.toggle("is-active", state.view.kind === "dict" && state.view.tier === "core");
  }
  if (allBtn) {
    allBtn.textContent = `全 ${state.cards.length}`;
    allBtn.classList.toggle(
      "is-active",
      state.view.kind === "dict" && state.view.mod === "all" && (!state.view.tier || state.view.tier === "all")
    );
  }

  const modNav = document.getElementById("rail-modules-nav");
  if (modNav) {
    modNav.innerHTML = state.modules
      .map((m) => {
        const modCards = state.cards.filter((c) => c.module === m.id);
        const isOpen = state.openModules.has(m.id);
        const isModActive = state.view.kind === "dict" && state.view.mod === m.id;
        return `
        <div class="tree-mod ${isOpen ? "is-open" : ""}">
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
                const isCore = CORE_16_IDS.has(c.id);
                return `
                <button class="tree-leaf ${isLeafActive ? "is-active" : ""}" type="button" data-open-card="${escapeHtml(c.id)}" title="${isCore ? "核心必懂基础词条" : ""}">
                  <span class="tree-leaf-main">
                    <span class="tree-leaf-abbr mono">${escapeHtml(c.abbr)}</span>
                    <span>${escapeHtml(c.titleZh)}</span>
                  </span>
                  ${isCore ? `<span class="core-dot" aria-hidden="true"></span>` : ""}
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
// 5. Navigation & View Builders
// ============================================================================
function navigateTo(nextView, { updateHash = true, scrollToId = null } = {}) {
  state.view = nextView;
  setMobileRail(false);
  closePeekDrawer();

  if (nextView.kind === "card") {
    const c = state.cardMap.get(nextView.id);
    if (c) state.openModules.add(c.module);
  } else if (nextView.kind === "dict" && nextView.mod && nextView.mod !== "all") {
    state.openModules.add(nextView.mod);
  }

  if (updateHash) {
    let hash = "";
    if (nextView.kind === "overview") hash = "";
    else if (nextView.kind === "guide") hash = `#${nextView.id}`;
    else if (nextView.kind === "dict") {
      if (nextView.tier === "core") hash = "#core";
      else hash = nextView.mod === "all" ? "#codex" : `#${nextView.mod}`;
    } else if (nextView.kind === "card") hash = `#${encodeURIComponent(nextView.id)}`;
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
      railEl?.querySelector(".tree-leaf.is-active")?.scrollIntoView({ block: "nearest" });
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

  if (v.kind === "guide" && v.id === "guide-01") hydrateInstrument1MicroSandbox();
  else if (v.kind === "guide" && v.id === "guide-02") hydrateGuide02Instruments();
  else if (v.kind === "guide" && v.id === "guide-03") hydrateGuide03Pipeline();
  else if (v.kind === "guide" && v.id === "guide-04") hydrateInstrument3CtScope();
}

// Inline button that opens the non-disruptive Side-Peek Drawer!
function peekBtn(id, text) {
  return `<button class="term-link" type="button" data-peek-card="${escapeHtml(id)}">${escapeHtml(text)}</button>`;
}

// ----------------------------------------------------------------------------
// View 0: Overview (5-Scale Map + 4 Visual Guides + Core 16 Entry)
// ----------------------------------------------------------------------------
function buildOverviewHtml() {
  const coreGuides = GUIDES.filter((g) => g.id !== "overview");
  const scales = [
    {
      name: "1. 材料晶格层",
      sub: "先天上限 (M3)",
      desc: "正极提供锂源、负极接纳嵌锂、隔膜阻电子导离子、电解液充当介质。晶体结构直接决定了每克粉末最多存多少电（克容量）与输出电压曲线形态。",
      terms: [
        ["specific-capacity", "克容量 q_s"],
        ["lfp-lmfp", "LFP 磷酸铁锂"],
        ["ncm-nca", "NCM 三元正极"],
        ["graphite-anode", "石墨负极"],
        ["silicon-anode", "硅碳负极"],
        ["solid-state-battery", "半固态 / 全固态"],
        ["sodium-ion-battery", "钠离子与硬碳"],
        ["separator", "涂覆隔膜"],
      ],
      guideId: "guide-02",
      guideLabel: "导读 02 →",
    },
    {
      name: "2. 极片涂层层",
      sub: "能量与倍率博弈 (M2)",
      desc: "把活性浆料涂上铜/铝箔（涂布重量 CW），再用钢辊压实（压实密度 PD）。涂越厚能量越高但扩散慢；压越紧体积越小但微孔率 ε 越低，还得靠 N/P 配比与 Overhang 防析锂。",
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
      desc: "经卷绕或叠片装入圆柱（含全极耳）、方形铝壳或软包铝塑膜，对外表现为容量 Ah、内阻 DCR/ACIR 与倍率能力，并经 CTP/CTB 集成为电池包。",
      terms: [
        ["energy-density", "比能量 Wh/kg·Wh/L"],
        ["dcr-acir", "内阻 DCR/ACIR"],
        ["cylindrical-tabless", "圆柱与全极耳"],
        ["prismatic-blade", "方形铝壳"],
        ["winding-vs-stacking", "卷绕 vs 叠片"],
        ["ctp-ctb-ctc", "CTP / CTB"],
      ],
      guideId: "guide-02",
      guideLabel: "导读 02 →",
    },
    {
      name: "4. 十道制造工序层",
      sub: "图纸变实物 (M5·M7)",
      desc: "前段做极片（制浆·涂布·辊压·分切）→ 中段搭电芯（卷叠·焊接真空除水·注液）→ 后段激活定标（阶梯化成·老化筛 K 值·分容）。",
      terms: [
        ["proc-coating", "涂布与干燥"],
        ["proc-calendering", "辊压致密化"],
        ["proc-formation", "阶梯化成除气"],
        ["self-discharge-k", "自放电 K 值"],
        ["coating-defects", "涂布外观缺陷"],
        ["calendering-slitting-defects", "波浪边与毛刺"],
      ],
      guideId: "guide-03",
      guideLabel: "导读 03 →",
    },
    {
      name: "5. 老化与 BMS 层",
      sub: "全生命周期管控 (M6·M8)",
      desc: "SEI 增厚耗锂（LLI）与析锂正反馈会触发容量跳水；用 dQ/dV 和 EIS 无损查病因，靠 BMS 执行电压护栏、均衡、EKF 估 SOC、SOP 限功率与阶梯快充 Map。",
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
    q3: { kind: "peek", id: "np-ratio" },
    q4: { kind: "guide", id: "guide-02" },
    q5: { kind: "guide", id: "guide-02" },
    q6: { kind: "peek", id: "conductive-agents" },
    q7: { kind: "guide", id: "guide-02" },
    q8: { kind: "guide", id: "guide-03" },
    q9: { kind: "guide", id: "guide-04" },
    q10: { kind: "guide", id: "guide-04" },
  };

  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <span>动力电池物理图解与工程检索站</span>
      </div>
      <div class="doc-actions">
        <button class="quiet-btn is-primary" type="button" data-open-core="1">先看 16 个核心必懂词 →</button>
      </div>
    </div>

    <h1 class="doc-title">从极片微孔到整包 BMS，可触摸的动力电池物理图解</h1>
    <p class="doc-subtitle">
      按「材料晶格 → 极片涂层 → 电芯结构 → 十道制造 → 老化与 BMS」五级物理尺度组织。先玩通 4 篇内置动态物理实验仪的主线导读；文中点任何蓝色术语都会在<strong>右侧滑出速览抽屉</strong>，绝不打断阅读位置。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">主线物理图解导读（每篇自带一台可拨动的物理实验仪）</h2>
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
      <h2 class="sec-h2">五级物理尺度全景地图（点概念胶囊在右侧速览）</h2>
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
                      `<button class="text-chip mono" type="button" data-peek-card="${escapeHtml(cid)}">${escapeHtml(label)}</button>`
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
      <h2 class="sec-h2">高频工程追问直达</h2>
      <div class="faq-list">
        ${state.quickQuestions
          .map((q) => {
            const target = qRouteMap[q.id] || { kind: "guide", id: "guide-01" };
            const attr =
              target.kind === "guide"
                ? `data-nav-guide="${escapeHtml(target.id)}"`
                : `data-peek-card="${escapeHtml(target.id)}"`;
            return `
            <button class="faq-row" type="button" ${attr}>
              <div>
                <div class="faq-q">${escapeHtml(q.q)}</div>
                <span class="faq-a">${escapeHtml(q.answerHint)}</span>
              </div>
              <span class="faq-go mono">${target.kind === "guide" ? "进入图解 →" : "速览词条 →"}</span>
            </button>`;
          })
          .join("")}
      </div>
    </section>
  `;
}

// ----------------------------------------------------------------------------
// View 1: Guide 01 — 克容量 · CW · PD + Live Porous Electrode Micro-Visualizer
// ----------------------------------------------------------------------------
function buildGuide01Html() {
  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">全景地图</button>
        <span>/</span>
        <span>导读 01 · 极片微观压实与参数耦合</span>
      </div>
      <div class="doc-actions">
        <span class="mono">点击文中蓝色术语可在右侧抽屉速览</span>
      </div>
    </div>

    <h1 class="doc-title">极片三剑客：克容量、涂布重量 CW 与压实密度 PD</h1>
    <p class="doc-subtitle">
      做电池极片就像往薄铝箔/铜箔上“摊活性粉面糊，烘干后再拿钢辊擀实”。下面直接让你肉眼看见这三个参数是怎么一起决定厚度、气孔率、离子绕路距离与快充析锂红线的。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 三个核心概念的一句话分工</h2>
      <ul class="prose-list">
        <li>
          <strong>${peekBtn("specific-capacity", "克容量 q_s")}（<code class="mono">mAh/g</code>）= 粉末天生的“含锂量上限”</strong>：1 克活性粉末最多能可逆吞吐多少电量。例如 LFP 实测约 <code class="mono">158 mAh/g</code>，高镍三元约 <code class="mono">202 mAh/g</code>，石墨负极约 <code class="mono">355 mAh/g</code>。
        </li>
        <li>
          <strong>${peekBtn("cw", "涂布重量 CW")}（面密度，<code class="mono">mg/cm²</code> 或 <code class="mono">g/m²</code>）= 每平方厘米摊了多少干料</strong>：直接决定单位面积存电量（${peekBtn("areal-capacity", "面容量 Q_area")}）。<strong>必记两条换算铁律</strong>：① <code class="mono">1 mg/cm² = 10 g/m²</code>；② 看规格书必确认是<strong>单面净涂重</strong>还是<strong>双面总涂重</strong>（不含铜铝箔基重）。
        </li>
        <li>
          <strong>${peekBtn("pd", "压实密度 PD")}（<code class="mono">g/cm³</code>）= 烘干后用大钢辊擀得多紧实</strong>：<code class="mono">PD = 涂重 CW ÷ 涂厚 L</code>。压得越实，极片越薄、体积比能量越高；但<strong>固相颗粒挤得太死会把留给电解液的微孔（${peekBtn("porosity", "孔隙率 ε")}）挤没，迫使锂离子在狭窄缝隙里绕远路（${peekBtn("tortuosity", "迂曲度 τ")} 暴增）</strong>。
        </li>
      </ul>
    </section>

    <section id="inline-sandbox" class="prose-section">
      <h2 class="sec-h2">2. 微观动态压实截面仪：亲手拨动滑块看涂层形变与枝晶报警</h2>
      <p class="prose-p">
        试着往右拖大<strong>正极压实密度 PD</strong>（观察钢辊下压、蓝色电解液孔隙变暗、青色 <code class="mono">Li⁺</code> 穿行折线剧烈弯折），或调低<strong>负极涂布重量 CW</strong> / 调大<strong>涂布公差 ±δ</strong>（观察局部 <code class="mono">N/P_min &lt; 1.02</code> 时负极表面直接长出红色金属锂枝晶）：
      </p>

      <div class="lab-machine">
        <div class="lab-viewport">
          <div class="lv-bar">
            <div class="lv-title">
              <span id="mc-status-dot" class="lv-dot"></span>
              <span>极片微观多孔截面与 Li⁺ 传输路径实时仿真</span>
            </div>
            <div id="sb-presets" class="scope-seg" role="group" aria-label="体系预设">
              <button class="scope-opt is-active" type="button" data-preset="lfp">LFP + 石墨</button>
              <button class="scope-opt" type="button" data-preset="ncm811">高镍三元 + 硅碳</button>
              <button class="scope-opt" type="button" data-preset="fastcharge">快充薄涂三元</button>
            </div>
          </div>

          <div class="scope-svg-wrap">
            <svg id="micro-svg" class="scope-svg" viewBox="0 0 680 256" role="img" aria-label="正负极微观颗粒压实、孔隙迂曲度与析锂枝晶动态截面图"></svg>
          </div>

          <div class="lv-kpis mono">
            <div>
              <div class="lv-kpi-k">名义 N/P (最恶局部下限)</div>
              <div id="ro-np" class="lv-kpi-v">--</div>
              <div id="ro-np-min" class="lv-kpi-s">--</div>
            </div>
            <div>
              <div class="lv-kpi-k">单面涂厚 L (正 / 负)</div>
              <div id="ro-thick" class="lv-kpi-v">--</div>
              <div id="ro-stack-h" class="lv-kpi-s">--</div>
            </div>
            <div>
              <div class="lv-kpi-k">孔隙率 ε (正 / 负)</div>
              <div id="ro-eps" class="lv-kpi-v">--</div>
              <div id="ro-tau" class="lv-kpi-s">--</div>
            </div>
            <div>
              <div class="lv-kpi-k">推演电芯比能量</div>
              <div id="ro-whkg" class="lv-kpi-v">--</div>
              <div id="ro-whl" class="lv-kpi-s">--</div>
            </div>
          </div>
        </div>

        <div class="lab-deck">
          <div class="deck-bar">
            <span style="font-size:13px;font-weight:600;">4 个核心工艺旋钮</span>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <div id="sb-unit" class="seg-bar" role="group" aria-label="单位切换">
                <button class="seg-opt is-active mono" type="button" data-unit="mg_cm2">mg/cm²</button>
                <button class="seg-opt mono" type="button" data-unit="g_m2">g/m² (×10)</button>
              </div>
              <div id="sb-side" class="seg-bar" role="group" aria-label="单双面口径">
                <button class="seg-opt is-active" type="button" data-side="single">单面</button>
                <button class="seg-opt" type="button" data-side="double">双面</button>
              </div>
            </div>
          </div>

          <div class="knobs-2col">
            <div class="knob-row">
              <label for="k-cw-ca"><span>正极涂布重量 <code class="mono">CW_正</code></span><span id="v-cw-ca" class="knob-val mono"></span></label>
              <input id="k-cw-ca" type="range" min="8.0" max="32.0" step="0.1" />
              <div class="knob-hint mono"><span id="h-cw-min">薄涂快充</span><span id="h-cw-max">厚涂高比能</span></div>
            </div>

            <div class="knob-row">
              <label for="k-pd-ca"><span>正极压实密度 <code class="mono">PD_正</code></span><span id="v-pd-ca" class="knob-val mono"></span></label>
              <input id="k-pd-ca" type="range" min="1.80" max="2.98" step="0.01" />
              <div class="knob-hint mono"><span id="h-pd-min">松散高孔隙</span><span id="h-pd-max">过压闭孔极限</span></div>
            </div>

            <div class="knob-row">
              <label for="k-cw-an"><span>负极涂布重量 <code class="mono">CW_负</code></span><span id="v-cw-an" class="knob-val mono"></span></label>
              <input id="k-cw-an" type="range" min="4.0" max="22.0" step="0.1" />
              <div class="knob-hint mono"><span>偏低导致座位不够析锂</span><span>偏高增加负极死重</span></div>
            </div>

            <div class="knob-row">
              <label for="k-delta"><span>产线涂布波动公差 <code class="mono">±δ</code></span><span id="v-delta" class="knob-val mono"></span></label>
              <input id="k-delta" type="range" min="0.5" max="5.0" step="0.1" />
              <div class="knob-hint mono"><span>±0.5% 狭缝闭环控制</span><span>±5.0% 宽幅波动失控</span></div>
            </div>
          </div>

          <details class="adv-drawer">
            <summary>展开材料本征与负极压实参数（克容量 q_s / 活性占比 w_act / PD_负）</summary>
            <div class="knobs-2col" style="margin-top:12px;">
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

          <div id="ro-status" class="status-notice" aria-live="polite"></div>
        </div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">3. 拿一组真实数字，四步手算彻底记住公式</h2>
      <p class="prose-p">
        以单片 LFP 正极为例：克容量 <code class="mono">q_s = 158 mAh/g</code>，活性粉占比 <code class="mono">w_act = 96.5%</code>，无孔${peekBtn("true-density", "真密度 ρ_true")} = <code class="mono">3.50 g/cm³</code>。设定单面涂重 <code class="mono">CW = 20.0 mg/cm²</code>（即 <code class="mono">200 g/m²</code>）、压实密度 <code class="mono">PD = 2.50 g/cm³</code>：
      </p>
      <div class="worked-sheet">
        <div class="worked-head">四步心算卡（不用查表就能现场验算规格书）</div>
        <div class="worked-steps">
          <div class="worked-step">
            <strong>① 算单面面容量 Q_area</strong>
            <code class="worked-math mono">20.0 × 96.5% × 158 ÷ 1000 = 3.05 mAh/cm²</code>
            <span class="worked-note">只有 96.5% 的活性粉存电；除以 1000 把毫克换算成克。</span>
          </div>
          <div class="worked-step">
            <strong>② 算单面涂层厚度 L</strong>
            <code class="worked-math mono">10 × 20.0 ÷ 2.50 = 80.0 μm (即 200 g/m² ÷ 2.50)</code>
            <span class="worked-note">双面涂布再加中间 13 μm 铝箔，整张正极片总厚 173 μm。</span>
          </div>
          <div class="worked-step">
            <strong>③ 算留给电解液的孔隙率 ε</strong>
            <code class="worked-math mono">1 − 2.50 ÷ 3.50 = 28.6%</code>
            <span class="worked-note">常规安全窗口在 22%–35%，低于 18% 极易浸润不良出现干斑。</span>
          </div>
          <div class="worked-step">
            <strong>④ 算对面石墨负极配比 ${peekBtn("np-ratio", "N/P")}</strong>
            <code class="worked-math mono">Q_负 = 3.05 × 1.10 = 3.36 mAh/cm² ⇒ CW_负 ≈ 9.9 mg/cm²</code>
            <span class="worked-note">多留约 10% 负极空位，吸收 ±1.5% 涂布波动防止局部满嵌${peekBtn("lithium-plating", "析锂")}。</span>
          </div>
        </div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">4. 四级参数因果链（点击任意参数追踪上下游）</h2>
      <div id="causal-grid" class="causal-chain-grid"></div>
      <div id="causal-caption" class="detail-readout"></div>
    </section>

    <div class="entry-pager">
      <button class="quiet-btn" type="button" data-nav-guide="overview">← 返回全景地图</button>
      <button class="quiet-btn is-primary" type="button" data-nav-guide="guide-02">下一篇：02 类型、九层结构与电压平台误差仪 →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 2: Guide 02 — 9-Layer Cutaway + LFP vs NCM V-SOC Error Band Explorer
// ----------------------------------------------------------------------------
function buildGuide02Html() {
  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">全景地图</button>
        <span>/</span>
        <span>导读 02 · 电芯结构、材料电压曲线与形态成组</span>
      </div>
      <div class="doc-actions">
        <span class="mono">含九层解剖图 + V-SOC 电压误差仪</span>
      </div>
    </div>

    <h1 class="doc-title">电芯类型、九层解剖与 LFP vs 三元电压平台曲线</h1>
    <p class="doc-subtitle">
      拆开外壳看清九层微观横截面与 Overhang 包覆铁律；再通过真实的电压—电量互动曲线，3 秒看透磷酸铁锂与三元电池在物理特性和 BMS 控制上的根本分野。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 九层微观横截面解剖（为什么负极必须比正极宽一圈？）</h2>
      <p class="prose-p">
        任何锂电芯内部都是由「铝箔 — 正极 — 隔膜 — 负极 — 铜箔」不断重复堆叠而成。点击剖面图中的任意层查看微观厚度与失效后果，或切换右上角观察充放电反向穿梭：
      </p>

      <div class="lab-machine">
        <div class="lab-viewport">
          <div class="lv-bar">
            <div class="lv-title">
              <span class="lv-dot"></span>
              <span>电芯九层微观横截面与边缘 Overhang 阶梯包覆蓝图</span>
            </div>
            <div id="bp-flow-bar" class="scope-seg" role="group" aria-label="充放电切换">
              <button class="scope-opt is-active" type="button" data-flow="charge">充电态 (Li⁺ 正 → 负)</button>
              <button class="scope-opt" type="button" data-flow="discharge">放电态 (Li⁺ 负 → 正)</button>
            </div>
          </div>

          <div class="scope-svg-wrap">
            <svg id="bp-svg" class="scope-svg" viewBox="0 0 740 318" role="img" aria-label="锂离子电芯九层横截面解剖图">
              <defs>
                <marker id="arr-ion" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#38bdf8" />
                </marker>
                <marker id="arr-el" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#fbbf24" />
                </marker>
              </defs>

              <g pointer-events="none">
                <path d="M 110 102 L 110 24 L 315 24 M 425 24 L 630 24 L 630 82" fill="none" stroke="rgba(148,163,184,0.38)" stroke-width="1.6" stroke-dasharray="4 3" />
                <rect x="315" y="11" width="110" height="26" rx="13" fill="#121927" stroke="rgba(148,163,184,0.4)" />
                <text id="bp-dev-text" x="370" y="28" text-anchor="middle" font-size="11" font-family="var(--font-mono)" fill="#f1f5f9">外部充电机</text>
                <line id="bp-e-line" x1="160" y1="18" x2="285" y2="18" stroke="#fbbf24" stroke-width="1.8" marker-end="url(#arr-el)" />
                <text id="bp-e-text" x="222" y="13" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#fbbf24">外电路 e⁻ →</text>
              </g>

              <g class="bp-region" data-layer="housing">
                <path d="M 40 52 H 82 V 288 H 658 V 52 H 700 V 304 H 40 Z" fill="#1e293b" stroke="rgba(148,163,184,0.35)" />
                <text x="61" y="182" text-anchor="middle" transform="rotate(-90 61 182)" font-size="10.5" font-family="var(--font-mono)" fill="#94a3b8">01 外壳 / 铝塑膜</text>
              </g>

              <g class="bp-region" data-layer="al-foil">
                <rect x="88" y="102" width="40" height="178" rx="3" fill="#1e3a5f" stroke="rgba(148,163,184,0.38)" />
                <text x="108" y="194" text-anchor="middle" transform="rotate(-90 108 194)" font-size="10.5" font-family="var(--font-mono)" fill="#e2e8f0">02 正极铝箔 Al</text>
              </g>

              <g class="bp-region" data-layer="cathode">
                <rect x="130" y="102" width="150" height="178" rx="3" fill="#162540" stroke="rgba(148,163,184,0.38)" />
                <g fill="#1d4ed8" fill-opacity="0.55" stroke="#60a5fa" stroke-opacity="0.5" pointer-events="none">
                  <circle cx="166" cy="142" r="15" /><circle cx="208" cy="138" r="14" /><circle cx="248" cy="148" r="15" />
                  <circle cx="162" cy="190" r="15" /><circle cx="206" cy="188" r="17" /><circle cx="250" cy="196" r="14" />
                  <circle cx="170" cy="238" r="15" /><circle cx="214" cy="240" r="14" /><circle cx="252" cy="240" r="14" />
                </g>
                <text x="205" y="118" text-anchor="middle" font-size="11" font-weight="600" fill="#f1f5f9">03 正极涂层</text>
                <text x="205" y="272" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">LFP/三元 + SP/CNT</text>
              </g>

              <g class="bp-region" data-layer="cei">
                <rect x="282" y="102" width="22" height="178" rx="2" fill="#312e1e" stroke="rgba(251,191,36,0.45)" />
                <text x="293" y="192" text-anchor="middle" transform="rotate(-90 293 192)" font-size="10" font-family="var(--font-mono)" fill="#fbbf24">04 CEI 膜</text>
              </g>

              <g class="bp-region" data-layer="separator">
                <rect x="306" y="58" width="112" height="226" rx="4" fill="#1b2434" stroke="rgba(148,163,184,0.45)" />
                <line x1="322" y1="62" x2="322" y2="280" stroke="rgba(148,163,184,0.35)" stroke-dasharray="3 3" />
                <line x1="402" y1="62" x2="402" y2="280" stroke="rgba(148,163,184,0.35)" stroke-dasharray="3 3" />
                <text x="362" y="76" text-anchor="middle" font-size="11" font-weight="600" fill="#f1f5f9">05 涂覆隔膜</text>
                <text x="362" y="272" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">导 Li⁺ / 绝电子</text>
              </g>

              <g class="bp-region" data-layer="sei">
                <rect x="420" y="80" width="24" height="200" rx="2" fill="#13342c" stroke="rgba(52,211,153,0.5)" />
                <text x="432" y="186" text-anchor="middle" transform="rotate(-90 432 186)" font-size="10" font-family="var(--font-mono)" fill="#34d399">06 SEI 界面膜</text>
              </g>

              <g class="bp-region" data-layer="anode">
                <rect x="446" y="80" width="160" height="200" rx="3" fill="#18202c" stroke="rgba(148,163,184,0.38)" />
                <g fill="#334155" stroke="#64748b" stroke-opacity="0.6" pointer-events="none">
                  <rect x="466" y="124" width="50" height="21" rx="4" /><rect x="534" y="124" width="50" height="21" rx="4" />
                  <rect x="466" y="174" width="50" height="21" rx="4" /><rect x="534" y="174" width="50" height="21" rx="4" />
                  <rect x="466" y="224" width="50" height="21" rx="4" /><rect x="534" y="224" width="50" height="21" rx="4" />
                </g>
                <text x="526" y="98" text-anchor="middle" font-size="11" font-weight="600" fill="#f1f5f9">07 负极涂层</text>
                <text x="526" y="272" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">层状石墨 / 硅碳</text>
              </g>

              <g class="bp-region" data-layer="cu-foil">
                <rect x="608" y="80" width="40" height="200" rx="3" fill="#5c3415" stroke="rgba(251,191,36,0.45)" />
                <text x="628" y="186" text-anchor="middle" transform="rotate(90 628 186)" font-size="10.5" font-family="var(--font-mono)" fill="#fde68a">08 负极铜箔 Cu</text>
              </g>

              <g class="bp-region is-selected" data-layer="overhang">
                <rect x="128" y="44" width="480" height="54" rx="6" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-dasharray="4 3" />
                <line x1="132" y1="80" x2="446" y2="80" stroke="#34d399" stroke-width="1.2" stroke-dasharray="3 3" />
                <text x="214" y="62" text-anchor="middle" font-size="11" font-weight="650" fill="#38bdf8">09 Overhang 阶梯包覆</text>
                <text x="214" y="76" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#cbd5e1">负极比正极宽 +0.5~2mm</text>
                <text x="526" y="68" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">隔膜最高 &gt; 负极 &gt; 正极</text>
              </g>

              <g pointer-events="none">
                <line id="bp-li-1" x1="250" y1="162" x2="485" y2="162" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#arr-ion)" />
                <line id="bp-li-2" x1="250" y1="212" x2="485" y2="212" stroke="#38bdf8" stroke-width="2.2" marker-end="url(#arr-ion)" />
                <circle cx="362" cy="162" r="10" fill="#38bdf8" />
                <text x="362" y="165.5" text-anchor="middle" font-size="9.5" font-weight="700" font-family="var(--font-mono)" fill="#071224">Li⁺</text>
                <circle cx="362" cy="212" r="10" fill="#38bdf8" />
                <text x="362" y="215.5" text-anchor="middle" font-size="9.5" font-weight="700" font-family="var(--font-mono)" fill="#071224">Li⁺</text>
              </g>
            </svg>
          </div>
        </div>

        <div class="lab-deck">
          <div id="bp-pill-list" class="bp-pills"></div>
          <div id="bp-inspector" class="detail-readout" aria-live="polite"></div>
        </div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">2. LFP 磷酸铁锂 vs NCM 三元：拖动误差带，3 秒看懂电压平台本质</h2>
      <p class="prose-p">
        为什么大家总说“三元好估电量，铁锂难估电量且绝不能在平台区乱开电压均衡”？拖动下方<strong>当前测试点 SOC</strong>（试着从 <code class="mono">52%</code> 拖到 <code class="mono">95%</code> 末端膝部！），对比同样 <code class="mono">±10 mV</code> 传感器/迟滞误差在两条曲线上圈出的电量迷雾宽度：
      </p>

      <div class="lab-machine">
        <div class="lab-viewport">
          <div class="lv-bar">
            <div class="lv-title">
              <span class="lv-dot"></span>
              <span>开路电压曲线 OCV(SOC) 与采样误差投影放大仪</span>
            </div>
            <div class="mono" style="font-size:11.5px;color:var(--scope-muted);">
              <span style="color:#38bdf8;">━ NCM 三元斜坡</span> · <span style="color:#34d399;">━ LFP 铁锂平坦两相平台</span>
            </div>
          </div>

          <div class="scope-svg-wrap">
            <svg id="vsoc-svg" class="scope-svg" viewBox="0 0 680 242" role="img" aria-label="LFP 与 NCM 开路电压曲线及 SOC 估算误差对比图"></svg>
          </div>

          <div class="lv-kpis mono">
            <div>
              <div class="lv-kpi-k">当前探针 SOC</div>
              <div id="vs-kpi-soc" class="lv-kpi-v">52%</div>
              <div id="vs-kpi-err" class="lv-kpi-s">电压误差带 ±10 mV</div>
            </div>
            <div>
              <div class="lv-kpi-k">NCM 三元查表误差</div>
              <div id="vs-ncm-span" class="lv-kpi-v" style="color:#38bdf8;">--</div>
              <div id="vs-ncm-v" class="lv-kpi-s">--</div>
            </div>
            <div>
              <div class="lv-kpi-k">LFP 铁锂查表误差</div>
              <div id="vs-lfp-span" class="lv-kpi-v" style="color:#34d399;">--</div>
              <div id="vs-lfp-v" class="lv-kpi-s">--</div>
            </div>
            <div>
              <div class="lv-kpi-k">BMS 工程策略提示</div>
              <div id="vs-bms-tip" class="lv-kpi-v" style="font-size:13.5px;">--</div>
              <div id="vs-bms-sub" class="lv-kpi-s">--</div>
            </div>
          </div>
        </div>

        <div class="lab-deck">
          <div class="knobs-2col">
            <div class="knob-row">
              <label for="vs-soc-slider"><span>移动测试点 <code class="mono">SOC</code> (拖到 &gt;92% 观察铁锂末端拐点！)</span><span id="vs-soc-val" class="knob-val mono">52%</span></label>
              <input id="vs-soc-slider" type="range" min="8" max="98" step="1" value="52" />
              <div class="knob-hint mono"><span>8% 放电末端</span><span>50% 平坦平台中段</span><span>98% 满充陡峭膝部</span></div>
            </div>
            <div class="knob-row">
              <label for="vs-err-slider"><span>电压采样 + 充放电迟滞总误差 <code class="mono">±ΔV</code></span><span id="vs-err-val" class="knob-val mono">±10 mV</span></label>
              <input id="vs-err-slider" type="range" min="3" max="25" step="1" value="10" />
              <div class="knob-hint mono"><span>±3 mV 实验室级</span><span>±10–18 mV 车载实况(含迟滞)</span></div>
            </div>
          </div>
        </div>
      </div>

      <h3 class="sec-h3">六大主流正负极材料速查表（点击任一行在右侧抽屉速览）</h3>
      <div class="table-scroll">
        <table class="swiss-table">
          <thead>
            <tr>
              <th>材料体系</th>
              <th>实测克容量</th>
              <th>标称电压</th>
              <th>典型压实 PD</th>
              <th>核心优势与工程短板</th>
            </tr>
          </thead>
          <tbody>
            ${state.chemistries
              .map(
                (c) => `
              <tr class="is-clickable" data-peek-card="${escapeHtml(c.cardId)}">
                <td><span class="dict-title">${escapeHtml(c.name)}</span><span class="dict-en mono">${escapeHtml(c.structure)}</span></td>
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
      <h2 class="sec-h2">3. 封装形态与成组演进：圆柱全极耳、方形铝壳、软包与 CTP / CTB</h2>
      <p class="prose-p">
        内部极片经${peekBtn("winding-vs-stacking", "卷绕或 Z 字叠片")}成型后，装入三种主流壳体，并从传统「电芯→模组→电池包」一路省掉冗余结构件演进为 ${peekBtn("ctp-ctb-ctc", "CTP / CTB")}：
      </p>
      <div class="table-scroll">
        <table class="swiss-table">
          <thead>
            <tr>
              <th>电芯形态 / 成组代际</th>
              <th>封装与集流特征</th>
              <th>典型指标</th>
              <th>结构长板与边界取舍</th>
            </tr>
          </thead>
          <tbody>
            ${state.formFactors
              .map(
                (f) => `
              <tr class="is-clickable" data-peek-card="${escapeHtml(f.cardId)}">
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
      <button class="quiet-btn is-primary" type="button" data-nav-guide="guide-03">下一篇：03 十道制造工序与极片缺陷链 →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 3: Guide 03 — 十道制造工序与极片缺陷失效链
// ----------------------------------------------------------------------------
function buildGuide03Html() {
  const defectRows = [
    ["针孔 / 气泡", "02 涂布", "合浆脱泡不净或气泡破裂留下点状凹坑", "负极凹坑处涂层局部减薄使 N/P < 1.0，充电在此定点析出锂枝晶", "coating-defects"],
    ["漏箔 / 露白", "02 涂布", "断料或异物卡模头，直接裸露亮色金属箔", "正极裸铝箔对负极易发高危大发热短路；负极漏铜箔诱发边缘剧烈析锂", "coating-defects"],
    ["颗粒划痕", "02 涂布", "大颗粒卡在狭缝唇口拉出纵向连续沟槽", "沟槽内活性物质缺失，在负极形成一条连续低 N/P 析锂带", "coating-defects"],
    ["厚边 / 肥边", "02 涂布", "边缘表面张力与烘干回流造成两侧边缘隆起", "辊压时边缘线压力暴增压碎颗粒并轧出波浪边，卷绕边缘应力集中", "coating-defects"],
    ["波浪边 / 压碎", "03 辊压", "涂覆区轧延拉长而留白极耳区未延伸，产生荷叶边", "卷叠纠偏失控侵蚀 Overhang；颗粒压碎裸露新表面加速副反应产气", "calendering-slitting-defects"],
    ["断面金属毛刺", "04 分切", "圆刀磨损或激光飞溅留下 >10–15 μm 尖锐毛刺", "加压后直接刺穿十余微米隔膜，导致自放电 K 值离群甚至热失控", "calendering-slitting-defects"],
  ];

  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">全景地图</button>
        <span>/</span>
        <span>导读 03 · 十道通用制造工序与极片缺陷链</span>
      </div>
      <div class="doc-actions">
        <span class="mono">前段极片 → 中段成型 → 后段化成定标</span>
      </div>
    </div>

    <h1 class="doc-title">一颗电芯的诞生：十道通用制造工序与极片缺陷失效链</h1>
    <p class="doc-subtitle">
      前段（01–04）把粉体做成极片锁死 CW 与 PD；中段（05–07）入壳除水并注满电解液；后段（08–10）首次通小电流激活长好 SEI 膜，并用静置 K 值揪出微短路刺客。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 十道制造工序步进控制台（点工序看受控参数与锁定指标）</h2>
      <div class="lab-machine">
        <div class="lab-deck">
          <div id="step-pill-bar" class="step-pills" role="tablist" aria-label="十道制造工序"></div>
          <div id="step-inspector" class="detail-readout" aria-live="polite"></div>
        </div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">2. 产线三大生死关卡：除水防 HF、阶梯化成除气、老化筛 K 值</h2>
      <ul class="prose-list">
        <li>
          <strong>${peekBtn("proc-assembly-baking", "高真空烘烤除水")}（&lt; 100–200 ppm）</strong>：注液前必须抽真空彻底除水，因为锂盐 <code class="mono">LiPF₆</code> 遇微量水即水解生成强腐蚀性的<strong>氢氟酸（<code class="mono">HF</code>）</strong>，既溶解正极过渡金属，又腐蚀负极 SEI 膜引发严重产气。
        </li>
        <li>
          <strong>${peekBtn("proc-formation", "阶梯小电流化成与除气")}（Step 08）</strong>：首次充电用 <code class="mono">0.02C → 0.05C → 0.1C</code> 阶梯慢充，让成膜添加剂（${peekBtn("electrolyte-additives", "VC / FEC")}）优先均匀还原织出致密 ${peekBtn("sei-cei", "SEI 膜")}；同时热压挤出成膜气泡，防止气泡卡在极片间变成“无液干斑”诱发快充析锂。
        </li>
        <li>
          <strong>${peekBtn("proc-aging", "静置老化筛查 K 值")}（Step 09）</strong>：开路静置数天测量每日压降速率 ${peekBtn("self-discharge-k", "K = ΔOCV / Δt")}，剔除偏离同批均值 <code class="mono">3σ</code> 的微短路离群电芯。
        </li>
      </ul>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">3. 极片视觉检测（CCD）常见外观缺陷 → 电化学失效链路表</h2>
      <div class="table-scroll">
        <table class="swiss-table">
          <thead>
            <tr>
              <th>外观缺陷</th>
              <th>工序</th>
              <th>视觉与物理成因</th>
              <th>入壳通电后的电化学后果（点击速览详解）</th>
            </tr>
          </thead>
          <tbody>
            ${defectRows
              .map(
                ([name, step, cause, effect, cid]) => `
              <tr class="is-clickable" data-peek-card="${escapeHtml(cid)}">
                <td><span class="dict-title">${escapeHtml(name)}</span></td>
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
      <button class="quiet-btn" type="button" data-nav-guide="guide-02">← 上一篇：02 电芯结构与电压平台曲线</button>
      <button class="quiet-btn is-primary" type="button" data-nav-guide="guide-04">下一篇：04 老化无损 CT 示波器与 BMS →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 4: Guide 04 — 3-Panel Aging CT & BMS Fast-Charge Oscilloscope
// ----------------------------------------------------------------------------
function buildGuide04Html() {
  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">全景地图</button>
        <span>/</span>
        <span>导读 04 · 老化无损 CT 示波器与 BMS 核心控制</span>
      </div>
      <div class="doc-actions">
        <span class="mono">含 dQ/dV · EIS · 快充三联示波器</span>
      </div>
    </div>

    <h1 class="doc-title">电池老化跳水、无损 CT 体检示波器与 BMS 核心控制</h1>
    <p class="doc-subtitle">
      不拆开电芯怎么知道里面是“活锂被吃光了（LLI）”还是“极片颗粒碎了（LAM）”？BMS 又是怎么贴着 0V 析锂悬崖踩下快充刹车的？在下方三联示波器里切换四种工况一眼看懂。
    </p>

    <section class="prose-section">
      <h2 class="sec-h2">1. 电芯无损 CT 与 BMS 快充三联示波器（点击工况对比曲线形变）</h2>
      <p class="prose-p">
        灰色虚线为<strong>健康新电芯基准（BOL）</strong>，亮色实线为当前选中工况。留意切换工况时，左图 ${peekBtn("dq-dv-ica", "dQ/dV 相变峰")}、中图 ${peekBtn("eis-drt", "EIS 阻抗双半圆")} 与右图 ${peekBtn("fast-charge-map", "BMS 阶梯快充 & 负极电位")} 的联动变化：
      </p>

      <div class="lab-machine">
        <div class="lab-viewport">
          <div class="lv-bar">
            <div class="lv-title">
              <span id="ct-dot" class="lv-dot"></span>
              <span id="ct-mode-title">当前工况：健康新电芯基准 (BOL)</span>
            </div>
            <div id="ct-mode-bar" class="scope-seg" role="group" aria-label="老化与极端工况切换">
              <button class="scope-opt is-active" type="button" data-ct="bol">健康新电芯</button>
              <button class="scope-opt" type="button" data-ct="lli">LLI 缺锂老化</button>
              <button class="scope-opt" type="button" data-ct="lam">LAM 极片失活</button>
              <button class="scope-opt" type="button" data-ct="cold">低温/堵孔高阻</button>
            </div>
          </div>

          <div class="scope-svg-wrap">
            <svg id="ct-svg" class="scope-svg" viewBox="0 0 720 238" role="img" aria-label="dQ/dV 容量增量峰、EIS 阻抗谱与 BMS 阶梯快充负极电位三联示波器"></svg>
          </div>
        </div>

        <div class="lab-deck">
          <div id="ct-readout" class="detail-readout" aria-live="polite"></div>
        </div>
      </div>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">2. 为什么电池前几百圈掉电很慢，突然发生“容量跳水”？</h2>
      <ul class="prose-list">
        <li><strong>温和期（<code class="mono">√t</code> 扩散受限生长）</strong>：前期主要是 ${peekBtn("sei-cei", "SEI 膜")}缓慢增厚消耗活性锂（${peekBtn("lli", "LLI")}），膜越厚电子越难穿透，衰减反而越来越平缓。</li>
        <li><strong>${peekBtn("knee-point", "跳水拐点 (Knee Point)")} 的恶性正反馈</strong>：当循环后期微孔被副反应产物堵窄或电解液干涸 → 有效反应面积骤降 → 剩余通畅孔道的<strong>局部电流密度成倍飙升</strong> → 触发大面积${peekBtn("lithium-plating", "负极析锂")} → 剥落的死锂进一步堵死微孔，短短几十圈内可用容量断崖崩塌。</li>
      </ul>
    </section>

    <section class="prose-section">
      <h2 class="sec-h2">3. BMS 电池管理系统日常把守的五条核心防线</h2>
      <ul class="prose-list">
        <li><strong>① 电压生死护栏（${peekBtn("bms-voltage-window", "工作与截止电压窗口")}）</strong>：防过充正极释氧引发${peekBtn("thermal-runaway", "热失控 T1/T2/T3")}，防深度过放（&lt;1.5V）负极铜箔溶解长出铜枝晶。</li>
        <li><strong>② 串联木桶效应与均衡（${peekBtn("cell-consistency-dv", "静动态压差 ΔV")} · ${peekBtn("cell-balancing", "主被动均衡")}）</strong>：静止看电量差，带载看内阻差；<strong>LFP 必须在充电末端陡峭膝部（&gt;3.40 V）做均衡，严禁在平坦平台区误均衡</strong>。</li>
        <li><strong>③ 闭环状态估算（${peekBtn("soc-estimation-ekf", "安时积分 + OCV 迟滞 + EKF")}）</strong>：融合 ${peekBtn("ecm-p2d-modeling", "Thevenin 1RC/2RC 等效电路")} 与扩展卡尔曼滤波，用端电压误差实时修正电流传感器积分零漂，并基于 ${peekBtn("hppc", "HPPC 脉谱")} 实时更新可用容量 SOH。</li>
        <li><strong>④ 未来 10 秒功率包络（${peekBtn("sop-power-map", "SOP 峰值功率预测")}）</strong>：对电压、电流、SOC 与温度四重约束实时取交集最小值，防止猛踩油门欠压断电或大回馈制动过压析锂。</li>
        <li><strong>⑤ 热均匀性与无析锂快充（${peekBtn("thermal-management-dt", "温差控制 ΔT ≤ 3–5 °C")} · ${peekBtn("fast-charge-map", "阶梯快充 Map")}）</strong>：包内温差每大 10 °C 局部老化翻倍；低温快充前先脉冲/液冷预热，并按 <code class="mono">I_target(SOC, T)</code> 阶梯降流守住负极电位 <code class="mono">&gt; 0 V</code>。</li>
      </ul>
    </section>

    <div class="entry-pager">
      <button class="quiet-btn" type="button" data-nav-guide="guide-03">← 上一篇：03 十道制造工序与极片缺陷链</button>
      <button class="quiet-btn is-primary" type="button" data-open-core="1">查看 16 个核心必懂词条名录 →</button>
    </div>
  `;
}

// ----------------------------------------------------------------------------
// View 5 & 6: Tiered Dictionary Index & Full Single-Entry Sheet
// ----------------------------------------------------------------------------
function buildDictionaryHtml(v) {
  const activeMod = v.mod || "all";
  const activeTier = v.tier || "all";
  const modObj = activeMod !== "all" ? state.moduleMap.get(activeMod) : null;

  let title = "八大模块工程速查词典";
  let subtitle = "点击任一词条在右侧滑出速览抽屉，或点右侧「全屏」进入独立精读页。建议新手先切到「核心必懂 (16)」抓牢主干。";
  if (activeTier === "core") {
    title = "核心必懂 16 词（跨界入门 80/20 主干）";
    subtitle = "从 68 个专业术语中精选出的 16 个最基础、出镜率最高的核心指标。先把这 16 个词吃透，就能读懂 90% 的电芯规格书与评审讨论。";
  } else if (modObj) {
    title = `${modObj.code} · ${modObj.title}`;
    subtitle = modObj.subtitle;
  }

  const modulesToRender = modObj ? [modObj] : state.modules;

  return `
    <div class="doc-breadcrumb">
      <div class="crumb-trail">
        <button class="crumb-btn" type="button" data-nav-guide="overview">全景地图</button>
        <span>/</span>
        <span>分级速查词典</span>
      </div>
      <div class="doc-actions">
        <div class="seg-bar" role="group" aria-label="认知优先级筛选">
          <button class="seg-opt ${activeTier === "core" ? "is-active" : ""}" type="button" data-set-tier="core">核心必懂 (16)</button>
          <button class="seg-opt ${activeTier === "all" ? "is-active" : ""}" type="button" data-set-tier="all">全部 (${state.cards.length})</button>
        </div>
      </div>
    </div>

    <h1 class="doc-title">${escapeHtml(title)}</h1>
    <p class="doc-subtitle">${escapeHtml(subtitle)}</p>

    <div class="bp-pills" style="margin-bottom:20px;">
      <button class="step-pill ${activeMod === "all" ? "is-active" : ""}" type="button" data-set-mod="all">全部模块</button>
      ${state.modules
        .map(
          (m) =>
            `<button class="step-pill mono ${activeMod === m.id ? "is-active" : ""}" type="button" data-set-mod="${escapeHtml(m.id)}">${escapeHtml(m.code)} ${escapeHtml(m.title)}</button>`
        )
        .join("")}
    </div>

    ${modulesToRender
      .map((m) => {
        let list = state.cards.filter((c) => c.module === m.id);
        if (activeTier === "core") list = list.filter((c) => CORE_16_IDS.has(c.id));
        if (!list.length) return "";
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
                  <th style="width:124px;">缩写 / 符号</th>
                  <th style="width:220px;">标准术语</th>
                  <th style="width:90px;">分级</th>
                  <th>一句话人话定义</th>
                </tr>
              </thead>
              <tbody>
                ${list
                  .map((c) => {
                    const tier = getCardTier(c);
                    return `
                    <tr class="is-clickable" data-peek-card="${escapeHtml(c.id)}">
                      <td class="dict-abbr mono">${escapeHtml(c.abbr)}</td>
                      <td>
                        <span class="dict-title">${escapeHtml(c.titleZh)}</span>
                        <span class="dict-en mono">${escapeHtml(c.titleEn)}</span>
                      </td>
                      <td><span class="tier-pill ${tier.cls}">${escapeHtml(tier.label)}</span></td>
                      <td>${escapeHtml(c.intuition)}</td>
                    </tr>`;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>`;
      })
      .join("")}
  `;
}

function buildCardSheetHtml(cardId) {
  const card = state.cardMap.get(cardId);
  if (!card) return buildOverviewHtml();

  const mod = state.moduleMap.get(card.module);
  const tier = getCardTier(card);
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
        <button class="crumb-btn" type="button" data-open-dict="${escapeHtml(card.module)}">${escapeHtml(mod ? `${mod.code} ${mod.title}` : card.module)}</button>
        <span>/</span>
        <span class="tier-pill ${tier.cls}">${escapeHtml(tier.label)}</span>
      </div>
      <div class="doc-actions">
        <button class="quiet-btn mono" type="button" data-copy-link="${escapeHtml(card.id)}">复制直达链接</button>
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
      <h2 class="sec-h2">上下游耦合词条与互动图解</h2>
      <div class="scale-terms" style="margin-bottom:14px;">
        ${relatedChips}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        ${
          guideBridge
            ? `<button class="quiet-btn is-primary" type="button" data-nav-guide="${escapeHtml(guideBridge.id)}">在物理图解中直观体验：${escapeHtml(guideBridge.label)} →</button>`
            : ""
        }
        ${
          card.learnId
            ? `<a class="quiet-btn mono" href="/learn/?id=${encodeURIComponent(card.learnId)}">对应互动机理课 (${escapeHtml(card.learnId.toUpperCase())}) ↗</a>`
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
// 6. Flagship Instrument 1: Live Porous Electrode Micro-Compression Visualizer
// ============================================================================
function fmtCw(singleMg, withSide = false) {
  const mult = (state.cwSide === "double" ? 2 : 1) * (state.cwUnit === "g_m2" ? 10 : 1);
  const dec = state.cwUnit === "g_m2" ? 0 : 1;
  const unit = state.cwUnit === "g_m2" ? "g/m²" : "mg/cm²";
  const tag = withSide ? (state.cwSide === "double" ? " (双面)" : " (单面)") : "";
  return `${(singleMg * mult).toFixed(dec)} ${unit}${tag}`;
}

function drawMicroElectrodeSvg(metrics) {
  const svg = document.getElementById("micro-svg");
  if (!svg) return;

  const { lCa, lAn, epsCa, epsAn, tauCa, kapCa, kapAn, np, npMin } = metrics;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // Geometry inside Left Microscope Pane (x = 24..376), Separator anchored at y = 132..148
  const sepY = 132;
  const sepH = 16;
  const caH = clamp(lCa * 0.78, 30, 94);
  const anH = clamp(lAn * 0.78, 24, 80);
  const caTop = sepY - caH;
  const alTop = caTop - 11;
  const anTop = sepY + sepH;
  const cuTop = anTop + anH;

  // Electrolyte pore channel brightness scales directly with porosity epsCa
  const poreAlphaCa = clamp((epsCa - 0.1) * 1.4, 0.08, 0.45).toFixed(2);
  const poreAlphaAn = clamp((epsAn - 0.1) * 1.4, 0.08, 0.42).toFixed(2);

  // Cathode packed spherical particles: squeeze spacing as porosity shrinks
  const caCols = 9;
  const rCa = 9.5;
  const rowStepCa = clamp(12 + epsCa * 22, 13.5, 21);
  const caCircles = [];
  let rowIdx = 0;
  for (let y = caTop + rCa + 2; y <= sepY - rCa - 1; y += rowStepCa) {
    const xOffset = rowIdx % 2 === 0 ? 48 : 63;
    for (let c = 0; c < caCols; c++) {
      const cx = xOffset + c * 32;
      if (cx + rCa < 368) {
        caCircles.push(
          `<circle cx="${cx.toFixed(1)}" cy="${y.toFixed(1)}" r="${rCa}" fill="#1e40af" stroke="#60a5fa" stroke-width="1.2" />`
        );
      }
    }
    rowIdx++;
  }

  // Anode lamellar graphite flakes
  const anFlakes = [];
  const rowStepAn = clamp(9 + epsAn * 16, 10, 16);
  let anRow = 0;
  for (let y = anTop + 4; y <= cuTop - 9; y += rowStepAn) {
    const xOff = anRow % 2 === 0 ? 40 : 58;
    for (let c = 0; c < 6; c++) {
      const fx = xOff + c * 52;
      if (fx + 40 < 370) {
        anFlakes.push(
          `<rect x="${fx}" y="${y.toFixed(1)}" width="40" height="7.5" rx="3.2" fill="#334155" stroke="#94a3b8" stroke-width="0.9" />`
        );
      }
    }
    anRow++;
  }

  // Tortuous Li+ trajectory weaving through cathode pores -> separator -> anode
  const zigAmp = clamp(7 + (tauCa - 1.65) * 38, 7, 46);
  const steps = Math.max(3, Math.round(caH / 16));
  const pts = [[198, caTop + 5]];
  for (let i = 1; i <= steps; i++) {
    const py = caTop + 5 + ((caH - 8) * i) / steps;
    const px = 198 + (i % 2 === 1 ? zigAmp : -zigAmp);
    pts.push([px, py]);
  }
  pts.push([198, sepY + 8]);
  pts.push([198 + ( steps % 2 === 0 ? 12 : -12), anTop + Math.min(28, anH * 0.6)]);
  const pathD = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

  // Dendrites sprouting on anode surface if worst-case local N/P_min < 1.02
  const isPlating = npMin < 1.02;
  const isChoked = epsCa < 0.18 || epsAn < 0.20;
  let dendriteSvg = "";
  if (isPlating) {
    const spikes = [86, 134, 182, 236, 288, 330];
    dendriteSvg = `
      <g>
        ${spikes
          .map(
            (sx, idx) =>
              `<path d="M ${sx - 5} ${anTop + 1} L ${sx} ${sepY + (idx % 2 === 0 ? 2 : 5)} L ${sx + 5} ${anTop + 1} Z" fill="#fb7185" stroke="#fecdd3" stroke-width="0.9" />`
          )
          .join("")}
        <rect x="64" y="${sepY - 1}" width="270" height="18" rx="4" fill="rgba(190,18,60,0.88)" />
        <text x="199" y="${sepY + 11.5}" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--font-mono)" fill="#fff1f2">
          ⚠ 局部 N/P_min = ${npMin.toFixed(2)} &lt; 1.02：负极表面析出金属锂枝晶！
        </text>
      </g>`;
  }

  // Right Pane Telemetry Visual Bars (x = 406..660)
  const toNpX = (v) => 414 + clamp((v - 0.95) / 0.35, 0.01, 0.99) * 238;
  const xMin = toNpX(npMin);
  const xNom = toNpX(np);
  const xRedline = toNpX(1.02);
  const kapCaPct = clamp(kapCa * 100, 2, 100);
  const kapAnPct = clamp(kapAn * 100, 2, 100);

  svg.innerHTML = `
    <defs>
      <pattern id="scope-grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.08)" stroke-width="0.7" />
      </pattern>
      <marker id="li-tip" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="${isChoked ? "#fbbf24" : "#38bdf8"}" />
      </marker>
    </defs>

    <rect x="0" y="0" width="680" height="256" fill="url(#scope-grid)" />

    <!-- Calendering Roller Pressure Indicator above Al Foil -->
    <g opacity="0.85">
      <text x="198" y="${Math.max(13, alTop - 6)}" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">
        ↓ 辊压压实 PD_正 = ${state.sim.pdCa.toFixed(2)} g/cm³ (涂厚 ${lCa.toFixed(0)} μm) ↓
      </text>
    </g>

    <!-- Al Foil -->
    <rect x="32" y="${alTop.toFixed(1)}" width="340" height="11" rx="2" fill="#1e3a5f" stroke="#60a5fa" stroke-opacity="0.5" />
    <text x="42" y="${(alTop + 8.5).toFixed(1)}" font-size="9" font-family="var(--font-mono)" fill="#bfdbfe">Al 铝箔 13μm</text>

    <!-- Cathode Porous Bed (Blue = Liquid Electrolyte Pores) -->
    <rect x="32" y="${caTop.toFixed(1)}" width="340" height="${caH.toFixed(1)}" fill="rgba(56,189,248,${poreAlphaCa})" stroke="rgba(96,165,250,0.4)" />
    ${caCircles.join("")}

    <!-- Microporous Separator -->
    <rect x="26" y="${sepY}" width="352" height="${sepH}" rx="3" fill="#1e293b" stroke="#94a3b8" stroke-dasharray="4 3" />
    <text x="368" y="${sepY + 11.5}" text-anchor="end" font-size="9.5" font-family="var(--font-mono)" fill="#cbd5e1">涂覆隔膜 12μm</text>

    <!-- Anode Graphite Bed -->
    <rect x="32" y="${anTop}" width="340" height="${anH.toFixed(1)}" fill="rgba(56,189,248,${poreAlphaAn})" stroke="rgba(148,163,184,0.38)" />
    ${anFlakes.join("")}

    <!-- Cu Foil -->
    <rect x="32" y="${cuTop.toFixed(1)}" width="340" height="8" rx="2" fill="#78350f" stroke="#fbbf24" stroke-opacity="0.55" />
    <text x="42" y="${(cuTop + 19).toFixed(1)}" font-size="9.5" font-family="var(--font-mono)" fill="#fcd34d">
      Cu 铜箔 6μm · 负极涂厚 ${lAn.toFixed(0)} μm (孔隙率 ${(epsAn * 100).toFixed(1)}%)
    </text>

    <!-- Tortuous Li+ Trajectory -->
    <path d="${pathD}" fill="none" stroke="${isChoked ? "#fbbf24" : "#38bdf8"}" stroke-width="2.3" stroke-linejoin="round" marker-end="url(#li-tip)" />

    ${dendriteSvg}

    <!-- Right Instrument Gauges (x = 414..652) -->
    <line x1="394" y1="16" x2="394" y2="240" stroke="rgba(148,163,184,0.18)" />

    <!-- Gauge 1: N/P Safety Window -->
    <text x="414" y="34" font-size="11" font-weight="600" fill="#e2e8f0">1. N/P 防析锂安全标尺 (含 ±${state.sim.deltaPct.toFixed(1)}% 涂布公差)</text>
    <rect x="414" y="46" width="${(xRedline - 414).toFixed(1)}" height="10" rx="3" fill="rgba(251,113,133,0.36)" />
    <rect x="${xRedline.toFixed(1)}" y="46" width="${(toNpX(1.20) - xRedline).toFixed(1)}" height="10" fill="rgba(52,211,153,0.32)" />
    <rect x="${toNpX(1.20).toFixed(1)}" y="46" width="${(652 - toNpX(1.20)).toFixed(1)}" height="10" rx="3" fill="rgba(251,191,36,0.3)" />

    <line x1="${xMin.toFixed(1)}" y1="41" x2="${xMin.toFixed(1)}" y2="61" stroke="${isPlating ? "#fb7185" : "#34d399"}" stroke-width="3" />
    <line x1="${xNom.toFixed(1)}" y1="41" x2="${xNom.toFixed(1)}" y2="61" stroke="#38bdf8" stroke-width="3" />
    <text x="414" y="73" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">0.95</text>
    <text x="${xRedline.toFixed(1)}" y="73" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#fb7185">1.02红线</text>
    <text x="652" y="73" text-anchor="end" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">1.30</text>
    <text x="414" y="90" font-size="10.5" font-family="var(--font-mono)" fill="${isPlating ? "#fb7185" : "#34d399"}">
      最恶局部 N/P_min = ${npMin.toFixed(2)}  (名义 ${np.toFixed(2)})
    </text>

    <!-- Gauge 2: Liquid Ionic Conductivity Retention (eps^1.5) -->
    <text x="414" y="126" font-size="11" font-weight="600" fill="#e2e8f0">2. 孔道有效离子电导保留率 (κ_eff / κ_0 = ε^1.5)</text>
    <text x="414" y="146" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">正极孔隙 ${(epsCa * 100).toFixed(1)}% · 绕路 τ=${tauCa.toFixed(2)}× → 保留 ${kapCaPct.toFixed(1)}%</text>
    <rect x="414" y="152" width="238" height="8" rx="4" fill="#1e293b" />
    <rect x="414" y="152" width="${clamp(kapCaPct * 6.5, 6, 238).toFixed(1)}" height="8" rx="4" fill="${epsCa < 0.18 ? "#fb7185" : "#38bdf8"}" />

    <text x="414" y="182" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">负极孔隙 ${(epsAn * 100).toFixed(1)}% → 保留 ${kapAnPct.toFixed(1)}%</text>
    <rect x="414" y="188" width="238" height="8" rx="4" fill="#1e293b" />
    <rect x="414" y="188" width="${clamp(kapAnPct * 6.5, 6, 238).toFixed(1)}" height="8" rx="4" fill="${epsAn < 0.20 ? "#fb7185" : "#34d399"}" />

    <text x="414" y="224" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">
      蓝色底越亮 = 电解液孔隙越充沛；青色折线越弯 = 浓差极化越大
    </text>
  `;
}

function hydrateInstrument1MicroSandbox() {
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

    for (const [id, v] of [
      ["k-cw-ca", s.cwCa],
      ["k-pd-ca", s.pdCa],
      ["k-cw-an", s.cwAn],
      ["k-delta", s.deltaPct],
      ["k-qs-ca", s.qsCa],
      ["k-w-ca", s.wCa],
      ["k-qs-an", s.qsAn],
      ["k-pd-an", s.pdAn],
    ]) {
      const el = document.getElementById(id);
      if (el) el.value = String(v);
    }

    const hMin = document.getElementById("h-cw-min");
    const hMax = document.getElementById("h-cw-max");
    if (hMin) hMin.textContent = `${fmtCw(8.0)} 薄涂快充`;
    if (hMax) hMax.textContent = `${fmtCw(32.0)} 厚涂高比能`;

    document.querySelectorAll("#sb-presets .scope-opt").forEach((b) => {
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
    setT("ro-np-min", `最恶 N/P_min ${npMin.toFixed(2)} · 面容 ${qCa.toFixed(2)} mAh/cm²`);
    setT("ro-thick", `${lCa.toFixed(0)} / ${lAn.toFixed(0)} μm`);
    setT("ro-stack-h", `双面单元总厚 ${stackUm.toFixed(0)} μm`);
    setT("ro-eps", `${(epsCa * 100).toFixed(1)}% / ${(epsAn * 100).toFixed(1)}%`);
    setT("ro-tau", `正极绕路 τ=${tauCa.toFixed(2)}× · 负 τ=${tauAn.toFixed(2)}×`);
    setT("ro-whkg", `${Math.round(whKg)} Wh/kg`);
    setT("ro-whl", `体积 ≈ ${Math.round(whL)} Wh/L`);

    drawMicroElectrodeSvg({ lCa, lAn, epsCa, epsAn, tauCa, kapCa, kapAn, np, npMin });

    const dot = document.getElementById("mc-status-dot");
    const statusEl = document.getElementById("ro-status");
    if (statusEl && dot) {
      if (npMin < 1.02) {
        dot.className = "lv-dot is-err";
        statusEl.className = "status-notice is-err";
        statusEl.textContent = `析锂红线警告：虽然名义 N/P = ${np.toFixed(2)}，但叠加 ±${s.deltaPct.toFixed(1)}% 涂布波动后局部 N/P_min 跌至 ${npMin.toFixed(2)} (<1.02)——看上方截面图，负极表面已长出刺向隔膜的金属锂枝晶！`;
      } else if (rawEpsCa < 0.18 || rawEpsAn < 0.20) {
        dot.className = "lv-dot is-err";
        statusEl.className = "status-notice is-err";
        statusEl.textContent = `过压闭孔警告：压实密度过高把气孔率挤到 ${(Math.min(epsCa, epsAn) * 100).toFixed(1)}%，上方青色 Li⁺ 穿行路径剧烈弯折，电解液浸润困难且极易压碎颗粒。`;
      } else if (np > 1.20) {
        dot.className = "lv-dot is-warn";
        statusEl.className = "status-notice is-warn";
        statusEl.textContent = `负极配比偏冗余：N/P = ${np.toFixed(2)} (>1.20)，过多富余负极在首周化成会多长 SEI 膜白白消耗正极锂源，拉低首效与比能量。`;
      } else if (lCa > 105 || lAn > 95) {
        dot.className = "lv-dot is-warn";
        statusEl.className = "status-notice is-warn";
        statusEl.textContent = `厚极片扩散提示：单面涂厚达 ${Math.max(lCa, lAn).toFixed(1)} μm，适合慢充高能量场景；大倍率快充下液相扩散路径较长。`;
      } else {
        dot.className = "lv-dot";
        statusEl.className = "status-notice is-ok";
        statusEl.textContent = `物理窗口健康：最恶局部 N/P_min = ${npMin.toFixed(2)} 安全无析锂，正负极孔隙率（${(epsCa * 100).toFixed(1)}% / ${(epsAn * 100).toFixed(1)}%）畅通导离子且兼顾能量密度。`;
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
              n.id === sel ? "is-sel" : up.has(n.id) ? "is-up" : down.has(n.id) ? "is-down" : "is-dim";
            const role =
              n.id === sel ? "当前选中" : up.has(n.id) ? "↑ 上游决定因素" : down.has(n.id) ? "↓ 下游传导影响" : "点击查看传导";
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
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:10px;border-top:1px solid var(--rule);">
          <div><strong><code class="mono">${escapeHtml(selObj.sym)}</code> ${escapeHtml(selObj.name)}</strong>：${escapeHtml(selObj.note)}</div>
          <button class="quiet-btn mono" type="button" data-peek-card="${escapeHtml(selObj.cardId)}">右侧抽屉速览词条 →</button>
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

  for (const [id, key] of [
    ["k-cw-ca", "cwCa"],
    ["k-pd-ca", "pdCa"],
    ["k-cw-an", "cwAn"],
    ["k-delta", "deltaPct"],
    ["k-qs-ca", "qsCa"],
    ["k-w-ca", "wCa"],
    ["k-qs-an", "qsAn"],
    ["k-pd-an", "pdAn"],
  ]) {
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

// ============================================================================
// 7. Flagship Instrument 2: LFP vs NCM Real V–SOC Plateau & Error Magnifier
// ============================================================================
function ocvNcm(s) {
  return 3.42 + 0.52 * s + 0.26 * Math.pow(s, 2.2) - 0.58 * Math.exp(-s / 0.035);
}

function ocvLfp(s) {
  return 3.285 + 0.055 * s - 0.72 * Math.exp(-s / 0.042) + 0.31 * Math.exp((s - 1) / 0.032);
}

function invertOcv(fn, targetV) {
  if (targetV <= fn(0)) return 0;
  if (targetV >= fn(1)) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 28; i++) {
    const mid = 0.5 * (lo + hi);
    if (fn(mid) < targetV) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

function renderVsocExplorer() {
  const svg = document.getElementById("vsoc-svg");
  if (!svg) return;

  const socPct = state.vsocTarget;
  const s0 = socPct / 100;
  const dv = state.vsocErrMv / 1000;

  // Plot box inside 680x242: x=[56..654], y=[18..206], V=[2.60..4.28]
  const xOfS = (s) => 56 + s * 598;
  const yOfV = (v) => 206 - ((v - 2.60) / (4.28 - 2.60)) * 188;

  const buildCurve = (fn) => {
    const pts = [];
    for (let i = 0; i <= 100; i++) {
      const s = i / 100;
      pts.push(`${i === 0 ? "M" : "L"} ${xOfS(s).toFixed(1)} ${yOfV(fn(s)).toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const vNcm = ocvNcm(s0);
  const vLfp = ocvLfp(s0);
  const ncmLo = invertOcv(ocvNcm, vNcm - dv);
  const ncmHi = invertOcv(ocvNcm, vNcm + dv);
  const lfpLo = invertOcv(ocvLfp, vLfp - dv);
  const lfpHi = invertOcv(ocvLfp, vLfp + dv);

  const ncmSpan = (ncmHi - ncmLo) * 100;
  const lfpSpan = (lfpHi - lfpLo) * 100;

  svg.innerHTML = `
    <!-- Grid & Axes -->
    ${[2.8, 3.2, 3.6, 4.0, 4.2]
      .map(
        (v) => `
      <line x1="56" y1="${yOfV(v).toFixed(1)}" x2="654" y2="${yOfV(v).toFixed(1)}" stroke="rgba(148,163,184,0.12)" />
      <text x="48" y="${(yOfV(v) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">${v.toFixed(1)}V</text>`
      )
      .join("")}
    ${[0, 20, 40, 60, 80, 100]
      .map(
        (p) => `
      <line x1="${xOfS(p / 100).toFixed(1)}" y1="18" x2="${xOfS(p / 100).toFixed(1)}" y2="206" stroke="rgba(148,163,184,0.08)" />
      <text x="${xOfS(p / 100).toFixed(1)}" y="224" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="#94a3b8">${p}% SOC</text>`
      )
      .join("")}

    <!-- LFP SOC Uncertainty Shaded Projection -->
    <rect x="${xOfS(lfpLo).toFixed(1)}" y="${yOfV(vLfp + dv).toFixed(1)}" width="${Math.max(3, xOfS(lfpHi) - xOfS(lfpLo)).toFixed(1)}" height="${(206 - yOfV(vLfp + dv)).toFixed(1)}" fill="rgba(52,211,153,0.17)" stroke="rgba(52,211,153,0.45)" stroke-dasharray="3 2" />

    <!-- NCM SOC Uncertainty Shaded Projection -->
    <rect x="${xOfS(ncmLo).toFixed(1)}" y="${yOfV(vNcm + dv).toFixed(1)}" width="${Math.max(3, xOfS(ncmHi) - xOfS(ncmLo)).toFixed(1)}" height="${(206 - yOfV(vNcm + dv)).toFixed(1)}" fill="rgba(56,189,248,0.22)" stroke="rgba(56,189,248,0.55)" />

    <!-- OCV Curves -->
    <path d="${buildCurve(ocvNcm)}" fill="none" stroke="#38bdf8" stroke-width="2.5" />
    <path d="${buildCurve(ocvLfp)}" fill="none" stroke="#34d399" stroke-width="2.5" />

    <!-- Probe Points -->
    <line x1="${xOfS(s0).toFixed(1)}" y1="18" x2="${xOfS(s0).toFixed(1)}" y2="206" stroke="rgba(241,245,249,0.28)" stroke-dasharray="3 3" />
    <circle cx="${xOfS(s0).toFixed(1)}" cy="${yOfV(vNcm).toFixed(1)}" r="5" fill="#38bdf8" stroke="#0c111b" stroke-width="1.5" />
    <circle cx="${xOfS(s0).toFixed(1)}" cy="${yOfV(vLfp).toFixed(1)}" r="5" fill="#34d399" stroke="#0c111b" stroke-width="1.5" />

    <!-- Span Labels on Graph -->
    <text x="${(0.5 * (xOfS(lfpLo) + xOfS(lfpHi))).toFixed(1)}" y="198" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--font-mono)" fill="#34d399">
      LFP 迷雾区: ${(lfpLo * 100).toFixed(0)}%–${(lfpHi * 100).toFixed(0)}% (跨 ${lfpSpan.toFixed(1)}%)
    </text>
  `;

  const setT = (id, t) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t;
  };
  setT("vs-soc-val", `${socPct}%`);
  setT("vs-err-val", `±${state.vsocErrMv} mV`);
  setT("vs-kpi-soc", `${socPct}% SOC`);
  setT("vs-kpi-err", `叠加误差带 ±${state.vsocErrMv} mV`);
  setT("vs-ncm-span", `±${(ncmSpan / 2).toFixed(1)}% (总跨 ${ncmSpan.toFixed(1)}%)`);
  setT("vs-ncm-v", `V_OCV = ${vNcm.toFixed(3)} V · 斜率陡峭好查表`);
  setT("vs-lfp-span", `总跨 ${lfpSpan.toFixed(1)}% SOC`);
  setT("vs-lfp-v", `V_OCV = ${vLfp.toFixed(3)} V (${(lfpLo * 100).toFixed(0)}%–${(lfpHi * 100).toFixed(0)}%)`);

  const inKnee = socPct >= 92 || socPct <= 13;
  setT("vs-bms-tip", inKnee ? "进入铁锂陡峭拐点区！" : "铁锂处于平坦盲区");
  setT(
    "vs-bms-sub",
    inKnee
      ? "此处斜率骤增，适合做满充 SOC 锚点校准与末端均衡"
      : "严禁在此区间开电压均衡！SOC 依赖安时积分 + EKF"
  );
}

function hydrateGuide02Instruments() {
  // 1. 9-Layer Blueprint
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
            `<button class="text-chip mono" type="button" data-peek-card="${escapeHtml(c.id)}">${escapeHtml(c.abbr)} · ${escapeHtml(c.titleZh)}</button>`
        )
        .join("");
      inspector.innerHTML = `
        <div><strong>${escapeHtml(layer.title)}</strong> <span class="mono" style="font-size:12px;color:var(--ink-subtle);margin-left:8px;">${escapeHtml(layer.scale)}</span></div>
        <div class="dr-grid">
          <div><strong>物理职责：</strong>${escapeHtml(layer.role)}</div>
          <div><strong>失控隐患：</strong>${escapeHtml(layer.risk)}</div>
        </div>
        <div class="scale-terms" style="margin-top:12px;">${links}</div>
      `;
    }
  };

  const renderFlow = () => {
    const chg = state.flowMode === "charge";
    document.querySelectorAll("#bp-flow-bar .scope-opt").forEach((b) => {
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
      eText.textContent = chg ? "外电路 e⁻ →" : "← 外电路 e⁻";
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

  // 2. V-SOC Error Explorer
  const socSlider = document.getElementById("vs-soc-slider");
  const errSlider = document.getElementById("vs-err-slider");
  if (socSlider) {
    socSlider.value = String(state.vsocTarget);
    socSlider.addEventListener("input", (e) => {
      state.vsocTarget = Number(e.target.value);
      renderVsocExplorer();
    });
  }
  if (errSlider) {
    errSlider.value = String(state.vsocErrMv);
    errSlider.addEventListener("input", (e) => {
      state.vsocErrMv = Number(e.target.value);
      renderVsocExplorer();
    });
  }

  renderLayer();
  renderFlow();
  renderVsocExplorer();
}

// ============================================================================
// 8. Guide 03 Pipeline Stepper
// ============================================================================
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
          `<button class="text-chip mono" type="button" data-peek-card="${escapeHtml(c.id)}">${escapeHtml(c.abbr)} · ${escapeHtml(c.titleZh)}</button>`
      )
      .join("");

    inspector.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <div>
          <strong style="font-size:16px;">${escapeHtml(st.step)} · ${escapeHtml(st.name)}</strong>
          <span class="mono" style="font-size:12px;color:var(--ink-subtle);margin-left:8px;">${escapeHtml(st.phase)} · ${escapeHtml(st.en)}</span>
        </div>
        <button class="quiet-btn mono" type="button" data-peek-card="${escapeHtml(st.cardId)}">速览该工序词条 →</button>
      </div>
      <p style="margin:0 0 10px;color:var(--ink-secondary);">${escapeHtml(st.summary)}</p>
      <div class="dr-grid">
        <div><strong>核心受控参数：</strong>${escapeHtml(st.coreControl)}</div>
        <div><strong>失控典型缺陷：</strong>${escapeHtml(st.defectRisks)}</div>
      </div>
      <div class="scale-terms" style="margin-top:12px;">
        <span style="font-size:12px;color:var(--ink-subtle);align-self:center;">本工序永久锁定的指标：</span>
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
// 9. Flagship Instrument 3: 3-Panel Aging CT (dQ/dV + EIS + BMS Fast-Charge)
// ============================================================================
const CT_PROFILES = {
  bol: {
    title: "当前工况：健康新电芯基准 (BOL)",
    dot: "",
    color: "#38bdf8",
    dqShift: 0,
    dqScale1: 1.0,
    dqScale2: 1.0,
    rOhm: 18,
    rSei: 20,
    rCt: 28,
    cSteps: [3.0, 2.3, 1.5, 0.7],
    anMarginMv: [85, 55, 36, 28],
    diagnosis:
      "三大图谱全部处于出厂健康基线：dQ/dV 两处石墨—正极相变峰高耸对称；EIS 高频欧姆截距小、SEI 与电荷转移半圆紧凑；BMS 释放高达 3.0C 首段快充电流，同时把负极电位稳稳控制在 +28 mV 以上安全区（零析锂）。",
    cards: ["dq-dv-ica", "eis-drt", "fast-charge-map"],
  },
  lli: {
    title: "当前工况：LLI 活性锂库存损失（SEI 反复增厚吃掉活锂）",
    dot: "is-warn",
    color: "#fbbf24",
    dqShift: 0.24,
    dqScale1: 0.72,
    dqScale2: 0.94,
    rOhm: 22,
    rSei: 44,
    rCt: 33,
    cSteps: [2.6, 2.0, 1.3, 0.6],
    anMarginMv: [72, 46, 30, 24],
    diagnosis:
      "判读特征：① dQ/dV 低电压相变峰明显向右平移且前峰被截断（正负极可用化学计量窗发生滑动错位），但主峰骨架未崩塌；② EIS 第一个中高频半圆（R_SEI）显著鼓大；③ BMS 根据 SOH 更新容量基准并适度下调快充台阶电流。",
    cards: ["lli", "sei-cei", "dq-dv-ica", "eis-drt"],
  },
  lam: {
    title: "当前工况：LAM 极片活性物质失活（颗粒微裂纹 / 脱联掉粉）",
    dot: "is-warn",
    color: "#f97316",
    dqShift: 0.08,
    dqScale1: 0.52,
    dqScale2: 0.48,
    rOhm: 25,
    rSei: 26,
    rCt: 58,
    cSteps: [2.1, 1.5, 1.0, 0.5],
    anMarginMv: [60, 35, 22, 18],
    diagnosis:
      "判读特征：① dQ/dV 特征相变峰的峰值高度与包络面积双双大幅塌陷（代表能参与嵌脱锂的晶格总座位本身变少了）；② EIS 第二个中低频半圆（电荷转移阻抗 R_ct）因有效反应界面面积萎缩而剧烈膨胀；③ 局部电流密度升高迫使 BMS 提前降额。",
    cards: ["lam", "conductivity-loss", "dq-dv-ica", "eis-drt"],
  },
  cold: {
    title: "当前工况：低温 / 孔道堵塞高内阻（若不降额将跌破 0V 析锂红线！）",
    dot: "is-err",
    color: "#fb7185",
    dqShift: 0.36,
    dqScale1: 0.64,
    dqScale2: 0.68,
    rOhm: 42,
    rSei: 36,
    rCt: 78,
    cSteps: [1.1, 0.8, 0.5, 0.25],
    anMarginMv: [32, 12, -18, -26],
    diagnosis:
      "高危判读：① 电解液粘度飙升与固相扩散迟缓使 dQ/dV 峰整体向右宽化偏移；② EIS 高频截距 R_ohm 右移且 R_ct 半圆暴涨近 3 倍；③ 右图红色曲线展示：若强行沿用常温快充电流，负极电位直接跌穿 0.00 V 红线进入析锂区！BMS 必须先触发热管理预热并大幅削减快充 Map 电流。",
    cards: ["lithium-plating", "knee-point", "thermal-management-dt", "fast-charge-map"],
  },
};

function hydrateInstrument3CtScope() {
  const svg = document.getElementById("ct-svg");
  const readout = document.getElementById("ct-readout");
  const bar = document.getElementById("ct-mode-bar");

  const dqCurvePoints = (prof, x0, w, yBase, hMax) => {
    const pts = [];
    for (let i = 0; i <= 70; i++) {
      const u = i / 70; // normalized voltage 0..1
      const g1 = prof.dqScale1 * 0.72 * Math.exp(-Math.pow((u - (0.30 + prof.dqShift * 0.45)) / 0.085, 2));
      const g2 = prof.dqScale2 * 1.0 * Math.exp(-Math.pow((u - (0.64 + prof.dqShift * 0.35)) / 0.095, 2));
      const val = Math.min(1.08, 0.06 + g1 + g2);
      const px = x0 + u * w;
      const py = yBase - val * hMax;
      pts.push(`${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const eisNyquistPoints = (prof, x0, yBase) => {
    // Scale 1 mOhm -> 1.08 px so max ~195 px fits inside 210px pane
    const sc = 1.02;
    const pts = [];
    const r0 = prof.rOhm * sc;
    const r1 = prof.rSei * sc;
    const r2 = prof.rCt * sc;
    // Semicircle 1: SEI
    for (let i = 0; i <= 20; i++) {
      const th = Math.PI * (1 - i / 20);
      const rx = r0 + 0.5 * r1 + 0.5 * r1 * Math.cos(th);
      const ry = 0.48 * r1 * Math.sin(th);
      pts.push(`${i === 0 ? "M" : "L"} ${(x0 + rx).toFixed(1)} ${(yBase - ry).toFixed(1)}`);
    }
    // Semicircle 2: R_ct
    for (let i = 1; i <= 24; i++) {
      const th = Math.PI * (1 - i / 24);
      const rx = r0 + r1 + 0.5 * r2 + 0.5 * r2 * Math.cos(th);
      const ry = 0.52 * r2 * Math.sin(th);
      pts.push(`L ${(x0 + rx).toFixed(1)} ${(yBase - ry).toFixed(1)}`);
    }
    // 45-degree Warburg diffusion tail
    const tailX = r0 + r1 + r2;
    pts.push(`L ${(x0 + tailX + 26).toFixed(1)} ${(yBase - 28).toFixed(1)}`);
    return pts.join(" ");
  };

  const fastChargeStepPath = (steps, x0, w, yBase, scaleY) => {
    const segW = w / steps.length;
    const d = [];
    steps.forEach((cVal, i) => {
      const sx = x0 + i * segW;
      const ex = sx + segW;
      const py = yBase - cVal * scaleY;
      d.push(`${i === 0 ? "M" : "L"} ${sx.toFixed(1)} ${py.toFixed(1)} L ${ex.toFixed(1)} ${py.toFixed(1)}`);
    });
    return d.join(" ");
  };

  const anodePotentialPath = (mvArr, x0, w, yZero) => {
    // yZero = 0.00V line; +100 mV is above yZero, negative mV dips below yZero into plating!
    const pts = [];
    mvArr.forEach((mv, i) => {
      const px = x0 + ((i + 0.5) / mvArr.length) * w;
      const py = yZero - mv * 0.42;
      pts.push(`${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`);
    });
    return pts.join(" ");
  };

  const renderScope = () => {
    const prof = CT_PROFILES[state.ctMode] || CT_PROFILES.bol;
    const bol = CT_PROFILES.bol;

    document.querySelectorAll("#ct-mode-bar .scope-opt").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.ct === state.ctMode);
    });
    const titleEl = document.getElementById("ct-mode-title");
    const dotEl = document.getElementById("ct-dot");
    if (titleEl) titleEl.textContent = prof.title;
    if (dotEl) dotEl.className = `lv-dot ${prof.dot}`;

    if (svg) {
      const yZero = 182;
      svg.innerHTML = `
        <!-- 3 Panel Frames -->
        <rect x="12" y="12" width="220" height="214" rx="8" fill="#121927" stroke="rgba(148,163,184,0.2)" />
        <rect x="248" y="12" width="224" height="214" rx="8" fill="#121927" stroke="rgba(148,163,184,0.2)" />
        <rect x="488" y="12" width="220" height="214" rx="8" fill="#121927" stroke="rgba(148,163,184,0.2)" />

        <!-- PANEL 1: dQ/dV -->
        <text x="24" y="31" font-size="11" font-weight="650" fill="#f1f5f9">A. dQ/dV 容量增量相变峰</text>
        <line x1="26" y1="196" x2="218" y2="196" stroke="rgba(148,163,184,0.3)" />
        <path d="${dqCurvePoints(bol, 28, 186, 196, 134)}" fill="none" stroke="rgba(148,163,184,0.45)" stroke-width="1.5" stroke-dasharray="4 3" />
        <path d="${dqCurvePoints(prof, 28, 186, 196, 134)}" fill="none" stroke="${prof.color}" stroke-width="2.4" />
        <text x="122" y="214" text-anchor="middle" font-size="9.5" font-family="var(--font-mono)" fill="#94a3b8">电压 V (虚线:新电芯基准)</text>

        <!-- PANEL 2: EIS Nyquist -->
        <text x="260" y="31" font-size="11" font-weight="650" fill="#f1f5f9">B. EIS 阻抗谱 (R_ohm + 双半圆)</text>
        <line x1="262" y1="196" x2="458" y2="196" stroke="rgba(148,163,184,0.3)" />
        <path d="${eisNyquistPoints(bol, 262, 196)}" fill="none" stroke="rgba(148,163,184,0.45)" stroke-width="1.5" stroke-dasharray="4 3" />
        <path d="${eisNyquistPoints(prof, 262, 196)}" fill="none" stroke="${prof.color}" stroke-width="2.4" />
        <text x="275" y="186" font-size="8.8" font-family="var(--font-mono)" fill="#94a3b8">SEI</text>
        <text x="325" y="186" font-size="8.8" font-family="var(--font-mono)" fill="#94a3b8">R_ct</text>
        <text x="360" y="214" text-anchor="middle" font-size="9.5" font-family="var(--font-mono)" fill="#94a3b8">实部 Re(Z) → 越靠右内阻越大</text>

        <!-- PANEL 3: BMS Fast-Charge Step Map & Anode Potential -->
        <text x="500" y="31" font-size="11" font-weight="650" fill="#f1f5f9">C. BMS 阶梯快充 &amp; 负极电位</text>
        <!-- Top half: Stepped Current C-rate -->
        <path d="${fastChargeStepPath(bol.cSteps, 504, 188, 122, 24)}" fill="none" stroke="rgba(148,163,184,0.42)" stroke-width="1.4" stroke-dasharray="4 3" />
        <path d="${fastChargeStepPath(prof.cSteps, 504, 188, 122, 24)}" fill="none" stroke="${prof.color}" stroke-width="2.3" />
        <text x="506" y="54" font-size="9" font-family="var(--font-mono)" fill="#cbd5e1">快充电流台阶 I(SOC)</text>

        <!-- Bottom half: Anode Potential vs 0.00V Li-Plating Redline -->
        <rect x="504" y="${yZero}" width="188" height="22" fill="rgba(251,113,133,0.16)" />
        <line x1="504" y1="${yZero}" x2="692" y2="${yZero}" stroke="#fb7185" stroke-width="1.3" stroke-dasharray="3 2" />
        <text x="690" y="${yZero - 3}" text-anchor="end" font-size="8.8" font-family="var(--font-mono)" fill="#fb7185">0.00V 析锂悬崖线</text>
        <path d="${anodePotentialPath(prof.anMarginMv, 504, 188, yZero)}" fill="none" stroke="${state.ctMode === "cold" ? "#fb7185" : "#34d399"}" stroke-width="2.2" />
        <text x="598" y="214" text-anchor="middle" font-size="9.5" font-family="var(--font-mono)" fill="#94a3b8">10% → 80% SOC 充电进程</text>
      `;
    }

    if (readout) {
      const chips = prof.cards
        .map((cid) => state.cardMap.get(cid))
        .filter(Boolean)
        .map(
          (c) =>
            `<button class="text-chip mono" type="button" data-peek-card="${escapeHtml(c.id)}">${escapeHtml(c.abbr)} · ${escapeHtml(c.titleZh)}</button>`
        )
        .join("");
      readout.innerHTML = `
        <p style="margin:0 0 10px;color:var(--ink-secondary);">${escapeHtml(prof.diagnosis)}</p>
        <div class="scale-terms">${chips}</div>
      `;
    }
  };

  bar?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ct]");
    if (!b) return;
    state.ctMode = b.dataset.ct;
    renderScope();
  });

  renderScope();
}

// ============================================================================
// 10. Topbar Search Dropdown, URL Routing & Global Event Wiring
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
    searchDropdown.innerHTML = `<div class="sd-empty">未检索到包含「${escapeHtml(q.trim())}」的图解或词条</div>`;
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
    if (hits.length && hits[0].type === "card") {
      navigateTo({ kind: "card", id: hits[0].id }, { updateHash: false });
      return;
    }
  }

  if (!rawHash) {
    if (modParam && state.moduleMap.has(modParam)) {
      navigateTo({ kind: "dict", mod: modParam, tier: "all" }, { updateHash: false });
    } else {
      navigateTo({ kind: "overview" }, { updateHash: false });
    }
    return;
  }

  if (rawHash === "overview") navigateTo({ kind: "overview" }, { updateHash: false });
  else if (rawHash === "workbench") navigateTo({ kind: "guide", id: "guide-01" }, { updateHash: false, scrollToId: "inline-sandbox" });
  else if (rawHash === "anatomy") navigateTo({ kind: "guide", id: "guide-02" }, { updateHash: false });
  else if (rawHash === "pipeline") navigateTo({ kind: "guide", id: "guide-03" }, { updateHash: false });
  else if (["guide-01", "guide-02", "guide-03", "guide-04"].includes(rawHash)) {
    navigateTo({ kind: "guide", id: rawHash }, { updateHash: false });
  } else if (rawHash === "core") {
    navigateTo({ kind: "dict", mod: "all", tier: "core" }, { updateHash: false });
  } else if (rawHash === "codex" || rawHash === "dict") {
    navigateTo({ kind: "dict", mod: "all", tier: "all" }, { updateHash: false });
  } else if (state.moduleMap.has(rawHash)) {
    navigateTo({ kind: "dict", mod: rawHash, tier: "all" }, { updateHash: false });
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
  document.getElementById("rail-core-dict-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "dict", mod: "all", tier: "core" });
  });
  document.getElementById("rail-all-dict-btn")?.addEventListener("click", () => {
    navigateTo({ kind: "dict", mod: "all", tier: "all" });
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
    if (e.key === "Escape" && state.peekCardId) {
      e.preventDefault();
      closePeekDrawer();
      return;
    }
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

  document.getElementById("quick-note-btn")?.addEventListener("click", () => {
    let title = "电池百科 · ALUSI LAB";
    let snippet = "";
    const activeId = state.peekCardId || (state.view.kind === "card" ? state.view.id : null);
    if (activeId) {
      const c = state.cardMap.get(activeId);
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

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".tb-search-wrap")) closeSearchDropdown();

    const peekTrigger = e.target.closest("[data-peek-card]");
    if (peekTrigger) {
      openPeekDrawer(peekTrigger.dataset.peekCard);
      return;
    }

    const openCore = e.target.closest("[data-open-core]");
    if (openCore) {
      navigateTo({ kind: "dict", mod: "all", tier: "core" });
      return;
    }

    const setTier = e.target.closest("[data-set-tier]");
    if (setTier) {
      const curMod = state.view.kind === "dict" ? state.view.mod : "all";
      navigateTo({ kind: "dict", mod: curMod, tier: setTier.dataset.setTier });
      return;
    }

    const setMod = e.target.closest("[data-set-mod]");
    if (setMod) {
      const curTier = state.view.kind === "dict" ? state.view.tier : "all";
      navigateTo({ kind: "dict", mod: setMod.dataset.setMod, tier: curTier });
      return;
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
        navigateTo({ kind: "dict", mod: mid, tier: "all" });
      }
      return;
    }

    const dictBtn = e.target.closest("[data-open-dict]");
    if (dictBtn) {
      navigateTo({ kind: "dict", mod: dictBtn.dataset.openDict, tier: "all" });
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
// 11. Bootstrap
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
