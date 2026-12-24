"use strict";
// Progress is kept only in this browser (localStorage key ss1). It leaves the phone only when the person taps Send or Copy.
const PER_DAY = 20, DUELS = 6, CARDS = 6; // about 15 minutes a day
const REPORT = "https://github.com/888gytis/shorts-school-factory/issues/new"; // private: only the owner can open it
const HOOKS = ["Curiosity gap", "Strange sight", "Promised result", "Bold claim", "That's so me", "Danger & stakes", "Emotion first", "Famous face"];
const PLAN = ["Hooks", "Why people share", "Formats", "Story and endings", "Text and fonts", "Sound and music", "Editing and camera", "Platforms", "Finding ideas", "Test like a pro"];
const HOOK_HELP = {"Curiosity gap":"A question is open. You stay for the answer.","Strange sight":"The picture looks wrong or new.","Promised result":"You see or hear what you will get.","Bold claim":"A strong sentence you want to check or fight.","That's so me":"You see your own life.","Danger & stakes":"Something bad could happen.","Emotion first":"A feeling comes before the facts.","Famous face":"You stop because you know the person."};
const $ = (s, r = document) => r.querySelector(s), view = $("#view");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let S = {guess:{}, seen:{}, saved:{}, cards:{}, duels:{}, done:{}, use:{}};
try { S = {...S, ...JSON.parse(localStorage.getItem("ss1") || "{}")}; } catch {}
const save = () => { try { localStorage.setItem("ss1", JSON.stringify(S)); } catch {} };
let days = [], day = null, all = {}, filter = "study", io = null, soundOn = false, timer = 0;
const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + "M" : Math.round(n / 1e3) + "K";
const today = () => new Date().toLocaleDateString("sv");
const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv"); };
const toast = t => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); };
const get = async p => { const r = await fetch(p, {cache:"no-cache"}); if (!r.ok) throw Error(r.status); return r.json(); };
// Keep each day short. Older, longer days show their first videos plus anything already answered or saved.
const trim = d => ({...d, videos:d.videos.filter((v, i) => i < PER_DAY || S.guess[v.id] || S.saved[v.id]), duels:d.duels.slice(0, DUELS)});
const load = async d => all[d] || (all[d] = trim(await get(`data/${d}.json`)));
const getDays = async () => (await get("data/index.json")).filter((d, i) => !i || d.date <= today()); // lessons may be published a day early
// Learning time: counted while the page is open and a video plays or something was touched in the last minute.
let touched = Date.now();
["pointerdown", "scroll", "touchmove"].forEach(e => addEventListener(e, () => { touched = Date.now(); }, {capture:true, passive:true}));
setInterval(() => { if (!document.hidden && day && (playing || Date.now() - touched < 6e4)) { S.use[today()] = (S.use[today()] || 0) + 10; save(); } }, 1e4);
const mark = k => { (S.done[day.date] ||= {})[k] = 1; save(); };
const isDone = k => !!S.done[day.date]?.[k];

