/*
 * fx.js – eye candy and easter eggs for "Moje Proč".
 * Never touches the data: it listens to the "tt:render" event from index.html and draws on top.
 * People who ask their system for reduced motion get a quiet version. Sounds stay off until someone turns them on.
 *
 * Secrets (psst – let the crew find them; found ones are collected in the "Sbírka tajemství"):
 *   plane: click = barrel roll, 3 quick clicks = test flight to the island
 *   sack: click = coins · island: click = dolphin, 5 quick taps = vacation mode
 *   palm in the title: click = coconut · logo: 7 clicks = "Proč?" + fireworks, hold = sounds on/off
 *   "Posádka" heading: click = Mexican wave · moon (at night, in its real phase): click = howl + meteor shower
 *   shell at the very bottom: click = the sea · opening the mission after 11 pm = night owl
 *   "Mise splněna" badge: click = confetti · catch whatever flies by (parrot, balloon, crab, owl, …) = luck
 *   keyboard: ↑↑↓↓←→←→BA or "aloha" = vacation mode, "bj" = coin rain, "letime" / "ostrov" = test flight,
 *             "proc" = "Proč?", "zvuk" = sounds on/off, "tajemstvi" / "sbirka" = the collection,
 *             a crew member's first name = they wave back
 *   seasons: the crew's name days (Czech calendar), December snow and Santa, New Year fireworks,
 *            Valentine's Day, Easter and Halloween visitors
 *   15 secrets in total – each first find shows "🥚 Tajemství n/15"; tapping that message opens the collection.
 * Name-day calendar: namedays-cs © Roman Ožana, MIT licence (github.com/OzzyCzech/namedays-cs).
 */
