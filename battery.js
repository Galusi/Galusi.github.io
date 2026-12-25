/**
 * ALUSI LAB — Battery Engineering Codex (/battery/)
 * Zero-dependency interactive physics simulator, causal graph, SVG cell anatomy,
 * 10-step manufacturing pipeline & 68-card fuzzy-searchable encyclopedia.
 */

// ============================================================================
// 1. Theme Sync & Frosted Topbar Navigation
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

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Section scroll-spy for topbar links
const navLinks = [...document.querySelectorAll(".jump-link[data-nav-section]")];
const observedSections = ["workbench", "anatomy", "pipeline", "codex"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if ("IntersectionObserver" in window && observedSections.length) {
  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (!visible.length) return;
      const activeId = visible[0].target.id;
      for (const link of navLinks) {
        link.classList.toggle("is-active", link.dataset.navSection === activeId);
      }
    },
    { rootMargin: "-18% 0px -62% 0px", threshold: [0, 0.2, 0.5] }
  );
  observedSections.forEach((sec) => io.observe(sec));
}

// ============================================================================
// 2. Application State & Data Store
// ============================================================================
const state = {
  modules: [],
  moduleMap: new Map(),
  quickQuestions: [],
  chemistries: [],
  formFactors: [],
  pipeline: [],
  cards: [],
  cardMap: new Map(),

  // Search & Filter State
  searchQuery: "",
  activeModule: "all",
  activeQuestionId: null,

  // Causal Graph State
  selectedNodeId: "cw",

  // Simulator State (internal canonical unit: single-side mg/cm²)
  preset: "lfp",
  cwUnit: "mg_cm2", // "mg_cm2" | "g_m2"
  cwSide: "single", // "single" | "double"
  sim: {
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
  computed: null,

  // Anatomy & Pipeline State
  anatomyTab: "blueprint",
  flowMode: "charge",
  selectedLayer: "overhang",
  selectedStepIdx: 0,
};

const SIM_PRESETS = {
  lfp: {
    label: "LFP + 人造石墨",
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
    label: "高镍 NCM811 + 硅碳复合",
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
    label: "高功率快充 NCM + 快充石墨",
    qsCa: 178,
    wCa: 95.0,
    rhoCa: 4.55,
    cwCa: 13.5,
    pdCa: 3.15,
    vNom: 3.68,
    qsAn: 348,
    wAn: 94.5,
    rhoAn: 2.22,
    cwAn: 7.2,
    pdAn: 1.42,
    deltaPct: 1.5,
  },
};

// ============================================================================
// 3. Part A: 4-Stage Causal Coupling Node Graph Definition
// ============================================================================
const CAUSAL_COLUMNS = [
  {
    stage: "STAGE 1 · 材料本征",
    nodes: [
      {
        id: "qs",
        symbol: "q_s",
        name: "活性克容量",
        cardId: "specific-capacity",
        formula: "q_theo = (n·F) / (3.6·M) ； Q_area = CW × w_act × q_s",
        mechanism:
          "单位质量活性材料可逆脱嵌锂离子的上限。克容量越高，达到同等面容量所需的涂布面密度 CW 与极片厚度 L 越低。",
        liveValue: (c, s) => `正 ${s.qsCa} / 负 ${s.qsAn} mAh/g`,
      },
      {
        id: "w_act",
        symbol: "w_act",
        name: "活性物质量占比",
        cardId: "formulation-ratio",
        formula: "w_act + w_cond + w_binder = 100% ； 1/ρ_true = Σ(w_i / ρ_i)",
        mechanism:
          "固配比中活性粉体所占质量分数。提高 w_act 可直接抬升面容量，但过度压缩导电剂或粘结剂会导致电子网络断联或脱膜掉粉。",
        liveValue: (c, s) => `正 ${s.wCa.toFixed(1)}% / 负 ${s.wAn.toFixed(1)}%`,
      },
      {
        id: "rho_true",
        symbol: "ρ_true",
        name: "复合涂层真密度",
        cardId: "true-density",
        formula: "1 / ρ_true = w_act/ρ_act + w_cond/ρ_cond + w_bind/ρ_bind",
        mechanism:
          "扣除一切微孔后的固相骨架极限密度（氦气比重法测定），是计算压实后剩余孔隙率 ε = 1 − PD/ρ_true 的天花板基准。",
        liveValue: (c, s) => `正 ${s.rhoCa.toFixed(2)} / 负 ${s.rhoAn.toFixed(2)} g/cm³`,
      },
    ],
  },
  {
    stage: "STAGE 2 · 极片工艺旋钮",
    nodes: [
      {
        id: "cw",
        symbol: "CW",
        name: "涂布面密度",
        cardId: "cw",
        formula: "1 mg/cm² = 10 g/m² ； Q_area = CW·w_act·q_s ； L = 10·CW/PD",
        mechanism:
          "狭缝挤压涂布铺在集流体单位面积上的干涂层总质量。调高 CW 能摊薄铜铝箔与隔膜死重提升比能量，但同步加厚涂层拉长液相扩散距离。",
        liveValue: (c) => formatCwPair(c),
      },
      {
        id: "pd",
        symbol: "PD",
        name: "辊压压实密度",
        cardId: "pd",
        formula: "PD (g/cm³) = 10 × CW (mg/cm²) ÷ L (μm) ； ε = 1 − PD / ρ_true",
        mechanism:
          "辊压工序施加线压力将松散干涂层压实后的表观体积密度。提高 PD 可压薄极片抬升体积比能量并改善颗粒电子接触，但会挤压液相离子孔道。",
        liveValue: (c, s) => `正 ${s.pdCa.toFixed(2)} / 负 ${s.pdAn.toFixed(2)} g/cm³`,
      },
    ],
  },
  {
    stage: "STAGE 3 · 微孔几何与传输",
    nodes: [
      {
        id: "q_area",
        symbol: "Q_area",
        name: "单面面容量",
        cardId: "areal-capacity",
        formula: "Q_area (mAh/cm²) = CW (mg/cm²) × w_act × q_s (mAh/g) ÷ 1000",
        mechanism:
          "单位极片面积可吞吐的电量面载量，直接决定正负极容量配比 N/P 以及同等面积下的电流密度 J = C-rate × Q_area。",
        liveValue: (c) => `正 ${c.qCa.toFixed(2)} / 负 ${c.qAn.toFixed(2)} mAh/cm²`,
      },
      {
        id: "thickness",
        symbol: "L",
        name: "单面涂层厚度",
        cardId: "coating-thickness",
        formula: "L (μm) = 10 × CW (mg/cm²) ÷ PD (g/cm³) = CW (g/m²) ÷ PD",
        mechanism:
          "由面密度与压实密度刚性锁定的几何厚度。液相特征扩散时间 τ_diff ∝ (τ·L)² / D_eff，涂厚翻倍会使浓差极化呈平方级恶化。",
        liveValue: (c) => `正 ${c.lCa.toFixed(1)} / 负 ${c.lAn.toFixed(1)} μm`,
      },
      {
        id: "porosity",
        symbol: "ε",
        name: "极片孔隙率",
        cardId: "porosity",
        formula: "ε = 1 − PD ÷ ρ_true （常规工程窗口 22% – 35%）",
        mechanism:
          "涂层内部留给电解液浸润与 Li⁺ 泳动的微孔体积分数。孔隙率跌破 ~18–20% 时会出现闭孔干斑与浸润死区。",
        liveValue: (c) => `正 ${(c.epsCa * 100).toFixed(1)}% / 负 ${(c.epsAn * 100).toFixed(1)}%`,
      },
      {
        id: "tortuosity",
        symbol: "τ · κ_eff",
        name: "孔道迂曲度与有效电导",
        cardId: "tortuosity",
        formula: "τ = ε^(−0.5) ； κ_eff / κ_0 = ε / τ = ε^1.5 (Bruggeman)",
        mechanism:
          "刻画离子绕过固相颗粒曲折穿行的路径放大倍数。孔隙率小幅下降即可令有效液相离子电导率 κ_eff 呈 1.5 次幂断崖衰减。",
        liveValue: (c) => `正 τ=${c.tauCa.toFixed(2)} / 负 τ=${c.tauAn.toFixed(2)}`,
      },
    ],
  },
  {
    stage: "STAGE 4 · 电芯匹配与宏观表现",
    nodes: [
      {
        id: "np",
        symbol: "N/P",
        name: "正负极面容量配比",
        cardId: "np-ratio",
        formula: "N/P = Q_area,an / Q_area,ca ； N/P_min = N/P × (1−δ)/(1+δ)",
        mechanism:
          "负极与正极面容量的安全冗余比值。必须同时覆盖涂布 ±δ% 波动与老化不均，保证全生命周期任意局部位置负极不发生满嵌析锂。",
        liveValue: (c) => `${c.np.toFixed(2)} (最恶 ${c.npMin.toFixed(2)})`,
      },
      {
        id: "energy",
        symbol: "Wh/kg · Wh/L",
        name: "质量与体积能量密度",
        cardId: "energy-density",
        formula: "E_area = 2·Q_area,ca·V_nom ； Wh/kg = E / M_unit ； Wh/L = E / Vol_unit",
        mechanism:
          "提高 CW 与 q_s 可摊薄非活性集流体/隔膜质量推高 Wh/kg；提高 PD 与 V_nom 则压缩单元厚度推高 Wh/L。",
        liveValue: (c) => `${Math.round(c.whKg)} Wh/kg · ${Math.round(c.whL)} Wh/L`,
      },
      {
        id: "plating",
        symbol: "η · 析锂边界",
        name: "倍率极化与抗析锂裕度",
        cardId: "lithium-plating",
        formula: "φ_an = φ_eq − (η_ohm + η_ct + η_conc) > 0 V vs Li/Li⁺",
        mechanism:
          "当涂厚 L 过大、迂曲度 τ 过高或局部 N/P_min 逼近 1.0 时，快充与低温极化会将负极电位压至 0 V 以下触发金属锂枝晶析出。",
        liveValue: (c) => c.riskSummary,
      },
    ],
  },
];

const CAUSAL_EDGES = [
  ["qs", "q_area"],
  ["w_act", "q_area"],
  ["w_act", "rho_true"],
  ["cw", "q_area"],
  ["cw", "thickness"],
  ["pd", "thickness"],
  ["rho_true", "porosity"],
  ["pd", "porosity"],
  ["porosity", "tortuosity"],
  ["q_area", "np"],
  ["q_area", "energy"],
  ["thickness", "energy"],
  ["pd", "energy"],
  ["thickness", "plating"],
  ["tortuosity", "plating"],
  ["np", "plating"],
];

const CAUSAL_NODE_MAP = new Map();
for (const col of CAUSAL_COLUMNS) {
  for (const n of col.nodes) {
    CAUSAL_NODE_MAP.set(n.id, { ...n, stage: col.stage });
  }
}

function getCausalNeighborhood(centerId) {
  const upstream = new Set();
  const downstream = new Set();

  // BFS backward for upstream drivers
  const qUp = [centerId];
  while (qUp.length) {
    const cur = qUp.shift();
    for (const [from, to] of CAUSAL_EDGES) {
      if (to === cur && !upstream.has(from) && from !== centerId) {
        upstream.add(from);
        qUp.push(from);
      }
    }
  }

  // BFS forward for downstream effects
  const qDown = [centerId];
  while (qDown.length) {
    const cur = qDown.shift();
    for (const [from, to] of CAUSAL_EDGES) {
      if (from === cur && !downstream.has(to) && to !== centerId) {
        downstream.add(to);
        qDown.push(to);
      }
    }
  }

  return { upstream, downstream };
}

// ============================================================================
// 4. Section 2 (#anatomy): 9-Layer Cell Cross-Section Blueprint Metadata
// ============================================================================
const BLUEPRINT_LAYERS = [
  {
    id: "housing",
    pill: "01 外壳封装",
    badge: "LAYER 01 · ENCLOSURE & BARRIER",
    title: "外壳与铝塑膜气密封装层",
    en: "Prismatic Al Can / Cylindrical Steel Shell / Al-Laminated Pouch Film",
    scale: "方形铝壳 0.4–1.0 mm ｜ 圆柱钢壳 0.2–0.6 mm ｜ 软包铝塑膜 113–153 μm (Nylon/Al/CPP)",
    role: "隔绝外界水氧侵入（防止水分诱发 LiPF₆ 水解生成 HF 强酸），为内部卷芯/叠片提供机械约束预紧力，并通过防爆泄压阀引导定向排气。",
    risk: "封装热封不良或壳体微裂纹会导致水分渗入引起胀气与极片腐蚀；软包铝塑膜受异物磕碰破损会丧失阻水屏障并引发漏液。",
    cardIds: ["pouch-al-film", "prismatic-blade", "cylindrical-tabless", "tabs-vent-cid"],
  },
  {
    id: "al-foil",
    pill: "02 正极铝箔",
    badge: "LAYER 02 · CATHODE COLLECTOR",
    title: "正极集流体 · 高纯压延/电解铝箔",
    en: "Aluminum Foil Current Collector (with Optional Carbon Primer)",
    scale: "常规厚度 10–15 μm（高压实/高能量型可减薄至 9–10 μm；涂炭层约 0.5–1.5 μm）",
    role: "在正极高电位（3.0–4.35 V vs Li/Li⁺）下表面生成致密氧化铝/氟化铝钝化层而不被电化学氧化溶解，负责汇集并传导外电路电子。",
    risk: "若误用铜箔作正极，>3.1 V 即发生剧烈氧化溶出；辊压线压力过大易造成铝箔断带或波浪边，分切产生超标铝毛刺会直接刺穿隔膜引发高危热失控。",
    cardIds: ["current-collectors", "proc-slitting", "calendering-slitting-defects"],
  },
  {
    id: "cathode",
    pill: "03 正极涂层",
    badge: "LAYER 03 · CATHODE COMPOSITE",
    title: "正极多孔活性复合涂层",
    en: "Porous Cathode Coating (Active Oxide/Phosphate + SP/CNT + PVDF)",
    scale: "单面干膜厚度 55–110 μm ｜ 孔隙率 ε ≈ 22%–34% ｜ 粒径 D50 ≈ 1–15 μm",
    role: "电池内部活性锂离子的原生「水源库」。由活性颗粒提供嵌脱锂晶格位点，点-线导电剂（SP/CNT）构建渗流电子通路，PVDF 粘结固相骨架，微孔容纳电解液导通 Li⁺。",
    risk: "涂布偏厚或过压会导致液相浓差极化激增与颗粒压碎裂纹；高电压下过渡金属溶出（如 Mn²⁺/Ni²⁺）会迁移至负极破坏 SEI 膜。",
    cardIds: ["lfp-lmfp", "ncm-nca", "cw", "pd", "conductive-agents", "binders"],
  },
  {
    id: "cei",
    pill: "04 CEI 膜",
    badge: "LAYER 04 · CATHODE INTERPHASE",
    title: "正极电解质界面膜 (CEI)",
    en: "Cathode Electrolyte Interphase",
    scale: "纳米级超薄钝化层 2–15 nm（图中为示意放大）",
    role: "由正极高电位下电解液溶剂及成膜添加剂（如 LiDFOB、PS 等）优先氧化形成，导通 Li⁺ 同时抑制电解液在高价态 Ni⁴⁺ 催化表面持续氧化产气，并减缓过渡金属溶出。",
    risk: "CEI 不致密或高温高电压破裂会导致持续产气鼓包、界面电荷转移阻抗 R_ct 飙升以及电解液消耗干涸。",
    cardIds: ["sei-cei", "electrolyte-additives", "ncm-nca", "eis-drt"],
  },
  {
    id: "separator",
    pill: "05 涂覆隔膜",
    badge: "LAYER 05 · IONIC SEPARATOR",
    title: "聚烯烃微孔基膜与陶瓷/涂胶层",
    en: "PE/PP Microporous Base Film + Al₂O₃ / Boehmite Ceramic Coating",
    scale: "基膜 5–12 μm + 单/双面陶瓷涂覆 1.5–4 μm（总厚 7–16 μm，孔隙率 38%–48%）",
    role: "严格阻断正负极电子直通防止内短路，同时依靠浸满电解液的亚微米微孔让 Li⁺ 自由穿梭；升温至 ~130 °C 时 PE 微孔热熔闭合（Shutdown）切断离子流，陶瓷层将热收缩破膜温度抬升至 170–200 °C+。",
    risk: "金属异物/分切毛刺/锂枝晶刺穿隔膜，或高温无陶瓷支撑发生大幅热收缩露出正负极边缘，会触发剧烈内短路与热失控。",
    cardIds: ["separator", "thermal-runaway", "self-discharge-k"],
  },
  {
    id: "sei",
    pill: "06 SEI 膜",
    badge: "LAYER 06 · ANODE INTERPHASE",
    title: "负极固体电解质界面膜 (SEI)",
    en: "Solid Electrolyte Interphase (Mosaic Bilayer)",
    scale: "厚度约 5–50 nm（内层致密无机 LiF/Li₂CO₃/Li₂O + 外层多孔有机烷基碳酸锂）",
    role: "石墨嵌锂电位（~0.05–0.2 V vs Li/Li⁺）远低于碳酸酯电解液还原稳定窗口（~0.8–1.2 V）。首周化成生成的 SEI 具有「导 Li⁺ 而绝缘电子」特性，阻止溶剂分子共嵌入剥离石墨片层。",
    risk: "硅基膨胀或高温循环使 SEI 反复破裂重生，持续吞噬有限活性锂库存（LLI）推高阻抗；约 70–120 °C 时亚稳态 SEI 率先放热分解，是热失控链式反应的起点 T1。",
    cardIds: ["sei-cei", "proc-formation", "coulombic-efficiency", "lli", "thermal-runaway"],
  },
  {
    id: "anode",
    pill: "07 负极涂层",
    badge: "LAYER 07 · ANODE COMPOSITE",
    title: "负极多孔复合涂层（石墨 / 硅碳）",
    en: "Anode Coating (Artificial/Natural Graphite + Si-C/SiOx + CMC/SBR)",
    scale: "单面干膜厚度 45–90 μm ｜ 压实密度 1.45–1.70 g/cm³ ｜ 孔隙率 25%–35%",
    role: "充电时承接从正极迁来的 Li⁺（石墨形成 LiC₆ 阶结构，硅形成 Li₁₅Si₄ 合金），维持极低平衡电位以最大化全电池输出工作电压。",
    risk: "因满嵌电位距 0 V vs Li/Li⁺ 仅约 60–100 mV，一旦低温、大倍率或局部 N/P 不足导致极化过电位超限，Li⁺ 来不及嵌入晶格即在表面还原为金属锂枝晶（析锂）。",
    cardIds: ["graphite-anode", "silicon-anode", "lithium-plating", "np-ratio"],
  },
  {
    id: "cu-foil",
    pill: "08 负极铜箔",
    badge: "LAYER 08 · ANODE COLLECTOR",
    title: "负极集流体 · 超薄电解铜箔",
    en: "Electrolytic Copper Foil Current Collector",
    scale: "主流厚度 4.5–8 μm（高能量电芯广泛采用 4.5–6 μm 高抗拉铜箔）",
    role: "在接近 0 V vs Li/Li⁺ 的强还原低电位下不与锂发生合金化粉碎（铝在低电位会生成脆性 LiAl 合金粉化，故负极严禁用铝箔），稳定收集负极电子流。",
    risk: "电芯深度过放（单体电压跌破 ~1.5 V，使负极电位被迫抬升超过 >3.1 V vs Li/Li⁺）时，铜箔会氧化溶解为 Cu²⁺，随后充电时在隔膜中还原成铜枝晶造成致命内短路。",
    cardIds: ["current-collectors", "bms-voltage-window"],
  },
  {
    id: "overhang",
    pill: "09 Overhang 包覆",
    badge: "LAYER 09 · GEOMETRIC SAFETY",
    title: "边缘 Overhang 阶梯尺寸包覆区",
    en: "Stepped Edge Margin: Separator > Anode > Cathode",
    scale: "负极单边超出正极约 0.5–2.0 mm ｜ 隔膜单边再超出负极约 1.0–2.5 mm",
    role: "正极边缘存在电场线向外发散的边缘效应，且卷绕/叠片工序存在 ±0.1–0.3 mm 机械对位公差。令负极面积全向包覆正极，确保正极边缘脱出的每一颗 Li⁺ 对面都有充足负极晶格接纳；隔膜最宽则锁死正负极边缘碰触短路的可能。",
    risk: "若分切或叠片跑偏导致 Overhang ≤ 0（正极边缘悬空对准空铜箔或负极极边），边缘电流密度瞬时集中，首周充电即长出针状锂枝晶刺穿隔膜。此外过大的负极悬空区还会产生可逆锂库吞吐缓慢漂移现象。",
    cardIds: ["overhang", "np-ratio", "proc-winding-stacking", "lithium-plating"],
  },
];

// ============================================================================
// 5. Physics Simulator Core Equations & Rendering
// ============================================================================
function formatCwValue(singleMgCm2, includeSideTag = false) {
  const sideMult = state.cwSide === "double" ? 2 : 1;
  const unitMult = state.cwUnit === "g_m2" ? 10 : 1;
  const val = singleMgCm2 * sideMult * unitMult;
  const unitStr = state.cwUnit === "g_m2" ? "g/m²" : "mg/cm²";
  const decimals = state.cwUnit === "g_m2" ? 0 : 1;
  const sideTag = includeSideTag ? (state.cwSide === "double" ? " (双面)" : " (单面)") : "";
  return `${val.toFixed(decimals)} ${unitStr}${sideTag}`;
}

function formatCwPair(c) {
  const sideMult = state.cwSide === "double" ? 2 : 1;
  const unitMult = state.cwUnit === "g_m2" ? 10 : 1;
  const dec = state.cwUnit === "g_m2" ? 0 : 1;
  const u = state.cwUnit === "g_m2" ? "g/m²" : "mg/cm²";
  const ca = (state.sim.cwCa * sideMult * unitMult).toFixed(dec);
  const an = (state.sim.cwAn * sideMult * unitMult).toFixed(dec);
  return `正 ${ca} / 负 ${an} ${u}`;
}

function computeSimulatorPhysics() {
  const s = state.sim;
  const delta = s.deltaPct / 100;

  // Single-side coating thickness L (μm) = 10 * CW(mg/cm²) / PD(g/cm³)
  const lCa = (10 * s.cwCa) / s.pdCa;
  const lAn = (10 * s.cwAn) / s.pdAn;

  // Double-sided electrode total thickness including 13 μm Al & 6 μm Cu foils
  const hCa = 2 * lCa + 13;
  const hAn = 2 * lAn + 6;

  // Porosity ε = 1 - PD / ρ_true
  const rawEpsCa = 1 - s.pdCa / s.rhoCa;
  const rawEpsAn = 1 - s.pdAn / s.rhoAn;
  const epsCa = Math.max(0.03, rawEpsCa);
  const epsAn = Math.max(0.03, rawEpsAn);

  // Bruggeman tortuosity τ = ε^(-0.5) & effective liquid conductivity retention κ_eff/κ_0 = ε^1.5
  const tauCa = Math.pow(epsCa, -0.5);
  const tauAn = Math.pow(epsAn, -0.5);
  const kappaCa = Math.pow(epsCa, 1.5);
  const kappaAn = Math.pow(epsAn, 1.5);

  // Single-side areal capacity Q_area (mAh/cm²)
  const qCa = (s.cwCa * (s.wCa / 100) * s.qsCa) / 1000;
  const qAn = (s.cwAn * (s.wAn / 100) * s.qsAn) / 1000;

  // Nominal & Worst-case local N/P ratio
  const np = qAn / Math.max(1e-6, qCa);
  const npMin = np * ((1 - delta) / (1 + delta));

  // Repeating stack unit cell-level energy density estimation:
  // 1 double-sided cathode + 1 double-sided anode + 2 separators (12 μm, 0.65 mg/cm² each)
  const energyMWhCm2 = 2 * qCa * s.vNom; // mWh/cm²
  const alMgCm2 = 13 * 1e-4 * 2.70 * 1000; // 3.51 mg/cm²
  const cuMgCm2 = 6 * 1e-4 * 8.96 * 1000; // 5.376 mg/cm²
  const sepMgCm2 = 2 * 0.65; // 1.30 mg/cm²
  const poreVolCm3Cm2 = (2 * lCa * epsCa + 2 * lAn * epsAn + 24 * 0.42) * 1e-4;
  const elyteMgCm2 = poreVolCm3Cm2 * 1.22 * 1.25 * 1000;

  const unitMassGCm2 =
    (2 * s.cwCa + 2 * s.cwAn + alMgCm2 + cuMgCm2 + sepMgCm2 + elyteMgCm2) / 1000 / 0.85;
  const stackCoreUm = hCa + hAn + 24;
  const unitThickCm = (stackCoreUm * 1e-4) / 0.82;

  const whKg = energyMWhCm2 / unitMassGCm2;
  const whL = energyMWhCm2 / unitThickCm;

  // Diagnostics evaluation
  const alerts = [];
  if (npMin < 1.02) {
    alerts.push({
      level: "err",
      title: `局部析锂红线预警：最恶局部 N/P_min = ${npMin.toFixed(2)} (< 1.02)`,
      body: `名义 N/P 虽为 ${np.toFixed(2)}，但叠加涂布 ±${s.deltaPct.toFixed(1)}% 波动（正极偏重 +${s.deltaPct.toFixed(1)}% 且对位负极偏轻 −${s.deltaPct.toFixed(1)}%）后，局部负极晶格容量不足以接纳正极脱出锂，充电末期或低温快充极易析出金属锂枝晶。`,
    });
  } else if (np > 1.20) {
    alerts.push({
      level: "warn",
      title: `N/P 配比偏高冗余提示：名义 N/P = ${np.toFixed(2)} (> 1.20)`,
      body: `过多富余负极活性物不仅占据无效体积与质量，还会在首周化成多生成 SEI 膜额外消耗正极活性锂，拖累首次库仑效率（ICE）与整芯比能量。`,
    });
  }

  if (rawEpsCa < 0.18 || rawEpsAn < 0.20) {
    const sideStr =
      rawEpsCa < 0.18 && rawEpsAn < 0.20
        ? "正、负极均"
        : rawEpsCa < 0.18
        ? `正极 (ε=${(epsCa * 100).toFixed(1)}%)`
        : `负极 (ε=${(epsAn * 100).toFixed(1)}%)`;
    alerts.push({
      level: "err",
      title: `过压孔道闭死红线：${sideStr}孔隙率跌破安全浸润阈值`,
      body: `压实密度逼近真密度上限，有效液相电导保留率 κ_eff/κ_0 跌至 ${(Math.min(kappaCa, kappaAn) * 100).toFixed(1)}%。产线极易出现注液浸润干斑、二次颗粒压碎开裂与极片边缘波浪边变形。`,
    });
  }

  if (lCa > 105 || lAn > 95) {
    alerts.push({
      level: "warn",
      title: `厚极片浓差极化提示：单面涂厚偏大 (正 ${lCa.toFixed(1)} / 负 ${lAn.toFixed(1)} μm)`,
      body: `液相扩散特征时间与涂厚平方 L² 成正比。厚涂虽显著推高能量密度，但在 >1.5C 快充或低温工况下会产生陡峭盐浓度梯度，限制高倍率功率输出。`,
    });
  }

  if (!alerts.length) {
    alerts.push({
      level: "ok",
      title: `工艺耦合窗口健康：N/P_min ${npMin.toFixed(2)} · 孔隙与涂厚处于均衡工程区间`,
      body: `正负极孔隙率（${(epsCa * 100).toFixed(1)}% / ${(epsAn * 100).toFixed(1)}%）兼顾电解液浸润与体积能量密度，且扣除 ±${s.deltaPct.toFixed(1)}% 涂布公差后仍保有充足抗析锂安全裕度。`,
    });
  }

  let riskSummary = "窗口健康 · 低析锂风险";
  if (alerts.some((a) => a.level === "err")) {
    riskSummary = npMin < 1.02 ? "高危 · 局部析锂红线" : "高危 · 孔道闭死高极化";
  } else if (alerts.some((a) => a.level === "warn")) {
    riskSummary = lCa > 105 || lAn > 95 ? "中度 · 厚涂倍率受限" : "提示 · 负极配比偏冗余";
  }

  state.computed = {
    lCa,
    lAn,
    hCa,
    hAn,
    epsCa,
    epsAn,
    tauCa,
    tauAn,
    kappaCa,
    kappaAn,
    qCa,
    qAn,
    np,
    npMin,
    energyMWhCm2,
    stackCoreUm,
    whKg,
    whL,
    alerts,
    riskSummary,
  };
  return state.computed;
}

function syncSimulatorControlsUI() {
  const s = state.sim;
  // Physically constrain cathode PD slider below composite true density (PD <= ~0.85 * rho_true)
  const pdCaSlider = document.getElementById("sim-pd-ca");
  if (pdCaSlider) {
    const isLfpLike = s.rhoCa <= 3.75;
    const minPd = isLfpLike ? 1.80 : 2.40;
    const maxPd = Number((s.rhoCa * 0.85).toFixed(2));
    pdCaSlider.min = minPd.toFixed(2);
    pdCaSlider.max = maxPd.toFixed(2);
    if (s.pdCa > maxPd) s.pdCa = maxPd;
    if (s.pdCa < minPd) s.pdCa = minPd;
    const bounds = pdCaSlider.nextElementSibling;
    if (bounds && bounds.classList.contains("slider-bounds")) {
      bounds.innerHTML = `<span>${minPd.toFixed(2)} g/cm³ (低轧高孔隙)</span><span>${maxPd.toFixed(2)} g/cm³ (逼近 ρ_true 过压极限)</span>`;
    }
  }

  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = String(v);
  };
  setVal("sim-qs-ca", s.qsCa);
  setVal("sim-w-ca", s.wCa);
  setVal("sim-cw-ca", s.cwCa);
  setVal("sim-pd-ca", s.pdCa);
  setVal("sim-qs-an", s.qsAn);
  setVal("sim-cw-an", s.cwAn);
  setVal("sim-pd-an", s.pdAn);
  setVal("sim-delta", s.deltaPct);

  const caMeta = document.getElementById("ca-fixed-meta");
  if (caMeta) caMeta.textContent = `ρ_true ${s.rhoCa.toFixed(2)} g/cm³ · V_nom ${s.vNom.toFixed(2)} V`;
  const anMeta = document.getElementById("an-fixed-meta");
  if (anMeta) anMeta.textContent = `w_act ${s.wAn.toFixed(1)}% · ρ_true ${s.rhoAn.toFixed(2)} g/cm³`;

  document.querySelectorAll("#preset-group .seg-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.preset === state.preset);
  });
  document.querySelectorAll("#unit-toggle-group .seg-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.cwUnit === state.cwUnit);
  });
  document.querySelectorAll("#side-toggle-group .seg-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.cwSide === state.cwSide);
  });

  // Update dynamic slider bounds & unit conversion banner
  const minCa = document.getElementById("range-min-cw-ca");
  const maxCa = document.getElementById("range-max-cw-ca");
  const minAn = document.getElementById("range-min-cw-an");
  const maxAn = document.getElementById("range-max-cw-an");
  if (minCa) minCa.textContent = `${formatCwValue(8.0)} (薄涂高倍率)`;
  if (maxCa) maxCa.textContent = `${formatCwValue(32.0)} (厚涂高比能)`;
  if (minAn) minAn.textContent = formatCwValue(4.0);
  if (maxAn) maxAn.textContent = formatCwValue(22.0);

  const banner = document.getElementById("unit-conversion-banner");
  if (banner) {
    const sideNote =
      state.cwSide === "double"
        ? "当前显示双面总净涂重（不含集流体箔重 = 2 × 单面）"
        : "当前显示单面净涂重（不含铝箔/铜箔基重）";
    banner.textContent = `换算基准：1 mg/cm² = 10 g/m² · ${sideNote}`;
  }
}