/* ---------- Today ---------- */
function vToday() {
  const st = day.videos.filter(v => v.study), sg = st.filter(v => S.guess[v.id]).length, ag = day.videos.filter(v => S.guess[v.id]).length, due = dueCards().length;
  const row = (on, t, s, attr) => `<li><${attr.startsWith("href") ? "a" : "button"} ${attr}><span class="tick ${on ? "on" : ""}">${on ? "✓" : ""}</span><span><b>${t}</b><small>${s}</small></span></${attr.startsWith("href") ? "a" : "button"}></li>`;
  const nums = days.map(d => d.num);
  view.innerHTML = `<div class="page">
  <div class="days" role="group" aria-label="Days">${PLAN.map((_, i) => { const d = days.find(x => x.num === i + 1); return d ? `<button data-day="${d.date}" aria-pressed="${d.date === day.date}" aria-label="Day ${i + 1}">${i + 1}</button>` : `<span title="${esc(PLAN[i])}">${i + 1}</span>`; }).join("")}</div>
  <p class="soft">Day ${day.num} of 10: ${esc(day.theme)}</p><h1>${esc(day.title)}</h1><p class="lead">${esc(day.idea)}</p>
  <ol class="steps">
   ${row(isDone("lesson"), "Read the 3 rules", "2 minutes, right below", 'data-go="rules"')}
   ${row(sg >= st.length, "Study 10 videos", `Guess the hook, then see why it works. ${sg} of ${st.length} done`, 'href="#watch"')}
   ${row(isDone("train"), "Train your eye", `${day.duels.length} duels${due ? ` and ${Math.min(due, CARDS)} cards` : ""}`, 'href="#train"')}
   ${row(isDone("make"), "Make something small", esc(day.mission.time), 'data-go="make"')}
  </ol>
  <p class="soft small" style="margin-top:14px">That is the whole lesson, about 15 minutes. Want more? ${day.videos.length - st.length} extra videos are under All (${ag} of ${day.videos.length} done).</p>
  <h2 id="rules">The 3 rules</h2>${day.rules.map(r => `<div class="rule"><b>${esc(r[0])}</b>${esc(r[1])}</div>`).join("")}
  ${isDone("lesson") ? "" : `<button class="main" data-mark="lesson">I read it</button>`}
  <h2>What the data says</h2><p>${esc(day.finding)}</p><div class="box"><b>Trap of the day.</b> ${esc(day.trap)}</div>
  <h2 id="make">Make something small</h2><p>${esc(day.mission.text)}</p><button class="${isDone("make") ? "" : "main"}" data-mark="make">${isDone("make") ? "Done ✓" : "I made it"}</button>
  <h2>The 10 days</h2><ol class="soft">${PLAN.map((p, i) => `<li${i + 1 === day.num ? ' style="color:var(--ink);font-weight:700"' : ""}>${esc(p)}</li>`).join("")}</ol>
  </div>`;
}

/* ---------- Watch ---------- */
const src = v => v.p === "youtube"
  ? `https://www.youtube.com/embed/${v.id}?enablejsapi=1&autoplay=1&mute=1&playsinline=1&loop=1&playlist=${v.id}&rel=0&origin=${encodeURIComponent(location.origin)}`
  : `https://www.tiktok.com/player/v1/${v.id}?autoplay=1&loop=1&rel=0&music_info=1&description=0&native_context_menu=0`;