(() => {
  "use strict";
  if (window.__mpFx) return;
  window.__mpFx = true;

  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MOBILE = matchMedia("(max-width: 820px)").matches;
  const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const box = area => ({ // storage that never throws (private mode, blocked storage)
    get(k, d) { try { const v = area().getItem("mp." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { area().setItem("mp." + k, JSON.stringify(v)); } catch (e) { /* ignore */ } },
    del(k) { try { area().removeItem("mp." + k); } catch (e) { /* ignore */ } }
  });
  const LS = box(() => localStorage), SS = box(() => sessionStorage);
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const later = (fn, ms) => setTimeout(fn, ms);
  const fmt = n => Number(n).toLocaleString("cs-CZ");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const onScreen = r => r.width > 0 && r.bottom > 0 && r.top < H;
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  function mk(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  const GOLD = "#ffd23f";
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  let ACC = "#b8f26a";
  const readAccent = () => { ACC = getComputedStyle(document.documentElement).getPropertyValue("--lime").trim() || ACC; };
  readAccent();
  const palette = () => [ACC, GOLD, "#ff7aa2", "#5fc8ff", "#b47bff", "#ffffff"];

  /* ---------- calendar, night and the moon ---------- */
  const dateKey = (t = new Date()) => `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
  function easter(y) { // Gregorian Easter Sunday (the "anonymous" algorithm)
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, (h + l - 7 * m + 114) % 31 + 1);
  }
  function season(t = new Date()) {
    const m = t.getMonth(), d = t.getDate(), toEaster = Math.round((new Date(t.getFullYear(), m, d) - easter(t.getFullYear())) / 864e5);
    return {
      xmas: m === 11 && d <= 26,
      newyear: (m === 11 && d === 31) || (m === 0 && d === 1),
      valentine: m === 1 && d === 14,
      easter: toEaster >= -2 && toEaster <= 1, // Good Friday – Easter Monday
      halloween: m === 9 && d === 31
    };
  }
  function isNight() { // rough Central European dusk/dawn per month
    const d = new Date(), h = d.getHours(), m = d.getMonth();
    return h >= [17, 17, 18, 20, 21, 21, 21, 20, 19, 18, 17, 16][m] || h < [7, 7, 6, 6, 5, 4, 4, 5, 6, 7, 7, 7][m];
  }
  const owlHour = () => { const h = new Date().getHours(); return h >= 23 || h < 4; };
  const MOON = ["Nov", "Dorůstající srpek", "První čtvrť", "Dorůstající měsíc", "Úplněk", "Couvající měsíc", "Poslední čtvrť", "Couvající srpek"];
  function moonPhase() { // p: 0 = new moon, .5 = full moon
    const syn = 29.530588853, age = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 % syn + syn) % syn, p = age / syn;
    return { p, k: Math.round(p * 8) % 8, lit: (1 - Math.cos(p * 2 * Math.PI)) / 2 };
  }
  function moonSvg(p) { // the lit part as it looks from the northern hemisphere
    const r = 10, c = Math.cos(p * 2 * Math.PI), rx = Math.abs(c * r).toFixed(2), wax = p < .5;
    const lit = `M0,-${r}A${r},${r} 0 0 ${wax ? 1 : 0} 0,${r}A${rx},${r} 0 0 ${wax ? (c > 0 ? 0 : 1) : (c < 0 ? 0 : 1)} 0,-${r}Z`;
    return `<svg viewBox="-12 -12 24 24" aria-hidden="true"><defs><radialGradient id="fxMoonG" cx="38%" cy="34%" r="80%"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#e3d6a6"/></radialGradient>` +
      `<clipPath id="fxMoonC"><path d="${lit}"/></clipPath></defs><circle r="${r}" fill="#1b232c" fill-opacity=".6" stroke="#fff" stroke-opacity=".16" stroke-width=".6"/>` +
      `<path d="${lit}" fill="url(#fxMoonG)"/><g clip-path="url(#fxMoonC)" fill="#bfb183" fill-opacity=".42"><circle cx="-3" cy="-3.2" r="2.3"/><circle cx="3.6" cy="1.8" r="1.7"/>` +
      `<circle cx="-1.2" cy="5" r="1.2"/><circle cx="4.2" cy="-4.6" r="1"/><circle cx="-5.6" cy="2.4" r=".9"/></g></svg>`;
  }

  /* ---------- the crew's name days ---------- */
  // Czech name-day calendar, one string per month: days split by "|", names by ","
  // (data from namedays-cs © Roman Ožana, MIT licence)
  const ND = [
    "|Karina|Radmila,Radomil|Diana|Dalimil|Kašpar,Melichar,Baltazar|Vilma|Čestmír|Vladan,Valtr|Břetislav|Bohdana|Pravoslav|Edita|Radovan|Alice|Ctirad|Drahoslav|Vladislav,Vladislava|Doubravka|Ilona,Sebastián|Běla|Slavomír,Slavomíra|Zdeněk|Milena|Miloš|Zora|Ingrid|Otýlie|Zdislava|Robin,Erna|Marika,Spytihněv",
    "Hynek|Nela,Hromnice|Blažej|Jarmila|Dobromila|Vanda|Veronika|Milada|Apolena|Mojmír|Božena|Slavěna,Slávka|Věnceslav,Věnceslava|Valentýn,Valentýna|Jiřina|Ljuba|Miloslava|Gizela|Patrik|Oldřich|Lenka,Eleonora|Petr|Svatopluk|Matěj,Matyáš|Liliana|Dorota|Alexandr|Lumír|Horymír",
    "Bedřich,Bedřiška|Anežka|Kamil,Kunhuta|Stela|Kazimír|Miroslav|Tomáš|Gabriela,Zoltán|Františka|Viktorie|Anděla|Řehoř|Růžena|Rút,Matylda|Ida|Elena,Herbert|Vlastimil,Vlastimila|Eduard|Josef,Josefa|Světlana|Radek|Leona,Leontina,Lea|Ivona|Gabriel|Marián|Emanuel|Dita|Soňa|Taťána|Arnošt,Ernest|Kvido",
    "Hugo|Erika|Richard|Ivana|Miroslava,Mirka|Vendula,Venuše|Heřman,Hermína|Ema|Dušan|Darja|Izabela|Julius|Aleš|Vincenc|Anastázie|Irena,Bernadeta|Rudolf|Valérie|Rostislav|Marcela|Alexandra|Evženie|Vojtěch|Jiří|Marek|Oto|Jaroslav|Vlastislav|Robert|Blahoslav",
    "|Zikmund|Alexej,Alex|Květoslav|Klaudie|Radoslav|Stanislav||Ctibor|Blažena|Svatava|Pankrác|Servác|Bonifác|Žofie,Sofie|Přemysl|Aneta|Nataša|Ivo|Zbyšek|Monika|Emil|Vladimír,Vladimíra|Jana,Vanesa|Viola|Filip|Valdemar|Vilém|Maxmilián,Maxim|Ferdinand|Kamila",
    "Laura|Jarmil|Tamara,Kevin|Dalibor|Dobroslav,Dobroslava|Norbert|Iveta,Slavoj|Medard|Stanislava|Gita,Margita|Bruno|Antonie|Antonín|Roland,Herta|Vít|Zbyněk|Adolf|Milan,Milana|Leoš,Leo|Květa,Květuše|Alois,Aloisie|Pavla|Zdeňka|Jan|Ivan|Adriana,Adrian|Ladislav,Ladislava|Lubomír|Petr,Pavel|Šárka",
    "Jaroslava|Patricie|Radomír,Radomíra|Prokop|Cyril,Metoděj||Bohuslava|Nora|Drahoslava,Drahuše|Libuše,Amálie|Olga,Helga|Bořek|Markéta|Karolína|Jindřich|Luboš|Martina|Drahomíra,Drahomír|Čeněk|Ilja|Vítězslav,Vítězslava|Magdaléna,Magda|Libor|Kristýna|Jakub|Anna,Anita|Věroslav|Viktor,Alina|Marta|Bořivoj|Ignác",
    "Oskar|Gustav|Miluše|Dominik,Dominika|Kristián|Oldřiška|Lada|Soběslav|Roman|Vavřinec|Zuzana|Klára|Alena|Alan|Hana|Jáchym|Petra|Helena,Jelena|Ludvík|Bernard|Johana|Bohuslav|Sandra|Bartoloměj|Radim|Luděk|Otakar|Augustýn|Evelína|Vladěna|Pavlína",
    "Linda,Samuel|Adéla|Bronislav,Bronislava|Jindřiška,Rozálie|Boris|Boleslav|Regína|Mariana|Daniela|Irma|Denisa,Denis|Marie|Lubor|Radka|Jolana|Ludmila,Lidmila|Naděžda,Naďa|Kryštof|Zita|Oleg|Matouš|Darina|Berta|Jaromír,Jaromíra|Zlata,Zlatuše|Andrea|Jonáš|Václav,Václava|Michal,Michael|Jeroným,Ráchel",
    "Igor|Olívie,Oliver|Bohumil|František|Eliška|Hanuš|Justýna|Věra|Štefan,Sára|Marina|Andrej|Marcel|Renáta|Agáta|Tereza,Terezie|Havel,Galina|Hedvika|Lukáš|Michaela,Michala|Vendelín|Brigita|Sabina|Teodor|Nina|Beáta|Erik|Šarlota,Zoe|Jidáš,Alfréd|Silvie,Sylva|Tadeáš|Štěpánka",
    "Felix|Tobiáš|Hubert|Karel,Karla|Miriam|Liběna,Leonard|Saskie|Bohumír,Bohumíra|Bohdan|Evžen|Martin|Benedikt|Tibor|Sáva|Leopold|Otmar|Mahulena,Gertruda|Romana|Alžběta|Nikola|Albert|Cecílie|Klement|Emílie|Kateřina|Artur|Xenie|René|Zina|Ondřej",
    "Iva|Blanka|Svatoslav|Barbora|Jitka|Mikuláš|Ambrož,Benjamín|Květoslava|Vratislav|Julie|Dana,Danuše|Simona|Lucie|Lýdie|Radana,Radan|Albína|Daniel|Miloslav|Ester|Dagmar|Natálie|Šimon|Vlasta|Adam,Eva||Štěpán|Žaneta|Bohumila|Judita|David|Silvestr"
  ];
  // unambiguous Czech nicknames → calendar name (ambiguous ones such as Míša, Kája or Saša are left out on purpose)
  const NICK = { ondra: "ondrej", kuba: "jakub", honza: "jan", jenda: "jan", pepa: "josef", pepik: "josef", jirka: "jiri", vasek: "vaclav", venca: "vaclav",
    tonda: "antonin", franta: "frantisek", lojza: "alois", standa: "stanislav", mirek: "miroslav", jarda: "jaroslav", ruda: "rudolf", vojta: "vojtech",
    olda: "oldrich", bohous: "bohumil", tom: "tomas", dan: "daniel", filda: "filip", stepa: "stepan", verca: "veronika", katka: "katerina", kaca: "katerina",
    bara: "barbora", barca: "barbora", terka: "tereza", lucka: "lucie", zuzka: "zuzana", janca: "jana", hanka: "hana", anca: "anna", anicka: "anna",
    maruska: "marie", kamca: "kamila", domca: "dominika", kristynka: "kristyna" };
  let ndMap = null;
  function nameDays(name) { // → [[month, day], …]
    if (!ndMap) {
      ndMap = new Map();
      ND.forEach((month, m) => month.split("|").forEach((cell, i) => cell && cell.split(",").forEach(n => {
        const k = norm(n);
        if (!ndMap.has(k)) ndMap.set(k, []);
        ndMap.get(k).push([m, i + 1]);
      })));
    }
    const first = norm(String(name || "").split(/\s+/)[0]);
    return (first && ndMap.get(NICK[first] || first)) || [];
  }
  function ndNext(days) { // the nearest of these days: { n: days from today, m, d }
    const t = new Date(), t0 = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    let best = null;
    for (const [m, d] of days) for (const y of [t0.getFullYear(), t0.getFullYear() + 1]) {
      const day = new Date(y, m, d);
      if (day.getMonth() !== m) continue; // 29 February in a common year
      const n = Math.round((day - t0) / 864e5);
      if (n >= 0 && (!best || n < best.n)) best = { n, m, d };
    }
    return best;
  }
  const ndDate = (m, d) => new Date(2000, m, d).toLocaleDateString("cs-CZ", { day: "numeric", month: "long" });
  const inDays = n => n === 0 ? "dnes" : n === 1 ? "zítra" : n < 5 ? `za ${n} dny` : `za ${n} dní`;
  const joinNames = a => a.length < 2 ? (a[0] || "") : a.slice(0, -1).join(", ") + " a " + a[a.length - 1];
  const crewRows = () => [...document.querySelectorAll(".crew tbody tr[data-p]")];
  const nameOf = row => { // the name without the decorations added here
    const b = row && row.querySelector(".who b");
    return b ? [...b.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join("").trim() : "";
  };
  function crewNameDays() {
    return crewRows().map(row => ({ row, name: nameOf(row), nx: ndNext(nameDays(nameOf(row))) })).filter(c => c.name);
  }

  /* ---------- sounds (synthesized, opt-in) ---------- */
  let soundOn = !!LS.get("sound", false), actx = null, master = null, noiseBuf = null;
  const sfxLast = {};
  function ac() {
    if (actx) return actx.state === "closed" ? null : actx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      actx = new AC();
      master = actx.createGain();
      master.gain.value = .42;
      const comp = actx.createDynamicsCompressor(); // gentle limiter: single sounds pass, overlaps don't clip
      comp.threshold.value = -8; comp.knee.value = 6; comp.ratio.value = 10; comp.attack.value = .002; comp.release.value = .15;
      master.connect(comp);
      comp.connect(actx.destination);
    } catch (e) { actx = null; }
    return actx;
  }
  const unlockAudio = () => { if (soundOn && actx && actx.state === "suspended") actx.resume().catch(() => {}); };
  function osc(a, f, t, dur, type = "sine", vol = .3, f2 = 0, att = .006) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + .02);
  }
  function hiss(a, t, dur, { type = "bandpass", f = 1000, f2 = 0, q = 1, vol = .3, att = .01 } = {}) {
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, Math.floor(a.sampleRate * 1.5), a.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; s.loop = true;
    fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master);
    s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98];
  const SFX = {
    // levels calibrated offline: ~-25 dB short-term loudness for events, ~-30 dB for textures, peaks below -12 dBFS
    pop: (a, t) => osc(a, 600, t, .09, "sine", .9, 1150),
    coin: (a, t) => { osc(a, 987.77, t, .08, "square", .22); osc(a, 1318.51, t + .075, .38, "square", .2); },
    whoosh: (a, t) => hiss(a, t, .8, { f: 260, f2: 2800, q: .7, vol: .5, att: .32 }),
    rustle: (a, t) => hiss(a, t, .4, { type: "highpass", f: 2600, vol: .2, att: .06 }),
    splash: (a, t) => { hiss(a, t, .6, { type: "lowpass", f: 4500, f2: 300, q: .6, vol: .65, att: .004 }); osc(a, 210, t, .22, "sine", .3, 90); },
    bonk: (a, t) => { osc(a, 340, t, .24, "sine", .63, 70, .003); hiss(a, t, .05, { type: "highpass", f: 1800, vol: .14, att: .002 }); },
    chime: (a, t) => [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => osc(a, f, t + i * .075, .6, "triangle", .2)),
    fanfare: (a, t) => { [523.25, 659.25, 783.99].forEach((f, i) => osc(a, f, t + i * .12, .16, "square", .08)); osc(a, 1046.5, t + .36, .9, "square", .08); osc(a, 523.25, t + .36, .9, "triangle", .18); },
    strum: (a, t) => [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc(a, f, t + i * .035, 1.1, "triangle", .12)),
    boom: (a, t) => { hiss(a, t, 1.2, { type: "lowpass", f: 1000, f2: 45, q: .5, vol: .6, att: .004 }); osc(a, 92, t, .5, "sine", .43, 36, .004); },
    howl: (a, t) => {
      const o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      o.type = "sine"; lfo.frequency.value = 5.5; lg.gain.value = 12;
      o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(700, t + .55); o.frequency.exponentialRampToValueAtTime(520, t + 1.6);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.13, t + .3); g.gain.setValueAtTime(.13, t + 1.15); g.gain.exponentialRampToValueAtTime(.0001, t + 1.7);
      lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(master);
      o.start(t); lfo.start(t); o.stop(t + 1.75); lfo.stop(t + 1.75);
    },
    jingle: (a, t) => [1567.98, 1975.53, 2349.32, 1975.53, 2637.02].forEach((f, i) => { osc(a, f, t + i * .1, .4, "triangle", .2); osc(a, f * 2.76, t + i * .1, .15, "sine", .06); }),
    sea: (a, t) => { hiss(a, t, 2.6, { type: "lowpass", f: 420, f2: 1500, q: .4, vol: .4, att: 1.2 }); hiss(a, t + 1.4, 2.4, { type: "lowpass", f: 800, f2: 280, q: .4, vol: .28, att: .8 }); },
    note: (a, t, i = 0) => osc(a, SCALE[i % SCALE.length], t, .3, "triangle", .55),
    whee: (a, t) => osc(a, 420, t, .5, "sine", .25, 1300, .04)
  };
  const SFX_GAP = { boom: 110, coin: 45, pop: 35, whoosh: 180, chime: 150, fanfare: 600, jingle: 600, howl: 1500, sea: 2500, note: 0, strum: 300 };
  function sfx(name, arg) {
    if (!soundOn || document.hidden || !SFX[name]) return;
    const now = performance.now();
    if (now - (sfxLast[name] || 0) < (SFX_GAP[name] ?? 100)) return;
    sfxLast[name] = now;
    const a = ac();
    if (!a) return;
    const play = () => { try { SFX[name](a, a.currentTime + .015, arg); } catch (e) { /* sound is a bonus */ } };
    if (a.state === "running") play();
    else if (a.state === "suspended") a.resume().then(() => { if (performance.now() - now < 400) play(); }).catch(() => {}); // never play a late pile-up
  }
  function setSound(on) {
    soundOn = !!on;
    LS.set("sound", soundOn);
    if (soundOn) {
      const had = eggsFound().includes("sound");
      ac();
      egg("sound");
      if (had) later(() => sfx("chime"), 60);
      say("🔊 Zvuky zapnuté. Vypneš je slovem „zvuk“ nebo podržením loga.", 0);
    } else {
      say("🔇 Zvuky vypnuté.", 0);
      if (actx && actx.state === "running") actx.suspend().catch(() => {});
    }
    const b = cab && cab.querySelector(".fx-cab-snd");
    if (b) { b.textContent = soundOn ? "🔊 Zvuky zapnuté" : "🔇 Zvuky vypnuté"; b.setAttribute("aria-pressed", String(soundOn)); }
  }

  /* ---------- toasts in a queue (index.html shows one at a time) ---------- */
  const tq = [];
  let tBusy = false;
  function say(msg, prio = 2) { // prio: 0 = must show (secrets, settings), 1 = news from the sheet, 2 = just fun
    if (typeof window.toast !== "function") return;
    tq.push({ msg, prio });
    if (tq.length > 5) { // too many at once: drop the oldest of the least important (highest prio number)
      let worst = 0;
      for (let i = 1; i < tq.length; i++) if (tq[i].prio > tq[worst].prio) worst = i;
      tq.splice(worst, 1);
    }
    if (!tBusy) nextToast();
  }
  function nextToast() {
    const m = tq.shift();
    if (!m) { tBusy = false; return; }
    tBusy = true;
    window.toast(m.msg);
    // long enough to read (~22 chars/s), but within the 4 s the toast stays up on its own
    later(nextToast, tq.length ? Math.min(3800, Math.max(2600, 900 + [...m.msg].length * 45)) : 3300);
  }
  const toastEl = document.getElementById("toast"), toastMsg = document.getElementById("toastMsg");
  if (toastEl && toastMsg) { // a message about the secrets opens the collection
    new MutationObserver(() => toastEl.classList.toggle("fx-egg", toastMsg.textContent.startsWith("🥚")))
      .observe(toastMsg, { childList: true, characterData: true, subtree: true });
    toastEl.addEventListener("click", e => {
      if (toastEl.classList.contains("fx-egg") && !(e.target instanceof Element && e.target.closest("#toastUndo"))) openCabinet();
    });
  }

  /* ---------- secrets found (per device) ---------- */
  const EGGS = {
    roll: { e: "🌀", name: "Vývrtka", how: "Klepnutí na letadlo.", hint: "Pilot se rád předvádí. Stačí ho poprosit." },
    flight: { e: "🛫", name: "Zkušební let", how: "Tři rychlá klepnutí na letadlo (nebo „letime“).", hint: "Co když pilota popoženeš třikrát za sebou?" },
    coin: { e: "🪙", name: "Cinknutí měšcem", how: "Klepnutí na měšec.", hint: "Měšec rád cinká." },
    dolphin: { e: "🐬", name: "Delfín", how: "Klepnutí na ostrov.", hint: "U ostrova něco plave." },
    coconut: { e: "🥥", name: "Kokos", how: "Klepnutí na palmu v nadpisu.", hint: "Palma v nadpisu nemá ráda, když s ní někdo třese." },
    vacation: { e: "🍹", name: "Režim dovolená", how: "Pět klepnutí na ostrov, „aloha“ nebo kód ⬆⬆⬇⬇⬅➡⬅➡BA.", hint: "Ostrov má tajný režim. Klepej, dokud nepovolí." },
    bj: { e: "💰", name: "Déšť BJ", how: "Napsat „bj“ na klávesnici.", hint: "Napiš na klávesnici, v čem se měří rozpočet." },
    why: { e: "🤔", name: "Proč?", how: "Sedm klepnutí na logo (nebo „proc“).", hint: "Logo se ptá proč. Zeptej se ho mnohokrát." },
    catch: { e: "🦜", name: "Chycený přelet", how: "Chytit, co proletí kolem.", hint: "Co proletí kolem, to se dá chytit." },
    badge: { e: "🧳", name: "Kufrové konfety", how: "Klepnutí na odznak „Mise splněna“.", hint: "Kdo má sbaleno, má v kufru i konfety." },
    wave: { e: "🙌", name: "Mexická vlna", how: "Klepnutí na nadpis „Posádka“.", hint: "Posádka umí vlnu. Stačí ji zavolat." },
    moon: { e: "🌝", name: "Vytí na Měsíc", how: "Klepnutí na Měsíc v noci.", hint: "V noci je na obloze někdo, na koho se dá výt." },
    sound: { e: "🔊", name: "Zvuky", how: "Podržení loga (nebo „zvuk“).", hint: "Je tu nějak ticho. Podrž logo… nebo napiš, co chybí." },
    owl: { e: "🦉", name: "Noční sova", how: "Návštěva mise po 23. hodině.", hint: "Někdo bdí, i když ostatní spí. Zastav se pozdě večer." },
    shell: { e: "🐚", name: "Mušle", how: "Klepnutí na mušli dole na stránce.", hint: "Až úplně dole leží něco, co šumí jako moře." }
  };
  const EGG_N = Object.keys(EGGS).length;
  const eggsFound = () => { const f = LS.get("eggs", []); return Array.isArray(f) ? f.filter(k => EGGS[k]) : []; };
  function egg(id) {
    const found = eggsFound();
    if (!EGGS[id] || found.includes(id)) return;
    found.push(id);
    LS.set("eggs", found);
    const at = LS.get("eggsAt", {}) || {};
    at[id] = Date.now();
    LS.set("eggsAt", at);
    const n = found.length;
    later(() => { say(`🥚 Tajemství ${n}/${EGG_N} nalezeno: ${EGGS[id].name}${n === 1 ? " · klepni pro sbírku" : ""}`, 0); sfx("chime"); }, 700);
    updateChip(true);
    if (cab) renderCabinet();
    if (n === EGG_N) later(() => { banner(`🏆 Všech ${EGG_N} tajemství!`, "Jsi pravý kapitán posádky."); fireworks(MOBILE ? 4 : 7); sfx("fanfare"); }, 1600);
  }

  /* ---------- styles ---------- */
  const enc = s => "url(\"data:image/svg+xml," + encodeURIComponent(s) + "\")";
  const drinkCursor = enc("<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'><text y='26' font-size='24'>🍹</text></svg>");
  const ease = "cubic-bezier(.2,.7,.3,1)";
  const css = `
#fx{position:fixed;left:0;top:0;pointer-events:none;z-index:25}
.quest .plane,.quest .isle,.quest .palm,.quest>.fx-moon,.logo,.done-badge,.fx-fly,.fx-shell,.fx-crew-h,.fx-nd,.fx-eggs,#toast{-webkit-tap-highlight-color:transparent}
.quest .plane,.quest .isle,.quest .palm,.quest>.fx-moon,.logo,.done-badge,.fx-fly,.fx-shell,.fx-crew-h,.fx-nd{touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#toast{width:max-content;max-width:min(92vw,560px)}
#toast.fx-egg.show{cursor:pointer}
#toast.fx-egg #toastMsg::after{content:" ›";font-weight:700;opacity:.55}

.quest .sky{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
.quest>*:not(.sky):not(.fx-moon){position:relative;z-index:1}
.sky .cloud{position:absolute;left:0;width:var(--cw,220px);height:calc(var(--cw,220px) * .36);filter:blur(3px);animation:fxCloud linear infinite;
  translate:calc(var(--px,0) * -16px) calc(var(--py,0) * -6px);transition:translate 1.4s ${ease};
  background:radial-gradient(38% 58% at 27% 62%,rgba(255,255,255,.1),transparent 70%),radial-gradient(34% 74% at 52% 44%,rgba(255,255,255,.12),transparent 70%),radial-gradient(31% 56% at 76% 63%,rgba(255,255,255,.09),transparent 70%)}
@keyframes fxCloud{from{transform:translateX(calc(var(--cw,220px) * -1))}to{transform:translateX(var(--w,1100px))}}
.sky .star{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;animation:fxTwinkle 3s ease-in-out infinite;
  translate:calc(var(--px,0) * -5px) calc(var(--py,0) * -3px);transition:translate 1.4s ${ease}}
@keyframes fxTwinkle{0%,100%{opacity:.12}50%{opacity:.95}}
.quest>.fx-moon{position:absolute;right:30%;top:16%;z-index:2;line-height:0;cursor:pointer;opacity:calc(.62 + .3 * var(--lit,1));
  translate:calc(var(--px,0) * -9px) calc(var(--py,0) * -4px);transition:translate 1.4s ${ease},opacity .3s,transform .3s}
.quest>.fx-moon svg{display:block;width:24px;height:24px;filter:drop-shadow(0 0 calc(3px + 10px * var(--lit,1)) rgba(255,240,190,.6))}
.quest>.fx-moon .face{display:none;font-size:24px;line-height:1}
.quest>.fx-moon.fx-howl{opacity:1;animation:fxHowl 2.4s ease}
.quest>.fx-moon.fx-howl svg{display:none}
.quest>.fx-moon.fx-howl .face{display:block;filter:drop-shadow(0 0 14px rgba(255,240,190,.9))}
@keyframes fxHowl{0%,100%{transform:scale(1)}15%{transform:scale(1.7) rotate(-12deg)}35%{transform:scale(1.5) rotate(10deg)}60%{transform:scale(1.6) rotate(-6deg)}85%{transform:scale(1.3)}}
@media (hover:hover){.quest>.fx-moon:hover{opacity:1;transform:scale(1.18)}}
@media (max-width:820px){.quest>.fx-moon{right:16px;top:12px}.quest>.fx-moon svg{width:20px;height:20px}}

.bar>i,.track>i{overflow:hidden}
.bar>i::after,.track>i::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.36) 50%,transparent 70%);transform:translateX(-120%);animation:fxSheen 5s ease-in-out infinite;animation-delay:var(--sd,0s)}
@keyframes fxSheen{0%,60%{transform:translateX(-120%)}90%,100%{transform:translateX(120%)}}
.bar.done{animation:fxDoneGlow 2.6s ease-in-out infinite}
@keyframes fxDoneGlow{0%,100%{box-shadow:0 0 2px rgba(255,210,63,.2)}50%{box-shadow:0 0 12px rgba(255,210,63,.65)}}
.bar.done>i{filter:saturate(1.25) brightness(1.1)}
.bar.fx-near{box-shadow:0 0 0 1px color-mix(in srgb,var(--lime) 35%,transparent)}
.bar.fx-near>i{animation:fxNear 1.6s ease-in-out infinite}
@keyframes fxNear{50%{filter:brightness(1.4) saturate(1.3)}}
.done-badge{position:relative;overflow:hidden;cursor:pointer;animation:fxBadge 2.6s ease-in-out infinite}
@keyframes fxBadge{0%,100%{box-shadow:0 0 10px rgba(255,210,63,.3)}50%{box-shadow:0 0 22px rgba(255,210,63,.8)}}
.done-badge::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.8) 50%,transparent 70%);transform:translateX(-130%);animation:fxSheen 3.4s ease-in-out infinite;animation-delay:var(--bsd,0s)}
tr.row-done .av{animation:fxAv 2.6s ease-in-out infinite;box-shadow:0 0 0 2px #ffd23f,0 0 14px rgba(255,210,63,.6)}
@keyframes fxAv{50%{box-shadow:0 0 0 2px #fff3b0,0 0 24px rgba(255,210,63,.95)}}
tr.row-done td:first-child{box-shadow:inset 3px 0 0 #ffd23f}
@property --fxp{syntax:"<number>";inherits:true;initial-value:0}
.crew .av{position:relative}
.crew .av::after{content:"";position:absolute;inset:-4px;border-radius:50%;pointer-events:none;background:conic-gradient(var(--lime) calc(var(--fxp,0) * 1%),rgba(255,255,255,.08) 0);
  -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 1.5px));mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 calc(100% - 1.5px))}
.crew .av.fx-ring-in{transition:--fxp 1.6s ${ease}}
tr.row-done .av::after{display:none}
.who b .fx-nd{display:inline-block;margin-left:6px;font-size:15px;line-height:1;color:inherit;cursor:pointer;transform-origin:50% 90%;animation:fxNd 2.4s ease-in-out infinite}
@keyframes fxNd{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg) scale(1.12)}}
.mini .gt span b{display:inline-block}
@media (max-width:820px){tr.row-done td:first-child{box-shadow:none}.crew tr.row-done{box-shadow:inset 3px 0 0 #ffd23f}}
@property --fxa{syntax:"<angle>";inherits:false;initial-value:0deg}
.cards>.card.fx-full{position:relative;border-color:rgba(255,210,63,.35)}
.cards>.card.fx-full::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1.5px;pointer-events:none;
  background:conic-gradient(from var(--fxa,0deg),transparent 0 60%,rgba(255,210,63,.9) 78%,#fff6c8 84%,transparent 92%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;animation:fxSpin 4s linear infinite;animation-delay:var(--fxsd,0s)}
@keyframes fxSpin{to{--fxa:360deg}}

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
.quest .palm.fx-shake{animation:fxShake .7s ease;animation-delay:0s!important}
@keyframes fxShake{0%,100%{transform:rotate(0)}20%{transform:rotate(-16deg)}40%{transform:rotate(14deg)}60%{transform:rotate(-9deg)}80%{transform:rotate(5deg)}}
.logo{cursor:pointer;user-select:none;-webkit-user-select:none}
.logo span{display:inline-block}
.logo.fx-hop span{animation:fxHop .6s cubic-bezier(.3,2,.5,1)}
@keyframes fxHop{50%{transform:translateY(-10px) scale(1.7)}}
.fx-crew-h{width:-webkit-fit-content;width:-moz-fit-content;width:fit-content;cursor:pointer}
.fx-shell{display:block;margin:26px 0 0 auto;padding:6px 10px;border:0;border-radius:10px;background:none;font-size:22px;line-height:1;cursor:pointer;opacity:.3;filter:grayscale(.35);
  transition:opacity .4s,filter .4s;transform-origin:50% 80%;animation:fxShell 7s ease-in-out infinite}
.fx-shell:hover,.fx-shell:focus-visible{opacity:1;filter:none}
.fx-shell:focus-visible{outline:2px solid rgba(255,210,63,.6);outline-offset:2px}
.fx-shell.fx-listen{opacity:1;filter:none;animation:fxListen 1.4s ease;animation-delay:0s!important}
@keyframes fxShell{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg) translateY(-2px)}}
@keyframes fxListen{0%,100%{transform:none}20%{transform:scale(1.5) rotate(-14deg)}50%{transform:scale(1.4) rotate(10deg)}80%{transform:scale(1.2) rotate(-4deg)}}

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

.fx-eggs{display:flex;align-items:center;gap:12px;width:100%;padding:10px 12px;border:0;border-radius:10px;background:none;color:var(--muted,#8b948f);
  font:500 14px/1.2 "Space Grotesk",system-ui,sans-serif;text-align:left;cursor:pointer;transition:color .3s,background .2s}
.fx-eggs:hover,.fx-eggs:focus-visible{color:var(--text,#eef2ef);background:rgba(255,255,255,.04)}
.fx-eggs[hidden]{display:none}
.fx-eggs .ic{display:inline-block;width:20px;text-align:center;font-size:16px;line-height:1}
.fx-eggs .n{margin-left:auto;font-size:12px;color:var(--dim,#5d6661)}
.fx-eggs .n b{color:#ffd23f;font-weight:700}
.fx-eggs.fx-new{color:#ffd23f}
.fx-eggs.all .ic{filter:drop-shadow(0 0 6px rgba(255,210,63,.8))}
.fx-eggs.float{position:fixed;right:14px;bottom:14px;z-index:29;width:auto;gap:6px;padding:6px 11px;border:1px solid var(--line2,#2c3330);border-radius:99px;background:rgba(15,19,17,.88);font-size:12px}
@media (max-width:820px){.side .fx-eggs{width:auto;gap:6px;padding:6px 10px;border:1px solid var(--line2,#2c3330);border-radius:99px;font-size:12px}.side .fx-eggs .t{display:none}.side .fx-eggs .n{margin-left:0}}

.fx-cab{position:fixed;inset:0;z-index:40;display:grid;place-items:center;padding:16px;background:rgba(4,7,6,.66);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);opacity:0;transition:opacity .25s}
.fx-cab.show{opacity:1}
.fx-cab-in{position:relative;width:min(660px,100%);max-height:min(88vh,840px);overflow:auto;overscroll-behavior:contain;padding:26px 24px 20px;border-radius:22px;
  border:1px solid rgba(255,210,63,.32);color:var(--text,#eef2ef);
  background:radial-gradient(520px 230px at 100% 0%,rgba(255,210,63,.12),transparent 70%),radial-gradient(440px 230px at 0% 100%,rgba(80,210,200,.12),transparent 70%),#0d1211;
  box-shadow:0 30px 80px rgba(0,0,0,.6),0 0 40px rgba(255,210,63,.08);transform:translateY(14px) scale(.97);transition:transform .35s cubic-bezier(.2,1.3,.4,1)}
.fx-cab.show .fx-cab-in{transform:none}
.fx-cab-x{position:absolute;right:12px;top:10px;width:36px;height:36px;border-radius:10px;border:1px solid var(--line2,#2c3330);background:rgba(255,255,255,.03);font-size:22px;line-height:1;cursor:pointer}
.fx-cab-x:hover,.fx-cab-x:focus-visible{border-color:rgba(255,210,63,.6)}
.fx-cab-k{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#ffd23f;margin-bottom:6px}
.fx-cab h2{margin:0;padding-right:40px;font-size:26px;letter-spacing:-.02em}
.fx-cab-s{margin:6px 0 12px;color:var(--muted,#8b948f)}
.fx-cab-s b{color:var(--text,#eef2ef)}
.fx-cab-bar{height:8px;border-radius:99px;background:#262d2a;overflow:hidden;margin-bottom:18px}
.fx-cab-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#b8860b,#ffd23f);box-shadow:0 0 12px rgba(255,210,63,.5)}
.fx-cab-g{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.fx-cab-g li{display:grid;grid-template-columns:auto 1fr;column-gap:10px;row-gap:2px;align-items:center;padding:12px;border-radius:14px;border:1px solid var(--line,#222826);background:rgba(255,255,255,.025);
  animation:fxRise .5s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i,0) * 28ms)}
.fx-cab-g .e{grid-row:1/3;font-size:26px;line-height:1;filter:grayscale(1);opacity:.4}
.fx-cab-g b{font-size:14px;font-weight:600;color:var(--dim,#5d6661)}
.fx-cab-g small{font-size:12px;line-height:1.35;color:var(--muted,#8b948f)}
.fx-cab-g small i{font-style:normal;white-space:nowrap;color:var(--dim,#5d6661)}
.fx-cab-g li.on{border-color:rgba(255,210,63,.4);background:radial-gradient(160px 80px at 0% 0%,rgba(255,210,63,.12),transparent 70%),rgba(255,255,255,.03)}
.fx-cab-g li.on .e{filter:drop-shadow(0 0 8px rgba(255,210,63,.55));opacity:1}
.fx-cab-g li.on b{color:var(--text,#eef2ef)}
.fx-cab-f{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;margin-top:16px;color:var(--muted,#8b948f);font-size:12px;line-height:1.4}
.fx-cab-f b{color:var(--text,#eef2ef)}
.fx-cab-snd{border:1px solid var(--line2,#2c3330);background:rgba(255,255,255,.03);border-radius:10px;padding:8px 12px;font-size:13px;cursor:pointer}
.fx-cab-snd:hover,.fx-cab-snd:focus-visible{border-color:rgba(255,210,63,.6)}
html.fx-noscroll{overflow:hidden}
@media (max-width:820px){.fx-cab-in{padding:22px 14px 14px}.fx-cab h2{font-size:22px}.fx-cab-g{grid-template-columns:1fr 1fr;gap:8px}.fx-cab-g li{padding:10px;column-gap:8px}.fx-cab-g .e{font-size:22px}}
@media (max-width:360px){.fx-cab-g{grid-template-columns:1fr}}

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
  .sky .cloud,.sky .star,.bar>i::after,.track>i::after,.done-badge::after,.done-badge,.bar.done,.bar.fx-near>i,tr.row-done .av,.track.fx-full>i,.quest>.fx-moon.fx-howl,
  .quest .isle,.quest .palm,.fx-fly .e,.fx-fly .ban,.who b .fx-nd,.fx-shell,.cards>.card.fx-full::after,.fx-cab-g li{animation:none!important}
  .sky .cloud,.sky .star,.quest>.fx-moon,.fx-cab,.fx-cab-in{transition:none!important}
}
@media print{#fx,.fx-fly,.fx-eggs,.fx-sunset,.fx-banner,.fx-cab,.fx-shell,.quest>.fx-moon,.quest .sky,.fx-float,.fx-emoji{display:none!important}}`;
  const style = document.createElement("style");
  style.id = "fx-style";
  style.textContent = css;
  document.head.appendChild(style);
  const sunset = mk("div", "fx-sunset");
  document.body.appendChild(sunset);

  /* ---------- canvas particle engine ---------- */
  const cv = document.createElement("canvas");
  cv.id = "fx";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, CW = 0, CH = 0;
  function size() { // the canvas only grows in height, so a phone's hiding address bar doesn't reallocate it while scrolling
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    const bw = Math.round(W * dpr), bh = Math.round(Math.max(H, W === CW ? CH : 0) * dpr);
    if (bw === cv.width && bh <= cv.height) return;
    cv.width = bw; cv.height = bh; CW = W; CH = bh / dpr;
    cv.style.width = W + "px"; cv.style.height = CH + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  let lastW = W;
  addEventListener("resize", () => { size(); if (Math.abs(W - lastW) > 40) { lastW = W; initAmbient(); } });

  const parts = [];
  const MAXP = MOBILE ? 280 : 650;
  let hotUntil = 0;
  const heat = (ms = 2500) => { hotUntil = Math.max(hotUntil, performance.now() + ms); };
  function spawn(o) {
    if (parts.length >= MAXP) return null;
    if (!o.calm) heat();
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
  function bubbles(x, y, n = 20, spreadX = 14) {
    for (let i = 0; i < n; i++) later(() => spawn({ kind: "bubble", x: x + rand(-spreadX, spreadX), y: y + rand(-4, 4), vx: rand(-.3, .3), vy: -rand(.8, 2.2), g: -.012, drag: .99, life: rand(55, 105), size: rand(1.6, 4.2), color: "#bfefff", ph: rand(0, 6) }), i * 40);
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
    sfx("boom");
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
    const snow = season().xmas, nf = snow ? (MOBILE ? 7 : 16) : (MOBILE ? 14 : 30);
    for (let i = 0; i < nf; i++) amb.push(newFly(true));
    if (snow) for (let i = 0; i < (MOBILE ? 22 : 46); i++) flakes.push(newFlake(true));
  }
  initAmbient();

  /* elements that emit particles, refreshed after every render */
  const refs = { plane: null, sack: null, full: [], badges: [], pool: 0 };
  function collectRefs(d) {
    refs.plane = document.querySelector(".quest .journey:not(.gold) .plane");
    refs.sack = document.querySelector(".quest .plane.sack");
    refs.full = [...document.querySelectorAll(".bar.done, .track.fx-full>i")];
    refs.badges = [...document.querySelectorAll(".done-badge")];
    refs.pool = d && d.pool && d.pool.goal ? Math.min(1, d.pool.sum / d.pool.goal) : 0;
  }
  let lastPlaneX = null;
  const chance = (p, dt) => Math.random() < p * dt;
  function emitters(dt) {
    const p = refs.plane;
    if (p && p.isConnected) {
      const r = p.getBoundingClientRect();
      if (onScreen(r)) {
        const moving = lastPlaneX != null && Math.abs(r.left - lastPlaneX) > .3;
        lastPlaneX = r.left;
        if (moving) heat(300);
        if (chance(moving ? 1 : .2, dt)) {
          const back = p.classList.contains("fx-back");
          spawn({ calm: true, x: r.left + r.width * (back ? .85 : .15), y: r.top + r.height * .55 + rand(-2, 2), vx: (back ? 1 : -1) * rand(.4, 1.6), vy: rand(-.3, .3), g: -.004, life: rand(28, 55), size: rand(.9, 2), color: Math.random() < .55 ? "#ffffff" : ACC });
        }
      }
    }
    const s = refs.sack;
    if (s && s.isConnected && chance(.03 + .07 * refs.pool, dt)) { // the fuller the sack, the more it glitters
      const r = s.getBoundingClientRect();
      if (onScreen(r)) spawn({ calm: true, kind: "twinkle", x: r.left + rand(2, r.width - 2), y: r.top + rand(2, r.height - 2), vx: rand(-.2, .2), vy: rand(-.6, -.15), drag: 1, life: rand(26, 44), size: rand(1, 1.8), color: GOLD });
    }
    if (refs.full.length && chance(MOBILE ? .07 : .12, dt)) { // full bars throw sparks
      const b = pick(refs.full);
      if (b.isConnected) {
        const r = b.getBoundingClientRect();
        if (onScreen(r)) spawn({ calm: true, x: r.left + r.width * Math.sqrt(Math.random()), y: r.top + rand(0, r.height), vx: rand(-.4, .6), vy: rand(-1.3, -.4), g: -.01, drag: .97, life: rand(30, 55), size: rand(.8, 1.6), color: Math.random() < .6 ? GOLD : "#fff6c8" });
      }
    }
    if (refs.badges.length && chance(.035, dt)) {
      const b = pick(refs.badges);
      if (b.isConnected) {
        const r = b.getBoundingClientRect();
        if (onScreen(r)) spawn({ calm: true, kind: "twinkle", x: r.left + rand(0, r.width), y: r.top + rand(-2, r.height + 2), vy: -.2, drag: 1, life: rand(26, 40), size: rand(1, 1.7), color: "#fff6c8" });
      }
    }
  }

  let lastT = 0, drawn = false;
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden) { lastT = t; return; }
    if (t - lastT < (t < hotUntil ? 14 : 30)) return; // 60 fps while something happens, 30 fps for the calm ambience
    const dt = Math.min(3, (t - lastT) / 16.67);
    lastT = t;
    if (!RM) emitters(dt);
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
      } else if (p.kind === "bubble") {
        const x = p.x + Math.sin(p.t / 7 + p.ph) * 1.6;
        ctx.globalAlpha = fade * .75; ctx.strokeStyle = p.color; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, p.y, p.size, 0, 6.2832); ctx.stroke();
        ctx.globalAlpha = fade * .9; ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(x - p.size * .35, p.y - p.size * .35, p.size * .28, 0, 6.2832); ctx.fill();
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
    const d = mk("div", "fx-float", text);
    d.style.left = Math.max(70, Math.min(W - 70, x)) + "px";
    d.style.top = y + "px";
    if (color) d.style.color = color;
    document.body.appendChild(d);
    later(() => d.remove(), 1800);
  }
  function banner(title, sub) {
    if (RM) { say(title + (sub ? " " + sub : ""), 1); return; }
    document.querySelectorAll(".fx-banner").forEach(b => b.remove());
    const b = mk("div", "fx-banner", title);
    if (sub) b.appendChild(mk("small", "", sub));
    document.body.appendChild(b);
    later(() => b.remove(), 3800);
  }
  function actor(ch, x, y, frames, opt, sizePx) {
    const d = mk("div", "fx-emoji", ch);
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
    later(() => {
      sparks(x - 82, y + 6, 14, { colors: ["#5fc8ff", "#bfefff", "#ffffff"], up: 2, g: .15 });
      bubbles(x - 82, y + 2, 8, 10);
      sfx("splash");
    }, 1150);
  }
  function coconut(x, y) {
    actor("🥥", x, y, [
      { transform: "translate(0,0) rotate(0)" },
      { transform: "translate(8px,90px) rotate(200deg)", offset: .55, easing: "ease-out" },
      { transform: "translate(18px,62px) rotate(300deg)", offset: .75, easing: "ease-in" },
      { transform: "translate(26px,95px) rotate(380deg)", opacity: 1, offset: .9 },
      { transform: "translate(30px,95px) rotate(400deg)", opacity: 0 }
    ], { duration: 1500, easing: "cubic-bezier(.5,0,1,.6)" }, 22);
    later(() => { floatText(x + 34, y + 70, pick(["bonk!", "kokos! 🥥", "au!"])); sfx("bonk"); }, 800);
  }
  function coinsFromSack(n) {
    const s = document.querySelector(".quest .plane.sack");
    if (!s) return;
    const [x, y] = center(s);
    emojiBurst(x, y, ["🪙", "🪙", "🪙", "✨"], n);
  }

  /* ---------- decorations re-applied after each render (the page re-renders every 30–60 s) ---------- */
  const seeded = i => { const v = Math.sin(i * 9301 + 49297) * 233280; return v - Math.floor(v); };
  let px = 0, py = 0, pxRaf = 0;
  function parallax() {
    pxRaf = 0;
    const q = document.querySelector(".quest");
    if (q) { q.style.setProperty("--px", px.toFixed(3)); q.style.setProperty("--py", py.toFixed(3)); }
  }
  function decorate(d) {
    const now = Date.now() / 1000;
    // animations take their phase from the clock, so a re-render doesn't restart them
    const sync = (el, dur, off = 0, prop) => {
      const v = (-((now + off) % dur)).toFixed(2) + "s";
      if (prop) el.style.setProperty(prop, v); else el.style.animationDelay = v;
    };
    const q = document.querySelector(".quest");
    if (q && !q.querySelector(".sky")) {
      const sky = mk("div", "sky");
      if (!RM) {
        const w = q.clientWidth + 20;
        [[6, 95, 0, 200], [42, 140, .37, 260], [70, 120, .71, 320]].forEach(([top, dur, ph, cw]) => {
          const c = mk("span", "cloud");
          c.style.cssText = `top:${top}%;--cw:${cw}px;--w:${w}px;animation-duration:${dur}s`;
          sync(c, dur, ph * dur);
          sky.appendChild(c);
        });
      }
      if (isNight()) {
        for (let i = 0; i < 30; i++) {
          const s = mk("span", "star");
          s.style.cssText = `left:${seeded(i) * 100}%;top:${seeded(i + 99) * 60}%;transform:scale(${.6 + seeded(i + 3)})`;
          sync(s, 3, seeded(i + 7) * 3);
          sky.appendChild(s);
        }
        const ph = moonPhase(), m = mk("span", "fx-moon");
        m.innerHTML = moonSvg(ph.p) + '<span class="face" aria-hidden="true">🌝</span>';
        m.title = MOON[ph.k];
        m.setAttribute("role", "img");
        m.setAttribute("aria-label", "Měsíc: " + MOON[ph.k].toLowerCase());
        m.style.setProperty("--lit", ph.lit.toFixed(2));
        q.appendChild(m);
      }
      q.prepend(sky);
      if (FINE && !RM) parallax();
    }
    if (q) {
      const h1 = q.querySelector("h1");
      if (h1 && !h1.querySelector(".palm") && h1.innerHTML.includes("🌴")) h1.innerHTML = h1.innerHTML.replace("🌴", '<span class="palm">🌴</span>');
      const palm = q.querySelector(".palm"), isle = q.querySelector(".journey:not(.gold) .isle");
      if (palm) sync(palm, 5);
      if (isle) sync(isle, 4);
      q.querySelectorAll(".track[data-target]").forEach(tr => {
        const t = +tr.dataset.target || 0, g = Math.min(1, t / 100), fill = tr.querySelector("i"), gold = !!tr.closest(".gold");
        tr.classList.toggle("fx-full", t >= 100);
        if (fill) {
          fill.style.boxShadow = gold // the closer to the island, the brighter it glows
            ? `0 0 ${Math.round(10 + 26 * g)}px rgba(255,210,63,${(.3 + .5 * g).toFixed(2)})`
            : `0 0 ${Math.round(10 + 26 * g)}px color-mix(in srgb,var(--lime) ${Math.round(35 + 50 * g)}%,transparent)`;
          if (t >= 100) sync(fill, 2.2);
        }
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
    document.querySelectorAll(".bar>i,.track>i").forEach((b, i) => sync(b, 5, seeded(i) * 4, "--sd"));
    document.querySelectorAll(".bar").forEach(b => { // almost there (90 %+) breathes, full ones glow
      const fill = b.querySelector("i"), w = fill ? parseFloat(fill.style.width) || 0 : 0, near = w >= 90 && w < 100;
      b.classList.toggle("fx-near", near);
      if (b.classList.contains("done")) sync(b, 2.6);
      if (near && fill) sync(fill, 1.6);
    });
    document.querySelectorAll(".cards>.card").forEach((c, i) => {
      const full = !!c.querySelector(".bar.done");
      c.classList.toggle("fx-full", full);
      if (full) sync(c, 4, seeded(i + 40) * 4, "--fxsd");
    });
    document.querySelectorAll(".done-badge").forEach(b => { sync(b, 2.6); sync(b, 3.4, 0, "--bsd"); });
    document.querySelectorAll("tr.row-done .av").forEach(av => sync(av, 2.6));
    document.querySelectorAll("#main h2.h2").forEach(h => { if (h.textContent.trim() === "Posádka") h.classList.add("fx-crew-h"); });
    const main = document.getElementById("main");
    if (q && main && !main.querySelector(".fx-shell")) {
      const s = mk("button", "fx-shell", "🐚");
      s.type = "button";
      s.title = "Přilož mě k uchu…";
      s.setAttribute("aria-label", "Mušle");
      sync(s, 7);
      main.appendChild(s);
    }
  }

  // the crew table: progress rings, name days, names to type
  let crewNames = [];
  function crewDecor() {
    const now = Date.now() / 1000;
    crewNames = [];
    crewNameDays().forEach(({ row, name, nx }) => {
      const key = norm(name.split(/\s+/)[0]);
      if (key.length >= 3) crewNames.push({ key, name, pid: row.dataset.p });
      const av = row.querySelector(".av");
      if (av) {
        const m = ((row.querySelector(".tot") || {}).textContent || "").match(/(\d+)\s*%/);
        av.style.setProperty("--fxp", m ? Math.min(100, +m[1]) : 0);
        if (nx) av.title = nx.n === 0 ? "💐 Dnes má svátek!" : `📅 Svátek: ${ndDate(nx.m, nx.d)} (${inDays(nx.n)})`;
      }
      const b = row.querySelector(".who b");
      if (nx && nx.n === 0 && b && !b.querySelector(".fx-nd")) {
        const s = mk("span", "fx-nd", "💐");
        s.title = "Dnes má svátek!";
        s.style.animationDelay = (-(now % 2.4)).toFixed(2) + "s";
        b.appendChild(s);
      }
    });
  }
  function nextNameDay() {
    return crewNameDays().filter(c => c.nx).sort((a, b) => a.nx.n - b.nx.n)[0] || null;
  }
  let nextSpecial = null; // a flyer that should come next (e.g. for a name day)
  function nameDayCheck() { // once a session (and again after midnight, if the page stays open)
    const key = dateKey();
    if (SS.get("nd", "") === key) return;
    const crew = crewNameDays();
    if (!crew.length) return;
    SS.set("nd", key);
    const today = crew.filter(c => c.nx && c.nx.n === 0), tomorrow = crew.filter(c => c.nx && c.nx.n === 1);
    if (today.length) {
      const names = joinNames(today.map(c => c.name));
      nextSpecial = { kind: "banner", e: "💐", w: 0, texts: [`${names} dnes slaví svátek! 🎉`], msg: "💐 Kytice chycena! Předej ji oslavenci.", rain: ["💐", "🌷", "🌸", "🌹"], sound: "jingle" };
      later(() => {
        say(`💐 Dnes slaví svátek ${names} – všechno nejlepší!`, 1);
        sfx("jingle");
        if (!RM) today.forEach(c => {
          const nd = document.querySelector(`tr[data-p="${CSS.escape(c.row.dataset.p)}"] .fx-nd`);
          if (nd && onScreen(nd.getBoundingClientRect())) bouquet(nd, true);
        });
      }, 3000);
    }
    if (tomorrow.length) later(() => say(`📅 Zítra slaví svátek ${joinNames(tomorrow.map(c => c.name))}. Nezapomeňte popřát! 💐`, 1), today.length ? 7000 : 4000);
  }

  function countUp() {
    if (RM) return;
    const re = /\d+(?:[   ]\d{3})*/;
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
    const avs = [...main.querySelectorAll(".crew .av")], vals = avs.map(av => av.style.getPropertyValue("--fxp"));
    avs.forEach(av => { av.style.setProperty("--fxp", 0); av.classList.add("fx-ring-in"); });
    void main.offsetWidth; // the rings fill up from zero
    avs.forEach((av, i) => av.style.setProperty("--fxp", vals[i]));
    later(() => avs.forEach(av => av.classList.remove("fx-ring-in")), 2400);
    heat(3000);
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
    if (prevTeam != null && team > prevTeam && MS[team]) later(() => { banner(MS[team][0], MS[team][1]); sfx("fanfare"); if (team >= 100) fireworks(MOBILE ? 5 : 9); party(); }, 2000);
    if (d.pool && d.pool.goal) {
      const full = d.pool.sum >= d.pool.goal, prevPool = LS.get("ms.pool", null);
      LS.set("ms.pool", full);
      if (prevPool === false && full) later(() => { banner("ROZPOČET NAPLNĚN! 💰", "Výprava platí – balíme!"); sfx("fanfare"); if (!RM) coinsFromSack(40); rain(["🪙", "💰", "✨"], 3000); }, 2600);
    }
    const doneNow = [...document.querySelectorAll("tr.row-done")].map(r => r.dataset.p), prevDone = LS.get("done", null);
    LS.set("done", doneNow);
    if (Array.isArray(prevDone)) doneNow.filter(id => !prevDone.includes(id)).forEach((id, i) => later(() => {
      const row = document.querySelector(`tr[data-p="${CSS.escape(id)}"]`);
      if (!row) return;
      if (!RM) { const [x, y] = center(row.querySelector(".done-badge") || row); confetti(x, y, 90); }
      say(`🧳 ${nameOf(row)} má sbaleno! Mise splněna.`, 1);
      sfx("fanfare");
    }, 1800 + i * 1500));
  }
  function live(changes, d) {
    const up = d.poolUp || 0;
    if (up > 0 && d.pool && !(changes || []).some(c => c.tid === d.pool.sinceId)) { // the budget grew from the whole-quarter column, which is not shown per person
      say(`💰 ${d.pool.title} +${fmt(up)} ${d.pool.unit}`, 1);
      later(() => { sfx("coin"); if (!RM) coinsFromSack(10); }, 500);
    }
    if (!changes || !changes.length) return;
    say("🔥 " + changes.slice(0, 3).map(c => `${c.name}: ${c.task} +${fmt(c.delta)}`).join(" · ") + (changes.length > 3 ? ` (+${changes.length - 3} další)` : ""), 1);
    changes.slice(0, 12).forEach((c, i) => later(() => {
      const isPool = !!(d.pool && c.tid === d.pool.sinceId); // BJ that fill the travel budget
      const row = document.querySelector(`tr[data-p="${CSS.escape(c.pid)}"]`);
      if (row) {
        restart(row, "fx-flash");
        const r = row.getBoundingClientRect();
        if (onScreen(r) && !RM) {
          sparks(r.left + 30, r.top + r.height / 2, 20, { max: 5 });
          floatText(r.left + 150, r.top + 18, `+${fmt(c.delta)} ${c.task}`, GOLD);
        }
        const mini = [...row.querySelectorAll(".mini")].find(m => (m.querySelector(".gt>b") || {}).textContent === c.task);
        const num = mini && mini.querySelector(".gt span b");
        if (num && !RM) num.animate([{ transform: "scale(1)" }, { transform: "scale(1.7)", color: GOLD, offset: .3 }, { transform: "scale(1)" }], { duration: 1100, easing: "ease-out" });
        const nums = mini && ((mini.querySelector(".gt span") || {}).textContent || "").match(/(\d+)\s*\/\s*(\d+)/);
        if (nums) { // this change just completed the task
          const done = +nums[1], goal = +nums[2];
          if (goal && done >= goal && done - c.delta < goal) {
            if (!RM) { const [x, y] = center(mini); confetti(x, y, 70); }
            say(`✅ ${c.name}: ${c.task} – splněno!`, 1);
            later(() => sfx("chime"), 200);
          }
        }
      }
      sfx(isPool ? "coin" : "pop");
      if (isPool && !RM) coinsFromSack(10);
    }, 500 + i * 400));
  }
  // the budget is compared only while it is counted the same way (same columns and fixed amounts in config.js)
  function sinceLastVisit(d) {
    const seen = LS.get("seen", null);
    if (!seen || Date.now() - seen.t < 20 * 60e3) return;
    const bits = [];
    if ((d.teamPct || 0) > seen.team) bits.push(`cesta +${d.teamPct - seen.team} %`);
    if (d.pool && seen.pk === d.pool.key && d.pool.sum > (seen.pool || 0)) bits.push(`rozpočet +${fmt(d.pool.sum - (seen.pool || 0))} ${d.pool.unit}`);
    if (bits.length) later(() => say("📈 Od tvé minulé návštěvy: " + bits.join(", "), 1), 2800);
  }

  let first = true, won = false;
  function onRender(d) {
    if (!d) return;
    readAccent();
    decorate(d);
    collectRefs(d);
    if (!d.loadedAt || !document.querySelector(".quest")) return;
    crewDecor();
    if (first) {
      first = false;
      if (Date.now() - d.loadedAt < 1500) { entrance(); countUp(); }
      sinceLastVisit(d);
      if (season().newyear && !SS.get("ny", 0)) {
        SS.set("ny", 1);
        later(() => { fireworks(MOBILE ? 4 : 7); say("🥂 Šťastný nový rok, posádko! Letos letíme na ostrov."); }, 2200);
      }
      if (!LS.get("hint", false) && !eggsFound().length) later(() => { // one gentle nudge per device
        if (eggsFound().length) return;
        LS.set("hint", true);
        say(`🥚 Psst… na téhle stránce je schováno ${EGG_N} tajemství. Najdeš je?`, 1);
      }, 25000);
    }
    if (owlHour() && !document.hidden && !eggsFound().includes("owl")) later(() => egg("owl"), 2500);
    nameDayCheck();
    LS.set("seen", { t: Date.now(), team: d.teamPct || 0, pool: d.pool ? d.pool.sum : 0, pk: d.pool ? d.pool.key : null });
    milestones(d);
    live(d.changes, d);
    won = (d.teamPct || 0) >= 100;
  }

  /* ---------- easter eggs ---------- */
  function roll(p) {
    restart(p, "fx-roll");
    const [x, y] = center(p);
    sparks(x, y, 26, { max: 6 });
    floatText(x, y - 32, pick(["Vrrrum! ✈️", "Vývrtka! 🌀", "Looping! 🎢", "Kapitán hlásí: vše OK 👨‍✈️", "Připoutat se! 💺"]));
    sfx("whoosh");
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
    sfx("whoosh");
    heat(4500);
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
    later(() => { p.style.transitionDuration = "1.8s"; p.style.left = home; sfx("whoosh"); }, 2300);
    later(() => { p.classList.remove("fx-back"); flying = false; }, 4200);
  }
  let vacTimer = null;
  function vacation() {
    egg("vacation");
    document.body.classList.add("vacation");
    banner("ALOHA! 🌺", "Odemčen tajný režim dovolená");
    sfx("strum");
    rain(["🌴", "🍹", "🥥", "🌺", "🐚", "🏄", "🍍", "☀️", "🩴", "🦩"], 6000);
    clearTimeout(vacTimer);
    vacTimer = later(() => document.body.classList.remove("vacation"), 12000);
  }
  function why() {
    egg("why");
    banner("Proč? 🤔", "Protože ostrov. A protože to spolu zvládneme. 🏝️");
    sfx("fanfare");
    fireworks(MOBILE ? 3 : 5);
  }
  function coinRain() {
    egg("bj");
    rain(["🪙", "🪙", "💰", "✨"], 2600);
    coinsFromSack(16);
    for (let i = 0; i < 6; i++) later(() => sfx("coin"), i * 140);
    say("🪙 Prší bankovní jednotky!");
  }
  let waving = false;
  function wave() {
    const avs = crewRows().map(r => r.querySelector(".av")).filter(Boolean);
    if (!avs.length || waving) return;
    waving = true;
    later(() => { waving = false; }, avs.length * 90 + 700);
    avs.forEach((av, i) => later(() => {
      if (!av.isConnected) return;
      if (RM) restart(av.closest("tr"), "fx-flash");
      else {
        av.animate([{ transform: "none" }, { transform: "translateY(-11px) scale(1.2)", offset: .4 }, { transform: "translateY(1px) scale(.96)", offset: .75 }, { transform: "none" }], { duration: 620, easing: "ease-out" });
        const [x, y] = center(av);
        sparks(x, y - 14, 6, { max: 2.4, g: .05, up: 1 });
      }
      sfx("note", i);
    }, i * 90));
    const h = document.querySelector(".fx-crew-h");
    if (h) { const [x, y] = center(h); floatText(x + 40, y - 10, pick(["🙌 Mexická vlna!", "Hip hip hurá! 🙌", "Posádka hlásí: všichni na palubě! 🫡"])); }
    egg("wave");
  }
  function howl(m) {
    restart(m, "fx-howl");
    later(() => m.classList.remove("fx-howl"), 2400);
    const [x, y] = center(m), full = moonPhase().k === 4;
    floatText(x, y - 26, full ? "Úplněk! Auuuuu! 🐺" : pick(["Auuuu! 🐺", "Auúúú! 🐺", "Měsíc tě slyšel 🌙"]));
    sparks(x, y, 18, { colors: ["#fff6c8", "#ffffff", GOLD], max: 3, g: .02 });
    sfx("howl");
    if (!RM) for (let i = 0; i < (full ? 10 : 6); i++) later(meteor, 300 + i * 170 + rand(0, 140));
    egg("moon");
  }
  function seaShell(el) {
    restart(el, "fx-listen");
    const [x, y] = center(el);
    if (!RM) bubbles(x, y - 8, 26);
    floatText(x, y - 34, pick(["Šššš… 🌊", "Slyšíš moře? 🌊", "Šum příboje… 🏝️"]), "#bfefff");
    sfx("sea");
    later(() => say("🐚 Slyšíš to? Moře už na nás čeká."), 900);
    egg("shell");
  }
  function bouquet(el, auto) {
    const [x, y] = center(el);
    emojiBurst(x, y, ["💐", "🌷", "🌸", "🌹", "🌼"], auto ? 10 : 14, { min: 2.5, max: 6.5 });
    confetti(x, y, auto ? 40 : 60, .8);
    if (!auto) { floatText(x, y - 30, pick(["Všechno nejlepší! 🎉", "Hodně štěstí! 🍀", "Ať se daří! 💐"]), GOLD); sfx("jingle"); }
  }
  function greet(c) {
    const row = document.querySelector(`tr[data-p="${CSS.escape(c.pid)}"]`);
    if (!row) return;
    const r = row.getBoundingClientRect(), away = r.top < 0 || r.bottom > H;
    if (away) row.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" });
    later(() => {
      if (!row.isConnected) return;
      restart(row, "fx-flash");
      const av = row.querySelector(".av");
      if (av && !RM) av.animate([{ transform: "none" }, { transform: "translateY(-10px) rotate(-12deg) scale(1.2)", offset: .3 }, { transform: "rotate(10deg) scale(1.1)", offset: .6 }, { transform: "none" }], { duration: 800, easing: "ease-out" });
      const [x, y] = center(av || row);
      sparks(x, y, 16, { max: 4 });
      floatText(x + 120, y - 26, `👋 ${c.name} je na palubě!`, GOLD);
      sfx("whee");
    }, away ? 500 : 0);
  }

  /* ---------- the collection of secrets ---------- */
  const side = document.querySelector(".side");
  const chip = mk("button", "fx-eggs");
  chip.type = "button";
  chip.title = "Sbírka tajemství";
  chip.hidden = true;
  if (side) side.insertBefore(chip, side.querySelector(".promo")); else { chip.classList.add("float"); document.body.appendChild(chip); }
  function updateChip(pop) {
    const n = eggsFound().length;
    chip.hidden = !n;
    chip.classList.toggle("all", n === EGG_N);
    chip.innerHTML = `<span class="ic" aria-hidden="true">${n === EGG_N ? "🏆" : "🥚"}</span><span class="t">Tajemství</span><span class="n"><b>${n}</b>/${EGG_N}</span>`;
    chip.setAttribute("aria-label", `Sbírka tajemství: ${n} z ${EGG_N}`);
    if (pop && n) {
      chip.classList.add("fx-new");
      later(() => chip.classList.remove("fx-new"), 3000);
      const ic = chip.querySelector(".ic");
      if (!RM && ic) ic.animate([{ transform: "none" }, { transform: "scale(1.7) rotate(-14deg)", offset: .35 }, { transform: "scale(1.2) rotate(10deg)", offset: .65 }, { transform: "none" }], { duration: 800, easing: "ease-out" });
    }
  }
  updateChip();

  let cab = null, cabReturn = null;
  function openCabinet() {
    if (cab) return;
    cabReturn = document.activeElement;
    cab = mk("div", "fx-cab");
    cab.setAttribute("role", "dialog");
    cab.setAttribute("aria-modal", "true");
    cab.setAttribute("aria-labelledby", "fx-cab-t");
    renderCabinet();
    document.body.appendChild(cab);
    document.documentElement.classList.add("fx-noscroll");
    void cab.offsetWidth;
    cab.classList.add("show");
    const x = cab.querySelector(".fx-cab-x");
    if (x) x.focus({ preventScroll: true });
    sfx("pop");
  }
  function closeCabinet() {
    if (!cab) return;
    const c = cab;
    cab = null;
    c.classList.remove("show");
    later(() => c.remove(), RM ? 0 : 260);
    document.documentElement.classList.remove("fx-noscroll");
    if (cabReturn && cabReturn.isConnected && typeof cabReturn.focus === "function") cabReturn.focus({ preventScroll: true });
    cabReturn = null;
  }
  function renderCabinet() {
    if (!cab) return;
    const old = cab.querySelector(".fx-cab-in"), scroll = old ? old.scrollTop : 0;
    const found = eggsFound(), at = LS.get("eggsAt", {}) || {}, n = found.length, luck = +LS.get("lucky", 0) || 0;
    const items = Object.keys(EGGS).map((id, i) => {
      const g = EGGS[id], on = found.includes(id);
      const when = on && at[id] ? new Date(at[id]).toLocaleDateString("cs-CZ", { day: "numeric", month: "numeric" }) : "";
      return `<li class="${on ? "on" : ""}" style="--i:${i}"><span class="e" aria-hidden="true">${on ? g.e : "❔"}</span><b>${on ? esc(g.name) : "???"}</b>` +
        `<small>${esc(on ? g.how : g.hint)}${when ? ` <i>· ${esc(when)}</i>` : ""}</small></li>`;
    }).join("");
    const nd = nextNameDay();
    cab.innerHTML = `<div class="fx-cab-in">
      <button type="button" class="fx-cab-x" aria-label="Zavřít">×</button>
      <div class="fx-cab-k">Moje Proč · jen pro zvědavce</div>
      <h2 id="fx-cab-t">${n === EGG_N ? "🏆" : "🥚"} Sbírka tajemství</h2>
      <p class="fx-cab-s">Nalezeno <b>${n}</b> z ${EGG_N}${luck ? ` · 🍀 štěstí ${luck}` : ""}${n === EGG_N ? " · pravý kapitán posádky!" : ""}</p>
      <div class="fx-cab-bar"><i style="width:${Math.round(n / EGG_N * 100)}%"></i></div>
      <ul class="fx-cab-g">${items}</ul>
      <div class="fx-cab-f">${found.includes("sound") ? `<button type="button" class="fx-cab-snd" aria-pressed="${soundOn}">${soundOn ? "🔊 Zvuky zapnuté" : "🔇 Zvuky vypnuté"}</button>` : ""}` +
      `${nd ? `<span>📅 Nejbližší svátek v posádce: <b>${esc(nd.name)}</b> – ${esc(ndDate(nd.nx.m, nd.nx.d))} (${inDays(nd.nx.n)})</span>` : ""}</div>
    </div>`;
    const inner = cab.querySelector(".fx-cab-in");
    if (inner) inner.scrollTop = scroll;
  }
  function trapFocus(e) {
    const f = [...cab.querySelectorAll("button")];
    if (!f.length) return;
    const i = f.indexOf(document.activeElement), last = f.length - 1;
    if (i === -1) { e.preventDefault(); f[0].focus(); }
    else if (e.shiftKey && i === 0) { e.preventDefault(); f[last].focus(); }
    else if (!e.shiftKey && i === last) { e.preventDefault(); f[0].focus(); }
  }

  /* ---------- input ---------- */
  let planeClicks = [], isleTaps = [], logoClicks = 0, lpTimer = 0, lpFired = false;
  document.addEventListener("click", e => {
    unlockAudio();
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (cab) {
      if (t === cab || t.closest(".fx-cab-x")) closeCabinet();
      else if (t.closest(".fx-cab-snd")) setSound(!soundOn);
      return;
    }
    let el;
    if ((el = t.closest(".fx-eggs"))) { openCabinet(); return; }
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
      sfx("coin");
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
      sfx("rustle");
      egg("coconut");
      return;
    }
    if ((el = t.closest(".quest>.fx-moon"))) { howl(el); return; }
    if ((el = t.closest(".fx-nd"))) { // inside a clickable row: don't open the sheet
      e.stopPropagation();
      e.preventDefault();
      bouquet(el);
      return;
    }
    if ((el = t.closest(".done-badge"))) { // the badge sits in a clickable row too
      e.stopPropagation();
      e.preventDefault();
      const [x, y] = center(el);
      confetti(x, y, 50, .8);
      sfx("pop");
      egg("badge");
      return;
    }
    if ((el = t.closest(".fx-crew-h"))) { wave(); return; }
    if ((el = t.closest(".fx-shell"))) { seaShell(el); return; }
    if ((el = t.closest(".logo"))) {
      if (lpFired) { lpFired = false; return; } // that was a long press
      restart(el, "fx-hop");
      sfx("pop");
      if (++logoClicks % 7 === 0) why();
      return;
    }
    if (!RM && e.detail && !t.closest(".fx-fly")) sparks(e.clientX, e.clientY, 7, { max: 2.6, g: .03 });
  }, true);

  // holding the logo turns the sounds on or off
  document.addEventListener("pointerdown", e => {
    unlockAudio();
    clearTimeout(lpTimer);
    const l = e.target instanceof Element && e.target.closest(".logo");
    if (!l || e.button > 0) return;
    lpFired = false;
    lpTimer = later(() => {
      lpFired = true;
      restart(l, "fx-hop");
      setSound(!soundOn);
      try { if (navigator.vibrate) navigator.vibrate(15); } catch (er) { /* no haptics */ }
    }, 650);
  }, true);
  ["pointerup", "pointercancel"].forEach(ev => document.addEventListener(ev, () => { clearTimeout(lpTimer); unlockAudio(); }, true));
  document.addEventListener("contextmenu", e => { if (e.target instanceof Element && e.target.closest(".logo")) e.preventDefault(); });

  // a trail of sparkles behind the mouse in the mission card, gently tilting cards and a sky that follows the mouse
  let lastSpark = 0, tiltEl = null;
  const resetTilt = () => { if (tiltEl) { tiltEl.style.removeProperty("--rx"); tiltEl.style.removeProperty("--ry"); tiltEl = null; } };
  if (FINE && !RM) {
    document.addEventListener("pointermove", e => {
      px = e.clientX / (W || 1) * 2 - 1;
      py = e.clientY / (H || 1) * 2 - 1;
      if (!pxRaf) pxRaf = requestAnimationFrame(parallax);
      if (cab) return;
      const t = e.target instanceof Element ? e.target : null;
      const now = performance.now();
      if (t && t.closest(".quest") && now - lastSpark > 45) {
        lastSpark = now;
        spawn({ x: e.clientX + rand(-4, 4), y: e.clientY + rand(-4, 4), vx: rand(-.5, .5), vy: rand(-1, -.2), g: .02, life: rand(25, 45), size: rand(.8, 1.8), color: Math.random() < .5 ? GOLD : ACC });
      }
      const c = t && t.closest(".cards>.card, .qstats>div");
      if (c !== tiltEl) { resetTilt(); tiltEl = c; }
      if (!c) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty("--rx", ((.5 - y) * 7).toFixed(2) + "deg");
      c.style.setProperty("--ry", ((x - .5) * 9).toFixed(2) + "deg");
      c.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      c.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    }, { passive: true });
    document.addEventListener("pointerout", e => { // the mouse left the window
      if (e.relatedTarget) return;
      resetTilt();
      px = py = 0;
      if (!pxRaf) pxRaf = requestAnimationFrame(parallax);
    }, { passive: true });
    addEventListener("blur", resetTilt);
  }

  // secret words, the crew's names and the Konami code
  const KONAMI = "arrowup,arrowup,arrowdown,arrowdown,arrowleft,arrowright,arrowleft,arrowright,b,a";
  let keys = [], typed = "";
  document.addEventListener("keydown", e => {
    unlockAudio();
    if (cab) {
      if (e.key === "Escape") { e.preventDefault(); closeCabinet(); }
      else if (e.key === "Tab") trapFocus(e);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable]")) return;
    const k = (e.key || "").toLowerCase();
    keys = keys.concat(k).slice(-10);
    if (keys.join() === KONAMI) { keys = []; vacation(); return; }
    if (k.length !== 1) return;
    typed = (typed + norm(k)).slice(-12);
    const hit = w => typed.endsWith(w) && ((typed = ""), true);
    if (hit("aloha")) vacation();
    else if (hit("letime") || hit("ostrov")) testFlight();
    else if (hit("proc")) why();
    else if (hit("bj")) coinRain();
    else if (hit("zvuk")) setSound(!soundOn);
    else if (hit("tajemstvi") || hit("sbirka")) openCabinet();
    else {
      const c = crewNames.find(n => typed.endsWith(n.key));
      if (c) { typed = ""; greet(c); }
    }
  });

  /* ---------- things that fly by now and then ---------- */
  const OWL = { kind: "bird", e: "🦉", w: 2, msg: "🦉 Sova chycena – moudrost +1!" };
  const SLEIGH = { kind: "banner", e: "🦌🦌🛷", rtl: true, w: 3, texts: ["Veselé Vánoce, posádko! 🎄", "Ho ho ho! Ostrov čeká 🎅"], msg: "🎅 Ho ho ho! Santa nadělil štěstí.", sound: "jingle" };
  const NY_PLANE = { kind: "banner", e: "✈️", rot: 45, w: 3, texts: ["Šťastný nový rok! 🥂", "Letos letíme na ostrov! 🏝️"] };
  const CUPID = { kind: "banner", e: "💘", w: 3, texts: ["Máme rádi naši posádku 💘", "Láska je… splněný cíl 💘"], msg: "💘 Amorův šíp zachycen! Šťastného Valentýna." };
  const CHICK = { kind: "walker", e: "🐣", w: 3, msg: "🐣 Kuřátko chyceno! Veselé Velikonoce.", rain: ["🥚", "🐣", "🌷", "🐰"] };
  const PUMPKIN = { kind: "walker", e: "🎃", w: 3, msg: "🎃 Bubu! Dýně chycena.", rain: ["🎃", "🦇", "👻"] };
  function bannerTexts() { // a mix of evergreen, time-of-week and live numbers
    const t = new Date(), wd = t.getDay(), h = t.getHours(), last = window.__ttLast || {};
    const list = ["Ostrov čeká! 🏝️", "Každý úkol se počítá!", "Aloha, posádko! 🌺", "Bal plavky! 🩱", "Ještě kousek! 💪", "Kapitán vzkazuje: makáme! 👨‍✈️"];
    if (wd === 1) list.push("Nový týden, nové úkoly! 💪");
    if (wd === 5) list.push("Pátek! Ještě jeden úkol a víkend 🍹");
    if (wd === 0 || wd === 6) list.push("Víkend? Ostrov počká… 😉");
    if (h >= 5 && h < 10) list.push("Dobré ráno, posádko! ☕");
    if (h >= 18 && h < 23) list.push("Dobrý večer, posádko! 🌙");
    const p = last.teamPct || 0;
    if (p > 0 && p < 100) list.push(`Už máme ${p} % cesty! ✈️`);
    if (last.pool && last.pool.goal && last.pool.sum < last.pool.goal) list.push(`Do rozpočtu chybí ${fmt(last.pool.goal - last.pool.sum)} ${last.pool.unit} 💰`);
    const done = document.querySelectorAll("tr.row-done").length;
    if (done) list.push(`${done} z ${crewRows().length} má sbaleno 🧳`);
    return list;
  }
  function flyerList() {
    const night = isNight(), s = season();
    const list = [
      { kind: "banner", e: "✈️", rot: 45, w: 3, texts: bannerTexts() },
      { kind: "bird", e: "🦜", w: night ? 1 : 2, msg: "🦜 Papoušek chycen!" },
      night ? { kind: "bird", e: "🦇", w: 1, msg: "🦇 Netopýr chycen! Ve tmě najde cestu i k ostrovu." } : { kind: "bird", e: "🦋", w: 1, msg: "🦋 Motýl chycen!" },
      { kind: "balloon", e: "🎈", w: 1, msg: "🎈 Prask! Balónek splnil přání." },
      { kind: "walker", e: "🦀", w: 1, msg: "🦀 Krab chycen! Štípl, ale štěstí nechal." }
    ];
    list.push(night ? OWL : { kind: "bird", e: "🕊️", w: 1, msg: "🕊️ Holubice chycena – nese štěstí!" });
    if (s.xmas) list.push(SLEIGH);
    if (s.newyear) list.push(NY_PLANE);
    if (s.valentine) list.push(CUPID);
    if (s.easter) list.push(CHICK);
    if (s.halloween) list.push(PUMPKIN);
    return list;
  }
  function firstSpecial() { // the first visitor of a session is seasonal
    const s = season();
    return s.newyear ? NY_PLANE : s.xmas ? SLEIGH : s.valentine ? CUPID : s.easter ? CHICK : s.halloween ? PUMPKIN : owlHour() ? OWL : null;
  }
  function weighted(list) {
    let r = Math.random() * list.reduce((s, f) => s + f.w, 0);
    return list.find(f => (r -= f.w) < 0) || list[0];
  }
  function flyby(f) {
    if (RM || document.hidden || !document.querySelector(".quest")) return false;
    f = f || weighted(flyerList());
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
      sfx(f.sound || "pop");
      if (!f.msg) { floatText(x, y, "Vzkaz doručen! 📨"); egg("catch"); return; }
      confetti(x, y, 40, .8);
      if (f.rain) rain(f.rain, 2500);
      const n = (+LS.get("lucky", 0) || 0) + 1;
      LS.set("lucky", n);
      say(`${f.msg} Tvoje štěstí: ${n} 🍀`);
      egg("catch");
    });
    return true;
  }
  let flights = 0;
  (function schedule() {
    later(() => {
      const special = nextSpecial || (flights === 0 ? firstSpecial() : null);
      if (flyby(special || undefined)) {
        flights++;
        if (special && special === nextSpecial) nextSpecial = null;
      }
      schedule();
    }, flights === 0 ? rand(9000, 14000) : rand(35000, 75000));
  })();

  // shooting stars at night, fireworks now and then once the whole mission is done
  const meteor = () => spawn({ kind: "meteor", x: rand(W * .35, W * .95), y: rand(10, H * .3), vx: -rand(7, 10), vy: rand(2.5, 4), drag: 1, life: 40, size: 1.6, color: "#ffffff" });
  let today = dateKey();
  setInterval(() => {
    if (dateKey() !== today) { today = dateKey(); initAmbient(); } // a page left open over midnight
    if (RM || document.hidden) return;
    if (isNight() && Math.random() < .45) meteor();
    if (won && Math.random() < .6) fireworks(2);
  }, 12000);

  document.addEventListener("tt:render", e => onRender(e.detail));
  if (window.__ttLast) onRender(window.__ttLast);

  /* ---------- little extras ---------- */
  function crewNameDayList() {
    return crewNameDays().sort((a, b) => (a.nx ? a.nx.n : 999) - (b.nx ? b.nx.n : 999))
      .map(c => c.nx ? `${c.name}: ${ndDate(c.nx.m, c.nx.d)} (${inDays(c.nx.n)})` : `${c.name}: v kalendáři není`).join("\n");
  }
  window.mojeProc = Object.freeze({ // a tiny console API for the curious
    ohnostroj: () => fireworks(MOBILE ? 4 : 7),
    konfety: party,
    aloha: vacation,
    zkusebniLet: testFlight,
    prelet: () => flyby(),
    meteor,
    vlna: wave,
    sbirka: openCabinet,
    zvuk: on => setSound(on == null ? !soundOn : on),
    svatky: crewNameDayList,
    tajemstvi: () => { const f = eggsFound(); return `${f.length}/${EGG_N}` + (f.length ? ": " + f.map(k => EGGS[k].name).join(", ") : ""); },
    reset: () => { ["eggs", "eggsAt", "lucky", "hint"].forEach(k => LS.del(k)); updateChip(); if (cab) renderCabinet(); return "Sbírka je prázdná – hledej znovu!"; }
  });
  const title = document.title;
  document.addEventListener("visibilitychange", () => { document.title = document.hidden ? "🏝️ Ostrov čeká…" : title; });
  try {
    console.log("%c🌴 Ahoj, zvědavče!", "font:700 20px system-ui,sans-serif;color:#ffd23f");
    console.log(`%cMoje Proč skrývá ${EGG_N} tajemství.\n• klikej na to, co se hýbe nebo svítí (i v noci)\n• chytej, co proletí kolem\n• zkus napsat pár slov (třeba „aloha“) nebo jméno někoho z posádky\n• staré dobré kódy z her fungují taky ⬆⬆⬇⬇\n• pro vývojáře: mojeProc.sbirka(), mojeProc.zvuk(), mojeProc.svatky(), mojeProc.ohnostroj()`,
      "font:13px/1.6 system-ui,sans-serif;color:#cfd8d3");
  } catch (e) { /* no console */ }
})();
