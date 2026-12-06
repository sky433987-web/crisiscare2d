/* CrisisCare 2D: js/cpr.js
 * T1  MINIGAMES.cpr : มินิเกม "CPR ตามจังหวะ" แตะกลางหน้าอก 30 ครั้ง
 *                     ความแม่น = % ของช่วงห่างระหว่างการกดที่อยู่ใน 0.50-0.60 วินาที (100-120 ครั้ง/นาที)
 *     window.CCBeat : เมโทรนอม Web Audio แบบ look-ahead scheduler (js/sos.js ใช้ร่วม)
 * T1b window.CCPillow: โหมด "ใช้หมอนจริง" (DeviceMotion) อยู่ในบล็อกแยกด้านล่าง ลบทั้งบล็อกได้โดยเกมไม่พัง
 * ข้อความการแพทย์มาจาก docs/research-real-cases.md หัวข้อ B2 เท่านั้น
 * ทดสอบเดี่ยว: index.html?cprtest (โหมดสอน) หรือ index.html?cprtest=hard (ไม่มีตัวช่วย)
 */
(function () {
'use strict';
// vibrate only after the user has tapped the page (Chrome blocks it before and logs an error each time)
const buzz = p => { try { const ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(p) } catch (e) {} };
const clamp = (a, b, v) => Math.max(a, Math.min(b, v));

/* ======================================================================
 * CCBeat: metronome
 * - Audio clicks are scheduled ahead on the AudioContext clock (lookahead 120 ms, scheduler tick 25 ms).
 *   Beat k is always at t0 + k*period (no accumulated error), so drift is far below 50 ms per minute.
 * - Before audio is unlocked (no user gesture yet) the same scheduler runs on performance.now(),
 *   so the visual beat still works; it switches to the audio clock once the context is running.
 * - start(bpm, onBeat(i, when), opts?) opts: {vibrate:true, gain:1, screen:<owner screen name>}
 * - Stops on: stop(), fade() end, document hidden, pagehide, CC 'screen' change away from the owner screen.
 * - Holds a Screen Wake Lock while running (when the browser supports it).
 * ==================================================================== */
try {
  if (window.CCBeat && typeof window.CCBeat.stop === 'function') { try { window.CCBeat.stop() } catch (e) {} }
  const AC = window.AudioContext || window.webkitAudioContext, AHEAD = 0.12, TICK = 25;
  let ctx = null, bus = null, timer = 0, t0 = 0, per = 60 / 110, n = 0, cb = null, onAudio = false, run = false,
      vibOn = true, owner = null, tos = [], fadeT = 0, lock = null, lockReq = false;
  const pnow = () => performance.now() / 1000;
  const clk = () => onAudio ? ctx.currentTime : pnow();
  function getCtx() { if (!ctx && AC) { try { ctx = new AC() } catch (e) { ctx = null } } return ctx }
  // Call from a user gesture (pointerdown/click): resumes audio (iOS needs this inside the gesture).
  function unlock() {
    const c = getCtx(); if (!c) return;
    try { if (c.state !== 'running') { const p = c.resume(); if (p && p.catch) p.catch(() => {}) } } catch (e) {}
    try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0) } catch (e) {}
  }
  function click(t) {
    try {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(1046, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.06);
    } catch (e) {}
  }
  function sched() {
    if (!run) return;
    // switch clocks without moving the beat grid
    if (!onAudio && ctx && bus && ctx.state === 'running') { t0 = ctx.currentTime + (t0 - pnow()); onAudio = true }
    else if (onAudio && ctx.state !== 'running') { t0 = pnow() + (t0 - ctx.currentTime); onAudio = false }
    const t = clk(); let next = t0 + n * per;
    if (next < t - 0.2) { n += Math.ceil((t - next) / per); next = t0 + n * per }   // timer was throttled: skip, never burst
    while (next < t + AHEAD) {
      if (onAudio) click(next);
      const i = n, when = next;
      const id = setTimeout(() => {
        tos = tos.filter(x => x !== id); if (!run) return;
        if (vibOn) buzz(30);
        try { cb && cb(i, when) } catch (e) { console.warn('CCBeat onBeat', e) }
      }, Math.max(0, (when - t) * 1000));
      tos.push(id); n++; next = t0 + n * per;
    }
  }
  async function wake() {
    if (lock || lockReq || !navigator.wakeLock) return;
    lockReq = true;
    try {
      const l = await navigator.wakeLock.request('screen');
      if (!run || lock) { l.release().catch(() => {}); return }
      lock = l; l.addEventListener('release', () => { if (lock === l) lock = null });
    } catch (e) {} finally { lockReq = false }
  }
  function unwake() { const l = lock; lock = null; if (l) { try { l.release().catch(() => {}) } catch (e) {} } }
  function start(bpm, onBeat, opts) {
    stop(); opts = opts || {};
    per = 60 / clamp(30, 240, +bpm || 110); cb = typeof onBeat === 'function' ? onBeat : null; vibOn = opts.vibrate !== false;
    owner = ('screen' in opts) ? opts.screen : ((typeof S !== 'undefined' && S) ? S.screen : null);
    const c = getCtx(); unlock(); bus = null;
    if (c) { try { bus = c.createGain(); bus.gain.value = opts.gain == null ? 1 : opts.gain; bus.connect(c.destination) } catch (e) { bus = null } }
    onAudio = !!(c && bus && c.state === 'running'); n = 0; t0 = clk() + 0.05; run = true;
    timer = setInterval(sched, TICK); sched(); wake();
    return true;
  }
  function stop() {
    const was = run; run = false; clearInterval(timer); timer = 0; tos.forEach(clearTimeout); tos = []; clearTimeout(fadeT);
    if (bus) { try { bus.disconnect() } catch (e) {} bus = null }   // also silences clicks already queued ahead
    onAudio = false; cb = null; unwake();
    return was;
  }
  // Fade the sound to silence over `sec` seconds, then stop.
  function fade(sec) {
    if (!run) return; sec = +sec || 2;
    if (bus && ctx) { try { const t = ctx.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + sec) } catch (e) {} }
    clearTimeout(fadeT); fadeT = setTimeout(stop, sec * 1000);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() });
  addEventListener('pagehide', () => stop());
  if (typeof CC !== 'undefined' && CC && CC.on) CC.on('screen', e => { if (run && (owner == null || !e || e.name !== owner)) stop() });
  window.CCBeat = {
    start, stop, fade, unlock,
    get running() { return run },
    get bpm() { return Math.round(60 / per) },
    get audible() { return onAudio }
  };
} catch (e) { console.warn('cpr.js CCBeat', e) }