let cur = null, playing = false;
function cmd(name) {
  const f = $("iframe", cur || document); if (!f || !cur) return;
  if (cur.dataset.p === "youtube") f.contentWindow.postMessage(JSON.stringify({event:"command", func:{play:"playVideo", pause:"pauseVideo", mute:"mute", unMute:"unMute"}[name], args:[]}), "https://www.youtube.com");
  else f.contentWindow.postMessage({type:name, value:undefined, "x-tiktok-player":true}, "https://www.tiktok.com");
}
addEventListener("message", e => {
  const f = cur && $("iframe", cur); if (!f || e.source !== f.contentWindow) return;
  let d = e.data; if (typeof d === "string") { try { d = JSON.parse(d); } catch { return; } }
  if (e.origin === "https://www.tiktok.com" && d?.["x-tiktok-player"]) {
    if (d.type === "onPlayerReady") { cmd("mute"); cmd("play"); if (soundOn) setTimeout(() => cmd("unMute"), 500); }
    if (d.type === "onStateChange") playing = d.value === 1;
    if (d.type === "onPlayerError" || d.type === "onError") fail();
  } else if (e.origin === "https://www.youtube.com") {
    const s = d?.info?.playerState ?? (d?.event === "onStateChange" ? d.info : undefined);
    if (typeof s === "number") playing = s === 1;
    if (d?.event === "onReady" && soundOn) setTimeout(() => cmd("unMute"), 500);
  }
});
// If the phone blocks remote control, remove our layer so the video's own buttons work.
function bare() { const c = cur && $(".cover", cur), b = cur && $(".snd", cur); c?.remove(); if (b) b.remove(); }
// TikTok sometimes limits how many videos play outside its app. Offer the app and one retry.
function fail() {
  if (!cur || $(".fail", cur)) return; clearTimeout(timer); const v = day.videos.find(x => x.id === cur.dataset.id);
  $(".vid", cur).innerHTML = `<div class="fail"><b>TikTok won't play this one here right now.</b><a class="btn main" href="${esc(v.url)}" target="_blank" rel="noopener">Watch in TikTok</a><button data-retry>Try again</button></div>`;
}
function start(sl) {
  if (cur === sl) return; stop(); cur = sl; playing = false;
  const v = day.videos.find(x => x.id === sl.dataset.id), box = $(".vid", sl);
  box.innerHTML = `<iframe src="${src(v)}" title="Video by ${esc(v.by)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe><button class="cover" aria-label="Play or pause"></button><button class="snd">${soundOn ? "Sound on" : "Turn sound on"}</button>`;
  if (v.p === "youtube") $("iframe", box).addEventListener("load", e => e.target.contentWindow?.postMessage(JSON.stringify({event:"listening", id:1, channel:"widget"}), "https://www.youtube.com"));
  timer = setTimeout(() => { if (!playing) bare(); }, 6000);
  S.seen[v.id] = 1; save();
}
function stop() { clearTimeout(timer); playing = false; if (cur) $(".vid", cur).innerHTML = `<span class="ph">Loading video…</span>`; cur = null; }
function feedList() {
  if (filter === "study") return day.videos.filter(v => v.study);
  if (filter === "all") return day.videos;
  if (filter === "new") return day.videos.filter(v => !S.guess[v.id]);
  return day.videos.filter(v => v.hook === filter);
}
function info(v) {
  const g = S.guess[v.id];
  const meta = `<div class="meta"><span>${v.p === "youtube" ? "YouTube" : "TikTok"}, ${esc(v.by)}</span><b>${fmt(v.views)} views</b><span>${v.x > 999 ? "1000x+" : v.x + "x"} their normal</span></div>`;
  if (!g) {
    const i = [...v.id].reduce((a, c) => a + c.charCodeAt(0), 0), o = HOOKS.filter(h => h !== v.hook), opt = [v.hook, o[i % 7], o[(i + 2) % 7], o[(i + 5) % 7]].sort((a, b) => (a.charCodeAt(2) * 7 + i) % 11 - (b.charCodeAt(2) * 7 + i) % 11);
    return meta + `<b>What makes you stay?</b><div class="chips">${opt.map(h => `<button data-guess="${esc(h)}">${esc(h)}</button>`).join("")}</div>`;
  }
  const ok = g === v.hook, tk = v.p === "tiktok";
  return meta + `<b class="${ok ? "right" : "wrong"}">${ok ? "Yes: " : "I'd say: "}${esc(v.hook)}</b><span class="soft small"> ${ok ? "" : `(you said ${esc(g)})`} ${esc(HOOK_HELP[v.hook])}</span>
  ${v.paid ? `<p class="warn small" style="margin:8px 0 0">Almost nobody shared this. The views are probably paid ads.</p>` : ""}
  <dl><dt>Why it works</dt><dd>${esc(v.why)}</dd><dt>What is special</dt><dd>${esc(v.uniq)}</dd><dt>Steal this</dt><dd class="steal">${esc(v.steal)}</dd>
  ${v.deep ? `<dt>Second by second</dt><dd><ul class="beats">${v.deep.beats.map(b => `<li>${esc(b)}</li>`).join("")}</ul></dd><dt>Text and look</dt><dd>${esc(v.deep.look)}</dd><dt>Sound</dt><dd>${esc(v.deep.sound)}</dd>` : ""}
  <dt>Facts</dt><dd class="small">Format: ${esc(v.fmt)}. ${esc(v.fuel)}.${tk ? ` ${Math.round(v.dur)} seconds, ${v.cuts == null ? "?" : v.cuts} cuts. Shared by ${v.share}%, saved by ${v.save}%.` : ""} Posted ${Math.max(1, Math.round(v.age))} days before this lesson.</dd></dl>
  <p class="soft small" style="margin:8px 0 0">${tk ? "My reading is based on 6 frames and the spoken words." : "My reading is based on 3 frames and the title, so check it yourself."}</p>
  <div class="row"><button data-save>${S.saved[v.id] ? "Saved ✓" : "Save"}</button><a class="btn" href="${esc(v.url)}" target="_blank" rel="noopener">Open app</a><button class="main" data-next>Next</button></div>`;
}
function vWatch(keep) {
  const L = feedList(), fs = [["study", "Study 10"], ["all", "All " + day.videos.length], ["new", "Not done"], ...HOOKS.map(h => [h, h])];
  view.innerHTML = `<div class="watch"><div class="bar" role="group" aria-label="Filter">${fs.map(([k, t]) => `<button data-f="${esc(k)}" aria-pressed="${k === filter}">${esc(t)}</button>`).join("")}</div>
  <div class="feed">${L.map(v => `<section class="slide" data-id="${v.id}" data-p="${v.p}"><div class="vid"><span class="ph">Loading video…</span></div><div class="info">${info(v)}</div></section>`).join("")}
  <section class="slide" data-end><div class="page" style="margin:auto"><h1>${L.length ? "That's the end." : "Nothing left here."}</h1><p class="lead">There is no endless feed. Now train your eye, or make something.</p><a class="btn main" href="#train">Train</a></div></section></div></div>`;
  const feed = $(".feed"); io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) e.target.dataset.id ? start(e.target) : stop(); }), {root:feed, threshold:[.61]});
  feed.querySelectorAll(".slide").forEach(s => io.observe(s));
  $(`.bar [aria-pressed=true]`)?.scrollIntoView({inline:"center", block:"nearest"});
  if (!keep) { const i = L.findIndex(v => !S.guess[v.id]); if (i > 0) feed.children[i].scrollIntoView(); }
}