function renderSimulatorOutputs() {
  const s = state.sim;
  const c = computeSimulatorPhysics();

  const setText = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  // Slider output badges
  setText("val-qs-ca", `${s.qsCa} mAh/g`);
  setText("val-w-ca", `${s.wCa.toFixed(1)}%`);
  setText("val-cw-ca", formatCwValue(s.cwCa, true));
  setText("val-pd-ca", `${s.pdCa.toFixed(2)} g/cm³`);
  setText("val-qs-an", `${s.qsAn} mAh/g`);
  setText("val-cw-an", formatCwValue(s.cwAn, true));
  setText("val-pd-an", `${s.pdAn.toFixed(2)} g/cm³`);
  setText("val-delta", `±${s.deltaPct.toFixed(1)}%`);

  // Primary KPIs
  setText("out-np", c.np.toFixed(2));
  setText("out-np-min", `最恶 N/P_min ${c.npMin.toFixed(2)}`);

  const whKgEl = document.getElementById("out-wh-kg");
  if (whKgEl) whKgEl.innerHTML = `${Math.round(c.whKg)} <small>Wh/kg</small>`;
  setText("out-wh-l", `${Math.round(c.whL)} Wh/L`);
  setText(
    "out-areal-e",
    `双面重复单元面能量 ${c.energyMWhCm2.toFixed(1)} mWh/cm² (含 Al/Cu 箔、双隔膜、孔隙注液及 15% 壳体 / 18% 空间冗余)`
  );

  // N/P ruler markers (range 0.95..1.30 => span 0.35)
  const toPct = (v) => Math.max(1, Math.min(99, ((v - 0.95) / 0.35) * 100));
  const mMin = document.getElementById("np-marker-min");
  const mNom = document.getElementById("np-marker-nom");
  if (mMin) mMin.style.left = `${toPct(c.npMin).toFixed(2)}%`;
  if (mNom) mNom.style.left = `${toPct(c.np).toFixed(2)}%`;

  // Coupled dual-electrode matrix
  setText("out-q-ca", `${c.qCa.toFixed(2)} mAh/cm²`);
  setText("out-q-an", `${c.qAn.toFixed(2)} mAh/cm²`);
  setText("out-l-ca", `${c.lCa.toFixed(1)} μm`);
  setText("out-l-an", `${c.lAn.toFixed(1)} μm`);
  setText("out-h-ca", `${c.hCa.toFixed(1)} μm`);
  setText("out-h-an", `${c.hAn.toFixed(1)} μm`);
  setText("out-eps-ca", `${(c.epsCa * 100).toFixed(1)}%`);
  setText("out-eps-an", `${(c.epsAn * 100).toFixed(1)}%`);
  setText("out-tau-ca", `τ ${c.tauCa.toFixed(2)} · ${(c.kappaCa * 100).toFixed(1)}%`);
  setText("out-tau-an", `τ ${c.tauAn.toFixed(2)} · ${(c.kappaAn * 100).toFixed(1)}%`);

  // Proportional stack thickness bar (Al 13 + 2*L_ca + Sep 24 + 2*L_an + Cu 6)
  setText("stack-total-h", `${c.stackCoreUm.toFixed(1)} μm`);
  const bar = document.getElementById("stack-bar-visual");
  if (bar) {
    const tot = c.stackCoreUm;
    const segs = [
      { cls: "sb-al", w: (13 / tot) * 100, label: `Al箔 13.0 μm` },
      { cls: "sb-ca", w: ((2 * c.lCa) / tot) * 100, label: `双面正极涂层 ${(2 * c.lCa).toFixed(1)} μm` },
      { cls: "sb-sep", w: (24 / tot) * 100, label: `双层隔膜 24.0 μm` },
      { cls: "sb-an", w: ((2 * c.lAn) / tot) * 100, label: `双面负极涂层 ${(2 * c.lAn).toFixed(1)} μm` },
      { cls: "sb-cu", w: (6 / tot) * 100, label: `Cu箔 6.0 μm` },
    ];
    bar.innerHTML = segs
      .map(
        (sg) =>
          `<span class="sb-seg ${sg.cls}" style="width:${sg.w.toFixed(2)}%" title="${escapeHtml(sg.label)}"></span>`
      )
      .join("");
  }

  // Diagnostic Alerts
  const diagEl = document.getElementById("sim-diagnostics");
  if (diagEl) {
    diagEl.innerHTML = c.alerts
      .map(
        (a) => `
        <div class="sim-alert is-${a.level}">
          <strong>${escapeHtml(a.title)}</strong>
          <span>${escapeHtml(a.body)}</span>
        </div>`
      )
      .join("");
  }

  // Refresh live values inside the 4-stage causal graph & node inspector
  updateCausalGraphLiveValues();
}