/* ======================================================================
 * T1b CCPillow: "ใช้หมอนจริง" (rhythm only, never depth). Self-contained: delete this whole block to cut the feature;
 * the minigame only shows its toggle when window.CCPillow exists.
 * start({onPress(tMs), onStatus('cal'|'ready', calCount), onFail('nosensor'|'denied')}) MUST be called inside a tap handler
 * (iOS asks for DeviceMotion permission and only allows that from a user gesture).
 * Signal: |accelerationIncludingGravity| -> low-pass 6 Hz -> high-pass 0.8 Hz -> positive peaks (bottom of each press),
 * 250 ms refractory. The first 5 presses calibrate the threshold (0.45 x median peak) and are not scored.
 * ==================================================================== */
try {
  const DM = window.DeviceMotionEvent;
  function detector() {
    const FH = 0.8, FL = 6, REF = 250, CALN = 5;
    let lt = null, lpf = 0, hp = 0, thr = 1.2, last = -1e9, inP = false, pT = 0, pMax = 0, quiet = 0; const cal = [];
    return {
      get calibrated() { return cal.length >= CALN }, get calCount() { return Math.min(cal.length, CALN) }, get thr() { return thr },
      // t: ms, m: acceleration magnitude (m/s²). Returns {t (onset ms), amp, cal} when a press ends, else null.
      feed(t, m) {
        if (lt === null) { lt = t; lpf = m; quiet = t; return null }
        const dt = clamp(0.001, 0.2, (t - lt) / 1000); lt = t;
        const al = dt / (1 / (2 * Math.PI * FL) + dt), l = lpf + al * (m - lpf);
        const RC = 1 / (2 * Math.PI * FH), ah = RC / (RC + dt); hp = ah * (hp + l - lpf); lpf = l;
        // during calibration, lower the bar slowly if nothing crosses it (soft pillows give small peaks)
        if (cal.length < CALN && t - quiet > 3000) { thr = Math.max(0.35, thr * 0.7); quiet = t }
        if (!inP) { if (hp > thr && t - last >= REF) { inP = true; pT = t; pMax = hp } return null }
        if (hp > pMax) pMax = hp;
        if (hp > thr * 0.5 && t - pT < 180) return null;
        inP = false; last = pT; quiet = t;
        if (cal.length < CALN) {
          cal.push(pMax);
          if (cal.length === CALN) { const s = cal.slice().sort((a, b) => a - b); thr = clamp(0.35, 4, s[2] * 0.45) }
          return { t: pT, amp: pMax, cal: true };
        }
        return { t: pT, amp: pMax, cal: false };
      }
    };
  }
  let on = false, det = null, h = null, o = {}, seen = 0, chk = 0;
  function supported() { return !!DM && ('ondevicemotion' in window) }
  function onMotion(e) {
    if (!on) return;
    const g = e.accelerationIncludingGravity, a = e.acceleration; let m = null;
    if (g && g.x != null && g.y != null && g.z != null) m = Math.hypot(g.x, g.y, g.z);
    else if (a && a.z != null) m = a.z;   // phone flat on the pillow: z is vertical
    if (m == null || !isFinite(m)) return;
    seen++;
    const t = (e.timeStamp && e.timeStamp < 1e12) ? e.timeStamp : performance.now();
    const r = det.feed(t, m); if (!r) return;
    if (r.cal) { o.onStatus && o.onStatus(det.calibrated ? 'ready' : 'cal', det.calCount) }
    else { o.onPress && o.onPress(r.t) }
  }
  function stop() { on = false; clearTimeout(chk); if (h) removeEventListener('devicemotion', h); h = null; det = null }
  function fail(why) { const f = o.onFail; stop(); try { f && f(why) } catch (e) {} }
  function start(opts) {
    stop(); o = opts || {};
    if (!supported()) { fail('nosensor'); return }
    const go = () => {
      det = detector(); seen = 0; on = true; h = onMotion; addEventListener('devicemotion', h);
      chk = setTimeout(() => { if (on && seen < 5) fail('nosensor') }, 1500);
      o.onStatus && o.onStatus('cal', 0);
    };
    if (typeof DM.requestPermission === 'function') {   // iOS 13+: must run inside the user gesture
      let p; try { p = DM.requestPermission() } catch (e) { fail('denied'); return }
      Promise.resolve(p).then(r => { if (r === 'granted') go(); else fail('denied') }, () => fail('denied'));
    } else go();
  }
  window.CCPillow = { supported, start, stop, get active() { return on }, _detector: detector };
} catch (e) { console.warn('cpr.js CCPillow', e) }