/* ---------- Train ---------- */
const cardList = () => Object.values(all).flatMap(d => d.cards.map((c, i) => ({...c, id:`${d.date}-${i}`, date:d.date})));
const dueCards = () => cardList().filter(c => !S.cards[c.id] || S.cards[c.id].due <= today());
let trainQ = null;
function vTrain() {
  if (!trainQ || trainQ.day !== day.date) trainQ = {day:day.date, i:0, ans:null, items:[...day.duels.map((d, i) => ({t:"duel", d, id:`${day.date}-${i}`})).filter(x => !(x.id in S.duels)), ...dueCards().slice(0, CARDS).map(c => ({t:"card", c, id:c.id}))]};
  const q = trainQ.items[trainQ.i];
  if (!q) {
    mark("train"); const D = Object.values(S.duels), r = D.filter(Boolean).length, G = {};
    Object.values(all).forEach(d => d.videos.forEach(v => { if (S.guess[v.id]) { (G[v.hook] ||= [0, 0])[1]++; if (S.guess[v.id] === v.hook) G[v.hook][0]++; } }));
    const tot = Object.values(G).reduce((a, g) => [a[0] + g[0], a[1] + g[1]], [0, 0]), weak = Object.entries(G).filter(([, g]) => g[1] >= 2 && g[0] < g[1]).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
    view.innerHTML = `<div class="page"><h1>Training done</h1><p class="lead">Cards you missed come back tomorrow. Cards you knew come back later, so they stay in your memory.</p>
    <h2>Your eye</h2><p>Duels: ${D.length ? `<b>${r} of ${D.length}</b> right. Guessing blindly gives half.` : "none yet."}</p><p>Hooks: ${tot[1] ? `<b>${tot[0]} of ${tot[1]}</b> the same as mine.` : "none yet. Go to Watch."}</p>
    ${weak ? `<div class="box"><b>Hardest for you: ${esc(weak[0])}.</b> ${esc(HOOK_HELP[weak[0]])}<p style="margin:12px 0 0"><button data-weak="${esc(weak[0])}">Practice this one</button></p></div>` : ""}
    <h2>Make the next lesson fit you</h2><p>Claude can't see your answers until you send them. Tap Send, then the green button on GitHub. Only you can see that page.</p><div class="row"><a class="btn main" data-send href="${REPORT}?title=${encodeURIComponent("Results day " + day.num)}&body=${encodeURIComponent(report())}" target="_blank" rel="noopener">Send my results</a><button data-copy>Copy instead</button></div></div>`;
    return;
  }
  const n = trainQ.items.length, head = `<div class="meter"><i style="width:${100 * trainQ.i / n}%"></i></div><p class="soft">${trainQ.i + 1} of ${n}</p>`, a = trainQ.ans, next = `<button class="main" data-tnext>Next</button>`;
  if (q.t === "duel") {
    const d = q.d, side = k => { const x = d[k]; return `<button data-duel="${k}" ${a ? "disabled" : ""} class="${a ? (d.win === k ? "right" : a === k ? "wrong" : "") : ""}"><img src="${esc(x.img)}" alt="" loading="eager"><span>${a ? `<b>${fmt(x.views)} views</b><br>` : ""}${esc(x.title.replace(/#\S+/g, "").trim().slice(0, 80))}</span></button>`; };
    view.innerHTML = `<div class="page">${head}<h1 style="font-size:26px">Which one won?</h1><p class="soft">Same creator, posted within 3 weeks of each other: ${esc(d.creator)}</p><div class="duel">${side("a")}${side("b")}</div>${a ? `<div class="box"><b class="${a === d.win ? "right" : "wrong"}">${a === d.win ? "Right." : "Not this time."}</b> The winner got ${d.x}x more views.<p style="margin:8px 0 0">${esc(d.why)}</p><p class="soft small" style="margin:8px 0 0">The numbers are real. The reason is my best guess.</p></div>${next}` : ""}</div>`;
  } else {
    const c = q.c;
    view.innerHTML = `<div class="page">${head}<h1 style="font-size:26px">${esc(c.q)}</h1><div class="opts">${c.o.map((o, i) => `<button data-card="${i}" ${a != null ? "disabled" : ""} class="${a != null ? (i === c.a ? "right" : i === a ? "wrong" : "") : ""}">${esc(o)}</button>`).join("")}</div>${a != null ? `<div class="box">${esc(c.w)}</div>${next}` : ""}</div>`;
  }
  if (a != null) $("[data-tnext]").scrollIntoView({block:"nearest"});
}