// ============================================================================
// 6. Causal Coupling Node Graph Rendering & SVG Edge Connector Engine
// ============================================================================
function renderCausalGraphStructure() {
  const colsEl = document.getElementById("coupling-columns");
  if (!colsEl) return;

  colsEl.innerHTML = CAUSAL_COLUMNS.map(
    (col) => `
    <div class="coupling-col">
      <div class="coupling-col-head mono">${escapeHtml(col.stage)}</div>
      <div class="coupling-col-nodes">
        ${col.nodes
          .map(
            (n) => `
          <button class="coupling-node" type="button" data-node-id="${escapeHtml(n.id)}">
            <div class="cn-top">
              <span class="cn-symbol mono">${escapeHtml(n.symbol)}</span>
              <span class="cn-rel-tag mono" data-node-rel="${escapeHtml(n.id)}"></span>
            </div>
            <div class="cn-name">${escapeHtml(n.name)}</div>
            <div class="cn-live mono" data-node-live="${escapeHtml(n.id)}">--</div>
          </button>`
          )
          .join("")}
      </div>
    </div>`
  ).join("");

  colsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".coupling-node[data-node-id]");
    if (!btn) return;
    state.selectedNodeId = btn.dataset.nodeId;
    updateCausalGraphSelection();
  });
}

