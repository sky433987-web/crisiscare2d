/* CrisisCare 2D: js/sos.js — โหมดเหตุฉุกเฉินจริง (SCREENS.sos)
 * - ไม่มีจับเวลา ไม่มีคะแนน ไม่มี fetch/XHR ใช้งานออฟไลน์ได้ (ไม่โหลดอะไรเพิ่ม ภาพทั้งหมดเป็น sprite ในไฟล์นี้)
 * - พิกัด GPS แสดงเป็นตัวอักษรบนจอเท่านั้น ไม่เก็บ ไม่ส่งไปไหน
 * - ขั้นตอนตามอาการ = caseById(id).st ของ main; ข้อความ CPR และสิ่งที่ต้องบอก 1669 = docs/research-real-cases.md หัวข้อ B2, B7
 * - เมโทรนอมใช้ window.CCBeat จาก js/cpr.js (ถ้าไม่มี หน้าจังหวะ CPR ยังแสดงข้อความได้)
 */
(function () {
'use strict';
try {
  if (typeof SCREENS === 'undefined' || !SCREENS) { console.warn('sos.js: SCREENS missing'); return }

  /* ---------- 12×12 pixel icons ---------- */
  const IP = { w: '#f8fafc', r: '#E11D48', R: '#9f1239', g: '#94a3b8', d: '#475569', k: '#1e293b', y: '#fde047', o: '#fb923c', b: '#38bdf8', c: '#0369a1', t: '#14b8a6', s: '#fcd9b6' };
  const spr = (rows, sc) => {
    if (typeof sprite === 'function') return sprite(rows, sc, IP);
    let r = ''; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (IP[ch]) r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${IP[ch]}"/>` }));
    return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" width="${rows[0].length * sc}" height="${rows.length * sc}" shape-rendering="crispEdges">${r}</svg>`;
  };
  const I = {
    bleed: ['.....R......', '.....rR.....', '....rrrR....', '....rrrR....', '...rrrrrR...', '..rrrrrrrR..', '..rwrrrrrR..', '.rwwrrrrrrR.', '.rwrrrrrrrR.', '.rrrrrrrrRR.', '..rrrrrrRR..', '...RRRRRR...'],
    flat: ['............', '..rr....rr..', '.rrrr..rrrr.', 'rrwrrrrrrrrr', 'rwrrrrrrrrrr', 'rrrrrrrrrrrr', 'wwwwwwwwwwww', '.rrrrrrrrrR.', '..rrrrrrrR..', '...rrrrrR...', '....rrRR....', '.....RR.....'],
    cpr: ['.y........y.', 'y.rr....rr.y', '.rrrr..rrrr.', 'rrwrrrrrrrrr', 'rwrrrrrrrrrr', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr', '.rrrrrrrrrR.', '..rrrrrrrR..', 'y..rrrrrR..y', '.y..rrRR..y.', '.....RR.....'],
    heart: ['............', '..rr....rr..', '.rrrr..rrrr.', 'rrwrrrrrrrrr', 'rwrrrrrrrrrr', 'rrrrrrrrrrrr', 'rrrrrrrrrrrr', '.rrrrrrrrrR.', '..rrrrrrrR..', '...rrrrrR...', '....rrRR....', '.....RR.....'],
    recov: ['............', '...b.b......', '..b.b.......', '............', '.kkk........', 'ksssk.......', 'ksssktttt...', '.kkkttttttdd', '....ttttdddd', '.......dd.dd', 'gggggggggggg', '............'],
    burn: ['.....r......', '.....rr.....', '....rrr..r..', '....rorr.rr.', '...rroorrrr.', '..rrooyorrr.', '.rrooyyoorr.', '.rooyyyyorr.', '.rooyyyyoor.', '.rrooyyoorr.', '..rrooooorr.', '...rrrrrr...'],
    smoke: ['............', '.......dd...', '......dggd..', '...dd.dgwd..', '..dgwddggwd.', '..dggggggggd', '.dgggggggggd', '.dggwgggggd.', '..ddgggggdd.', '....dddd....', '.....dd.....', '....dd......'],
    cold: ['.....b......', '...b.b.b....', '....bbb.....', '.bbbbwbbbb..', '....bbb.....', '...b.b.b....', '.....b......', '............', '.ww...ww...w', 'wbbw.wbbw.wb', 'bbbbbbbbbbbb', 'cccccccccccc'],
    elec: ['......kkkk..', '.....kyyyk..', '....kyyyk...', '...kyyyk....', '..kyyyykkkk.', '..kyyyyyyyk.', '..kkkkyyyk..', '.....kyyk...', '....kyyk....', '...kyyk.....', '...kyk......', '...kk.......'],
    talk: ['............', '.wwwwwwwwww.', 'wwwwwwwwwwww', 'wwkkwkkwkkww', 'wwwwwwwwwwww', 'wwkkkkkkkwww', 'wwwwwwwwwwww', '.wwwwwwwwww.', '..www.......', '..ww........', '..w.........', '............'],
    phone: ['.ww.........', 'wwww........', 'wwww........', 'www.........', '.ww.........', '.www........', '..www.......', '...www..ww..', '....wwwwwww.', '.....wwwwww.', '.......wwww.', '............']
  };
  I.cprW = I.cpr.map(r => r.replace(/r/g, 'w').replace(/R/g, 'g'));   // white heart for use on red buttons
  // อาการ → เคสของ main (ขั้นตอน = caseById(id).st); เคสที่ยังไม่มี (เช่น f_elec) จะถูกซ่อน
  const SYM = [
    { id: 'q_bleed', n: 'เลือดออกมาก', ic: I.bleed },
    { id: 'q_unresp', n: 'หมดสติไม่หายใจ', ic: I.flat, cpr: true },
    { id: 'f_recov', n: 'หมดสติแต่หายใจ', ic: I.recov },
    { id: 'w_burn', n: 'ไฟลวก', ic: I.burn },
    { id: 'w_smoke', n: 'สำลักควัน', ic: I.smoke },
    { id: 'f_hypo', n: 'ตัวเย็น/แช่น้ำนาน', ic: I.cold },
    { id: 'f_elec', n: 'ไฟดูด', ic: I.elec }
  ];
  const getCase = id => { try { return typeof caseById === 'function' ? caseById(id) : null } catch (e) { return null } };
  const symOf = id => SYM.find(s => s.id === id);
  const q = id => document.getElementById(id);

  /* ---------- styles (own classes, so the screen still looks right if the Tailwind CDN is unavailable offline) ---------- */
  function css() {
    if (q('sos-css')) return;
    const st = document.createElement('style'); st.id = 'sos-css';
    st.textContent = `
.sos-bar{position:fixed;left:0;right:0;top:0;z-index:45;background:#0F172A;padding:calc(env(safe-area-inset-top,0px) + 8px) 0 10px;box-shadow:0 3px 0 #020617}
.sos-in{max-width:448px;margin:0 auto;padding:0 16px}
.sos-call{display:flex;align-items:center;justify-content:center;gap:12px;min-height:68px;background:#E11D48;color:#fff;font-weight:700;font-size:26px;text-decoration:none;--b:#9f1239;margin:4px 4px 18px}
.sos-call:active{transform:translateY(4px)}
.sos-ban{background:#F59E0B;color:#020617;font-size:13px;font-weight:700;text-align:center;padding:6px 8px;line-height:1.35;margin:0 4px}
.sos-sp{height:150px}
.sos-head{display:flex;align-items:center;gap:12px;margin:0 0 20px}
.sos-h{font-weight:700;font-size:18px;line-height:1.25;display:flex;align-items:center;gap:8px;min-width:0}
.sos-back{background:#475569;color:#fff;min-height:48px;padding:0 14px;font-size:14px;flex:none;border:0}
.sos-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 8px;margin-bottom:22px}
.sos-tile{background:#334155;color:#e2e8f0;min-height:120px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px 6px;font-size:16px;font-weight:700;line-height:1.2;text-align:center;border:0}
.sos-t-cpr{background:#9f1239;color:#fff}
.sos-t-call{background:#F59E0B;color:#020617}
.sos-lbl{font-size:13px;color:#94a3b8;margin:0 4px 12px}
.sos-card{background:#1E293B;padding:16px;margin-bottom:26px}
.sos-k{font-size:12px;color:#F59E0B}
.sos-pips{display:flex;gap:8px;margin:12px 0 16px}
.sos-pips i{width:24px;height:8px;background:#0b1220;outline:2px solid #475569}
.sos-pips i.on{background:#10B981}
.sos-big{font-size:24px;font-weight:700;line-height:1.45;min-height:5.8em;color:#f8fafc}
.sos-tip{font-size:13px;color:#99f6e4;margin-top:12px;line-height:1.45}
.sos-nav{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:24px}
.sos-nav button{min-height:56px;font-size:16px;border:0}
.sos-prev{background:#475569;color:#fff}.sos-prev:disabled{opacity:.35}
.sos-next{background:#10B981;color:#020617}
.sos-wide{display:flex;align-items:center;justify-content:center;gap:10px;min-height:56px;font-size:16px;border:0;width:calc(100% - 8px);margin-bottom:24px;text-decoration:none}
.sos-hotb{background:#E11D48;color:#fff}
.sos-grey{background:#475569;color:#fff}
.sos-sub{font-size:14px;color:#fda4af;margin:0 4px 14px;line-height:1.4}
.sos-cprbox{background:#1E293B;text-align:center;padding:18px 8px 14px;margin-bottom:24px}
.sos-heart{display:inline-block;transition:transform .07s}
.sos-heart.on{transform:scale(1.15);filter:brightness(1.3)}
.sos-cnt{font-size:32px;color:#f8fafc;margin-top:12px}
.sos-bpm{font-size:13px;color:#94a3b8;margin-top:10px}
.sos-xl{font-size:26px;font-weight:700;text-align:center;line-height:1.3;margin:0 0 10px;color:#fde047}
.sos-ul{font-size:15px;line-height:1.5;padding-left:22px;list-style:disc;margin:0 4px 24px;color:#e2e8f0}
.sos-ul li{margin-bottom:6px}
.sos-ol{font-size:17px;line-height:1.5;padding-left:24px;list-style:decimal;color:#f8fafc}
.sos-ol li{margin-bottom:10px}
.sos-ol b{color:#fde047}
.sos-gps{margin:0 4px 10px;min-height:20px}
.sos-gps-ok{background:#064e3b;border:2px solid #10B981;padding:12px}
.sos-k2{font-size:13px;color:#6ee7b7;margin-bottom:6px}
.sos-ll{font-size:22px;font-weight:700;line-height:1.4;font-variant-numeric:tabular-nums;user-select:text;-webkit-user-select:text;color:#f8fafc}
.sos-acc{font-size:15px;color:#d1fae5;margin-top:4px}
.sos-warn{font-size:18px;font-weight:700;color:#fde047;line-height:1.4}
.sos-wait{font-size:15px;color:#94a3b8}
.sos-note{font-size:12px;color:#94a3b8;margin:0 4px 20px;line-height:1.4}
@media (prefers-reduced-motion:reduce){.sos-heart{transition:none}.sos-heart.on{transform:none}}`;
    document.head.appendChild(st);
  }

  /* ---------- state + views (views swap inside #sosv; main only renders the shell) ---------- */
  const V = { view: 'home', sym: null, i: 0, gps: 0, active: false, beatWanted: false, n: 0 };
  const head = (back, label, title) => `<div class="sos-head"><button class="px pbtn sos-back" type="button" data-a="${back}">◀ ${label}</button><div class="sos-h">${title}</div></div>`;
  const tile = (a, ic, label, cls, id) => `<button class="px pbtn sos-tile ${cls || ''}" type="button" data-a="${a}"${id ? ` data-id="${id}"` : ''}>${spr(ic, 5)}<span>${label}</span></button>`;

  function vHome() {
    return head('menu', 'เมนู', 'ช่วยเหลือระหว่างรอทีมแพทย์') +
      `<div class="sos-grid">${tile('cpr', I.cpr, 'จังหวะกด CPR', 'sos-t-cpr')}${tile('script', I.talk, 'บอก 1669 ว่า…', 'sos-t-call')}</div>
<p class="sos-lbl">เลือกอาการที่เห็น</p>
<div class="sos-grid">${SYM.filter(s => getCase(s.id)).map(s => tile('sym', s.ic, s.n, '', s.id)).join('')}</div>`;
  }

  function vSteps() {
    const s = symOf(V.sym), c = getCase(V.sym);
    if (!s || !c || !Array.isArray(c.st) || !c.st.length) { V.view = 'home'; return vHome() }
    const n = c.st.length, i = Math.max(0, Math.min(n - 1, V.i)), last = i === n - 1;
    const cpr = s.cpr || c.st.some(t => /CPR|กดหน้าอก/.test(t));
    return head('home', 'กลับ', spr(s.ic, 3) + `<span>${s.n}</span>`) +
      `<section class="px sos-card" style="--b:#10B981">
<div class="sos-k pf">ขั้นที่ ${i + 1}/${n}</div>
<div class="sos-pips">${c.st.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
<p class="sos-big">${c.st[i]}</p>${last && c.tip ? `<p class="sos-tip">${c.tip}</p>` : ''}</section>
<div class="sos-nav"><button class="px pbtn sos-prev" type="button" data-a="prev"${i === 0 ? ' disabled' : ''}>◀ ก่อนหน้า</button><button class="px pbtn sos-next" type="button" data-a="next">${last ? 'กลับหน้าแรก' : 'ถัดไป ▶'}</button></div>
${cpr ? `<button class="px pbtn sos-wide sos-hotb" type="button" data-a="cpr">${spr(I.cprW, 3)}เปิดจังหวะกด CPR</button>` : ''}`;
  }

  // research B2 (✔ St John): ไม่ตอบสนอง+ไม่หายใจ/หายใจเฮือก, 100-120/นาที, ลึก 5-6 ซม., ส้นมือกลางอก แขนตรง,
  // ให้อกคืนตัว, ให้คนอื่นไปเอา AED, กดอย่างเดียวถ้าไม่เคยฝึก, สลับคนทุก 1-2 นาที, กดจนทีมแพทย์รับช่วง
  // TODO-VERIFY: บรรทัด AED (เปิดเครื่อง ทำตามเสียงเครื่อง) ระดับ ~ ในเอกสารวิจัย B2
  function vCpr() {
    return head('home', 'กลับ', 'จังหวะกด CPR') +
      `<p class="sos-sub">ใช้เมื่อผู้ป่วยหมดสติ และไม่หายใจหรือหายใจเฮือก</p>
<section class="px sos-cprbox" style="--b:#E11D48"><div class="sos-heart" id="sosHeart">${spr(I.heart, 11)}</div>
<div class="pf sos-cnt" id="sosCnt">${V.n}</div><div class="sos-bpm">กดตามเสียง 110 ครั้ง/นาที</div></section>
<p class="sos-xl">ผู้ใหญ่: กดลึก 5-6 ซม.</p><p class="sos-xl" style="margin-bottom:8px">อย่าหยุดจนทีมมาถึง</p><p class="sos-sub" style="margin-bottom:22px">หยุดได้เมื่อผู้ป่วยหายใจปกติ หรือเครื่อง AED บอกให้หยุด · เด็ก/ทารก: ทำตามคำแนะนำผู้รับสาย 1669</p>
<button class="px pbtn sos-wide sos-grey" type="button" data-a="beat" id="sosBeat">${beatLabel()}</button>
<ul class="sos-ul"><li>วางส้นมือกลางหน้าอก มืออีกข้างวางซ้อน แขนตรง</li><li>ปล่อยให้อกคืนตัวทุกครั้งที่กด</li><li>ให้คนอื่นโทร 1669 และไปเอาเครื่อง AED</li><li>ไม่เคยฝึกเป่าปาก: กดอย่างเดียวต่อเนื่อง</li><li>มีคนช่วย: สลับคนกดทุก 1-2 นาที</li>
<li>มีเครื่อง AED: เปิดเครื่องแล้วทำตามเสียงเครื่อง</li></ul>`;
  }

  // research B7 (~ สื่อรายงานคำแนะนำ สพฉ.): สถานที่+จุดสังเกต, เกิดอะไร/อาการ, จำนวนผู้บาดเจ็บ, ชื่อ+เบอร์โทรกลับ, อยู่บนสาย
  // TODO-VERIFY: ทั้งรายการเป็นระดับ ~ และ "อย่าวางสายจนเจ้าหน้าที่บอก" ระดับ ? (หลักสากล ไม่พบเป็นคำแนะนำ สพฉ.)
  // TODO-VERIFY: "ถ้าโทร 1669 ไม่ติด โทร 191" ตามข้อเสนอในเอกสารวิจัย B7 (สถานะการควบรวม 1669/191 ยังยืนยันไม่ได้)
  function vScript() {
    return head('home', 'กลับ', 'บอก 1669 ว่า…') +
      `<section class="px sos-card" style="--b:#F59E0B"><ol class="sos-ol">
<li><b>ที่ไหน</b> + จุดสังเกต (ถนน ซอย ตึก ชั้น)</li>
<li><b>อาการ</b> รู้สึกตัวไหม หายใจไหม เลือดออกมากไหม</li>
<li><b>กี่คน</b> ที่บาดเจ็บ</li>
<li><b>ชื่อ และเบอร์ติดต่อกลับ</b></li>
<li><b>อย่าวางสาย</b>จนเจ้าหน้าที่บอก ทำตามคำแนะนำ</li></ol></section>
<button class="px pbtn sos-wide" type="button" data-a="gps" style="background:#38bdf8;color:#020617">📍 หาพิกัดของฉัน</button>
<div class="sos-gps" id="sosGps" aria-live="polite"></div>
<p class="sos-note">พิกัดแสดงบนเครื่องนี้เท่านั้น ไม่ถูกส่งไปไหน</p>
<a class="px pbtn sos-wide sos-grey" href="tel:191">ถ้าโทร 1669 ไม่ติด โทร 191</a>`;
  }

  const VIEWS = { home: vHome, steps: vSteps, cpr: vCpr, script: vScript };
  const view = () => (VIEWS[V.view] || vHome)();

  function shell() {
    return `<div id="sosroot" class="sos">
<div class="sos-bar" id="sosBar"><div class="sos-in">
<a class="px sos-call" href="tel:1669" aria-label="โทร 1669">${spr(I.phone, 3)}<span>โทร 1669</span></a>
<div class="sos-ban">โหมดนี้ช่วยระหว่างรอ ไม่ใช่การแทนการโทร 1669</div></div></div>
<div class="sos-sp" id="sosSp"></div>
<div id="sosv">${view()}</div></div>`;
  }

  function show(v) {
    if (v !== 'cpr') { V.beatWanted = false; beatOff() }
    V.view = v; const box = q('sosv'); if (!box) return;
    box.innerHTML = view(); try { window.scrollTo(0, 0) } catch (e) {}
    if (V.view === 'cpr') { V.beatWanted = true; beatOn() }
  }

  /* ---------- CPR beat (CCBeat from js/cpr.js) ---------- */
  const beatLabel = () => (window.CCBeat && window.CCBeat.running) ? '■ หยุดเสียงจังหวะ' : '▶ เริ่มเสียงจังหวะ';
  function updBeat() { const b = q('sosBeat'); if (b) b.textContent = beatLabel() }
  function beatOn() {
    if (!window.CCBeat) { updBeat(); return }
    window.CCBeat.unlock(); V.n = 0; const c = q('sosCnt'); if (c) c.textContent = '0';
    window.CCBeat.start(110, () => {
      V.n++; const n = q('sosCnt'); if (n) n.textContent = V.n;
      const h = q('sosHeart'); if (h) { h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 130) }
    }, { screen: 'sos' });
    updBeat();
  }
  function beatOff() { try { window.CCBeat && window.CCBeat.stop() } catch (e) {} updBeat() }

  /* ---------- GPS: shown as text to read out; never stored or sent ---------- */
  const noGps = () => `<p class="sos-warn">บอกจุดสังเกตใกล้ตัวแทน</p><p class="sos-note" style="margin:4px 0 0">เช่น ชื่อร้าน ป้ายรถเมล์ ชื่อตึก เลขที่บ้าน</p>`;
  function locate() {
    const box = q('sosGps'); if (!box) return; const tok = ++V.gps;
    const fail = () => { if (tok !== V.gps) return; const b = q('sosGps'); if (b) b.innerHTML = noGps() };
    if (!navigator.geolocation) { fail(); return }
    box.innerHTML = '<p class="sos-wait">กำลังหาพิกัด…</p>';
    try {
      navigator.geolocation.getCurrentPosition(p => {
        if (tok !== V.gps) return; const b = q('sosGps'); if (!b) return;
        const c = p.coords, acc = Math.round(c.accuracy || 0);
        b.innerHTML = `<div class="sos-gps-ok"><div class="sos-k2">อ่านให้เจ้าหน้าที่ฟัง</div>
<div class="sos-ll">ละติจูด ${c.latitude.toFixed(5)}</div><div class="sos-ll">ลองจิจูด ${c.longitude.toFixed(5)}</div>
<div class="sos-acc">แม่นยำประมาณ ± ${acc} เมตร</div>${acc > 100 ? '<p class="sos-warn" style="font-size:15px;margin-top:6px">พิกัดคลาดเคลื่อนมาก บอกจุดสังเกตใกล้ตัวด้วย</p>' : ''}</div>`;
      }, fail, { enableHighAccuracy: true, timeout: 20000, maximumAge: 30000 });
    } catch (e) { fail() }
  }

  /* ---------- keep the screen on while SOS is open ---------- */
  let wl = null, wlReq = false;
  async function wake() {
    if (wl || wlReq || !navigator.wakeLock || document.hidden || !V.active) return;
    wlReq = true;
    try { const l = await navigator.wakeLock.request('screen'); if (!V.active || wl) { l.release().catch(() => {}); return } wl = l; l.addEventListener('release', () => { if (wl === l) wl = null }) }
    catch (e) {} finally { wlReq = false }
  }
  function unwake() { const l = wl; wl = null; if (l) { try { l.release().catch(() => {}) } catch (e) {} } }

  /* ---------- binding + cleanup ---------- */
  function fitSpacer() { const b = q('sosBar'), s = q('sosSp'); if (b && s) s.style.height = (b.offsetHeight + 8) + 'px' }
  function onClick(e) {
    try { window.CCBeat && window.CCBeat.unlock() } catch (_) {}   // any tap re-enables audio (iOS)
    const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
    const a = el.dataset.a;
    if (a === 'menu') { cleanup(); if (typeof go === 'function') go('menu'); return }
    if (a === 'home') return show('home');
    if (a === 'cpr' || a === 'script') return show(a);
    if (a === 'sym') { V.sym = el.dataset.id; V.i = 0; return show('steps') }
    if (a === 'prev') { V.i = Math.max(0, V.i - 1); return show('steps') }
    if (a === 'next') { const c = getCase(V.sym), n = c && c.st ? c.st.length : 0; if (V.i < n - 1) { V.i++; return show('steps') } return show('home') }
    if (a === 'beat') { if (window.CCBeat && window.CCBeat.running) { V.beatWanted = false; beatOff() } else { V.beatWanted = true; beatOn() } return }
    if (a === 'gps') return locate();
  }
  function bind() {
    const root = q('sosroot'); if (!root || root.dataset.bound) return;
    root.dataset.bound = '1'; V.active = true;
    root.addEventListener('click', onClick);
    fitSpacer(); requestAnimationFrame(fitSpacer); wake();
  }
  function cleanup() {
    V.active = false; V.beatWanted = false; beatOff(); unwake();
    V.view = 'home'; V.sym = null; V.i = 0; V.gps++;
  }

  SCREENS.sos = () => { css(); setTimeout(bind, 0); return shell() };
  if (typeof CC !== 'undefined' && CC && CC.on) {
    CC.on('rendered', e => { if (e && e.name === 'sos') bind() });
    CC.on('screen', e => { if (e && e.name !== 'sos' && V.active) cleanup() });
  }
  addEventListener('resize', () => { if (V.active) fitSpacer() });
  document.addEventListener('visibilitychange', () => {
    if (!V.active || document.hidden) { updBeat(); return }   // CCBeat stops itself when hidden
    wake();
    if (V.view === 'cpr' && V.beatWanted && window.CCBeat && !window.CCBeat.running) beatOn(); else updBeat();
  });
} catch (e) { console.warn('sos.js', e) }
})();