// What Claude needs to aim the next lesson: time, amount, misses.
function report() {
  const G = {}, miss = {}, D = Object.values(all).sort((a, b) => a.num - b.num);
  D.forEach(d => d.videos.forEach(x => { const g = S.guess[x.id]; if (!g) return; const k = G[x.hook] ||= [0, 0]; k[1]++; if (g === x.hook) k[0]++; else { const m = `${x.hook} (said ${g})`; miss[m] = (miss[m] || 0) + 1; } }));
  const list = (o, f) => Object.entries(o).map(f).join(", ") || "none", du = Object.entries(S.duels);
  return `Shorts School results, day ${day.num}
Minutes per date: ${list(S.use, ([k, s]) => `${k} ${Math.round(s / 60)}`)}
Per lesson: ${D.map(d => `day ${d.num}: opened ${d.videos.filter(v => S.seen[v.id]).length}, guessed ${d.videos.filter(v => S.guess[v.id]).length}, steps ${Object.keys(S.done[d.date] || {}).join("+") || "none"}`).join("; ")}
Hooks right: ${list(G, ([k, g]) => `${k} ${g[0]}/${g[1]}`)}
Hooks missed: ${Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} x${n}`).join(", ") || "none"}
Duels right: ${du.filter(x => x[1]).length}/${du.length}, missed: ${du.filter(x => !x[1]).map(x => x[0]).slice(-12).join(" ") || "none"}
Cards to repeat: ${Object.entries(S.cards).filter(([, c]) => !c.box).map(([k]) => k).slice(-20).join(" ") || "none"}
Saved: ${D.flatMap(d => d.videos).filter(x => S.saved[x.id]).map(x => x.url).slice(-10).join(" ") || "none"}`;
}

/* ---------- Playbook ---------- */
function vBook() {
  const G = {}; days.filter(d => all[d.date]).forEach(d => all[d.date].playbook.forEach(([k, t]) => (G[k] ||= []).push([t, d.num])));
  const vids = Object.values(all).flatMap(d => d.videos), sv = vids.filter(v => S.saved[v.id]), F = {};
  vids.forEach(v => { const f = F[v.fmt] ||= {n:0, v:null}; f.n++; if (!f.v || v.x > f.v.x) f.v = v; });
  view.innerHTML = `<div class="page"><h1>Playbook</h1><p class="lead">Everything you learn collects here. It grows every day.</p>
  ${Object.entries(G).map(([k, L], i) => `<details ${i ? "" : "open"}><summary>${esc(k)} <span class="soft">${L.length}</span></summary><ul>${L.map(([t]) => `<li>${esc(t)}</li>`).join("")}</ul></details>`).join("")}
  <details><summary>The 8 hooks</summary><ul>${HOOKS.map(h => `<li><b>${esc(h)}.</b> ${esc(HOOK_HELP[h])}</li>`).join("")}</ul></details>
  <details><summary>All formats seen <span class="soft">${Object.keys(F).length}</span></summary><ul>${Object.entries(F).sort((a, b) => b[1].n - a[1].n).map(([k, f]) => `<li><b>${esc(k)}</b> (${f.n}). <a style="color:var(--ink)" href="${esc(f.v.url)}" target="_blank" rel="noopener">Example by ${esc(f.v.by)}</a></li>`).join("")}</ul></details>
  <details><summary>What the platforms say</summary><ul>
   <li><b>YouTube</b> shows you "Viewed vs swiped away": how many people stayed when your Short appeared. <a style="color:var(--ink)" href="https://support.google.com/youtube/answer/12220281" target="_blank" rel="noopener">YouTube Help</a></li>
   <li><b>YouTube</b> counts a view from the first frame. "Engaged views" are the people who really stayed. <a style="color:var(--ink)" href="https://blog.youtube/inside-youtube/engaged-views-youtube-explained/" target="_blank" rel="noopener">YouTube blog</a></li>
   <li><b>Instagram</b>: its boss is widely quoted naming watch time, likes and sends per person reached. Sends help most with people who don't follow you. <a style="color:var(--ink)" href="https://creatorflow.so/blog/instagram-algorithm/" target="_blank" rel="noopener">Second-hand summary</a></li>
   <li>No platform publishes the exact formula. Anyone who sells you one is guessing.</li></ul></details>
  <details class="saved"><summary>Saved videos <span class="soft">${sv.length}</span></summary>${sv.length ? `<ul>${sv.map(v => `<li><a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.by)}</a>: ${esc(v.steal)}</li>`).join("")}</ul>` : `<p class="soft">Tap Save under a video to keep it here.</p>`}</details>
  <h2>How to read this</h2><p class="soft small">Views, shares and dates are real public numbers. "Their normal" is the middle value of that creator's last 15 to 20 videos. "Why it works" is a trained guess, not proof. Your progress stays in this browser until you tap Send, so always open the same bookmark.</p></div>`;
}