/* ======================================================================
 * MINIGAMES.cpr
 * ==================================================================== */
try {
  const W = 40, H = 36, LO = 0.5, HI = 0.6, FADE = 2.4;
  const CHEST = { x: 9, y: 11, w: 22, h: 18 };            // valid tap zone (grid); at scale ≥7 it is ≥154×126 px
  const TGT = { x: 20, y: 22 };                            // lower half of the sternum
  // ข้อความการแพทย์: research-real-cases.md B2 (✔ St John: 100-120/นาที, ลึก 5-6 ซม., ส้นมือกลางอก, ให้อกคืนตัว,
  // กดอย่างเดียวถ้าไม่เคยฝึก, สลับคนทุก 1-2 นาที, หยุดเมื่อทีมแพทย์รับช่วง)
  // TODO-VERIFY: ความลึกเด็ก/ทารกยังเป็น ? ในเอกสารวิจัย จึงระบุว่าเป็นค่าของผู้ใหญ่
  const REAL = 'ชีวิตจริง (ผู้ใหญ่): กดลึก 5-6 ซม. กดต่อเนื่องไม่ใช่แค่ 30 ครั้ง จนทีมแพทย์มาถึง';
  const CASE = {
    id: 'x_cpr', kind: 'cpr', who: 'ผู้ป่วย', s: 'หมดสติ ไม่หายใจ เริ่มกดหน้าอกทันที', n: 30,
    st: ['ปลุกเรียก ตบไหล่ ถ้าไม่ตอบสนอง และไม่หายใจหรือหายใจเฮือก ให้เริ่ม CPR ทันที',
      'โทร 1669 และให้คนอื่นไปเอาเครื่อง AED',
      'ผู้ใหญ่: วางส้นมือกลางหน้าอก แขนตรง กดลึก 5-6 ซม. 100-120 ครั้งต่อนาที ปล่อยให้อกคืนตัวทุกครั้ง',
      // TODO-VERIFY: ขั้น AED (เปิดเครื่อง ทำตามเสียงเครื่อง) มีระดับ ~ ในเอกสารวิจัย B2 (Red Cross/AAP จากผลค้นหา)
      'กดต่อเนื่องจนทีมแพทย์มาถึง ถ้ามี AED ให้เปิดเครื่องแล้วทำตามเสียงเครื่อง'],
    tip: 'ถ้าไม่เคยฝึกเป่าปาก ให้กดหน้าอกอย่างเดียวต่อเนื่อง ถ้ามีคนช่วยให้สลับคนกดทุก 1-2 นาที'
  };
  const T = {   // coach lines (guided mode teaches while playing; no tutorial screen)
    intro: 'แตะ<b>กลางหน้าอก</b>ตรงกรอบเหลือง ตามจังหวะไฟกะพริบและเสียง',
    introHard: 'กด<b>กลางหน้าอก</b> 30 ครั้ง ให้ได้ 100-120 ครั้งต่อนาที',
    first: 'ดีมาก! กดต่อเนื่องตามจังหวะ ไม่ต้องหยุด',
    slow: '<b>ช้าไป</b> กดให้เร็วขึ้นอีกนิด',
    fast: '<b>เร็วไป</b> ปล่อยให้อกคืนตัวก่อนกดครั้งต่อไป',
    ok: '<b>พอดี!</b> 100-120 ครั้งต่อนาที รักษาจังหวะนี้ไว้',
    fade: 'เยี่ยม! เสียงช่วยจะค่อยๆ เงียบลง ลองรักษาจังหวะเอง',
    ten: 'อีก 10 ครั้ง! ชีวิตจริงถ้ามีคนช่วย ให้สลับคนกดทุก 1-2 นาที',
    head: '⚠ ตรงนั้นคือศีรษะ เลื่อนลงมา<b>กลางหน้าอก</b>',
    neck: '⚠ ตรงนั้นคือคอ เลื่อนลงมา<b>กลางหน้าอก</b>',
    belly: '⚠ ตรงนั้นคือท้อง เลื่อนขึ้นมา<b>กลางหน้าอก</b>',
    side: '⚠ กดตรง<b>กลางหน้าอก</b> ไม่ใช่ด้านข้าง',
    floor: '⚠ กดบนตัวผู้ป่วย ตรง<b>กลางหน้าอก</b>',
    pilTap: 'โหมดหมอนเปิดอยู่ กดหมอน หรือแตะ "กลับไปแตะจอ"'
  };
  const PIL = {
    label: 'วัดจังหวะเท่านั้น ไม่วัดความลึก',
    cal: k => `วางมือถือบนหมอน แล้วกดหมอนข้างๆ 5 ครั้งเพื่อปรับเครื่อง (${k}/5)`,
    ready: 'พร้อมแล้ว! กดหมอนตามจังหวะ · วัดจังหวะเท่านั้น ไม่วัดความลึก',
    off: 'ใช้แตะจอแทน (เครื่องนี้วัดการกดหมอนไม่ได้)'
  };
  const C = {
    ol: '#0b1220', sk: '#D6C3B0', skd: '#b9a493', sh: '#f59e0b', shd: '#d97706', shl: '#fbbf24', hair: '#1e293b',
    fl: '#334155', fll: '#2b3748', pant: '#475569', pantd: '#334155', belt: '#78350f', hs: '#fcd9b6', hsd: '#e8b48a',
    teal: '#0D9488', red: '#E11D48', yel: '#fde047', yeld: '#a16207'
  };

  function css() {
    if (document.getElementById('cpr-css')) return;
    const s = document.createElement('style'); s.id = 'cpr-css';
    s.textContent = `
.cpr{user-select:none;-webkit-user-select:none}
.cpr-top{display:flex;align-items:center;gap:8px;margin:0 4px}
.cpr-dot{width:14px;height:14px;flex:none;background:#F59E0B;opacity:0;outline:2px solid #0b1220}
.cpr-meter{flex:1;display:flex;gap:3px;outline:3px solid #475569;padding:3px;background:#0b1220}
.cpr-meter b{flex:1;text-align:center;font-size:13px;line-height:28px;color:#64748b;background:#0f172a;font-weight:700}
.cpr-meter b.on[data-z=slow]{background:#F59E0B;color:#020617}
.cpr-meter b.on[data-z=ok]{background:#10B981;color:#020617}
.cpr-meter b.on[data-z=fast]{background:#E11D48;color:#fff}
.cpr-cnt{font-size:12px;flex:none;min-width:62px;text-align:right;color:#e2e8f0}
.cpr-sub{display:flex;justify-content:space-between;gap:8px;font-size:12px;color:#94a3b8;margin:6px 4px 4px;min-height:17px}
.cpr-prog{display:flex;gap:2px;outline:2px solid #475569;padding:2px;margin:2px 4px 12px}
.cpr-prog i{flex:1;height:8px;background:#0b1220}
.cpr-prog i.on{background:#10B981}
.cpr-cv{display:flex;justify-content:center;background:#334155;margin-bottom:18px}
.cpr-cv canvas{display:block;touch-action:none;-webkit-touch-callout:none;cursor:pointer;outline:none}
.cpr-real{font-size:13px;color:#fcd34d;margin:0 4px 8px;line-height:1.35}
.cpr-pil{display:flex;align-items:center;gap:10px;margin:4px 4px 0}
.cpr-pil button{min-height:48px;padding:0 12px;font-size:13px;background:#334155;color:#e2e8f0;flex:none;border:0}
.cpr-pil button.on{background:#0D9488;color:#020617}
.cpr-pil span{font-size:12px;color:#94a3b8;line-height:1.3}
@media (prefers-reduced-motion:reduce){.cpr-dot{transition:none}}`;
    document.head.appendChild(s);
  }

  let M = null;     // the mounted game (one at a time)
  let ghostCv = null;
  const q = id => document.getElementById(id);

  function mount(el, c, api) {
    unmount(); css();
    c = c || CASE; api = api || {};
    const N = +c.n || 30, guided = !!api.guided;
    const pil = !!window.CCPillow && window.CCPillow.supported() && !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);
    el.innerHTML = `<div class="cpr" id="cprw">
<div class="cpr-top"><span class="cpr-dot" id="cprDot"${guided ? '' : ' style="display:none"'}></span>
<div class="cpr-meter" id="cprM"><b data-z="slow">ช้าไป</b><b data-z="ok">พอดี</b><b data-z="fast">เร็วไป</b></div>
<div class="cpr-cnt pf"><span id="cprN">0</span>/${N}</div></div>
<div class="cpr-sub"><span id="cprR"></span><span id="cprA"></span></div>
<div class="cpr-prog" id="cprP">${'<i></i>'.repeat(10)}</div>
<div class="cpr-cv px" style="--b:#020617"><canvas id="cprC" width="${W}" height="${H}" tabindex="0" aria-label="หน้าอกผู้ป่วย แตะเพื่อกด"></canvas></div>
<p class="cpr-real">${REAL}</p>
${pil ? `<div class="cpr-pil"><button class="px pbtn" id="cprPil" type="button">ใช้หมอนจริง</button><span id="cprPs">${PIL.label}</span></div>` : ''}
</div>`;
    const cv = q('cprC');
    M = {
      el, c, api, N, guided, cv, x: cv.getContext('2d'), alive: true, count: 0, iv: [], good: 0, streak: 0, last: 0, lastAny: -1e9,
      zone: null, rate: 0, hand: null, pressing: false, flash: -1e9, faded: !guided, fadeAt: 0, hold: 0, done: false, sent: false,
      pillow: false, raf: 0, to: [], restore: 0, ls: []
    };
    M.x.imageSmoothingEnabled = false;
    const m = M, L = (t, ty, f, o) => { t.addEventListener(ty, f, o); m.ls.push([t, ty, f, o]) };
    L(cv, 'pointerdown', onDown);
    L(cv, 'pointerup', onUp); L(cv, 'pointercancel', onUp); L(cv, 'pointerleave', onUp);
    L(cv, 'contextmenu', e => e.preventDefault());
    L(cv, 'keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tapAt({ x: TGT.x, y: TGT.y }, e.timeStamp) } });
    L(cv, 'keyup', onUp);
    L(window, 'resize', size);
    L(document, 'visibilitychange', () => { if (document.hidden && M) { M.last = 0; M.pressing = false } });
    const pb = q('cprPil'); if (pb) L(pb, 'click', togglePillow);
    say(guided ? T.intro : T.introHard, 0);
    upd(); size(); requestAnimationFrame(size);
    if (guided) startBeat();
    loop();
  }

  function unmount() {
    if (!M) return;
    const m = M; M = null; m.alive = false;
    cancelAnimationFrame(m.raf); m.to.forEach(clearTimeout); clearTimeout(m.restore);
    m.ls.forEach(([t, ty, f, o]) => { try { t.removeEventListener(ty, f, o) } catch (e) {} });
    try { window.CCBeat && window.CCBeat.stop() } catch (e) {}
    try { window.CCPillow && window.CCPillow.stop() } catch (e) {}
  }

  function startBeat() {
    if (!M || !window.CCBeat) return;
    window.CCBeat.start(110, () => { if (M) M.flash = performance.now() }, { vibrate: false });
  }

  function size() {
    const m = M; if (!m || !m.cv.isConnected) return;
    const wrap = m.cv.parentElement, w = (wrap && wrap.clientWidth) || 320;
    const kw = Math.floor(w / W);
    // fit the phone height when possible, but never below scale 7 so the chest target stays ≥120 px
    const r = m.el.getBoundingClientRect(), other = Math.max(0, m.el.scrollHeight - m.cv.offsetHeight);
    const kh = Math.floor((window.innerHeight - Math.max(0, r.top) - other - 16) / H);
    const k = Math.max(1, Math.min(8, kw, Math.max(7, kh)));
    m.cv.style.width = W * k + 'px'; m.cv.style.height = H * k + 'px';
  }

  function say(html, holdMs) {
    const m = M; if (!m) return;
    try { m.api.coach && m.api.coach(html) } catch (e) {}
    m.hold = performance.now() + (holdMs || 0);
  }

  function upd() {
    const m = M; if (!m) return;
    const n = q('cprN'); if (n) n.textContent = m.count;
    document.querySelectorAll('#cprM b').forEach(b => b.classList.toggle('on', b.dataset.z === m.zone));
    const r = q('cprR'); if (r) r.textContent = m.rate ? `${m.rate} ครั้ง/นาที` : (m.pillow ? 'กดหมอนตามจังหวะ' : 'แตะกลางหน้าอก');
    const k = m.iv.length, a = q('cprA'); if (a) a.textContent = k >= 3 ? `แม่น ${Math.round(m.good / k * 100)}%` : '';
    const segs = document.querySelectorAll('#cprP i'), on = Math.floor(m.count / m.N * segs.length);
    segs.forEach((s, i) => s.classList.toggle('on', i < on));
  }

  function gridAt(e) {
    const b = M.cv.getBoundingClientRect();
    return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H };
  }
  function zoneOf(p) {
    const x = p.x, y = p.y;
    if (x >= CHEST.x && x < CHEST.x + CHEST.w && y >= CHEST.y && y < CHEST.y + CHEST.h) return 'chest';
    if (y < 8 && x >= 14 && x < 26) return 'head';
    if (y < CHEST.y && x >= 12 && x < 28) return 'neck';
    if (y >= CHEST.y + CHEST.h && x >= 5 && x < 35) return 'belly';
    if (y >= 10 && x >= 1 && x < 39) return 'side';
    return 'floor';
  }

  function onDown(e) {
    if (!M) return;
    e.preventDefault();
    try { window.CCBeat && window.CCBeat.unlock() } catch (_) {}
    try { M.cv.focus({ preventScroll: true }) } catch (_) {}
    tapAt(gridAt(e), e.timeStamp);
  }
  function onUp() { if (M) M.pressing = false }

  function tapAt(p, ts) {
    const m = M; if (!m || m.done) return;
    if (m.api.locked && m.api.locked()) { m.last = 0; return }
    const now = performance.now(), t = (ts && ts < 1e12) ? ts : now;
    if (m.pillow) { say(T.pilTap, 1500); return }
    const z = zoneOf(p);
    m.hand = { x: Math.round(clamp(4, W - 5, p.x)), y: Math.round(clamp(3, H - 2, p.y)), ok: z === 'chest', t: now };
    m.pressing = true;
    if (z !== 'chest') { warn(z); return }
    if (m.guided && !m.faded && window.CCBeat && !window.CCBeat.running) startBeat();
    press(t);
  }

  function warn(z) {
    const m = M; say(T[z] || T.floor, 1600); buzz([20, 40, 20]);
    if (!m.guided) { clearTimeout(m.restore); m.restore = setTimeout(() => { if (M === m && !m.done) say(T.introHard, 0) }, 2400) }
  }

  // One compression at time t (ms, performance.now clock). Shared by screen taps and the pillow sensor.
  function press(t) {
    const m = M; if (!m || m.done) return false;
    if (t - m.lastAny < 100) return false;          // two fingers landing together = one press
    m.lastAny = t; m.count++;
    let z = 'first';
    if (m.last) {
      const d = (t - m.last) / 1000; m.iv.push(d);
      z = d < LO ? 'fast' : d > HI ? 'slow' : 'ok'; m.zone = z; m.rate = Math.round(60 / d);
      if (z === 'ok') { m.good++; m.streak++ } else m.streak = 0;
    }
    m.last = t; buzz(12);
    try { m.api.step && m.count % 10 === 0 && m.count < m.N && m.api.step() } catch (e) {}
    upd(); teach(z);
    if (m.guided && !m.faded && m.good >= 10) fadeGuide();
    if (m.count >= m.N) finish();
    return true;
  }

  function teach(z) {
    const m = M; if (!m.guided || m.count >= m.N) return;
    const now = performance.now(), beat = !m.faded;
    if (m.count === 1) return say(T.first, 1400);
    if (m.count === m.N - 10) return say(T.ten, 2600);
    if (now < m.hold) return;
    if (z === 'slow') say(T.slow + (beat ? ' ตามเสียง' : ''), 1100);
    else if (z === 'fast') say(T.fast, 1100);
    else if (z === 'ok' && m.streak === 3) say(T.ok, 1600);
  }

  function fadeGuide() {
    const m = M; m.faded = true; m.fadeAt = performance.now();
    try { window.CCBeat && window.CCBeat.fade(FADE) } catch (e) {}
    say(T.fade, 2600);
  }

  function finish() {
    const m = M; m.done = true; m.pressing = false;
    const k = m.iv.length, acc = k ? Math.round(m.good / k * 100) : 0, stars = acc >= 80 ? 3 : acc >= 60 ? 2 : 1;
    const mean = k ? m.iv.reduce((a, b) => a + b, 0) / k : 0, avg = mean ? Math.round(60 / mean) : 0;
    try { window.CCBeat && window.CCBeat.stop() } catch (e) {}
    if (m.pillow) pillowOff('');
    say(`<span style="color:#6ee7b7">✔ ครบ ${m.N} ครั้ง แม่น ${acc}%</span><br>ชีวิตจริงกดต่อเนื่องจนทีมแพทย์มาถึง`, 9e9);
    m.result = { stars, acc, note: `จังหวะเฉลี่ย ${avg} ครั้ง/นาที` };
    m.to.push(setTimeout(() => {
      if (!m.alive || m.sent) return; m.sent = true;
      try { m.api.done && m.api.done(m.result) } catch (e) { console.warn('cpr done', e) }
    }, 700));
  }

  /* ---- pillow toggle (only wiring; the sensor code lives in CCPillow above) ---- */
  function pilStatus(txt) { const s = q('cprPs'); if (s) s.textContent = txt }
  function togglePillow() {
    const m = M; if (!m || m.done || !window.CCPillow) return;
    if (m.pillow) { pillowOff(PIL.label); return }
    m.pillow = true; m.last = 0; m.zone = null; m.rate = 0;
    const b = q('cprPil'); if (b) { b.classList.add('on'); b.textContent = 'กลับไปแตะจอ' }
    upd();
    window.CCPillow.start({   // called inside the click: iOS permission prompt is allowed here
      onStatus: (st, k) => {
        if (M !== m) return;
        pilStatus(st === 'ready' ? PIL.ready : PIL.cal(k));
        m.hand = { x: TGT.x, y: TGT.y, ok: true, t: performance.now() };   // show calibration presses too
      },
      onPress: t => { if (M !== m || !m.pillow) return; m.hand = { x: TGT.x, y: TGT.y, ok: true, t: performance.now() }; if (m.guided && !m.faded && window.CCBeat && !window.CCBeat.running) startBeat(); press(t) },
      onFail: () => { if (M === m) pillowOff(PIL.off) }   // quiet fallback to tap mode
    });
  }
  function pillowOff(txt) {
    const m = M; if (!m) return;
    try { window.CCPillow && window.CCPillow.stop() } catch (e) {}
    m.pillow = false; m.last = 0;
    const b = q('cprPil'); if (b) { b.classList.remove('on'); b.textContent = 'ใช้หมอนจริง' }
    if (txt) pilStatus(txt);
    upd();
  }

  /* ---- drawing (40×36 pixel grid, patient seen from above, head at the top) ---- */
  function loop() {
    const m = M; if (!m || !m.alive) return;
    if (!m.cv.isConnected) { unmount(); return }   // main re-rendered without unmount(): clean up anyway
    draw(m); m.raf = requestAnimationFrame(loop);
  }

  function handsOn(R, hx, hy) {
    R(hx - 4, hy + 4, 4, H, C.ol); R(hx - 3, hy + 4, 2, H, C.teal); R(hx + 1, hy + 4, 4, H, C.ol); R(hx + 2, hy + 4, 2, H, C.teal);
    R(hx - 3, hy + 4, 2, 1, C.hs); R(hx + 2, hy + 4, 2, 1, C.hs);
    R(hx - 4, hy - 3, 9, 7, C.ol); R(hx - 3, hy - 2, 7, 5, C.hs); R(hx - 3, hy - 2, 7, 1, '#fde7cf'); R(hx - 3, hy + 1, 7, 1, C.hsd); R(hx, hy - 2, 1, 3, C.hsd);
  }

  function draw(m) {
    const x = m.x, now = performance.now();
    const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h) }, P = (a, b, c) => R(a, b, 1, 1, c);
    x.globalAlpha = 1;
    // floor
    R(0, 0, W, H, C.fl); for (let i = 9; i < W; i += 10) R(i, 0, 1, H, C.fll); for (let j = 4; j < H; j += 10) R(0, j, W, 1, C.fll);
    // arms along the sides
    [[1, 2], [34, 35]].forEach(([o, f]) => { R(o, 11, 5, 25, C.ol); R(f, 12, 3, 24, C.sk); R(f, 12, 3, 5, C.sh); R(f, 16, 3, 1, C.shd); R(f + (o < 20 ? 2 : 0), 17, 1, 19, C.skd) });
    // torso, belt, trousers
    R(5, 10, 30, 26, C.ol); R(6, 11, 28, 21, C.sh); P(5, 10, C.fl); P(34, 10, C.fl);
    R(6, 11, 28, 1, C.shl); R(6, 31, 28, 1, C.shd); R(20, 14, 1, 17, C.shd); [16, 21, 26].forEach(y => P(20, y, '#fef3c7'));
    R(6, 32, 28, 1, C.belt); R(19, 32, 2, 1, C.yel); R(6, 33, 28, 3, C.pant); R(20, 33, 1, 3, C.pantd);
    // neck + collar
    R(17, 8, 1, 3, C.ol); R(22, 8, 1, 3, C.ol); R(18, 8, 4, 4, C.sk); R(19, 12, 2, 1, C.sk); P(18, 12, C.shd); P(21, 12, C.shd); R(19, 13, 2, 1, C.shd);
    // head (unconscious: eyes closed, pale)
    R(15, 0, 10, 8, C.ol); R(16, 1, 8, 6, C.sk); R(16, 1, 8, 2, C.hair); P(16, 3, C.hair); P(23, 3, C.hair);
    R(17, 4, 2, 1, '#8a7a6e'); R(21, 4, 2, 1, '#8a7a6e'); R(19, 6, 2, 1, '#9b7f86');
    const hv = m.hand && (m.pressing || now - m.hand.t < 160);
    // compression: the chest dips under the hands
    if (hv && m.hand.ok) {
      const hx = m.hand.x, hy = m.hand.y;
      x.save(); x.beginPath(); x.rect(6, 11, 28, 21); x.clip();
      R(hx - 6, hy - 3, 13, 8, C.shd); R(hx - 5, hy - 4, 11, 10, C.shd); R(hx - 4, hy - 3, 9, 7, '#c2410c');
      x.restore();
    }
    // guided: pulsing target on the lower sternum + ghost hands before the first press, fading out after 10 good presses
    const ga = !m.guided ? 0 : !m.faded ? 1 : clamp(0, 1, 1 - (now - m.fadeAt) / (FADE * 1000));
    const on = now - m.flash < 140;
    if (ga > 0 && !m.done) {
      x.globalAlpha = ga; const c = on ? C.yel : C.yeld, tx = TGT.x - 4, ty = TGT.y - 4;
      R(tx, ty, 8, 1, c); R(tx, ty + 7, 8, 1, c); R(tx, ty, 1, 8, c); R(tx + 7, ty, 1, 8, c);
      x.globalAlpha = 1;
      if (m.count === 0 && !hv) {
        if (!ghostCv) { ghostCv = document.createElement('canvas'); ghostCv.width = W; ghostCv.height = H }
        const g = ghostCv.getContext('2d'); g.clearRect(0, 0, W, H);
        handsOn((a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h) }, TGT.x, TGT.y + (on ? 1 : 0));
        x.globalAlpha = 0.55 * ga; x.drawImage(ghostCv, 0, 0); x.globalAlpha = 1;
      }
    }
    const dot = q('cprDot'); if (dot) dot.style.opacity = ga > 0 ? String((on ? 1 : 0.15) * ga) : '0';
    // rescuer's hands (teal sleeves from the bottom of the frame)
    if (hv) {
      const hx = m.hand.x, hy = m.hand.y + (m.hand.ok ? 1 : 0);
      handsOn(R, hx, hy);
      if (!m.hand.ok) for (let i = -3; i <= 3; i++) { P(hx + i, hy + i, C.red); P(hx + i, hy - i, C.red) }
    }
  }

  const reg = (typeof MINIGAMES !== 'undefined' && MINIGAMES) ? MINIGAMES : (window.MINIGAMES = window.MINIGAMES || {});
  reg.cpr = { timed: false, mount, unmount };

  // Add the case only when main has the minigame seam (otherwise main could not play it).
  if (typeof MINIGAMES !== 'undefined' && typeof CASES !== 'undefined' && CASES && CASES[1] &&
      !CASES.some(l => l && l.some && l.some(x => x && x.id === 'x_cpr'))) CASES[1].push(CASE);

  /* ---- self-test: index.html?cprtest  (?cprtest=hard for unguided) ---- */
  if (/[?&]cprtest/.test(location.search)) {
    const run = () => {
      if (document.getElementById('cprtest')) return;
      const ov = document.createElement('div'); ov.id = 'cprtest';
      ov.style.cssText = 'position:fixed;inset:0;z-index:55;background:#0F172A;overflow-y:auto;color:#e2e8f0';
      const btn = (a, t, bg, fg) => `<button class="px pbtn" type="button" data-t="${a}" style="background:${bg};color:${fg};min-height:48px;padding:0 12px;font-size:13px;border:0">${t}</button>`;
      ov.innerHTML = `<div style="max-width:448px;margin:0 auto;padding:12px 16px 40px">
<section class="px" style="background:#1E293B;--b:#0D9488;padding:8px 10px;margin:4px 4px 18px">
<div class="pf" style="font-size:11px;color:#F59E0B;margin-bottom:6px">CPR SELF-TEST · <span id="cprtMode"></span></div>
<div style="font-size:12px;color:#94a3b8" id="cprtS"></div>
<div id="cprtCoach" style="color:#99f6e4;font-weight:600;font-size:14px;line-height:1.35;min-height:2.7em;margin-top:4px"></div></section>
<div id="cprtMg"></div>
<div id="cprtOut" class="pf" style="font-size:11px;color:#6ee7b7;min-height:18px;margin:10px 4px"></div>
<div style="display:flex;gap:10px;flex-wrap:wrap">${btn('g', 'โหมดสอน', '#10B981', '#020617')}${btn('h', 'ไม่มีตัวช่วย', '#F59E0B', '#020617')}${btn('x', 'ออก (unmount)', '#475569', '#fff')}</div></div>`;
      document.body.appendChild(ov);
      const log = (...a) => console.log('[cprtest]', ...a);
      const cs = (typeof caseById === 'function' && caseById('x_cpr')) || CASE;
      const TT = window.__cprtest = { results: [], case: cs };
      TT.mount = g => {
        unmount();
        q('cprtMode').textContent = g ? 'GUIDED' : 'HARD'; q('cprtS').textContent = cs.s; q('cprtOut').textContent = '';
        const api = {
          guided: g, locked: () => false,
          coach: h => { q('cprtCoach').innerHTML = h; log('coach:', h.replace(/<[^>]+>/g, '')) },
          step: () => log('step'),
          mistake: (t, k) => log('mistake (should never happen):', k, t),
          done: r => { TT.results.push(r); TT.last = r; log('done', JSON.stringify(r)); q('cprtOut').textContent = `DONE ${'★'.repeat(r.stars)} acc ${r.acc}% · ${r.note || ''}` }
        };
        TT.api = api; reg.cpr.mount(q('cprtMg'), cs, api);
      };
      TT.unmount = () => { unmount(); q('cprtOut').textContent = 'unmounted · CCBeat.running=' + !!(window.CCBeat && window.CCBeat.running) };
      TT.state = () => M && { count: M.count, good: M.good, zone: M.zone, rate: M.rate, faded: M.faded, pillow: M.pillow, iv: M.iv.map(d => Math.round(d * 1000)) };
      // deterministic: fresh mount, n presses on the sternum at exact `bpm` timestamps (± jitter ms), same code path as a tap
      TT.sim = (bpm, n, jitter, guided) => {
        TT.mount(guided !== false); const per = 60000 / bpm, t0 = performance.now();
        for (let i = 0; i < n; i++) tapAt({ x: TGT.x, y: TGT.y }, t0 + i * per + (jitter ? (Math.random() * 2 - 1) * jitter : 0));
        const s = TT.state(), meter = [...document.querySelectorAll('#cprM b.on')].map(b => b.textContent);
        return { result: M && M.result, meter, rateText: (q('cprR') || {}).textContent, state: s };
      };
      // tap the canvas at grid point (gx,gy) with a real PointerEvent
      TT.tapAt = (gx, gy) => {
        const cv = q('cprC'); if (!cv) return false; const b = cv.getBoundingClientRect();
        const o = { clientX: b.left + (gx + 0.5) / W * b.width, clientY: b.top + (gy + 0.5) / H * b.height, bubbles: true, pointerId: 1, isPrimary: true, pointerType: 'touch' };
        cv.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => cv.dispatchEvent(new PointerEvent('pointerup', o)), 60);
        return true;
      };
      // n taps on the sternum at `bpm`, scheduled on absolute times (no drift); resolves with api.done result
      TT.run = (bpm, n, gx, gy) => new Promise(res => {
        const per = 60000 / bpm, t0 = performance.now() + 50, before = TT.results.length; let i = 0;
        const step = () => {
          if (i >= n) { setTimeout(() => res(TT.results.length > before ? TT.last : null), 900); return }
          TT.tapAt(gx == null ? TGT.x : gx, gy == null ? TGT.y : gy); i++;
          setTimeout(step, Math.max(0, t0 + i * per - performance.now()));
        };
        setTimeout(step, 50);
      });
      ov.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t; if (a === 'x') TT.unmount(); else TT.mount(a === 'g') });
      TT.mount(!/cprtest=hard/.test(location.search));
      log('ready: __cprtest.run(110,30) · __cprtest.run(80,5) · __cprtest.tapAt(20,32) · __cprtest.unmount()');
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else setTimeout(run, 0);
  }
} catch (e) { console.warn('cpr.js MINIGAMES.cpr', e) }
})();