function updateCausalGraphLiveValues() {
  if (!state.computed) return;
  for (const [id, node] of CAUSAL_NODE_MAP.entries()) {
    const el = document.querySelector(`[data-node-live="${id}"]`);
    if (el) el.textContent = node.liveValue(state.computed, state.sim);
  }
  const activeNode = CAUSAL_NODE_MAP.get(state.selectedNodeId);
  const livePill = document.getElementById("ni-live-val");
  if (activeNode && livePill) {
    livePill.textContent = activeNode.liveValue(state.computed, state.sim);
  }
}

function drawCausalEdges() {
  const stageEl = document.getElementById("coupling-graph-stage");
  const svgEl = document.getElementById("coupling-edges-svg");
  if (!stageEl || !svgEl) return;

  const stageRect = stageEl.getBoundingClientRect();
  if (!stageRect.width || !stageRect.height) return;

  svgEl.setAttribute("viewBox", `0 0 ${stageRect.width} ${stageRect.height}`);
  const { upstream, downstream } = getCausalNeighborhood(state.selectedNodeId);
  const activeId = state.selectedNodeId;

  const paths = [];
  for (const [fromId, toId] of CAUSAL_EDGES) {
    const fromBtn = stageEl.querySelector(`.coupling-node[data-node-id="${fromId}"]`);
    const toBtn = stageEl.querySelector(`.coupling-node[data-node-id="${toId}"]`);
    if (!fromBtn || !toBtn) continue;

    const r1 = fromBtn.getBoundingClientRect();
    const r2 = toBtn.getBoundingClientRect();

    const sameCol = Math.abs(r1.left - r2.left) < 30;
    let d = "";
    if (sameCol) {
      const x = r1.right - stageRect.left - 10;
      const y1 = r1.bottom - stageRect.top;
      const y2 = r2.top - stageRect.top;
      d = `M ${x.toFixed(1)} ${y1.toFixed(1)} C ${(x + 18).toFixed(1)} ${(y1 + 10).toFixed(1)}, ${(x + 18).toFixed(1)} ${(y2 - 10).toFixed(1)}, ${x.toFixed(1)} ${y2.toFixed(1)}`;
    } else {
      const x1 = r1.right - stageRect.left;
      const y1 = r1.top + r1.height / 2 - stageRect.top;
      const x2 = r2.left - stageRect.left;
      const y2 = r2.top + r2.height / 2 - stageRect.top;
      const dx = Math.max(24, (x2 - x1) * 0.48);
      d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }

    let edgeCls = "coupling-edge is-dimmed";
    const isUpEdge =
      (toId === activeId && upstream.has(fromId)) ||
      (upstream.has(toId) && upstream.has(fromId));
    const isDownEdge =
      (fromId === activeId && downstream.has(toId)) ||
      (downstream.has(fromId) && downstream.has(toId));

    if (isUpEdge) edgeCls = "coupling-edge is-upstream";
    else if (isDownEdge) edgeCls = "coupling-edge is-downstream";

    paths.push(`<path class="${edgeCls}" d="${d}" />`);
  }

  svgEl.innerHTML = paths.join("");
}