/* ---------- Router and clicks ---------- */
function route(keep) {
  const r = (location.hash || "#today").slice(1); stop();
  document.querySelectorAll("nav a").forEach(a => a.getAttribute("href") === "#" + r ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  view.scrollTop = 0; view.style.overflowY = r === "watch" ? "hidden" : "auto"; ({watch:vWatch, train:vTrain, book:vBook}[r] || vToday)(keep);
}
addEventListener("hashchange", () => { if (day) route(); });
view.addEventListener("click", async e => {
  const b = e.target.closest("button,[data-go]"); if (!b) return; const D = b.dataset, sl = b.closest(".slide"), v = sl?.dataset.id && day.videos.find(x => x.id === sl.dataset.id);
  if (D.day) { day = await load(D.day); trainQ = null; route(); }
  else if (D.go) $("#" + D.go).scrollIntoView({behavior:"smooth"});
  else if (D.mark) { mark(D.mark); toast("Done"); const y = view.scrollTop; vToday(); view.scrollTop = y; }
  else if (D.f) { filter = D.f; stop(); vWatch(); }
  else if (D.guess) { S.guess[v.id] = D.guess; save(); $(".info", sl).innerHTML = info(v); $(".info", sl).scrollTop = 0; }
  else if ("save" in D) { S.saved[v.id] ? delete S.saved[v.id] : S.saved[v.id] = 1; save(); b.textContent = S.saved[v.id] ? "Saved ✓" : "Save"; }
  else if ("retry" in D) { cur = null; start(sl); }
  else if ("next" in D) sl.nextElementSibling?.scrollIntoView({behavior:"smooth"});
  else if (b.classList.contains("cover")) { playing ? cmd("pause") : cmd("play"); }
  else if (b.classList.contains("snd")) {
    soundOn = !soundOn; b.textContent = soundOn ? "Sound on" : "Turn sound on"; cmd(soundOn ? "unMute" : "mute"); cmd("play");
    if (soundOn) { const c = cur; setTimeout(() => { if (cur === c && !playing) { bare(); toast("Tap the video itself to play with sound"); } }, 1500); }
  }
  else if (D.duel) { trainQ.ans = D.duel; const q = trainQ.items[trainQ.i]; S.duels[q.id] = D.duel === q.d.win; save(); vTrain(); }
  else if (D.card) { const q = trainQ.items[trainQ.i], ok = +D.card === q.c.a, box = ok ? Math.min((S.cards[q.id]?.box || 0) + 1, 4) : 0; S.cards[q.id] = {box, due:plus([1, 2, 4, 7, 14][box])}; trainQ.ans = +D.card; save(); vTrain(); }
  else if ("tnext" in D) { trainQ.i++; trainQ.ans = null; view.scrollTop = 0; vTrain(); }
  else if (D.weak) { filter = D.weak; location.hash = "watch"; }
  else if ("copy" in D) {
    const t = report();
    try { await navigator.clipboard.writeText(t); toast("Copied. Paste it to Claude."); } catch { b.insertAdjacentHTML("afterend", `<textarea readonly style="width:100%;height:140px;margin-top:10px">${esc(t)}</textarea>`); }
  }
});
(async () => {
  try {
    days = await getDays(); day = await load(days.at(-1).date);
    route(); Promise.all(days.map(d => load(d.date).catch(() => 0))).then(() => { if (/^#(book)$/.test(location.hash)) route(); if (!location.hash || location.hash === "#today") vToday(); });
  } catch { view.innerHTML = `<div class="page"><h1>Could not load today's lesson</h1><p>Check your internet and try again.</p><button class="main" onclick="location.reload()">Try again</button></div>`; }
})();
// New day published while the page is open: offer it when the person comes back.
document.addEventListener("visibilitychange", async () => { if (document.hidden) return cmd("pause"); try { const n = await getDays(); if (n.at(-1).date !== days.at(-1)?.date) location.reload(); } catch {} });
