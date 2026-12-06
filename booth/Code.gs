/**
 * CrisisCare 2D: หลังบ้านของบูธ (Google Apps Script ผูกกับ Google Sheet)
 *
 * doPost(e): รับชุดอีเวนต์จากเกม (js/telemetry.js) แล้วต่อท้ายชีต 'events'
 * doGet(e):  สรุปผล "วันนี้" ตามเวลาไทย เป็น JSON (รองรับ ?callback=fn แบบ JSONP)
 *            ?event=htc2026  นับเฉพาะงานนี้ (แดชบอร์ดส่งค่านี้จาก js/config.js ให้เอง)
 *            ?day=20261209   ดูวันอื่น (yyyyMMdd)
 *            ?nocache=1      ไม่ใช้แคช 10 วินาที
 *
 * ข้อมูลไม่ระบุตัวตน: pid/sid เป็นเลขสุ่ม ไม่มีชื่อ ไม่มี GPS ไม่มี user agent ไม่มีข้อความอิสระ
 * วิธีติดตั้ง: ดู booth/DEPLOY.md
 */

var SHEET = 'events';
var TZ = 'Asia/Bangkok';
// คอลัมน์ข้อความ (t ถึง name) อยู่ติดกัน เพื่อจัดรูปแบบเป็นข้อความล้วนได้ในครั้งเดียว (กันชีตแปลง '3-1' เป็นวันที่)
var COLS = ['received', 'day', 't', 'ev', 'pid', 'sid', 'v', 'event',
  'kind', 'story', 'qid', 'case', 'type', 'key', 'name',
  'pick', 'ok', 'score', 'n', 'stars', 'mistakes', 'ms', 'acc', 'pct'];
var TEXT = { t: 1, ev: 1, pid: 1, sid: 1, v: 1, event: 1, kind: 1, story: 1, qid: 1, 'case': 1, type: 1, key: 1, name: 1 };
var NUMS = { pick: 1, ok: 1, score: 1, n: 1, stars: 1, mistakes: 1, ms: 1, acc: 1, pct: 1 };
var EVS = { quiz: 1, quiz_done: 1, mistake: 1, case_done: 1, run_done: 1, screen: 1, new_player: 1 };
var MAX_BODY = 200000;  // ไบต์ต่อคำขอ
var MAX_BATCH = 200;    // รายการต่อคำขอ (เกมส่งครั้งละไม่เกิน 100)
var C = {}; COLS.forEach(function (c, i) { C[c] = i; });

/* ------------------------------------------------------------------ รับข้อมูล */
function doPost(e) {
  try {
    var body = (e && e.postData && e.postData.contents) || '';
    if (!body || body.length > MAX_BODY) return out_({ ok: false, err: 'size' });
    var data = JSON.parse(body);
    if (!Array.isArray(data)) data = [data];
    data = data.slice(0, MAX_BATCH);

    var now = new Date();
    var day = Number(Utilities.formatDate(now, TZ, 'yyyyMMdd'));
    var rows = [];
    for (var i = 0; i < data.length; i++) {
      var row = row_(data[i], now, day);
      if (row) rows.push(row);
    }
    if (!rows.length) return out_({ ok: true, n: 0 });

    var lock = LockService.getScriptLock();
    if (lock.tryLock(20000)) {
      try {
        var sh = sheet_();
        var start = sh.getLastRow() + 1;
        if (start + rows.length - 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), Math.max(rows.length, 500));
        sh.getRange(start, 1, rows.length, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
        sh.getRange(start, C.t + 1, rows.length, C.name - C.t + 1).setNumberFormat('@');
        sh.getRange(start, 1, rows.length, COLS.length).setValues(rows);
      } finally { lock.releaseLock(); }
    } else {
      // ล็อกไม่ได้ (คนส่งพร้อมกันเยอะมาก): appendRow ทีละแถว ปลอดภัยแม้ไม่มีล็อก
      var sh2 = sheet_();
      rows.forEach(function (r) { sh2.appendRow(r); });
    }
    return out_({ ok: true, n: rows.length });
  } catch (err) {
    return out_({ ok: false, err: String(err).slice(0, 120) });
  }
}