function updateCausalGraphSelection() {
  const activeId = state.selectedNodeId;
  const activeNode = CAUSAL_NODE_MAP.get(activeId);
  if (!activeNode) return;

  const { upstream, downstream } = getCausalNeighborhood(activeId);

  document.querySelectorAll(".coupling-node[data-node-id]").forEach((btn) => {
    const id = btn.dataset.nodeId;
    const isSel = id === activeId;
    const isUp = upstream.has(id);
    const isDown = downstream.has(id);
    btn.classList.toggle("is-selected", isSel);
    btn.classList.toggle("is-upstream", isUp);
    btn.classList.toggle("is-downstream", isDown);
    btn.classList.toggle("is-dimmed", !isSel && !isUp && !isDown);

    const tagEl = btn.querySelector(`[data-node-rel="${id}"]`);
    if (tagEl) {
      tagEl.textContent = isSel ? "当前节点" : isUp ? "上游驱动" : isDown ? "下游响应" : "";
    }
  });

  // Update Node Inspector Bar
  const setText = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setText("ni-stage-badge", activeNode.stage);
  setText("ni-title", `${activeNode.symbol} · ${activeNode.name}`);
  if (state.computed) {
    setText("ni-live-val", activeNode.liveValue(state.computed, state.sim));
  }
  setText("ni-formula", activeNode.formula);
  setText("ni-mechanism", activeNode.mechanism);

  const relWrap = document.getElementById("ni-relations");
  if (relWrap) {
    const upChips = [...upstream]
      .map((uid) => CAUSAL_NODE_MAP.get(uid))
      .filter(Boolean)
      .map(
        (n) =>
          `<button class="chip-btn mono" type="button" data-select-node="${escapeHtml(n.id)}">↑ ${escapeHtml(n.symbol)} ${escapeHtml(n.name)}</button>`
      )
      .join("");
    const downChips = [...downstream]
      .map((did) => CAUSAL_NODE_MAP.get(did))
      .filter(Boolean)
      .map(
        (n) =>
          `<button class="chip-btn mono" type="button" data-select-node="${escapeHtml(n.id)}">↓ ${escapeHtml(n.symbol)} ${escapeHtml(n.name)}</button>`
      )
      .join("");

    relWrap.innerHTML = `
      ${upChips ? `<span class="ni-rel-group-label mono">受控于：</span>${upChips}` : ""}
      ${downChips ? `<span class="ni-rel-group-label mono">传导至：</span>${downChips}` : ""}
    `;
  }

  const jumpBtn = document.getElementById("ni-jump-btn");
  if (jumpBtn) {
    jumpBtn.onclick = () => jumpToCard(activeNode.cardId);
  }

  requestAnimationFrame(drawCausalEdges);
}

// ============================================================================
// 7. Section 2 (#anatomy): Blueprint SVG, Chemistries & Form Factors
// ============================================================================
function renderBlueprintInspector() {
  const layer = BLUEPRINT_LAYERS.find((l) => l.id === state.selectedLayer) || BLUEPRINT_LAYERS[8];

  document.querySelectorAll("#cell-blueprint-svg .bp-layer").forEach((g) => {
    g.classList.toggle("is-selected", g.dataset.layer === layer.id);
  });
  document.querySelectorAll("#layer-pill-bar .layer-pill").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.layer === layer.id);
  });

  const setText = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setText("ai-badge", layer.badge);
  setText("ai-title", layer.title);
  setText("ai-en", layer.en);
  setText("ai-scale", layer.scale);
  setText("ai-role", layer.role);
  setText("ai-risk", layer.risk);

  const cardsWrap = document.getElementById("ai-cards");
  if (cardsWrap) {
    cardsWrap.innerHTML = layer.cardIds
      .map((cid) => {
        const c = state.cardMap.get(cid);
        const label = c ? `[${c.abbr}] ${c.titleZh}` : cid;
        return `<button class="chip-btn mono" type="button" data-jump-card="${escapeHtml(cid)}">${escapeHtml(label)} ↓</button>`;
      })
      .join("");
  }
}

function updateChargeDischargeFlow() {
  const isCharge = state.flowMode === "charge";
  document.querySelectorAll("#charge-mode-toggle .seg-btn").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.flowMode === state.flowMode);
  });

  const caption = document.getElementById("flow-mode-caption");
  if (caption) {
    caption.textContent = isCharge
      ? "充电态 (Charge)：外电源做功泵送 e⁻ 流向负极铜箔，内电路 Li⁺ 自正极晶格脱嵌 → 穿隔膜微孔与 SEI → 嵌入负极石墨/硅基晶格"
      : "放电态 (Discharge)：内电路 Li⁺ 自负极脱嵌 → 穿 SEI 与隔膜回嵌至高电势正极，外电路 e⁻ 由铜箔经负载做功流回正极铝箔";
  }

  const dev = document.getElementById("svg-circuit-device");
  if (dev) dev.textContent = isCharge ? "恒流恒压充电机" : "外部电机 / 负载";

  const eLeft = document.getElementById("svg-e-left");
  const eRight = document.getElementById("svg-e-right");
  const eLabel = document.getElementById("svg-e-label");
  if (eLeft && eRight && eLabel) {
    if (isCharge) {
      eLeft.setAttribute("x1", "158");
      eLeft.setAttribute("x2", "292");
      eRight.setAttribute("x1", "468");
      eRight.setAttribute("x2", "602");
      eLabel.textContent = "外电路电子流 e⁻ →";
    } else {
      eLeft.setAttribute("x1", "292");
      eLeft.setAttribute("x2", "158");
      eRight.setAttribute("x1", "602");
      eRight.setAttribute("x2", "468");
      eLabel.textContent = "← 外电路电子流 e⁻";
    }
  }

  const li1 = document.getElementById("svg-li-arrow-1");
  const li2 = document.getElementById("svg-li-arrow-2");
  if (li1 && li2) {
    if (isCharge) {
      li1.setAttribute("x1", "252");
      li1.setAttribute("x2", "496");
      li2.setAttribute("x1", "252");
      li2.setAttribute("x2", "496");
    } else {
      li1.setAttribute("x1", "496");
      li1.setAttribute("x2", "252");
      li2.setAttribute("x1", "496");
      li2.setAttribute("x2", "252");
    }
  }
}

function initAnatomySection() {
  const pillBar = document.getElementById("layer-pill-bar");
  if (pillBar) {
    pillBar.innerHTML = BLUEPRINT_LAYERS.map(
      (l) =>
        `<button class="layer-pill mono" type="button" data-layer="${escapeHtml(l.id)}">${escapeHtml(l.pill)}</button>`
    ).join("");
    pillBar.addEventListener("click", (e) => {
      const btn = e.target.closest(".layer-pill[data-layer]");
      if (!btn) return;
      state.selectedLayer = btn.dataset.layer;
      renderBlueprintInspector();
    });
  }

  const svg = document.getElementById("cell-blueprint-svg");
  svg?.addEventListener("click", (e) => {
    const g = e.target.closest(".bp-layer[data-layer]");
    if (!g) return;
    state.selectedLayer = g.dataset.layer;
    renderBlueprintInspector();
  });
  svg?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const g = e.target.closest(".bp-layer[data-layer]");
    if (!g) return;
    e.preventDefault();
    state.selectedLayer = g.dataset.layer;
    renderBlueprintInspector();
  });

  document.getElementById("charge-mode-toggle")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-flow-mode]");
    if (!btn) return;
    state.flowMode = btn.dataset.flowMode;
    updateChargeDischargeFlow();
  });

  document.getElementById("anatomy-tabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-anatomy-tab]");
    if (!btn) return;
    state.anatomyTab = btn.dataset.anatomyTab;
    document.querySelectorAll("#anatomy-tabs .seg-btn").forEach((b) => {
      const active = b.dataset.anatomyTab === state.anatomyTab;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    const map = {
      blueprint: "panel-blueprint",
      chemistries: "panel-chemistries",
      formfactors: "panel-formfactors",
    };
    for (const [k, pid] of Object.entries(map)) {
      const el = document.getElementById(pid);
      if (el) el.hidden = k !== state.anatomyTab;
    }
  });
}

