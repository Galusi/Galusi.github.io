(() => {
  const canvas = document.getElementById("lab-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const titleEl = document.getElementById("canvas-mode-title");
  const hintEl = document.getElementById("canvas-hint");
  const modeButtons = document.querySelectorAll(".mode-btn");
  const presetBtn = document.getElementById("canvas-preset");
  const clearBtn = document.getElementById("canvas-clear");

  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mode = "field"; // field | wave | life
  let pointer = { x: -999, y: -999, down: false };

  // Mode 1: Dipole magnetic field
  let poles = [];
  let particles = [];

  // Mode 2: Wave interference
  let ripples = [];

  // Mode 3: Conway's Game of Life
  const CELL = 12;
  let cols = 0;
  let rows = 0;
  let grid = [];
  let lifeTick = 0;

  // Mode 4: 2D Bayesian Optimization (Gaussian Process + UCB)
  const BO_GX = 40;
  const BO_GY = 24;
  const BO_MAX_ITER = 24;
  const BO_LS = 0.165;
  const BO_NOISE = 0.002;
  const BO_KAPPA = 2.1;
  let boPeaks = [];
  let boTrueBest = { x: 0.5, y: 0.5, val: 1 };
  let boObs = []; // { x, y, val }
  let boMean = null;
  let boStd = null;
  let boNext = null;
  let boLastStep = 0;
  let boBestObs = null;

  function themeColors() {
    const cs = getComputedStyle(document.documentElement);
    const customBg = cs.getPropertyValue("--canvas-bg").trim();
    if (customBg) {
      return {
        bg: customBg,
        ink: cs.getPropertyValue("--canvas-ink").trim() || "#161614",
        muted: cs.getPropertyValue("--canvas-muted").trim() || "rgba(22,22,20,0.16)",
        accent: cs.getPropertyValue("--canvas-accent").trim() || "#d94826",
      };
    }
    const isInk = document.documentElement.getAttribute("data-theme") === "ink";
    return {
      bg: isInk ? "#1a1a18" : "#fbf9f4",
      ink: isInk ? "#f1efe8" : "#161614",
      muted: isInk ? "rgba(241,239,232,0.2)" : "rgba(22,22,20,0.16)",
      accent: isInk ? "#ef5d38" : "#d94826",
    };
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = Math.max(300, Math.floor(rect.width));
    height = Math.max(240, Math.floor(rect.height));
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initMode(mode);
  }

  function initField() {
    poles = [
      { x: width * 0.34, y: height * 0.5, q: 1 },
      { x: width * 0.66, y: height * 0.5, q: -1 },
    ];
    particles = Array.from({ length: 140 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      life: Math.random() * 140,
    }));
  }

  function initWave() {
    const now = performance.now();
    ripples = [
      { x: width * 0.36, y: height * 0.5, t0: now },
      { x: width * 0.64, y: height * 0.5, t0: now - 350 },
    ];
  }

  function initLife(seedPreset = true) {
    cols = Math.max(12, Math.floor(width / CELL));
    rows = Math.max(10, Math.floor(height / CELL));
    grid = Array.from({ length: rows }, () => new Uint8Array(cols));
    if (seedPreset) {
      // Seed clean gliders + symmetric pulsar core
      const cx = Math.floor(cols / 2);
      const cy = Math.floor(rows / 2);
      const pts = [
        [0, -1], [1, -1], [-1, 0], [0, 0], [0, 1], // R-pentomino
        [-10, -4], [-9, -3], [-11, -2], [-10, -2], [-9, -2], // Glider
        [9, 3], [8, 4], [10, 5], [9, 5], [8, 5],
      ];
      for (const [dx, dy] of pts) {
        const r = (cy + dy + rows) % rows;
        const c = (cx + dx + cols) % cols;
        grid[r][c] = 1;
      }
    }
  }

  function initMode(nextMode) {
    mode = nextMode;
    modeButtons.forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    if (mode === "field") {
      titleEl.textContent = "DIPOLE FIELD";
      hintEl.textContent = "移动光标扰动 · 点击放置正负磁极";
      initField();
    } else if (mode === "wave") {
      titleEl.textContent = "WAVE INTERFERENCE";
      hintEl.textContent = "点击或滑动激发双缝干涉涟漪";
      initWave();
    } else if (mode === "life") {
      titleEl.textContent = "CONWAY'S LIFE";
      hintEl.textContent = "点击或拖拽绘制细胞演化";
      initLife(true);
    } else {
      titleEl.textContent = "BAYESIAN OPT · GP + UCB";
      hintEl.textContent = "自动寻优中 · 点击画布可手动采样干预";
      initBO();
    }
  }

  // --- Bayesian Optimization (GP + Cholesky + UCB) ---
  function boObjective(x, y) {
    let v = 0;
    for (const pk of boPeaks) {
      const dx = x - pk.x;
      const dy = y - pk.y;
      v += pk.amp * Math.exp(-(dx * dx + dy * dy) / (2 * pk.sig * pk.sig));
    }
    return v;
  }

  function rbfKernel(x1, y1, x2, y2) {
    const d2 = (x1 - x2) ** 2 + (y1 - y2) ** 2;
    return Math.exp(-d2 / (2 * BO_LS * BO_LS));
  }

  function cholesky(A) {
    const n = A.length;
    const L = Array.from({ length: n }, () => new Float64Array(n));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = A[i][j];
        for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
        if (i === j) L[i][j] = Math.sqrt(Math.max(1e-9, sum));
        else L[i][j] = sum / L[j][j];
      }
    }
    return L;
  }

  function solveLower(L, b) {
    const n = L.length;
    const x = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let sum = b[i];
      for (let k = 0; k < i; k++) sum -= L[i][k] * x[k];
      x[i] = sum / L[i][i];
    }
    return x;
  }

  function solveUpperFromLower(L, b) {
    const n = L.length;
    const x = new Float64Array(n);
    for (let i = n - 1; i >= 0; i--) {
      let sum = b[i];
      for (let k = i + 1; k < n; k++) sum -= L[k][i] * x[k];
      x[i] = sum / L[i][i];
    }
    return x;
  }

  function fitBO() {
    const n = boObs.length;
    boMean = new Float32Array(BO_GX * BO_GY);
    boStd = new Float32Array(BO_GX * BO_GY);

    if (n === 0) {
      boMean.fill(0);
      boStd.fill(1);
      boNext = { x: 0.5, y: 0.5 };
      boBestObs = null;
      return;
    }

    boBestObs = boObs.reduce((a, b) => (b.val > a.val ? b : a), boObs[0]);

    const K = Array.from({ length: n }, (_, i) => {
      const row = new Float64Array(n);
      for (let j = 0; j < n; j++) {
        row[j] = rbfKernel(boObs[i].x, boObs[i].y, boObs[j].x, boObs[j].y) + (i === j ? BO_NOISE : 0);
      }
      return row;
    });
    const L = cholesky(K);
    const yVec = Float64Array.from(boObs, (o) => o.val);
    const alpha = solveUpperFromLower(L, solveLower(L, yVec));

    let bestAcq = -Infinity;
    let nextCand = { x: 0.5, y: 0.5 };
    const kStar = new Float64Array(n);

    for (let gy = 0; gy < BO_GY; gy++) {
      const py = (gy + 0.5) / BO_GY;
      for (let gx = 0; gx < BO_GX; gx++) {
        const px = (gx + 0.5) / BO_GX;
        let mean = 0;
        for (let i = 0; i < n; i++) {
          const kv = rbfKernel(px, py, boObs[i].x, boObs[i].y);
          kStar[i] = kv;
          mean += kv * alpha[i];
        }
        const v = solveLower(L, kStar);
        let v2 = 0;
        for (let i = 0; i < n; i++) v2 += v[i] * v[i];
        const std = Math.sqrt(Math.max(1e-6, 1 - v2));
        const idx = gy * BO_GX + gx;
        boMean[idx] = mean;
        boStd[idx] = std;

        const acq = mean + BO_KAPPA * std;
        if (acq > bestAcq) {
          bestAcq = acq;
          nextCand = { x: px, y: py };
        }
      }
    }
    boNext = nextCand;
  }

  function sampleBO(x, y) {
    const cx = Math.min(0.97, Math.max(0.03, x));
    const cy = Math.min(0.97, Math.max(0.03, y));
    boObs.push({ x: cx, y: cy, val: boObjective(cx, cy) });
    if (boObs.length > 36) boObs.shift();
    fitBO();
  }

  function initBO() {
    // 1 global peak + 2 deceptive local peaks
    const gx = 0.18 + Math.random() * 0.64;
    const gy = 0.2 + Math.random() * 0.6;
    boPeaks = [
      { x: gx, y: gy, amp: 1.0, sig: 0.11 },
      { x: 0.15 + Math.random() * 0.7, y: 0.18 + Math.random() * 0.64, amp: 0.62, sig: 0.14 },
      { x: 0.15 + Math.random() * 0.7, y: 0.18 + Math.random() * 0.64, amp: 0.48, sig: 0.13 },
    ];
    // Find approximate true optimum on fine grid
    let maxV = -Infinity;
    let maxP = { x: gx, y: gy };
    for (let i = 0; i <= 50; i++) {
      for (let j = 0; j <= 50; j++) {
        const px = i / 50;
        const py = j / 50;
        const val = boObjective(px, py);
        if (val > maxV) {
          maxV = val;
          maxP = { x: px, y: py };
        }
      }
    }
    boTrueBest = { x: maxP.x, y: maxP.y, val: maxV };
    boObs = [];
    // Seed 2 initial random probes away from true peak
    sampleBO(0.15 + Math.random() * 0.2, 0.2 + Math.random() * 0.6);
    sampleBO(0.65 + Math.random() * 0.2, 0.2 + Math.random() * 0.6);
    boLastStep = performance.now();
  }

  function drawBO(c, now) {
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, width, height);

    if (boObs.length < BO_MAX_ITER && now - boLastStep > 950 && boNext) {
      sampleBO(boNext.x, boNext.y);
      boLastStep = now;
    }

    const padX = 18;
    const padY = 18;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;
    const cellW = plotW / BO_GX;
    const cellH = plotH / BO_GY;

    // 1. GP Posterior Mean + Uncertainty Swiss dot/tile field
    const normMax = Math.max(0.5, boTrueBest.val);
    for (let gy = 0; gy < BO_GY; gy++) {
      for (let gx = 0; gx < BO_GX; gx++) {
        const idx = gy * BO_GX + gx;
        const m = Math.max(0, Math.min(1, boMean[idx] / normMax));
        const s = Math.max(0, Math.min(1, boStd[idx]));
        const cx = padX + (gx + 0.5) * cellW;
        const cy = padY + (gy + 0.5) * cellH;

        if (m > 0.14) {
          // Warm vermilion surrogate belief fill
          ctx.fillStyle = c.accent;
          ctx.globalAlpha = Math.pow(m, 1.35) * 0.42;
          ctx.fillRect(padX + gx * cellW + 0.5, padY + gy * cellH + 0.5, cellW - 1, cellH - 1);
        }

        // Crisp dot sized by posterior uncertainty (big faint dot = unexplored!)
        ctx.beginPath();
        ctx.arc(cx, cy, 0.9 + s * 1.45, 0, Math.PI * 2);
        ctx.fillStyle = m > 0.55 ? c.accent : c.ink;
        ctx.globalAlpha = 0.12 + s * 0.22;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 2. Hidden true optimum subtle target ring (dashed)
    const tx = padX + boTrueBest.x * plotW;
    const ty = padY + boTrueBest.y * plotH;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = c.ink;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(tx, ty, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = c.ink;
    ctx.globalAlpha = 0.55;
    ctx.font = "600 9px monospace";
    ctx.textAlign = "left";
    ctx.fillText("TRUE MAX", Math.min(width - 62, tx + 16), Math.max(24, ty - 6));
    ctx.globalAlpha = 1;

    // 3. Trajectory path connecting observations
    if (boObs.length > 1) {
      ctx.save();
      ctx.strokeStyle = c.ink;
      ctx.globalAlpha = 0.24;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      boObs.forEach((o, i) => {
        const px = padX + o.x * plotW;
        const py = padY + o.y * plotH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 4. Next UCB candidate crosshair (pulsing)
    if (boObs.length < BO_MAX_ITER && boNext) {
      const nx = padX + boNext.x * plotW;
      const ny = padY + boNext.y * plotH;
      const pulse = 9 + Math.sin(now / 160) * 2.5;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(nx, ny, pulse, 0, Math.PI * 2);
      ctx.moveTo(nx - 14, ny);
      ctx.lineTo(nx + 14, ny);
      ctx.moveTo(nx, ny - 14);
      ctx.lineTo(nx, ny + 14);
      ctx.stroke();
    }

    // 5. Sampled points (numbered)
    boObs.forEach((o, i) => {
      const px = padX + o.x * plotW;
      const py = padY + o.y * plotH;
      const isBest = boBestObs && o === boBestObs;
      ctx.beginPath();
      ctx.arc(px, py, isBest ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = isBest ? c.accent : c.ink;
      ctx.fill();
      ctx.fillStyle = c.bg;
      ctx.font = "600 8.5px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), px, py + 0.5);
    });

    // 6. Editorial telemetry HUD pill (bottom-left)
    const pct = boBestObs ? Math.min(100, (boBestObs.val / boTrueBest.val) * 100) : 0;
    const status = boObs.length >= BO_MAX_ITER ? "CONVERGED" : "SEARCHING";
    const hud = `ITER ${String(boObs.length).padStart(2, "0")}/${BO_MAX_ITER} · BEST ${pct.toFixed(1)}% OF TRUE MAX · ${status}`;
    ctx.font = "600 10.5px monospace";
    const tw = ctx.measureText(hud).width;
    ctx.fillStyle = c.bg;
    ctx.globalAlpha = 0.88;
    ctx.fillRect(12, height - 28, tw + 16, 20);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 1;
    ctx.strokeRect(12, height - 28, tw + 16, 20);
    ctx.fillStyle = c.ink;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(hud, 20, height - 18);
  }

  function fieldVector(x, y) {
    let vx = 0;
    let vy = 0;
    const all = pointer.x > 0 ? [...poles, { x: pointer.x, y: pointer.y, q: 0.7 }] : poles;
    for (const p of all) {
      const dx = x - p.x;
      const dy = y - p.y;
      const d2 = dx * dx + dy * dy + 220;
      const f = (p.q * 900) / d2;
      vx += dx * f;
      vy += dy * f;
    }
    const mag = Math.hypot(vx, vy) || 1;
    return { x: vx / mag, y: vy / mag, mag };
  }

  function drawField(c) {
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, width, height);

    // Swiss reference grid of directional ticks
    const step = 28;
    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 1;
    for (let y = step / 2; y < height; y += step) {
      for (let x = step / 2; x < width; x += step) {
        const v = fieldVector(x, y);
        ctx.beginPath();
        ctx.moveTo(x - v.x * 5, y - v.y * 5);
        ctx.lineTo(x + v.x * 5, y + v.y * 5);
        ctx.stroke();
      }
    }

    // Flowing field streamlines
    for (const pt of particles) {
      const v = fieldVector(pt.x, pt.y);
      const nx = pt.x + v.x * 1.9;
      const ny = pt.y + v.y * 1.9;
      ctx.strokeStyle = pt.life % 2 === 0 ? c.ink : c.accent;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      pt.x = nx;
      pt.y = ny;
      pt.life += 1;
      if (pt.x < 0 || pt.x > width || pt.y < 0 || pt.y > height || pt.life > 160) {
        pt.x = Math.random() * width;
        pt.y = Math.random() * height;
        pt.life = 0;
      }
    }
    ctx.globalAlpha = 1;

    // Poles
    for (const p of poles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = p.q > 0 ? c.accent : c.ink;
      ctx.fill();
      ctx.fillStyle = c.bg;
      ctx.font = "600 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.q > 0 ? "+" : "−", p.x, p.y + 0.5);
    }
  }

  function drawWave(c, now) {
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, width, height);

    const step = 16;
    const speed = 0.14;
    const k = 0.085;
    ripples = ripples.filter((r) => now - r.t0 < 7500);
    if (ripples.length === 0) initWave();

    for (let y = step / 2; y < height; y += step) {
      for (let x = step / 2; x < width; x += step) {
        let amp = 0;
        for (const r of ripples) {
          const dist = Math.hypot(x - r.x, y - r.y);
          const age = (now - r.t0) * speed;
          const delta = dist - age;
          if (Math.abs(delta) < 160) {
            const env = Math.exp(-(delta * delta) / 4800) * Math.max(0, 1 - (now - r.t0) / 7500);
            amp += Math.sin(dist * k - age * 0.12) * env;
          }
        }
        const radius = Math.max(1.1, 2.2 + amp * 3.1);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = amp > 0.35 ? c.accent : c.ink;
        ctx.globalAlpha = Math.min(0.92, 0.2 + Math.abs(amp) * 0.72);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function stepLife() {
    const next = Array.from({ length: rows }, () => new Uint8Array(cols));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let n = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            n += grid[(r + dr + rows) % rows][(c + dc + cols) % cols];
          }
        }
        const alive = grid[r][c];
        next[r][c] = alive ? (n === 2 || n === 3 ? 1 : 0) : (n === 3 ? 1 : 0);
      }
    }
    grid = next;
  }

  function drawLife(c) {
    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, width, height);

    lifeTick++;
    if (lifeTick % 7 === 0 && !pointer.down) {
      stepLife();
    }

    const offsetX = Math.floor((width - cols * CELL) / 2);
    const offsetY = Math.floor((height - rows * CELL) / 2);

    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 0.5;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = offsetX + col * CELL;
        const y = offsetY + r * CELL;
        if (grid[r][col]) {
          ctx.fillStyle = (r + col) % 5 === 0 ? c.accent : c.ink;
          ctx.fillRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3);
        } else {
          ctx.fillStyle = c.muted;
          ctx.fillRect(x + CELL / 2 - 0.5, y + CELL / 2 - 0.5, 1, 1);
        }
      }
    }
  }

  function paintLife(x, y) {
    const offsetX = Math.floor((width - cols * CELL) / 2);
    const offsetY = Math.floor((height - rows * CELL) / 2);
    const col = Math.floor((x - offsetX) / CELL);
    const row = Math.floor((y - offsetY) / CELL);
    if (row >= 0 && row < rows && col >= 0 && col < cols) {
      grid[row][col] = 1;
    }
  }

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const pt = e.touches ? e.touches[0] : e;
    return { x: pt.clientX - rect.left, y: pt.clientY - rect.top };
  }

  canvas.addEventListener("pointerdown", (e) => {
    const p = getPos(e);
    pointer = { x: p.x, y: p.y, down: true };
    if (mode === "field") {
      const q = poles.length % 2 === 0 ? 1 : -1;
      poles.push({ x: p.x, y: p.y, q });
      if (poles.length > 8) poles.shift();
    } else if (mode === "wave") {
      ripples.push({ x: p.x, y: p.y, t0: performance.now() });
    } else if (mode === "life") {
      paintLife(p.x, p.y);
    } else if (mode === "bo") {
      const pad = 18;
      const nx = (p.x - pad) / Math.max(1, width - pad * 2);
      const ny = (p.y - pad) / Math.max(1, height - pad * 2);
      sampleBO(nx, ny);
      boLastStep = performance.now();
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const p = getPos(e);
    pointer.x = p.x;
    pointer.y = p.y;
    if (pointer.down) {
      if (mode === "life") paintLife(p.x, p.y);
      if (mode === "wave" && Math.random() < 0.25) {
        ripples.push({ x: p.x, y: p.y, t0: performance.now() });
      }
    }
  });

  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });

  canvas.addEventListener("pointerleave", () => {
    pointer.x = -999;
    pointer.y = -999;
  });

  modeButtons.forEach((b) => b.addEventListener("click", () => initMode(b.dataset.mode)));
  presetBtn.addEventListener("click", () => initMode(mode));
  clearBtn.addEventListener("click", () => {
    if (mode === "field") poles = [];
    if (mode === "wave") ripples = [];
    if (mode === "life") initLife(false);
    if (mode === "bo") {
      boObs = [];
      fitBO();
      boLastStep = performance.now();
    }
  });

  window.ALUSI_LAB_SET_MODE = initMode;
  window.addEventListener("resize", resize);
  resize();

  function frame(now) {
    const c = themeColors();
    if (mode === "field") drawField(c);
    else if (mode === "wave") drawWave(c, now);
    else if (mode === "life") drawLife(c);
    else drawBO(c, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
