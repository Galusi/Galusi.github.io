// 1. Theme Sync
const themeBtn = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");
function setTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("alusi-theme", t);
  if (themeLabel) themeLabel.textContent = t === "ink" ? "PAPER" : "INK";
}
setTheme(localStorage.getItem("alusi-theme") || "paper");
themeBtn?.addEventListener("click", () => {
  setTheme(document.documentElement.getAttribute("data-theme") === "ink" ? "paper" : "ink");
});

// 2. Self-Hosted MicroPython + NumPy (ulab) Runtime (Lazy / Idle Loaded — zero render blocking!)
const pyPill = document.getElementById("py-engine-pill");
const pyText = document.getElementById("py-engine-text");
let mpInstance = null;
let mpPromise = null;
let activeStdout = [];
let activeStderr = [];

async function ensurePython() {
  if (mpInstance) return mpInstance;
  if (!mpPromise) {
    pyPill?.classList.add("loading");
    if (pyText) pyText.textContent = "加载 PYTHON…";
    mpPromise = (async () => {
      const { loadMicroPython } = await import("/py/micropython.mjs");
      const mp = await loadMicroPython({
        url: "/py/micropython-ulab.wasm",
        stdout: (line) => activeStdout.push(line),
        stderr: (line) => activeStderr.push(line),
      });
      mp.runPython(`
import sys
from ulab import numpy as _np
sys.modules["numpy"] = _np
`);
      mpInstance = mp;
      pyPill?.classList.remove("loading");
      pyPill?.classList.add("ready");
      if (pyText) pyText.textContent = "PYTHON 3 + NUMPY";
      return mp;
    })().catch((e) => {
      mpPromise = null;
      pyPill?.classList.remove("loading");
      if (pyText) pyText.textContent = "PYTHON 重试";
      throw e;
    });
  }
  return mpPromise;
}

function schedulePythonIdlePreload() {
  if (mpInstance || mpPromise) return;
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => ensurePython().catch(() => {}), { timeout: 3500 });
  } else {
    setTimeout(() => ensurePython().catch(() => {}), 2200);
  }
}

async function runPythonCode(code) {
  const mp = await ensurePython();
  activeStdout = [];
  activeStderr = [];
  try {
    const wrapped = `
_ns = {}
exec(${JSON.stringify(code)}, _ns, _ns)
`;
    mp.runPython(wrapped);
    return { ok: activeStderr.length === 0, out: activeStdout.join("\n"), err: activeStderr.join("\n") };
  } catch (e) {
    const msg = activeStderr.length ? activeStderr.join("\n") : String(e.message || e);
    return { ok: false, out: activeStdout.join("\n"), err: msg };
  }
}

// 3. Mastery Progress, Drafts & Last-Visited Persistence
const DONE_KEY = "alusi-learn-done";
const DONE_TS_KEY = "alusi-learn-done-ts";
const LAST_KEY = "alusi-learn-last";
const LAST_TS_KEY = "alusi-learn-last-ts";
const DRAFTS_KEY = "alusi-py-drafts";

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed === null || parsed === undefined ? fallback : parsed;
  } catch {
    return fallback;
  }
}

let doneSet = (() => {
  const arr = safeReadJson(DONE_KEY, []);
  return new Set(Array.isArray(arr) ? arr : []);
})();

function reloadDoneFromStorage() {
  const arr = safeReadJson(DONE_KEY, []);
  doneSet = new Set(Array.isArray(arr) ? arr : []);
}

function saveDone() {
  localStorage.setItem(DONE_KEY, JSON.stringify([...doneSet]));
}

function readPyDrafts() {
  const obj = safeReadJson(DRAFTS_KEY, {});
  return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : {};
}

function writePyDrafts(map) {
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(map));
}

// 4. Curriculum & View State
let curriculum = null;
let currentCourseId = null;
let currentLessonId = null;
let hubCategory = "all";
let activeWidgetCleanups = [];
let lessonLoadSeq = 0;

const hubView = document.getElementById("hub-view");
const courseView = document.getElementById("course-view");
const hubHomeBtn = document.getElementById("hub-home-btn");
const topbarCourseName = document.getElementById("topbar-course-name");
const drawerToggle = document.getElementById("drawer-toggle");
const railEl = document.getElementById("syllabus-rail");
const scrimEl = document.getElementById("rail-scrim");
const navEl = document.getElementById("syllabus-nav");
const courseSwitcher = document.getElementById("course-switcher");
const railCourseProg = document.getElementById("rail-course-prog");
const progressPill = document.getElementById("progress-pill");
const loadingEl = document.getElementById("lesson-loading");
const articleEl = document.getElementById("lesson-article");

function escapeHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInline(s) {
  return escapeHtml(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function getCourseLessons(course) {
  return (course.stages || []).flatMap((st) => st.lessons || []);
}

function getAllInteractiveLessons() {
  if (!curriculum) return [];
  return curriculum.tracks.flatMap((c) => getCourseLessons(c).filter((l) => l.status === "ready"));
}

function findLessonContext(lessonId) {
  for (const course of curriculum.tracks) {
    const lessons = getCourseLessons(course);
    const meta = lessons.find((l) => l.id === lessonId);
    if (meta) return { course, meta, lessons };
  }
  return null;
}

function updateGlobalProgress() {
  const all = getAllInteractiveLessons();
  const done = all.filter((l) => doneSet.has(l.id)).length;
  if (progressPill) progressPill.textContent = `已掌握 ${done}/${all.length}`;

  if (currentCourseId && curriculum) {
    const c = curriculum.tracks.find((t) => t.id === currentCourseId);
    if (c && railCourseProg) {
      const cl = getCourseLessons(c).filter((l) => l.status === "ready");
      const cd = cl.filter((l) => doneSet.has(l.id)).length;
      railCourseProg.textContent = `${cd}/${cl.length} 课`;
    }
  }

  const mBtn = document.getElementById("master-btn");
  if (mBtn && currentLessonId) {
    const isDone = doneSet.has(currentLessonId);
    mBtn.classList.toggle("done", isDone);
    mBtn.textContent = isDone ? "★ 已掌握（点击撤销）" : "✓ 标记本节已掌握";
  }
}

// 5. Render Course Catalog Hub (/learn/)
function renderHub() {
  cleanupWidgets();
  currentCourseId = null;
  currentLessonId = null;
  hubView.hidden = false;
  courseView.hidden = true;
  drawerToggle.hidden = true;
  hubHomeBtn.classList.add("active");
  if (topbarCourseName) topbarCourseName.textContent = "ACADEMY";
  document.title = "互动课堂 · ACADEMY — ALUSI LAB";

  // Resume card if user has visited a lesson before
  const lastId = localStorage.getItem(LAST_KEY);
  const resumeCard = document.getElementById("hub-resume-card");
  const lastCtx = lastId ? findLessonContext(lastId) : null;
  if (lastCtx && lastCtx.meta.status === "ready") {
    resumeCard.hidden = false;
    document.getElementById("hub-resume-title").textContent = `${lastCtx.meta.num}. ${lastCtx.meta.title}`;
    document.getElementById("hub-resume-meta").textContent = `${lastCtx.course.title} · ${lastCtx.meta.duration}`;
    document.getElementById("hub-resume-btn").onclick = () => openLesson(lastId, true);
  } else {
    resumeCard.hidden = true;
  }

  // Dynamic category tabs (scales automatically as new course categories are added)
  const catRoot = document.getElementById("hub-cat-tabs");
  const cats = curriculum.categories || [{ id: "all", label: "全部课程" }];
  catRoot.innerHTML = cats
    .map((c) => `<button class="cat-tab${c.id === hubCategory ? " active" : ""}" data-cat="${escapeHtml(c.id)}" type="button">${escapeHtml(c.label)}</button>`)
    .join("");
  catRoot.querySelectorAll(".cat-tab").forEach((b) => {
    b.addEventListener("click", () => {
      hubCategory = b.dataset.cat;
      const u = new URL(location.href);
      if (hubCategory && hubCategory !== "all") u.searchParams.set("cat", hubCategory);
      else u.searchParams.delete("cat");
      history.replaceState({ view: "hub", cat: hubCategory }, "", u.toString());
      renderHub();
    });
  });

  const allReady = getAllInteractiveLessons();
  const totalDone = allReady.filter((l) => doneSet.has(l.id)).length;
  document.getElementById("hub-overall-stat").textContent = `${curriculum.tracks.length} 门课程 · 共 ${allReady.length} 节互动课 · 已掌握 ${totalDone} 节`;

  const visibleCourses = curriculum.tracks.filter((c) => hubCategory === "all" || c.category === hubCategory);
  const grid = document.getElementById("hub-grid");
  grid.innerHTML = visibleCourses
    .map((c) => {
      const lessons = getCourseLessons(c);
      const readyL = lessons.filter((l) => l.status === "ready");
      const doneL = readyL.filter((l) => doneSet.has(l.id));
      const pct = readyL.length ? Math.round((doneL.length / readyL.length) * 100) : 0;
      const firstUnfinished = readyL.find((l) => !doneSet.has(l.id)) || readyL[0];
      const stagesHtml = (c.stages || [])
        .map((st) => `<div class="cc-stage-row"><span>${escapeHtml(st.name)}</span><span class="mono cc-stage-count">${st.lessons.length} 课</span></div>`)
        .join("");

      return `
        <article class="course-card">
          <div>
            <div class="cc-top">
              <span class="mono kicker-pill">${escapeHtml(c.badge)}</span>
              <span class="mono cc-level">${escapeHtml(c.level || "")}</span>
            </div>
            <h2 class="cc-title">${escapeHtml(c.title)}</h2>
            <p class="cc-tagline">${escapeHtml(c.tagline || "")}</p>
            <div class="cc-stages">${stagesHtml}</div>
            ${c.prereq ? `<div class="cc-prereq">前置建议：${escapeHtml(c.prereq)}</div>` : ""}
          </div>
          <div class="cc-foot">
            <div class="cc-prog-wrap">
              <span class="mono cc-prog-text">进度 ${doneL.length}/${readyL.length} (${pct}%)</span>
              <div class="cc-prog-bar"><div class="cc-prog-fill" style="width:${pct}%"></div></div>
            </div>
            <button class="action-btn primary cc-enter-btn" data-first-id="${escapeHtml(firstUnfinished?.id || "")}" type="button">
              ${doneL.length > 0 ? "继续学习 →" : "开始学习 →"}
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll(".cc-enter-btn").forEach((b) => {
    b.addEventListener("click", () => {
      const lid = b.dataset.firstId;
      if (lid) openLesson(lid, true);
    });
  });

  updateGlobalProgress();
}

// 6. Render Single-Course Sidebar
function renderCourseSidebar(course) {
  if (!course || !navEl) return;
  courseSwitcher.innerHTML = curriculum.tracks
    .map((t) => `<option value="${escapeHtml(t.id)}"${t.id === course.id ? " selected" : ""}>${escapeHtml(t.title)}</option>`)
    .join("");

  navEl.innerHTML = (course.stages || [])
    .map(
      (st) => `
      <div class="stage-group">
        <div class="stage-label">${escapeHtml(st.name)}</div>
        ${(st.lessons || [])
          .map((ls) => {
            const isActive = ls.id === currentLessonId;
            const isDone = doneSet.has(ls.id);
            const tagHtml = isDone
              ? '<span class="syl-tag done">已掌握</span>'
              : ls.status === "reading"
              ? '<span class="syl-tag link">精读馆 ↗</span>'
              : "";
            if (ls.status === "reading" && ls.href) {
              return `
                <a class="syl-item" href="${escapeHtml(ls.href)}">
                  <span class="syl-num mono">${escapeHtml(ls.num)}</span>
                  <div class="syl-text">
                    <div class="syl-name">${escapeHtml(ls.title)}</div>
                    <div class="syl-meta mono">${escapeHtml(ls.duration)} ${tagHtml}</div>
                  </div>
                </a>
              `;
            }
            return `
              <button class="syl-item${isActive ? " active" : ""}" data-lesson-id="${escapeHtml(ls.id)}" type="button">
                <span class="syl-num mono">${escapeHtml(ls.num)}</span>
                <div class="syl-text">
                  <div class="syl-name">${escapeHtml(ls.title)}</div>
                  <div class="syl-meta mono">${escapeHtml(ls.duration)} ${tagHtml}</div>
                </div>
              </button>
            `;
          })
          .join("")}
      </div>
    `
    )
    .join("");

  navEl.querySelectorAll("[data-lesson-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openLesson(btn.dataset.lessonId, true);
      railEl.classList.remove("open");
      scrimEl.hidden = true;
    });
  });
}

courseSwitcher?.addEventListener("change", () => {
  const c = curriculum.tracks.find((t) => t.id === courseSwitcher.value);
  if (!c) return;
  const first = getCourseLessons(c).find((l) => l.status === "ready");
  if (first) openLesson(first.id, true);
});

function goHub(pushUrl = true) {
  if (pushUrl) {
    const u = new URL(location.href);
    const hadTarget = u.searchParams.has("id") || u.searchParams.has("lesson") || u.searchParams.has("course");
    u.searchParams.delete("id");
    u.searchParams.delete("lesson");
    u.searchParams.delete("course");
    if (hubCategory && hubCategory !== "all") u.searchParams.set("cat", hubCategory);
    else u.searchParams.delete("cat");
    if (hadTarget || u.toString() !== location.href) {
      history.pushState({ view: "hub", cat: hubCategory }, "", u.toString());
    } else {
      history.replaceState({ view: "hub", cat: hubCategory }, "", u.toString());
    }
  }
  renderHub();
  window.scrollTo({ top: 0, behavior: "instant" });
}

hubHomeBtn?.addEventListener("click", () => goHub(true));
document.getElementById("rail-back-hub")?.addEventListener("click", () => goHub(true));
drawerToggle?.addEventListener("click", () => {
  railEl.classList.toggle("open");
  scrimEl.hidden = !railEl.classList.contains("open");
});
scrimEl?.addEventListener("click", () => {
  railEl.classList.remove("open");
  scrimEl.hidden = true;
});

// 7. Embedded Interactive Mini-Widgets for ML Lessons (opt / cluster / bo)
function mountInlineWidget(container, type) {
  const wrap = document.createElement("div");
  wrap.className = "widget-box";
  const bar = document.createElement("div");
  bar.className = "widget-bar";
  const cWrap = document.createElement("div");
  cWrap.className = "widget-canvas-wrap";
  const cv = document.createElement("canvas");
  cWrap.appendChild(cv);
  const foot = document.createElement("div");
  foot.className = "widget-foot";
  const met = document.createElement("span");
  met.className = "mono widget-metrics";
  const cap = document.createElement("span");
  foot.append(met, cap);
  wrap.append(bar, cWrap, foot);
  container.appendChild(wrap);

  const g = cv.getContext("2d");
  let W = 500;
  let H = 290;
  let rafId = 0;
  let onResizeRedraw = null;
  const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

  function resize() {
    const r = cWrap.getBoundingClientRect();
    W = Math.max(260, Math.round(r.width));
    H = Math.max(220, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResizeRedraw?.();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(cWrap);
  const mo = new MutationObserver(() => onResizeRedraw?.());
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const pal = () => {
    const dark = document.documentElement.getAttribute("data-theme") === "ink";
    return {
      dark,
      bg: dark ? "#0d121d" : "#f4f7ff",
      surface: dark ? "#111622" : "#ffffff",
      ink: dark ? "#eef2ff" : "#0b1220",
      muted: dark ? "#94a3b8" : "#64748b",
      grid: dark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.08)",
      border: dark ? "rgba(148,163,184,0.24)" : "rgba(15,23,42,0.16)",
      accent: dark ? "#60a5fa" : "#2563eb",
      accentSoft: dark ? "rgba(96,165,250,0.22)" : "rgba(37,99,235,0.16)",
      emerald: dark ? "#34d399" : "#059669",
      amber: dark ? "#fbbf24" : "#d97706",
      rose: dark ? "#fb7185" : "#e11d48",
    };
  };

  if (type === "opt") {
    let kind = "valley", step = 0, running = true, runners = [];
    const lands = {
      valley: { f: (x, y) => 0.14 * (x - 0.68) ** 2 + 2.6 * y * y, grad: (x, y) => [0.28 * (x - 0.68), 5.2 * y], min: [0.68, 0], start: [-0.78, 0.56] },
      saddle: { f: (x, y) => 0.9 * x * x - 1.25 * y * y + 0.95 * y ** 4 + 0.5, grad: (x, y) => [1.8 * x, -2.5 * y + 3.8 * y ** 3], min: [0, 0.78], start: [-0.62, 0.06] },
      double: {
        f(x, y) { return 0.32 * (x * x + y * y) - 1.1 * Math.exp(-((x + 0.45) ** 2 + (y - 0.2) ** 2) * 3.8) - 1.9 * Math.exp(-((x - 0.62) ** 2 + (y + 0.25) ** 2) * 2.8) + 2; },
        grad(x, y) { const e = 1e-4; return [(this.f(x + e, y) - this.f(x - e, y)) / (2 * e), (this.f(x, y + e) - this.f(x, y - e)) / (2 * e)]; },
        min: [0.62, -0.25], start: [-0.72, 0.35],
      },
    };
    const spawn = (x0, y0) => {
      const l = lands[kind];
      const sx = x0 ?? l.start[0], sy = y0 ?? l.start[1];
      step = 0; running = true;
      runners = [
        { id: "SGD", color: "#e11d48", x: sx, y: sy, vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, tr: [[sx, sy]] },
        { id: "Mom", color: "#d97706", x: sx, y: sy, vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, tr: [[sx, sy]] },
        { id: "Adam", color: "#2563eb", x: sx, y: sy, vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, tr: [[sx, sy]] },
      ];
    };
    bar.innerHTML = `<div class="widget-btns"><button class="w-btn active" data-k="valley">狭长山谷</button><button class="w-btn" data-k="saddle">鞍点地形</button><button class="w-btn" data-k="double">双峰陷阱</button></div><div class="mono" style="font-size:11px;color:var(--ink-muted)"><span style="color:#e11d48">● SGD</span> · <span style="color:#d97706">● Momentum</span> · <span style="color:#2563eb">● Adam</span></div>`;
    bar.querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => {
      kind = b.dataset.k;
      bar.querySelectorAll("[data-k]").forEach((x) => x.classList.toggle("active", x === b));
      spawn();
    }));
    cv.addEventListener("pointerdown", (e) => {
      const r = cv.getBoundingClientRect();
      spawn(((e.clientX - r.left) / W) * 2 - 1, ((e.clientY - r.top) / H) * 2 - 1);
    });
    cap.textContent = "点击地形任意点重放三球赛跑";
    spawn();

    const loop = () => {
      const P = pal(), l = lands[kind];
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      const cells = 38, cw = W / cells, ch = H / cells;
      for (let iy = 0; iy < cells; iy++) {
        for (let ix = 0; ix < cells; ix++) {
          const v = l.f(((ix + 0.5) / cells) * 2 - 1, ((iy + 0.5) / cells) * 2 - 1);
          const norm = Math.min(1, Math.sqrt(Math.max(0, v) / 3.2));
          g.fillStyle = P.dark ? `rgba(96,165,250,${0.03 + (1 - norm) * 0.22})` : `rgba(37,99,235,${0.02 + (1 - norm) * 0.16})`;
          g.fillRect(ix * cw, iy * ch, cw + 0.5, ch + 0.5);
        }
      }
      if (running && step < 120) {
        step++;
        for (const r of runners) {
          const [gx, gy] = l.grad(r.x, r.y);
          if (r.id === "SGD") { const lr = kind === "valley" ? 0.34 : 0.08; r.x -= lr * gx; r.y -= lr * gy; }
          else if (r.id === "Mom") { const lr = kind === "valley" ? 0.12 : 0.06; r.vx = 0.86 * r.vx + gx; r.vy = 0.86 * r.vy + gy; r.x -= lr * r.vx; r.y -= lr * r.vy; }
          else {
            r.mx = 0.9 * r.mx + 0.1 * gx; r.my = 0.9 * r.my + 0.1 * gy;
            r.sx = 0.999 * r.sx + 0.001 * gx * gx; r.sy = 0.999 * r.sy + 0.001 * gy * gy;
            r.x -= (0.055 * (r.mx / (1 - 0.9 ** step))) / (Math.sqrt(r.sx / (1 - 0.999 ** step)) + 1e-8);
            r.y -= (0.055 * (r.my / (1 - 0.9 ** step))) / (Math.sqrt(r.sy / (1 - 0.999 ** step)) + 1e-8);
          }
          r.x = Math.max(-0.98, Math.min(0.98, r.x)); r.y = Math.max(-0.98, Math.min(0.98, r.y));
          r.tr.push([r.x, r.y]);
        }
        met.textContent = `Step ${step} | Loss: ${runners.map((r) => `${r.id} ${l.f(r.x, r.y).toFixed(2)}`).join(" · ")}`;
      }
      const toP = (x, y) => [((x + 1) / 2) * W, ((y + 1) / 2) * H];
      const [mx, my] = toP(l.min[0], l.min[1]);
      g.strokeStyle = P.emerald; g.lineWidth = 2; g.beginPath(); g.arc(mx, my, 7, 0, Math.PI * 2); g.stroke();
      for (const r of runners) {
        g.strokeStyle = r.color; g.lineWidth = 2.4; g.beginPath();
        r.tr.forEach(([tx, ty], i) => { const [px, py] = toP(tx, ty); i ? g.lineTo(px, py) : g.moveTo(px, py); });
        g.stroke();
        const [bx, by] = toP(r.x, r.y);
        g.fillStyle = r.color; g.beginPath(); g.arc(bx, by, 5.5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.stroke();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  } else if (type === "cluster") {
    const COLS = ["#2563eb", "#e11d48", "#059669", "#d97706", "#7c3aed"];
    let algo = "kmeans", preset = "moons", pts = [], cents = [], iter = 0, tick = 0, running = false;
    const gen = () => {
      pts = [];
      const rn = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.6;
      if (preset === "moons") {
        for (let i = 0; i < 42; i++) { const a = (i / 41) * Math.PI; pts.push({ x: 0.36 + Math.cos(a) * 0.24 + rn() * 0.03, y: 0.56 - Math.sin(a) * 0.24 + rn() * 0.03, c: -1 }); }
        for (let i = 0; i < 42; i++) { const a = (i / 41) * Math.PI; pts.push({ x: 0.62 + Math.cos(a) * 0.24 + rn() * 0.03, y: 0.44 + Math.sin(a) * 0.24 + rn() * 0.03, c: -1 }); }
        pts.push({ x: 0.14, y: 0.2, c: -1 }, { x: 0.87, y: 0.82, c: -1 });
      } else if (preset === "rings") {
        for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; pts.push({ x: 0.5 + Math.cos(a) * 0.13 + rn() * 0.015, y: 0.5 + Math.sin(a) * 0.15 + rn() * 0.015, c: -1 }); }
        for (let i = 0; i < 52; i++) { const a = (i / 52) * Math.PI * 2; pts.push({ x: 0.5 + Math.cos(a) * 0.33 + rn() * 0.02, y: 0.5 + Math.sin(a) * 0.35 + rn() * 0.02, c: -1 }); }
      } else {
        for (const [cx, cy] of [[0.26, 0.32], [0.72, 0.34], [0.5, 0.74]])
          for (let i = 0; i < 28; i++) pts.push({ x: cx + rn() * 0.1, y: cy + rn() * 0.1, c: -1 });
      }
      runAlgo();
    };
    const runAlgo = () => {
      iter = 0; tick = 0; pts.forEach((p) => (p.c = -1));
      if (algo === "kmeans") {
        const k = preset === "blobs" ? 3 : 2;
        cents = Array.from({ length: k }, (_, i) => ({ x: 0.3 + i * 0.25, y: 0.4 + (i % 2) * 0.2 }));
        running = true;
      } else {
        cents = []; running = false;
        const eps = preset === "rings" ? 0.095 : 0.115;
        const vis = new Uint8Array(pts.length);
        let cid = 0;
        const nb = (idx) => pts.map((p, j) => (Math.hypot(pts[idx].x - p.x, pts[idx].y - p.y) <= eps ? j : -1)).filter((j) => j >= 0);
        for (let i = 0; i < pts.length; i++) {
          if (vis[i]) continue; vis[i] = 1;
          const n1 = nb(i);
          if (n1.length < 4) { pts[i].c = -2; continue; }
          pts[i].c = cid; const q = [...n1];
          while (q.length) {
            const j = q.shift();
            if (!vis[j]) { vis[j] = 1; const n2 = nb(j); if (n2.length >= 4) n2.forEach((x) => !vis[x] && q.push(x)); }
            if (pts[j].c < 0) pts[j].c = cid;
          }
          cid++;
        }
        met.textContent = `DBSCAN · 发现 ${cid} 簇 · 噪点 ${pts.filter((p) => p.c === -2).length}`;
      }
    };
    bar.innerHTML = `<div class="widget-btns"><button class="w-btn active" data-a="kmeans">K-Means</button><button class="w-btn" data-a="dbscan">DBSCAN</button></div><div class="widget-btns"><button class="w-btn active" data-p="moons">双月牙</button><button class="w-btn" data-p="rings">同心圆</button><button class="w-btn" data-p="blobs">多簇</button></div>`;
    bar.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", () => {
      algo = b.dataset.a;
      bar.querySelectorAll("[data-a]").forEach((x) => x.classList.toggle("active", x === b));
      runAlgo();
    }));
    bar.querySelectorAll("[data-p]").forEach((b) => b.addEventListener("click", () => {
      preset = b.dataset.p;
      bar.querySelectorAll("[data-p]").forEach((x) => x.classList.toggle("active", x === b));
      gen();
    }));
    cv.addEventListener("pointerdown", (e) => {
      const r = cv.getBoundingClientRect();
      pts.push({ x: (e.clientX - r.left) / W, y: (e.clientY - r.top) / H, c: -1 });
      runAlgo();
    });
    cap.textContent = "点击画布自由加点 · 切到 DBSCAN 对比双月牙切分";
    gen();

    const loop = () => {
      const P = pal();
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      if (running && algo === "kmeans") {
        tick++;
        if (tick % 14 === 0) {
          pts.forEach((p) => {
            let best = 0, bd = 1e9;
            cents.forEach((c, i) => { const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2; if (d < bd) { bd = d; best = i; } });
            p.c = best;
          });
          cents.forEach((c, i) => {
            const sub = pts.filter((p) => p.c === i);
            if (sub.length) { c.x = sub.reduce((a, p) => a + p.x, 0) / sub.length; c.y = sub.reduce((a, p) => a + p.y, 0) / sub.length; }
          });
          iter++;
          met.textContent = `K-Means (K=${cents.length}) · 迭代 ${iter} 轮`;
          if (iter >= 10) running = false;
        }
      }
      pts.forEach((p) => {
        if (p.c === -2) { g.strokeStyle = P.muted; g.lineWidth = 1.6; g.beginPath(); g.arc(p.x * W, p.y * H, 4.5, 0, Math.PI * 2); g.stroke(); }
        else { g.fillStyle = p.c >= 0 ? COLS[p.c % COLS.length] : P.muted; g.beginPath(); g.arc(p.x * W, p.y * H, 4.5, 0, Math.PI * 2); g.fill(); }
      });
      if (algo === "kmeans") {
        cents.forEach((c, i) => {
          g.strokeStyle = COLS[i % COLS.length]; g.lineWidth = 2.6;
          g.beginPath(); g.moveTo(c.x * W - 7, c.y * H); g.lineTo(c.x * W + 7, c.y * H); g.moveTo(c.x * W, c.y * H - 7); g.lineTo(c.x * W, c.y * H + 7); g.stroke();
        });
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  } else if (type === "bo") {
    let kappa = 2.0, seed = 0, nextX = 0.5;
    const f = (x) => 0.48 + (0.55 * Math.sin((x * 3.1 + 0.2 + seed * 0.7) * Math.PI) + 0.38 * Math.cos((x * 5.2 - 0.4 + seed * 1.1) * Math.PI) + 0.32 * Math.exp(-((x - 0.72) ** 2) / 0.014)) * 0.34;
    let obs = [{ x: 0.16, y: f(0.16) }, { x: 0.84, y: f(0.84) }];
    const solve = (A, b) => {
      const n = b.length, M = A.map((r, i) => [...r, b[i]]);
      for (let i = 0; i < n; i++) {
        let mr = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[mr][i])) mr = r;
        [M[i], M[mr]] = [M[mr], M[i]];
        const piv = M[i][i] || 1e-9;
        for (let j = i; j <= n; j++) M[i][j] /= piv;
        for (let r = 0; r < n; r++) if (r !== i) { const fac = M[r][i]; for (let j = i; j <= n; j++) M[r][j] -= fac * M[i][j]; }
      }
      return M.map((r) => r[n]);
    };
    const renderBO = () => {
      const P = pal();
      g.fillStyle = P.bg; g.fillRect(0, 0, W, H);
      const n = obs.length, ls = 0.12, k = (a, b) => Math.exp(-((a - b) ** 2) / (2 * ls * ls));
      const xs = Array.from({ length: 100 }, (_, i) => i / 99);
      const K = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => k(obs[i].x, obs[j].x) + (i === j ? 1e-4 : 0)));
      const alpha = solve(K, obs.map((o) => o.y - 0.5));
      const mean = [], std = [], ucb = [];
      let bestI = 0, bestU = -1e9;
      xs.forEach((x, idx) => {
        const kv = obs.map((o) => k(x, o.x));
        const mu = 0.5 + kv.reduce((s, v, i) => s + v * alpha[i], 0);
        const vv = solve(K, kv);
        const sd = Math.sqrt(Math.max(1e-5, 1 - kv.reduce((s, v, i) => s + v * vv[i], 0))) * 0.34;
        const u = mu + kappa * sd;
        mean.push(mu); std.push(sd); ucb.push(u);
        if (u > bestU) { bestU = u; bestI = idx; }
      });
      nextX = xs[bestI];
      const pad = 18, split = H * 0.68;
      const toX = (x) => pad + x * (W - pad * 2);
      const toY = (y) => 16 + (1 - Math.max(-0.1, Math.min(1.15, y))) * (split - 16);
      g.fillStyle = P.accentSoft; g.beginPath();
      xs.forEach((x, i) => (i ? g.lineTo(toX(x), toY(mean[i] + 1.8 * std[i])) : g.moveTo(toX(x), toY(mean[i] + 1.8 * std[i]))));
      for (let i = xs.length - 1; i >= 0; i--) g.lineTo(toX(xs[i]), toY(mean[i] - 1.8 * std[i]));
      g.closePath(); g.fill();
      g.save(); g.strokeStyle = P.muted; g.setLineDash([4, 4]); g.beginPath();
      xs.forEach((x, i) => (i ? g.lineTo(toX(x), toY(f(x))) : g.moveTo(toX(x), toY(f(x))))); g.stroke(); g.restore();
      g.strokeStyle = P.accent; g.lineWidth = 2.3; g.beginPath();
      xs.forEach((x, i) => (i ? g.lineTo(toX(x), toY(mean[i])) : g.moveTo(toX(x), toY(mean[i])))); g.stroke();
      const nx = toX(nextX);
      g.save(); g.strokeStyle = P.amber; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(nx, 14); g.lineTo(nx, H - 14); g.stroke(); g.restore();
      obs.forEach((o, i) => {
        g.fillStyle = i === obs.length - 1 ? P.emerald : P.accent;
        g.beginPath(); g.arc(toX(o.x), toY(o.y), 5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.stroke();
      });
      const minU = Math.min(...ucb), spanU = Math.max(1e-4, Math.max(...ucb) - minU);
      const toA = (v) => H - 14 - ((v - minU) / spanU) * (H - split - 28);
      g.strokeStyle = P.amber; g.lineWidth = 1.8; g.beginPath();
      xs.forEach((x, i) => (i ? g.lineTo(toX(x), toA(ucb[i])) : g.moveTo(toX(x), toA(ucb[i])))); g.stroke();
      met.textContent = `已采 ${obs.length} 点 · 最优 ${Math.max(...obs.map((o) => o.y)).toFixed(3)} · 建议 x=${nextX.toFixed(2)} (κ=${kappa.toFixed(1)})`;
    };
    bar.innerHTML = `<div class="widget-btns"><button class="w-btn active" id="w-bo-step">采样 +1</button><button class="w-btn" id="w-bo-rst">重置</button></div><label class="mono" style="font-size:11.5px;color:var(--ink-muted);display:flex;align-items:center;gap:6px"><span>探索 κ</span><input id="w-bo-k" type="range" min="0.4" max="4.0" step="0.1" value="2.0" style="width:90px;accent-color:var(--accent)"><span id="w-bo-kv">2.0</span></label>`;
    bar.querySelector("#w-bo-step").addEventListener("click", () => { if (obs.length < 20) { obs.push({ x: nextX, y: f(nextX) }); renderBO(); } });
    bar.querySelector("#w-bo-rst").addEventListener("click", () => { seed = (seed + 1) % 5; obs = [{ x: 0.16, y: f(0.16) }, { x: 0.84, y: f(0.84) }]; renderBO(); });
    const sl = bar.querySelector("#w-bo-k"), sv = bar.querySelector("#w-bo-kv");
    sl.addEventListener("input", () => { kappa = Number(sl.value); sv.textContent = kappa.toFixed(1); renderBO(); });
    cv.addEventListener("pointerdown", (e) => {
      if (obs.length >= 20) return;
      const r = cv.getBoundingClientRect();
      const x = Math.max(0.02, Math.min(0.98, (e.clientX - r.left - 18) / (W - 36)));
      obs.push({ x, y: f(x) });
      renderBO();
    });
    cap.textContent = "点击画布任意 x 手动采样 · 拖动 κ 看橙色峰移动";
    onResizeRedraw = renderBO;
    renderBO();
  } else if (type === "battery") {
    // Interactive Electrode Design Trade-off & Discharge Polarization Simulator (100% textbook electrochemistry)
    let compact = 2.9; // g/cm³ (typical range 2.2 - 3.6)
    let crate = 1.0;   // C-rate (0.2C - 4.0C)
    let npRatio = 1.10; // N/P ratio (0.95 - 1.25)

    // Simplified textbook NCM-Graphite equilibrium OCV(soc) from 1.0 down to 0.0
    const ocv = (soc) => {
      const s = Math.max(0.005, Math.min(0.995, soc));
      return 3.35 + 0.72 * s + 0.14 * Math.tanh((s - 0.12) * 14) - 0.09 * Math.exp(-s * 18) + 0.08 * Math.pow(s, 4);
    };

    bar.innerHTML = `
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;width:100%;" class="mono">
        <label style="font-size:11.5px;color:var(--ink-muted);display:flex;align-items:center;gap:5px;">
          <span>压实密度</span>
          <input id="wb-comp" type="range" min="2.2" max="3.6" step="0.05" value="2.9" style="width:76px;accent-color:var(--accent)">
          <span id="wb-comp-v">2.90</span>
        </label>
        <label style="font-size:11.5px;color:var(--ink-muted);display:flex;align-items:center;gap:5px;">
          <span>倍率</span>
          <input id="wb-cr" type="range" min="0.2" max="4.0" step="0.1" value="1.0" style="width:76px;accent-color:var(--accent)">
          <span id="wb-cr-v">1.0C</span>
        </label>
        <label style="font-size:11.5px;color:var(--ink-muted);display:flex;align-items:center;gap:5px;">
          <span>N/P比</span>
          <input id="wb-np" type="range" min="0.95" max="1.25" step="0.01" value="1.10" style="width:76px;accent-color:var(--accent)">
          <span id="wb-np-v">1.10</span>
        </label>
      </div>
    `;

    const renderBat = () => {
      const P = pal();
      g.fillStyle = P.bg;
      g.fillRect(0, 0, W, H);

      // Physics model: higher compaction -> lower porosity -> higher tortuosity -> higher ionic resistance & polarization
      const porosity = Math.max(0.14, Math.min(0.46, 0.76 - compact * 0.165));
      const tortuosity = Math.pow(porosity, -0.5); // Bruggeman
      const rOhmic = 0.045 + 0.032 * Math.pow(tortuosity, 1.8); // effective normalized impedance (V per C)
      const volEnergy = Math.round(520 * (compact / 2.9) * (1.10 / Math.max(1.0, npRatio)));
      const platingMargin = (npRatio - 1.0) - (crate * 0.022) - Math.max(0, (compact - 3.0) * 0.07);
      const platingRisk = platingMargin < 0 ? "高危析锂" : platingMargin < 0.045 ? "临界预警" : "安全裕度足";
      const riskColor = platingMargin < 0 ? "#e11d48" : platingMargin < 0.045 ? "#d97706" : P.emerald;

      const padL = 42, padR = 18, padT = 22, padB = 28;
      const pw = W - padL - padR;
      const ph = H - padT - padB;
      const vMin = 2.75, vMax = 4.30;
      const toX = (dod) => padL + dod * pw;
      const toY = (v) => padT + ((vMax - v) / (vMax - vMin)) * ph;

      // Grid & axes
      g.strokeStyle = P.dark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.08)";
      g.lineWidth = 1;
      for (const v of [3.0, 3.4, 3.8, 4.2]) {
        const py = toY(v);
        g.beginPath(); g.moveTo(padL, py); g.lineTo(W - padR, py); g.stroke();
        g.fillStyle = P.muted; g.font = '10px "JetBrains Mono", monospace'; g.textAlign = "right";
        g.fillText(`${v.toFixed(1)}V`, padL - 6, py + 3);
      }
      // Cutoff line 2.85V
      g.save();
      g.strokeStyle = "#e11d48";
      g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(padL, toY(2.85)); g.lineTo(W - padR, toY(2.85)); g.stroke();
      g.restore();

      // 0.1C OCV Reference Curve (dashed)
      g.save();
      g.strokeStyle = P.muted;
      g.setLineDash([4, 4]);
      g.lineWidth = 1.6;
      g.beginPath();
      for (let i = 0; i <= 100; i++) {
        const dod = i / 100;
        const py = toY(ocv(1 - dod));
        i ? g.lineTo(toX(dod), py) : g.moveTo(toX(dod), py);
      }
      g.stroke();
      g.restore();

      // Loaded Discharge Curve under (compact, crate)
      let usableDod = 1.0;
      g.strokeStyle = P.accent;
      g.lineWidth = 2.6;
      g.beginPath();
      let started = false;
      for (let i = 0; i <= 100; i++) {
        const dod = i / 100;
        const soc = 1 - dod;
        // Diffusion overpotential rises steeply at low SOC and high compaction/C-rate
        const diffDrop = crate * (0.018 / Math.max(0.08, porosity)) * Math.pow(dod, 3.2);
        const vTerm = ocv(soc) - crate * rOhmic - diffDrop;
        if (vTerm < 2.85) {
          usableDod = dod;
          break;
        }
        const px = toX(dod), py = toY(vTerm);
        if (!started) { g.moveTo(px, py); started = true; }
        else g.lineTo(px, py);
      }
      g.stroke();

      // Vertical marker for usable capacity cutoff
      if (usableDod < 0.995) {
        g.save();
        g.strokeStyle = P.amber;
        g.setLineDash([3, 3]);
        g.beginPath(); g.moveTo(toX(usableDod), padT); g.lineTo(toX(usableDod), H - padB); g.stroke();
        g.restore();
      }

      // Legend & Status Pill inside Canvas
      g.fillStyle = P.muted;
      g.font = '600 10px "JetBrains Mono", monospace';
      g.textAlign = "left";
      g.fillText("虚线=0.1C开路电压  蓝线=实际放电曲线  红虚线=截止电压", padL, 13);
      g.textAlign = "center";
      g.fillText("放电深度 DoD (0% → 100%)", padL + pw / 2, H - 8);

      // Risk Badge top-right
      g.fillStyle = riskColor;
      g.font = '700 11px "JetBrains Mono", monospace';
      g.textAlign = "right";
      g.fillText(`快充析锂评估: ${platingRisk}`, W - padR, padT + 14);

      met.textContent = `孔隙率 ${(porosity * 100).toFixed(0)}% · 体积能量 ~${volEnergy} Wh/L · 可放容量 ${(usableDod * 100).toFixed(0)}% · ${platingRisk}`;
    };

    const cSl = bar.querySelector("#wb-comp"), cV = bar.querySelector("#wb-comp-v");
    const rSl = bar.querySelector("#wb-cr"), rV = bar.querySelector("#wb-cr-v");
    const nSl = bar.querySelector("#wb-np"), nV = bar.querySelector("#wb-np-v");
    cSl.addEventListener("input", () => { compact = Number(cSl.value); cV.textContent = compact.toFixed(2); renderBat(); });
    rSl.addEventListener("input", () => { crate = Number(rSl.value); rV.textContent = `${crate.toFixed(1)}C`; renderBat(); });
    nSl.addEventListener("input", () => { npRatio = Number(nSl.value); nV.textContent = npRatio.toFixed(2); renderBat(); });
    cap.textContent = "试着把压实拉高到 3.5 + 倍率拉到 3C，看极化掉压与析锂预警";
    onResizeRedraw = renderBat;
    renderBat();
  } else if (type === "rocking_chair") {
    let mode = "charge";
    let soc = 40;
    let phase = 0;
    const rawOcv = (x) => 3.05 + 0.88 * x + 0.16 * Math.tanh((x - 0.15) * 7) + 0.09 * x * x;
    const ocv0 = rawOcv(0), ocv1 = rawOcv(1);
    const getOcv = (sPct) => {
      const s = Math.max(0, Math.min(1, sPct / 100));
      return 3.05 + ((rawOcv(s) - ocv0) / (ocv1 - ocv0)) * (4.18 - 3.05);
    };

    bar.innerHTML = `
      <div class="widget-btns">
        <button class="w-btn active" data-rc="charge">⚡ 充电 (Charge)</button>
        <button class="w-btn" data-rc="discharge">🔋 放电 (Discharge)</button>
      </div>
      <label class="mono" style="font-size:11.5px;color:var(--ink-muted);display:flex;align-items:center;gap:6px;">
        <span>SOC 荷电状态</span>
        <input id="wrc-soc" type="range" min="0" max="100" step="1" value="40" style="width:110px;accent-color:var(--accent)">
        <span id="wrc-soc-v">40%</span>
      </label>
    `;

    const drawArrow = (x1, y1, x2, y2, color) => {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      g.strokeStyle = color;
      g.fillStyle = color;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      g.beginPath();
      g.moveTo(x2, y2);
      g.lineTo(x2 - 7 * Math.cos(ang - 0.45), y2 - 7 * Math.sin(ang - 0.45));
      g.lineTo(x2 - 7 * Math.cos(ang + 0.45), y2 - 7 * Math.sin(ang + 0.45));
      g.closePath();
      g.fill();
    };

    const renderRC = () => {
      const P = pal();
      g.fillStyle = P.bg;
      g.fillRect(0, 0, W, H);

      const sFrac = soc / 100;
      const isCharge = mode === "charge";
      const canMove = isCharge ? soc < 100 : soc > 0;
      if (!reducedMotion && canMove) phase = (phase + 0.018) % 1;

      const padX = Math.max(20, W * 0.06);
      const cellTop = 76;
      const cellH = H - cellTop - 22;
      const cellW = W - padX * 2;
      const catX = padX;
      const catW = cellW * 0.30;
      const sepX = catX + catW;
      const sepW = cellW * 0.40;
      const anoX = sepX + sepW;
      const anoW = cellW * 0.30;

      // Top external circuit wire
      const wireY = 30;
      const catMidX = catX + catW * 0.5;
      const anoMidX = anoX + anoW * 0.5;
      g.strokeStyle = P.border;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(catMidX, cellTop);
      g.lineTo(catMidX, wireY);
      g.lineTo(anoMidX, wireY);
      g.lineTo(anoMidX, cellTop);
      g.stroke();

      // Load / Charger node in center of top wire
      const midX = (catMidX + anoMidX) / 2;
      g.fillStyle = P.surface;
      g.strokeStyle = isCharge ? P.accent : P.amber;
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(midX - 46, wireY - 14, 92, 28, 14);
      g.fill();
      g.stroke();
      g.fillStyle = isCharge ? P.accent : P.amber;
      g.font = '700 11px "JetBrains Mono", monospace';
      g.textAlign = "center";
      g.fillText(isCharge ? "⚡ 外部充电器" : (soc > 5 ? "💡 负载做功" : "💡 负载(耗尽)"), midX, wireY + 4);

      // Moving electrons e- along external circuit
      const eCount = 5;
      for (let i = 0; i < eCount; i++) {
        const t = (i / eCount + (isCharge ? phase : 1 - phase)) % 1;
        const ex = catMidX + t * (anoMidX - catMidX);
        if (Math.abs(ex - midX) < 50) continue;
        g.fillStyle = P.amber;
        g.beginPath();
        g.arc(ex, wireY, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#0b1220";
        g.font = '700 9px "JetBrains Mono", monospace';
        g.fillText("e⁻", ex, wireY + 3);
      }
      // Electron direction hint on top wire
      drawArrow(isCharge ? midX - 88 : midX - 64, wireY - 18, isCharge ? midX - 64 : midX - 88, wireY - 18, P.amber);
      g.fillStyle = P.amber;
      g.font = '600 10px "JetBrains Mono", monospace';
      g.fillText(isCharge ? "e⁻ 外电路 →" : "← e⁻ 外电路", midX - 76, wireY - 22);

      // Top-right live OCV & Anode lithiation readout
      const vOcv = getOcv(soc);
      g.fillStyle = P.ink;
      g.font = '700 11.5px "JetBrains Mono", monospace';
      g.textAlign = "right";
      g.fillText(`OCV ${vOcv.toFixed(2)}V · 负极嵌锂 ${soc}%`, W - padX, 20);

      // Cathode box (left)
      g.fillStyle = P.dark ? "rgba(96,165,250,0.09)" : "rgba(37,99,235,0.07)";
      g.strokeStyle = P.accent;
      g.lineWidth = 1.6;
      g.beginPath();
      g.roundRect(catX, cellTop, catW, cellH, 10);
      g.fill();
      g.stroke();

      // Electrolyte + Separator (middle)
      g.fillStyle = P.dark ? "rgba(52,211,153,0.05)" : "rgba(5,150,105,0.04)";
      g.fillRect(sepX, cellTop, sepW, cellH);
      const sepMid = sepX + sepW / 2;
      g.save();
      g.strokeStyle = P.muted;
      g.setLineDash([5, 4]);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(sepMid, cellTop + 8);
      g.lineTo(sepMid, cellTop + cellH - 8);
      g.stroke();
      g.restore();

      // Anode Graphite box (right) - subtle gold tint at high lithiation
      const goldAlpha = 0.05 + 0.16 * sFrac;
      g.fillStyle = `rgba(217,119,6,${goldAlpha})`;
      g.strokeStyle = sFrac > 0.65 ? P.amber : P.emerald;
      g.lineWidth = 1.6;
      g.beginPath();
      g.roundRect(anoX, cellTop, anoW, cellH, 10);
      g.fill();
      g.stroke();

      // Lattice layers inside Cathode & Anode + stored Li+ ions
      const rows = 5, cols = 3;
      const catFillCount = Math.round((1 - sFrac) * rows * cols);
      const anoFillCount = Math.round(sFrac * rows * cols);

      for (let r = 0; r < rows; r++) {
        const ly = cellTop + 34 + (r * (cellH - 54)) / (rows - 1);
        g.strokeStyle = P.dark ? "rgba(148,163,184,0.28)" : "rgba(15,23,42,0.18)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(catX + 10, ly);
        g.lineTo(catX + catW - 10, ly);
        g.moveTo(anoX + 10, ly);
        g.lineTo(anoX + anoW - 10, ly);
        g.stroke();
      }

      const drawIon = (x, y, glow) => {
        if (glow) {
          g.fillStyle = P.dark ? "rgba(52,211,153,0.26)" : "rgba(37,99,235,0.20)";
          g.beginPath();
          g.arc(x, y, 10, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = P.emerald;
        g.beginPath();
        g.arc(x, y, 6.2, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = "#ffffff";
        g.font = '700 7.5px "JetBrains Mono", monospace';
        g.textAlign = "center";
        g.fillText("Li⁺", x, y + 2.6);
      };

      for (let i = 0; i < rows * cols; i++) {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const ly = cellTop + 34 + (r * (cellH - 54)) / (rows - 1);
        const cx = catX + 20 + (c * (catW - 40)) / (cols - 1);
        const ax = anoX + 20 + (c * (anoW - 40)) / (cols - 1);
        if (i < catFillCount) drawIon(cx, ly - 7, false);
        if (i < anoFillCount) drawIon(ax, ly - 7, false);
      }

      // Drifting Li+ ions across electrolyte & separator
      if (canMove) {
        for (let k = 0; k < 4; k++) {
          const frac = (k / 4 + (isCharge ? phase : 1 - phase)) % 1;
          const ix = sepX + 14 + frac * (sepW - 28);
          const iy = cellTop + 44 + ((k * 37) % Math.max(40, cellH - 76)) + Math.sin((frac + k) * Math.PI * 2) * 5;
          drawIon(ix, iy, true);
        }
      }

      // Internal flow arrow & labels
      const arrY = cellTop + cellH - 18;
      drawArrow(isCharge ? sepMid - 34 : sepMid + 34, arrY, isCharge ? sepMid + 34 : sepMid - 34, arrY, P.emerald);
      g.fillStyle = P.ink;
      g.font = `700 ${W < 400 ? 10 : 11}px "JetBrains Mono", monospace`;
      g.textAlign = "center";
      g.fillText(W < 400 ? "正极晶格" : "正极层状晶格", catX + catW / 2, cellTop + 17);
      g.fillText(W < 400 ? "负极石墨" : "负极石墨层", anoX + anoW / 2, cellTop + 17);
      g.fillStyle = P.muted;
      g.font = `600 ${W < 400 ? 9 : 10}px "JetBrains Mono", monospace`;
      g.fillText(W < 400 ? "隔膜(只过Li⁺)" : "隔膜：只过 Li⁺ 不过 e⁻", sepMid, cellTop + 17);
      if (!canMove) {
        g.fillStyle = P.amber;
        g.fillText(isCharge ? "已满充 100%" : "已放空 0%", sepMid, cellTop + cellH / 2);
      }

      met.textContent = `${isCharge ? "⚡ 充电态" : "🔋 放电态"} · SOC ${soc}% · OCV ${vOcv.toFixed(2)}V · ${isCharge ? "Li⁺ 内走正→负，e⁻ 外走正→负" : "Li⁺ 内走负→正，e⁻ 外走负→正"}`;
    };

    bar.querySelectorAll("[data-rc]").forEach((b) =>
      b.addEventListener("click", () => {
        mode = b.dataset.rc;
        bar.querySelectorAll("[data-rc]").forEach((x) => x.classList.toggle("active", x === b));
        renderRC();
      })
    );
    const socSl = bar.querySelector("#wrc-soc"), socV = bar.querySelector("#wrc-soc-v");
    socSl.addEventListener("input", () => {
      soc = Number(socSl.value);
      socV.textContent = `${soc}%`;
      renderRC();
    });
    cap.textContent = "切换充放电或拖动 SOC，观察内部 Li⁺ 与外电路 e⁻ 的同步摇椅迁移";
    onResizeRedraw = renderRC;
    if (reducedMotion) {
      renderRC();
    } else {
      const loop = () => {
        renderRC();
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }
  } else if (type === "chem_compare") {
    let dvMv = 12;
    let soc0 = 50;

    const ocvNcm = (s) => 3.35 + 0.85 * s + 0.08 * Math.tanh((s - 0.14) * 10) - 0.12 * Math.exp(-s * 18) + 0.06 * s * s;
    const ocvLfp = (s) => 3.27 + 0.045 * s - 0.34 * Math.exp(-s * 24) + 0.36 * Math.exp(-(1 - s) * 26);

    const findBlindZone = (fn, sCenter, dv) => {
      const v0 = fn(sCenter);
      let sMin = sCenter, sMax = sCenter;
      for (let i = 0; i <= 1000; i++) {
        const s = i / 1000;
        if (Math.abs(fn(s) - v0) <= dv) {
          if (s < sMin) sMin = s;
          if (s > sMax) sMax = s;
        }
      }
      return { v0, sMin, sMax, halfPct: ((sMax - sMin) * 100) / 2 };
    };

    bar.innerHTML = `
      <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;width:100%;" class="mono">
        <label style="font-size:11.5px;color:var(--ink-muted);display:flex;align-items:center;gap:6px;">
          <span>电压采样误差 ±ΔV</span>
          <input id="wcc-dv" type="range" min="5" max="30" step="1" value="12" style="width:92px;accent-color:var(--accent)">
          <span id="wcc-dv-v">±12 mV</span>
        </label>
        <label style="font-size:11.5px;color:var(--ink-muted);display:flex;align-items:center;gap:6px;">
          <span>当前真值 SOC</span>
          <input id="wcc-soc" type="range" min="15" max="85" step="1" value="50" style="width:92px;accent-color:var(--accent)">
          <span id="wcc-soc-v">50%</span>
        </label>
      </div>
    `;

    const renderCC = () => {
      const P = pal();
      g.fillStyle = P.bg;
      g.fillRect(0, 0, W, H);

      const dv = dvMv / 1000;
      const s0 = soc0 / 100;
      const zNcm = findBlindZone(ocvNcm, s0, dv);
      const zLfp = findBlindZone(ocvLfp, s0, dv);

      const padL = 44, padR = 18, padT = 24, padB = 42;
      const pw = W - padL - padR;
      const ph = H - padT - padB;
      const vMin = 2.8, vMax = 4.3;
      const toX = (s) => padL + s * pw;
      const toY = (v) => padT + ((vMax - v) / (vMax - vMin)) * ph;

      // Grid
      g.strokeStyle = P.grid;
      g.lineWidth = 1;
      for (const v of [3.0, 3.3, 3.6, 3.9, 4.2]) {
        const py = toY(v);
        g.beginPath(); g.moveTo(padL, py); g.lineTo(W - padR, py); g.stroke();
        g.fillStyle = P.muted;
        g.font = '10px "JetBrains Mono", monospace';
        g.textAlign = "right";
        g.fillText(`${v.toFixed(1)}V`, padL - 6, py + 3);
      }
      for (const p of [0, 20, 40, 60, 80, 100]) {
        const px = toX(p / 100);
        g.beginPath(); g.moveTo(px, padT); g.lineTo(px, padT + ph); g.stroke();
      }

      // Voltage error horizontal bands
      g.fillStyle = P.dark ? "rgba(96,165,250,0.16)" : "rgba(37,99,235,0.12)";
      g.fillRect(padL, toY(zNcm.v0 + dv), pw, toY(zNcm.v0 - dv) - toY(zNcm.v0 + dv));
      g.fillStyle = P.dark ? "rgba(52,211,153,0.18)" : "rgba(5,150,105,0.14)";
      g.fillRect(padL, toY(zLfp.v0 + dv), pw, toY(zLfp.v0 - dv) - toY(zLfp.v0 + dv));

      // Shaded blind zones projected to SOC axis
      const lfpX1 = toX(zLfp.sMin), lfpX2 = toX(zLfp.sMax);
      const ncmX1 = toX(zNcm.sMin), ncmX2 = toX(zNcm.sMax);
      g.fillStyle = P.dark ? "rgba(52,211,153,0.22)" : "rgba(5,150,105,0.18)";
      g.fillRect(lfpX1, toY(zLfp.v0 + dv), Math.max(2, lfpX2 - lfpX1), padT + ph - toY(zLfp.v0 + dv));
      g.fillStyle = P.dark ? "rgba(96,165,250,0.22)" : "rgba(37,99,235,0.18)";
      g.fillRect(ncmX1, toY(zNcm.v0 + dv), Math.max(2, ncmX2 - ncmX1), padT + ph - toY(zNcm.v0 + dv));

      // Draw OCV curves
      const drawCurve = (fn, color) => {
        g.strokeStyle = color;
        g.lineWidth = 2.6;
        g.beginPath();
        for (let i = 0; i <= 120; i++) {
          const s = i / 120;
          const px = toX(s), py = toY(fn(s));
          i ? g.lineTo(px, py) : g.moveTo(px, py);
        }
        g.stroke();
      };
      drawCurve(ocvNcm, P.accent);
      drawCurve(ocvLfp, P.emerald);

      // Selected SOC vertical line & dots
      const sx = toX(s0);
      g.save();
      g.strokeStyle = P.amber;
      g.setLineDash([4, 3]);
      g.beginPath(); g.moveTo(sx, padT); g.lineTo(sx, padT + ph); g.stroke();
      g.restore();

      for (const [val, col] of [[zNcm.v0, P.accent], [zLfp.v0, P.emerald]]) {
        g.fillStyle = col;
        g.beginPath(); g.arc(sx, toY(val), 4.8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.stroke();
      }

      // Bottom blind-zone comparison bars
      const barY1 = padT + ph + 7;
      const barY2 = padT + ph + 18;
      g.fillStyle = P.emerald;
      g.fillRect(lfpX1, barY1, Math.max(3, lfpX2 - lfpX1), 6);
      g.fillStyle = P.accent;
      g.fillRect(ncmX1, barY2, Math.max(3, ncmX2 - ncmX1), 6);

      g.font = '700 10px "JetBrains Mono", monospace';
      g.textAlign = "left";
      g.fillStyle = P.emerald;
      g.fillText(`LFP盲区 ±${zLfp.halfPct.toFixed(1)}%`, Math.min(W - padR - 92, lfpX2 + 5), barY1 + 6);
      g.fillStyle = P.accent;
      g.fillText(`NCM ±${zNcm.halfPct.toFixed(1)}%`, Math.min(W - padR - 72, ncmX2 + 5), barY2 + 6);

      // Legend & X-axis label
      g.fillStyle = P.accent;
      g.fillText("━━ NCM811 (斜坡)", padL, 14);
      g.fillStyle = P.emerald;
      g.fillText("━━ LFP (3.3V 平坦平台)", padL + 118, 14);
      g.fillStyle = P.muted;
      g.textAlign = "center";
      g.fillText("SOC 0% → 100%", padL + pw / 2, H - 5);

      met.textContent = `±${dvMv} mV 误差下：LFP 估算盲区 ±${zLfp.halfPct.toFixed(1)}% SOC vs NCM811 仅 ±${zNcm.halfPct.toFixed(1)}% SOC`;
    };

    const dvSl = bar.querySelector("#wcc-dv"), dvV = bar.querySelector("#wcc-dv-v");
    const socSl = bar.querySelector("#wcc-soc"), socV = bar.querySelector("#wcc-soc-v");
    dvSl.addEventListener("input", () => { dvMv = Number(dvSl.value); dvV.textContent = `±${dvMv} mV`; renderCC(); });
    socSl.addEventListener("input", () => { soc0 = Number(socSl.value); socV.textContent = `${soc0}%`; renderCC(); });
    cap.textContent = "LFP 平台区极平坦，微小电压误差会被放大成巨大 SOC 盲区";
    onResizeRedraw = renderCC;
    renderCC();
  } else if (type === "bat_dcir") {
    let crate = 2.0;
    let dcir = 1.2;
    let cePct = 99.95;

    bar.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;width:100%;" class="mono">
        <label style="font-size:11px;color:var(--ink-muted);display:flex;align-items:center;gap:4px;">
          <span>倍率</span>
          <input id="wdc-cr" type="range" min="0.2" max="5.0" step="0.2" value="2.0" style="width:72px;accent-color:var(--accent)">
          <span id="wdc-cr-v">2.0C</span>
        </label>
        <label style="font-size:11px;color:var(--ink-muted);display:flex;align-items:center;gap:4px;">
          <span>内阻 DCIR</span>
          <input id="wdc-r" type="range" min="0.5" max="3.0" step="0.1" value="1.2" style="width:72px;accent-color:var(--accent)">
          <span id="wdc-r-v">1.2mΩ</span>
        </label>
        <label style="font-size:11px;color:var(--ink-muted);display:flex;align-items:center;gap:4px;">
          <span>库仑效率 CE</span>
          <input id="wdc-ce" type="range" min="99.80" max="99.99" step="0.01" value="99.95" style="width:78px;accent-color:var(--accent)">
          <span id="wdc-ce-v">99.95%</span>
        </label>
      </div>
    `;

    const renderDC = () => {
      const P = pal();
      g.fillStyle = P.bg;
      g.fillRect(0, 0, W, H);

      const I = 100 * crate;
      const rOhm = dcir * 1e-3;
      const dV = I * rOhm;
      const vTerm = Math.max(0, 3.2 - dV);
      const pHeat = I * I * rOhm;
      const heatMult = crate * crate;
      const ce = cePct / 100;
      const n80 = Math.log(0.8) / Math.log(ce);

      const splitX = Math.round(W * 0.44);
      g.strokeStyle = P.grid;
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(splitX, 14); g.lineTo(splitX, H - 14); g.stroke();

      // LEFT PANEL: Polarization ΔV & Joule Heat I²R
      const lx = 16, lw = splitX - 30;
      g.fillStyle = P.ink;
      g.font = '700 11px "JetBrains Mono", monospace';
      g.textAlign = "left";
      g.fillText("100Ah/3.2V 极化压降 ΔV=I·R", lx, 24);

      const vBarY = 36, vBarH = 26;
      const vMaxScale = 3.4;
      const termW = Math.max(4, (vTerm / vMaxScale) * lw);
      const dropW = Math.max(2, (dV / vMaxScale) * lw);
      g.fillStyle = P.grid;
      g.beginPath(); g.roundRect(lx, vBarY, lw, vBarH, 6); g.fill();
      g.fillStyle = P.accent;
      g.beginPath(); g.roundRect(lx, vBarY, termW, vBarH, 6); g.fill();
      g.fillStyle = P.rose;
      g.fillRect(lx + termW, vBarY, Math.min(lw - termW, dropW), vBarH);

      g.fillStyle = P.ink;
      g.font = '600 10.5px "JetBrains Mono", monospace';
      g.fillText(`端电压 ${vTerm.toFixed(2)}V  (压降 -${Math.round(dV * 1000)}mV)`, lx, vBarY + 42);

      // Joule Heat gauge
      const hTitleY = 114;
      g.fillStyle = P.ink;
      g.font = '700 11px "JetBrains Mono", monospace';
      g.fillText("焦耳热功率 P = I²·R", lx, hTitleY);

      const heatColor = heatMult >= 9 ? P.rose : heatMult >= 3 ? P.amber : P.emerald;
      const hBarY = 126, hBarH = 26;
      const hFrac = Math.min(1, pHeat / 250);
      g.fillStyle = P.grid;
      g.beginPath(); g.roundRect(lx, hBarY, lw, hBarH, 6); g.fill();
      g.fillStyle = heatColor;
      g.beginPath(); g.roundRect(lx, hBarY, Math.max(6, hFrac * lw), hBarH, 6); g.fill();

      g.fillStyle = P.ink;
      g.font = '600 11px "JetBrains Mono", monospace';
      g.fillText(`P_heat = ${pHeat.toFixed(1)} W`, lx, hBarY + 44);

      g.fillStyle = heatColor;
      g.font = '700 13px "JetBrains Mono", monospace';
      g.fillText(`相对 1C 发热倍数 = C² = ${heatMult.toFixed(1)}×`, lx, hBarY + 68);

      g.fillStyle = P.muted;
      g.font = '10px "JetBrains Mono", monospace';
      g.fillText(`电流 I = ${Math.round(I)} A`, lx, H - 14);

      // RIGHT PANEL: SOH(N) = CE^N (0..2000 cycles)
      const rx = splitX + 42, rR = W - 16, rT = 28, rB = H - 30;
      const rw = rR - rx, rh = rB - rT;
      const toX = (n) => rx + (n / 2000) * rw;
      const toY = (soh) => rT + ((100 - soh) / 50) * rh;

      g.fillStyle = P.ink;
      g.font = '700 11px "JetBrains Mono", monospace';
      g.textAlign = "left";
      g.fillText("复利衰减 SOH(N) = CE^N", rx, 17);

      g.strokeStyle = P.grid;
      g.lineWidth = 1;
      for (const s of [60, 70, 80, 90, 100]) {
        const py = toY(s);
        g.beginPath(); g.moveTo(rx, py); g.lineTo(rR, py); g.stroke();
        g.fillStyle = P.muted;
        g.font = '9.5px "JetBrains Mono", monospace';
        g.textAlign = "right";
        g.fillText(`${s}%`, rx - 5, py + 3);
      }

      // 80% EOL dashed line
      g.save();
      g.strokeStyle = P.rose;
      g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(rx, toY(80)); g.lineTo(rR, toY(80)); g.stroke();
      g.restore();

      // CE^N curve
      g.strokeStyle = P.accent;
      g.lineWidth = 2.4;
      g.beginPath();
      for (let i = 0; i <= 100; i++) {
        const n = (i / 100) * 2000;
        const soh = Math.max(50, 100 * Math.pow(ce, n));
        const px = toX(n), py = toY(soh);
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.stroke();

      // Intersection dot at N_80%
      if (n80 <= 2000) {
        const nx = toX(n80), ny = toY(80);
        g.save();
        g.strokeStyle = P.amber;
        g.setLineDash([3, 3]);
        g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx, rB); g.stroke();
        g.restore();
        g.fillStyle = P.rose;
        g.beginPath(); g.arc(nx, ny, 5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = P.rose;
        g.font = '700 10.5px "JetBrains Mono", monospace';
        g.textAlign = nx > rx + rw * 0.68 ? "right" : "left";
        g.fillText(`N_80% = ${Math.round(n80)} 圈`, nx + (nx > rx + rw * 0.68 ? -8 : 8), ny - 8);
      } else {
        g.fillStyle = P.emerald;
        g.font = '700 10.5px "JetBrains Mono", monospace';
        g.textAlign = "right";
        g.fillText(`N_80% = ${Math.round(n80)} 圈`, rR - 4, toY(80) - 8);
      }

      g.fillStyle = P.muted;
      g.font = '9.5px "JetBrains Mono", monospace';
      g.textAlign = "center";
      g.fillText("循环圈数 N (0 → 2000)", rx + rw / 2, H - 8);

      met.textContent = `I=${Math.round(I)}A · ΔV=${Math.round(dV * 1000)}mV · 发热=${pHeat.toFixed(1)}W (${heatMult.toFixed(1)}×) ｜ N_80% = ${Math.round(n80)} 圈`;
    };

    const crSl = bar.querySelector("#wdc-cr"), crV = bar.querySelector("#wdc-cr-v");
    const rSl = bar.querySelector("#wdc-r"), rV = bar.querySelector("#wdc-r-v");
    const ceSl = bar.querySelector("#wdc-ce"), ceV = bar.querySelector("#wdc-ce-v");
    crSl.addEventListener("input", () => { crate = Number(crSl.value); crV.textContent = `${crate.toFixed(1)}C`; renderDC(); });
    rSl.addEventListener("input", () => { dcir = Number(rSl.value); rV.textContent = `${dcir.toFixed(1)}mΩ`; renderDC(); });
    ceSl.addEventListener("input", () => { cePct = Number(ceSl.value); ceV.textContent = `${cePct.toFixed(2)}%`; renderDC(); });
    cap.textContent = "100Ah/3.2V 电芯：电流翻倍发热变 4 倍；CE 差 0.05% 寿命差数倍";
    onResizeRedraw = renderDC;
    renderDC();
  } else if (type === "bat_aging") {
    let temp = 25;
    let crate = 1.0;
    let upperSoc = 100;

    const evalAging = (T, cr, uSoc) => {
      const arrh = Math.exp(0.028 * (T - 25));
      const socFac = 0.85 + 0.015 * Math.max(0, uSoc - 80) + (uSoc >= 95 ? 0.10 : 0);
      const rateSei = 1 + 0.10 * Math.max(0, cr - 1.0);
      const lowTempFac = T < 16 ? Math.pow((18 - T) / 9, 1.35) : 0.2 * Math.exp(-(T - 16) / 8);
      const uSocStress = 0.8 + 0.02 * Math.max(0, uSoc - 80);
      const platingIdx = lowTempFac * Math.pow(cr, 1.4) * uSocStress;
      const hasKnee = platingIdx > 1.15;
      const nKnee = hasKnee ? Math.max(120, Math.round(1150 / Math.pow(platingIdx, 0.85))) : Infinity;

      const sohAt = (n) => {
        const sei = 0.45 * arrh * socFac * rateSei * Math.sqrt(n);
        const cliff = n > nKnee ? 1.8 * (platingIdx - 0.9) * (Math.exp((n - nKnee) / 220) - 1) : 0;
        return Math.max(40, 100 - sei - cliff);
      };

      let n80 = null;
      for (let n = 0; n <= 1500; n += 5) {
        if (sohAt(n) <= 80) { n80 = n; break; }
      }
      return { sohAt, hasKnee: hasKnee && nKnee < 1460, nKnee, n80 };
    };

    bar.innerHTML = `
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;width:100%;" class="mono">
        <label style="font-size:11px;color:var(--ink-muted);display:flex;align-items:center;gap:4px;">
          <span>温度 T</span>
          <input id="wba-t" type="range" min="0" max="55" step="1" value="25" style="width:72px;accent-color:var(--accent)">
          <span id="wba-t-v">25°C</span>
        </label>
        <label style="font-size:11px;color:var(--ink-muted);display:flex;align-items:center;gap:4px;">
          <span>充电倍率</span>
          <input id="wba-cr" type="range" min="0.5" max="3.0" step="0.1" value="1.0" style="width:72px;accent-color:var(--accent)">
          <span id="wba-cr-v">1.0C</span>
        </label>
        <label style="font-size:11px;color:var(--ink-muted);display:flex;align-items:center;gap:4px;">
          <span>上限 SOC</span>
          <input id="wba-soc" type="range" min="80" max="100" step="5" value="100" style="width:68px;accent-color:var(--accent)">
          <span id="wba-soc-v">100%</span>
        </label>
      </div>
    `;

    const renderBA = () => {
      const P = pal();
      g.fillStyle = P.bg;
      g.fillRect(0, 0, W, H);

      const ref = evalAging(25, 1.0, 90);
      const cur = evalAging(temp, crate, upperSoc);

      const padL = 44, padR = 18, padT = 24, padB = 30;
      const pw = W - padL - padR;
      const ph = H - padT - padB;
      const toX = (n) => padL + (n / 1500) * pw;
      const toY = (soh) => padT + ((100 - Math.max(50, Math.min(100, soh))) / 50) * ph;

      // Grid
      g.strokeStyle = P.grid;
      g.lineWidth = 1;
      for (const s of [50, 60, 70, 80, 90, 100]) {
        const py = toY(s);
        g.beginPath(); g.moveTo(padL, py); g.lineTo(W - padR, py); g.stroke();
        g.fillStyle = P.muted;
        g.font = '10px "JetBrains Mono", monospace';
        g.textAlign = "right";
        g.fillText(`${s}%`, padL - 6, py + 3);
      }

      // 80% EOL line
      g.save();
      g.strokeStyle = P.rose;
      g.setLineDash([4, 4]);
      g.beginPath(); g.moveTo(padL, toY(80)); g.lineTo(W - padR, toY(80)); g.stroke();
      g.restore();

      // Reference curve (25°C / 1C / 90% SOC)
      g.save();
      g.strokeStyle = P.muted;
      g.setLineDash([5, 4]);
      g.lineWidth = 1.8;
      g.beginPath();
      for (let i = 0; i <= 150; i++) {
        const n = i * 10;
        const px = toX(n), py = toY(ref.sohAt(n));
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.stroke();
      g.restore();

      // Current condition curve
      const curveColor = cur.hasKnee ? P.rose : temp >= 40 ? P.amber : P.accent;
      g.strokeStyle = curveColor;
      g.lineWidth = 2.8;
      g.beginPath();
      let started = false;
      for (let i = 0; i <= 150; i++) {
        const n = i * 10;
        const sVal = cur.sohAt(n);
        if (sVal < 50 && started) {
          g.lineTo(toX(n), toY(50));
          break;
        }
        const px = toX(n), py = toY(sVal);
        if (!started) { g.moveTo(px, py); started = true; }
        else g.lineTo(px, py);
      }
      g.stroke();

      // Knee point marker
      if (cur.hasKnee) {
        const kx = toX(cur.nKnee);
        const ky = toY(cur.sohAt(cur.nKnee));
        g.fillStyle = P.rose;
        g.beginPath(); g.arc(kx, ky, 6, 0, Math.PI * 2); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = 1.8; g.stroke();
        g.font = '700 10.5px "JetBrains Mono", monospace';
        g.textAlign = cur.nKnee > 1050 ? "right" : "left";
        g.fillText(`拐点 Knee (${cur.nKnee}圈)`, kx + (cur.nKnee > 1050 ? -10 : 10), ky - 8);
      }

      // Legend & axes
      g.fillStyle = P.muted;
      g.font = '600 10px "JetBrains Mono", monospace';
      g.textAlign = "left";
      g.fillText("虚线=25°C/1C/90% 温和基准   红虚线=80% EOL", padL, 14);
      g.textAlign = "center";
      g.fillText("循环圈数 N (0 → 1500)", padL + pw / 2, H - 8);

      const mech = cur.hasKnee ? "⚠️ 低温快充析锂跳水" : temp >= 40 ? "高温 SEI 加速" : "温和 SEI";
      const n80Str = cur.n80 !== null ? `~${cur.n80} 圈` : ">1500 圈";
      met.textContent = `预估 80% 寿命 ${n80Str} · 主导机理：${mech}`;
    };

    const tSl = bar.querySelector("#wba-t"), tV = bar.querySelector("#wba-t-v");
    const crSl = bar.querySelector("#wba-cr"), crV = bar.querySelector("#wba-cr-v");
    const socSl = bar.querySelector("#wba-soc"), socV = bar.querySelector("#wba-soc-v");
    tSl.addEventListener("input", () => { temp = Number(tSl.value); tV.textContent = `${temp}°C`; renderBA(); });
    crSl.addEventListener("input", () => { crate = Number(crSl.value); crV.textContent = `${crate.toFixed(1)}C`; renderBA(); });
    socSl.addEventListener("input", () => { upperSoc = Number(socSl.value); socV.textContent = `${upperSoc}%`; renderBA(); });
    cap.textContent = "把温度拉到 0~10°C + 提高充电倍率，观察析锂跳水拐点";
    onResizeRedraw = renderBA;
    renderBA();
  } else if (type === "attn") {
    let ending = "tired";
    let scaled = true;
    let focusIdx = 7; // "it"
    let chipBoxes = [];

    bar.innerHTML = `
      <div class="widget-btns">
        <button class="w-btn active" data-as="tired">…too tired</button>
        <button class="w-btn" data-as="wide">…too wide</button>
      </div>
      <div class="widget-btns">
        <button class="w-btn active" data-asc="1">标准 ÷√d_k</button>
        <button class="w-btn" data-asc="0">关闭缩放 (d_k=64)</button>
      </div>
    `;

    const getTokens = () => ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", ending];
    const getWeights = (tokens) => {
      const logits = tokens.map(() => 0.2);
      if (focusIdx === 7) {
        logits[1] = ending === "tired" ? 3.1 : 0.7;
        logits[5] = ending === "wide" ? 3.1 : 0.7;
        logits[7] = 1.6;
        logits[10] = 1.9;
        logits[3] = 0.6;
      } else if (focusIdx === 10) {
        logits[ending === "tired" ? 1 : 5] = 2.9;
        logits[9] = 2.2;
        logits[7] = 1.7;
        logits[10] = 1.4;
      } else if (focusIdx === 3) {
        logits[1] = 2.6;
        logits[5] = 2.5;
        logits[2] = 1.5;
        logits[3] = 1.3;
      } else {
        logits[focusIdx] = 2.5;
        if (focusIdx > 0) logits[focusIdx - 1] = 1.3;
        if (focusIdx < tokens.length - 1) logits[focusIdx + 1] = 1.3;
        logits[1] = Math.max(logits[1], 0.9);
        logits[5] = Math.max(logits[5], 0.9);
      }
      const mult = scaled ? 1 : 8; // √64 = 8 when unscaled
      const scaledLogits = logits.map((v) => v * mult);
      const maxL = Math.max(...scaledLogits);
      const exps = scaledLogits.map((v) => Math.exp(v - maxL));
      const sum = exps.reduce((a, b) => a + b, 0);
      return exps.map((e) => e / sum);
    };

    const renderAttn = () => {
      const P = pal();
      g.fillStyle = P.bg;
      g.fillRect(0, 0, W, H);

      const tokens = getTokens();
      const weights = getWeights(tokens);
      const entropy = -weights.reduce((s, p) => (p > 1e-9 ? s + p * Math.log2(p) : s), 0);

      // Compute token chip layout along bottom
      const padX = 14;
      const usableW = W - padX * 2;
      const chipGap = Math.max(3, Math.min(8, usableW * 0.008));
      g.font = '600 11.5px "JetBrains Mono", monospace';
      const widths = tokens.map((t) => Math.max(26, g.measureText(t).width + 12));
      const totalRaw = widths.reduce((a, b) => a + b, 0) + chipGap * (tokens.length - 1);
      const scaleW = totalRaw > usableW ? usableW / totalRaw : 1;
      const finalWidths = widths.map((w) => w * scaleW);
      const finalGap = chipGap * scaleW;
      const totalW = finalWidths.reduce((a, b) => a + b, 0) + finalGap * (tokens.length - 1);
      let curX = (W - totalW) / 2;
      const chipY = H - 50;
      const chipH = 28;
      chipBoxes = [];
      for (let i = 0; i < tokens.length; i++) {
        chipBoxes.push({ x: curX, y: chipY, w: finalWidths[i], h: chipH, cx: curX + finalWidths[i] / 2 });
        curX += finalWidths[i] + finalGap;
      }

      // Draw curved attention arcs from focusIdx to all tokens
      const src = chipBoxes[focusIdx];
      for (let i = 0; i < tokens.length; i++) {
        const w = weights[i];
        if (w < 0.008) continue;
        const dst = chipBoxes[i];
        g.save();
        g.strokeStyle = i === 5 && ending === "wide" ? P.emerald : P.accent;
        g.globalAlpha = Math.max(0.12, Math.min(0.95, w * 1.45));
        g.lineWidth = Math.max(1.1, w * 10);
        g.beginPath();
        if (i === focusIdx) {
          g.moveTo(src.cx - 4, chipY);
          g.bezierCurveTo(src.cx - 18, chipY - 48, src.cx + 18, chipY - 48, src.cx + 4, chipY);
        } else {
          const dist = Math.abs(dst.cx - src.cx);
          const arcTop = Math.max(46, chipY - 38 - dist * 0.42);
          g.moveTo(src.cx, chipY);
          g.quadraticCurveTo((src.cx + dst.cx) / 2, arcTop, dst.cx, chipY);
        }
        g.stroke();
        g.restore();
      }

      // Draw token chips & probability labels
      for (let i = 0; i < tokens.length; i++) {
        const box = chipBoxes[i];
        const w = weights[i];
        const isFocus = i === focusIdx;
        g.fillStyle = isFocus
          ? P.accent
          : w > 0.12
          ? (P.dark ? `rgba(52,211,153,${0.12 + w * 0.5})` : `rgba(37,99,235,${0.08 + w * 0.36})`)
          : P.surface;
        g.strokeStyle = isFocus ? P.accent : w > 0.2 ? P.emerald : P.border;
        g.lineWidth = isFocus ? 2 : 1.2;
        g.beginPath();
        g.roundRect(box.x, box.y, box.w, box.h, 8);
        g.fill();
        g.stroke();

        g.fillStyle = isFocus ? "#ffffff" : P.ink;
        g.font = `${isFocus ? "700" : "500"} ${scaleW < 0.85 ? 10 : 11.5}px "JetBrains Mono", monospace`;
        g.textAlign = "center";
        g.fillText(tokens[i], box.cx, box.y + 18);

        if (w >= 0.03 || i === 1 || i === 5) {
          g.fillStyle = w >= 0.25 ? (ending === "wide" && i === 5 ? P.emerald : P.accent) : P.muted;
          g.font = '700 10px "JetBrains Mono", monospace';
          g.fillText(`${(w * 100).toFixed(w > 0.99 ? 1 : 0)}%`, box.cx, box.y + box.h + 14);
        }
      }

      // Top annotations: animal vs street weights + entropy readout
      g.textAlign = "left";
      g.fillStyle = P.accent;
      g.font = '700 11px "JetBrains Mono", monospace';
      g.fillText(`animal ${(weights[1] * 100).toFixed(1)}%  vs  street ${(weights[5] * 100).toFixed(1)}%`, 16, 22);

      g.textAlign = "right";
      g.fillStyle = scaled ? P.emerald : P.rose;
      g.fillText(`熵 H=${entropy.toFixed(2)} bits${scaled ? "" : " (梯度饱和!)"}`, W - 16, 22);

      let top1 = 0;
      weights.forEach((v, idx) => { if (v > weights[top1]) top1 = idx; });
      met.textContent = `Q="${tokens[focusIdx]}" · Top1="${tokens[top1]}" (${(weights[top1] * 100).toFixed(1)}%) · 熵 ${entropy.toFixed(2)} bits${scaled ? "" : " ⚠️ 分布坍缩"}`;
    };

    bar.querySelectorAll("[data-as]").forEach((b) =>
      b.addEventListener("click", () => {
        ending = b.dataset.as;
        bar.querySelectorAll("[data-as]").forEach((x) => x.classList.toggle("active", x === b));
        renderAttn();
      })
    );
    bar.querySelectorAll("[data-asc]").forEach((b) =>
      b.addEventListener("click", () => {
        scaled = b.dataset.asc === "1";
        bar.querySelectorAll("[data-asc]").forEach((x) => x.classList.toggle("active", x === b));
        renderAttn();
      })
    );
    cv.addEventListener("pointerdown", (e) => {
      const r = cv.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const hit = chipBoxes.findIndex((b) => px >= b.x && px <= b.x + b.w && py >= b.y - 6 && py <= b.y + b.h + 10);
      if (hit >= 0) {
        focusIdx = hit;
        renderAttn();
      }
    });
    cap.textContent = "点击底部任意词切换查询向量 Q · 切换 tired/wide 看指代消解与 √d_k 缩放";
    onResizeRedraw = renderAttn;
    renderAttn();
  }

  activeWidgetCleanups.push(() => {
    if (rafId) cancelAnimationFrame(rafId);
    ro.disconnect();
    mo.disconnect();
  });
}

function cleanupWidgets() {
  activeWidgetCleanups.forEach((fn) => fn());
  activeWidgetCleanups = [];
}

// 8. Render Focused Lesson Document
function renderLessonDoc(course, meta, doc) {
  cleanupWidgets();
  loadingEl.hidden = true;
  articleEl.hidden = false;

  document.title = `${doc.title} · 互动课堂 — ALUSI LAB`;
  if (topbarCourseName) topbarCourseName.textContent = course.title;
  document.getElementById("lh-kicker").textContent = `${course.badge} · LESSON ${meta.num}`;
  document.getElementById("lh-duration").textContent = doc.duration || meta.duration || "8 MIN";
  document.getElementById("lh-title").textContent = doc.title;
  document.getElementById("lh-subtitle").textContent = doc.subtitle || "";

  const whyBox = document.getElementById("lh-why");
  const whyText = document.getElementById("lh-why-text");
  if (doc.why) {
    whyBox.hidden = false;
    whyText.textContent = doc.why;
  } else {
    whyBox.hidden = true;
  }

  const objBox = document.getElementById("lh-objectives");
  const objList = document.getElementById("lh-obj-list");
  if (doc.objectives?.length) {
    objBox.hidden = false;
    objList.innerHTML = doc.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("");
  } else {
    objBox.hidden = true;
  }

  const secRoot = document.getElementById("lesson-sections");
  secRoot.innerHTML = "";

  const sections = doc.sections || [];
  const savedDrafts = readPyDrafts();
  for (let secIdx = 0; secIdx < sections.length; secIdx++) {
    const sec = sections[secIdx];
    const el = document.createElement("section");
    el.className = "l-sec";
    let html = `<h2>${escapeHtml(sec.heading)}</h2>`;
    for (const p of sec.body || []) html += `<p>${formatInline(p)}</p>`;
    if (sec.formula) {
      const formulaBody = sec.formula.html ? sec.formula.html : escapeHtml(sec.formula.text);
      html += `<div class="formula-box"><div class="formula-label mono">${escapeHtml(sec.formula.label || "FORMULA")}</div><div class="formula-text">${formulaBody}</div></div>`;
    }
    if (sec.table) {
      const th = (sec.table.headers || []).map((h) => `<th>${escapeHtml(h)}</th>`).join("");
      const tb = (sec.table.rows || []).map((r) => `<tr>${r.map((c) => `<td>${formatInline(c)}</td>`).join("")}</tr>`).join("");
      html += `<div class="tbl-wrap"><table class="l-table"><thead><tr>${th}</tr></thead><tbody>${tb}</tbody></table></div>`;
    }
    el.innerHTML = html;

    if (sec.widget) mountInlineWidget(el, sec.widget.type);

    if (sec.code) {
      schedulePythonIdlePreload();
      const draftKey = `${doc.id}:${secIdx}`;
      const starterCode = sec.code.starter || "";
      const savedDraft = savedDrafts[draftKey];
      const hasSavedDraft = Boolean(savedDraft && typeof savedDraft.code === "string" && savedDraft.code !== starterCode);

      const pyBox = document.createElement("div");
      pyBox.className = "py-box";
      pyBox.dataset.draftKey = draftKey;
      const hasTest = Boolean(sec.code.test);
      const hasSol = Boolean(sec.code.solution);
      pyBox.innerHTML = `
        <div class="py-head">
          <div class="py-title-wrap">
            <span class="py-title mono">🐍 ${escapeHtml(sec.code.title || "Python 沙盒")}</span>
            <span class="py-draft-tag mono" ${hasSavedDraft ? "" : "hidden"}>本地已暂存</span>
          </div>
          <div class="py-actions">
            <button class="py-btn run" type="button">▶ 运行</button>
            ${hasTest ? '<button class="py-btn check" type="button">✓ 验证答案</button>' : ""}
            ${hasSol ? '<button class="py-btn sol" type="button">参考答案</button>' : ""}
            <button class="py-btn rst" type="button">重置</button>
            <button class="py-btn note" type="button" title="把这段代码与输出摘录到草稿本">✎ 摘录</button>
          </div>
        </div>
        <textarea class="py-editor" spellcheck="false"></textarea>
        <div class="py-out-wrap">
          <div class="py-out-label mono">OUTPUT (REAL PYTHON 3 + NUMPY · WASM)</div>
          <pre class="py-out idle">点击「▶ 运行」或按 ⌘/Ctrl + Enter 立即执行…</pre>
        </div>
      `;
      const ed = pyBox.querySelector(".py-editor");
      const draftTag = pyBox.querySelector(".py-draft-tag");
      const outEl = pyBox.querySelector(".py-out");
      const runBtn = pyBox.querySelector(".py-btn.run");
      const checkBtn = pyBox.querySelector(".py-btn.check");
      const solBtn = pyBox.querySelector(".py-btn.sol");
      const rstBtn = pyBox.querySelector(".py-btn.rst");
      const noteBtn = pyBox.querySelector(".py-btn.note");
      ed.value = hasSavedDraft ? savedDraft.code : starterCode;
      ed.style.height = `${Math.min(380, Math.max(150, (ed.value.split("\n").length + 2) * 21.5))}px`;

      let draftTimer = null;
      const persistDraft = (codeVal) => {
        const all = readPyDrafts();
        if (codeVal !== starterCode) {
          all[draftKey] = { code: codeVal, updatedAt: new Date().toISOString() };
          draftTag.hidden = false;
        } else {
          delete all[draftKey];
          draftTag.hidden = true;
        }
        writePyDrafts(all);
        window.AlusiSync?.scheduleAutoSync();
      };
      const scheduleDraftSave = () => {
        clearTimeout(draftTimer);
        draftTimer = setTimeout(() => persistDraft(ed.value), 400);
      };

      const execRunner = async (appendTest = false) => {
        runBtn.disabled = true;
        if (checkBtn) checkBtn.disabled = true;
        outEl.className = "py-out idle";
        outEl.textContent = "正在运行 Python…";
        try {
          const src = appendTest ? `${ed.value}\n${sec.code.test}` : ed.value;
          const res = await runPythonCode(src);
          if (res.ok) {
            outEl.className = "py-out";
            outEl.textContent = res.out || "（执行完成，无标准输出）";
          } else {
            outEl.className = "py-out err";
            outEl.textContent = (res.out ? res.out + "\n\n" : "") + res.err;
          }
        } catch (e) {
          outEl.className = "py-out err";
          outEl.textContent = "Python 引擎初始化失败：" + String(e);
        } finally {
          runBtn.disabled = false;
          if (checkBtn) checkBtn.disabled = false;
        }
      };

      ed.addEventListener("input", scheduleDraftSave);
      runBtn.addEventListener("click", () => execRunner(false));
      checkBtn?.addEventListener("click", () => execRunner(true));
      solBtn?.addEventListener("click", () => {
        clearTimeout(draftTimer);
        ed.value = sec.code.solution;
        persistDraft(ed.value);
      });
      rstBtn.addEventListener("click", () => {
        clearTimeout(draftTimer);
        ed.value = starterCode;
        const all = readPyDrafts();
        delete all[draftKey];
        writePyDrafts(all);
        draftTag.hidden = true;
        window.AlusiSync?.scheduleAutoSync();
        outEl.className = "py-out idle";
        outEl.textContent = "已重置代码";
      });
      noteBtn.addEventListener("click", () => {
        const codeTitle = sec.code.title || "Python 沙盒";
        const outText = !outEl.classList.contains("idle") ? outEl.textContent.trim() : "";
        let snippet = "```python\n" + ed.value.trimEnd() + "\n```";
        if (outText) {
          snippet += "\n\n输出：\n```text\n" + outText + "\n```";
        }
        window.AlusiSync?.openQuickNoteModal({
          sourceTitle: `${doc.title} · ${codeTitle}`,
          sourceUrl: location.pathname + location.search,
          snippet,
        });
      });
      ed.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          execRunner(false);
        } else if (e.key === "Tab") {
          e.preventDefault();
          const s = ed.selectionStart;
          ed.value = ed.value.slice(0, s) + "    " + ed.value.slice(ed.selectionEnd);
          ed.selectionStart = ed.selectionEnd = s + 4;
          scheduleDraftSave();
        }
      });

      el.appendChild(pyBox);
    }

    if (sec.callout) {
      const cb = document.createElement("div");
      cb.className = "callout-box" + (sec.callout.kind === "tip" ? " tip" : "");
      cb.innerHTML = `<div class="callout-title">${escapeHtml(sec.callout.title)}</div><div class="callout-body">${formatInline(sec.callout.text)}</div>`;
      el.appendChild(cb);
    }
    secRoot.appendChild(el);
  }

  // Reading Link Extension Banner
  const readingBox = document.getElementById("lesson-reading-link");
  if (readingBox) {
    if (doc.readingLink && doc.readingLink.href) {
      const rl = doc.readingLink;
      const desc = rl.description || rl.desc || "";
      readingBox.hidden = false;
      readingBox.innerHTML = `
        <div class="reading-bridge-copy">
          ${rl.badge ? `<div class="mono reading-bridge-badge">${escapeHtml(rl.badge)}</div>` : ""}
          ${rl.title ? `<h3 class="reading-bridge-title">${escapeHtml(rl.title)}</h3>` : ""}
          ${desc ? `<p class="reading-bridge-desc">${escapeHtml(desc)}</p>` : ""}
        </div>
        <a class="action-btn primary reading-bridge-cta" href="${escapeHtml(rl.href)}">${escapeHtml(rl.cta || "前往精读馆通读原文 →")}</a>
      `;
    } else {
      readingBox.hidden = true;
      readingBox.innerHTML = "";
    }
  }

  // Quiz
  const quizBox = document.getElementById("lesson-quiz");
  const quizItems = document.getElementById("quiz-items");
  if (doc.quiz?.length) {
    quizBox.hidden = false;
    quizItems.innerHTML = "";
    doc.quiz.forEach((q, qi) => {
      const qEl = document.createElement("div");
      qEl.className = "quiz-q";
      qEl.innerHTML = `
        <div class="quiz-q-title">Q${qi + 1}. ${escapeHtml(q.q)}</div>
        <div class="quiz-opts">${q.options.map((opt, oi) => `<button class="quiz-opt" data-oi="${oi}" type="button">${String.fromCharCode(65 + oi)}. ${escapeHtml(opt)}</button>`).join("")}</div>
        <div class="quiz-explain" hidden></div>
      `;
      const exp = qEl.querySelector(".quiz-explain");
      qEl.querySelectorAll(".quiz-opt").forEach((btn) => {
        btn.addEventListener("click", () => {
          const picked = Number(btn.dataset.oi);
          qEl.querySelectorAll(".quiz-opt").forEach((b) => {
            const idx = Number(b.dataset.oi);
            b.classList.remove("correct", "wrong");
            if (idx === q.answer) b.classList.add("correct");
            else if (idx === picked) b.classList.add("wrong");
          });
          exp.hidden = false;
          exp.textContent = (picked === q.answer ? "✓ 回答正确！ " : "✗ 再想一下：") + q.explain;
        });
      });
      quizItems.appendChild(qEl);
    });
  } else {
    quizBox.hidden = true;
  }

  // Prev / Next lesson within current course
  const courseReady = getCourseLessons(course).filter((l) => l.status === "ready");
  const idx = courseReady.findIndex((l) => l.id === doc.id);
  const prevBtn = document.getElementById("prev-lesson-btn");
  const nextBtn = document.getElementById("next-lesson-btn");
  if (idx > 0) {
    prevBtn.hidden = false;
    prevBtn.onclick = () => openLesson(courseReady[idx - 1].id, true);
  } else prevBtn.hidden = true;
  if (idx >= 0 && idx < courseReady.length - 1) {
    nextBtn.hidden = false;
    nextBtn.onclick = () => openLesson(courseReady[idx + 1].id, true);
  } else nextBtn.hidden = true;

  updateGlobalProgress();
  window.scrollTo({ top: 0, behavior: "instant" });
}

document.getElementById("master-btn")?.addEventListener("click", () => {
  if (!currentLessonId) return;
  if (doneSet.has(currentLessonId)) doneSet.delete(currentLessonId);
  else doneSet.add(currentLessonId);
  saveDone();
  const tsMap = safeReadJson(DONE_TS_KEY, {});
  const nextTsMap = tsMap && typeof tsMap === "object" && !Array.isArray(tsMap) ? tsMap : {};
  nextTsMap[currentLessonId] = { done: doneSet.has(currentLessonId), ts: new Date().toISOString() };
  localStorage.setItem(DONE_TS_KEY, JSON.stringify(nextTsMap));
  window.AlusiSync?.scheduleAutoSync();
  updateGlobalProgress();
  const c = curriculum.tracks.find((t) => t.id === currentCourseId);
  if (c) renderCourseSidebar(c);
});

async function openLesson(id, pushUrl = false) {
  const ctx = findLessonContext(id);
  if (!ctx) {
    goHub(false);
    return;
  }
  const { course, meta } = ctx;
  if (meta.status === "reading" && meta.href) {
    location.href = meta.href;
    return;
  }

  currentCourseId = course.id;
  currentLessonId = id;
  localStorage.setItem(LAST_KEY, id);
  localStorage.setItem(LAST_TS_KEY, new Date().toISOString());
  window.AlusiSync?.scheduleAutoSync();

  const u = new URL(location.href);
  const curParams = new URLSearchParams(location.search);
  const curId = curParams.get("id") || curParams.get("lesson");
  const isExactSame = curId === id && !curParams.has("lesson") && !curParams.has("course") && !curParams.has("cat");
  u.searchParams.set("id", id);
  u.searchParams.delete("lesson");
  u.searchParams.delete("course");
  u.searchParams.delete("cat");

  if (pushUrl && !isExactSame) {
    history.pushState({ view: "lesson", id }, "", u.toString());
  } else if (pushUrl && isExactSame) {
    history.replaceState({ view: "lesson", id }, "", u.toString());
  } else if (!pushUrl && (curParams.has("lesson") || curParams.has("course"))) {
    history.replaceState({ view: "lesson", id }, "", u.toString());
  }

  hubView.hidden = true;
  courseView.hidden = false;
  drawerToggle.hidden = false;
  hubHomeBtn.classList.remove("active");
  renderCourseSidebar(course);
  updateGlobalProgress();

  const loadSeq = ++lessonLoadSeq;
  loadingEl.hidden = false;
  loadingEl.textContent = "LOADING LESSON…";
  articleEl.hidden = true;
  try {
    const resp = await fetch(`/lessons/${encodeURIComponent(id)}.json`);
    if (!resp.ok) throw new Error("Not found");
    const doc = await resp.json();
    if (loadSeq !== lessonLoadSeq || currentLessonId !== id) return;
    renderLessonDoc(course, meta, doc);
  } catch {
    if (loadSeq !== lessonLoadSeq || currentLessonId !== id) return;
    loadingEl.textContent = "未能加载该章节，请从左侧大纲重新选择。";
  }
}

function updateSyncButtonState() {
  const syncBtn = document.getElementById("learn-sync-btn");
  if (!syncBtn) return;
  const connected = Boolean(window.AlusiSync?.hasToken());
  syncBtn.classList.toggle("active", connected);
  syncBtn.title = connected
    ? "已连接 GitHub Gist 跨设备同步（点击立即同步或管理）"
    : "跨设备同步学习进度与代码草稿 (GitHub Gist)";
}

function refreshAfterSync() {
  reloadDoneFromStorage();
  updateSyncButtonState();
  updateGlobalProgress();
  if (!curriculum) return;

  if (!hubView.hidden) {
    renderHub();
    return;
  }

  if (!courseView.hidden && currentCourseId) {
    const c = curriculum.tracks.find((t) => t.id === currentCourseId);
    if (c) renderCourseSidebar(c);

    const drafts = readPyDrafts();
    document.querySelectorAll(".py-box[data-draft-key]").forEach((box) => {
      const key = box.dataset.draftKey;
      const ed = box.querySelector(".py-editor");
      const tag = box.querySelector(".py-draft-tag");
      const entry = drafts[key];
      if (ed && entry && typeof entry.code === "string" && document.activeElement !== ed && ed.value !== entry.code) {
        ed.value = entry.code;
        if (tag) tag.hidden = false;
      }
    });
  }
}

function renderRouteFromUrl() {
  if (!curriculum) return;
  const params = new URLSearchParams(location.search);
  const reqId = params.get("id") || params.get("lesson");
  const reqCourse = params.get("course");
  const reqCat = params.get("cat");

  if (reqId) {
    openLesson(reqId, false);
  } else if (reqCourse) {
    const c = curriculum.tracks.find((t) => t.id === reqCourse);
    const first = c ? getCourseLessons(c).find((l) => l.status === "ready") : null;
    if (first) openLesson(first.id, false);
    else {
      const validCats = new Set((curriculum.categories || []).map((x) => x.id));
      hubCategory = reqCat && validCats.has(reqCat) ? reqCat : "all";
      renderHub();
    }
  } else {
    const validCats = new Set((curriculum.categories || []).map((x) => x.id));
    hubCategory = reqCat && validCats.has(reqCat) ? reqCat : "all";
    renderHub();
  }
}

window.addEventListener("popstate", () => {
  renderRouteFromUrl();
});

window.addEventListener("alusi:sync-updated", refreshAfterSync);

document.getElementById("learn-sync-btn")?.addEventListener("click", () => {
  window.AlusiSync?.openSyncModal(() => {
    refreshAfterSync();
  });
});

document.getElementById("learn-note-btn")?.addEventListener("click", () => {
  const lessonTitle = document.getElementById("lh-title")?.textContent?.trim();
  const courseTitle = topbarCourseName?.textContent?.trim();
  const sourceTitle = currentLessonId
    ? `${courseTitle && courseTitle !== "ACADEMY" ? courseTitle : "互动课堂"} · ${lessonTitle || currentLessonId}`
    : "ALUSI 互动课堂";
  const sel = (window.getSelection?.()?.toString() || "").trim();
  const snippet = sel ? `> ${sel.replace(/\n/g, "\n> ")}` : "";
  window.AlusiSync?.openQuickNoteModal({
    sourceTitle,
    sourceUrl: location.pathname + location.search,
    snippet,
  });
});

// 9. Bootstrap
updateSyncButtonState();
fetch("/lessons/curriculum.json")
  .then((r) => r.json())
  .then((data) => {
    curriculum = data;
    renderRouteFromUrl();
    if (window.AlusiSync?.hasToken()) {
      window.AlusiSync.syncProgress().catch(() => {});
    }
  })
  .catch(() => {
    document.getElementById("hub-grid").innerHTML = '<div class="lesson-loading mono">课程大纲加载失败，请刷新重试。</div>';
  });