// ตรวจชนิดข้อมูลทีละรายการ คืนแถวสำหรับชีต หรือ null ถ้าไม่ผ่าน
function row_(r, now, day) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  var ev = id_(r.ev, 20);
  if (!EVS[ev]) return null;
  var pid = id_(r.pid, 32);
  if (!/^[a-z0-9]{6,32}$/.test(pid)) return null;
  var t = typeof r.t === 'string' ? r.t.slice(0, 30) : '';
  if (!/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(t) || !isFinite(Date.parse(t))) t = now.toISOString();
  var v = {
    received: now, day: day, t: t, ev: ev, pid: pid,
    sid: id_(r.sid, 32), v: id_(r.v, 20), event: id_(r.event, 32)
  };
  for (var k in TEXT) if (!(k in v)) v[k] = id_(r[k], 40);
  for (var n in NUMS) v[n] = num_(r[n], n === 'ms' ? 864e5 : 1e6);
  if (r.ok === true) v.ok = 1; else if (r.ok === false) v.ok = 0;
  return COLS.map(function (c) { return v[c] === undefined || v[c] === null ? '' : v[c]; });
}

// id สั้นๆ: ตัวอักษรอังกฤษ ตัวเลข _ . : - เท่านั้น (กันข้อความอิสระและสูตรในชีต)
function id_(x, max) {
  if (x === null || x === undefined) return '';
  if (typeof x !== 'string' && typeof x !== 'number') return '';
  return String(x).replace(/[^\w.:-]/g, '').replace(/^[^A-Za-z0-9]+/, '').slice(0, max || 40);
}

