/**
 * ALUSI LAB — Interactive Algorithm & AI Sandbox (6 Modules)
 * 1. Pathfinding Arena (A* / Dijkstra / BFS)
 * 2. Sorting Visualizer (Quick / Merge / Heap / Bubble)
 * 3. Attention Lab (Q·K / √d_k → Softmax disambiguation + temperature scaling)
 * 4. Optimizer Race (SGD vs Momentum vs Adam on 2D contour landscapes)
 * 5. Clustering Playground (K-Means vs DBSCAN on Moons / Rings / Blobs)
 * 6. 1D Bayesian Optimization (Exact RBF Gaussian Process + UCB Acquisition)
 */
(() => {
  const canvas = document.getElementById("lab-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const tileEl = document.getElementById("lab-tile");
  const scrimEl = document.getElementById("lab-scrim");
  const titleEl = document.getElementById("canvas-mode-title");
  const hintEl = document.getElementById("canvas-hint");
  const subbarEl = document.getElementById("canvas-subbar");
  const metricsEl = document.getElementById("canvas-metrics");
  const takeawayEl = document.getElementById("canvas-takeaway");
  const lessonLinkEl = document.getElementById("canvas-lesson-link");
  const runBtn = document.getElementById("canvas-run");
  const presetBtn = document.getElementById("canvas-preset");
  const clearBtn = document.getElementById("canvas-clear");
  const expandBtn = document.getElementById("canvas-expand");
  const modeBtns = document.querySelectorAll(".mode-btn");

  let W = 400;
  let H = 300;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let mode = "path";
  let pointerDown = false;

  function isInk() {
    return Boolean(tileEl?.hasAttribute("data-dark-scope")) || document.documentElement.getAttribute("data-theme") === "ink";
  }

  function palette() {
    const dark = isInk();
    return {
      dark,
      bg: dark ? "#0d121d" : "#f4f7ff",
      surface: dark ? "#141b2b" : "#ffffff",
      grid: dark ? "rgba(148,163,184,0.10)" : "rgba(15,23,42,0.07)",
      ink: dark ? "#e2e8f0" : "#0f172a",
      muted: dark ? "#94a3b8" : "#64748b",
      accent: dark ? "#60a5fa" : "#2563eb",
      accentSoft: dark ? "rgba(96,165,250,0.22)" : "rgba(37,99,235,0.16)",
      emerald: dark ? "#34d399" : "#059669",
      amber: dark ? "#fbbf24" : "#d97706",
      rose: dark ? "#fb7185" : "#e11d48",
      violet: dark ? "#a78bfa" : "#7c3aed",
      cyan: dark ? "#22d3ee" : "#0891b2",
      wall: dark ? "#334155" : "#1e293b",
    };
  }

  function setInsight(metrics, takeaway) {
    if (metricsEl) metricsEl.textContent = metrics;
    if (takeawayEl) takeawayEl.textContent = takeaway;
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    W = Math.max(240, Math.round(rect.width));
    H = Math.max(240, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    optState.contourDirty = true;
  }

  // =========================================================================
  // 1. PATHFINDING ARENA (A* / Dijkstra / BFS)
  // =========================================================================
  const pathState = {
    cols: 26,
    rows: 17,
    algo: "astar",
    walls: new Set(),
    start: [3, 8],
    goal: [22, 8],
    visitedOrder: [],
    frontier: new Set(),
    path: [],
    animIdx: 0,
    running: false,
    dragMode: null, // 'wall' | 'erase' | 'start' | 'goal'
  };

  function pKey(c, r) {
    return `${c},${r}`;
  }

  function pathRandomMaze() {
    pathState.walls.clear();
    pathState.start = [2, Math.floor(pathState.rows / 2)];
    pathState.goal = [pathState.cols - 3, Math.floor(pathState.rows / 2)];
    const { cols, rows, start, goal } = pathState;

    // Create structured obstacle walls with passages so A* vs BFS contrast is dramatic
    const wallCols = [7, 13, 18];
    for (const wc of wallCols) {
      const gap1 = 2 + Math.floor(Math.random() * 5);
      const gap2 = rows - 3 - Math.floor(Math.random() * 5);
      for (let r = 1; r < rows - 1; r++) {
        if (Math.abs(r - gap1) <= 1 || Math.abs(r - gap2) <= 1) continue;
        if (wc === start[0] && r === start[1]) continue;
        if (wc === goal[0] && r === goal[1]) continue;
        pathState.walls.add(pKey(wc, r));
      }
    }
    // Add scattered blocks
    for (let i = 0; i < 42; i++) {
      const c = Math.floor(Math.random() * cols);
      const r = Math.floor(Math.random() * rows);
      if (Math.hypot(c - start[0], r - start[1]) < 2.2) continue;
      if (Math.hypot(c - goal[0], r - goal[1]) < 2.2) continue;
      pathState.walls.add(pKey(c, r));
    }
    pathSolve();
  }

  function pathClear() {
    pathState.walls.clear();
    pathState.visitedOrder = [];
    pathState.frontier.clear();
    pathState.path = [];
    pathState.animIdx = 0;
    pathState.running = false;
    setInsight("已清空障碍", "用鼠标在网格上画出墙壁迷宫，或拖动绿/红点调整起终点");
  }

  function pathSolve() {
    const { cols, rows, walls, start, goal, algo } = pathState;
    const sk = pKey(start[0], start[1]);
    const gk = pKey(goal[0], goal[1]);
    const dist = new Map([[sk, 0]]);
    const prev = new Map();
    const visited = new Set();
    const visitedOrder = [];

    const h = (c, r) => Math.abs(c - goal[0]) + Math.abs(r - goal[1]);
    const open = [{ c: start[0], r: start[1], g: 0, f: algo === "astar" ? h(start[0], start[1]) : 0 }];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let found = false;

    while (open.length) {
      let cur;
      if (algo === "bfs") {
        cur = open.shift();
      } else {
        let bestIdx = 0;
        for (let i = 1; i < open.length; i++) {
          if (open[i].f < open[bestIdx].f) bestIdx = i;
        }
        cur = open.splice(bestIdx, 1)[0];
      }
      const ck = pKey(cur.c, cur.r);
      if (visited.has(ck)) continue;
      visited.add(ck);
      visitedOrder.push([cur.c, cur.r]);
      if (ck === gk) {
        found = true;
        break;
      }

      for (const [dc, dr] of dirs) {
        const nc = cur.c + dc;
        const nr = cur.r + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nk = pKey(nc, nr);
        if (walls.has(nk) || visited.has(nk)) continue;
        const ng = cur.g + 1;
        if (!dist.has(nk) || ng < dist.get(nk)) {
          dist.set(nk, ng);
          prev.set(nk, ck);
          const nf = algo === "astar" ? ng + h(nc, nr) * 1.05 : ng;
          open.push({ c: nc, r: nr, g: ng, f: nf });
        }
      }
    }

    const path = [];
    if (found) {
      let cur = gk;
      while (cur) {
        const [c, r] = cur.split(",").map(Number);
        path.push([c, r]);
        cur = prev.get(cur);
      }
      path.reverse();
    }

    pathState.visitedOrder = visitedOrder;
    pathState.path = path;
    pathState.animIdx = 0;
    pathState.running = true;
    updatePathInsight(false);
  }

  function updatePathInsight(done) {
    const label = pathState.algo === "astar" ? "A*" : pathState.algo === "dijkstra" ? "Dijkstra" : "BFS";
    const shown = Math.min(pathState.animIdx, pathState.visitedOrder.length);
    const total = pathState.visitedOrder.length;
    const plen = pathState.path.length ? pathState.path.length - 1 : 0;
    const msg =
      pathState.algo === "astar"
        ? "f = g + h 结合已走代价与到终点估距，直奔目标大幅减少盲搜"
        : pathState.algo === "dijkstra"
        ? "按等权代价均匀向外波纹扩散，保证最短路径但探索面积更大"
        : "按层广度优先盲目铺开，无权重图保证最短路但无方向感";
    if (done) {
      setInsight(
        `${label} · 探索 ${total} 格 · ${plen ? `最短路径 ${plen} 步` : "无可达路径"}`,
        msg
      );
    } else {
      setInsight(`${label} 搜索中… ${shown}/${total} 格`, msg);
    }
  }

  function pathCellFromXY(x, y) {
    const pad = 12;
    const cw = (W - pad * 2) / pathState.cols;
    const ch = (H - pad * 2) / pathState.rows;
    const c = Math.floor((x - pad) / cw);
    const r = Math.floor((y - pad) / ch);
    if (c < 0 || c >= pathState.cols || r < 0 || r >= pathState.rows) return null;
    return [c, r];
  }

  function drawPath() {
    const P = palette();
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, W, H);

    const pad = 12;
    const cw = (W - pad * 2) / pathState.cols;
    const ch = (H - pad * 2) / pathState.rows;

    if (pathState.running) {
      const step = Math.max(2, Math.ceil(pathState.visitedOrder.length / 42));
      pathState.animIdx = Math.min(pathState.visitedOrder.length, pathState.animIdx + step);
      if (pathState.animIdx >= pathState.visitedOrder.length) {
        pathState.running = false;
        updatePathInsight(true);
      } else {
        updatePathInsight(false);
      }
    }

    // Draw visited cells
    const total = Math.max(1, pathState.visitedOrder.length);
    for (let i = 0; i < pathState.animIdx; i++) {
      const [c, r] = pathState.visitedOrder[i];
      const t = i / total;
      const isFront = pathState.running && i > pathState.animIdx - 8;
      ctx.fillStyle = isFront
        ? P.cyan
        : P.dark
        ? `rgba(96, 165, 250, ${0.14 + t * 0.24})`
        : `rgba(37, 99, 235, ${0.1 + t * 0.22})`;
      ctx.fillRect(pad + c * cw + 1, pad + r * ch + 1, cw - 2, ch - 2);
    }

    // Draw walls
    ctx.fillStyle = P.wall;
    for (const k of pathState.walls) {
      const [c, r] = k.split(",").map(Number);
      const x = pad + c * cw + 1.5;
      const y = pad + r * ch + 1.5;
      const rw = Math.max(2, cw - 3);
      const rh = Math.max(2, ch - 3);
      ctx.beginPath();
      ctx.roundRect(x, y, rw, rh, 3);
      ctx.fill();
    }

    // Subtle grid lines
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= pathState.cols; c++) {
      const x = Math.round(pad + c * cw) + 0.5;
      ctx.moveTo(x, pad);
      ctx.lineTo(x, H - pad);
    }
    for (let r = 0; r <= pathState.rows; r++) {
      const y = Math.round(pad + r * ch) + 0.5;
      ctx.moveTo(pad, y);
      ctx.lineTo(W - pad, y);
    }
    ctx.stroke();

    // Shortest path line
    if (!pathState.running && pathState.path.length > 1) {
      ctx.save();
      ctx.strokeStyle = P.amber;
      ctx.lineWidth = Math.max(3, Math.min(cw, ch) * 0.34);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      pathState.path.forEach(([c, r], idx) => {
        const px = pad + (c + 0.5) * cw;
        const py = pad + (r + 0.5) * ch;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Start & Goal markers
    const drawNode = ([c, r], color, label) => {
      const cx = pad + (c + 0.5) * cw;
      const cy = pad + (r + 0.5) * ch;
      const rad = Math.min(cw, ch) * 0.42;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${Math.max(9, Math.round(rad * 1.15))}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, cx, cy + 0.5);
    };
    drawNode(pathState.start, P.emerald, "S");
    drawNode(pathState.goal, P.rose, "G");
  }

  // =========================================================================
  // 2. SORTING VISUALIZER (Quick / Merge / Heap / Bubble)
  // =========================================================================
  const sortState = {
    algo: "quick",
    dist: "random",
    count: 42,
    arr: [],
    steps: [],
    stepIdx: 0,
    running: false,
    cmps: 0,
    swaps: 0,
    activeA: -1,
    activeB: -1,
    pivot: -1,
    doneSet: new Set(),
  };

  function sortInit(autoRun = true) {
    const n = sortState.count;
    const arr = [];
    for (let i = 0; i < n; i++) {
      const v = (i + 1) / n;
      arr.push(v);
    }
    if (sortState.dist === "random") {
      for (let i = n - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    } else if (sortState.dist === "reversed") {
      arr.reverse();
    } else if (sortState.dist === "nearly") {
      for (let k = 0; k < 7; k++) {
        const i = Math.floor(Math.random() * n);
        const j = Math.min(n - 1, Math.max(0, i + (Math.random() > 0.5 ? 2 : -2)));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }
    sortState.arr = arr;
    sortState.steps = recordSortSteps([...arr], sortState.algo);
    sortState.stepIdx = 0;
    sortState.cmps = 0;
    sortState.swaps = 0;
    sortState.activeA = -1;
    sortState.activeB = -1;
    sortState.pivot = -1;
    sortState.doneSet = new Set();
    sortState.running = autoRun;
    updateSortInsight();
  }

  function recordSortSteps(a, algo) {
    const steps = [];
    const n = a.length;

    if (algo === "bubble") {
      for (let i = 0; i < n; i++) {
        let swapped = false;
        for (let j = 0; j < n - i - 1; j++) {
          steps.push({ t: "cmp", a: j, b: j + 1 });
          if (a[j] > a[j + 1]) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            steps.push({ t: "swap", a: j, b: j + 1 });
            swapped = true;
          }
        }
        steps.push({ t: "done", a: n - i - 1 });
        if (!swapped) {
          for (let k = 0; k < n - i - 1; k++) steps.push({ t: "done", a: k });
          break;
        }
      }
    } else if (algo === "quick") {
      function qs(lo, hi) {
        if (lo > hi) return;
        if (lo === hi) {
          steps.push({ t: "done", a: lo });
          return;
        }
        const pivotVal = a[hi];
        let i = lo;
        for (let j = lo; j < hi; j++) {
          steps.push({ t: "cmp", a: j, b: hi, p: hi });
          if (a[j] < pivotVal) {
            if (i !== j) {
              [a[i], a[j]] = [a[j], a[i]];
              steps.push({ t: "swap", a: i, b: j, p: hi });
            }
            i++;
          }
        }
        [a[i], a[hi]] = [a[hi], a[i]];
        steps.push({ t: "swap", a: i, b: hi, p: i });
        steps.push({ t: "done", a: i });
        qs(lo, i - 1);
        qs(i + 1, hi);
      }
      qs(0, n - 1);
    } else if (algo === "merge") {
      function ms(lo, hi) {
        if (lo >= hi) return;
        const mid = (lo + hi) >> 1;
        ms(lo, mid);
        ms(mid + 1, hi);
        const left = a.slice(lo, mid + 1);
        const right = a.slice(mid + 1, hi + 1);
        let i = 0;
        let j = 0;
        let k = lo;
        while (i < left.length && j < right.length) {
          steps.push({ t: "cmp", a: lo + i, b: mid + 1 + j });
          if (left[i] <= right[j]) {
            a[k] = left[i++];
          } else {
            a[k] = right[j++];
          }
          steps.push({ t: "set", a: k, v: a[k] });
          k++;
        }
        while (i < left.length) {
          a[k] = left[i++];
          steps.push({ t: "set", a: k, v: a[k] });
          k++;
        }
        while (j < right.length) {
          a[k] = right[j++];
          steps.push({ t: "set", a: k, v: a[k] });
          k++;
        }
      }
      ms(0, n - 1);
      for (let i = 0; i < n; i++) steps.push({ t: "done", a: i });
    } else if (algo === "heap") {
      function sift(size, root) {
        let largest = root;
        const l = 2 * root + 1;
        const r = 2 * root + 2;
        if (l < size) {
          steps.push({ t: "cmp", a: l, b: largest });
          if (a[l] > a[largest]) largest = l;
        }
        if (r < size) {
          steps.push({ t: "cmp", a: r, b: largest });
          if (a[r] > a[largest]) largest = r;
        }
        if (largest !== root) {
          [a[root], a[largest]] = [a[largest], a[root]];
          steps.push({ t: "swap", a: root, b: largest });
          sift(size, largest);
        }
      }
      for (let i = (n >> 1) - 1; i >= 0; i--) sift(n, i);
      for (let end = n - 1; end > 0; end--) {
        [a[0], a[end]] = [a[end], a[0]];
        steps.push({ t: "swap", a: 0, b: end });
        steps.push({ t: "done", a: end });
        sift(end, 0);
      }
      steps.push({ t: "done", a: 0 });
    }
    return steps;
  }

  function updateSortInsight() {
    const meta = {
      quick: ["快排 QuickSort", "O(n log n) 平均 / 逆序退化 O(n²)", "选基准 partition 分治，随机数据极快，但有序/逆序选尾基准会退化"],
      merge: ["归并 MergeSort", "稳定 O(n log n)", "先递归二分再双指针有序合并，任何输入分布耗时都很稳"],
      heap: ["堆排 HeapSort", "原地 O(n log n)", "构建大顶堆反复把最大值沉到末尾，额外空间 O(1)"],
      bubble: ["冒泡 BubbleSort", "O(n²)", "相邻元素反复比较交换，近乎有序时提前终止很快，随机数据明显慢"],
    }[sortState.algo];
    setInsight(
      `${meta[0]} · 比较 ${sortState.cmps} 次 · 写入/交换 ${sortState.swaps} 次 · ${meta[1]}`,
      meta[2]
    );
  }

  function drawSort() {
    const P = palette();
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, W, H);

    if (sortState.running && sortState.stepIdx < sortState.steps.length) {
      const speed = sortState.algo === "bubble" ? 6 : 3;
      for (let s = 0; s < speed && sortState.stepIdx < sortState.steps.length; s++) {
        const st = sortState.steps[sortState.stepIdx++];
        sortState.pivot = st.p !== undefined ? st.p : -1;
        if (st.t === "cmp") {
          sortState.cmps++;
          sortState.activeA = st.a;
          sortState.activeB = st.b;
        } else if (st.t === "swap") {
          sortState.swaps++;
          [sortState.arr[st.a], sortState.arr[st.b]] = [sortState.arr[st.b], sortState.arr[st.a]];
          sortState.activeA = st.a;
          sortState.activeB = st.b;
        } else if (st.t === "set") {
          sortState.swaps++;
          sortState.arr[st.a] = st.v;
          sortState.activeA = st.a;
          sortState.activeB = -1;
        } else if (st.t === "done") {
          sortState.doneSet.add(st.a);
        }
      }
      if (sortState.stepIdx >= sortState.steps.length) {
        sortState.running = false;
        sortState.activeA = -1;
        sortState.activeB = -1;
        sortState.pivot = -1;
        for (let i = 0; i < sortState.arr.length; i++) sortState.doneSet.add(i);
      }
      updateSortInsight();
    }

    const padX = 16;
    const padTop = 20;
    const padBot = 16;
    const n = sortState.arr.length;
    const gap = Math.max(1.5, Math.min(3.5, (W - padX * 2) / n * 0.22));
    const bw = (W - padX * 2 - gap * (n - 1)) / n;
    const maxH = H - padTop - padBot;

    for (let i = 0; i < n; i++) {
      const v = sortState.arr[i];
      const bh = Math.max(6, v * maxH);
      const x = padX + i * (bw + gap);
      const y = H - padBot - bh;

      let fill = P.dark ? "rgba(148,163,184,0.34)" : "rgba(15,23,42,0.18)";
      if (sortState.doneSet.has(i)) fill = P.emerald;
      if (i === sortState.pivot) fill = P.violet;
      if (i === sortState.activeA || i === sortState.activeB) fill = P.rose;

      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x, y, Math.max(2, bw), bh, [4, 4, 1, 1]);
      ctx.fill();
    }
  }

  // =========================================================================
  // 3. ATTENTION LAB (Q·K / √d_k → Softmax Disambiguation)
  // =========================================================================
  const ATTN_SENTENCES = [
    {
      label: "tired 句（指代动物）",
      tokens: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "tired"],
      defaultQ: 7,
      // Pre-softmax raw Q·K logits for key tokens (calibrated to real BERT/Transformer Layer-5 anaphora head)
      logitsFor(q) {
        const base = Array(11).fill(0.15);
        base[q] = 1.05;
        if (q === 7) {
          // "it" attends strongly to "animal" (1) and "tired" (10)
          base[1] = 2.85;
          base[10] = 1.75;
          base[5] = 0.72;
          base[7] = 0.9;
        } else if (q === 10) {
          base[1] = 2.4;
          base[7] = 2.1;
          base[9] = 1.3;
        } else if (q === 3) {
          base[1] = 2.2;
          base[5] = 2.5;
          base[2] = 1.5;
        } else {
          if (q > 0) base[q - 1] = 1.4;
          if (q < 10) base[q + 1] = 1.35;
          base[1] = Math.max(base[1], 1.1);
          base[5] = Math.max(base[5], 0.95);
        }
        return base;
      },
    },
    {
      label: "wide 句（指代街道）",
      tokens: ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "too", "wide"],
      defaultQ: 7,
      logitsFor(q) {
        const base = Array(11).fill(0.15);
        base[q] = 1.05;
        if (q === 7) {
          // "it" flips cleanly to "street" (5) and "wide" (10)!
          base[5] = 2.95;
          base[10] = 1.85;
          base[1] = 0.65;
          base[7] = 0.9;
        } else if (q === 10) {
          base[5] = 2.55;
          base[7] = 2.15;
          base[9] = 1.3;
        } else if (q === 3) {
          base[1] = 2.1;
          base[5] = 2.6;
          base[2] = 1.5;
        } else {
          if (q > 0) base[q - 1] = 1.4;
          if (q < 10) base[q + 1] = 1.35;
          base[5] = Math.max(base[5], 1.15);
          base[1] = Math.max(base[1], 0.9);
        }
        return base;
      },
    },
  ];

  const attnState = {
    sentIdx: 0,
    queryIdx: 7,
    scale: 1.0, // simulates multiplying Q·K before softmax (large = unscaled large d_k!)
    chipRects: [],
  };

  function softmax(logits, scale) {
    const scaled = logits.map((v) => v * scale);
    const maxV = Math.max(...scaled);
    const exps = scaled.map((v) => Math.exp(v - maxV));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((v) => v / sum);
  }

  function updateAttnInsight() {
    const sent = ATTN_SENTENCES[attnState.sentIdx];
    const weights = softmax(sent.logitsFor(attnState.queryIdx), attnState.scale);
    let maxIdx = 0;
    let entropy = 0;
    weights.forEach((w, i) => {
      if (w > weights[maxIdx]) maxIdx = i;
      if (w > 1e-9) entropy -= w * Math.log2(w);
    });
    const qTok = sent.tokens[attnState.queryIdx];
    const topTok = sent.tokens[maxIdx];
    const pct = (weights[maxIdx] * 100).toFixed(1);
    const scaleNote =
      attnState.scale >= 2.2
        ? "缩放过大（未除 √d_k）→ Softmax 塌缩成独热尖峰，反向传播梯度趋近于 0！"
        : attnState.scale <= 0.45
        ? "缩放过小 → 注意力趋近均匀平均，模型分辨不出谁是关键上下文"
        : `点击/悬停任意词切换 Query；把 tired 换成 wide，看 "it" 如何从 animal 切到 street`;
    setInsight(`Query="${qTok}" → Top Key="${topTok}" (${pct}%) · 熵 H=${entropy.toFixed(2)} bits`, scaleNote);
  }

  function drawAttn() {
    const P = palette();
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, W, H);

    const sent = ATTN_SENTENCES[attnState.sentIdx];
    const tokens = sent.tokens;
    const weights = softmax(sent.logitsFor(attnState.queryIdx), attnState.scale);

    // Compute token chip layout (single centered row, auto-sized to canvas width)
    const padX = 12;
    const availW = W - padX * 2;
    const chipGap = Math.max(3, Math.min(7, availW * 0.008));
    const fontSize = Math.max(9.5, Math.min(13, availW / 44));
    ctx.font = `600 ${fontSize}px "Inter", sans-serif`;

    const rawWidths = tokens.map((t) => ctx.measureText(t).width + 12);
    const totalRaw = rawWidths.reduce((a, b) => a + b, 0) + chipGap * (tokens.length - 1);
    const shrink = totalRaw > availW ? availW / totalRaw : 1;
    const widths = rawWidths.map((w) => w * shrink);
    const finalTotal = widths.reduce((a, b) => a + b, 0) + chipGap * (tokens.length - 1);

    const chipY = Math.round(H * 0.16);
    const chipH = Math.round(Math.max(24, fontSize * 2.1));
    let curX = (W - finalTotal) / 2;
    attnState.chipRects = [];

    for (let i = 0; i < tokens.length; i++) {
      attnState.chipRects.push({ x: curX, y: chipY, w: widths[i], h: chipH, cx: curX + widths[i] / 2 });
      curX += widths[i] + chipGap;
    }

    // Draw curved Bezier Attention Arcs below the token row
    const qRect = attnState.chipRects[attnState.queryIdx];
    const arcBaseY = chipY + chipH + 4;
    const maxArcDepth = H * 0.34;

    for (let i = 0; i < tokens.length; i++) {
      const w = weights[i];
      if (w < 0.015) continue;
      const kRect = attnState.chipRects[i];
      const dist = Math.abs(kRect.cx - qRect.cx);
      const depth = Math.min(maxArcDepth, 22 + dist * 0.32);

      ctx.save();
      ctx.strokeStyle = i === attnState.queryIdx ? P.violet : P.accent;
      ctx.globalAlpha = Math.min(0.95, 0.14 + w * 1.15);
      ctx.lineWidth = Math.max(1.2, w * 9.5);
      ctx.beginPath();
      if (i === attnState.queryIdx) {
        ctx.arc(qRect.cx, arcBaseY + 8, 10, 0, Math.PI, false);
      } else {
        ctx.moveTo(qRect.cx, arcBaseY);
        ctx.bezierCurveTo(qRect.cx, arcBaseY + depth, kRect.cx, arcBaseY + depth, kRect.cx, arcBaseY);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Draw Token Chips
    ctx.font = `600 ${fontSize * Math.min(1, shrink * 1.05)}px "Inter", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < tokens.length; i++) {
      const r = attnState.chipRects[i];
      const w = weights[i];
      const isQ = i === attnState.queryIdx;

      ctx.fillStyle = isQ
        ? P.accent
        : P.dark
        ? `rgba(96, 165, 250, ${0.08 + w * 0.48})`
        : `rgba(37, 99, 235, ${0.05 + w * 0.35})`;
      ctx.strokeStyle = isQ ? P.accent : w > 0.2 ? P.accent : P.grid;
      ctx.lineWidth = isQ ? 1.8 : 1;
      ctx.beginPath();
      ctx.roundRect(r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isQ ? "#ffffff" : P.ink;
      ctx.fillText(tokens[i], r.cx, r.y + r.h / 2 + 0.5);
    }

    // Lower section: Softmax Weight Bar Chart
    const barTop = H * 0.64;
    const barBot = H - 24;
    const barMaxH = Math.max(30, barBot - barTop);

    ctx.fillStyle = P.muted;
    ctx.font = `600 10px "JetBrains Mono", monospace`;
    ctx.textAlign = "left";
    ctx.fillText(`SOFTMAX(Q·K × ${attnState.scale.toFixed(2)}) WEIGHT DISTRIBUTION`, padX, barTop - 10);

    for (let i = 0; i < tokens.length; i++) {
      const r = attnState.chipRects[i];
      const w = weights[i];
      const bh = Math.max(3, w * barMaxH);
      const bw = Math.max(8, r.w * 0.68);
      const bx = r.cx - bw / 2;
      const by = barBot - bh;

      ctx.fillStyle = i === attnState.queryIdx ? P.violet : w > 0.2 ? P.accent : P.accentSoft;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, [4, 4, 1, 1]);
      ctx.fill();

      if (w >= 0.08) {
        ctx.fillStyle = P.ink;
        ctx.font = `600 9.5px "JetBrains Mono", monospace`;
        ctx.textAlign = "center";
        ctx.fillText(`${Math.round(w * 100)}%`, r.cx, by - 6);
      }

      ctx.fillStyle = P.muted;
      ctx.font = `500 9px "Inter", sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(tokens[i].slice(0, 6), r.cx, barBot + 11);
    }
  }

  // =========================================================================
  // 4. OPTIMIZER RACE (SGD vs Momentum vs Adam)
  // =========================================================================
  const OPT_LANDSCAPES = {
    valley: {
      name: "狭长山谷",
      min: [0.68, 0.0],
      start: [-0.78, 0.56],
      f(x, y) {
        return 0.14 * (x - 0.68) ** 2 + 2.6 * y * y;
      },
      grad(x, y) {
        return [0.28 * (x - 0.68), 5.2 * y];
      },
      takeaway: "狭长山谷里 SGD 沿陡壁剧烈锯齿震荡；Momentum 借惯性消抖，Adam 自适应缩放直抵谷底",
    },
    saddle: {
      name: "鞍点地形",
      min: [0.0, 0.78],
      start: [-0.62, 0.06],
      f(x, y) {
        return 0.9 * x * x - 1.25 * y * y + 0.95 * y ** 4 + 0.5;
      },
      grad(x, y) {
        return [1.8 * x, -2.5 * y + 3.8 * y ** 3];
      },
      takeaway: "靠近鞍点 (0,0) 时梯度极小，SGD 容易停滞；Adam 与 Momentum 能快速逃离鞍点",
    },
    double: {
      name: "双峰陷阱",
      min: [0.62, -0.25],
      start: [-0.72, 0.35],
      f(x, y) {
        const g1 = -1.1 * Math.exp(-((x + 0.45) ** 2 + (y - 0.2) ** 2) * 3.8);
        const g2 = -1.9 * Math.exp(-((x - 0.62) ** 2 + (y + 0.25) ** 2) * 2.8);
        return 0.32 * (x * x + y * y) + g1 + g2 + 2.0;
      },
      grad(x, y) {
        const e = 1e-4;
        const dx = (this.f(x + e, y) - this.f(x - e, y)) / (2 * e);
        const dy = (this.f(x, y + e) - this.f(x, y - e)) / (2 * e);
        return [dx, dy];
      },
      takeaway: "在多峰非凸地形上点不同起点：看 Momentum 如何凭惯性冲出局部极小陷阱",
    },
  };

  const optState = {
    kind: "valley",
    contourCanvas: document.createElement("canvas"),
    contourDirty: true,
    step: 0,
    running: false,
    runners: [],
  };

  function optSpawn(sx, sy) {
    const land = OPT_LANDSCAPES[optState.kind];
    const x0 = sx !== undefined ? sx : land.start[0];
    const y0 = sy !== undefined ? sy : land.start[1];
    optState.step = 0;
    optState.running = true;
    optState.runners = [
      { id: "SGD", color: "#e11d48", x: x0, y: y0, vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, trail: [[x0, y0]] },
      { id: "Mom", color: "#d97706", x: x0, y: y0, vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, trail: [[x0, y0]] },
      { id: "Adam", color: "#2563eb", x: x0, y: y0, vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, trail: [[x0, y0]] },
    ];
    updateOptInsight();
  }

  function optStepAll() {
    if (!optState.running) return;
    const land = OPT_LANDSCAPES[optState.kind];
    optState.step++;
    const t = optState.step;

    for (const r of optState.runners) {
      const [gx, gy] = land.grad(r.x, r.y);
      if (r.id === "SGD") {
        const lr = optState.kind === "valley" ? 0.34 : 0.08;
        r.x -= lr * gx;
        r.y -= lr * gy;
      } else if (r.id === "Mom") {
        const lr = optState.kind === "valley" ? 0.12 : 0.06;
        const beta = 0.86;
        r.vx = beta * r.vx + gx;
        r.vy = beta * r.vy + gy;
        r.x -= lr * r.vx;
        r.y -= lr * r.vy;
      } else {
        const lr = 0.055;
        const b1 = 0.9;
        const b2 = 0.999;
        const eps = 1e-8;
        r.mx = b1 * r.mx + (1 - b1) * gx;
        r.my = b1 * r.my + (1 - b1) * gy;
        r.sx = b2 * r.sx + (1 - b2) * gx * gx;
        r.sy = b2 * r.sy + (1 - b2) * gy * gy;
        const mxHat = r.mx / (1 - b1 ** t);
        const myHat = r.my / (1 - b1 ** t);
        const sxHat = r.sx / (1 - b2 ** t);
        const syHat = r.sy / (1 - b2 ** t);
        r.x -= (lr * mxHat) / (Math.sqrt(sxHat) + eps);
        r.y -= (lr * myHat) / (Math.sqrt(syHat) + eps);
      }
      r.x = Math.max(-0.98, Math.min(0.98, r.x));
      r.y = Math.max(-0.98, Math.min(0.98, r.y));
      r.trail.push([r.x, r.y]);
      if (r.trail.length > 160) r.trail.shift();
    }

    if (optState.step >= 130) optState.running = false;
    updateOptInsight();
  }

  function updateOptInsight() {
    const land = OPT_LANDSCAPES[optState.kind];
    const parts = optState.runners.map((r) => `${r.id} ${land.f(r.x, r.y).toFixed(2)}`);
    setInsight(`Step ${optState.step} · Loss: ${parts.join(" · ")}`, land.takeaway);
  }

  function renderOptContour() {
    const c = optState.contourCanvas;
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    const img = g.createImageData(W, H);
    const data = img.data;
    const land = OPT_LANDSCAPES[optState.kind];
    const dark = isInk();

    const vals = new Float32Array(W * H);
    let minV = Infinity;
    let maxV = -Infinity;
    for (let py = 0; py < H; py++) {
      const y = (py / H) * 2 - 1;
      for (let px = 0; px < W; px++) {
        const x = (px / W) * 2 - 1;
        const v = land.f(x, y);
        vals[py * W + px] = v;
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
      }
    }
    const span = Math.max(1e-5, maxV - minV);

    for (let i = 0; i < vals.length; i++) {
      const norm = Math.sqrt(Math.max(0, (vals[i] - minV) / span));
      const band = Math.abs(((norm * 14) % 1) - 0.5);
      const isLine = band < 0.055;
      const idx = i * 4;
      if (dark) {
        const r = Math.round(14 + norm * 32 + (isLine ? 18 : 0));
        const gr = Math.round(20 + norm * 38 + (isLine ? 22 : 0));
        const b = Math.round(38 + (1 - norm) * 46 + (isLine ? 28 : 0));
        data[idx] = r;
        data[idx + 1] = gr;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      } else {
        const r = Math.round(224 + norm * 28 - (isLine ? 16 : 0));
        const gr = Math.round(234 + norm * 19 - (isLine ? 14 : 0));
        const b = Math.round(255 - norm * 6 - (isLine ? 8 : 0));
        data[idx] = r;
        data[idx + 1] = gr;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    optState.contourDirty = false;
  }

  function drawOpt() {
    if (optState.contourDirty || optState.contourCanvas.width !== W || optState.contourCanvas.height !== H) {
      renderOptContour();
    }
    ctx.drawImage(optState.contourCanvas, 0, 0, W, H);
    if (optState.running) optStepAll();

    const P = palette();
    const land = OPT_LANDSCAPES[optState.kind];
    const toPx = (x, y) => [((x + 1) / 2) * W, ((y + 1) / 2) * H];

    // Global minimum star
    const [mx, my] = toPx(land.min[0], land.min[1]);
    ctx.save();
    ctx.strokeStyle = P.emerald;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = P.emerald;
    ctx.beginPath();
    ctx.arc(mx, my, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Trails + Balls
    for (const r of optState.runners) {
      if (r.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.4;
        ctx.lineJoin = "round";
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        r.trail.forEach(([tx, ty], idx) => {
          const [px, py] = toPx(tx, ty);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
      }
      const [bx, by] = toPx(r.x, r.y);
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // =========================================================================
  // 5. CLUSTERING PLAYGROUND (K-Means vs DBSCAN)
  // =========================================================================
  const CLUSTER_COLORS = ["#2563eb", "#e11d48", "#059669", "#d97706", "#7c3aed"];
  const clusterState = {
    algo: "dbscan",
    preset: "moons",
    points: [], // { x, y, c } in [0..1]
    centroids: [], // { x, y, trail: [] }
    iter: 0,
    running: false,
    tick: 0,
  };

  function clusterGenerate(preset = clusterState.preset) {
    clusterState.preset = preset;
    const pts = [];
    const randn = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.65;

    if (preset === "moons") {
      for (let i = 0; i < 42; i++) {
        const a = (i / 41) * Math.PI;
        pts.push({ x: 0.36 + Math.cos(a) * 0.24 + randn() * 0.03, y: 0.56 - Math.sin(a) * 0.24 + randn() * 0.03, c: -1 });
      }
      for (let i = 0; i < 42; i++) {
        const a = (i / 41) * Math.PI;
        pts.push({ x: 0.62 + Math.cos(a) * 0.24 + randn() * 0.03, y: 0.44 + Math.sin(a) * 0.24 + randn() * 0.03, c: -1 });
      }
      // 2 noise outliers
      pts.push({ x: 0.14, y: 0.18, c: -1 }, { x: 0.88, y: 0.82, c: -1 });
    } else if (preset === "rings") {
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2;
        pts.push({ x: 0.5 + Math.cos(a) * 0.13 + randn() * 0.018, y: 0.5 + Math.sin(a) * 0.15 + randn() * 0.018, c: -1 });
      }
      for (let i = 0; i < 54; i++) {
        const a = (i / 54) * Math.PI * 2;
        pts.push({ x: 0.5 + Math.cos(a) * 0.33 + randn() * 0.022, y: 0.5 + Math.sin(a) * 0.35 + randn() * 0.022, c: -1 });
      }
    } else {
      const centers = [
        [0.26, 0.32],
        [0.72, 0.34],
        [0.5, 0.74],
      ];
      for (const [cx, cy] of centers) {
        for (let i = 0; i < 28; i++) {
          pts.push({ x: cx + randn() * 0.11, y: cy + randn() * 0.11, c: -1 });
        }
      }
    }
    clusterState.points = pts.map((p) => ({
      x: Math.max(0.06, Math.min(0.94, p.x)),
      y: Math.max(0.08, Math.min(0.92, p.y)),
      c: -1,
    }));
    clusterRun();
  }

  function clusterRun() {
    clusterState.iter = 0;
    clusterState.tick = 0;
    clusterState.points.forEach((p) => (p.c = -1));
    if (clusterState.algo === "kmeans") {
      const k = clusterState.preset === "blobs" ? 3 : 2;
      clusterState.centroids = [];
      for (let i = 0; i < k; i++) {
        const pick = clusterState.points[Math.floor((i + 0.5) * (clusterState.points.length / k))] || { x: 0.3 + i * 0.3, y: 0.5 };
        clusterState.centroids.push({ x: pick.x + (Math.random() - 0.5) * 0.08, y: pick.y + (Math.random() - 0.5) * 0.08, trail: [] });
      }
      clusterState.running = true;
    } else {
      clusterState.centroids = [];
      runDbscan();
      clusterState.running = false;
    }
    updateClusterInsight();
  }

  function stepKMeans() {
    const { points, centroids } = clusterState;
    if (!points.length || !centroids.length) {
      clusterState.running = false;
      return;
    }
    for (const p of points) {
      let best = 0;
      let bestD = Infinity;
      centroids.forEach((c, idx) => {
        const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = idx;
        }
      });
      p.c = best;
    }
    let moved = 0;
    centroids.forEach((c, idx) => {
      c.trail.push([c.x, c.y]);
      let sx = 0;
      let sy = 0;
      let cnt = 0;
      for (const p of points) {
        if (p.c === idx) {
          sx += p.x;
          sy += p.y;
          cnt++;
        }
      }
      if (cnt > 0) {
        const nx = sx / cnt;
        const ny = sy / cnt;
        moved += Math.hypot(nx - c.x, ny - c.y);
        c.x = nx;
        c.y = ny;
      }
    });
    clusterState.iter++;
    if (moved < 0.002 || clusterState.iter >= 14) clusterState.running = false;
    updateClusterInsight();
  }

  function runDbscan() {
    const pts = clusterState.points;
    const eps = clusterState.preset === "rings" ? 0.095 : 0.115;
    const minPts = 4;
    const visited = new Uint8Array(pts.length);
    let cid = 0;

    const neighbors = (idx) => {
      const res = [];
      const a = pts[idx];
      for (let j = 0; j < pts.length; j++) {
        if (Math.hypot(a.x - pts[j].x, a.y - pts[j].y) <= eps) res.push(j);
      }
      return res;
    };

    for (let i = 0; i < pts.length; i++) {
      if (visited[i]) continue;
      visited[i] = 1;
      const nb = neighbors(i);
      if (nb.length < minPts) {
        pts[i].c = -2; // noise
        continue;
      }
      pts[i].c = cid;
      const queue = [...nb];
      while (queue.length) {
        const j = queue.shift();
        if (!visited[j]) {
          visited[j] = 1;
          const nb2 = neighbors(j);
          if (nb2.length >= minPts) {
            for (const x of nb2) if (!visited[x]) queue.push(x);
          }
        }
        if (pts[j].c < 0) pts[j].c = cid;
      }
      cid++;
    }
  }

  function updateClusterInsight() {
    const pts = clusterState.points;
    const clusters = new Set(pts.filter((p) => p.c >= 0).map((p) => p.c)).size;
    const noise = pts.filter((p) => p.c === -2).length;
    if (clusterState.algo === "kmeans") {
      const note =
        clusterState.preset === "blobs"
          ? "球形多簇分布下 K-Means 迭代几步就稳稳收敛到质心"
          : "注意看！K-Means 只能画线性 Voronoi 边界，面对双月牙/同心圆必然硬切翻车";
      setInsight(`K-Means (K=${clusterState.centroids.length}) · 迭代 ${clusterState.iter} 轮 · ${pts.length} 点`, note);
    } else {
      setInsight(
        `DBSCAN · 自动发现 ${clusters} 簇 · 噪点 ${noise} 个 · ${pts.length} 点`,
        "按邻域密度连通扩张，无需预设 K，能完美切分月牙/同心圆并自动标出离群噪点"
      );
    }
  }

  function drawCluster() {
    const P = palette();
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, W, H);

    if (clusterState.running && clusterState.algo === "kmeans") {
      clusterState.tick++;
      if (clusterState.tick % 14 === 0) stepKMeans();
    }

    // Soft Voronoi background for K-Means
    if (clusterState.algo === "kmeans" && clusterState.centroids.length) {
      const step = 10;
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          const nx = x / W;
          const ny = y / H;
          let best = 0;
          let bestD = Infinity;
          clusterState.centroids.forEach((c, idx) => {
            const d = (nx - c.x) ** 2 + (ny - c.y) ** 2;
            if (d < bestD) {
              bestD = d;
              best = idx;
            }
          });
          ctx.fillStyle = CLUSTER_COLORS[best % CLUSTER_COLORS.length];
          ctx.globalAlpha = P.dark ? 0.08 : 0.055;
          ctx.fillRect(x, y, step, step);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Data points
    for (const p of clusterState.points) {
      const px = p.x * W;
      const py = p.y * H;
      if (p.c === -2) {
        ctx.strokeStyle = P.muted;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.c >= 0 ? CLUSTER_COLORS[p.c % CLUSTER_COLORS.length] : P.muted;
        ctx.beginPath();
        ctx.arc(px, py, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // K-Means centroids & movement trails
    if (clusterState.algo === "kmeans") {
      clusterState.centroids.forEach((c, idx) => {
        const col = CLUSTER_COLORS[idx % CLUSTER_COLORS.length];
        if (c.trail.length) {
          ctx.save();
          ctx.strokeStyle = col;
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          c.trail.forEach(([tx, ty], i) => {
            if (i === 0) ctx.moveTo(tx * W, ty * H);
            else ctx.lineTo(tx * W, ty * H);
          });
          ctx.lineTo(c.x * W, c.y * H);
          ctx.stroke();
          ctx.restore();
        }
        const cx = c.x * W;
        const cy = c.y * H;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 7, cy);
        ctx.lineTo(cx + 7, cy);
        ctx.moveTo(cx, cy - 7);
        ctx.lineTo(cx, cy + 7);
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - 7, cy);
        ctx.lineTo(cx + 7, cy);
        ctx.moveTo(cx, cy - 7);
        ctx.lineTo(cx, cy + 7);
        ctx.stroke();
      });
    }
  }

  // =========================================================================
  // 6. 1D BAYESIAN OPTIMIZATION (Exact RBF Gaussian Process + UCB)
  // =========================================================================
  const boState = {
    seed: 0,
    kappa: 2.0,
    samples: [], // { x, y }
    autoLeft: 0,
    autoTick: 0,
    nextX: 0.5,
  };

  function boTrueFn(x) {
    const s = boState.seed;
    const raw =
      0.55 * Math.sin((x * 3.1 + 0.2 + s * 0.7) * Math.PI) +
      0.38 * Math.cos((x * 5.2 - 0.4 + s * 1.1) * Math.PI) +
      0.32 * Math.exp(-((x - (0.72 - (s % 2) * 0.44)) ** 2) / 0.014);
    return 0.48 + raw * 0.34;
  }

  function boReset(newSeed = false) {
    if (newSeed) boState.seed = (boState.seed + 1) % 6;
    boState.samples = [
      { x: 0.16, y: boTrueFn(0.16) },
      { x: 0.84, y: boTrueFn(0.84) },
    ];
    boState.autoLeft = 0;
    boComputeAndInsight();
  }

  function solveLinear(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let i = 0; i < n; i++) {
      let maxR = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[maxR][i])) maxR = r;
      [M[i], M[maxR]] = [M[maxR], M[i]];
      const piv = M[i][i] || 1e-9;
      for (let j = i; j <= n; j++) M[i][j] /= piv;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = M[r][i];
        for (let j = i; j <= n; j++) M[r][j] -= f * M[i][j];
      }
    }
    return M.map((row) => row[n]);
  }

  function boPosterior(gridN = 120) {
    const xs = Array.from({ length: gridN }, (_, i) => i / (gridN - 1));
    const obs = boState.samples;
    const n = obs.length;
    const ls = 0.12;
    const k = (a, b) => Math.exp(-((a - b) ** 2) / (2 * ls * ls));

    if (n === 0) {
      return { xs, mean: xs.map(() => 0.5), std: xs.map(() => 0.35), ucb: xs.map(() => 0.5 + boState.kappa * 0.35), bestIdx: 60 };
    }

    const K = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => k(obs[i].x, obs[j].x) + (i === j ? 1e-4 : 0))
    );
    const yMean = 0.5;
    const yVec = obs.map((o) => o.y - yMean);
    const alpha = solveLinear(K, yVec);

    const mean = [];
    const std = [];
    const ucb = [];
    let bestIdx = 0;
    let bestUcb = -Infinity;

    for (let g = 0; g < gridN; g++) {
      const x = xs[g];
      const kv = obs.map((o) => k(x, o.x));
      let mu = yMean;
      for (let i = 0; i < n; i++) mu += kv[i] * alpha[i];
      const v = solveLinear(K, kv);
      let kvk = 0;
      for (let i = 0; i < n; i++) kvk += kv[i] * v[i];
      const varVal = Math.max(1e-5, 1.0 - kvk);
      const sd = Math.sqrt(varVal) * 0.34;
      const acq = mu + boState.kappa * sd;
      mean.push(mu);
      std.push(sd);
      ucb.push(acq);
      if (acq > bestUcb) {
        bestUcb = acq;
        bestIdx = g;
      }
    }
    boState.nextX = xs[bestIdx];
    return { xs, mean, std, ucb, bestIdx };
  }

  function boAddSample(x) {
    const cx = Math.max(0.02, Math.min(0.98, x));
    if (boState.samples.length >= 22) return;
    boState.samples.push({ x: cx, y: boTrueFn(cx) });
    boComputeAndInsight();
  }

  function boComputeAndInsight() {
    boPosterior(90);
    const bestY = boState.samples.reduce((m, s) => Math.max(m, s.y), 0);
    setInsight(
      `已采样 ${boState.samples.length} 点 · 当前最优 ${bestY.toFixed(3)} · 下一建议 x=${boState.nextX.toFixed(2)} (κ=${boState.kappa.toFixed(1)})`,
      "蓝色阴影越宽=越不确定；调大 κ 鼓励探索盲区，调小 κ 聚焦高分附近精挖（点击任意 x 手动采样）"
    );
  }

  function drawBO() {
    const P = palette();
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, W, H);

    if (boState.autoLeft > 0) {
      boState.autoTick++;
      if (boState.autoTick % 26 === 0) {
        boAddSample(boState.nextX);
        boState.autoLeft--;
      }
    }

    const padX = 18;
    const topY = 18;
    const splitY = Math.round(H * 0.68);
    const acqTop = splitY + 18;
    const botY = H - 16;
    const plotW = W - padX * 2;
    const plotH = splitY - topY;
    const acqH = botY - acqTop;

    const toX = (x) => padX + x * plotW;
    const toY = (y) => topY + (1 - Math.max(-0.1, Math.min(1.15, y))) * plotH;

    const { xs, mean, std, ucb, bestIdx } = boPosterior(110);

    // Subtle divider
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, splitY + 4);
    ctx.lineTo(W - padX, splitY + 4);
    ctx.stroke();

    // 1. Confidence band ±2σ
    ctx.fillStyle = P.accentSoft;
    ctx.beginPath();
    xs.forEach((x, i) => {
      const px = toX(x);
      const py = toY(mean[i] + 1.8 * std[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    for (let i = xs.length - 1; i >= 0; i--) {
      ctx.lineTo(toX(xs[i]), toY(mean[i] - 1.8 * std[i]));
    }
    ctx.closePath();
    ctx.fill();

    // 2. Hidden true objective (subtle dashed line)
    ctx.save();
    ctx.strokeStyle = P.muted;
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    xs.forEach((x, i) => {
      const px = toX(x);
      const py = toY(boTrueFn(x));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();

    // 3. GP Posterior Mean curve
    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    xs.forEach((x, i) => {
      const px = toX(x);
      const py = toY(mean[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // 4. Next UCB vertical guide line
    const nextPx = toX(xs[bestIdx]);
    ctx.save();
    ctx.strokeStyle = P.amber;
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(nextPx, topY);
    ctx.lineTo(nextPx, botY);
    ctx.stroke();
    ctx.restore();

    // 5. Observed sample dots
    boState.samples.forEach((s, idx) => {
      const px = toX(s.x);
      const py = toY(s.y);
      const isLast = idx === boState.samples.length - 1;
      ctx.fillStyle = isLast ? P.emerald : P.accent;
      ctx.beginPath();
      ctx.arc(px, py, isLast ? 5.5 : 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    });

    // 6. Bottom UCB Acquisition Curve
    const minU = Math.min(...ucb);
    const maxU = Math.max(...ucb);
    const spanU = Math.max(1e-4, maxU - minU);
    const toAcqY = (v) => botY - ((v - minU) / spanU) * acqH;

    ctx.fillStyle = P.dark ? "rgba(251,191,36,0.16)" : "rgba(217,119,6,0.14)";
    ctx.beginPath();
    ctx.moveTo(toX(0), botY);
    xs.forEach((x, i) => ctx.lineTo(toX(x), toAcqY(ucb[i])));
    ctx.lineTo(toX(1), botY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = P.amber;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    xs.forEach((x, i) => {
      const px = toX(x);
      const py = toAcqY(ucb[i]);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Peak dot on UCB
    ctx.fillStyle = P.amber;
    ctx.beginPath();
    ctx.arc(nextPx, toAcqY(ucb[bestIdx]), 4, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.fillStyle = P.muted;
    ctx.font = `600 9.5px "JetBrains Mono", monospace`;
    ctx.textAlign = "left";
    ctx.fillText("GP POSTERIOR μ(x) ± 2σ  (虚线=未知真函数)", padX, topY + 2);
    ctx.fillText("UCB ACQUISITION μ + κσ  (橙线=下一点)", padX, acqTop - 2);
  }

  // =========================================================================
  // SUB-CONTROLS & MODE SWITCHER
  // =========================================================================
  const MODE_META = {
    path: {
      title: "PATHFINDING ARENA",
      hint: "拖动画墙或移动起终点 S/G · 对比 A* / Dijkstra / BFS",
      runLabel: "运行",
      presetLabel: "新迷宫",
      clearLabel: "清墙",
    },
    sort: {
      title: "SORTING VISUALIZER",
      hint: "点击柱图重排 · 切换算法与输入分布观察复杂度差异",
      runLabel: "重排",
      presetLabel: "打乱",
      clearLabel: "逆序",
    },
    attn: {
      title: "SELF-ATTENTION LAB",
      hint: "悬停或点击任意词切换 Query · 拖动滑块感受 √d_k 缩放",
      runLabel: "切句",
      presetLabel: "看 it",
      clearLabel: "重置",
    },
    opt: {
      title: "OPTIMIZER RACE",
      hint: "点击等高线任意位置空投起点 · 看 SGD / Momentum / Adam 赛跑",
      runLabel: "重跑",
      presetLabel: "换地形",
      clearLabel: "随机点",
    },
    cluster: {
      title: "CLUSTERING STUDIO",
      hint: "点击画布自由加点 · 对比 K-Means 与 DBSCAN 形状适应力",
      runLabel: "重聚",
      presetLabel: "换形状",
      clearLabel: "清空",
    },
    bo: {
      title: "1D BAYESIAN OPT (GP + UCB)",
      hint: "点「采样」自动寻优，或直接点击画布任意 x 手动观测",
      runLabel: "自动 +5",
      presetLabel: "换函数",
      clearLabel: "重置",
    },
  };

  const MODE_LESSONS = {
    path: { href: "/learn/?id=py-02", text: "机理课：数组与哈希搜索 →" },
    sort: { href: "/learn/?id=py-03", text: "机理课：Python 数据流控制 →" },
    attn: { href: "/read/?id=attention-is-all-you-need", text: "原文精读：Attention 论文 →" },
    opt: { href: "/learn/?id=ml-02", text: "机理课：SGD / Adam 优化器 →" },
    cluster: { href: "/learn/?id=ml-04", text: "机理课：K-Means 与 DBSCAN →" },
    bo: { href: "/learn/?id=ml-07", text: "机理课：高斯过程与贝叶斯优化 →" },
  };

  function renderSubbar() {
    if (!subbarEl) return;
    if (mode === "path") {
      subbarEl.innerHTML = `
        <div class="sub-seg">
          <button class="sub-pill${pathState.algo === "astar" ? " active" : ""}" data-path-algo="astar" type="button">A*</button>
          <button class="sub-pill${pathState.algo === "dijkstra" ? " active" : ""}" data-path-algo="dijkstra" type="button">Dijkstra</button>
          <button class="sub-pill${pathState.algo === "bfs" ? " active" : ""}" data-path-algo="bfs" type="button">BFS</button>
        </div>
        <span class="sub-legend mono">
          <span><i class="sub-dot" style="background:#059669"></i>起点</span>
          <span><i class="sub-dot" style="background:#e11d48"></i>终点</span>
          <span><i class="sub-dot" style="background:#d97706"></i>最短路</span>
        </span>
      `;
      subbarEl.querySelectorAll("[data-path-algo]").forEach((b) => {
        b.addEventListener("click", () => {
          pathState.algo = b.dataset.pathAlgo;
          renderSubbar();
          pathSolve();
        });
      });
    } else if (mode === "sort") {
      subbarEl.innerHTML = `
        <div class="sub-seg">
          <button class="sub-pill${sortState.algo === "quick" ? " active" : ""}" data-sort-algo="quick" type="button">快排</button>
          <button class="sub-pill${sortState.algo === "merge" ? " active" : ""}" data-sort-algo="merge" type="button">归并</button>
          <button class="sub-pill${sortState.algo === "heap" ? " active" : ""}" data-sort-algo="heap" type="button">堆排</button>
          <button class="sub-pill${sortState.algo === "bubble" ? " active" : ""}" data-sort-algo="bubble" type="button">冒泡</button>
        </div>
        <div class="sub-seg">
          <button class="sub-pill${sortState.dist === "random" ? " active" : ""}" data-sort-dist="random" type="button">随机</button>
          <button class="sub-pill${sortState.dist === "nearly" ? " active" : ""}" data-sort-dist="nearly" type="button">近序</button>
          <button class="sub-pill${sortState.dist === "reversed" ? " active" : ""}" data-sort-dist="reversed" type="button">逆序</button>
        </div>
      `;
      subbarEl.querySelectorAll("[data-sort-algo]").forEach((b) => {
        b.addEventListener("click", () => {
          sortState.algo = b.dataset.sortAlgo;
          renderSubbar();
          sortInit(true);
        });
      });
      subbarEl.querySelectorAll("[data-sort-dist]").forEach((b) => {
        b.addEventListener("click", () => {
          sortState.dist = b.dataset.sortDist;
          renderSubbar();
          sortInit(true);
        });
      });
    } else if (mode === "attn") {
      subbarEl.innerHTML = `
        <div class="sub-seg">
          <button class="sub-pill${attnState.sentIdx === 0 ? " active" : ""}" data-attn-s="0" type="button">…too tired</button>
          <button class="sub-pill${attnState.sentIdx === 1 ? " active" : ""}" data-attn-s="1" type="button">…too wide</button>
        </div>
        <label class="sub-slider-wrap mono">
          <span>缩放</span>
          <input id="attn-scale-slider" type="range" min="0.25" max="3.2" step="0.05" value="${attnState.scale}" />
          <span id="attn-scale-val">${attnState.scale.toFixed(2)}×</span>
        </label>
      `;
      subbarEl.querySelectorAll("[data-attn-s]").forEach((b) => {
        b.addEventListener("click", () => {
          attnState.sentIdx = Number(b.dataset.attnS);
          attnState.queryIdx = 7;
          renderSubbar();
          updateAttnInsight();
        });
      });
      const sl = document.getElementById("attn-scale-slider");
      const sv = document.getElementById("attn-scale-val");
      sl?.addEventListener("input", () => {
        attnState.scale = Number(sl.value);
        if (sv) sv.textContent = `${attnState.scale.toFixed(2)}×`;
        updateAttnInsight();
      });
    } else if (mode === "opt") {
      subbarEl.innerHTML = `
        <div class="sub-seg">
          <button class="sub-pill${optState.kind === "valley" ? " active" : ""}" data-opt-k="valley" type="button">山谷</button>
          <button class="sub-pill${optState.kind === "saddle" ? " active" : ""}" data-opt-k="saddle" type="button">鞍点</button>
          <button class="sub-pill${optState.kind === "double" ? " active" : ""}" data-opt-k="double" type="button">双峰</button>
        </div>
        <span class="sub-legend mono">
          <span><i class="sub-dot" style="background:#e11d48"></i>SGD</span>
          <span><i class="sub-dot" style="background:#d97706"></i>Mom</span>
          <span><i class="sub-dot" style="background:#2563eb"></i>Adam</span>
        </span>
      `;
      subbarEl.querySelectorAll("[data-opt-k]").forEach((b) => {
        b.addEventListener("click", () => {
          optState.kind = b.dataset.optK;
          optState.contourDirty = true;
          renderSubbar();
          optSpawn();
        });
      });
    } else if (mode === "cluster") {
      subbarEl.innerHTML = `
        <div class="sub-seg">
          <button class="sub-pill${clusterState.algo === "kmeans" ? " active" : ""}" data-cl-a="kmeans" type="button">K-Means</button>
          <button class="sub-pill${clusterState.algo === "dbscan" ? " active" : ""}" data-cl-a="dbscan" type="button">DBSCAN</button>
        </div>
        <div class="sub-seg">
          <button class="sub-pill${clusterState.preset === "moons" ? " active" : ""}" data-cl-p="moons" type="button">双月牙</button>
          <button class="sub-pill${clusterState.preset === "rings" ? " active" : ""}" data-cl-p="rings" type="button">同心圆</button>
          <button class="sub-pill${clusterState.preset === "blobs" ? " active" : ""}" data-cl-p="blobs" type="button">多簇</button>
        </div>
      `;
      subbarEl.querySelectorAll("[data-cl-a]").forEach((b) => {
        b.addEventListener("click", () => {
          clusterState.algo = b.dataset.clA;
          renderSubbar();
          clusterRun();
        });
      });
      subbarEl.querySelectorAll("[data-cl-p]").forEach((b) => {
        b.addEventListener("click", () => {
          clusterState.preset = b.dataset.clP;
          renderSubbar();
          clusterGenerate(clusterState.preset);
        });
      });
    } else if (mode === "bo") {
      subbarEl.innerHTML = `
        <div class="sub-seg">
          <button id="bo-step-one" class="sub-pill active" type="button">采样 +1</button>
        </div>
        <label class="sub-slider-wrap mono">
          <span>探索 κ</span>
          <input id="bo-kappa-slider" type="range" min="0.4" max="4.0" step="0.1" value="${boState.kappa}" />
          <span id="bo-kappa-val">${boState.kappa.toFixed(1)}</span>
        </label>
      `;
      document.getElementById("bo-step-one")?.addEventListener("click", () => {
        boAddSample(boState.nextX);
      });
      const sl = document.getElementById("bo-kappa-slider");
      const sv = document.getElementById("bo-kappa-val");
      sl?.addEventListener("input", () => {
        boState.kappa = Number(sl.value);
        if (sv) sv.textContent = boState.kappa.toFixed(1);
        boComputeAndInsight();
      });
    }
  }

  function switchMode(next) {
    mode = next;
    const m = MODE_META[mode];
    if (titleEl) titleEl.textContent = m.title;
    if (hintEl) hintEl.textContent = m.hint;
    if (runBtn) runBtn.textContent = m.runLabel;
    if (presetBtn) presetBtn.textContent = m.presetLabel;
    if (clearBtn) clearBtn.textContent = m.clearLabel;

    const lesson = MODE_LESSONS[mode];
    if (lessonLinkEl && lesson) {
      lessonLinkEl.href = lesson.href;
      lessonLinkEl.textContent = lesson.text;
    }

    modeBtns.forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", String(on));
    });

    renderSubbar();
    if (mode === "path") {
      if (!pathState.visitedOrder.length) pathRandomMaze();
      else updatePathInsight(!pathState.running);
    } else if (mode === "sort") {
      sortInit(true);
    } else if (mode === "attn") {
      updateAttnInsight();
    } else if (mode === "opt") {
      optState.contourDirty = true;
      optSpawn();
    } else if (mode === "cluster") {
      if (!clusterState.points.length) clusterGenerate("moons");
      else updateClusterInsight();
    } else if (mode === "bo") {
      if (!boState.samples.length) boReset(false);
      else boComputeAndInsight();
    }
  }

  window.ALUSI_LAB_SET_MODE = (m) => {
    if (MODE_META[m]) switchMode(m);
  };

  modeBtns.forEach((b) => b.addEventListener("click", () => switchMode(b.dataset.mode)));

  runBtn?.addEventListener("click", () => {
    if (mode === "path") pathSolve();
    else if (mode === "sort") sortInit(true);
    else if (mode === "attn") {
      attnState.sentIdx = 1 - attnState.sentIdx;
      attnState.queryIdx = 7;
      renderSubbar();
      updateAttnInsight();
    } else if (mode === "opt") optSpawn();
    else if (mode === "cluster") clusterRun();
    else if (mode === "bo") {
      boState.autoLeft = 5;
      boState.autoTick = 20;
    }
  });

  presetBtn?.addEventListener("click", () => {
    if (mode === "path") pathRandomMaze();
    else if (mode === "sort") {
      sortState.dist = "random";
      renderSubbar();
      sortInit(true);
    } else if (mode === "attn") {
      attnState.queryIdx = 7;
      updateAttnInsight();
    } else if (mode === "opt") {
      const order = ["valley", "saddle", "double"];
      optState.kind = order[(order.indexOf(optState.kind) + 1) % order.length];
      optState.contourDirty = true;
      renderSubbar();
      optSpawn();
    } else if (mode === "cluster") {
      const order = ["moons", "rings", "blobs"];
      clusterState.preset = order[(order.indexOf(clusterState.preset) + 1) % order.length];
      renderSubbar();
      clusterGenerate(clusterState.preset);
    } else if (mode === "bo") {
      boReset(true);
    }
  });

  clearBtn?.addEventListener("click", () => {
    if (mode === "path") pathClear();
    else if (mode === "sort") {
      sortState.dist = "reversed";
      renderSubbar();
      sortInit(true);
    } else if (mode === "attn") {
      attnState.scale = 1.0;
      attnState.queryIdx = 7;
      renderSubbar();
      updateAttnInsight();
    } else if (mode === "opt") {
      optSpawn((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.5);
    } else if (mode === "cluster") {
      clusterState.points = [];
      clusterState.centroids = [];
      clusterState.running = false;
      setInsight("画布已清空 · 0 点", "用鼠标在画布上点出你自己的数据团，再点「重聚」测试算法");
    } else if (mode === "bo") {
      boReset(false);
    }
  });

  // Fullscreen Expand Toggle
  function setExpanded(on) {
    if (!tileEl || !scrimEl) return;
    tileEl.classList.toggle("expanded", on);
    scrimEl.hidden = !on;
    if (expandBtn) expandBtn.textContent = on ? "✕" : "⤢";
    document.body.style.overflow = on ? "hidden" : "";
    requestAnimationFrame(resize);
  }
  expandBtn?.addEventListener("click", () => setExpanded(!tileEl.classList.contains("expanded")));
  scrimEl?.addEventListener("click", () => setExpanded(false));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && tileEl?.classList.contains("expanded")) setExpanded(false);
  });

  // Pointer Interaction on Canvas
  function getXY(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  function handlePathPointer(x, y, isDown) {
    const cell = pathCellFromXY(x, y);
    if (!cell) return;
    const [c, r] = cell;
    const k = pKey(c, r);
    if (isDown) {
      if (c === pathState.start[0] && r === pathState.start[1]) pathState.dragMode = "start";
      else if (c === pathState.goal[0] && r === pathState.goal[1]) pathState.dragMode = "goal";
      else if (pathState.walls.has(k)) {
        pathState.dragMode = "erase";
        pathState.walls.delete(k);
      } else {
        pathState.dragMode = "wall";
        pathState.walls.add(k);
      }
    } else {
      if (pathState.dragMode === "start" && !pathState.walls.has(k) && (c !== pathState.goal[0] || r !== pathState.goal[1])) {
        pathState.start = [c, r];
      } else if (pathState.dragMode === "goal" && !pathState.walls.has(k) && (c !== pathState.start[0] || r !== pathState.start[1])) {
        pathState.goal = [c, r];
      } else if (pathState.dragMode === "wall" && (c !== pathState.start[0] || r !== pathState.start[1]) && (c !== pathState.goal[0] || r !== pathState.goal[1])) {
        pathState.walls.add(k);
      } else if (pathState.dragMode === "erase") {
        pathState.walls.delete(k);
      }
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    pointerDown = true;
    const [x, y] = getXY(e);
    if (mode === "path") {
      handlePathPointer(x, y, true);
    } else if (mode === "sort") {
      sortInit(true);
    } else if (mode === "attn") {
      const hit = attnState.chipRects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y - 6 && y <= r.y + r.h + 6);
      if (hit >= 0) {
        attnState.queryIdx = hit;
        updateAttnInsight();
      }
    } else if (mode === "opt") {
      optSpawn((x / W) * 2 - 1, (y / H) * 2 - 1);
    } else if (mode === "cluster") {
      clusterState.points.push({ x: Math.max(0.03, Math.min(0.97, x / W)), y: Math.max(0.04, Math.min(0.96, y / H)), c: -1 });
      clusterRun();
    } else if (mode === "bo") {
      const padX = 18;
      const nx = (x - padX) / (W - padX * 2);
      boAddSample(nx);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const [x, y] = getXY(e);
    if (mode === "attn") {
      const hit = attnState.chipRects.findIndex((r) => x >= r.x && x <= r.x + r.w && y >= r.y - 4 && y <= r.y + r.h + 4);
      canvas.style.cursor = hit >= 0 ? "pointer" : "default";
      if (hit >= 0 && hit !== attnState.queryIdx) {
        attnState.queryIdx = hit;
        updateAttnInsight();
      }
      return;
    }
    canvas.style.cursor = mode === "path" || mode === "opt" || mode === "cluster" || mode === "bo" ? "crosshair" : "pointer";
    if (!pointerDown) return;
    if (mode === "path") handlePathPointer(x, y, false);
  });

  window.addEventListener("pointerup", () => {
    if (pointerDown && mode === "path") pathSolve();
    pointerDown = false;
    pathState.dragMode = null;
  });

  // Theme change observer (re-render contour cache on theme switch)
  new MutationObserver(() => {
    optState.contourDirty = true;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  window.addEventListener("resize", resize);

  // Main Animation Loop
  function frame() {
    if (mode === "path") drawPath();
    else if (mode === "sort") drawSort();
    else if (mode === "attn") drawAttn();
    else if (mode === "opt") drawOpt();
    else if (mode === "cluster") drawCluster();
    else if (mode === "bo") drawBO();
    requestAnimationFrame(frame);
  }

  resize();
  switchMode("path");
  requestAnimationFrame(frame);
})();
