(() => {
const URL = "https://ksfbabumbidclpzmyywg.supabase.co";
const KEY = "sb_publishable_P28iOStdwl634VrQUFO64Q_IjQ8_i-T";

const CATS = [["Safety","#f5b301"],["Equipment","#ff6b4a"],["Routes & sites","#14b8c4"],["Team & morale","#4a8cff"],["Clients","#b45cff"],["Other","#9aa59e"]];
const color = c => (CATS.find(x => x[0] === c) || CATS[5])[1];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

const code = "LBN-Central";
let admin = store.get("adminCode", "");
let liked = store.get("liked", {});
let ideas = [], filter = "All", sort = "new", busy = false, editing = null;

async function rpc(fn, args) {
  const r = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(args)
  });
  if (!r.ok) { const t = await r.text(); const e = new Error(t); e.bad = /bad code/.test(t); throw e; }
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

function badCode() { $("g").innerHTML = `<div class="empty"><b>The wall is closed</b>Ask your manager to check the site settings.</div>`; }

// ---------- compose ----------
const t = $("t"), p = $("p"), msg = $("msg");
t.addEventListener("input", () => { p.disabled = !t.value.trim(); });
$("f").addEventListener("submit", async e => {
  e.preventDefault(); const text = t.value.trim(); if (!text) return;
  p.disabled = true; msg.textContent = "Posting…";
  try {
    await rpc("post_idea", { c: code, t: text, k: "Other" });
    t.value = ""; msg.textContent = "Pinned! Thanks for the idea.";
    load();
  } catch (err) {
    if (err.bad) badCode();
    else msg.textContent = "Couldn't post. Check your connection and try again.";
    p.disabled = false;
  }
});

// ---------- wall ----------
function ago(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return "just now"; if (s < 3600) return Math.floor(s / 60) + " min ago";
  if (s < 86400) return Math.floor(s / 3600) + " h ago";
  const d = Math.floor(s / 86400); return d < 30 ? d + " d ago" : new Date(ts).toLocaleDateString();
}
function setIdeas(list) {
  const rows = (list || []).map(i => ({ id: i.id, text: i.text, cat: i.cat || "", likes: i.likes || 0, created: Date.parse(i.created_at) || 0 }));
  const reps = {};
  rows.filter(r => r.cat.startsWith("reply:")).sort((a, b) => a.created - b.created).forEach(r => {
    const pid = r.cat.slice(6); (reps[pid] = reps[pid] || { ids: [], text: "" }); reps[pid].ids.push(r.id); reps[pid].text = r.text;
  });
  ideas = rows.filter(r => !r.cat.startsWith("reply:")).map(i => ({ ...i, reply: reps[i.id] ? reps[i.id].text : "", replyIds: reps[i.id] ? reps[i.id].ids : [] }));
  if (!editing) draw();
}
function drawBar() {
  $("bar").innerHTML = ideas.length ? `<span class="total">${ideas.length} idea${ideas.length > 1 ? "s" : ""}</span><button class="chip sort" type="button" id="s">${sort === "new" ? "Newest first" : "Most liked first"}</button>` : "";
}
function draw() {
  drawBar();
  const list = ideas.slice();
  list.sort(sort === "new" ? (a, b) => b.created - a.created : (a, b) => b.likes - a.likes || b.created - a.created);
  if (!list.length) { $("g").innerHTML = `<div class="empty"><b>The wall is empty</b>Be the first to pin an idea.</div>`; return; }
  const heart = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.5l-2.3 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/></svg>`;
  const PAPER = ["#ffe066","#ffc8dd","#bde0fe","#caffbf","#ffd6a5","#e4c1f9"];
  const h = id => { let x = 0; for (const ch of String(id)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
  $("g").innerHTML = list.map(i => `<article class="note" style="background:${PAPER[h(i.id) % PAPER.length]};transform:rotate(${((h(i.id) >> 4) % 5 - 2) * 0.6}deg)">
    ${admin ? `<button class="del" data-d="${esc(i.id)}" aria-label="Delete idea">×</button>` : ""}
    <p>${esc(i.text)}</p>
    ${editing === i.id ? `<form class="rform" data-r="${esc(i.id)}"><textarea maxlength="500" placeholder="Write a reply…">${esc(i.reply)}</textarea><div class="ractions"><button type="button" class="rcancel">Cancel</button><button type="submit" class="rsave">Save reply</button></div></form>`
      : i.reply ? `<div class="reply"><b>Manager reply</b>${esc(i.reply)}</div>` : ""}
    ${admin && editing !== i.id ? `<button class="redit" data-e="${esc(i.id)}" type="button">${i.reply ? "Edit reply" : "Reply"}</button>` : ""}
    <div class="meta"><span>${esc(ago(i.created))}</span>
    <button class="like" data-l="${esc(i.id)}" aria-pressed="${!!liked[i.id]}" aria-label="Plus one">${heart}${i.likes}</button></div></article>`).join("");
}
async function load() {
  if (!code || busy) return; busy = true;
  try { setIdeas(await rpc("get_ideas", { c: code })); }
  catch (err) {
    if (err.bad) badCode();
    else if (!ideas.length) $("g").innerHTML = `<div class="empty"><b>Can't reach the wall</b>Check your connection — it will retry by itself.</div>`;
  }
  busy = false;
}