function renderChemistriesAndFormFactors() {
  const chemGrid = document.getElementById("chemistry-grid");
  if (chemGrid) {
    chemGrid.innerHTML = state.chemistries
      .map(
        (c) => `
      <article class="arch-card">
        <div>
          <div class="arch-head-top">
            <span class="badge-chip mono">${escapeHtml(c.role)}</span>
          </div>
          <h3 class="arch-title">${escapeHtml(c.name)}</h3>
          <div class="arch-sub mono">${escapeHtml(c.structure)}</div>
          <div class="arch-metrics-grid">
            <div class="arch-metric-item">
              <span class="arch-metric-k mono">实测/理论克容量</span>
              <span class="arch-metric-v mono">${escapeHtml(c.practicalQs)}</span>
            </div>
            <div class="arch-metric-item">
              <span class="arch-metric-k mono">标称电位平台</span>
              <span class="arch-metric-v mono">${escapeHtml(c.nominalV)}</span>
            </div>
            <div class="arch-metric-item">
              <span class="arch-metric-k mono">真密度 ρ_true</span>
              <span class="arch-metric-v mono">${escapeHtml(c.trueDensity)}</span>
            </div>
            <div class="arch-metric-item">
              <span class="arch-metric-k mono">典型极片压实 PD</span>
              <span class="arch-metric-v mono">${escapeHtml(c.typicalPd)}</span>
            </div>
          </div>
          <p class="arch-prose-item"><strong>核心优势：</strong>${escapeHtml(c.pros)}</p>
          <p class="arch-prose-item"><strong>工程短板：</strong>${escapeHtml(c.cons)}</p>
        </div>
        <button class="action-btn full-w" type="button" data-jump-card="${escapeHtml(c.cardId)}">查看深度百科词条 ↓</button>
      </article>`
      )
      .join("");
  }

  const ffGrid = document.getElementById("formfactor-grid");
  if (ffGrid) {
    ffGrid.innerHTML = state.formFactors
      .map(
        (f) => `
      <article class="arch-card">
        <div>
          <div class="arch-head-top">
            <span class="badge-chip subtle mono">${escapeHtml(f.en)}</span>
          </div>
          <h3 class="arch-title">${escapeHtml(f.name)}</h3>
          <div class="arch-metrics-grid">
            <div class="arch-metric-item">
              <span class="arch-metric-k mono">封装壳体与气密</span>
              <span class="arch-metric-v">${escapeHtml(f.housing)}</span>
            </div>
            <div class="arch-metric-item">
              <span class="arch-metric-k mono">典型性能区间</span>
              <span class="arch-metric-v mono">${escapeHtml(f.metrics)}</span>
            </div>
          </div>
          <p class="arch-prose-item"><strong>内部集流架构：</strong>${escapeHtml(f.coreStructure)}</p>
          <p class="arch-prose-item"><strong>结构长板：</strong>${escapeHtml(f.pros)}</p>
          <p class="arch-prose-item"><strong>边界取舍：</strong>${escapeHtml(f.tradeoffs)}</p>
        </div>
        <button class="action-btn full-w" type="button" data-jump-card="${escapeHtml(f.cardId)}">查看深度百科词条 ↓</button>
      </article>`
      )
      .join("");
  }
}

// ============================================================================
// 8. Section 3 (#pipeline): 10-Step Manufacturing Pipeline
// ============================================================================
function renderPipelineLanes() {
  const lanesEl = document.getElementById("pipeline-lanes");
  if (!lanesEl || !state.pipeline.length) return;

  const groups = [];
  const byPhase = new Map();
  state.pipeline.forEach((stepObj, idx) => {
    const ph = stepObj.phase || "制造工序";
    if (!byPhase.has(ph)) {
      const arr = [];
      byPhase.set(ph, arr);
      groups.push({ phase: ph, items: arr });
    }
    byPhase.get(ph).push({ ...stepObj, idx });
  });

  lanesEl.innerHTML = groups
    .map(
      (g) => `
      <div class="pipeline-lane">
        <div class="lane-header">
          <span class="lane-title mono">${escapeHtml(g.phase)}</span>
          <span class="badge-chip subtle mono">${g.items.length} 道工序</span>
        </div>
        <div class="lane-steps">
          ${g.items
            .map(
              (st) => `
            <button class="step-card" type="button" data-step-idx="${st.idx}">
              <span class="step-num mono">STEP ${escapeHtml(st.step)}</span>
              <span class="step-name">${escapeHtml(st.name)}</span>
              <span class="step-en mono">${escapeHtml(st.en)}</span>
            </button>`
            )
            .join("")}
        </div>
      </div>`
    )
    .join("");

  lanesEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".step-card[data-step-idx]");
    if (!btn) return;
    state.selectedStepIdx = Number(btn.dataset.stepIdx) || 0;
    updatePipelineInspector();
  });

  document.getElementById("pi-prev-btn")?.addEventListener("click", () => {
    if (!state.pipeline.length) return;
    state.selectedStepIdx = (state.selectedStepIdx - 1 + state.pipeline.length) % state.pipeline.length;
    updatePipelineInspector();
  });
  document.getElementById("pi-next-btn")?.addEventListener("click", () => {
    if (!state.pipeline.length) return;
    state.selectedStepIdx = (state.selectedStepIdx + 1) % state.pipeline.length;
    updatePipelineInspector();
  });
}

function updatePipelineInspector() {
  const st = state.pipeline[state.selectedStepIdx];
  if (!st) return;

  document.querySelectorAll("#pipeline-lanes .step-card").forEach((b) => {
    b.classList.toggle("is-selected", Number(b.dataset.stepIdx) === state.selectedStepIdx);
  });

  const setText = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  setText("pi-step-badge", `STEP ${st.step}`);
  setText("pi-phase-badge", st.phase);
  setText("pi-title", st.name);
  setText("pi-en", st.en);
  setText("pi-summary", st.summary);
  setText("pi-control", st.coreControl);
  setText("pi-risks", st.defectRisks);

  const metricsEl = document.getElementById("pi-metrics");
  if (metricsEl) {
    metricsEl.innerHTML = (st.lockedMetrics || [])
      .map((cid) => {
        const c = state.cardMap.get(cid);
        const label = c ? `[${c.abbr}] ${c.titleZh}` : cid;
        return `<button class="chip-btn mono" type="button" data-jump-card="${escapeHtml(cid)}">${escapeHtml(label)} ↓</button>`;
      })
      .join("");
  }

  const cardBtn = document.getElementById("pi-card-btn");
  if (cardBtn) {
    cardBtn.onclick = () => jumpToCard(st.cardId);
  }
}

// ============================================================================
// 9. Section 4 (#codex): Fuzzy Search, Ranking, Quick Questions & Cards
// ============================================================================
function normalizeSearchToken(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[·•]/g, " ")
    .trim();
}

function scoreCardMatch(card, rawQuery) {
  const q = normalizeSearchToken(rawQuery);
  if (!q) return 1;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (!tokens.length) return 1;

  const idLow = card.id.toLowerCase();
  const abbrLow = (card.abbr || "").toLowerCase();
  const abbrCompact = abbrLow.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
  const zhLow = (card.titleZh || "").toLowerCase();
  const enLow = (card.titleEn || "").toLowerCase();
  const aliasesLow = (card.aliases || []).map((a) => a.toLowerCase());
  const fullHay = card._searchHay;

  // Every token must match somewhere in the card (or compact abbreviation e.g. "np" matching "n/p")
  for (const tk of tokens) {
    const tkCompact = tk.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
    const inHay = fullHay.includes(tk);
    const inCompact = tkCompact.length >= 2 && abbrCompact.includes(tkCompact);
    if (!inHay && !inCompact) return 0;
  }

  // Ranking score: exact abbr/id/title floats to #1
  let score = 10;
  const qCompact = q.replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
  if (abbrLow === q || idLow === q || (qCompact && abbrCompact === qCompact)) score += 120;
  else if (abbrLow.startsWith(q) || idLow.startsWith(q)) score += 80;

  if (zhLow === q || enLow === q || aliasesLow.some((a) => a === q)) score += 100;
  else if (zhLow.includes(q) || aliasesLow.some((a) => a.includes(q))) score += 55;
  else if (enLow.includes(q)) score += 40;

  if ((card.formula || "").toLowerCase().includes(q)) score += 20;
  if ((card.intuition || "").toLowerCase().includes(q)) score += 15;

  return score;
}

function getQueryFilteredCards() {
  // 1. If a diagnostic Quick Question is active, return its ordered cardIds
  if (state.activeQuestionId) {
    const qObj = state.quickQuestions.find((q) => q.id === state.activeQuestionId);
    if (qObj) {
      return (qObj.cardIds || []).map((id) => state.cardMap.get(id)).filter(Boolean);
    }
  }

  // 2. Otherwise score & rank by searchQuery
  const q = state.searchQuery.trim();
  if (!q) return state.cards;

  const scored = [];
  for (const card of state.cards) {
    const sc = scoreCardMatch(card, q);
    if (sc > 0) scored.push({ card, sc });
  }
  scored.sort((a, b) => b.sc - a.sc);
  return scored.map((x) => x.card);
}

function renderQuickQuestions() {
  const wrap = document.getElementById("quick-question-list");
  if (!wrap) return;

  wrap.innerHTML = state.quickQuestions
    .map(
      (q) =>
        `<button class="q-chip ${state.activeQuestionId === q.id ? "is-active" : ""}" type="button" role="listitem" data-qid="${escapeHtml(q.id)}">${escapeHtml(q.q)}</button>`
    )
    .join("");

  const banner = document.getElementById("diagnostic-banner");
  const activeQ = state.quickQuestions.find((q) => q.id === state.activeQuestionId);
  if (!banner) return;

  if (!activeQ) {
    banner.hidden = true;
    return;
  }

  banner.hidden = false;
  document.getElementById("diag-q-title").textContent = activeQ.q;
  document.getElementById("diag-q-hint").textContent = activeQ.answerHint;

  const chipsEl = document.getElementById("diag-q-cards");
  if (chipsEl) {
    chipsEl.innerHTML = (activeQ.cardIds || [])
      .map((cid) => {
        const c = state.cardMap.get(cid);
        const label = c ? `[${c.abbr}] ${c.titleZh}` : cid;
        return `<button class="chip-btn mono" type="button" data-jump-card="${escapeHtml(cid)}">${escapeHtml(label)} ↓</button>`;
      })
      .join("");
  }

  const secBtn = document.getElementById("diag-jump-section-btn");
  if (secBtn) {
    const secNames = {
      workbench: "打开极片耦合推演台 ↑",
      anatomy: "打开电芯解剖与体系台 ↑",
      pipeline: "打开十道制造工序链 ↑",
    };
    if (activeQ.jumpSection && secNames[activeQ.jumpSection]) {
      secBtn.hidden = false;
      secBtn.textContent = secNames[activeQ.jumpSection];
      secBtn.onclick = () => {
        document.getElementById(activeQ.jumpSection)?.scrollIntoView({ behavior: "smooth" });
      };
    } else {
      secBtn.hidden = true;
    }
  }
}

