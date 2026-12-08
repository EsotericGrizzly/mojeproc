/*
 * fx.js – eye candy and easter eggs for "Moje Proč".
 * Never touches the data: it listens to the "tt:render" event from index.html and draws on top.
 * People who ask their system for reduced motion get a quiet version.
 *
 * Secrets (psst – let the crew find them):
 *   plane: click = barrel roll, 3 quick clicks = test flight to the island
 *   sack: click = coins · island: click = dolphin, 5 quick taps = vacation mode
 *   palm in the title: click = coconut · logo: 7 clicks = "Proč?" + fireworks
 *   keyboard: ↑↑↓↓←→←→BA or "aloha" = vacation mode, "bj" = coin rain,
 *             "letime" / "ostrov" = test flight, "proc" = "Proč?"
 *   catch whatever flies by (parrot, balloon, crab, …) = luck counter
 *   "Mise splněna" badge: click = confetti
 *   December: snow and Santa · New Year's Eve / Day: fireworks · at night: stars
 *   10 secrets in total – each first find shows "🥚 Tajemství n/10".
 */
(() => {
  "use strict";
  if (window.__mpFx) return;
  window.__mpFx = true;

  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MOBILE = matchMedia("(max-width: 820px)").matches;
  const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem("mp." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("mp." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const later = (fn, ms) => setTimeout(fn, ms);
  const fmt = n => Number(n).toLocaleString("cs-CZ");
  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const onScreen = r => r.width > 0 && r.bottom > 0 && r.top < H;
  const GOLD = "#ffd23f";
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  let ACC = "#b8f26a";
  const readAccent = () => { ACC = getComputedStyle(document.documentElement).getPropertyValue("--lime").trim() || ACC; };
  readAccent();
  const palette = () => [ACC, GOLD, "#ff7aa2", "#5fc8ff", "#b47bff", "#ffffff"];

  const TODAY = new Date(), MON = TODAY.getMonth(), DAY = TODAY.getDate();
  const XMAS = MON === 11 && DAY <= 26;
  const NEWYEAR = (MON === 11 && DAY === 31) || (MON === 0 && DAY === 1);
  function isNight() { // rough Central European dusk/dawn per month
    const d = new Date(), h = d.getHours(), m = d.getMonth();
    return h >= [17, 17, 18, 20, 21, 21, 21, 20, 19, 18, 17, 16][m] || h < [7, 7, 6, 6, 5, 4, 4, 5, 6, 7, 7, 7][m];
  }

  /* ---------- toasts in a queue (index.html shows one at a time) ---------- */
  const tq = [];
  let tBusy = false;
  function say(msg, prio = 1) { // prio: 0 = found a secret, 1 = fun, 2 = news from the sheet
    if (typeof window.toast !== "function") return;
    tq.push({ msg, prio });
    if (tq.length > 5) { // too many at once: drop the oldest of the least important
      let worst = 0;
      for (let i = 1; i < tq.length; i++) if (tq[i].prio < tq[worst].prio) worst = i;
      tq.splice(worst, 1);
    }
    if (!tBusy) nextToast();
  }
  function nextToast() {
    const m = tq.shift();
    if (!m) { tBusy = false; return; }
    tBusy = true;
    window.toast(m.msg);
    later(nextToast, tq.length ? 2600 : 3300);
  }

  /* ---------- secrets found (per device) ---------- */
  const EGGS = { roll: "Vývrtka", flight: "Zkušební let", coin: "Cinknutí měšcem", dolphin: "Delfín", coconut: "Kokos",
    vacation: "Režim dovolená", bj: "Déšť BJ", why: "Proč?", catch: "Chycený přelet", badge: "Kufrové konfety" };
  function egg(id) {
    let found = LS.get("eggs", []);
    if (!Array.isArray(found)) found = [];
    if (found.includes(id)) return;
    found.push(id);
    LS.set("eggs", found);
    const n = found.length, N = Object.keys(EGGS).length;
    later(() => say(`🥚 Tajemství ${n}/${N} nalezeno: ${EGGS[id]}`, 0), 700);
    if (n === N) later(() => { banner("🏆 Všech " + N + " tajemství!", "Jsi pravý kapitán posádky."); fireworks(MOBILE ? 4 : 7); }, 1600);
  }

  /* ---------- styles ---------- */
  const enc = s => "url(\"data:image/svg+xml," + encodeURIComponent(s) + "\")";
  const drinkCursor = enc("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><text y='26' font-size='24'>🍹</text></svg>");
  const css = `
#fx{position:fixed;left:0;top:0;pointer-events:none;z-index:25}
.quest .plane,.quest .isle,.quest .palm,.logo,.done-badge,.fx-fly{-webkit-tap-highlight-color:transparent}
.quest .sky{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
.quest>*:not(.sky){position:relative;z-index:1}
.sky .cloud{position:absolute;left:0;width:var(--cw,220px);height:calc(var(--cw,220px) * .36);filter:blur(3px);animation:fxCloud linear infinite;
  background:radial-gradient(38% 58% at 27% 62%,rgba(255,255,255,.1),transparent 70%),radial-gradient(34% 74% at 52% 44%,rgba(255,255,255,.12),transparent 70%),radial-gradient(31% 56% at 76% 63%,rgba(255,255,255,.09),transparent 70%)}
@keyframes fxCloud{from{transform:translateX(calc(var(--cw,220px) * -1))}to{transform:translateX(var(--w,1100px))}}
.sky .star{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;animation:fxTwinkle 3s ease-in-out infinite}
@keyframes fxTwinkle{0%,100%{opacity:.12}50%{opacity:.95}}
.sky .moon{position:absolute;right:30%;top:16%;font-size:22px;opacity:.55;filter:drop-shadow(0 0 14px rgba(255,240,180,.8))}
@media (max-width:820px){.sky .moon{right:16px;top:12px}}

.bar>i,.track>i{overflow:hidden}
.bar>i::after,.track>i::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.36) 50%,transparent 70%);transform:translateX(-120%);animation:fxSheen 5s ease-in-out infinite;animation-delay:var(--sd,0s)}
@keyframes fxSheen{0%,60%{transform:translateX(-120%)}90%,100%{transform:translateX(120%)}}
.bar.done{animation:fxDoneGlow 2.6s ease-in-out infinite}
@keyframes fxDoneGlow{0%,100%{box-shadow:0 0 2px rgba(255,210,63,.2)}50%{box-shadow:0 0 12px rgba(255,210,63,.65)}}
.bar.done>i{filter:saturate(1.25) brightness(1.1)}
.done-badge{position:relative;overflow:hidden;cursor:pointer;animation:fxBadge 2.6s ease-in-out infinite}
@keyframes fxBadge{0%,100%{box-shadow:0 0 10px rgba(255,210,63,.3)}50%{box-shadow:0 0 22px rgba(255,210,63,.8)}}
.done-badge::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.8) 50%,transparent 70%);transform:translateX(-130%);animation:fxSheen 3.4s ease-in-out infinite}
tr.row-done .av{animation:fxAv 2.6s ease-in-out infinite;box-shadow:0 0 0 2px #ffd23f,0 0 14px rgba(255,210,63,.6)}
@keyframes fxAv{50%{box-shadow:0 0 0 2px #fff3b0,0 0 24px rgba(255,210,63,.95)}}

.track.fx-full>i{animation:fxPulse 2.2s ease-in-out infinite}
@keyframes fxPulse{50%{filter:brightness(1.4)}}
.track.fx-full .plane b{filter:drop-shadow(0 0 10px rgba(255,210,63,.95))}
.quest .plane{cursor:pointer;z-index:2}
.quest .plane b{transition:transform .25s}
@media (hover:hover){
  .quest .journey:not(.gold) .plane:hover b{transform:rotate(45deg) translateY(-3px) scale(1.15)}
  .quest .plane.sack:hover b{transform:translateY(-3px) scale(1.15) rotate(-8deg)}
}
.quest .plane.fx-roll b{animation:fxRoll 1.1s cubic-bezier(.4,1.5,.5,1)}
@keyframes fxRoll{0%{transform:rotate(45deg)}45%{transform:rotate(225deg) scale(1.5) translateY(-10px)}100%{transform:rotate(405deg)}}
.quest .plane.fx-back b{transform:rotate(225deg)!important}
.quest .plane.fx-jiggle b{animation:fxJiggle .6s ease}
@keyframes fxJiggle{0%,100%{transform:none}20%{transform:rotate(-18deg) scale(1.25)}40%{transform:rotate(14deg) scale(1.3)}60%{transform:rotate(-10deg)}80%{transform:rotate(6deg)}}
.quest .journey:not(.gold) .isle{cursor:pointer;display:inline-block;transform-origin:50% 90%;animation:fxIsle 4s ease-in-out infinite}
@keyframes fxIsle{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-3px) rotate(1.5deg)}}
.quest .palm{display:inline-block;cursor:pointer;color:#fff;-webkit-text-fill-color:#fff;transform-origin:50% 100%;animation:fxSway 5s ease-in-out infinite}
@keyframes fxSway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}
.quest .palm.fx-shake{animation:fxShake .7s ease}
@keyframes fxShake{0%,100%{transform:rotate(0)}20%{transform:rotate(-16deg)}40%{transform:rotate(14deg)}60%{transform:rotate(-9deg)}80%{transform:rotate(5deg)}}
.logo{cursor:pointer;user-select:none;-webkit-user-select:none}
.logo span{display:inline-block}
.logo.fx-hop span{animation:fxHop .6s cubic-bezier(.3,2,.5,1)}
@keyframes fxHop{50%{transform:translateY(-10px) scale(1.7)}}

tr.fx-flash td{animation:fxFlash 2.6s ease-out}
@media (max-width:820px){tr.fx-flash{animation:fxFlash 2.6s ease-out}}
@keyframes fxFlash{0%,25%{background-color:rgba(255,210,63,.26)}100%{background-color:transparent}}
.fx-enter .crew tbody tr,.fx-enter .cards>.card,.fx-enter .qstats>div{animation:fxRise .7s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 55ms + .1s)}
@keyframes fxRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media (hover:hover) and (pointer:fine){
  .cards>.card,.qstats>div{position:relative;overflow:hidden;transform:perspective(800px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));transition:transform .3s ease,box-shadow .3s,border-color .3s}
  .cards>.card:hover,.qstats>div:hover{box-shadow:0 16px 34px rgba(0,0,0,.4);border-color:color-mix(in srgb,var(--lime) 40%,var(--line))}
  .cards>.card.gold:hover{border-color:rgba(255,210,63,.7)}
  .cards>.card::before,.qstats>div::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;background:radial-gradient(260px circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.09),transparent 60%)}
  .cards>.card:hover::before,.qstats>div:hover::before{opacity:1}
}

.fx-float{position:fixed;z-index:27;pointer-events:none;font-weight:700;font-size:16px;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7);white-space:nowrap;transform:translate(-50%,-50%);animation:fxFloat 1.7s ease-out forwards}
@keyframes fxFloat{0%{opacity:0;transform:translate(-50%,-30%) scale(.7)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.1)}100%{opacity:0;transform:translate(-50%,-260%) scale(1)}}
.fx-emoji{position:fixed;left:0;top:0;z-index:27;pointer-events:none;font-size:30px;line-height:1}
.fx-fly{position:fixed;z-index:26;left:0;top:0;cursor:pointer;user-select:none;-webkit-user-select:none;white-space:nowrap;display:flex;align-items:center;gap:6px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.45))}
.fx-fly .e{font-size:34px;line-height:1;display:inline-block;animation:fxBob 1.2s ease-in-out infinite}
.fx-fly.walk .e{font-size:28px;animation-duration:.32s}
.fx-fly i{font-style:normal;display:inline-block}
.fx-fly .ban{font:600 13px "Space Grotesk",system-ui,sans-serif;color:#1a1200;background:linear-gradient(90deg,#ffd23f,#fff3b0);padding:5px 12px;border-radius:4px;animation:fxWave 1.4s ease-in-out infinite}
.fx-fly .rope{width:26px;height:1px;background:rgba(255,255,255,.65)}
@keyframes fxBob{0%,100%{transform:translateY(-3px)}50%{transform:translateY(3px)}}
@keyframes fxWave{0%,100%{transform:skewY(-2deg)}50%{transform:skewY(2deg)}}
.fx-sunset{position:fixed;inset:0;pointer-events:none;z-index:24;opacity:0;transition:opacity 1.2s;background:radial-gradient(900px 500px at 70% 110%,rgba(255,120,60,.35),transparent 70%),radial-gradient(800px 500px at 20% -10%,rgba(255,80,160,.22),transparent 70%)}
body.vacation .fx-sunset{opacity:1}
body.vacation .quest h1{background:linear-gradient(90deg,#ffd23f,#ff7aa2,#5fc8ff,#ffd23f);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;animation:fxRainbow 3s linear infinite}
@keyframes fxRainbow{to{background-position:300% 0}}
body.vacation .quest .palm{animation-duration:1.2s}
body.vacation,body.vacation *{cursor:${drinkCursor} 6 4,auto!important}
.fx-banner{position:fixed;left:50%;top:22%;z-index:28;pointer-events:none;text-align:center;width:max-content;max-width:92vw;font:700 clamp(28px,5vw,56px)/1.05 "Space Grotesk",system-ui,sans-serif;color:#fff;letter-spacing:-.02em;text-shadow:0 0 30px rgba(255,210,63,.8),0 4px 20px rgba(0,0,0,.75);padding:34px 56px;background:radial-gradient(closest-side,rgba(7,9,10,.82) 40%,rgba(7,9,10,0));animation:fxBanner 3.6s cubic-bezier(.2,1.4,.4,1) forwards}
.fx-banner small{display:block;font-size:.4em;font-weight:500;letter-spacing:0;opacity:.92;margin-top:10px}
@keyframes fxBanner{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.04)}20%{transform:translate(-50%,-50%) scale(1)}82%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-75%) scale(1)}}
@media (prefers-reduced-motion:reduce){
  .sky .cloud,.sky .star,.bar>i::after,.track>i::after,.done-badge::after,.done-badge,.bar.done,tr.row-done .av,.track.fx-full>i,
  .quest .isle,.quest .palm,.fx-fly .e,.fx-fly .ban{animation:none!important}
}`;
  const style = document.createElement("style");
  style.id = "fx-style";
  style.textContent = css;
  document.head.appendChild(style);
  const sunset = document.createElement("div");
  sunset.className = "fx-sunset";
  document.body.appendChild(sunset);

  /* ---------- canvas particle engine ---------- */
  const cv = document.createElement("canvas");
  cv.id = "fx";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, CH = 0;
  function size() { // the canvas only grows in height, so a phone's hiding address bar doesn't reallocate it while scrolling
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    const bw = Math.round(W * dpr), bh = Math.round(Math.max(H, W === CW ? CH : 0) * dpr);
    if (bw === cv.width && bh <= cv.height) return;
    cv.width = bw; cv.height = bh; CW = W; CH = bh / dpr;
    cv.style.width = W + "px"; cv.style.height = CH + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  let CW = 0;
  size();
  let lastW = W;
  addEventListener("resize", () => { size(); if (Math.abs(W - lastW) > 40) { lastW = W; initAmbient(); } });

  const parts = [];
  const MAXP = MOBILE ? 280 : 650;
  function spawn(o) {
    if (parts.length >= MAXP) return null;
    const p = Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: .985, t: 0, life: 60, size: 2, color: GOLD, kind: "dot", rot: 0, vr: 0 }, o);
    parts.push(p);
    return p;
  }
  function sparks(x, y, n = 14, o = {}) {
    const cols = o.colors || [GOLD, ACC, "#fff"];
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), sp = rand(o.min || 1, o.max || 4.5);
      spawn({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), g: o.g ?? .06, life: rand(35, 70), size: rand(1.1, 2.6), color: pick(cols) });
    }
  }
  function confetti(x, y, n = 70, spread = 1) {
    const cols = palette();
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * .9, -Math.PI * .1), sp = rand(4, 11) * spread;
      spawn({ kind: "conf", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .22, drag: .975, life: rand(90, 160), size: rand(5, 9), color: pick(cols), rot: rand(0, 6), vr: rand(-.3, .3) });
    }
  }
  function emojiBurst(x, y, list, n = 10, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * .85, -Math.PI * .15), sp = rand(o.min || 3, o.max || 8);
      spawn({ kind: "emoji", ch: pick(list), x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g ?? .25, life: rand(70, 120), size: rand(18, 30), rot: rand(-.5, .5), vr: rand(-.08, .08) });
    }
  }
  function rain(list, dur = 5000) {
    if (RM) return;
    const end = performance.now() + dur;
    (function drop() {
      if (performance.now() > end) return;
      for (let i = 0; i < (MOBILE ? 1 : 2); i++)
        spawn({ kind: "emoji", ch: pick(list), x: rand(0, W), y: -30, vx: rand(-.6, .6), vy: rand(2, 4), g: .03, drag: 1, life: 400, size: rand(20, 34), rot: rand(-.4, .4), vr: rand(-.03, .03) });
      later(drop, 110);
    })();
  }
  function firework(x, y, delay = 0) {
    if (RM) return;
    later(() => {
      const sx = x + rand(-90, 90), sy = H + 8, steps = 50;
      spawn({ kind: "rocket", x: sx, y: sy, vx: (x - sx) / steps, vy: (y - sy) / steps, drag: 1, life: steps, size: 2, color: "#fff4d6", boom: [x, y] });
    }, delay);
  }
  function explode(x, y) {
    const c = palette(), c1 = pick(c), c2 = pick(c), n = MOBILE ? 46 : 74;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rand(-.06, .06), sp = rand(2.3, 4.4) * (i % 3 ? 1 : .55);
      spawn({ kind: "spark", x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: .05, drag: .972, life: rand(55, 90), size: rand(1.2, 2.2), color: i % 2 ? c1 : c2 });
    }
    spawn({ kind: "flash", x, y, life: 14, size: 70, color: c1 });
  }
  function fireworks(n = 5) {
    let t = 0;
    for (let i = 0; i < n; i++) { firework(rand(W * .15, W * .85), rand(H * .12, H * .42), t); t += rand(220, 520); }
  }
  function party() {
    if (RM) return;
    confetti(W * .2, H * .92, 110, 1.4);
    confetti(W * .8, H * .92, 110, 1.4);
    later(() => confetti(W * .5, H * .88, 130, 1.5), 400);
  }
  function glowDot(x, y, r, color, a, halo = 3.2) {
    ctx.fillStyle = color;
    ctx.globalAlpha = a * .22; ctx.beginPath(); ctx.arc(x, y, r * halo, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }

  /* ambient: fireflies drifting up, snow falling down in December */
  const amb = [], flakes = [];
  const newFly = anywhere => ({ x: rand(0, W), y: anywhere ? rand(0, H) : H + 10, vy: -rand(.12, .45), ph: rand(0, 6.28), amp: rand(.2, .7), s: rand(.6, 1.7), a: rand(.12, .36), gold: Math.random() < .35 });
  const newFlake = anywhere => ({ x: rand(0, W), y: anywhere ? rand(-H * .1, H) : -8, vy: rand(.35, 1), ph: rand(0, 6.28), amp: rand(.15, .55), r: rand(.6, 1.7), a: rand(.3, .7) });
  function initAmbient() {
    amb.length = 0; flakes.length = 0;
    if (RM) return;
    const nf = XMAS ? (MOBILE ? 7 : 16) : (MOBILE ? 14 : 30);
    for (let i = 0; i < nf; i++) amb.push(newFly(true));
    if (XMAS) for (let i = 0; i < (MOBILE ? 22 : 46); i++) flakes.push(newFlake(true));
  }
  initAmbient();

  /* elements that emit particles, refreshed after every render */
  const refs = { plane: null, sack: null, full: [], badges: [] };
  function collectRefs() {
    refs.plane = document.querySelector(".quest .journey:not(.gold) .plane");
    refs.sack = document.querySelector(".quest .plane.sack");
    refs.full = [...document.querySelectorAll(".bar.done, .track.fx-full>i")];
    refs.badges = [...document.querySelectorAll(".done-badge")];
  }
  let lastPlaneX = null;
  function emitters() {
    const p = refs.plane;
    if (p && p.isConnected) {
      const r = p.getBoundingClientRect();
      if (onScreen(r)) {
        const moving = lastPlaneX != null && Math.abs(r.left - lastPlaneX) > .3;
        lastPlaneX = r.left;
        if (Math.random() < (moving ? 1 : .2)) {
          const back = p.classList.contains("fx-back");
          spawn({ x: r.left + r.width * (back ? .85 : .15), y: r.top + r.height * .55 + rand(-2, 2), vx: (back ? 1 : -1) * rand(.4, 1.6), vy: rand(-.3, .3), g: -.004, life: rand(28, 55), size: rand(.9, 2), color: Math.random() < .55 ? "#ffffff" : ACC });
        }
      }
    }
    const s = refs.sack;
    if (s && s.isConnected && Math.random() < .06) {
      const r = s.getBoundingClientRect();
      if (onScreen(r)) spawn({ kind: "twinkle", x: r.left + rand(2, r.width - 2), y: r.top + rand(2, r.height - 2), vx: rand(-.2, .2), vy: rand(-.6, -.15), drag: 1, life: rand(26, 44), size: rand(1, 1.8), color: GOLD });
    }
    if (refs.full.length && Math.random() < (MOBILE ? .07 : .12)) { // full bars throw sparks
      const b = pick(refs.full);
      if (b.isConnected) {
        const r = b.getBoundingClientRect();
        if (onScreen(r)) spawn({ x: r.left + r.width * Math.sqrt(Math.random()), y: r.top + rand(0, r.height), vx: rand(-.4, .6), vy: rand(-1.3, -.4), g: -.01, drag: .97, life: rand(30, 55), size: rand(.8, 1.6), color: Math.random() < .6 ? GOLD : "#fff6c8" });
      }
    }
    if (refs.badges.length && Math.random() < .035) {
      const b = pick(refs.badges);
      if (b.isConnected) {
        const r = b.getBoundingClientRect();
        if (onScreen(r)) spawn({ kind: "twinkle", x: r.left + rand(0, r.width), y: r.top + rand(-2, r.height + 2), vy: -.2, drag: 1, life: rand(26, 40), size: rand(1, 1.7), color: "#fff6c8" });
      }
    }
  }

  let lastT = performance.now(), drawn = false;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(3, (t - lastT) / 16.67);
    lastT = t;
    if (document.hidden) return;
    if (!RM) emitters();
    const busy = amb.length || flakes.length || parts.length;
    if (!busy && !drawn) return;
    ctx.clearRect(0, 0, W, CH);
    drawn = !!busy;
    for (const a of amb) {
      a.y += a.vy * dt; a.ph += .02 * dt; a.x += Math.sin(a.ph) * a.amp * .35 * dt;
      if (a.y < -12) Object.assign(a, newFly(false));
      glowDot(a.x, a.y, a.s, a.gold ? GOLD : ACC, a.a * (.55 + .45 * Math.sin(a.ph * 2.3)));
    }
    for (const f of flakes) {
      f.y += f.vy * dt; f.ph += .015 * dt; f.x += Math.sin(f.ph) * f.amp * dt;
      if (f.y > H + 8) Object.assign(f, newFlake(false));
      glowDot(f.x, f.y, f.r, "#ffffff", f.a, 2.4);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t >= p.life || p.y > H + 80) {
        parts.splice(i, 1);
        if (p.boom) explode(p.boom[0], p.boom[1]);
        continue;
      }
      p.vy += p.g * dt;
      const dr = Math.pow(p.drag, dt);
      p.vx *= dr; p.vy *= dr;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const fade = Math.min(1, (p.life - p.t) / 25);
      if (p.kind === "conf") {
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.scale(1, Math.abs(Math.cos(p.rot * 2)) + .2);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else if (p.kind === "emoji") {
        ctx.save(); ctx.globalAlpha = fade; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.font = p.size + "px " + EMOJI_FONT; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(p.ch, 0, 0);
        ctx.restore();
      } else if (p.kind === "twinkle") {
        const s = p.size * (1.2 + Math.sin(p.t / 4)) * 1.4;
        ctx.globalAlpha = fade; ctx.strokeStyle = p.color; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x - s * 2, p.y); ctx.lineTo(p.x + s * 2, p.y); ctx.moveTo(p.x, p.y - s * 2); ctx.lineTo(p.x, p.y + s * 2); ctx.stroke();
        glowDot(p.x, p.y, p.size * .6, p.color, fade);
      } else if (p.kind === "rocket" || p.kind === "meteor") {
        const rocket = p.kind === "rocket", len = rocket ? 6 : 14, x2 = p.x - p.vx * len, y2 = p.y - p.vy * len;
        const g = ctx.createLinearGradient(p.x, p.y, x2, y2);
        g.addColorStop(0, rocket ? "rgba(255,240,205,1)" : "rgba(255,255,255,.95)");
        g.addColorStop(1, rocket ? "rgba(255,190,110,0)" : "rgba(200,220,255,0)");
        ctx.globalAlpha = rocket ? 1 : fade; ctx.strokeStyle = g; ctx.lineWidth = rocket ? 2 : 1.6; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x2, y2); ctx.stroke();
        if (rocket && Math.random() < .7) spawn({ x: p.x + rand(-1.5, 1.5), y: p.y + rand(-1.5, 1.5), vx: rand(-.4, .4), vy: rand(0, .8), g: .03, life: rand(16, 30), size: rand(.6, 1.2), color: "#ffd9a0" });
        glowDot(p.x, p.y, rocket ? 1.8 : 1.3, p.color, rocket ? 1 : fade);
      } else if (p.kind === "flash") {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
        g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.2832); ctx.fill();
      } else {
        const flicker = p.kind === "spark" && p.life - p.t < 30 ? (Math.random() < .5 ? .35 : 1) : 1;
        glowDot(p.x, p.y, p.size, p.color, fade * flicker);
      }
    }
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);

  /* ---------- small DOM actors ---------- */
  function floatText(x, y, text, color) {
    const d = document.createElement("div");
    d.className = "fx-float";
    d.textContent = text;
    d.style.left = Math.max(70, Math.min(W - 70, x)) + "px";
    d.style.top = y + "px";
    if (color) d.style.color = color;
    document.body.appendChild(d);
    later(() => d.remove(), 1800);
  }
  function banner(title, sub) {
    if (RM) { say(title + (sub ? " " + sub : ""), 2); return; }
    document.querySelectorAll(".fx-banner").forEach(b => b.remove());
    const b = document.createElement("div");
    b.className = "fx-banner";
    b.textContent = title;
    if (sub) { const s = document.createElement("small"); s.textContent = sub; b.appendChild(s); }
    document.body.appendChild(b);
    later(() => b.remove(), 3800);
  }
  function actor(ch, x, y, frames, opt, sizePx) {
    const d = document.createElement("div");
    d.className = "fx-emoji";
    d.textContent = ch;
    if (sizePx) d.style.fontSize = sizePx + "px";
    document.body.appendChild(d);
    const half = (sizePx || 30) / 2;
    const k = frames.map(f => Object.assign({}, f, { transform: `translate(${x - half}px,${y - half}px) ${f.transform || ""}` }));
    d.animate(k, opt).onfinish = () => d.remove();
  }
  function dolphin(x, y) {
    actor(pick(["🐬", "🐬", "🐳", "🐠", "🐢"]), x - 10, y, [
      { transform: "translate(0,0) rotate(-35deg)", opacity: 0 },
      { transform: "translate(-30px,-62px) rotate(-5deg)", opacity: 1, offset: .45 },
      { transform: "translate(-72px,6px) rotate(45deg)", opacity: 0 }
    ], { duration: 1300, easing: "cubic-bezier(.3,.6,.5,1)" });
    later(() => sparks(x - 82, y + 6, 14, { colors: ["#5fc8ff", "#bfefff", "#ffffff"], up: 2, g: .15 }), 1150);
  }
  function coconut(x, y) {
    actor("🥥", x, y, [
      { transform: "translate(0,0) rotate(0)" },
      { transform: "translate(8px,90px) rotate(200deg)", offset: .55, easing: "ease-out" },
      { transform: "translate(18px,62px) rotate(300deg)", offset: .75, easing: "ease-in" },
      { transform: "translate(26px,95px) rotate(380deg)", opacity: 1, offset: .9 },
      { transform: "translate(30px,95px) rotate(400deg)", opacity: 0 }
    ], { duration: 1500, easing: "cubic-bezier(.5,0,1,.6)" }, 22);
    later(() => floatText(x + 34, y + 70, pick(["bonk!", "kokos! 🥥", "au!"])), 800);
  }
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  function coinsFromSack(n) {
    const s = document.querySelector(".quest .plane.sack");
    if (!s) return;
    const [x, y] = center(s);
    emojiBurst(x, y, ["🪙", "🪙", "🪙", "✨"], n);
  }

  /* ---------- decorations re-applied after each render (the page re-renders every 30–60 s) ---------- */
  const seeded = i => { const v = Math.sin(i * 9301 + 49297) * 233280; return v - Math.floor(v); };
  function decorate(d) {
    const q = document.querySelector(".quest");
    if (!q) return;
    if (!q.querySelector(".sky")) {
      const sky = document.createElement("div");
      sky.className = "sky";
      if (!RM) {
        const w = q.clientWidth + 20;
        [[6, 95, 0, 200], [42, 140, .37, 260], [70, 120, .71, 320]].forEach(([top, dur, ph, cw]) => {
          const c = document.createElement("span");
          c.className = "cloud";
          // the delay follows the clock, so clouds keep their place when the page re-renders
          c.style.cssText = `top:${top}%;--cw:${cw}px;--w:${w}px;animation-duration:${dur}s;animation-delay:${-(((Date.now() / 1000) / dur + ph) % 1) * dur}s`;
          sky.appendChild(c);
        });
      }
      if (isNight()) {
        for (let i = 0; i < 30; i++) {
          const s = document.createElement("span");
          s.className = "star";
          s.style.cssText = `left:${seeded(i) * 100}%;top:${seeded(i + 99) * 60}%;animation-delay:${seeded(i + 7) * 3}s;transform:scale(${.6 + seeded(i + 3)})`;
          sky.appendChild(s);
        }
        const m = document.createElement("span");
        m.className = "moon";
        m.textContent = "🌙";
        sky.appendChild(m);
      }
      q.prepend(sky);
    }
    const h1 = q.querySelector("h1");
    if (h1 && !h1.querySelector(".palm") && h1.innerHTML.includes("🌴")) h1.innerHTML = h1.innerHTML.replace("🌴", '<span class="palm">🌴</span>');
    document.querySelectorAll(".bar>i,.track>i").forEach((b, i) => b.style.setProperty("--sd", (seeded(i) * 4).toFixed(2) + "s"));
    q.querySelectorAll(".track[data-target]").forEach(tr => {
      const t = +tr.dataset.target || 0, g = Math.min(1, t / 100), fill = tr.querySelector("i"), gold = !!tr.closest(".gold");
      tr.classList.toggle("fx-full", t >= 100);
      if (fill) fill.style.boxShadow = gold // the closer to the island, the brighter it glows
        ? `0 0 ${Math.round(10 + 26 * g)}px rgba(255,210,63,${(.3 + .5 * g).toFixed(2)})`
        : `0 0 ${Math.round(10 + 26 * g)}px color-mix(in srgb,var(--lime) ${Math.round(35 + 50 * g)}%,transparent)`;
      const pl = tr.querySelector(".plane");
      if (!pl) return;
      if (gold && d.pool) {
        const left = Math.max(0, d.pool.goal - d.pool.sum);
        pl.title = left ? `Do plného rozpočtu chybí ${fmt(left)} ${d.pool.unit} 💰` : "Rozpočet je plný! 💰";
      } else if (!gold) {
        pl.title = t >= 100 ? "Přistáváme na ostrově! 🏝️" : `Do ostrova zbývá ještě ~${fmt(Math.round((100 - t) * 7.5) * 10)} km ✈️`;
      }
    });
  }

  function countUp() {
    if (RM) return;
    const re = /\d+(?:[   ]\d{3})*/;
    document.querySelectorAll("#main .qstats b, #main .card .val").forEach(el => {
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = tw.nextNode()) && !re.test(n.nodeValue));
      if (!n) return;
      const tpl = n.nodeValue, str = tpl.match(re)[0], v = parseInt(str.replace(/\D/g, ""), 10);
      if (!v) return;
      const grouped = /\D/.test(str), t0 = performance.now(), dur = 1400;
      (function step(t) {
        if (!n.isConnected) return;
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3), cur = Math.round(v * e);
        n.nodeValue = tpl.replace(str, grouped ? fmt(cur) : String(cur));
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }
  function entrance() {
    if (RM) return;
    const main = document.getElementById("main");
    main.querySelectorAll(".qstats>div, .crew tbody tr, .cards>.card").forEach((el, i) => el.style.setProperty("--i", i));
    main.classList.add("fx-enter");
    later(() => main.classList.remove("fx-enter"), 2600);
  }

  /* ---------- celebrations ---------- */
  const MS = {
    25: ["Čtvrtina cesty za námi! ✈️", "Jen tak dál, posádko."],
    50: ["PŮLKA CESTY! 🌊", "Už je cítit moře."],
    75: ["TŘI ČTVRTINY! 🏖️", "Na obzoru je pláž."],
    100: ["LETÍME NA OSTROV! 🛫🏝️", "Mise splněna. Balte plavky!"]
  };
  function milestones(d) {
    const team = Math.min(100, Math.floor((d.teamPct || 0) / 25) * 25), prevTeam = LS.get("ms.team", null);
    LS.set("ms.team", team);
    if (prevTeam != null && team > prevTeam && MS[team]) later(() => { banner(MS[team][0], MS[team][1]); if (team >= 100) fireworks(MOBILE ? 5 : 9); party(); }, 2000);
    if (d.pool && d.pool.goal) {
      const full = d.pool.sum >= d.pool.goal, prevPool = LS.get("ms.pool", null);
      LS.set("ms.pool", full);
      if (prevPool === false && full) later(() => { banner("ROZPOČET NAPLNĚN! 💰", "Výprava platí – balíme!"); coinsFromSack(40); rain(["🪙", "💰", "✨"], 3000); }, 2600);
    }
    const doneNow = [...document.querySelectorAll("tr.row-done")].map(r => r.dataset.p), prevDone = LS.get("done", null);
    LS.set("done", doneNow);
    if (Array.isArray(prevDone)) doneNow.filter(id => !prevDone.includes(id)).forEach((id, i) => later(() => {
      const row = document.querySelector(`tr[data-p="${CSS.escape(id)}"]`);
      if (!row) return;
      const name = (row.querySelector(".who b") || {}).textContent || "";
      const [x, y] = center(row.querySelector(".done-badge") || row);
      confetti(x, y, 90);
      say(`🧳 ${name} má sbaleno! Mise splněna.`, 2);
    }, 1800 + i * 1500));
  }
  function live(changes, d) {
    if (!changes || !changes.length) return;
    say("🔥 " + changes.slice(0, 3).map(c => `${c.name}: ${c.task} +${fmt(c.delta)}`).join(" · ") + (changes.length > 3 ? ` (+${changes.length - 3} další)` : ""), 2);
    changes.slice(0, 12).forEach((c, i) => later(() => {
      const row = document.querySelector(`tr[data-p="${CSS.escape(c.pid)}"]`);
      if (row) {
        restart(row, "fx-flash");
        const r = row.getBoundingClientRect();
        if (onScreen(r)) {
          sparks(r.left + 30, r.top + r.height / 2, 20, { max: 5 });
          floatText(r.left + 150, r.top + 18, `+${fmt(c.delta)} ${c.task}`, GOLD);
        }
        const mini = [...row.querySelectorAll(".mini")].find(m => (m.querySelector(".gt>b") || {}).textContent === c.task);
        const nums = mini && ((mini.querySelector(".gt span") || {}).textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
        if (nums) { // this change just completed the task
          const done = +nums[1], goal = +nums[2];
          if (goal && done >= goal && done - c.delta < goal) {
            const [x, y] = center(mini);
            confetti(x, y, 70);
            say(`✅ ${c.name}: ${c.task} – splněno!`, 2);
          }
        }
      }
      if (d.pool && c.tid === d.pool.id) coinsFromSack(10);
    }, 500 + i * 400));
  }
  function sinceLastVisit(d) {
    const seen = LS.get("seen", null);
    if (!seen || Date.now() - seen.t < 20 * 60e3) return;
    const bits = [];
    if ((d.teamPct || 0) > seen.team) bits.push(`cesta +${d.teamPct - seen.team} %`);
    if (d.pool && d.pool.sum > (seen.pool || 0)) bits.push(`rozpočet +${fmt(d.pool.sum - (seen.pool || 0))} ${d.pool.unit}`);
    if (bits.length) later(() => say("📈 Od tvé minulé návštěvy: " + bits.join(", "), 2), 2800);
  }

  let first = true, won = false;
  function onRender(d) {
    if (!d) return;
    readAccent();
    decorate(d);
    collectRefs();
    if (!d.loadedAt || !document.querySelector(".quest")) return;
    if (first) {
      first = false;
      if (Date.now() - d.loadedAt < 1500) { entrance(); countUp(); }
      sinceLastVisit(d);
      let ny = false;
      try { ny = NEWYEAR && !sessionStorage.getItem("mp.ny"); if (ny) sessionStorage.setItem("mp.ny", "1"); } catch (e) { /* ignore */ }
      if (ny) later(() => { fireworks(MOBILE ? 4 : 7); say("🥂 Šťastný nový rok, posádko! Letos letíme na ostrov."); }, 2200);
    }
    LS.set("seen", { t: Date.now(), team: d.teamPct || 0, pool: d.pool ? d.pool.sum : 0 });
    milestones(d);
    live(d.changes, d);
    won = (d.teamPct || 0) >= 100;
  }
  document.addEventListener("tt:render", e => onRender(e.detail));
  if (window.__ttLast) onRender(window.__ttLast);

  /* ---------- easter eggs ---------- */
  function roll(p) {
    restart(p, "fx-roll");
    const [x, y] = center(p);
    sparks(x, y, 26, { max: 6 });
    floatText(x, y - 32, pick(["Vrrrum! ✈️", "Vývrtka! 🌀", "Looping! 🎢", "Kapitán hlásí: vše OK 👨‍✈️", "Připoutat se! 💺"]));
    egg("roll");
  }
  let flying = false;
  function testFlight() {
    const tr = document.querySelector(".quest .journey:not(.gold) .track");
    const p = tr && tr.querySelector(".plane");
    if (!p || flying) return;
    flying = true;
    egg("flight");
    const home = (+tr.dataset.target || 0) + "%";
    const [x, y] = center(p);
    floatText(x, y - 34, "Zkušební let! 🛫");
    p.style.transitionDuration = "1.5s";
    p.style.left = "100%";
    later(() => {
      const isle = document.querySelector(".quest .journey:not(.gold) .isle");
      if (isle) {
        const [ix, iy] = center(isle);
        dolphin(ix, iy + 6);
        sparks(ix, iy, 30, { colors: ["#5fc8ff", "#bfefff", "#ffffff", GOLD], up: 1.5 });
        floatText(ix - 40, iy - 44, "Jednou doopravdy! 🏝️");
      }
      p.classList.add("fx-back");
    }, 1550);
    later(() => { p.style.transitionDuration = "1.8s"; p.style.left = home; }, 2300);
    later(() => { p.classList.remove("fx-back"); flying = false; }, 4200);
  }
  let vacTimer = null;
  function vacation() {
    egg("vacation");
    document.body.classList.add("vacation");
    banner("ALOHA! 🌺", "Odemčen tajný režim dovolená");
    rain(["🌴", "🍹", "🥥", "🌺", "🐚", "🏄", "🍍", "☀️", "🩴", "🦩"], 6000);
    clearTimeout(vacTimer);
    vacTimer = later(() => document.body.classList.remove("vacation"), 12000);
  }
  function why() {
    egg("why");
    banner("Proč? 🤔", "Protože ostrov. A protože to spolu zvládneme. 🏝️");
    fireworks(MOBILE ? 3 : 5);
  }
  function coinRain() {
    egg("bj");
    rain(["🪙", "🪙", "💰", "✨"], 2600);
    coinsFromSack(16);
    say("🪙 Prší bankovní jednotky!");
  }

  let planeClicks = [], isleTaps = [], logoClicks = 0;
  document.addEventListener("click", e => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    let el;
    if ((el = t.closest(".quest .journey:not(.gold) .plane"))) {
      const now = Date.now();
      planeClicks = planeClicks.filter(v => now - v < 1300);
      planeClicks.push(now);
      if (planeClicks.length >= 3) { planeClicks = []; testFlight(); } else roll(el);
      return;
    }
    if ((el = t.closest(".quest .plane.sack"))) {
      restart(el, "fx-jiggle");
      const [x, y] = center(el);
      emojiBurst(x, y, ["🪙", "🪙", "🪙", "✨"], 12);
      floatText(x, y - 32, pick(["Cink! 🪙", "Cink cink! 💰", "Každá BJ se počítá!", "Do měšce! 💸"]), GOLD);
      egg("coin");
      return;
    }
    if ((el = t.closest(".quest .journey:not(.gold) .isle"))) {
      const [x, y] = center(el);
      dolphin(x, y + 6);
      egg("dolphin");
      const now = Date.now();
      isleTaps = isleTaps.filter(v => now - v < 3000);
      isleTaps.push(now);
      if (isleTaps.length >= 5) { isleTaps = []; vacation(); }
      return;
    }
    if ((el = t.closest(".quest .palm"))) {
      restart(el, "fx-shake");
      const [x, y] = center(el);
      coconut(x, y);
      egg("coconut");
      return;
    }
    if ((el = t.closest(".done-badge"))) { // the badge sits in a clickable row: don't open the sheet
      e.stopPropagation();
      e.preventDefault();
      const [x, y] = center(el);
      confetti(x, y, 50, .8);
      egg("badge");
      return;
    }
    if ((el = t.closest(".logo"))) {
      restart(el, "fx-hop");
      if (++logoClicks % 7 === 0) why();
      return;
    }
    if (!RM && e.detail && !t.closest(".fx-fly")) sparks(e.clientX, e.clientY, 7, { max: 2.6, g: .03 });
  }, true);

  // a trail of sparkles behind the mouse in the mission card, and gently tilting cards
  let lastSpark = 0, tiltEl = null;
  if (FINE && !RM) {
    document.addEventListener("pointermove", e => {
      const t = e.target instanceof Element ? e.target : null;
      const now = performance.now();
      if (t && t.closest(".quest") && now - lastSpark > 45) {
        lastSpark = now;
        spawn({ x: e.clientX + rand(-4, 4), y: e.clientY + rand(-4, 4), vx: rand(-.5, .5), vy: rand(-1, -.2), g: .02, life: rand(25, 45), size: rand(.8, 1.8), color: Math.random() < .5 ? GOLD : ACC });
      }
      const c = t && t.closest(".cards>.card, .qstats>div");
      if (c !== tiltEl) {
        if (tiltEl) { tiltEl.style.removeProperty("--rx"); tiltEl.style.removeProperty("--ry"); }
        tiltEl = c;
      }
      if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--rx", ((.5 - y) * 7).toFixed(2) + "deg");
      c.style.setProperty("--ry", ((x - .5) * 9).toFixed(2) + "deg");
      c.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    }, { passive: true });
  }

  // secret words and the Konami code
  const KONAMI = "arrowup,arrowup,arrowdown,arrowdown,arrowleft,arrowright,arrowleft,arrowright,b,a";
  let keys = [], typed = "";
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]")) return;
    const k = (e.key || "").toLowerCase();
    keys = keys.concat(k).slice(-10);
    if (keys.join() === KONAMI) { keys = []; vacation(); return; }
    if (k.length !== 1) return;
    typed = (typed + k.normalize("NFD").replace(/[̀-ͯ]/g, "")).slice(-12);
    const hit = w => typed.endsWith(w) && ((typed = ""), true);
    if (hit("aloha")) vacation();
    else if (hit("letime") || hit("ostrov")) testFlight();
    else if (hit("proc")) why();
    else if (hit("bj")) coinRain();
  });

  /* ---------- things that fly by now and then ---------- */
  const FLYERS = [
    { kind: "banner", e: "✈️", rot: 45, w: 3, texts: ["Ostrov čeká! 🏝️", "Každý úkol se počítá!", "Aloha, posádko! 🌺", "Bal plavky! 🩱", "Ještě kousek! 💪", "Kapitán vzkazuje: makáme! 👨‍✈️"] },
    { kind: "bird", e: "🦜", w: 2, msg: "🦜 Papoušek chycen!" },
    { kind: "bird", e: "🕊️", w: 1, msg: "🕊️ Holubice chycena – nese štěstí!" },
    { kind: "bird", e: "🦋", w: 1, msg: "🦋 Motýl chycen!" },
    { kind: "balloon", e: "🎈", w: 1, msg: "🎈 Prask! Balónek splnil přání." },
    { kind: "walker", e: "🦀", w: 1, msg: "🦀 Krab chycen! Štípl, ale štěstí nechal." }
  ];
  const SLEIGH = { kind: "banner", e: "🦌🦌🛷", rtl: true, w: 3, texts: ["Veselé Vánoce, posádko! 🎄", "Ho ho ho! Ostrov čeká 🎅"], msg: "🎅 Ho ho ho! Santa nadělil štěstí." };
  const NY_PLANE = { kind: "banner", e: "✈️", rot: 45, w: 3, texts: ["Šťastný nový rok! 🥂", "Letos letíme na ostrov! 🏝️"] };
  if (XMAS) FLYERS.push(SLEIGH);
  if (NEWYEAR) FLYERS.push(NY_PLANE);
  function weighted(list) {
    let r = Math.random() * list.reduce((s, f) => s + f.w, 0);
    return list.find(f => (r -= f.w) < 0) || list[0];
  }
  function mk(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function flyby(f) {
    if (RM || document.hidden || !document.querySelector(".quest")) return false;
    f = f || weighted(FLYERS);
    const el = mk("div", "fx-fly"), ic = mk("i", "", f.e), veh = mk("span", "e");
    el.setAttribute("aria-hidden", "true");
    veh.appendChild(ic);
    let anim;
    if (f.kind === "banner") {
      if (f.rot) ic.style.transform = `rotate(${f.rot}deg)`;
      const ban = mk("span", "ban", pick(f.texts)), rope = mk("span", "rope");
      if (f.rtl) el.append(veh, rope, ban); else el.append(ban, rope, veh);
      document.body.appendChild(el);
      const w = el.offsetWidth, y = rand(H * .08, H * .32), a = f.rtl ? W + 20 : -w - 20, b = f.rtl ? -w - 20 : W + 20;
      anim = el.animate([{ transform: `translate(${a}px,${y}px)` }, { transform: `translate(${(a + b) / 2}px,${y - 16}px)` }, { transform: `translate(${b}px,${y + 4}px)` }],
        { duration: MOBILE ? 9500 : 16000, easing: "linear" });
    } else if (f.kind === "balloon") {
      el.append(veh);
      document.body.appendChild(el);
      const x = rand(W * .15, W * .85);
      anim = el.animate([{ transform: `translate(${x}px,${H + 40}px)` }, { transform: `translate(${x + 50}px,${H * .5}px)` }, { transform: `translate(${x - 20}px,-90px)` }],
        { duration: 13000, easing: "ease-in-out" });
    } else if (f.kind === "walker") {
      el.classList.add("walk");
      el.append(veh);
      document.body.appendChild(el);
      const ltr = Math.random() < .5, y = H - 52, a = ltr ? -50 : W + 10, b = ltr ? W + 10 : -50;
      anim = el.animate([{ transform: `translate(${a}px,${y}px)` }, { transform: `translate(${b}px,${y}px)` }], { duration: MOBILE ? 9000 : 15000, easing: "linear" });
    } else {
      el.append(veh);
      document.body.appendChild(el);
      const ltr = Math.random() < .5, y = rand(H * .1, H * .45), a = ltr ? -60 : W + 20, b = ltr ? W + 20 : -60;
      if (ltr) ic.style.transform = "scaleX(-1)"; // most bird emoji face left
      const pts = [];
      for (let i = 0; i <= 8; i++) pts.push({ transform: `translate(${a + (b - a) * i / 8}px,${y + Math.sin(i * 1.3) * 26}px)` });
      anim = el.animate(pts, { duration: MOBILE ? 7500 : 11000, easing: "linear" });
    }
    anim.onfinish = () => el.remove();
    el.addEventListener("click", () => {
      const [x, y] = center(el);
      anim.cancel();
      el.remove();
      sparks(x, y, 30, { max: 7 });
      if (!f.msg) { floatText(x, y, "Vzkaz doručen! 📨"); egg("catch"); return; }
      confetti(x, y, 40, .8);
      const n = LS.get("lucky", 0) + 1;
      LS.set("lucky", n);
      say(`${f.msg} Tvoje štěstí: ${n} 🍀`);
      egg("catch");
    });
    return true;
  }
  let flights = 0;
  (function schedule() {
    later(() => {
      const special = flights === 0 ? (NEWYEAR ? NY_PLANE : XMAS ? SLEIGH : null) : null; // the first one is seasonal
      if (flyby(special || undefined)) flights++;
      schedule();
    }, flights === 0 ? rand(9000, 14000) : rand(35000, 75000));
  })();

  // shooting stars at night, fireworks now and then once the whole mission is done
  const meteor = () => spawn({ kind: "meteor", x: rand(W * .35, W * .95), y: rand(10, H * .3), vx: -rand(7, 10), vy: rand(2.5, 4), drag: 1, life: 40, size: 1.6, color: "#ffffff" });
  setInterval(() => {
    if (RM || document.hidden) return;
    if (isNight() && Math.random() < .45) meteor();
    if (won && Math.random() < .6) fireworks(2);
  }, 12000);

  /* ---------- little extras ---------- */
  window.mojeProc = Object.freeze({ // a tiny console API for the curious
    ohnostroj: () => fireworks(MOBILE ? 4 : 7),
    konfety: party,
    aloha: vacation,
    zkusebniLet: testFlight,
    prelet: () => flyby(),
    meteor,
    tajemstvi: () => { const f = LS.get("eggs", []); return `${f.length}/${Object.keys(EGGS).length}` + (f.length ? ": " + f.map(k => EGGS[k]).join(", ") : ""); }
  });
  const title = document.title;
  document.addEventListener("visibilitychange", () => { document.title = document.hidden ? "🏝️ Ostrov čeká…" : title; });
  try {
    console.log("%c🌴 Ahoj, zvědavče!", "font:700 20px system-ui,sans-serif;color:#ffd23f");
    console.log("%cMoje Proč skrývá 10 tajemství.\n• klikej na to, co se hýbe\n• chytej, co proletí kolem\n• zkus napsat pár slov (třeba „aloha“)\n• staré dobré kódy z her fungují taky ⬆⬆⬇⬇\n• a pro vývojáře: mojeProc.ohnostroj()", "font:13px/1.6 system-ui,sans-serif;color:#cfd8d3");
  } catch (e) { /* no console */ }
})();
