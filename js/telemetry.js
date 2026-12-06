// CrisisCare 2D: telemetry (สถิติการเล่นแบบไม่ระบุตัวตน ส่งไป Google Sheet ผ่าน Apps Script)
// - ฟังอีเวนต์จาก CC (ดู docs/CONTRACT.md): quiz, quiz_done, mistake, case_done, run_done, screen, new_player
// - ไม่ส่งชื่อ ไม่ส่ง GPS ไม่ส่ง user agent ไม่ส่งข้อความอิสระ ส่งเฉพาะฟิลด์ที่ระบุใน F เท่านั้น
// - ไม่มี sheetUrl หรือผู้เล่นปิดสถิติ = ไม่ทำอะไรเลย (ไม่เขียนคิว ไม่ตั้งเวลา ไม่ยิงเน็ต)
// - ?booth=1 เปิดโหมดตู้บูธ (เก็บใน ls 'booth'), ?booth=0 ปิด
// - ทุกอย่างอยู่ใน try/catch: telemetry ห้ามทำให้เกมพัง
(function () {
  // ตัวสำรองที่ปลอดภัย: ถ้าโค้ดด้านล่างพัง main ก็ยังเรียก CCT.* ได้
  var NOOP = { isBooth: function () { return false; }, consentLine: function () { return ''; },
    flush: function () { return Promise.resolve(0); }, optOut: function () { return false; }, on: function () { return false; } };
  try { if (!window.CCT) window.CCT = NOOP; } catch (e) {}

  try {
    var PFX = 'cc2d_';
    // ใช้ ls ของ main ถ้ามี (prefix cc2d_ เหมือนกัน) ไม่งั้นใช้ตัวสำรอง
    var L = (typeof ls !== 'undefined' && ls && typeof ls.get === 'function') ? ls : {
      get: function (k) { try { return JSON.parse(localStorage.getItem(PFX + k)); } catch (e) { return null; } },
      set: function (k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch (e) {} }
    };
    var del = function (k) { try { localStorage.removeItem(PFX + k); } catch (e) {} };

    var CFG = window.CC_CFG || {};
    var URL_ = typeof CFG.sheetUrl === 'string' ? CFG.sheetUrl.trim() : '';
    var HAS_URL = /^https?:\/\/\S+$/.test(URL_);
    var MODE = CFG.consent === 'optin' ? 'optin' : 'optout';
    var clean = function (s, n) { return String(s).replace(/[^\w.:-]/g, '').replace(/^[^A-Za-z0-9]+/, '').slice(0, n || 40); };
    var EVT = clean(CFG.event || '', 32);
    var VER = typeof VERSION !== 'undefined' ? clean(VERSION, 20) : '';

    // ---- โหมดตู้บูธ (ทำงานแม้ไม่มี sheetUrl เพราะเป็นฟีเจอร์ของเกม ไม่ใช่การเก็บข้อมูล)
    try {
      var bq = new URLSearchParams(location.search).get('booth');
      if (bq === '1') L.set('booth', 1); else if (bq === '0') del('booth');
    } catch (e) {}
    var isBooth = function () { return !!L.get('booth'); };

    // ---- ความยินยอม: ls 'optout' = true (ปิด), false (เปิดเองในโหมด optin), null (ค่าเริ่มต้น)
    var on = function () {
      if (!HAS_URL) return false;
      var o = L.get('optout');
      return MODE === 'optin' ? o === false : o !== true;
    };

    // ---- ฟิลด์ที่อนุญาตต่ออีเวนต์ (อย่างอื่นทิ้งหมด)
    var F = {
      quiz: ['kind', 'story', 'qid', 'pick', 'ok'],
      quiz_done: ['kind', 'story', 'score', 'n'],
      mistake: ['story', 'case', 'type', 'key'],
      case_done: ['story', 'case', 'kind', 'stars', 'mistakes', 'ms', 'acc'],
      run_done: ['story', 'stars', 'ms', 'pct'],
      screen: ['name'],
      new_player: []
    };
    var NUM = { pick: 1, score: 1, n: 1, stars: 1, mistakes: 1, ms: 1, acc: 1, pct: 1 };
    var val = function (k, v) {
      if (v == null) return undefined;
      if (k === 'ok') return v ? 1 : 0;
      if (NUM[k]) {
        v = Number(v);
        if (!isFinite(v)) return undefined;
        if (k === 'ms') return Math.max(0, Math.min(864e5, Math.round(v)));
        return Math.round(Math.max(-1e6, Math.min(1e6, v)) * 10) / 10;
      }
      if (typeof v === 'number') return isFinite(v) ? Math.round(v) : undefined; // เช่น qid เป็นเลข
      if (typeof v !== 'string') return undefined;
      return clean(v, 40) || undefined; // id สั้นๆ เท่านั้น ตัดช่องว่าง/ภาษาไทย/ข้อความอิสระทิ้ง
    };

    // ---- id สุ่ม (ไม่ผูกกับตัวบุคคล)
    var rid = function (n) {
      var a = 'abcdefghijklmnopqrstuvwxyz0123456789', s = '', i;
      try { var u = new Uint8Array(n); crypto.getRandomValues(u); for (i = 0; i < n; i++) s += a[u[i] % 36]; }
      catch (e) { s = ''; for (i = 0; i < n; i++) s += a[Math.random() * 36 | 0]; }
      return s;
    };
    var getPid = function () {
      var p = L.get('pid');
      if (typeof p !== 'string' || !/^[a-z0-9]{6,32}$/.test(p)) { p = rid(12); L.set('pid', p); }
      return p;
    };
    var SID = null;
    var getSid = function () {
      if (SID) return SID;
      try { SID = sessionStorage.getItem(PFX + 'sid'); } catch (e) {}
      if (!SID || !/^[a-z0-9]{4,32}$/.test(SID)) newSid();
      return SID;
    };
    var newSid = function () { SID = rid(8); try { sessionStorage.setItem(PFX + 'sid', SID); } catch (e) {} };

    // ---- คิว (ls 'tq', สูงสุด 500 รายการ ทิ้งรายการเก่าสุด)
    var CAP = 500, BATCH = 100;
    var getQ = function () { var q = L.get('tq'); return Array.isArray(q) ? q : []; };
    var setQ = function (q) { if (q.length > CAP) q = q.slice(q.length - CAP); if (q.length) L.set('tq', q); else del('tq'); };
    var keyOf = function (r) { return r.t + '|' + r.ev + '|' + r.pid; };
    var drop = function (keys) {
      var s = {}; keys.forEach(function (k) { s[k] = 1; });
      setQ(getQ().filter(function (r) { return !s[keyOf(r)]; }));
    };

    var timer = null;
    var arm = function () { if (!timer && HAS_URL) timer = setInterval(function () { try { if (on() && getQ().length) flush(false); } catch (e) {} }, 10000); };

    var lastT = 0; // เวลาไม่ซ้ำกัน (ms) ใช้เป็นคีย์กันส่งซ้ำทั้งในเครื่องและใน Code.gs
    var rec = function (ev, d) {
      if (!on()) return;
      lastT = Math.max(Date.now(), lastT + 1);
      var r = { t: new Date(lastT).toISOString(), ev: ev, pid: getPid(), sid: getSid(), v: VER, event: EVT };
      (F[ev] || []).forEach(function (k) { var x = val(k, d && d[k]); if (x !== undefined) r[k] = x; });
      var q = getQ(); q.push(r); setQ(q); arm();
    };

    // ---- ส่งข้อมูล: fetch ทุก 10 วิ / ตอน online, sendBeacon ตอนปิดหน้าหรือสลับแอป
    var busy = null; // keys ที่กำลังส่งด้วย fetch
    var flush = function (urgent) {
      try {
        if (!on()) return Promise.resolve(0);
        var q = getQ();
        if (busy) { var bs = {}; busy.forEach(function (k) { bs[k] = 1; }); q = q.filter(function (r) { return !bs[keyOf(r)]; }); }
        if (!q.length) return Promise.resolve(0);
        if (urgent && navigator.sendBeacon) {
          var sent = 0;
          while (q.length) {
            var bb = q.splice(0, BATCH), ok = false;
            try { ok = navigator.sendBeacon(URL_, JSON.stringify(bb)); } catch (e) {}
            if (!ok) break;
            drop(bb.map(keyOf)); sent += bb.length;
          }
          return Promise.resolve(sent);
        }
        if (busy || navigator.onLine === false) return Promise.resolve(0);
        var b = q.slice(0, BATCH), ks = b.map(keyOf);
        busy = ks;
        return fetch(URL_, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(b) })
          .then(function () { busy = null; drop(ks); return b.length; }, function () { busy = null; return 0; })
          .catch(function () { busy = null; return 0; });
      } catch (e) { busy = null; return Promise.resolve(0); }
    };

    // ---- ผู้เล่นใหม่: pid ใหม่ + session ใหม่
    var newPlayer = function () {
      // ที่บูธ คนถัดไปไม่ใช่คนเดิม จึงคืนค่าความยินยอมเป็นค่าเริ่มต้น (เขาจะเห็นข้อความแจ้งและปุ่มปิดเอง)
      if (isBooth()) del('optout');
      del('pid'); newSid();
    };

    var optOut = function (b) {
      try {
        b = !!b; L.set('optout', b);
        if (b) { del('tq'); del('pid'); busy = null; } // ปิดแล้วลบคิวที่ยังไม่ส่งและ id ทิ้ง
        else if (on()) arm();
      } catch (e) {}
      return on();
    };

    var consentLine = function () {
      try {
        if (!HAS_URL) return '';
        var o = on();
        var msg = MODE === 'optin'
          ? 'ช่วยส่งสถิติการเล่นแบบไม่ระบุตัวตนไหม? ไม่เก็บชื่อ ไม่เก็บตำแหน่ง'
          : 'เกมส่งสถิติการเล่นแบบไม่ระบุตัวตน เพื่อวัดผลการเรียนรู้ ไม่เก็บชื่อ ไม่เก็บตำแหน่ง ปิดได้ทุกเมื่อ';
        return '<div data-cct style="display:flex;align-items:center;gap:10px;font-size:12px;line-height:1.45;color:#94a3b8;margin:8px 0">'
          + '<span style="flex:1">📊 ' + msg + '</span>'
          + '<button type="button" role="switch" aria-checked="' + o + '" aria-label="ส่งสถิติแบบไม่ระบุตัวตน"'
          + ' onclick="CCT.optOut(CCT.on());this.parentNode.outerHTML=CCT.consentLine()"'
          + ' class="px pbtn" style="flex:none;min-width:76px;min-height:48px;padding:0 10px;font-size:12px;'
          + 'background:' + (o ? '#10B981' : '#334155') + ';color:' + (o ? '#0F172A' : '#e2e8f0') + '">'
          + (o ? 'เปิด ✓' : 'ปิดอยู่') + '</button></div>';
      } catch (e) { return ''; }
    };

    window.CCT = {
      isBooth: function () { try { return isBooth(); } catch (e) { return false; } },
      consentLine: consentLine,
      flush: function () { return flush(false); },
      optOut: optOut,
      on: function () { try { return on(); } catch (e) { return false; } } // สถานะปัจจุบัน: กำลังเก็บสถิติอยู่ไหม
    };

    // ไม่มี URL = ไม่ผูกอีเวนต์ ไม่ตั้งเวลา ไม่ยิงเน็ตเลย
    if (!HAS_URL) return;

    var hooked = false;
    var hook = function () {
      if (hooked) return true;
      if (typeof CC === 'undefined' || !CC || typeof CC.on !== 'function') return false;
      Object.keys(F).forEach(function (ev) {
        CC.on(ev, function (d) {
          try { if (ev === 'new_player') newPlayer(); rec(ev, d); } catch (e) { console.warn('telemetry', ev, e); }
        });
      });
      hooked = true;
      return true;
    };
    if (!hook()) {
      var retry = function () { try { hook(); } catch (e) {} };
      window.addEventListener('DOMContentLoaded', retry);
      window.addEventListener('load', retry);
    }

    window.addEventListener('pagehide', function () { try { flush(true); } catch (e) {} });
    document.addEventListener('visibilitychange', function () { try { if (document.visibilityState === 'hidden') flush(true); } catch (e) {} });
    window.addEventListener('online', function () { try { flush(false); } catch (e) {} });

    // ค้างจากรอบก่อน (เช่นออฟไลน์อยู่) ส่งต่อหลังโหลด 3 วิ
    if (on() && getQ().length) { arm(); setTimeout(function () { try { flush(false); } catch (e) {} }, 3000); }
  } catch (e) { console.warn('telemetry.js', e); }
})();