function renderHeroSearchPreview(queryMatchedCards) {
  const preview = document.getElementById("hero-search-preview");
  const clearBtn = document.getElementById("search-clear-btn");
  const kbdHint = document.getElementById("search-kbd-hint");
  const q = state.searchQuery.trim();

  if (clearBtn) clearBtn.hidden = !q;
  if (kbdHint) kbdHint.hidden = Boolean(q);
  if (!preview) return;

  if (!q) {
    preview.hidden = true;
    preview.innerHTML = "";
    return;
  }

  preview.hidden = false;
  if (!queryMatchedCards.length) {
    preview.innerHTML = `<span class="preview-label mono">未找到包含「${escapeHtml(q)}」的词条，按 Esc 清空检索</span>`;
    return;
  }

  const top = queryMatchedCards.slice(0, 6);
  preview.innerHTML = `
    <span class="preview-label mono">匹配 ${queryMatchedCards.length} 条 · 点击直达：</span>
    ${top
      .map(
        (c) =>
          `<button class="chip-btn mono" type="button" data-jump-card="${escapeHtml(c.id)}">[${escapeHtml(c.abbr)}] ${escapeHtml(c.titleZh)}</button>`
      )
      .join("")}
  `;
}

function renderModuleTabs(queryMatchedCards) {
  const tabsEl = document.getElementById("codex-module-tabs");
  if (!tabsEl) return;

  const counts = new Map();
  for (const m of state.modules) counts.set(m.id, 0);
  for (const c of queryMatchedCards) {
    counts.set(c.module, (counts.get(c.module) || 0) + 1);
  }

  const allTab = `
    <button class="mod-tab ${state.activeModule === "all" ? "is-active" : ""}" type="button" role="tab" aria-selected="${state.activeModule === "all"}" data-mod="all">
      <span>全部模块</span>
      <span class="mod-count mono">${queryMatchedCards.length}</span>
    </button>`;

  const modTabs = state.modules
    .map((m) => {
      const cnt = counts.get(m.id) || 0;
      const active = state.activeModule === m.id;
      return `
      <button class="mod-tab ${active ? "is-active" : ""} ${cnt === 0 ? "is-zero" : ""}" type="button" role="tab" aria-selected="${active}" data-mod="${escapeHtml(m.id)}" title="${escapeHtml(m.subtitle)}">
        <span class="mono">${escapeHtml(m.code)}</span>
        <span>${escapeHtml(m.title)}</span>
        <span class="mod-count mono">${cnt}</span>
      </button>`;
    })
    .join("");

  tabsEl.innerHTML = allTab + modTabs;
}

function stripLeadingArrow(text) {
  return String(text || "").replace(/^\s*[↑↓]\s*/, "");
}

function renderCodexCards() {
  const queryMatched = getQueryFilteredCards();
  renderHeroSearchPreview(queryMatched);
  renderModuleTabs(queryMatched);

  const visibleCards =
    state.activeModule === "all"
      ? queryMatched
      : queryMatched.filter((c) => c.module === state.activeModule);

  const loadingEl = document.getElementById("codex-loading");
  const emptyEl = document.getElementById("codex-empty-state");
  const gridEl = document.getElementById("codex-grid");
  const statusEl = document.getElementById("codex-status-text");
  const resetBtn = document.getElementById("codex-reset-btn");

  if (loadingEl) loadingEl.hidden = true;

  const isFiltered =
    Boolean(state.searchQuery.trim()) ||
    state.activeModule !== "all" ||
    Boolean(state.activeQuestionId);

  if (resetBtn) resetBtn.hidden = !isFiltered;

  if (statusEl) {
    if (state.activeQuestionId) {
      statusEl.textContent = `问题诊断筛选：共展示 ${visibleCards.length} / ${state.cards.length} 张核心词条`;
    } else if (isFiltered) {
      statusEl.textContent = `检索匹配：共展示 ${visibleCards.length} / ${state.cards.length} 张词条`;
    } else {
      statusEl.textContent = `全库共 ${state.cards.length} 张公开工程词条 · 点击任意关联参数可跨模块跳转`;
    }
  }

  if (!gridEl || !emptyEl) return;

  if (!visibleCards.length) {
    emptyEl.hidden = false;
    gridEl.innerHTML = "";
    return;
  }

  emptyEl.hidden = true;
  gridEl.innerHTML = visibleCards
    .map((card) => {
      const mod = state.moduleMap.get(card.module);
      const modLabel = mod ? `${mod.code} · ${mod.title}` : card.module.toUpperCase();
      const aliasText =
        Array.isArray(card.aliases) && card.aliases.length
          ? `别名 / 检索词：${card.aliases.join(" · ")}`
          : "";

      const relChips = (card.related || [])
        .map((rid) => {
          const target = state.cardMap.get(rid);
          if (!target) return "";
          return `<button class="chip-btn mono" type="button" data-jump-card="${escapeHtml(rid)}">${escapeHtml(target.abbr)} · ${escapeHtml(target.titleZh)}</button>`;
        })
        .join("");

      const learnLink = card.learnId
        ? `<a class="learn-bridge-link mono" href="/learn/?id=${encodeURIComponent(card.learnId)}">机理课 ${escapeHtml(card.learnId.toUpperCase())} ↗</a>`
        : "";

      return `
      <article id="card-${escapeHtml(card.id)}" class="codex-card" data-card-id="${escapeHtml(card.id)}">
        <div>
          <div class="cc-meta-top">
            <div class="cc-badges">
              <span class="cc-mod-tag mono">${escapeHtml(modLabel)}</span>
              <span class="cc-abbr-tag mono">${escapeHtml(card.abbr)}</span>
            </div>
            <div class="cc-tools">
              <button class="cc-tool-btn mono" type="button" data-copy-card="${escapeHtml(card.id)}" title="复制该词条直达深链">#${escapeHtml(card.id)}</button>
              <button class="cc-tool-btn" type="button" data-note-card="${escapeHtml(card.id)}" title="摘录词条公式与要点至私密随手记">✎ 摘录</button>
            </div>
          </div>

          <h3 class="cc-title-zh">${escapeHtml(card.titleZh)}</h3>
          <div class="cc-title-en mono">${escapeHtml(card.titleEn)}</div>
          ${aliasText ? `<div class="cc-aliases">${escapeHtml(aliasText)}</div>` : ""}

          <div class="cc-body">
            <div>
              <div class="cc-sec-label mono">5-SEC INTUITION · 物理直觉</div>
              <p class="cc-prose">${escapeHtml(card.intuition)}</p>
            </div>

            <div>
              <div class="cc-sec-label mono">UNITS &amp; TYPICAL RANGE · 单位换算与典型区间</div>
              <div class="cc-unit-box">${escapeHtml(card.unitAndRange)}</div>
            </div>

            <div>
              <div class="cc-sec-label mono">CORE EQUATION · 核心物理关系式</div>
              <pre class="formula-block mono">${escapeHtml(card.formula)}</pre>
            </div>

            <div>
              <div class="cc-sec-label mono">DESIGN TRADE-OFFS · 双向调参取舍</div>
              <div class="tradeoff-grid">
                <div class="tradeoff-cell tradeoff-up">
                  <span class="tradeoff-tag mono">↑ 调高 / 偏大</span>
                  <span>${escapeHtml(stripLeadingArrow(card.tradeoffs?.up))}</span>
                </div>
                <div class="tradeoff-cell tradeoff-down">
                  <span class="tradeoff-tag mono">↓ 调低 / 偏小</span>
                  <span>${escapeHtml(stripLeadingArrow(card.tradeoffs?.down))}</span>
                </div>
              </div>
            </div>

            <div>
              <div class="cc-sec-label mono">ENGINEERING &amp; DIAGNOSTICS · 产线控制、表征与 BMS 要点</div>
              <div class="cc-eng-box">${escapeHtml(card.engineering)}</div>
            </div>
          </div>
        </div>

        <footer class="cc-foot">
          <div class="cc-related">
            <span class="cc-rel-label mono">耦合词条：</span>
            ${relChips}
          </div>
          ${learnLink}
        </footer>
      </article>`;
    })
    .join("");
}

function resetAllFilters() {
  state.searchQuery = "";
  state.activeModule = "all";
  state.activeQuestionId = null;
  const input = document.getElementById("codex-search");
  if (input) input.value = "";
  renderQuickQuestions();
  renderCodexCards();
}

// ============================================================================
// 10. Deep-Linking (`jumpToCard` & URL Hash `#cw` / `#card-cw`)
// ============================================================================
let highlightTimer = null;

function jumpToCard(rawId, updateHash = true) {
  const cleanId = String(rawId || "")
    .replace(/^#/, "")
    .replace(/^card-/, "")
    .trim();
  if (!cleanId || !state.cardMap.has(cleanId)) return false;

  // Ensure card is rendered in DOM; if hidden by active filter/search, clear filters automatically
  let cardEl = document.getElementById(`card-${cleanId}`);
  if (!cardEl) {
    resetAllFilters();
    cardEl = document.getElementById(`card-${cleanId}`);
  }
  if (!cardEl) return false;

  if (updateHash) {
    history.replaceState(null, "", `#${encodeURIComponent(cleanId)}`);
  }

  cardEl.scrollIntoView({ behavior: "smooth", block: "center" });

  document.querySelectorAll(".codex-card.is-highlighted").forEach((el) => {
    el.classList.remove("is-highlighted");
  });
  // Force reflow so repeated clicks re-trigger animation cleanly
  void cardEl.offsetWidth;
  cardEl.classList.add("is-highlighted");

  clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => {
    cardEl?.classList.remove("is-highlighted");
  }, 1900);
  return true;
}