$("bar").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.id === "s") sort = sort === "new" ? "top" : "new";
  draw();
});

$("g").addEventListener("click", async e => {
  const l = e.target.closest("[data-l]"), d = e.target.closest("[data-d]"), ed = e.target.closest("[data-e]");
  if (ed) { editing = ed.dataset.e; draw(); const ta = document.querySelector(".rform textarea"); if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } return; }
  if (e.target.closest(".rcancel")) { editing = null; draw(); return; }
  if (l) {
    const id = l.dataset.l, i = ideas.find(x => x.id === id); if (!i) return;
    const on = !liked[id];
    if (on) liked[id] = true; else delete liked[id];
    store.set("liked", liked); i.likes = Math.max(0, i.likes + (on ? 1 : -1)); draw();
    try { await rpc("like_idea", { c: code, i: id, d: on ? 1 : -1 }); }
    catch (err) { if (on) delete liked[id]; else liked[id] = true; store.set("liked", liked); msg.textContent = "Couldn't save your +1. Try again."; load(); }
  }
  if (d) {
    if (d.dataset.sure !== "1") { d.dataset.sure = "1"; d.textContent = "?"; d.setAttribute("aria-label", "Tap again to delete"); setTimeout(() => { d.dataset.sure = ""; d.textContent = "×"; }, 3000); return; }
    try {
      const i = ideas.find(x => x.id === d.dataset.d);
      await rpc("delete_idea", { a: admin, i: d.dataset.d });
      for (const rid of (i ? i.replyIds : [])) await rpc("delete_idea", { a: admin, i: rid });
      load();
    }
    catch (err) { msg.textContent = err.bad ? "Wrong manager code." : "Couldn't delete. Try again."; if (err.bad) { admin = ""; store.del("adminCode"); draw(); } }
  }
});

$("g").addEventListener("submit", async e => {
  const f = e.target.closest(".rform"); if (!f) return; e.preventDefault();
  const id = f.dataset.r, r = f.querySelector("textarea").value.trim(), btn = f.querySelector(".rsave");
  btn.disabled = true; btn.textContent = "Saving…";
  try {
    const i = ideas.find(x => x.id === id);
    // check the manager code (a delete of a non-existent row fails only on a wrong code)
    await rpc("delete_idea", { a: admin, i: "00000000-0000-0000-0000-000000000000" });
    for (const rid of (i ? i.replyIds : [])) await rpc("delete_idea", { a: admin, i: rid });
    if (r) await rpc("post_idea", { c: code, t: r, k: "reply:" + id });
    if (i) { i.reply = r; i.replyIds = []; }
    editing = null; draw(); load();
  } catch (err) {
    btn.disabled = false; btn.textContent = "Save reply";
    msg.textContent = err.bad ? "Wrong manager code." : "Couldn't save the reply. Try again.";
    if (err.bad) { admin = ""; editing = null; store.del("adminCode"); mLabel(); draw(); }
  }
});

// ---------- manager ----------
const mBtn = $("m");
const mLabel = () => { mBtn.textContent = admin ? "Manager mode on — tap to turn off" : "Manager"; };
mLabel();
mBtn.addEventListener("click", () => {
  if (admin) { admin = ""; editing = null; store.del("adminCode"); mLabel(); draw(); return; }
  const box = document.createElement("form");
  box.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;max-width:420px";
  box.innerHTML = `<input id="ac" class="field" type="password" placeholder="Manager code" style="flex:1;min-height:44px"><button class="btn">OK</button>`;
  mBtn.after(box); mBtn.style.display = "none"; box.querySelector("input").focus();
  box.addEventListener("submit", ev => {
    ev.preventDefault(); const v = box.querySelector("input").value.trim();
    box.remove(); mBtn.style.display = "";
    if (v) { admin = v; store.set("adminCode", v); }
    mLabel(); draw();
  });
});

// ---------- start ----------
load();
setInterval(() => { if (!document.hidden) load(); }, 20000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
})();