function num_(x, lim) {
  if (x === null || x === undefined || x === '' || typeof x === 'boolean') return '';
  var n = Number(x);
  if (!isFinite(n)) return '';
  return Math.round(Math.max(-lim, Math.min(lim, n)) * 10) / 10;
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  var head = sh.getLastRow() > 0 ? String(sh.getRange(1, 1).getValue()) : '';
  if (head !== COLS[0]) {
    if (sh.getLastRow() > 0) sh.insertRowBefore(1);
    sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

/* ------------------------------------------------------------------ สรุปผล */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var res;
  try {
    var ev = id_(p.event || '', 32);
    var day = /^\d{8}$/.test(p.day || '') ? Number(p.day) : Number(Utilities.formatDate(new Date(), TZ, 'yyyyMMdd'));
    var ck = 'sum_' + ev + '_' + day;
    var cache = CacheService.getScriptCache();
    var hit = p.nocache ? null : cache.get(ck);
    if (hit) res = JSON.parse(hit);
    else {
      res = summary_(ev, day);
      try { cache.put(ck, JSON.stringify(res), 10); } catch (x) {}
    }
  } catch (err) {
    res = { ok: false, err: String(err).slice(0, 200) };
  }
  return out_(res, p.callback);
}

function summary_(ev, day) {
  var ds = String(day);
  var res = {
    ok: true, day: ds.slice(0, 4) + '-' + ds.slice(4, 6) + '-' + ds.slice(6, 8), tz: TZ, event: ev,
    updated: new Date().toISOString(), rows: 0,
    players: 0, runs: 0,
    quiz: { pairs: 0, n: 5, pre: null, post: null, prePct: null, postPct: null },
    wrongPicks: [], decoys: [], stars: [], cpr: { acc: null, n: 0 }
  };
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  if (!sh || sh.getLastRow() < 2) return res;

  // แถวเรียงตามเวลารับ: อ่านคอลัมน์ day จากท้ายขึ้นไปเป็นก้อนๆ จนเจอวันก่อนหน้า แล้วอ่านเฉพาะช่วงของวันนั้น
  var last = sh.getLastRow(), dc = C.day + 1, CH = 2000, lo = 0, hi = 0, end = last;
  while (end >= 2) {
    var start = Math.max(2, end - CH + 1);
    var col = sh.getRange(start, dc, end - start + 1, 1).getValues();
    var stop = false;
    for (var i = col.length - 1; i >= 0; i--) {
      var d = Number(col[i][0]);
      if (d === day) { lo = start + i; if (!hi) hi = start + i; }
      else if (d && d < day) { stop = true; break; }
    }
    if (stop) break;
    end = start - 1;
  }
  if (!lo) return res;
  var vals = sh.getRange(lo, 1, hi - lo + 1, COLS.length).getValues();

  var seen = {}, pids = {}, qz = {}, wrong = {}, dec = {}, st = {}, cprS = 0, cprN = 0;
  vals.forEach(function (r) {
    if (Number(r[C.day]) !== day) return;
    if (ev && String(r[C.event]) !== ev) return;
    var t = r[C.t] instanceof Date ? r[C.t].toISOString() : String(r[C.t]);
    var k = t + '|' + r[C.ev] + '|' + r[C.pid];
    if (seen[k]) return;          // ส่งซ้ำ (เช่น ปิดแอประหว่างส่ง) นับครั้งเดียว
    seen[k] = 1;
    res.rows++;
    var pid = String(r[C.pid]), e = String(r[C.ev]);
    pids[pid] = 1;
    if (e === 'run_done') res.runs++;
    else if (e === 'quiz_done') {
      var sc = numOrNull_(r[C.score]);
      if (sc === null) return;
      var qn = numOrNull_(r[C.n]) || 5, kind = String(r[C.kind]);
      var o = qz[pid + '|' + r[C.story]] || (qz[pid + '|' + r[C.story]] = {});
      if (kind === 'pre' && o.pre === undefined) { o.pre = sc; o.pn = qn; }  // ใช้ครั้งแรก
      if (kind === 'post') { o.post = sc; o.qn = qn; }                        // ใช้ครั้งล่าสุด
    } else if (e === 'quiz') {
      if (numOrNull_(r[C.ok]) === 0 && r[C.pick] !== '') {
        var wk = r[C.story] + '|' + r[C.qid] + '|' + r[C.pick];
        wrong[wk] = (wrong[wk] || 0) + 1;
      }
    } else if (e === 'mistake') {
      if (String(r[C.type]) === 'decoy' && r[C.key] !== '') dec[r[C.key]] = (dec[r[C.key]] || 0) + 1;
    } else if (e === 'case_done') {
      var cs = String(r[C['case']]), stars = numOrNull_(r[C.stars]);
      if (cs && stars !== null) { var s = st[cs] || (st[cs] = { s: 0, n: 0 }); s.s += stars; s.n++; }
      var acc = numOrNull_(r[C.acc]);
      if (String(r[C.kind]) === 'cpr' && acc !== null) { cprS += acc; cprN++; }
    }
  });

  res.players = Object.keys(pids).length;

  // คะแนนก่อน/หลัง: นับเฉพาะคนที่ทำครบทั้งสองครั้ง (จับคู่ pid + story)
  var pre = 0, post = 0, prp = 0, pop = 0, pairs = 0, ns = {};
  Object.keys(qz).forEach(function (k) {
    var o = qz[k];
    if (o.pre === undefined || o.post === undefined) return;
    pairs++; pre += o.pre; post += o.post;
    prp += o.pre / o.pn * 100; pop += o.post / o.qn * 100;
    ns[o.qn] = (ns[o.qn] || 0) + 1;
  });
  if (pairs) {
    res.quiz = {
      pairs: pairs, n: Number(top_(ns, 1)[0].k) || 5,
      pre: r1_(pre / pairs), post: r1_(post / pairs),
      prePct: Math.round(prp / pairs), postPct: Math.round(pop / pairs)
    };
  }

  res.wrongPicks = top_(wrong, 5).map(function (x) {
    var a = x.k.split('|');
    return { story: a[0], qid: a[1], pick: Number(a[2]), n: x.n };
  });
  res.decoys = top_(dec, 5).map(function (x) { return { key: x.k, n: x.n }; });
  res.stars = Object.keys(st).map(function (k) { return { 'case': k, avg: r1_(st[k].s / st[k].n), n: st[k].n }; })
    .sort(function (a, b) { return b.n - a.n; });
  res.cpr = { acc: cprN ? Math.round(cprS / cprN) : null, n: cprN };
  return res;
}

function top_(obj, k) {
  return Object.keys(obj).map(function (key) { return { k: key, n: obj[key] }; })
    .sort(function (a, b) { return b.n - a.n; }).slice(0, k);
}
function numOrNull_(x) { if (x === '' || x === null || x === undefined) return null; var n = Number(x); return isFinite(n) ? n : null; }
function r1_(x) { return Math.round(x * 10) / 10; }

function out_(obj, cb) {
  var s = JSON.stringify(obj);
  if (cb && /^[A-Za-z_$][\w$.]{0,63}$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + s + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------ ใช้ครั้งแรก */
// กด Run ฟังก์ชันนี้ 1 ครั้งในหน้า Apps Script เพื่อสร้างชีต 'events' + หัวตาราง และกดอนุญาตสิทธิ์
function setup() {
  sheet_();
  Logger.log(JSON.stringify(summary_('', Number(Utilities.formatDate(new Date(), TZ, 'yyyyMMdd')))));
}