function handleInitialOrChangedHash(applyQueryParams = false) {
  if (applyQueryParams) {
    const params = new URLSearchParams(location.search);
    const qParam = (params.get("q") || "").trim();
    const modParam = (params.get("mod") || "").trim().toLowerCase();
    let changed = false;
    if (modParam && state.moduleMap.has(modParam)) {
      state.activeModule = modParam;
      changed = true;
    }
    if (qParam) {
      state.searchQuery = qParam;
      state.activeQuestionId = null;
      const input = document.getElementById("codex-search");
      if (input) input.value = qParam;
      changed = true;
    }
    if (changed) {
      renderQuickQuestions();
      renderCodexCards();
    }
  }

  const raw = decodeURIComponent(location.hash || "").replace(/^#/, "").trim();
  if (!raw) return;
  if (["workbench", "anatomy", "pipeline", "codex"].includes(raw)) {
    document.getElementById(raw)?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const cleanId = raw.replace(/^card-/, "");
  if (state.cardMap.has(cleanId)) {
    jumpToCard(cleanId, false);
  }
}

// ============================================================================
// 11. Event Wiring & Bootstrap
// ============================================================================
function wireEvents() {
  // Topbar Quick Note
  document.getElementById("battery-note-btn")?.addEventListener("click", () => {
    const c = state.computed;
    const snippet = c
      ? `【极片耦合推演快照 · ${SIM_PRESETS[state.preset]?.label || "自定义"}】\n正极 CW=${state.sim.cwCa} mg/cm², PD=${state.sim.pdCa} g/cm³ → L=${c.lCa.toFixed(1)} μm, ε=${(c.epsCa * 100).toFixed(1)}%, Q=${c.qCa.toFixed(2)} mAh/cm²\n负极 CW=${state.sim.cwAn} mg/cm², PD=${state.sim.pdAn} g/cm³ → L=${c.lAn.toFixed(1)} μm, ε=${(c.epsAn * 100).toFixed(1)}%, Q=${c.qAn.toFixed(2)} mAh/cm²\n配比 N/P=${c.np.toFixed(2)} (最恶 N/P_min=${c.npMin.toFixed(2)}) · 估算 ~${Math.round(c.whKg)} Wh/kg`
      : "";
    window.AlusiSync?.openQuickNoteModal({
      sourceTitle: "电池百科 · ALUSI LAB",
      sourceUrl: location.href,
      snippet,
    });
  });

  // Search input & keyboard shortcuts
  const searchInput = document.getElementById("codex-search");
  searchInput?.addEventListener("input", () => {
    state.searchQuery = searchInput.value;
    if (state.searchQuery.trim() && state.activeQuestionId) {
      state.activeQuestionId = null;
      renderQuickQuestions();
    }
    renderCodexCards();
  });

  searchInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const matched = getQueryFilteredCards();
      if (matched.length === 1) {
        jumpToCard(matched[0].id);
      } else {
        document.getElementById("codex")?.scrollIntoView({ behavior: "smooth" });
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      resetAllFilters();
      searchInput.blur();
    }
  });

  document.getElementById("search-clear-btn")?.addEventListener("click", () => {
    state.searchQuery = "";
    if (searchInput) {
      searchInput.value = "";
      searchInput.focus();
    }
    renderCodexCards();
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
    } else if (e.key === "Escape" && !inField && (state.searchQuery || state.activeQuestionId)) {
      resetAllFilters();
    }
  });

  // Quick Questions
  document.getElementById("quick-question-list")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".q-chip[data-qid]");
    if (!btn) return;
    const qid = btn.dataset.qid;
    state.activeQuestionId = state.activeQuestionId === qid ? null : qid;
    if (state.activeQuestionId) {
      state.searchQuery = "";
      state.activeModule = "all";
      if (searchInput) searchInput.value = "";
    }
    renderQuickQuestions();
    renderCodexCards();
  });

  document.getElementById("diagnostic-reset-btn")?.addEventListener("click", resetAllFilters);
  document.getElementById("diag-jump-codex-btn")?.addEventListener("click", () => {
    document.getElementById("codex")?.scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("codex-reset-btn")?.addEventListener("click", resetAllFilters);
  document.getElementById("empty-reset-btn")?.addEventListener("click", resetAllFilters);

  document.getElementById("codex-empty-state")?.addEventListener("click", (e) => {
    const sug = e.target.closest("[data-suggest-q]");
    if (!sug) return;
    state.activeQuestionId = null;
    state.activeModule = "all";
    state.searchQuery = sug.dataset.suggestQ || "";
    if (searchInput) searchInput.value = state.searchQuery;
    renderQuickQuestions();
    renderCodexCards();
  });

  // Module tabs
  document.getElementById("codex-module-tabs")?.addEventListener("click", (e) => {
    const tab = e.target.closest(".mod-tab[data-mod]");
    if (!tab) return;
    state.activeModule = tab.dataset.mod;
    renderCodexCards();
  });

  // Global delegated clicks for [data-jump-card], [data-select-node], [data-copy-card], [data-note-card]
  document.addEventListener("click", (e) => {
    const jumpEl = e.target.closest("[data-jump-card]");
    if (jumpEl) {
      jumpToCard(jumpEl.dataset.jumpCard);
      return;
    }

    const nodeEl = e.target.closest("[data-select-node]");
    if (nodeEl) {
      state.selectedNodeId = nodeEl.dataset.selectNode;
      updateCausalGraphSelection();
      return;
    }

    const copyEl = e.target.closest("[data-copy-card]");
    if (copyEl) {
      const cid = copyEl.dataset.copyCard;
      const url = `${location.origin}${location.pathname}#${encodeURIComponent(cid)}`;
      navigator.clipboard?.writeText(url).catch(() => {});
      history.replaceState(null, "", `#${encodeURIComponent(cid)}`);
      const prev = copyEl.textContent;
      copyEl.textContent = "✓ 已复制";
      copyEl.classList.add("is-copied");
      setTimeout(() => {
        copyEl.textContent = prev;
        copyEl.classList.remove("is-copied");
      }, 1300);
      return;
    }

    const noteEl = e.target.closest("[data-note-card]");
    if (noteEl) {
      const card = state.cardMap.get(noteEl.dataset.noteCard);
      if (!card) return;
      const snippet = `【${card.abbr} · ${card.titleZh} (${card.titleEn})】\n• 直觉：${card.intuition}\n• 公式：${card.formula}\n• 区间：${card.unitAndRange}`;
      window.AlusiSync?.openQuickNoteModal({
        sourceTitle: `电池百科 · ${card.titleZh}`,
        sourceUrl: `${location.origin}${location.pathname}#${encodeURIComponent(card.id)}`,
        snippet,
      });
    }
  });

  // Simulator Presets, Unit/Side toggles & Sliders
  document.getElementById("preset-group")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-preset]");
    if (!btn) return;
    const key = btn.dataset.preset;
    const preset = SIM_PRESETS[key];
    if (!preset) return;
    state.preset = key;
    Object.assign(state.sim, {
      qsCa: preset.qsCa,
      wCa: preset.wCa,
      rhoCa: preset.rhoCa,
      cwCa: preset.cwCa,
      pdCa: preset.pdCa,
      vNom: preset.vNom,
      qsAn: preset.qsAn,
      wAn: preset.wAn,
      rhoAn: preset.rhoAn,
      cwAn: preset.cwAn,
      pdAn: preset.pdAn,
      deltaPct: preset.deltaPct,
    });
    syncSimulatorControlsUI();
    renderSimulatorOutputs();
  });

  document.getElementById("unit-toggle-group")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cw-unit]");
    if (!btn) return;
    state.cwUnit = btn.dataset.cwUnit;
    syncSimulatorControlsUI();
    renderSimulatorOutputs();
  });

  document.getElementById("side-toggle-group")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cw-side]");
    if (!btn) return;
    state.cwSide = btn.dataset.cwSide;
    syncSimulatorControlsUI();
    renderSimulatorOutputs();
  });

  const sliderMap = [
    ["sim-qs-ca", "qsCa"],
    ["sim-w-ca", "wCa"],
    ["sim-cw-ca", "cwCa"],
    ["sim-pd-ca", "pdCa"],
    ["sim-qs-an", "qsAn"],
    ["sim-cw-an", "cwAn"],
    ["sim-pd-an", "pdAn"],
    ["sim-delta", "deltaPct"],
  ];
  for (const [domId, key] of sliderMap) {
    document.getElementById(domId)?.addEventListener("input", (e) => {
      state.sim[key] = Number(e.target.value);
      renderSimulatorOutputs();
    });
  }

  // Redraw SVG causal curves on resize / horizontal scroll container layout changes
  window.addEventListener("resize", () => requestAnimationFrame(drawCausalEdges));
  if ("ResizeObserver" in window) {
    const stageEl = document.getElementById("coupling-graph-stage");
    if (stageEl) new ResizeObserver(() => requestAnimationFrame(drawCausalEdges)).observe(stageEl);
  }

  window.addEventListener("hashchange", handleInitialOrChangedHash);
}

async function init() {
  renderCausalGraphStructure();
  syncSimulatorControlsUI();
  renderSimulatorOutputs();
  updateCausalGraphSelection();
  initAnatomySection();
  updateChargeDischargeFlow();
  renderBlueprintInspector();
  wireEvents();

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
      _searchHay: [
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

    // Update Hero Telemetry
    const setStat = (id, n) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(n);
    };
    setStat("stat-modules", state.modules.length);
    setStat("stat-cards", state.cards.length);
    setStat("stat-pipeline", state.pipeline.length);

    renderQuickQuestions();
    renderBlueprintInspector(); // refresh resolved card labels on layer chips
    renderChemistriesAndFormFactors();
    renderPipelineLanes();
    updatePipelineInspector();
    renderCodexCards();

    // Resolve ?q= / ?mod= query params & deep-link hash (#cw, #pd, #np-ratio) on page load
    requestAnimationFrame(() => {
      drawCausalEdges();
      handleInitialOrChangedHash(true);
    });
  } catch (err) {
    const loadingEl = document.getElementById("codex-loading");
    if (loadingEl) {
      loadingEl.hidden = false;
      loadingEl.textContent = `词条库加载失败 (${err?.message || "Network Error"})，请刷新页面重试。`;
    }
  }
}

init();
