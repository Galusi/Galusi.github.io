(() => {
  const TOKEN_KEY = "alusi-pad-token";
  const LEARNING_GIST_ID_KEY = "alusi-learning-gist-id";
  const LEARNING_GIST_FILE = "alusi-learning-state.json";
  const LEARNING_GIST_DESC = "ALUSI LAB — Learning & Reading Sync";

  const PAD_GIST_ID_KEY = "alusi-pad-gist-id";
  const PAD_GIST_FILE = "alusi-draft-boxes.json";
  const PAD_GIST_DESC = "ALUSI LAB — Workspace Draft Notes";
  const PAD_QUICK_TITLE = "课堂与精读随手记";
  const LOCAL_QUICK_NOTES_KEY = "alusi-local-quick-notes";

  const DONE_KEY = "alusi-learn-done";
  const DONE_TS_KEY = "alusi-learn-done-ts";
  const LAST_KEY = "alusi-learn-last";
  const LAST_TS_KEY = "alusi-learn-last-ts";
  const DRAFTS_KEY = "alusi-py-drafts";
  const READ_POS_PREFIX = "alusi-read-pos:";
  const READ_POS_TS_KEY = "alusi-read-pos-ts";

  const API_BASE = "https://api.github.com";

  let autoSyncTimer = null;
  let inFlightSync = null;

  function safeJsonParse(raw, fallback) {
    if (!raw || typeof raw !== "string") return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed === null || parsed === undefined ? fallback : parsed;
    } catch {
      return fallback;
    }
  }

  function readStorageJson(key, fallback) {
    return safeJsonParse(localStorage.getItem(key), fallback);
  }

  function writeStorageJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function parseTs(ts) {
    if (!ts || typeof ts !== "string") return 0;
    const n = Date.parse(ts);
    return Number.isFinite(n) ? n : 0;
  }

  function getToken() {
    return (localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "").trim();
  }

  function hasToken() {
    return Boolean(getToken());
  }

  function isTokenRemembered() {
    return Boolean((localStorage.getItem(TOKEN_KEY) || "").trim());
  }

  function setToken(token, remember = true) {
    const clean = String(token || "").trim();
    if (!clean) return;
    const store = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;
    other.removeItem(TOKEN_KEY);
    store.setItem(TOKEN_KEY, clean);
  }

  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LEARNING_GIST_ID_KEY);
    sessionStorage.removeItem(LEARNING_GIST_ID_KEY);
    localStorage.removeItem(PAD_GIST_ID_KEY);
    sessionStorage.removeItem(PAD_GIST_ID_KEY);
  }

  async function ghFetch(token, path, method = "GET", body = null) {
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

  async function readGistFileText(fileObj) {
    if (!fileObj) return "";
    let raw = fileObj.content || "";
    if (fileObj.truncated && fileObj.raw_url) {
      const r = await fetch(fileObj.raw_url, { cache: "no-store" });
      if (r.ok) raw = await r.text();
    }
    return raw;
  }

  async function findOrCreateGist(token, { idKey, filename, description, createPayload }) {
    let cachedId = (localStorage.getItem(idKey) || sessionStorage.getItem(idKey) || "").trim();
    if (cachedId) {
      const check = await ghFetch(token, `/gists/${encodeURIComponent(cachedId)}`);
      if (check.status === 401 || check.status === 403) {
        return { authError: true, status: check.status, error: (check.data && check.data.message) || "Token 无效或缺少 gist 权限" };
      }
      if (check.ok && check.data && check.data.files && check.data.files[filename]) {
        return { gist: check.data, gistId: check.data.id };
      }
      cachedId = "";
    }

    const list = await ghFetch(token, "/gists?per_page=100");
    if (list.status === 401 || list.status === 403) {
      return { authError: true, status: list.status, error: (list.data && list.data.message) || "Token 无效或缺少 gist 权限" };
    }
    if (!list.ok || !Array.isArray(list.data)) {
      return { error: (list.data && list.data.message) || `GitHub API 错误 (HTTP ${list.status})` };
    }

    const found = list.data.find(
      (g) => g && g.files && Object.prototype.hasOwnProperty.call(g.files, filename)
    );
    if (found) {
      const detail = await ghFetch(token, `/gists/${encodeURIComponent(found.id)}`);
      if (detail.status === 401 || detail.status === 403) {
        return { authError: true, status: detail.status, error: (detail.data && detail.data.message) || "Token 无效或缺少 gist 权限" };
      }
      if (!detail.ok || !detail.data) {
        return { error: (detail.data && detail.data.message) || `读取 Gist 失败 (HTTP ${detail.status})` };
      }
      return { gist: detail.data, gistId: detail.data.id };
    }

    const created = await ghFetch(token, "/gists", "POST", {
      description,
      public: false,
      files: {
        [filename]: {
          content: JSON.stringify(createPayload, null, 2) + "\n",
        },
      },
    });
    if (created.status === 401 || created.status === 403) {
      return { authError: true, status: created.status, error: (created.data && created.data.message) || "Token 无效或缺少 gist 权限" };
    }
    if (!created.ok || !created.data) {
      return { error: (created.data && created.data.message) || `创建私密 Gist 失败 (HTTP ${created.status})` };
    }
    return { gist: created.data, gistId: created.data.id, created: true };
  }

  function normalizeDoneEntry(rawVal) {
    if (typeof rawVal === "string") {
      return { done: true, ts: rawVal };
    }
    if (rawVal && typeof rawVal === "object") {
      return {
        done: Boolean(rawVal.done),
        ts: typeof rawVal.ts === "string" ? rawVal.ts : typeof rawVal.updatedAt === "string" ? rawVal.updatedAt : "",
      };
    }
    return null;
  }

  function collectLocalState(nowIso) {
    // 1. learnDone
    const doneArrRaw = readStorageJson(DONE_KEY, []);
    const doneArr = Array.isArray(doneArrRaw) ? doneArrRaw.filter((x) => typeof x === "string" && x) : [];
    const doneTsRaw = readStorageJson(DONE_TS_KEY, {});
    const doneMap = {};

    if (doneTsRaw && typeof doneTsRaw === "object" && !Array.isArray(doneTsRaw)) {
      for (const [id, val] of Object.entries(doneTsRaw)) {
        const norm = normalizeDoneEntry(val);
        if (norm) doneMap[id] = norm;
      }
    }
    for (const id of doneArr) {
      if (!doneMap[id]) {
        doneMap[id] = { done: true, ts: "", legacy: true };
      } else if (!doneMap[id].done) {
        // alusi-learn-done has id while ts map thought false without newer write -> treat as done with ts if missing
        if (!doneMap[id].ts) doneMap[id] = { done: true, ts: nowIso };
      }
    }

    // 2. learnLast
    const lastId = (localStorage.getItem(LAST_KEY) || "").trim();
    const lastTs = (localStorage.getItem(LAST_TS_KEY) || "").trim();
    const learnLast = lastId ? { id: lastId, updatedAt: lastTs || "", legacy: !lastTs } : null;

    // 3. pyDrafts
    const draftsRaw = readStorageJson(DRAFTS_KEY, {});
    const pyDrafts = {};
    if (draftsRaw && typeof draftsRaw === "object" && !Array.isArray(draftsRaw)) {
      for (const [k, v] of Object.entries(draftsRaw)) {
        if (v && typeof v === "object" && typeof v.code === "string") {
          pyDrafts[k] = {
            code: v.code,
            updatedAt: typeof v.updatedAt === "string" && v.updatedAt ? v.updatedAt : nowIso,
          };
        }
      }
    }

    // 4. readPos
    const readTsRaw = readStorageJson(READ_POS_TS_KEY, {});
    const readTsMap = readTsRaw && typeof readTsRaw === "object" && !Array.isArray(readTsRaw) ? readTsRaw : {};
    const readPos = {};
    for (let i = 0; i < localStorage.length; i++) {
      const fullKey = localStorage.key(i);
      if (!fullKey || !fullKey.startsWith(READ_POS_PREFIX)) continue;
      const shortKey = fullKey.slice(READ_POS_PREFIX.length);
      if (!shortKey) continue;
      const posVal = Number(localStorage.getItem(fullKey));
      if (!Number.isFinite(posVal) || posVal <= 0) continue;
      const ts =
        (typeof readTsMap[shortKey] === "string" && readTsMap[shortKey]) ||
        (typeof readTsMap[fullKey] === "string" && readTsMap[fullKey]) ||
        "";
      readPos[shortKey] = { pos: Math.round(posVal), updatedAt: ts, legacy: !ts };
    }

    return { doneMap, learnLast, pyDrafts, readPos };
  }

  function mergeStates(local, remoteRaw, nowIso) {
    const remote = remoteRaw && typeof remoteRaw === "object" ? remoteRaw : {};

    // 1. Merge learnDone
    const remoteDoneMap = {};
    if (remote.learnDone && typeof remote.learnDone === "object" && !Array.isArray(remote.learnDone)) {
      for (const [id, val] of Object.entries(remote.learnDone)) {
        const norm = normalizeDoneEntry(val);
        if (norm) remoteDoneMap[id] = norm;
      }
    }
    const mergedDoneMap = {};
    const allDoneIds = new Set([...Object.keys(local.doneMap), ...Object.keys(remoteDoneMap)]);
    for (const id of allDoneIds) {
      const l = local.doneMap[id];
      const r = remoteDoneMap[id];
      if (l && !r) {
        mergedDoneMap[id] = { done: l.done, ts: l.ts || nowIso };
      } else if (!l && r) {
        mergedDoneMap[id] = { done: r.done, ts: r.ts || nowIso };
      } else if (l && r) {
        const lt = parseTs(l.ts);
        const rt = parseTs(r.ts);
        if (l.legacy && !lt && rt > 0) {
          // Local legacy ID without timestamp: keep done if remote is also done, or respect explicit remote unmark
          mergedDoneMap[id] = r.done ? { done: true, ts: r.ts } : { done: false, ts: r.ts };
        } else if (lt > rt) {
          mergedDoneMap[id] = { done: l.done, ts: l.ts || nowIso };
        } else if (rt > lt) {
          mergedDoneMap[id] = { done: r.done, ts: r.ts || nowIso };
        } else {
          mergedDoneMap[id] = { done: Boolean(l.done || r.done), ts: l.ts || r.ts || nowIso };
        }
      }
    }

    // 2. Merge learnLast
    const rLast =
      remote.learnLast && typeof remote.learnLast === "object" && typeof remote.learnLast.id === "string" && remote.learnLast.id
        ? { id: remote.learnLast.id, updatedAt: typeof remote.learnLast.updatedAt === "string" ? remote.learnLast.updatedAt : "" }
        : null;
    const lLast = local.learnLast;
    let mergedLast = null;
    if (lLast && !rLast) {
      mergedLast = { id: lLast.id, updatedAt: lLast.updatedAt || nowIso };
    } else if (!lLast && rLast) {
      mergedLast = { id: rLast.id, updatedAt: rLast.updatedAt || nowIso };
    } else if (lLast && rLast) {
      const lt = parseTs(lLast.updatedAt);
      const rt = parseTs(rLast.updatedAt);
      if (lLast.legacy && !lt && rt > 0) {
        mergedLast = { id: rLast.id, updatedAt: rLast.updatedAt };
      } else if (lt >= rt) {
        mergedLast = { id: lLast.id, updatedAt: lLast.updatedAt || nowIso };
      } else {
        mergedLast = { id: rLast.id, updatedAt: rLast.updatedAt || nowIso };
      }
    }

    // 3. Merge pyDrafts
    const rDrafts = remote.pyDrafts && typeof remote.pyDrafts === "object" && !Array.isArray(remote.pyDrafts) ? remote.pyDrafts : {};
    const mergedDrafts = {};
    const allDraftKeys = new Set([...Object.keys(local.pyDrafts), ...Object.keys(rDrafts)]);
    for (const k of allDraftKeys) {
      const l = local.pyDrafts[k];
      const rRaw = rDrafts[k];
      const r =
        rRaw && typeof rRaw === "object" && typeof rRaw.code === "string"
          ? { code: rRaw.code, updatedAt: typeof rRaw.updatedAt === "string" ? rRaw.updatedAt : "" }
          : null;
      if (l && !r) {
        mergedDrafts[k] = { code: l.code, updatedAt: l.updatedAt || nowIso };
      } else if (!l && r) {
        mergedDrafts[k] = { code: r.code, updatedAt: r.updatedAt || nowIso };
      } else if (l && r) {
        const lt = parseTs(l.updatedAt);
        const rt = parseTs(r.updatedAt);
        if (lt >= rt) {
          mergedDrafts[k] = { code: l.code, updatedAt: l.updatedAt || nowIso };
        } else {
          mergedDrafts[k] = { code: r.code, updatedAt: r.updatedAt || nowIso };
        }
      }
    }

    // 4. Merge readPos
    const rReadPos = {};
    if (remote.readPos && typeof remote.readPos === "object" && !Array.isArray(remote.readPos)) {
      for (const [k, v] of Object.entries(remote.readPos)) {
        const shortKey = k.startsWith(READ_POS_PREFIX) ? k.slice(READ_POS_PREFIX.length) : k;
        if (!shortKey || !v || typeof v !== "object") continue;
        const pos = Number(v.pos);
        if (!Number.isFinite(pos) || pos <= 0) continue;
        rReadPos[shortKey] = {
          pos: Math.round(pos),
          updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : "",
        };
      }
    }
    const mergedReadPos = {};
    const allReadKeys = new Set([...Object.keys(local.readPos), ...Object.keys(rReadPos)]);
    for (const k of allReadKeys) {
      const l = local.readPos[k];
      const r = rReadPos[k];
      if (l && !r) {
        mergedReadPos[k] = { pos: l.pos, updatedAt: l.updatedAt || nowIso };
      } else if (!l && r) {
        mergedReadPos[k] = { pos: r.pos, updatedAt: r.updatedAt || nowIso };
      } else if (l && r) {
        const lt = parseTs(l.updatedAt);
        const rt = parseTs(r.updatedAt);
        if (l.legacy && !lt && rt > 0) {
          mergedReadPos[k] = { pos: r.pos, updatedAt: r.updatedAt };
        } else if (lt >= rt) {
          mergedReadPos[k] = { pos: l.pos, updatedAt: l.updatedAt || nowIso };
        } else {
          mergedReadPos[k] = { pos: r.pos, updatedAt: r.updatedAt || nowIso };
        }
      }
    }

    // Format remote payload
    const remotePayloadDone = {};
    for (const [id, entry] of Object.entries(mergedDoneMap)) {
      remotePayloadDone[id] = entry.done ? entry.ts : { done: false, ts: entry.ts };
    }

    const payload = {
      updatedAt: nowIso,
      learnDone: remotePayloadDone,
      learnLast: mergedLast || null,
      pyDrafts: mergedDrafts,
      readPos: mergedReadPos,
    };

    return { mergedDoneMap, mergedLast, mergedDrafts, mergedReadPos, payload };
  }

  function writeMergedToLocal(merged) {
    const doneIds = [];
    const doneTsMap = {};
    for (const [id, entry] of Object.entries(merged.mergedDoneMap)) {
      doneTsMap[id] = { done: entry.done, ts: entry.ts };
      if (entry.done) doneIds.push(id);
    }
    writeStorageJson(DONE_KEY, doneIds);
    writeStorageJson(DONE_TS_KEY, doneTsMap);

    if (merged.mergedLast && merged.mergedLast.id) {
      localStorage.setItem(LAST_KEY, merged.mergedLast.id);
      localStorage.setItem(LAST_TS_KEY, merged.mergedLast.updatedAt);
    }

    writeStorageJson(DRAFTS_KEY, merged.mergedDrafts);

    const readTsMap = {};
    for (const [shortKey, entry] of Object.entries(merged.mergedReadPos)) {
      localStorage.setItem(READ_POS_PREFIX + shortKey, String(entry.pos));
      readTsMap[shortKey] = entry.updatedAt;
    }
    writeStorageJson(READ_POS_TS_KEY, readTsMap);

    return {
      doneCount: doneIds.length,
      draftCount: Object.keys(merged.mergedDrafts).length,
      readCount: Object.keys(merged.mergedReadPos).length,
    };
  }

  async function runSyncProgress(explicitToken) {
    const token = String(explicitToken || getToken() || "").trim();
    if (!token) {
      return { ok: false, error: "未配置 GitHub Token" };
    }

    const nowIso = new Date().toISOString();
    const localBefore = collectLocalState(nowIso);
    const initialMerged = mergeStates(localBefore, null, nowIso);

    const located = await findOrCreateGist(token, {
      idKey: LEARNING_GIST_ID_KEY,
      filename: LEARNING_GIST_FILE,
      description: LEARNING_GIST_DESC,
      createPayload: initialMerged.payload,
    });

    if (located.authError || located.error) {
      return { ok: false, authError: Boolean(located.authError), status: located.status, error: located.error };
    }

    const gistId = located.gistId;
    localStorage.setItem(LEARNING_GIST_ID_KEY, gistId);

    let remoteState = null;
    if (!located.created && located.gist && located.gist.files && located.gist.files[LEARNING_GIST_FILE]) {
      const raw = await readGistFileText(located.gist.files[LEARNING_GIST_FILE]);
      remoteState = safeJsonParse(raw, null);
    }

    // Re-collect local in case user edited while network call was in-flight
    const freshNow = new Date().toISOString();
    const localFresh = collectLocalState(freshNow);
    const merged = mergeStates(localFresh, remoteState, freshNow);

    if (!located.created) {
      const patchRes = await ghFetch(token, `/gists/${encodeURIComponent(gistId)}`, "PATCH", {
        files: {
          [LEARNING_GIST_FILE]: {
            content: JSON.stringify(merged.payload, null, 2) + "\n",
          },
        },
      });
      if (patchRes.status === 401 || patchRes.status === 403) {
        return {
          ok: false,
          authError: true,
          status: patchRes.status,
          error: (patchRes.data && patchRes.data.message) || "Token 无效或缺少 gist 权限",
        };
      }
      if (!patchRes.ok) {
        return {
          ok: false,
          error: (patchRes.data && patchRes.data.message) || `写入 Gist 失败 (HTTP ${patchRes.status})`,
        };
      }
    }

    const counts = writeMergedToLocal(merged);
    const result = {
      ok: true,
      doneCount: counts.doneCount,
      draftCount: counts.draftCount,
      readCount: counts.readCount,
      updatedAt: freshNow,
      gistId,
    };

    window.dispatchEvent(new CustomEvent("alusi:sync-updated", { detail: result }));
    return result;
  }

  function syncProgress(explicitToken) {
    if (inFlightSync && !explicitToken) return inFlightSync;
    const p = runSyncProgress(explicitToken).finally(() => {
      if (inFlightSync === p) inFlightSync = null;
    });
    if (!explicitToken) inFlightSync = p;
    return p;
  }

  function scheduleAutoSync() {
    if (!hasToken()) return;
    clearTimeout(autoSyncTimer);
    autoSyncTimer = setTimeout(() => {
      if (hasToken()) {
        syncProgress().catch(() => {});
      }
    }, 5000);
  }

  function formatStamp(date = new Date()) {
    const pad = (n) => String(n).padStart(2, "0");
    return (
      date.getFullYear() +
      "-" +
      pad(date.getMonth() + 1) +
      "-" +
      pad(date.getDate()) +
      " " +
      pad(date.getHours()) +
      ":" +
      pad(date.getMinutes())
    );
  }

  function sortBoxes(list) {
    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      const ta = a.updatedAt ? Date.parse(a.updatedAt) : 0;
      const tb = b.updatedAt ? Date.parse(b.updatedAt) : 0;
      return tb - ta;
    });
  }

  function makeBoxId() {
    return "d_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
  }

  function saveLocalQuickNote(noteObj) {
    const prev = readStorageJson(LOCAL_QUICK_NOTES_KEY, []);
    const list = Array.isArray(prev) ? prev : [];
    list.push(noteObj);
    writeStorageJson(LOCAL_QUICK_NOTES_KEY, list);
  }

  async function saveQuickNote({ sourceTitle, sourceUrl, snippetText }) {
    const cleanTitle = String(sourceTitle || "ALUSI 随手记").trim();
    const cleanUrl = String(sourceUrl || "").trim();
    const cleanBody = String(snippetText || "").trim();
    const now = new Date();
    const nowIso = now.toISOString();
    const stamp = formatStamp(now);
    const entry = `\n\n### [${stamp}] ${cleanTitle}\n${cleanUrl ? `来源: ${cleanUrl}\n` : ""}${cleanBody}`;

    const token = getToken();
    if (!token) {
      saveLocalQuickNote({ ts: nowIso, sourceTitle: cleanTitle, sourceUrl: cleanUrl, text: cleanBody });
      return { ok: true, mode: "local" };
    }

    try {
      const initialBoxes = [
        {
          id: makeBoxId(),
          title: PAD_QUICK_TITLE,
          content: entry.trimStart(),
          pinned: true,
          updatedAt: nowIso,
        },
      ];
      const located = await findOrCreateGist(token, {
        idKey: PAD_GIST_ID_KEY,
        filename: PAD_GIST_FILE,
        description: PAD_GIST_DESC,
        createPayload: { updatedAt: nowIso, boxes: initialBoxes },
      });

      if (located.authError || located.error) {
        saveLocalQuickNote({ ts: nowIso, sourceTitle: cleanTitle, sourceUrl: cleanUrl, text: cleanBody });
        return { ok: true, mode: "local", fallbackReason: located.error };
      }

      const store = isTokenRemembered() ? localStorage : sessionStorage;
      store.setItem(PAD_GIST_ID_KEY, located.gistId);

      if (!located.created) {
        let boxes = [];
        const fileObj = located.gist && located.gist.files && located.gist.files[PAD_GIST_FILE];
        if (fileObj) {
          const raw = await readGistFileText(fileObj);
          const parsed = safeJsonParse(raw, {});
          if (Array.isArray(parsed.boxes)) boxes = parsed.boxes;
        }
        const target = boxes.find((b) => b && b.title === PAD_QUICK_TITLE);
        if (target) {
          const existing = String(target.content || "");
          target.content = existing.trim() ? existing.replace(/\s+$/, "") + entry : entry.trimStart();
          target.updatedAt = nowIso;
        } else {
          boxes.unshift({
            id: makeBoxId(),
            title: PAD_QUICK_TITLE,
            content: entry.trimStart(),
            pinned: true,
            updatedAt: nowIso,
          });
        }
        const sorted = sortBoxes(boxes);
        const patchRes = await ghFetch(token, `/gists/${encodeURIComponent(located.gistId)}`, "PATCH", {
          files: {
            [PAD_GIST_FILE]: {
              content: JSON.stringify({ updatedAt: nowIso, boxes: sorted }, null, 2) + "\n",
            },
          },
        });
        if (!patchRes.ok) {
          saveLocalQuickNote({ ts: nowIso, sourceTitle: cleanTitle, sourceUrl: cleanUrl, text: cleanBody });
          return {
            ok: true,
            mode: "local",
            fallbackReason: (patchRes.data && patchRes.data.message) || `HTTP ${patchRes.status}`,
          };
        }
      }

      return { ok: true, mode: "gist" };
    } catch (e) {
      saveLocalQuickNote({ ts: nowIso, sourceTitle: cleanTitle, sourceUrl: cleanUrl, text: cleanBody });
      return { ok: true, mode: "local", fallbackReason: String((e && e.message) || e) };
    }
  }

  // Self-styled modal infrastructure (works in both learn.html and read.html)
  function ensureModalStyles() {
    if (document.getElementById("alusi-sync-style")) return;
    const style = document.createElement("style");
    style.id = "alusi-sync-style";
    style.textContent = `
      .alusi-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(11, 18, 32, 0.56);
        backdrop-filter: blur(6px);
      }
      .alusi-modal-card {
        width: 100%;
        max-width: 520px;
        border-radius: 18px;
        border: 1px solid var(--border-strong, rgba(15, 23, 42, 0.16));
        background: var(--surface, #ffffff);
        color: var(--ink, #0b1220);
        box-shadow: 0 24px 60px -16px rgba(0, 0, 0, 0.35);
        padding: 22px 24px;
        font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif);
      }
      .alusi-modal-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .alusi-modal-kicker {
        font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: 10.5px;
        font-weight: 600;
        letter-spacing: 0.08em;
        color: var(--accent, #2563eb);
        margin-bottom: 4px;
      }
      .alusi-modal-title {
        margin: 0;
        font-family: var(--font-serif, Georgia, serif);
        font-size: 20px;
        font-weight: 600;
        line-height: 1.3;
      }
      .alusi-modal-close {
        border: 1px solid var(--border-strong, rgba(15, 23, 42, 0.16));
        background: var(--surface-alt, #f2f5fb);
        color: var(--ink-muted, #526077);
        width: 30px;
        height: 30px;
        border-radius: 9px;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        flex-shrink: 0;
      }
      .alusi-modal-close:hover {
        color: var(--ink, #0b1220);
        border-color: var(--accent, #2563eb);
      }
      .alusi-modal-desc {
        margin: 0 0 14px;
        font-size: 13.5px;
        line-height: 1.65;
        color: var(--ink-muted, #526077);
      }
      .alusi-context-pill {
        display: inline-flex;
        align-items: center;
        max-width: 100%;
        padding: 5px 11px;
        margin-bottom: 12px;
        border-radius: 999px;
        background: var(--accent-soft, rgba(37, 99, 235, 0.08));
        border: 1px solid var(--border, rgba(15, 23, 42, 0.1));
        color: var(--accent, #2563eb);
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .alusi-modal-input,
      .alusi-modal-textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 10px 12px;
        border-radius: 11px;
        border: 1px solid var(--border-strong, rgba(15, 23, 42, 0.16));
        background: var(--bg, #fafbff);
        color: var(--ink, #0b1220);
        font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: 13px;
        line-height: 1.6;
        outline: none;
      }
      .alusi-modal-textarea {
        min-height: 165px;
        resize: vertical;
        font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif);
      }
      .alusi-modal-input:focus,
      .alusi-modal-textarea:focus {
        border-color: var(--accent, #2563eb);
        box-shadow: 0 0 0 3px var(--accent-ring, rgba(37, 99, 235, 0.2));
      }
      .alusi-modal-check {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        margin-top: 11px;
        font-size: 12.5px;
        color: var(--ink-muted, #526077);
        cursor: pointer;
      }
      .alusi-modal-status {
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 12.5px;
        line-height: 1.55;
        background: var(--surface-alt, #f2f5fb);
        color: var(--ink-muted, #526077);
        border: 1px solid var(--border, rgba(15, 23, 42, 0.1));
      }
      .alusi-modal-status.ok {
        background: var(--ok-bg, rgba(16, 185, 129, 0.12));
        color: var(--ok-text, #059669);
        border-color: transparent;
      }
      .alusi-modal-status.err {
        background: var(--err-bg, rgba(225, 29, 72, 0.1));
        color: var(--err-text, #e11d48);
        border-color: transparent;
      }
      .alusi-modal-foot {
        margin-top: 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .alusi-modal-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-left: auto;
      }
      .alusi-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 10px;
        border: 1px solid var(--border-strong, rgba(15, 23, 42, 0.16));
        background: var(--surface, #ffffff);
        color: var(--ink, #0b1220);
        font-family: inherit;
        font-size: 13px;
        font-weight: 500;
        text-decoration: none;
        cursor: pointer;
      }
      .alusi-btn:hover {
        border-color: var(--accent, #2563eb);
        color: var(--accent, #2563eb);
      }
      .alusi-btn.primary {
        background: var(--accent, #2563eb);
        border-color: var(--accent, #2563eb);
        color: var(--accent-ink, #ffffff);
      }
      .alusi-btn.primary:hover {
        background: var(--accent-hover, #1d4ed8);
        border-color: var(--accent-hover, #1d4ed8);
        color: var(--accent-ink, #ffffff);
      }
      .alusi-btn.danger {
        color: var(--err, #e11d48);
      }
      .alusi-btn:disabled {
        opacity: 0.6;
        cursor: wait;
      }
    `;
    document.head.appendChild(style);
  }

  let activeBackdrop = null;
  function closeActiveModal() {
    if (activeBackdrop) {
      activeBackdrop.remove();
      activeBackdrop = null;
    }
  }

  function mountModal(buildContent) {
    ensureModalStyles();
    closeActiveModal();
    const backdrop = document.createElement("div");
    backdrop.className = "alusi-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const card = document.createElement("div");
    card.className = "alusi-modal-card";
    backdrop.appendChild(card);

    const onKey = (e) => {
      if (e.key === "Escape") {
        cleanup();
      }
    };
    const cleanup = () => {
      document.removeEventListener("keydown", onKey);
      if (activeBackdrop === backdrop) activeBackdrop = null;
      backdrop.remove();
    };

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) cleanup();
    });
    document.addEventListener("keydown", onKey);

    activeBackdrop = backdrop;
    buildContent(card, cleanup);
    document.body.appendChild(backdrop);
    return cleanup;
  }

  function openSyncModal(onSynced) {
    mountModal((card, close) => {
      const renderTokenForm = (errMsg = "") => {
        card.innerHTML = `
          <div class="alusi-modal-head">
            <div>
              <div class="alusi-modal-kicker">ALUSI SYNC · GITHUB GIST</div>
              <h2 class="alusi-modal-title">连接跨设备学习同步</h2>
            </div>
            <button class="alusi-modal-close" type="button" aria-label="关闭">×</button>
          </div>
          <p class="alusi-modal-desc">
            与 /draft/ 草稿本和生词本共用同一个仅需 <code>gist</code> 权限的 GitHub Token，将课堂掌握进度、Python 代码草稿与精读位置双向合并至你的私密 Gist。
          </p>
          <input class="alusi-modal-input" type="password" placeholder="粘贴 GitHub Personal Access Token (ghp_... / github_pat_...)" autocomplete="off" />
          <label class="alusi-modal-check">
            <input type="checkbox" checked />
            <span>记住设备（保存在本机 localStorage；取消则仅本次会话有效）</span>
          </label>
          <div class="alusi-modal-status" ${errMsg ? "" : "hidden"}></div>
          <div class="alusi-modal-foot">
            <a class="alusi-btn" href="/draft/" target="_blank" rel="noopener noreferrer">去草稿本查看说明 ↗</a>
            <div class="alusi-modal-actions">
              <button class="alusi-btn cancel-btn" type="button">取消</button>
              <button class="alusi-btn primary connect-btn" type="button">连接并同步</button>
            </div>
          </div>
        `;

        const input = card.querySelector(".alusi-modal-input");
        const remember = card.querySelector('.alusi-modal-check input[type="checkbox"]');
        const statusEl = card.querySelector(".alusi-modal-status");
        const connectBtn = card.querySelector(".connect-btn");

        if (errMsg) {
          statusEl.className = "alusi-modal-status err";
          statusEl.textContent = errMsg;
          statusEl.hidden = false;
        }

        card.querySelector(".alusi-modal-close").addEventListener("click", close);
        card.querySelector(".cancel-btn").addEventListener("click", close);

        const doConnect = async () => {
          const val = input.value.trim();
          if (!val) {
            statusEl.className = "alusi-modal-status err";
            statusEl.textContent = "请先粘贴 GitHub Token。";
            statusEl.hidden = false;
            input.focus();
            return;
          }
          connectBtn.disabled = true;
          statusEl.className = "alusi-modal-status";
          statusEl.textContent = "正在验证 Token 并双向合并进度…";
          statusEl.hidden = false;

          const res = await syncProgress(val);
          connectBtn.disabled = false;
          if (!res.ok) {
            statusEl.className = "alusi-modal-status err";
            statusEl.textContent = res.error || "同步失败，请检查网络或 Token 权限。";
            return;
          }
          setToken(val, Boolean(remember.checked));
          if (typeof onSynced === "function") onSynced(res);
          renderConnected(res);
        };

        connectBtn.addEventListener("click", doConnect);
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            doConnect();
          }
        });
        setTimeout(() => input.focus(), 20);
      };

      const renderConnected = (initialRes = null) => {
        card.innerHTML = `
          <div class="alusi-modal-head">
            <div>
              <div class="alusi-modal-kicker">ALUSI SYNC · GITHUB GIST</div>
              <h2 class="alusi-modal-title">跨设备学习同步</h2>
            </div>
            <button class="alusi-modal-close" type="button" aria-label="关闭">×</button>
          </div>
          <p class="alusi-modal-desc">
            已使用共享的 GitHub Token 直连你的私密 Gist（<code>${LEARNING_GIST_FILE}</code>），按最新时间戳双向合并，不会覆盖其他设备进度。
          </p>
          <div class="alusi-modal-status">正在与私密 Gist 双向同步…</div>
          <div class="alusi-modal-foot">
            <button class="alusi-btn danger disconnect-btn" type="button">断开 / 更换 Token</button>
            <div class="alusi-modal-actions">
              <button class="alusi-btn sync-now-btn" type="button">立即同步</button>
              <button class="alusi-btn primary done-btn" type="button">完成</button>
            </div>
          </div>
        `;

        const statusEl = card.querySelector(".alusi-modal-status");
        const syncNowBtn = card.querySelector(".sync-now-btn");
        const disconnectBtn = card.querySelector(".disconnect-btn");

        const showResult = (res) => {
          if (res.ok) {
            statusEl.className = "alusi-modal-status ok";
            statusEl.textContent = `✓ 同步完成（${formatStamp()}）：已掌握 ${res.doneCount} 课 · 代码草稿 ${res.draftCount} 份 · 精读进度 ${res.readCount} 篇`;
          } else {
            statusEl.className = "alusi-modal-status err";
            statusEl.textContent = res.error || "同步失败";
          }
        };

        const runNow = async () => {
          syncNowBtn.disabled = true;
          statusEl.className = "alusi-modal-status";
          statusEl.textContent = "正在与私密 Gist 双向同步…";
          const res = await syncProgress();
          syncNowBtn.disabled = false;
          if (res.authError) {
            renderTokenForm(res.error || "Token 已失效或权限不足，请重新输入。");
            return;
          }
          showResult(res);
          if (res.ok && typeof onSynced === "function") onSynced(res);
        };

        card.querySelector(".alusi-modal-close").addEventListener("click", close);
        card.querySelector(".done-btn").addEventListener("click", close);
        syncNowBtn.addEventListener("click", runNow);
        disconnectBtn.addEventListener("click", () => {
          clearToken();
          window.dispatchEvent(new CustomEvent("alusi:sync-updated", { detail: { disconnected: true } }));
          renderTokenForm();
        });

        if (initialRes) {
          showResult(initialRes);
        } else {
          runNow();
        }
      };

      if (hasToken()) renderConnected();
      else renderTokenForm();
    });
  }

  function openQuickNoteModal(opts = {}) {
    const sourceTitle = String(opts.sourceTitle || "ALUSI 随手记").trim();
    const sourceUrl = String(opts.sourceUrl || "").trim();
    const snippet = String(opts.snippet || "");

    mountModal((card, close) => {
      const esc = (s) =>
        String(s || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");

      card.innerHTML = `
        <div class="alusi-modal-head">
          <div>
            <div class="alusi-modal-kicker">QUICK NOTE · 随手记</div>
            <h2 class="alusi-modal-title">摘录灵感至私密草稿本</h2>
          </div>
          <button class="alusi-modal-close" type="button" aria-label="关闭">×</button>
        </div>
        <div class="alusi-context-pill" title="${esc(sourceTitle)}">${esc(sourceTitle)}</div>
        <textarea class="alusi-modal-textarea" placeholder="写下你的思考、推导或疑问…"></textarea>
        <div class="alusi-modal-status" hidden></div>
        <div class="alusi-modal-foot">
          <a class="alusi-btn" href="/draft/" target="_blank" rel="noopener noreferrer">打开草稿本 ↗</a>
          <div class="alusi-modal-actions">
            <button class="alusi-btn cancel-btn" type="button">取消</button>
            <button class="alusi-btn primary save-btn" type="button">存入草稿本 (/draft/)</button>
          </div>
        </div>
      `;

      const ta = card.querySelector(".alusi-modal-textarea");
      const statusEl = card.querySelector(".alusi-modal-status");
      const saveBtn = card.querySelector(".save-btn");

      if (snippet.trim()) {
        ta.value = snippet.replace(/\s+$/, "") + "\n\n";
      }

      card.querySelector(".alusi-modal-close").addEventListener("click", close);
      card.querySelector(".cancel-btn").addEventListener("click", close);

      const handleSave = async () => {
        const text = ta.value.trim();
        if (!text) {
          statusEl.className = "alusi-modal-status err";
          statusEl.textContent = "请先输入或摘录笔记内容。";
          statusEl.hidden = false;
          ta.focus();
          return;
        }
        saveBtn.disabled = true;
        statusEl.className = "alusi-modal-status";
        statusEl.textContent = hasToken() ? "正在写入私密草稿本 Gist…" : "正在暂存至本机…";
        statusEl.hidden = false;

        const res = await saveQuickNote({ sourceTitle, sourceUrl, snippetText: text });
        saveBtn.disabled = false;

        if (res.mode === "gist") {
          statusEl.className = "alusi-modal-status ok";
          statusEl.textContent = "✓ 已同步至私密草稿本";
          saveBtn.textContent = "再次保存";
        } else {
          statusEl.className = "alusi-modal-status ok";
          statusEl.textContent = "✓ 已暂存本机（打开 /draft/ 解锁后自动汇入私密 Gist）";
        }
      };

      saveBtn.addEventListener("click", handleSave);
      ta.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault();
          handleSave();
        }
      });

      setTimeout(() => {
        ta.focus();
        ta.selectionStart = ta.selectionEnd = ta.value.length;
      }, 20);
    });
  }

  window.AlusiSync = {
    TOKEN_KEY,
    hasToken,
    getToken,
    setToken,
    clearToken,
    syncProgress,
    scheduleAutoSync,
    openSyncModal,
    openQuickNoteModal,
  };
})();
