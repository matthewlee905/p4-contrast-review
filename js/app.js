/* 小四數學對照溫習：靜態、離線、不收集學生資料 */
(function () {
  "use strict";

  /* ===================== 小工具 ===================== */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function uniqSorted(arr) {
    var out = [];
    arr.forEach(function (x) { if (out.indexOf(x) === -1) out.push(x); });
    return out.sort(function (a, b) { return a - b; });
  }
  function sameSet(a, b) {
    var x = uniqSorted(a), y = uniqSorted(b);
    return x.length === y.length && x.every(function (v, i) { return v === y[i]; });
  }
  function factorsOf(n) {
    var f = [];
    for (var i = 1; i <= n; i++) if (n % i === 0) f.push(i);
    return f;
  }
  function factorPairs(n) {
    var p = [];
    for (var i = 1; i * i <= n; i++) if (n % i === 0) p.push([i, n / i]);
    return p;
  }
  function firstMultiples(n, k) {
    var m = [];
    for (var i = 1; i <= k; i++) m.push(n * i);
    return m;
  }
  function joinNums(arr) {
    if (arr.length === 0) return "";
    if (arr.length === 1) return String(arr[0]);
    return arr.slice(0, -1).join("、") + " 和 " + arr[arr.length - 1];
  }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }

  /* ===================== 題目資料（已核對） ===================== */
  var CATS = {
    prime: "質數",
    comp: "合成數",
    neither: "兩者都不是"
  };
  var DATA = {
    q2: [
      { n: 1, cat: "neither" },
      { n: 2, cat: "prime" },
      { n: 9, cat: "comp" },
      { n: 13, cat: "prime" },
      { n: 15, cat: "comp" },
      { n: 21, cat: "comp" },
      { n: 25, cat: "comp" }
    ],
    pairs: {
      ex: { a: 10, b: 15, hcf: 5, lcm: 30, div: 5, qa: 2, qb: 3 },
      p3: { a: 14, b: 21, hcf: 7, lcm: 42, div: 7, qa: 2, qb: 3 },
      p4: { a: 5, b: 6, hcf: 1, lcm: 30, div: null, qa: 5, qb: 6 },
      p5: { a: 22, b: 33, hcf: 11, lcm: 66, div: 11, qa: 2, qb: 3 }
    },
    stmts: [
      { text: "一個正整數的因數個數是有限的。", ans: true, why: "因數個數有限，倍數才可以一直寫下去。" },
      { text: "2 雖是偶數，但是質數。", ans: true, why: "2 大於 1，它的因數只有 1 和 2，所以 2 是質數。" },
      { text: "1 不是最小的質數。", ans: true, why: "1 既不是質數也不是合成數，所以不能說 1 是最小的質數。" },
      { text: "「把兩種物品分成盡量多的相同份數，而且兩種物品都剛好分完」，應求最大公因數（H.C.F.），不是最小公倍數（L.C.M.）。", ans: true, why: "「盡量多的相同份數」就是把兩數的公因數中最大的一個找出來，所以應求 H.C.F.。" }
    ]
  };

  var PARTS = {
    p1: { label: "第一部分", steps: ["例題 32（示範）", "第 1 題 35", "對照重點"], short: "一" },
    p2: { label: "第二部分", steps: ["第 2 題 判斷", "第 3 題 短除法"], short: "二" },
    p3: { label: "第三部分", steps: ["示範 10 和 15", "14 和 21 列舉法", "14 和 21 短除法", "兩法對照"], short: "三" },
    p4: { label: "第四部分", steps: ["5 和 6 列舉法", "5 和 6 短除法", "兩法對照", "4 句判斷"], short: "四" },
    p5: { label: "挑戰", steps: ["22 和 33 列舉法", "22 和 33 短除法", "兩法對照"], short: "挑" }
  };
  var ORDER = ["p1", "p2", "p3", "p4", "p5"];

  /* ===================== 狀態 ===================== */
  var state = {
    view: "home",
    step: { p1: 0, p2: 0, p3: 0, p4: 0, p5: 0 },
    done: {},       /* stepKey -> true */
    slots: {},      /* slotId -> "12" */
    marks: {},      /* slotId -> "ok" | "bad" */
    choice: {},     /* group -> value */
    choiceMark: {}, /* group -> "ok" | "bad" */
    fb: {},         /* stepKey -> {type, html} */
    exReveal: 3,    /* 例題 32 已完成示範（可按「重新逐對顯示」） */
    demoReveal: { list: true, sd: true },
    active: null,
    nSlots: {}  /* 可加減的空格組：key -> 目前顯示的格數 */
  };

  /* ===================== 可加減的空格（＋ 加一格／－ 刪一格） ===================== */
  var LIST_INIT = 2;   /* 列出所有因數／公因數：開始顯示 2 格 */
  var TROW_INIT = 1;   /* T 型圖：開始顯示 1 對，可用「＋ 加一對」增加、－ 刪一對減少 */
  var GROW_MAX = 10;
  function nSlots(key, init) {
    if (state.nSlots[key] == null) state.nSlots[key] = init;
    return state.nSlots[key];
  }
  function growControls(key, kind) {
    var unit = kind === "pair" ? "一對" : "一格";
    var n = scanCount(key, kind);
    var h = '<span class="grow-tools">';
    h += '<button type="button" class="grow-btn grow-add" data-act="grow-add" data-grow="' + key + '" data-kind="' + kind + '">＋ 加' + unit + "</button>";
    h += '<button type="button" class="grow-btn grow-del" data-act="grow-del" data-grow="' + key + '" data-kind="' + kind + '"' + (n <= 1 ? " disabled" : "") + ">－ 刪" + unit + "</button>";
    h += "</span>";
    return h;
  }
  /* 一列可加減的空格（以「、」分隔） */
  function growList(key, label, tail) {
    var n = scanCount(key, "slot");
    var items = [];
    for (var i = 0; i < n; i++) items.push(slot(key + i, label + "第 " + (i + 1) + " 個", { sm: true }));
    return '<span class="grow-list"><span class="grow-slots">' + seqHTML(items, false) + (tail ? '<span class="grow-tail">' + tail + "</span>" : "") + "</span>" + growControls(key, "slot") + "</span>";
  }
  /* 檢查時掃描的格數：顯示的格數，或已有內容的最後一格（取較大者），避免漏看隱藏但仍有內容的格 */
  function scanCount(key, kind) {
    var n = nSlots(key, kind === "pair" ? TROW_INIT : LIST_INIT);
    for (var i = n; i < GROW_MAX + 4; i++) {
      var has = kind === "pair" ? (slotVal(key + "-L" + i) !== "" || slotVal(key + "-R" + i) !== "") : slotVal(key + i) !== "";
      if (has) n = i + 1;
    }
    return n;
  }

  function stepKey(p, i) { return p + "-" + i; }
  function isDone(p, i) { return !!state.done[stepKey(p, i)]; }
  function setDone(p, i) { state.done[stepKey(p, i)] = true; }
  function partDone(p) {
    if (p === "p5") return isDone("p5", 2);
    if (p === "p4") return isDone("p4", 3);
    if (p === "p3") return isDone("p3", 3);
    if (p === "p2") return isDone("p2", 1);
    return isDone("p1", 2);
  }
  function unlocked(p, i) {
    if (i === 0) return true;
    return isDone(p, i - 1);
  }

  /* ===================== 填寫格 ===================== */
  function slotVal(id) { return state.slots[id] || ""; }
  function slotNum(id) {
    var v = slotVal(id);
    if (v === "") return null;
    var n = parseInt(v, 10);
    return isNaN(n) ? null : n;
  }
  function slot(id, label, opt) {
    opt = opt || {};
    var v = slotVal(id);
    var cls = "slot" + (opt.sm ? " sm" : "");
    if (v !== "") cls += " is-filled";
    if (state.marks[id]) cls += " is-" + state.marks[id];
    if (state.active === id) cls += " is-active";
    return '<button type="button" class="' + cls + '" data-slot="' + id + '" aria-label="' + esc(label || "填寫空格") + '">' + esc(v) + "</button>";
  }
  function fixedCell(v) { return '<span class="t-fixed">' + esc(v) + "</span>"; }

  /* 一列數字，以「、」分隔，最後「……」 */
  function seqHTML(items, dots) {
    var h = '<span class="seq">';
    items.forEach(function (it, i) {
      var tail = "";
      if (i < items.length - 1) tail = '<span class="sep">、</span>';
      h += '<span class="seq-item">' + it + tail + "</span>";
    });
    if (dots) h += '<span class="seq-item dots">……</span>';
    h += "</span>";
    return h;
  }
  function seqSlots(prefix, count, label, dots) {
    var items = [];
    for (var i = 0; i < count; i++) items.push(slot(prefix + i, label + "第 " + (i + 1) + " 個"));
    return '<div class="' + (count >= 5 ? "seq-row" : "seq-flex") + '">' + seqHTML(items, dots) + "</div>";
  }
  function seqFixed(nums, dots) {
    return seqHTML(nums.map(function (n) { return '<span class="t-fixed">' + n + "</span>"; }), dots);
  }

  /* T 型圖：n 在上方，左右列出因數配對 */
  function tchart(n, rows, opt) {
    opt = opt || {};
    var h = '<div class="tchart' + (opt.cls ? " " + opt.cls : "") + '">';
    h += '<div class="t-head">' + n + "</div>";
    h += '<div class="t-body">';
    rows.forEach(function (r) {
      h += '<div class="t-cell-l">' + r[0] + "</div>";
      h += '<div class="t-cell-r">' + r[1] + "</div>";
    });
    h += "</div></div>";
    return h;
  }
  function tchartEditable(n, prefix, rowCount) {
    var rows = [];
    for (var r = 0; r < rowCount; r++) {
      rows.push([
        slot(prefix + "-L" + r, n + " 的 T 型圖左欄第 " + (r + 1) + " 列"),
        slot(prefix + "-R" + r, n + " 的 T 型圖右欄第 " + (r + 1) + " 列")
      ]);
    }
    return tchart(n, rows);
  }
  function tchartFixed(n, pairs, shown) {
    var rows = pairs.map(function (p, i) {
      if (shown !== undefined && i >= shown) return ['<span class="t-fixed t-blank"></span>', '<span class="t-fixed t-blank"></span>'];
      return [fixedCell(p[0]), fixedCell(p[1])];
    });
    return tchart(n, rows);
  }

  /* ===================== 短除法（一對數） ===================== */
  /*
    div: 左方除數（HTML）、top:[a,b]、bot:[qa,qb] 或 null（沒有下一列）
  */
  function sdHTML(divHTML, top, bot, opt) {
    opt = opt || {};
    var h = '<div class="sd' + (opt.cls ? " " + opt.cls : "") + '">';
    h += '<div class="sd-div">' + divHTML + "</div>";
    h += '<div class="sd-right">';
    h += '<div class="sd-row sd-row-top"><div class="sd-cell">' + top[0] + '</div><div class="sd-cell">' + top[1] + "</div></div>";
    if (bot) {
      h += '<div class="sd-row sd-row-bot"><div class="sd-cell">' + bot[0] + '</div><div class="sd-cell">' + bot[1] + "</div></div>";
    }
    h += "</div></div>";
    return h;
  }
  function sdFixed(d, a, b, qa, qb, opt) {
    opt = opt || {};
    var dh = d === null
      ? '<span class="sd-none">沒有共同的<br>質數除數</span>'
      : '<span class="sd-fixed' + (opt.markDiv ? " sd-divmark mark-hcf" : "") + '">' + d + "</span>";
    var bot = (qa === null) ? null : ['<span class="sd-fixed">' + qa + "</span>", '<span class="sd-fixed">' + qb + "</span>"];
    return sdHTML(dh, ['<span class="sd-fixed">' + a + "</span>", '<span class="sd-fixed">' + b + "</span>"], bot, opt);
  }

  /* ===================== 回饋 ===================== */
  function fbHTML(key) {
    var f = state.fb[key];
    if (!f) return "";
    return '<div class="feedback ' + f.type + '" role="status" aria-live="polite">' + f.html + "</div>";
  }
  function setFb(key, type, title, lines) {
    var h = '<div class="fb-title">' + title + "</div>";
    if (lines && lines.length) {
      h += "<ul>" + lines.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>";
    }
    state.fb[key] = { type: type, html: h };
  }
  function clearMarks(prefix) {
    Object.keys(state.marks).forEach(function (k) { if (k.indexOf(prefix) === 0) delete state.marks[k]; });
  }

  /* ===================== 檢查：T 型圖 ===================== */
  function checkT(n, prefix, rowCount) {
    var pairs = factorPairs(n);
    var all = factorsOf(n);
    var res = { ok: true, msgs: [], found: [] };
    var empties = 0;
    for (var r = 0; r < rowCount; r++) {
      var lid = prefix + "-L" + r, rid = prefix + "-R" + r;
      var L = slotNum(lid), R = slotNum(rid);
      if (L === null && R === null) { empties++; continue; }
      if (L === null || R === null) {
        res.ok = false;
        state.marks[L === null ? lid : rid] = "bad";
        res.msgs.push("T 型圖第 " + (r + 1) + " 列只填了一邊：每一列左右兩個數要配成一對（相乘等於 " + n + "）。");
        if (L !== null) res.found.push(L);
        if (R !== null) res.found.push(R);
        continue;
      }
      res.found.push(L, R);
      var lOk = all.indexOf(L) !== -1, rOk = all.indexOf(R) !== -1;
      if (!lOk) state.marks[lid] = "bad";
      if (!rOk) state.marks[rid] = "bad";
      if (!lOk || !rOk) {
        res.ok = false;
        var bad = [];
        if (!lOk) bad.push(L);
        if (!rOk) bad.push(R);
        res.msgs.push(joinNums(bad) + " 不是 " + n + " 的因數（" + n + " ÷ " + bad[0] + " 不能整除）。");
        continue;
      }
      if (L * R !== n) {
        res.ok = false;
        state.marks[lid] = "bad"; state.marks[rid] = "bad";
        res.msgs.push("第 " + (r + 1) + " 列的 " + L + " 和 " + R + " 配對不對：" + L + " × " + R + " = " + (L * R) + "，不等於 " + n + "。");
        continue;
      }
      if (L > R) {
        res.ok = false;
        state.marks[lid] = "bad"; state.marks[rid] = "bad";
        res.msgs.push("第 " + (r + 1) + " 列請把較小的因數寫在左邊、較大的寫在右邊。");
        continue;
      }
      state.marks[lid] = "ok"; state.marks[rid] = "ok";
    }
    var missing = all.filter(function (f) { return res.found.indexOf(f) === -1; });
    if (missing.length) {
      res.ok = false;
      res.msgs.push("還漏了因數：" + joinNums(missing) + "。");
    }
    if (empties === rowCount) {
      res.ok = false;
    }
    /* 重複列 */
    var seen = {};
    for (var q = 0; q < rowCount; q++) {
      var a = slotNum(prefix + "-L" + q), b = slotNum(prefix + "-R" + q);
      if (a === null || b === null) continue;
      var key = Math.min(a, b) + "-" + Math.max(a, b);
      if (seen[key] && a * b === n) {
        res.ok = false;
        res.msgs.push(Math.min(a, b) + " 和 " + Math.max(a, b) + " 這一對寫了兩次：同一對只寫一次。");
      }
      seen[key] = true;
    }
    if (res.ok) {
      /* 次序：由上至下，左欄由小至大 */
      var lefts = [];
      for (var s = 0; s < rowCount; s++) {
        var lv = slotNum(prefix + "-L" + s);
        if (lv !== null) lefts.push(lv);
      }
      var sorted = lefts.slice().sort(function (x, y) { return x - y; });
      if (lefts.join(",") !== sorted.join(",")) {
        res.ok = false;
        res.msgs.push("配對都對，但次序不對：請由上至下，把較小的因數按 1、" + (pairs[1] ? pairs[1][0] : "") + "…… 的次序寫在左欄。");
      }
    }
    res.pairs = pairs;
    return res;
  }

  /* ===================== 檢查：倍數列 ===================== */
  function checkSeq(n, prefix, count, opt) {
    opt = opt || {};
    var unit = opt.unit || "個";
    var label = opt.label || (n + " 的倍數");
    var exp = firstMultiples(n, count);
    var res = { ok: true, msgs: [] };
    var vals = [];
    var blank = 0;
    for (var i = 0; i < count; i++) {
      var v = slotNum(prefix + i);
      vals.push(v);
      if (v === null) blank++;
    }
    if (blank === count) {
      res.ok = false;
      res.msgs.push("請寫出 " + label + "。");
      return res;
    }
    var wrong = [];
    for (var j = 0; j < count; j++) {
      var id = prefix + j;
      if (vals[j] === null) { state.marks[id] = "bad"; continue; }
      if (vals[j] === exp[j]) { state.marks[id] = "ok"; continue; }
      state.marks[id] = "bad";
      wrong.push(j);
    }
    var filled = vals.filter(function (v) { return v !== null; });
    if (filled.length < count) {
      res.ok = false;
      res.msgs.push(label + "少於 " + count + " " + unit + "：請寫出 " + count + " " + unit + "。");
    }
    if (wrong.length) {
      res.ok = false;
      var allMult = filled.every(function (v) { return v % n === 0 && v > 0; });
      var j0 = wrong[0];
      var v0 = vals[j0];
      if (allMult && sameSet(filled, exp) && filled.length === count) {
        res.msgs.push(label + "要由小至大順序列出。");
      } else if (v0 === null) {
        /* 空格已在上面報告 */
      } else if (v0 % n !== 0) {
        res.msgs.push("第 " + (j0 + 1) + " 個數 " + v0 + " 不是 " + n + " 的倍數。");
      } else if (j0 === 0 && v0 !== n) {
        res.msgs.push("倍數由該數本身開始：第一個應寫 " + n + "。");
      } else {
        res.msgs.push("第 " + (j0 + 1) + " 個倍數不對：應是 " + n + " × " + (j0 + 1) + " = " + exp[j0] + "。");
      }
    }
    res.exp = exp;
    return res;
  }

  /* ===================== 檢查：一組數（次序不限） ===================== */
  /* 檢查一組可加減的空格：忽略空格，只看填了的數是否齊全、正確、沒有重複 */
  function checkSet(prefix, count, expected, name) {
    var res = { ok: true, msgs: [], vals: [] };
    var extra = [];
    var ids = [];
    for (var i = 0; i < count; i++) {
      var v = slotNum(prefix + i);
      if (v === null) continue;
      res.vals.push(v);
      ids.push(prefix + i);
      if (expected.indexOf(v) === -1) { extra.push(v); state.marks[prefix + i] = "bad"; }
      else state.marks[prefix + i] = "ok";
    }
    var freq = {};
    res.vals.forEach(function (v) { freq[v] = (freq[v] || 0) + 1; });
    var dups = Object.keys(freq).filter(function (k) { return freq[k] > 1; }).map(Number).sort(function (a, b) { return a - b; });
    dups.forEach(function (d) {
      ids.forEach(function (id) { if (slotNum(id) === d) state.marks[id] = "bad"; });
    });
    var missing = expected.filter(function (e) { return res.vals.indexOf(e) === -1; });
    var noun = name.replace(/^[0-9]+ 的/, "");
    if (res.vals.length === 0) { res.ok = false; res.msgs.push("請列出" + name + "。"); return res; }
    if (dups.length) {
      res.ok = false;
      res.msgs.push(dups.map(function (d) { return d + " 寫了" + (freq[d] === 2 ? "兩" : freq[d]) + "次"; }).join("，") + "：同一個數只寫一次。");
    }
    if (extra.length) { res.ok = false; res.msgs.push(joinNums(uniqSorted(extra)) + " 不是" + noun + "。"); }
    if (missing.length) { res.ok = false; res.msgs.push("還漏了" + noun + "：" + joinNums(missing) + "。"); }
    return res;
  }

  /* ===================== 檢查：單格數值 ===================== */
  function checkValue(id, expected, name, msgs) {
    var v = slotNum(id);
    if (v === null) { state.marks[id] = "bad"; msgs.push("請填寫" + name + "。"); return false; }
    if (v === expected) { state.marks[id] = "ok"; return true; }
    state.marks[id] = "bad";
    return false;
  }

  /* ===================== 導覽 ===================== */
  function showView(v) {
    state.view = v;
    ["home", "p1", "p2", "p3", "p4", "p5"].forEach(function (k) {
      var el = $("view-" + k);
      if (el) el.hidden = (k !== v);
    });
    $("topbarTitle").textContent = v === "home" ? "小四數學對照溫習" : "小四數學對照溫習　" + PARTS[v].label;
    renderDots();
    render();
    window.scrollTo(0, 0);
  }
  function renderDots() {
    var h = "";
    ORDER.forEach(function (p) {
      var cls = "dot";
      if (partDone(p)) cls += " is-done";
      if (state.view === p) cls += " is-current";
      h += '<span class="' + cls + '" title="' + PARTS[p].label + '">' + (partDone(p) ? "✓" : PARTS[p].short) + "</span>";
    });
    $("partDots").innerHTML = h;
  }
  function renderStepsNav(p) {
    var nav = $(p + "Steps");
    if (!nav) return;
    var h = "";
    PARTS[p].steps.forEach(function (s, i) {
      var cls = "step-btn";
      if (state.step[p] === i) cls += " is-current";
      if (isDone(p, i)) cls += " is-done";
      var dis = unlocked(p, i) ? "" : " disabled";
      h += '<button type="button" class="' + cls + '" data-step="' + p + ":" + i + '"' + dis + ">" + esc(s) + "</button>";
    });
    nav.innerHTML = h;
  }

  function render() {
    renderDots();
    if (state.view === "home") { renderHome(); updateKeypad(); return; }
    var p = state.view;
    renderStepsNav(p);
    var host = $(p + "Host");
    var i = state.step[p];
    host.innerHTML = RENDER[p](i) + navActions(p, i);
    updateKeypad();
  }

  function navActions(p, i) {
    var last = PARTS[p].steps.length - 1;
    var h = '<div class="actions nav-actions">';
    if (i > 0) h += '<button type="button" class="btn btn-ghost" data-act="prev">◀ 上一步</button>';
    if (i < last) {
      var can = isDone(p, i);
      h += '<button type="button" class="btn btn-next" data-act="next"' + (can ? "" : " disabled") + ">下一步 ▶</button>";
      if (!can) h += '<span class="note">完成這一步並檢查正確後，就可以前往下一步。</span>';
    } else {
      var idx = ORDER.indexOf(p);
      var nxt = ORDER[idx + 1];
      if (p === "p5") {
        h += '<button type="button" class="btn btn-next" data-act="home">回到目錄</button>';
      } else if (nxt) {
        var can2 = isDone(p, i);
        var label = nxt === "p5" ? "挑戰（選做）▶" : "前往" + PARTS[nxt].label + " ▶";
        h += '<button type="button" class="btn btn-next" data-act="gopart" data-go="' + nxt + '"' + (can2 ? "" : " disabled") + ">" + label + "</button>";
        if (nxt === "p5") h += '<button type="button" class="btn btn-ghost" data-act="home">回到目錄</button>';
      }
    }
    h += "</div>";
    return h;
  }

  function renderHome() {
    ORDER.forEach(function (p) {
      var el = document.querySelector('[data-state-for="' + p + '"]');
      if (!el) return;
      el.textContent = partDone(p) ? "✓ 已完成" : "";
    });
  }

  /* ===================== 第一部分 ===================== */
  function renderP1(i) {
    if (i === 0) return p1Example();
    if (i === 1) return p1Q1();
    return p1Contrast();
  }

  function p1Example() {
    var pairs = factorPairs(32);
    var shown = state.exReveal;
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-demo">例題</span>用列舉法列出 32 的所有因數和最初五個倍數</h2>';
    h += '<p class="lead">看看左邊的 T 型圖怎樣一對一對地列出因數，右邊怎樣由小至大順序列出倍數。</p>';
    h += '<div class="contrast">';
    h += '<div class="side side-factor"><h3 class="side-title">因數（T 型圖）</h3>';
    h += '<div class="tchart-wrap">' + tchartFixed(32, pairs, shown) + "</div>";
    if (shown >= 3) {
      h += '<p class="line">32 的所有因數是 <strong class="lbl-factor">1、2、4、8、16 和 32</strong>，共 6 個。</p>';
      h += '<div class="actions" style="justify-content:center"><button type="button" class="btn btn-ghost" data-act="ex-reset">重新逐對顯示</button></div>';
    } else {
      h += '<div class="actions" style="justify-content:center"><button type="button" class="btn btn-ghost" data-act="ex-reveal">' + (shown === 0 ? "顯示第一對因數" : "顯示下一對因數") + "</button></div>";
    }
    h += "</div>";
    h += '<div class="side side-multiple"><h3 class="side-title">倍數（由小至大）</h3>';
    h += '<p class="line">32 × 1 = 32<br>32 × 2 = 64<br>32 × 3 = 96<br>32 × 4 = 128<br>32 × 5 = 160</p>';
    h += seqFixed(firstMultiples(32, 5), false);
    h += '<p class="line">32 的最初五個倍數是 <strong class="lbl-multiple">32、64、96、128、160</strong>。</p>';
    h += "</div>";
    h += '<div class="vs-mid">vs</div>';
    h += "</div>";
    h += '<p class="note">例題完成後，就可以做第 1 題，自己列出 35 的因數和倍數。</p>';
    h += "</div>";
    if (shown >= 3) setDone("p1", 0);
    return h;
  }

  function p1Q1() {
    var key = "p1-1";
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-q">第 1 題</span>用列舉法列出 35 的所有因數和最初五個倍數</h2>';
    h += '<p class="lead">點選空格，用下面的數字鍵盤填寫。左邊 T 型圖每一列左右兩個數要配成一對（相乘等於 35）。</p>';
    h += '<div class="contrast">';
    h += '<div class="side side-factor"><h3 class="side-title">35 的因數（T 型圖）</h3>';
    h += '<div class="tchart-wrap t-unit">' + tchartEditable(35, "q1t", scanCount("q1t", "pair")) + growControls("q1t", "pair") + "</div>";
    h += "</div>";
    h += '<div class="side side-multiple"><h3 class="side-title">35 的最初五個倍數</h3>';
    h += seqSlots("q1m", 5, "35 的倍數", false);
    h += "</div>";
    h += '<div class="vs-mid">vs</div>';
    h += "</div>";
    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="p1q1">檢查</button>';
    h += '<button type="button" class="btn btn-ghost" data-act="clear" data-prefix="q1">清除重填</button></div>';
    h += fbHTML(key);
    h += "</div>";
    return h;
  }

  function checkP1Q1() {
    var key = "p1-1";
    clearMarks("q1");
    var t = checkT(35, "q1t", scanCount("q1t", "pair"));
    var m = checkSeq(35, "q1m", 5);
    var msgs = t.msgs.concat(m.msgs);
    if (t.ok && m.ok) {
      setDone("p1", 1);
      setFb(key, "ok", "✓ 全部正確！", [
        "35 的所有因數是 1、5、7 和 35，共 4 個。",
        "35 的最初五個倍數是 35、70、105、140、175。",
        "下一步，把你列出的因數和倍數放在一起對照。"
      ]);
    } else {
      setFb(key, "bad", "再檢查一下：", msgs.length ? msgs : ["還有空格未填。"]);
    }
  }

  function p1Contrast() {
    var key = "p1-2";
    var h = '<div class="step-card">';
    h += '<h2 class="step-title">對照：35 的因數和倍數</h2>';
    h += '<div class="contrast">';
    h += '<div class="side side-factor"><h3 class="side-title">35 的因數</h3><div class="tchart-wrap">' + tchartFixed(35, factorPairs(35)) + "</div>";
    h += '<p class="line">35 的所有因數是 <strong class="lbl-factor">1、5、7 和 35</strong>。</p></div>';
    h += '<div class="side side-multiple"><h3 class="side-title">35 的倍數</h3>';
    h += seqFixed(firstMultiples(35, 5), false);
    h += '<p class="line">35 的最初五個倍數是 <strong class="lbl-multiple">35、70、105、140、175</strong>。</p></div>';
    h += '<div class="vs-mid">vs</div>';
    h += "</div>";

    h += '<p class="lead">根據上面列出的數，選出你的答案。</p>';
    h += contrastQ("c1a", "（1）35 的因數有多少個？", [["finite", "有限個，可以全部列出來"], ["infinite", "無限個，可以一直寫下去"]]);
    h += contrastQ("c1b", "（2）35 的倍數有多少個？", [["finite", "有限個，可以全部列出來"], ["infinite", "無限個，可以一直寫下去"]]);
    h += contrastQ("c1c", "（3）35 是不是 35 的因數？", [["yes", "是"], ["no", "不是"]]);
    h += contrastQ("c1d", "（4）35 是不是 35 的倍數？", [["yes", "是"], ["no", "不是"]]);
    h += contrastQ("c1e", "（5）1 是不是 35 的因數？", [["yes", "是"], ["no", "不是"]]);
    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="p1c">檢查</button></div>';
    h += fbHTML(key);
    if (isDone("p1", 2)) {
      h += '<div class="callout callout-key"><strong>對照重點：因數 vs 倍數</strong>';
      h += '<table class="cmp-table"><tr><th></th><th class="th-factor">因數</th><th class="th-multiple">倍數</th></tr>';
      h += '<tr><td class="row-h">個數</td><td>有限個</td><td>可以一直寫下去</td></tr>';
      h += '<tr><td class="row-h">這個數本身</td><td colspan="2">一個數是自己的因數，也是自己的倍數。</td></tr>';
      h += '<tr><td class="row-h">1</td><td colspan="2">1 是任何正整數的因數。</td></tr>';
      h += "</table></div>";
    }
    h += "</div>";
    return h;
  }
  function contrastQ(group, text, opts) {
    var h = '<div class="stmt"><p class="stmt-text">' + text + '</p><div class="choices">';
    opts.forEach(function (o) { h += choiceBtn(group, o[0], o[1]); });
    h += "</div></div>";
    return h;
  }
  function choiceBtn(group, val, label, extraCls) {
    var cls = "choice" + (extraCls ? " " + extraCls : "");
    if (state.choice[group] === val) cls += " is-sel";
    if (state.choice[group] === val && state.choiceMark[group]) cls += " is-" + state.choiceMark[group];
    return '<button type="button" class="' + cls + '" data-choice="' + group + '" data-val="' + esc(val) + '" aria-pressed="' + (state.choice[group] === val) + '">' + esc(label) + "</button>";
  }

  function checkP1Contrast() {
    var key = "p1-2";
    var ans = { c1a: "finite", c1b: "infinite", c1c: "yes", c1d: "yes", c1e: "yes" };
    var why = {
      c1a: "（1）35 的因數只有 1、5、7 和 35，共 4 個，是有限個。",
      c1b: "（2）35 的倍數可以一直乘下去：35、70、105、140、175、210……，是無限個。",
      c1c: "（3）35 ÷ 35 = 1，所以 35 是 35 的因數。",
      c1d: "（4）35 × 1 = 35，所以 35 是 35 的倍數。",
      c1e: "（5）35 ÷ 1 = 35，所以 1 是 35 的因數。"
    };
    var msgs = [];
    var allOk = true;
    Object.keys(ans).forEach(function (g) {
      delete state.choiceMark[g];
      if (state.choice[g] === undefined) { allOk = false; msgs.push(why[g].slice(0, 3) + "還未作答。"); return; }
      if (state.choice[g] === ans[g]) state.choiceMark[g] = "ok";
      else { allOk = false; state.choiceMark[g] = "bad"; msgs.push(why[g]); }
    });
    if (allOk) {
      setDone("p1", 2);
      setFb(key, "ok", "✓ 全部正確！下面是對照重點。", []);
    } else {
      setFb(key, "bad", "再對照一下上面列出的數：", msgs);
    }
  }


  /* ===================== 列舉法（兩個數）：因數 → 公因數 → H.C.F.；倍數 → 公倍數 → L.C.M. ===================== */
  var MULT_COUNT = 6;

  function commonFactors(a, b) {
    var fa = factorsOf(a), fb = factorsOf(b);
    return fa.filter(function (x) { return fb.indexOf(x) !== -1; });
  }
  function commonMultiplesShown(a, b, k) {
    var out = [];
    var ma = firstMultiples(a, k), mb = firstMultiples(b, k);
    ma.forEach(function (x) { if (mb.indexOf(x) !== -1) out.push(x); });
    return out;
  }

  function listingInputs(P, key, mode) {
    /* mode: "edit" | "demo-hidden" | "demo" */
    var ro = mode !== "edit";
    var hidden = mode === "demo-hidden";
    var pre = key;
    var h = "";
    h += '<div class="contrast">';
    /* 因數一邊 */
    h += '<div class="side side-factor"><h3 class="side-title">列舉因數</h3>';
    h += '<div class="tchart-wrap two-t">';
    if (ro) {
      h += hidden ? tchartFixed(P.a, factorPairs(P.a), 0) : tchartFixed(P.a, factorPairs(P.a));
      h += hidden ? tchartFixed(P.b, factorPairs(P.b), 0) : tchartFixed(P.b, factorPairs(P.b));
    } else {
      h += '<div class="t-unit">' + tchartEditable(P.a, pre + "tA", scanCount(pre + "tA", "pair")) + growControls(pre + "tA", "pair") + "</div>";
      h += '<div class="t-unit">' + tchartEditable(P.b, pre + "tB", scanCount(pre + "tB", "pair")) + growControls(pre + "tB", "pair") + "</div>";
    }
    h += "</div>";
    h += '<p class="line">' + P.a + " 和 " + P.b + " 的所有公因數是 ";
    if (ro) h += hidden ? "？" : "<strong class=\"lbl-factor\">" + joinNums(commonFactors(P.a, P.b)) + "</strong>";
    else h += growList(pre + "cf", "公因數", "。");
    if (ro) h += "。";
    h += "</p>";
    h += '<p class="line line-big">' + P.a + " 和 " + P.b + " 的最大公因數（H.C.F.）是 ";
    if (ro) h += hidden ? "？" : '<strong class="lbl-hcf">' + P.hcf + "</strong>";
    else h += slot(pre + "hcf", "最大公因數", { sm: true });
    h += "。</p>";
    h += "</div>";

    /* 倍數一邊 */
    h += '<div class="side side-multiple"><h3 class="side-title">列舉倍數</h3>';
    h += '<p class="line lbl-multiple"><strong>' + P.a + " 的最初 " + MULT_COUNT + " 個倍數</strong></p>";
    if (ro) h += hidden ? seqSlotsBlank(MULT_COUNT) : seqFixed(firstMultiples(P.a, MULT_COUNT), false);
    else h += seqSlots(pre + "mA", MULT_COUNT, P.a + " 的倍數", false);
    h += '<p class="line lbl-multiple"><strong>' + P.b + " 的最初 " + MULT_COUNT + " 個倍數</strong></p>";
    if (ro) h += hidden ? seqSlotsBlank(MULT_COUNT) : seqFixed(firstMultiples(P.b, MULT_COUNT), false);
    else h += seqSlots(pre + "mB", MULT_COUNT, P.b + " 的倍數", false);
    h += '<p class="line">在上面兩列中，找出 ' + P.a + " 和 " + P.b + " 的公倍數（最少寫出最小的一個）：</p>";
    if (ro) h += hidden ? seqSlotsBlank(2) : seqFixed(commonMultiplesShown(P.a, P.b, MULT_COUNT), true);
    else h += growList(pre + "cm", "公倍數");
    h += '<p class="line line-big">' + P.a + " 和 " + P.b + " 的最小公倍數（L.C.M.）是 ";
    if (ro) h += hidden ? "？" : '<strong class="lbl-lcm">' + P.lcm + "</strong>";
    else h += slot(pre + "lcm", "最小公倍數", { sm: true });
    h += "。</p>";
    h += "</div>";
    h += '<div class="vs-mid">vs</div>';
    h += "</div>";
    return h;
  }
  function seqSlotsBlank(n) {
    var items = [];
    for (var i = 0; i < n; i++) items.push('<span class="slot ro">？</span>');
    return '<div class="seq-row">' + seqHTML(items, true) + "</div>";
  }

  function checkListing(P, pre) {
    clearMarks(pre);
    var msgs = [];
    var tA = checkT(P.a, pre + "tA", scanCount(pre + "tA", "pair"));
    var tB = checkT(P.b, pre + "tB", scanCount(pre + "tB", "pair"));
    msgs = msgs.concat(tA.msgs, tB.msgs);
    var cf = commonFactors(P.a, P.b);
    var c = checkSet(pre + "cf", scanCount(pre + "cf", "slot"), cf, P.a + " 和 " + P.b + " 的公因數");
    if (!c.ok) {
      var wroteNone = false;
      for (var i = 0; i < scanCount(pre + "cf", "slot"); i++) if (slotNum(pre + "cf" + i) === 0) wroteNone = true;
      c.msgs = c.msgs.map(function (m) { return m.replace("公因數漏了", "公因數漏了 "); });
      msgs = msgs.concat(c.msgs);
      if (cf.indexOf(1) !== -1 && c.vals.indexOf(1) === -1) {
        msgs.push("提示：1 是任何正整數的因數，所以 1 一定是 " + P.a + " 和 " + P.b + " 的公因數。");
      }
      if (wroteNone) msgs.push("0 不是公因數。");
    }
    var hcfV = slotNum(pre + "hcf");
    if (hcfV === null) { state.marks[pre + "hcf"] = "bad"; msgs.push("請填寫最大公因數（H.C.F.）。"); }
    else if (hcfV === P.hcf) state.marks[pre + "hcf"] = "ok";
    else {
      state.marks[pre + "hcf"] = "bad";
      if (hcfV === 0) msgs.push("H.C.F. 不會是 0。1 是任何正整數的因數，所以兩個數一定有公因數 1。");
      else if (hcfV === P.lcm) msgs.push("最大公因數（H.C.F.）和最小公倍數（L.C.M.）好像對調了：H.C.F. 是公因數中最大的一個。");
      else if (cf.indexOf(hcfV) !== -1) msgs.push(hcfV + " 是公因數，但不是最大的公因數。");
      else msgs.push(hcfV + " 不是 " + P.a + " 和 " + P.b + " 的公因數。");
    }
    var mA = checkSeq(P.a, pre + "mA", MULT_COUNT);
    var mB = checkSeq(P.b, pre + "mB", MULT_COUNT);
    msgs = msgs.concat(mA.msgs, mB.msgs);
    var cmVals = [];
    var cmExtra = [];
    for (var ci = 0; ci < scanCount(pre + "cm", "slot"); ci++) {
      var cv = slotNum(pre + "cm" + ci);
      if (cv === null) continue;
      cmVals.push(cv);
      if (cv > 0 && cv % P.a === 0 && cv % P.b === 0) state.marks[pre + "cm" + ci] = "ok";
      else { state.marks[pre + "cm" + ci] = "bad"; cmExtra.push(cv); }
    }
    if (cmVals.length === 0) msgs.push("請在兩列倍數中找出 " + P.a + " 和 " + P.b + " 的公倍數。");
    else if (cmExtra.length) msgs.push(joinNums(uniqSorted(cmExtra)) + " 不是 " + P.a + " 和 " + P.b + " 的公倍數。");
    if (cmVals.length && cmVals.indexOf(P.lcm) === -1 && !cmExtra.length) msgs.push("已寫的是 " + P.a + " 和 " + P.b + " 的公倍數，但還未寫出最小的一個公倍數，請再比較兩列倍數。");
    var cmFreq = {};
    cmVals.forEach(function (v) { cmFreq[v] = (cmFreq[v] || 0) + 1; });
    Object.keys(cmFreq).forEach(function (k) {
      if (cmFreq[k] > 1) msgs.push(k + " 寫了" + (cmFreq[k] === 2 ? "兩" : cmFreq[k]) + "次：同一個數只寫一次。");
    });
    var lcmV = slotNum(pre + "lcm");
    if (lcmV === null) { state.marks[pre + "lcm"] = "bad"; msgs.push("請填寫最小公倍數（L.C.M.）。"); }
    else if (lcmV === P.lcm) state.marks[pre + "lcm"] = "ok";
    else {
      state.marks[pre + "lcm"] = "bad";
      if (lcmV === P.hcf) msgs.push("最大公因數（H.C.F.）和最小公倍數（L.C.M.）好像對調了：L.C.M. 是公倍數中最小的一個。");
      else if (lcmV % P.a === 0 && lcmV % P.b === 0) msgs.push(lcmV + " 是公倍數，但不是最小的公倍數。");
      else msgs.push(lcmV + " 不是 " + P.a + " 和 " + P.b + " 的公倍數。");
    }
    var ok = msgs.length === 0;
    return { ok: ok, msgs: msgs };
  }

  /* ===================== 短除法（兩個數，同一條短除式） ===================== */
  var DIV_CHOICES = [2, 3, 5, 7, 11];

  function sdInputs(P, pre) {
    var pick = state.choice[pre + "div"];
    var divHTML;
    if (pick === "none") divHTML = '<span class="sd-none">沒有共同的<br>質數除數</span>';
    else if (pick) divHTML = '<span class="sd-fixed">' + pick + "</span>";
    else divHTML = '<span class="slot ro">？</span>';
    var bot = (pick === "none")
      ? ['<span class="sd-fixed sd-remain">' + P.a + "</span>", '<span class="sd-fixed sd-remain">' + P.b + "</span>"]
      : [slot(pre + "qA", "下面左邊的數"), slot(pre + "qB", "下面右邊的數")];
    var h = '<div class="sd-wrap">';
    h += '<div class="sd-caption">短除式：左方是共同的質數除數，右方並排兩個數</div>';
    h += sdHTML(divHTML, ['<span class="sd-fixed">' + P.a + "</span>", '<span class="sd-fixed">' + P.b + "</span>"], bot);
    h += '<div class="div-picker" role="group" aria-label="選擇共同的質數除數">';
    DIV_CHOICES.forEach(function (d) { h += choiceBtn(pre + "div", String(d), String(d)); });
    h += choiceBtn(pre + "div", "none", "沒有共同的質數除數", "none");
    h += "</div></div>";

    h += '<div class="contrast">';
    h += '<div class="side side-hcf"><h3 class="side-title">H.C.F. ＝ 共同除數的積</h3>';
    h += '<div class="formula">H.C.F. = ' + slot(pre + "hcf", "短除法的 H.C.F.") + "</div>";
    h += '<p class="note">如果沒有共同的質數除數，也要填寫 H.C.F. 的答案。</p>';
    h += "</div>";
    h += '<div class="side side-lcm"><h3 class="side-title">L.C.M. ＝ 所有除數與餘下各數的積</h3>';
    h += '<div class="formula formula-col"><div class="fl">L.C.M.</div><div class="fl">= ' + slot(pre + "f0", "L.C.M. 算式第 1 個數", { sm: true }) + " × " + slot(pre + "f1", "L.C.M. 算式第 2 個數", { sm: true }) + " × " + slot(pre + "f2", "L.C.M. 算式第 3 個數（可留空）", { sm: true }) + '</div><div class="fl">= ' + slot(pre + "lcm", "短除法的 L.C.M.") + "</div></div>";
    h += '<p class="note">算式要寫出所有除數與餘下各數。如果沒有左方的除數，就把兩個數相乘。用不到的空格可以留空。</p>';
    h += "</div>";
    h += '<div class="vs-mid">vs</div>';
    h += "</div>";
    return h;
  }

  function isPrime(n) {
    if (n < 2) return false;
    for (var i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
  }

  function checkSD(P, pre) {
    clearMarks(pre);
    var msgs = [];
    var pick = state.choice[pre + "div"];
    var noneCase = P.div === null;
    delete state.choiceMark[pre + "div"];
    if (!pick) {
      msgs.push("請先在短除式左方選擇共同的質數除數，或選擇「沒有共同的質數除數」。");
    } else if (noneCase) {
      if (pick !== "none") {
        state.choiceMark[pre + "div"] = "bad";
        var d = parseInt(pick, 10);
        if (P.a % d !== 0 || P.b % d !== 0) msgs.push(d + " 不能同時整除 " + P.a + " 和 " + P.b + "，所以沒有共同的質數除數。");
        else msgs.push("再看看左方的除數。");
      } else state.choiceMark[pre + "div"] = "ok";
    } else {
      if (pick === "none") {
        state.choiceMark[pre + "div"] = "bad";
        msgs.push(P.a + " 和 " + P.b + " 有共同的質數除數，請選出可以同時整除兩數的質數。");
      } else if (parseInt(pick, 10) !== P.div) {
        state.choiceMark[pre + "div"] = "bad";
        var dd = parseInt(pick, 10);
        if (P.a % dd !== 0 || P.b % dd !== 0) msgs.push(dd + " 不能同時整除 " + P.a + " 和 " + P.b + "。");
        else msgs.push(dd + " 可以同時整除兩數，但這裏要用質數除數。");
      } else state.choiceMark[pre + "div"] = "ok";
    }

    /* 下面一列 */
    if (pick && pick !== "none") {
      var qA = slotNum(pre + "qA"), qB = slotNum(pre + "qB");
      if (qA === P.qa && qB === P.qb) { state.marks[pre + "qA"] = "ok"; state.marks[pre + "qB"] = "ok"; }
      else if (qA === P.qb && qB === P.qa && P.qa !== P.qb) {
        state.marks[pre + "qA"] = "bad"; state.marks[pre + "qB"] = "bad";
        msgs.push("下面兩個數左右對調了：左方對應 " + P.a + "，右方對應 " + P.b + "。");
      } else {
        if (qA !== P.qa) state.marks[pre + "qA"] = "bad"; else state.marks[pre + "qA"] = "ok";
        if (qB !== P.qb) state.marks[pre + "qB"] = "bad"; else state.marks[pre + "qB"] = "ok";
        if (qA === null || qB === null) msgs.push("請把除得的結果寫在短除式下面一列。");
        else if (pick && parseInt(pick, 10) === P.div) msgs.push("下面一列不對：請用 " + P.a + " ÷ " + P.div + " 和 " + P.b + " ÷ " + P.div + " 檢查。");
      }
    }

    /* H.C.F. */
    var h = slotNum(pre + "hcf");
    if (h === null) { state.marks[pre + "hcf"] = "bad"; msgs.push("請填寫 H.C.F.。"); }
    else if (h === P.hcf) state.marks[pre + "hcf"] = "ok";
    else {
      state.marks[pre + "hcf"] = "bad";
      if (h === 0) msgs.push("H.C.F. 不會是 0。1 是任何正整數的因數，所以兩個數一定有公因數 1，應寫 H.C.F. = 1。");
      else if (h === P.lcm) msgs.push("H.C.F. 和 L.C.M. 好像對調了：H.C.F. 是共同除數的積。");
      else if (noneCase) msgs.push("沒有共同的質數除數，但仍然有公因數 1，應寫 H.C.F. = 1。");
      else msgs.push("H.C.F. 是共同除數的積，請看看短除式左方的除數。");
    }

    /* L.C.M. 算式 */
    var fs = [];
    for (var i = 0; i < 3; i++) {
      var v = slotNum(pre + "f" + i);
      if (v !== null) fs.push(v);
    }
    var expectedFactors = noneCase ? [P.a, P.b] : [P.div, P.qa, P.qb];
    var prod = fs.reduce(function (x, y) { return x * y; }, 1);
    var lcmV = slotNum(pre + "lcm");
    if (fs.length === 0) {
      msgs.push("請寫出 L.C.M. 的算式：所有除數與餘下各數的積。");
      for (var k = 0; k < 3; k++) state.marks[pre + "f" + k] = "bad";
    } else if (!sameSet(fs, expectedFactors) || fs.length !== expectedFactors.length) {
      var onlyDiv = !noneCase && fs.length === 1 && fs[0] === P.div;
      var missingBottom = expectedFactors.filter(function (e) { return fs.indexOf(e) === -1; });
      if (onlyDiv || (prod !== P.lcm && missingBottom.length && fs.every(function (x) { return expectedFactors.indexOf(x) !== -1; }))) {
        msgs.push("L.C.M. 漏乘了餘下的數：要把左方的除數和下面餘下的各數全部相乘。");
      } else if (prod === P.hcf && P.hcf !== P.lcm) {
        msgs.push("這是 H.C.F. 的算法。L.C.M. 要把所有除數與餘下各數全部相乘。");
      } else if (prod !== P.lcm) {
        msgs.push("L.C.M. 的算式不對：要把所有除數與餘下各數全部相乘。");
      } else {
        msgs.push("L.C.M. 的積對了，但算式中的數應是短除式左方的除數和下面餘下的各數。");
      }
      for (var k2 = 0; k2 < 3; k2++) {
        var vv = slotNum(pre + "f" + k2);
        if (vv !== null && expectedFactors.indexOf(vv) === -1) state.marks[pre + "f" + k2] = "bad";
      }
    }
    if (lcmV === null) { state.marks[pre + "lcm"] = "bad"; msgs.push("請填寫 L.C.M. 的答案。"); }
    else if (lcmV === P.lcm) state.marks[pre + "lcm"] = "ok";
    else {
      state.marks[pre + "lcm"] = "bad";
      if (lcmV === P.hcf) msgs.push("H.C.F. 和 L.C.M. 好像對調了。");
      else if (fs.length && prod !== lcmV) msgs.push("L.C.M. 的答案和算式的積不相同，請重新計算。");
    }
    return { ok: msgs.length === 0, msgs: msgs };
  }

  function sdMethodGuide() {
    return '<div class="sd-legend">' +
      '<span class="legend-item legend-hcf">H.C.F. ＝ 共同除數的積（短除式左方）</span>' +
      '<span class="legend-item legend-lcm">L.C.M. ＝ 所有除數與餘下各數的積（左方和下面一列）</span>' +
      "</div>";
  }

  /* 短除法示範（10 和 15），先遮蓋答案 */
  function sdDemo(P, revealed) {
    var h = '<div class="sd-wrap">';
    if (!revealed) {
      h += sdHTML('<span class="slot ro">？</span>', ['<span class="sd-fixed">' + P.a + "</span>", '<span class="sd-fixed">' + P.b + "</span>"], ['<span class="slot ro">？</span>', '<span class="slot ro">？</span>']);
      h += '<p class="line">H.C.F. = ？　　L.C.M. = ？ × ？ × ？ = ？</p>';
    } else {
      h += sdFixed(P.div, P.a, P.b, P.qa, P.qb, { markDiv: true });
      h += '<p class="line line-big"><span class="lbl-hcf">H.C.F. = ' + P.div + "</span>　　<span class=\"lbl-lcm\">L.C.M. = " + P.div + " × " + P.qa + " × " + P.qb + " = " + P.lcm + "</span></p>";
      h += sdMethodGuide();
    }
    h += "</div>";
    return h;
  }

  /* ===================== 兩法對照 ===================== */
  function methodCompareTable(P, key, revealed) {
    var h = '<table class="cmp-table"><tr><th></th><th class="th-hcf">列舉法</th><th class="th-lcm">短除法</th></tr>';
    h += '<tr><td class="row-h">最大公因數<br>（H.C.F.）</td><td>' + (revealed ? "<strong>" + P.hcf + "</strong>" : "？") + "</td><td>" + (revealed ? "<strong>" + P.hcf + "</strong>" : "？") + "</td></tr>";
    h += '<tr><td class="row-h">最小公倍數<br>（L.C.M.）</td><td>' + (revealed ? "<strong>" + P.lcm + "</strong>" : "？") + "</td><td>" + (revealed ? "<strong>" + P.lcm + "</strong>" : "？") + "</td></tr>";
    h += "</table>";
    h += contrastQ(key + "same", P.a + " 和 " + P.b + "：兩種方法求得的 H.C.F. 相同嗎？L.C.M. 相同嗎？", [["same", "兩法的答案相同"], ["diff", "兩法的答案不同"]]);
    return h;
  }

  function checkSame(P, key, group) {
    delete state.choiceMark[group];
    if (state.choice[group] === undefined) return { ok: false, msgs: ["請選擇兩法的答案是否相同。"] };
    if (state.choice[group] === "same") { state.choiceMark[group] = "ok"; return { ok: true, msgs: [] }; }
    state.choiceMark[group] = "bad";
    return { ok: false, msgs: ["對照上表：列舉法和短除法求得的 H.C.F. 相同，L.C.M. 也相同。"] };
  }

  /* ===================== 第二部分 ===================== */
  var Q2_ROWS = { 1: 1, 2: 1, 9: 2, 13: 1, 15: 2, 21: 2, 25: 2 };
  function q2Row(item) {
    var n = item.n;
    var pre = "q2t" + n;
    var cls = "jrow";
    var cm = state.choiceMark["q2j" + n];
    if (cm === "ok") cls += " is-ok";
    if (cm === "bad") cls += " is-bad";
    var h = '<div class="' + cls + '">';
    h += '<div class="jfactors"><div class="jf-label">用列舉法（T 型圖）<br>列出 ' + n + " 的所有因數</div>";
    h += '<div class="tchart-wrap t-unit">' + tchartEditable(n, pre, scanCount(pre, "pair")) + growControls(pre, "pair") + "</div>";
    h += "</div>";
    h += '<div class="jright">';
    h += '<div class="jcount">共有 ' + slot("q2c" + n, n + " 的因數個數", { sm: true }) + " 個因數</div>";
    h += '<div class="jjudge"><div class="jf-label">判斷</div><div class="choices">';
    h += choiceBtn("q2j" + n, "prime", "質數", "ch-prime");
    h += choiceBtn("q2j" + n, "comp", "合成數", "ch-comp");
    h += choiceBtn("q2j" + n, "neither", "兩者都不是", "ch-neither");
    h += "</div></div></div>";
    var rm = state.fb["q2row" + n];
    if (rm) h += '<div class="row-msg ' + rm.type + '">' + rm.html + "</div>";
    h += "</div>";
    return h;
  }

  function p2DefinitionRef() {
    return '<div class="ref-box"><h3>定義參考（重溫）</h3><ul>' +
      "<li>大於 1 且因數只有 1 和它本身的是<strong>質數</strong>。</li>" +
      "<li>大於 1 且還有其他因數的是<strong>合成數</strong>。</li>" +
      "<li><strong>1</strong> 既不是質數也不是合成數。</li>" +
      "</ul></div>";
  }

  function renderP2(i) {
    if (i === 0) return p2Q2();
    return p2Q3();
  }

  function p2Q2() {
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-q">第 2 題</span>判斷下列各數是質數還是合成數</h2>';
    h += p2DefinitionRef();
    h += '<p class="lead">先用列舉法（T 型圖）列出每個數的所有因數，數一數有多少個，再判斷。</p>';
    h += '<div class="judge-list">';
    DATA.q2.forEach(function (it) { h += q2Row(it); });
    h += "</div>";
    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="p2q2">檢查</button>';
    h += '<button type="button" class="btn btn-ghost" data-act="clear" data-prefix="q2">清除重填</button></div>';
    h += fbHTML("p2-0");
    if (isDone("p2", 0)) {
      h += '<div class="callout callout-key"><strong>對照：質數 vs 合成數（按因數的個數）</strong>';
      h += '<table class="cmp-table"><tr><th>數目</th><th>所有因數</th><th>因數個數</th><th>判斷</th></tr>';
      DATA.q2.forEach(function (it) {
        var f = factorsOf(it.n);
        h += "<tr><td><strong>" + it.n + "</strong></td><td>" + f.join("、") + "</td><td>" + f.length + "</td><td>" + CATS[it.cat] + "</td></tr>";
      });
      h += "</table>";
      h += '<ul class="points"><li>因數<strong>只有 2 個</strong>（1 和它本身）的數是質數。</li><li>因數<strong>多於 2 個</strong>的數是合成數。</li><li><strong>1 只有 1 個</strong>因數，所以 1 既不是質數也不是合成數。</li></ul>';
      h += "</div>";
    }
    h += "</div>";
    return h;
  }

  function checkP2Q2() {
    clearMarks("q2");
    var allOk = true;
    var wrongCount = 0;
    DATA.q2.forEach(function (it) {
      var n = it.n;
      var pre = "q2t" + n;
      var f = factorsOf(n);
      var msgs = [];
      var s = checkT(n, pre, scanCount(pre, "pair"));
      msgs = msgs.concat(s.msgs);
      var c = slotNum("q2c" + n);
      if (c === null) { state.marks["q2c" + n] = "bad"; msgs.push("請數一數 " + n + " 有多少個因數。"); }
      else if (c !== f.length) { state.marks["q2c" + n] = "bad"; msgs.push(n + " 的因數個數不對。"); }
      else state.marks["q2c" + n] = "ok";
      var g = "q2j" + n;
      delete state.choiceMark[g];
      if (state.choice[g] === undefined) msgs.push("請判斷 " + n + " 是質數、合成數，還是兩者都不是。");
      else if (state.choice[g] === it.cat) state.choiceMark[g] = "ok";
      else {
        state.choiceMark[g] = "bad";
        if (n === 1) msgs.push("1 只有 1 個因數，1 既不是質數也不是合成數。");
        else if (n === 2) msgs.push("2 的因數只有 1 和 2，共 2 個，所以 2 是質數。");
        else if (it.cat === "prime") msgs.push(n + " 的因數只有 1 和 " + n + "，共 2 個，所以是質數。");
        else msgs.push(n + " 除了 1 和 " + n + "，還有其他因數，所以是合成數。");
      }
      if (msgs.length) {
        allOk = false; wrongCount++;
        state.fb["q2row" + n] = { type: "bad", html: msgs.join(" ") };
      } else {
        state.fb["q2row" + n] = { type: "ok", html: "✓ " + n + " 的所有因數是 " + joinNums(f) + "，共 " + f.length + " 個：" + CATS[it.cat] + "。" };
      }
    });
    if (allOk) {
      setDone("p2", 0);
      setFb("p2-0", "ok", "✓ 七個數全部正確！下面把七個數放在一起對照。", []);
    } else {
      setFb("p2-0", "bad", "有 " + wrongCount + " 個數需要再檢查，請看每行下面的提示。", []);
    }
  }

  /* 第 3 題：單個數的短除法（質因數分解的記錄） */
  function p2Q3() {
    var key = "p2-1";
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-q">第 3 題</span>用短除法把 15 寫成質數相乘，並對照 13 和 1</h2>';
    h += '<p class="note">這裏的短除法是把<strong>一個數</strong>寫成質數相乘的記錄。第三部分的短除法是用<strong>同一條短除式</strong>同時求一對數的 H.C.F. 和 L.C.M.，兩者用途不同，但都是短除法。</p>';

    h += '<div class="sd-wrap"><div class="sd-caption">15 的短除法（一個數）</div>';
    var pick = state.choice["q3div"];
    var dh = pick ? '<span class="sd-fixed">' + pick + "</span>" : '<span class="slot ro">？</span>';
    h += sdHTML(dh, ['<span class="sd-fixed">15</span>', ""], [slot("q3q", "15 除得的結果"), ""], { cls: "sd-single" });
    h += '<div class="div-picker" role="group" aria-label="選擇除數">';
    [2, 3, 5, 7].forEach(function (d) { h += choiceBtn("q3div", String(d), String(d)); });
    h += "</div>";
    h += '<div class="formula">15 = ' + slot("q3p0", "15 的第一個質因數") + " × " + slot("q3p1", "15 的第二個質因數") + "</div>";
    h += "</div>";

    h += '<h3 class="step-title" style="font-size:23px">對照三個數：15、13、1</h3>';
    h += '<div class="contrast three">';
    /* 15 */
    h += '<div class="side side-comp"><h3 class="side-title">15</h3>';
    h += '<p class="line">15 的所有因數：' + growList("q3f15-", "15 的因數") + "</p>";
    h += '<div class="choices">' + choiceBtn("q3j15", "prime", "質數", "ch-prime") + choiceBtn("q3j15", "comp", "合成數", "ch-comp") + choiceBtn("q3j15", "neither", "兩者都不是", "ch-neither") + "</div>";
    h += "</div>";
    /* 13 */
    h += '<div class="side side-prime"><h3 class="side-title">13</h3>';
    h += '<p class="line">13 的所有因數：' + growList("q3f13-", "13 的因數") + "</p>";
    h += '<p class="line">比 13 小的質數：2、3、5、7、11。13 可以被它們整除嗎？</p>';
    h += '<div class="choices">' + choiceBtn("q3d13", "yes", "可以被其中一個整除") + choiceBtn("q3d13", "no", "都不能整除") + "</div>";
    h += '<div class="choices" style="margin-top:8px">' + choiceBtn("q3j13", "prime", "質數", "ch-prime") + choiceBtn("q3j13", "comp", "合成數", "ch-comp") + choiceBtn("q3j13", "neither", "兩者都不是", "ch-neither") + "</div>";
    h += "</div>";
    /* 1 */
    h += '<div class="side side-neutral"><h3 class="side-title">1</h3>';
    h += '<p class="line">1 的所有因數：' + growList("q3f1-", "1 的因數") + "</p>";
    h += '<p class="line">1 可以寫成兩個或以上的質數相乘嗎？</p>';
    h += '<div class="choices">' + choiceBtn("q3d1", "yes", "可以") + choiceBtn("q3d1", "no", "不可以") + "</div>";
    h += '<div class="choices" style="margin-top:8px">' + choiceBtn("q3j1", "prime", "質數", "ch-prime") + choiceBtn("q3j1", "comp", "合成數", "ch-comp") + choiceBtn("q3j1", "neither", "兩者都不是", "ch-neither") + "</div>";
    h += "</div>";
    h += "</div>";

    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="p2q3">檢查</button>';
    h += '<button type="button" class="btn btn-ghost" data-act="clear" data-prefix="q3">清除重填</button></div>';
    h += fbHTML(key);
    if (isDone("p2", 1)) {
      h += '<div class="callout callout-key"><strong>對照重點</strong><ul class="points">';
      h += "<li><strong>合成數</strong>可寫成質數相乘：15 = 3 × 5。</li>";
      h += "<li><strong>質數</strong>不能被比它小的質數整除：13 不能被 2、3、5、7、11 整除。</li>";
      h += "<li><strong>1</strong> 不能這樣分解，1 既不是質數也不是合成數。</li>";
      h += "</ul></div>";
    }
    h += "</div>";
    return h;
  }

  function checkP2Q3() {
    var key = "p2-1";
    clearMarks("q3");
    var msgs = [];
    /* 短除 */
    var pick = state.choice["q3div"];
    delete state.choiceMark["q3div"];
    var q = slotNum("q3q");
    if (!pick) msgs.push("請在 15 的短除式左方選擇一個質數除數。");
    else {
      var d = parseInt(pick, 10);
      if (15 % d !== 0) { state.choiceMark["q3div"] = "bad"; msgs.push(d + " 不能整除 15。"); }
      else {
        state.choiceMark["q3div"] = "ok";
        var exp = 15 / d;
        if (q === null) { state.marks["q3q"] = "bad"; msgs.push("請把 15 ÷ " + d + " 的結果寫在下面。"); }
        else if (q !== exp) { state.marks["q3q"] = "bad"; msgs.push("短除式下面的數不對：15 ÷ " + d + " 不是 " + q + "。"); }
        else state.marks["q3q"] = "ok";
      }
    }
    var p0 = slotNum("q3p0"), p1 = slotNum("q3p1");
    if (p0 === null || p1 === null) { msgs.push("請寫出 15 = □ × □。"); }
    else if (p0 * p1 !== 15) {
      state.marks["q3p0"] = "bad"; state.marks["q3p1"] = "bad";
      msgs.push(p0 + " × " + p1 + " = " + (p0 * p1) + "，不等於 15。");
    } else if (!isPrime(p0) || !isPrime(p1)) {
      state.marks["q3p0"] = "bad"; state.marks["q3p1"] = "bad";
      msgs.push("要把 15 寫成<strong>質數</strong>相乘。" + (!isPrime(p0) ? p0 : p1) + " 不是質數。");
    } else { state.marks["q3p0"] = "ok"; state.marks["q3p1"] = "ok"; }

    /* 三個數的因數 */
    [["q3f15-", 15], ["q3f13-", 13], ["q3f1-", 1]].forEach(function (x) {
      var s = checkSet(x[0], scanCount(x[0], "slot"), factorsOf(x[1]), x[1] + " 的因數");
      msgs = msgs.concat(s.msgs);
    });

    function judge(g, ans, wrongMsg, emptyMsg) {
      delete state.choiceMark[g];
      if (state.choice[g] === undefined) { msgs.push(emptyMsg); return; }
      if (state.choice[g] === ans) state.choiceMark[g] = "ok";
      else { state.choiceMark[g] = "bad"; msgs.push(wrongMsg); }
    }
    judge("q3j15", "comp", "15 = 3 × 5，15 還有因數 3 和 5，所以 15 是合成數。", "請判斷 15。");
    judge("q3d13", "no", "試一試：13 ÷ 2、13 ÷ 3、13 ÷ 5、13 ÷ 7、13 ÷ 11 都不能整除。", "請回答 13 可以被比它小的質數整除嗎？");
    judge("q3j13", "prime", "13 的因數只有 1 和 13，所以 13 是質數。", "請判斷 13。");
    judge("q3d1", "no", "1 只有 1 個因數，不能寫成兩個或以上的質數相乘。", "請回答 1 可以寫成質數相乘嗎？");
    judge("q3j1", "neither", "1 既不是質數也不是合成數。", "請判斷 1。");

    if (msgs.length === 0) {
      setDone("p2", 1);
      setFb(key, "ok", "✓ 全部正確！下面是對照重點。", []);
    } else {
      setFb(key, "bad", "再檢查一下：", msgs);
    }
  }

  /* ===================== 第三、四部分與挑戰：共用步驟 ===================== */
  function pairDemo() {
    var P = DATA.pairs.ex;
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-demo">示範</span>已完成的格式例子：10 和 15</h2>';
    h += '<p class="lead">同一對數，先用列舉法，再用短除法。看看兩種方法的格式，以及兩法的答案。</p>';

    h += '<h3 class="method-h m-list">方法一：列舉法</h3>';
    if (!state.demoReveal.list) {
      h += listingInputs(P, "demo", "demo-hidden");
      h += '<div class="actions"><button type="button" class="btn btn-ghost" data-act="demo-list">顯示列舉法的示範</button></div>';
    } else {
      h += listingInputs(P, "demo", "demo");
      h += '<div class="actions"><button type="button" class="btn btn-ghost" data-act="demo-list">遮蓋列舉法的示範</button></div>';
    }

    h += '<h3 class="method-h m-sd">方法二：短除法（同一條短除式同時求兩個答案）</h3>';
    if (!state.demoReveal.sd) {
      h += sdDemo(P, false);
      h += '<div class="actions"><button type="button" class="btn btn-ghost" data-act="demo-sd">顯示短除法的示範</button></div>';
    } else {
      h += sdDemo(P, true);
      h += '<div class="actions"><button type="button" class="btn btn-ghost" data-act="demo-sd">遮蓋短除法的示範</button></div>';
    }

    if (state.demoReveal.list && state.demoReveal.sd) {
      h += '<div class="callout callout-key">兩種方法都得到：<strong class="big">H.C.F. = ' + P.hcf + "</strong>，<strong class=\"big\">L.C.M. = " + P.lcm + "</strong>。</div>";
      setDone("p3", 0);
    } else {
      h += '<p class="note">兩個示範都顯示後，就可以前往 14 和 21。</p>';
    }
    h += "</div>";
    return h;
  }

  function pairListingStep(p, i, P, pre, title) {
    var key = stepKey(p, i);
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-q">方法一</span>' + title + "</h2>";
    h += '<p class="lead">左邊列出兩個數的<strong class="lbl-factor">所有因數</strong>，找出<strong class="lbl-factor">公因數</strong>和 <strong class="lbl-hcf">H.C.F.</strong>；右邊列出兩個數的<strong class="lbl-multiple">倍數</strong>，找出<strong class="lbl-multiple">公倍數</strong>和 <strong class="lbl-lcm">L.C.M.</strong>。自己填寫，然後按「檢查」。</p>';
    h += listingInputs(P, pre, "edit");
    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="list:' + p + ":" + i + ":" + pre + '">檢查</button>';
    h += '<button type="button" class="btn btn-ghost" data-act="clear" data-prefix="' + pre + '">清除重填</button></div>';
    h += fbHTML(key);
    h += "</div>";
    return h;
  }

  function pairSDStep(p, i, P, pre, title) {
    var key = stepKey(p, i);
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-q">方法二</span>' + title + "</h2>";
    h += '<p class="lead">用<strong>同一條短除式</strong>同時求兩個答案：共同除數的積是 H.C.F.；所有除數與餘下各數的積是 L.C.M.。</p>';
    h += sdMethodGuide();
    h += sdInputs(P, pre);
    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="sd:' + p + ":" + i + ":" + pre + '">檢查</button>';
    h += '<button type="button" class="btn btn-ghost" data-act="clear" data-prefix="' + pre + '" data-group="' + pre + 'div">清除重填</button></div>';
    h += fbHTML(key);
    h += "</div>";
    return h;
  }

  function pairCompareStep(p, i, P, title, extra) {
    var key = stepKey(p, i);
    var h = '<div class="step-card">';
    h += '<h2 class="step-title">兩法對照：' + title + "</h2>";
    h += '<p class="lead">你已經用列舉法和短除法做完 ' + P.a + " 和 " + P.b + "。把兩法的結果並排對照。</p>";
    h += '<div class="contrast">';
    h += '<div class="side side-factor"><h3 class="side-title">列舉法</h3>';
    h += '<div class="tchart-wrap two-t">' + tchartFixed(P.a, factorPairs(P.a)) + tchartFixed(P.b, factorPairs(P.b)) + "</div>";
    h += '<p class="line">' + P.a + " 的倍數：" + firstMultiples(P.a, MULT_COUNT).join("、") + "，……</p>";
    h += '<p class="line">' + P.b + " 的倍數：" + firstMultiples(P.b, MULT_COUNT).join("、") + "，……</p>";
    h += "</div>";
    h += '<div class="side side-multiple"><h3 class="side-title">短除法</h3>';
    h += '<div class="sd-wrap">' + sdFixed(P.div, P.a, P.b, P.div === null ? null : P.qa, P.div === null ? null : P.qb) + "</div>";
    h += "</div>";
    h += '<div class="vs-mid">vs</div>';
    h += "</div>";
    h += methodCompareTable(P, pre_of(p), isDone(p, i));
    if (extra) h += extra.question || "";
    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="cmp:' + p + ":" + i + '">檢查</button></div>';
    h += fbHTML(key);
    if (isDone(p, i)) {
      h += '<div class="callout callout-key">兩種方法都得到：<strong class="big lbl-hcf">H.C.F. = ' + P.hcf + "</strong>，<strong class=\"big lbl-lcm\">L.C.M. = " + P.lcm + "</strong>。</div>";
      if (extra && extra.after) h += extra.after;
    }
    h += "</div>";
    return h;
  }
  function pre_of(p) { return p + "c"; }

  /* 第四部分：澄清「沒有公因數」 */
  function clarify56Question() {
    return contrastQ("p4none", "有同學說：「5 和 6 沒有公因數。」這句話對嗎？", [["right", "對"], ["wrong", "錯"]]);
  }
  function clarify56After() {
    var h = '<div class="callout callout-warn"><strong>對照澄清</strong><p style="margin:6px 0 0">有人說「沒有公因數」是<strong>錯的</strong>。因為 <strong>1 是任何正整數的因數</strong>，所以 5 和 6 一定有公因數 1，應寫 <strong class="big">H.C.F. = 1</strong>。</p>';
    h += '<table class="cmp-table"><tr><th></th><th class="th-hcf">14 和 21</th><th class="th-lcm">5 和 6</th></tr>';
    h += "<tr><td class=\"row-h\">公因數</td><td>1 和 7</td><td>只有 1</td></tr>";
    h += "<tr><td class=\"row-h\">H.C.F.</td><td>7</td><td>1</td></tr>";
    h += "<tr><td class=\"row-h\">短除式左方</td><td>共同的質數除數 7</td><td>沒有共同的質數除數</td></tr>";
    h += "</table>";
    h += "<p style=\"margin:6px 0 0\">沒有共同的<strong>質數</strong>除數，不等於沒有公因數：仍然有公因數 1。</p></div>";
    return h;
  }

  /* 挑戰：說明兩法相同 */
  function whySameQuestion() {
    var h = '<div class="stmt"><p class="stmt-text">為甚麼列舉法和短除法求得的答案必須相同？選出最合適的說明。</p><div class="choices choices-col">';
    h += choiceBtn("p5why", "a", "兩種方法都是找出「同時是兩數的因數」中最大的一個，以及「同時是兩數的倍數」中最小的一個，所以答案必須相同。");
    h += choiceBtn("p5why", "b", "兩種方法用的數不同，所以答案可以不同。");
    h += choiceBtn("p5why", "c", "短除法只求 H.C.F.，列舉法只求 L.C.M.。");
    h += "</div></div>";
    return h;
  }
  function whySameAfter() {
    return '<div class="callout callout-key"><strong>說明</strong><p style="margin:6px 0 0">列舉法把兩個數的所有因數和倍數列出，再找出公因數和公倍數；短除法用共同的質數除數把兩個數同時分解。兩種方法都是找出同時是兩數的因數中最大的一個（H.C.F.），以及同時是兩數的倍數中最小的一個（L.C.M.），所以答案必須相同。</p></div>';
  }

  /* ===================== 第四部分：4 句判斷 ===================== */
  function p4Statements() {
    var key = "p4-3";
    var h = '<div class="step-card">';
    h += '<h2 class="step-title"><span class="badge badge-q">4 句判斷</span>判斷下列句子是對還是錯</h2>';
    DATA.stmts.forEach(function (s, i) {
      var g = "st" + i;
      var cls = "stmt";
      if (state.choiceMark[g] === "ok") cls += " is-ok";
      if (state.choiceMark[g] === "bad") cls += " is-bad";
      h += '<div class="' + cls + '"><p class="stmt-text"><span class="stmt-no">' + (i + 1) + "</span>" + esc(s.text) + "</p>";
      h += '<div class="choices">' + choiceBtn(g, "true", "對") + choiceBtn(g, "false", "錯") + "</div>";
      var rm = state.fb["strow" + i];
      if (rm) h += '<div class="row-msg ' + rm.type + '" style="margin-top:8px">' + rm.html + "</div>";
      h += "</div>";
    });
    h += '<div class="actions"><button type="button" class="btn btn-check" data-act="check" data-check="p4st">檢查</button></div>';
    h += fbHTML(key);
    if (isDone("p4", 3)) {
      h += '<div class="finish"><div class="stars">★ ★ ★</div><h2>你已完成全部必做部分！</h2><p class="lead">我能夠用對照的方法，分辨因數和倍數、質數和合成數，以及最大公因數和最小公倍數。</p></div>';
    }
    h += "</div>";
    return h;
  }
  function checkP4Statements() {
    var allOk = true;
    DATA.stmts.forEach(function (s, i) {
      var g = "st" + i;
      delete state.choiceMark[g];
      var chosen = state.choice[g];
      if (chosen === undefined) {
        allOk = false;
        state.fb["strow" + i] = { type: "bad", html: "還未作答。" };
        return;
      }
      var isTrue = chosen === "true";
      if (isTrue === s.ans) {
        state.choiceMark[g] = "ok";
        state.fb["strow" + i] = { type: "ok", html: "✓ 正確。理由：" + s.why };
      } else {
        allOk = false;
        state.choiceMark[g] = "bad";
        state.fb["strow" + i] = { type: "bad", html: "再看看。理由：" + s.why };
      }
    });
    if (allOk) {
      setDone("p4", 3);
      setFb("p4-3", "ok", "✓ 4 句全部判斷正確！", []);
    } else {
      setFb("p4-3", "bad", "有句子需要再判斷，請看每句下面的理由。", []);
    }
  }

  /* ===================== 各部分步驟分配 ===================== */
  var RENDER = {
    p1: renderP1,
    p2: renderP2,
    p3: function (i) {
      var P = DATA.pairs.p3;
      if (i === 0) return pairDemo();
      if (i === 1) return pairListingStep("p3", 1, P, "p3L", "用列舉法找出 14 和 21 的 H.C.F. 和 L.C.M.");
      if (i === 2) return pairSDStep("p3", 2, P, "p3S", "用短除法找出 14 和 21 的 H.C.F. 和 L.C.M.");
      return pairCompareStep("p3", 3, P, "14 和 21");
    },
    p4: function (i) {
      var P = DATA.pairs.p4;
      if (i === 0) return pairListingStep("p4", 0, P, "p4L", "用列舉法找出 5 和 6 的 H.C.F. 和 L.C.M.");
      if (i === 1) return pairSDStep("p4", 1, P, "p4S", "用短除法找出 5 和 6 的 H.C.F. 和 L.C.M.");
      if (i === 2) return pairCompareStep("p4", 2, P, "5 和 6", { question: clarify56Question(), after: clarify56After() });
      return p4Statements();
    },
    p5: function (i) {
      var P = DATA.pairs.p5;
      if (i === 0) return pairListingStep("p5", 0, P, "p5L", "用列舉法找出 22 和 33 的 H.C.F. 和 L.C.M.");
      if (i === 1) return pairSDStep("p5", 1, P, "p5S", "用短除法找出 22 和 33 的 H.C.F. 和 L.C.M.");
      return pairCompareStep("p5", 2, P, "22 和 33", { question: whySameQuestion(), after: whySameAfter() });
    }
  };

  /* ===================== 數字鍵盤 ===================== */
  function visibleSlots() {
    var view = $("view-" + state.view);
    if (!view) return [];
    return Array.prototype.slice.call(view.querySelectorAll("button.slot[data-slot]"));
  }
  function hasSlots() { return visibleSlots().length > 0; }
  function updateKeypad() {
    var kp = $("keypad");
    var show = state.view !== "home" && hasSlots() && state.active !== null;
    kp.hidden = !show;
    document.documentElement.style.setProperty("--keypad-h", show ? (kp.offsetHeight + "px") : "0px");
    document.body.classList.toggle("keypad-open", show);
    if (show) {
      var el = document.querySelector('button.slot[data-slot="' + state.active + '"]');
      var label = el ? el.getAttribute("aria-label") : "";
      $("keypadTarget").textContent = "正在填寫：" + (label || "空格") + "（可用鍵盤上的數字鍵）";
    }
  }
  function setActive(id) {
    state.active = id;
    document.querySelectorAll("button.slot.is-active").forEach(function (b) { b.classList.remove("is-active"); });
    if (id) {
      var el = document.querySelector('button.slot[data-slot="' + id + '"]');
      if (el) el.classList.add("is-active");
    }
    updateKeypad();
    if (id) ensureVisibleAboveKeypad();
  }
  /* 數字鍵盤打開時，把正在填寫的空格及其下方的按鈕捲到鍵盤上方 */
  function ensureVisibleAboveKeypad() {
    var el = document.querySelector('button.slot[data-slot="' + state.active + '"]');
    var kp = $("keypad");
    if (!el || !kp || kp.hidden) return;
    var kpTop = kp.getBoundingClientRect().top;
    var tb0 = document.querySelector(".topbar");
    var topL0 = (tb0 ? tb0.getBoundingClientRect().bottom : 0) + 10;
    var blk = el.closest(".contrast");
    if (blk) {
      var br = blk.getBoundingClientRect();
      var avail = kpTop - 12 - topL0;
      /* 整個對照區塊放得下：把它完整放在頂欄與鍵盤之間 */
      if (br.height <= avail && (br.top < topL0 || br.bottom > kpTop - 12)) {
        window.scrollBy({ top: br.top - topL0, behavior: "smooth" });
        return;
      }
    }
    var er = el.getBoundingClientRect();
    /* 需要露出的範圍：空格本身，加上其下方約 150px（通常是判斷按鈕） */
    var needBottom = er.bottom + 150;
    var tb = document.querySelector(".topbar");
    var topLimit = (tb ? tb.getBoundingClientRect().bottom : 0) + 10;
    var container = el.closest(".contrast") || el.closest(".side") || el.closest(".t-unit") || el.closest(".grow-list");
    if (container) {
      var cr = container.getBoundingClientRect();
      /* 若整個區塊（例如 15、13、1 三欄）能放在頂欄與鍵盤之間，就連區塊一起露出 */
      if (cr.bottom - Math.min(cr.top, er.top) < kpTop - 12 - topLimit) needBottom = Math.max(needBottom, cr.bottom);
    }
    needBottom += 16;
    var limit = kpTop - 12;
    if (needBottom > limit) {
      var dy = needBottom - limit;
      /* 不要把正在填寫的空格捲到頂欄之下 */
      dy = Math.min(dy, Math.max(0, er.top - topLimit));
      if (dy > 1) window.scrollBy({ top: dy, behavior: "smooth" });
    } else if (er.top < topLimit) {
      window.scrollBy({ top: er.top - topLimit - 10, behavior: "smooth" });
    }
  }
  function refreshSlot(id) {
    var el = document.querySelector('button.slot[data-slot="' + id + '"]');
    if (!el) return;
    el.textContent = slotVal(id);
    el.classList.toggle("is-filled", slotVal(id) !== "");
    el.classList.remove("is-ok", "is-bad");
    delete state.marks[id];
  }
  function pressKey(k) {
    if (!state.active) return;
    var id = state.active;
    var v = slotVal(id);
    if (k === "del") v = v.slice(0, -1);
    else if (k === "next") { nextSlot(); return; }
    else if (k === "close") { setActive(null); return; }
    else if (/^[0-9]$/.test(k)) {
      if (v.length >= 4) return;
      if (v === "0") v = "";
      v += k;
    }
    state.slots[id] = v;
    refreshSlot(id);
  }
  function nextSlot() {
    var list = visibleSlots();
    var idx = -1;
    list.forEach(function (b, i) { if (b.getAttribute("data-slot") === state.active) idx = i; });
    if (!list.length) return;
    var n = list[(idx + 1) % list.length];
    setActive(n.getAttribute("data-slot"));
    n.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  /* ===================== 清除 ===================== */
  function clearPrefix(prefix, group) {
    Object.keys(state.slots).forEach(function (k) { if (k.indexOf(prefix) === 0) delete state.slots[k]; });
    clearMarks(prefix);
    if (group) { delete state.choice[group]; delete state.choiceMark[group]; }
    Object.keys(state.fb).forEach(function (k) { if (k.indexOf(prefix) === 0) delete state.fb[k]; });
    Object.keys(state.nSlots).forEach(function (k) { if (k.indexOf(prefix) === 0) delete state.nSlots[k]; });
  }

  /* ===================== 檢查分派 ===================== */
  function pairOf(p) { return DATA.pairs[p]; }

  function runCheck(spec) {
    var parts = spec.split(":");
    if (spec === "p1q1") { checkP1Q1(); return; }
    if (spec === "p1c") { checkP1Contrast(); return; }
    if (spec === "p2q2") { checkP2Q2(); return; }
    if (spec === "p2q3") { checkP2Q3(); return; }
    if (spec === "p4st") { checkP4Statements(); return; }
    if (parts[0] === "list") {
      var p = parts[1], i = parseInt(parts[2], 10), pre = parts[3];
      var r = checkListing(pairOf(p), pre);
      if (r.ok) {
        setDone(p, i);
        setFb(stepKey(p, i), "ok", "✓ 列舉法全部正確！", ["下一步用短除法再做一次，然後比較兩法的結果。"]);
      } else setFb(stepKey(p, i), "bad", "再檢查一下：", r.msgs);
      return;
    }
    if (parts[0] === "sd") {
      var p2 = parts[1], i2 = parseInt(parts[2], 10), pre2 = parts[3];
      var r2 = checkSD(pairOf(p2), pre2);
      if (r2.ok) {
        setDone(p2, i2);
        setFb(stepKey(p2, i2), "ok", "✓ 短除法全部正確！", ["下一步把列舉法和短除法的結果並排對照。"]);
      } else setFb(stepKey(p2, i2), "bad", "再檢查一下：", r2.msgs);
      return;
    }
    if (parts[0] === "cmp") {
      var p3 = parts[1], i3 = parseInt(parts[2], 10);
      var P = pairOf(p3);
      var r3 = checkSame(P, pre_of(p3), pre_of(p3) + "same");
      var msgs = r3.msgs.slice();
      var ok = r3.ok;
      if (p3 === "p4") {
        delete state.choiceMark["p4none"];
        if (state.choice["p4none"] === undefined) { ok = false; msgs.push("請回答：有同學說「5 和 6 沒有公因數」，這句話對嗎？"); }
        else if (state.choice["p4none"] === "wrong") state.choiceMark["p4none"] = "ok";
        else {
          ok = false; state.choiceMark["p4none"] = "bad";
          msgs.push("「5 和 6 沒有公因數」是錯的：1 是任何正整數的因數，所以 5 和 6 有公因數 1，H.C.F. = 1。");
        }
      }
      if (p3 === "p5") {
        delete state.choiceMark["p5why"];
        if (state.choice["p5why"] === undefined) { ok = false; msgs.push("請選出兩法答案為何必須相同的說明。"); }
        else if (state.choice["p5why"] === "a") state.choiceMark["p5why"] = "ok";
        else { ok = false; state.choiceMark["p5why"] = "bad"; msgs.push("再對照兩種方法：它們找的都是公因數中最大的一個和公倍數中最小的一個。"); }
      }
      if (ok) {
        setDone(p3, i3);
        setFb(stepKey(p3, i3), "ok", "✓ 正確！", []);
      } else setFb(stepKey(p3, i3), "bad", "再對照一下：", msgs);
      return;
    }
  }

  /* ===================== 事件 ===================== */
  function bind() {
    document.addEventListener("click", function (e) {
      var t = e.target;
      var slotBtn = t.closest("button.slot[data-slot]");
      if (slotBtn) { setActive(slotBtn.getAttribute("data-slot")); return; }

      var key = t.closest(".key[data-key]");
      if (key) { pressKey(key.getAttribute("data-key")); return; }

      var go = t.closest("[data-go]");
      if (go && !go.disabled) { showView(go.getAttribute("data-go")); return; }

      var st = t.closest("[data-step]");
      if (st && !st.disabled) {
        var sp = st.getAttribute("data-step").split(":");
        state.step[sp[0]] = parseInt(sp[1], 10);
        setActive(null);
        render();
        window.scrollTo(0, 0);
        return;
      }

      var ch = t.closest("[data-choice]");
      if (ch) {
        var g = ch.getAttribute("data-choice");
        state.choice[g] = ch.getAttribute("data-val");
        delete state.choiceMark[g];
        var keep = state.active;
        render();
        if (keep) setActive(keep);
        return;
      }

      var act = t.closest("[data-act]");
      if (!act || act.disabled) return;
      var a = act.getAttribute("data-act");
      var p = state.view;
      if (a === "home") { setActive(null); showView("home"); return; }
      if (a === "prev") {
        state.step[p] = Math.max(0, state.step[p] - 1);
        setActive(null); render(); window.scrollTo(0, 0); return;
      }
      if (a === "next") {
        if (!isDone(p, state.step[p])) return;
        state.step[p] = Math.min(PARTS[p].steps.length - 1, state.step[p] + 1);
        setActive(null); render(); window.scrollTo(0, 0); return;
      }
      if (a === "ex-reset") {
        state.exReveal = 0;
        render(); return;
      }
      if (a === "ex-reveal") {
        state.exReveal = Math.min(3, state.exReveal + 1);
        render(); return;
      }
      if (a === "demo-list") { state.demoReveal.list = !state.demoReveal.list; render(); return; }
      if (a === "demo-sd") { state.demoReveal.sd = !state.demoReveal.sd; render(); return; }
      if (a === "check") {
        runCheck(act.getAttribute("data-check"));
        var keepA = state.active;
        render();
        if (keepA) setActive(keepA);
        var fbk = document.querySelector("#view-" + state.view + " .feedback");
        if (fbk) fbk.scrollIntoView({ block: "nearest", behavior: "smooth" });
        return;
      }
      if (a === "grow-add" || a === "grow-del") {
        var gk = act.getAttribute("data-grow");
        var kind = act.getAttribute("data-kind");
        var init = kind === "pair" ? TROW_INIT : LIST_INIT;
        var cur = scanCount(gk, kind);
        if (a === "grow-add") {
          if (cur < GROW_MAX) state.nSlots[gk] = cur + 1;
        } else if (cur > 1) {
          state.nSlots[gk] = cur - 1;
          /* 刪去最後一格／一對的內容 */
          var last = cur - 1;
          if (kind === "pair") { delete state.slots[gk + "-L" + last]; delete state.slots[gk + "-R" + last]; }
          else delete state.slots[gk + last];
        }
        var keepG = state.active;
        render();
        if (keepG && document.querySelector('button.slot[data-slot="' + keepG + '"]')) setActive(keepG); else setActive(null);
        return;
      }
      if (a === "clear") {
        clearPrefix(act.getAttribute("data-prefix"), act.getAttribute("data-group"));
        render(); return;
      }
      if (a === "rem-check") { remCheck(); return; }
    });

    $("homeBtn").addEventListener("click", function () { setActive(null); showView("home"); });

    document.addEventListener("keydown", function (e) {
      if (!state.active) return;
      if (/^[0-9]$/.test(e.key)) { pressKey(e.key); e.preventDefault(); }
      else if (e.key === "Backspace") { pressKey("del"); e.preventDefault(); }
      else if (e.key === "Enter" || e.key === "Tab") { pressKey("next"); e.preventDefault(); }
      else if (e.key === "Escape") { setActive(null); }
    });
  }

  /* ===================== 餘數檢查工具 ===================== */
  function remToolHTML() {
    return '<div class="rem-row">被除數 ' + slot("remA", "被除數", { sm: true }) +
      " ÷ 除數 " + slot("remB", "除數", { sm: true }) +
      ' <button type="button" class="btn btn-check" data-act="rem-check">檢查餘數</button></div>' +
      '<div class="rem-out" id="remOut" aria-live="polite"></div>' +
      '<p class="rem-note">這個工具只檢查兩數相除的餘數是否為 0（能否整除），不會顯示或算出 H.C.F. 或 L.C.M.。</p>';
  }
  function remCheck() {
    var a = slotNum("remA"), b = slotNum("remB");
    var out = $("remOut");
    if (!out) return;
    if (a === null || b === null) { out.textContent = "請填寫被除數和除數。"; return; }
    if (b === 0) { out.textContent = "除數不能是 0。"; return; }
    var q = Math.floor(a / b), r = a % b;
    out.textContent = a + " ÷ " + b + " = " + q + (r ? " …… " + r : "") + "，" + (r === 0 ? "餘數是 0，可以整除。" : "餘數不是 0，不能整除。");
  }

  /* ===================== 截圖場景（只供拍攝，不影響學生日常開啟） ===================== */
  function fill(id, v) { state.slots[id] = String(v); }
  function fillT(n, prefix) {
    factorPairs(n).forEach(function (pr, r) { fill(prefix + "-L" + r, pr[0]); fill(prefix + "-R" + r, pr[1]); });
  }
  function fillSeq(n, prefix, k) {
    firstMultiples(n, k).forEach(function (v, i) { fill(prefix + i, v); });
  }
  function fillListing(P, pre) {
    fillT(P.a, pre + "tA"); fillT(P.b, pre + "tB");
    commonFactors(P.a, P.b).forEach(function (v, i) { fill(pre + "cf" + i, v); });
    fill(pre + "hcf", P.hcf);
    fillSeq(P.a, pre + "mA", MULT_COUNT); fillSeq(P.b, pre + "mB", MULT_COUNT);
    commonMultiplesShown(P.a, P.b, MULT_COUNT).forEach(function (v, i) { fill(pre + "cm" + i, v); });
    fill(pre + "lcm", P.lcm);
  }
  function fillSD(P, pre) {
    if (P.div === null) state.choice[pre + "div"] = "none";
    else {
      state.choice[pre + "div"] = String(P.div);
      fill(pre + "qA", P.qa); fill(pre + "qB", P.qb);
    }
    fill(pre + "hcf", P.hcf);
    var fs = P.div === null ? [P.a, P.b] : [P.div, P.qa, P.qb];
    fs.forEach(function (v, i) { fill(pre + "f" + i, v); });
    fill(pre + "lcm", P.lcm);
  }

  function applyScene(name) {
    document.body.setAttribute("data-scene", name);
    if (name === "start" || name === "landscape") { showView("home"); return; }
    if (name === "part1") {
      state.exReveal = 3;
      fillT(35, "q1t"); fillSeq(35, "q1m", 5);
      showView("p1"); state.step.p1 = 1; render();
      runCheck("p1q1"); render();
      return;
    }
    if (name === "part2") {
      DATA.q2.forEach(function (it) {
        fillT(it.n, "q2t" + it.n);
        fill("q2c" + it.n, factorsOf(it.n).length);
        state.choice["q2j" + it.n] = it.cat;
      });
      showView("p2"); state.step.p2 = 0; render();
      runCheck("p2q2"); render();
      return;
    }
    if (name === "part3") {
      state.demoReveal.list = true; state.demoReveal.sd = true;
      var P = DATA.pairs.p3;
      fillListing(P, "p3L"); fillSD(P, "p3S");
      setDone("p3", 1);
      showView("p3"); state.step.p3 = 2; render();
      runCheck("sd:p3:2:p3S"); render();
      return;
    }
    if (name === "part4") {
      var Q = DATA.pairs.p4;
      fillListing(Q, "p4L"); fillSD(Q, "p4S");
      setDone("p4", 0); setDone("p4", 1);
      state.choice["p4csame"] = "same";
      state.choice["p4none"] = "wrong";
      showView("p4"); state.step.p4 = 2; render();
      runCheck("cmp:p4:2"); render();
      var clar = document.querySelector("#p4Host .callout-warn");
      if (clar) {
        var top = clar.getBoundingClientRect().bottom + window.scrollY - window.innerHeight + 110;
        window.scrollTo(0, Math.max(0, top));
      }
      return;
    }
    showView("home");
  }

  /* ===================== 自測 ===================== */
  function assert(rows, name, cond, detail) {
    rows.push({ name: name, ok: !!cond, detail: detail || "" });
  }
  function srcWithoutSelftest() {
    var out = $("selftestOut");
    var old = out.textContent;
    out.textContent = "";
    var html = document.documentElement.outerHTML.replace(/<\/?span class="nw">/g, "");
    out.textContent = old;
    return html;
  }
  function allText() {
    /* 收集所有部分、所有步驟的畫面文字 */
    var saved = JSON.stringify({ view: state.view, step: state.step });
    var txt = "";
    var sv = state.view, ss = JSON.parse(JSON.stringify(state.step));
    ["home", "p1", "p2", "p3", "p4", "p5"].forEach(function (v) {
      state.view = v;
      ["home", "p1", "p2", "p3", "p4", "p5"].forEach(function (k) { $("view-" + k).hidden = (k !== v); });
      if (v === "home") { renderHome(); txt += $("view-home").textContent; return; }
      for (var i = 0; i < PARTS[v].steps.length; i++) {
        state.step[v] = i;
        $(v + "Host").innerHTML = RENDER[v](i);
        txt += $("view-" + v).textContent;
      }
    });
    state.view = sv; state.step = ss;
    return txt;
  }

  function resetAll() {
    state.slots = {}; state.marks = {}; state.choice = {}; state.choiceMark = {}; state.fb = {};
    state.done = {}; state.active = null; state.nSlots = {};
    state.step = { p1: 0, p2: 0, p3: 0, p4: 0, p5: 0 };
  }

  function runSelfTest() {
    var rows = [];

    /* 文字規範 */
    var html = srcWithoutSelftest();
    var txt = allText();
    resetAll();
    var both = html + "\n" + txt;
    assert(rows, "沒有「裡」字", both.indexOf("裡") === -1, "");
    assert(rows, "沒有「想一想」", both.indexOf("想一想") === -1, "");
    var noFactor = both.replace(/因數/g, "");
    assert(rows, "沒有把「因數」誤寫成「因素」", noFactor.indexOf("因素") === -1, "");
    assert(rows, "有使用「因數」", both.indexOf("因數") !== -1, "");
    assert(rows, "有使用「裏」", both.indexOf("裏") !== -1, "");
    assert(rows, "沒有「第 N 課」的說法", !/第\s*[0-9０-９一二三四五六七八九十]+\s*課/.test(both), "");
    var defs = [
      "某數同時是兩數的因數，便是這兩數的公因數。",
      "兩個數的公因數中，最大的一個稱為這兩個數的最大公因數，簡稱 H.C.F.（Highest Common Factor）。",
      "某數同時是兩數的倍數，便是這兩數的公倍數。",
      "兩個數的公倍數中，最小的一個稱為這兩個數的最小公倍數，簡稱 L.C.M.（Lowest Common Multiple）。"
    ];
    defs.forEach(function (d, i) { assert(rows, "定義原文 " + (i + 1) + " 有出現", html.indexOf(d) !== -1, d); });
    var banned = [[8, 12], [15, 25], [6, 9], [9, 12], [8, 9], [21, 24], [9, 27], [28, 45], [8, 20], [18, 24], [20, 30], [12, 18], [14, 42], [16, 19]];
    var hit = [];
    banned.forEach(function (pr) {
      var re = new RegExp("(^|[^0-9])" + pr[0] + "\\s*(和|與)\\s*" + pr[1] + "([^0-9]|$)");
      if (re.test(txt)) hit.push(pr.join(" 和 "));
    });
    assert(rows, "畫面沒有使用舊課已用的數對", hit.length === 0, hit.join("；"));
    var used = [DATA.pairs.ex, DATA.pairs.p3, DATA.pairs.p4, DATA.pairs.p5].map(function (P) { return P.a + " 和 " + P.b; });
    assert(rows, "題目數對為 10 和 15、14 和 21、5 和 6、22 和 33", used.join("、") === "10 和 15、14 和 21、5 和 6、22 和 33", used.join("、"));
    assert(rows, "沒有外部資源（CDN）", !/(src|href)="(https?:)?\/\//.test(html), "");

    /* 第一部分 第 1 題 35 */
    resetAll();
    showView("p1"); state.step.p1 = 1;
    fillT(35, "q1t"); fillSeq(35, "q1m", 5);
    render(); runCheck("p1q1");
    assert(rows, "第 1 題 35：正確的 T 型圖和五個倍數 → 通過", isDone("p1", 1), state.fb["p1-1"] && state.fb["p1-1"].html);
    resetAll();
    fill("q1t-L0", 1); fill("q1t-R0", 35); fillSeq(35, "q1m", 5);
    runCheck("p1q1");
    assert(rows, "第 1 題 35：漏了 5 和 7 → 不通過並提示漏了因數", !isDone("p1", 1) && state.fb["p1-1"].html.indexOf("漏了因數") !== -1, state.fb["p1-1"].html);
    resetAll();
    fill("q1t-L0", 1); fill("q1t-R0", 35); fill("q1t-L1", 3); fill("q1t-R1", 7); fillSeq(35, "q1m", 5);
    runCheck("p1q1");
    assert(rows, "第 1 題 35：寫了不是因數的 3 → 不通過", !isDone("p1", 1) && state.fb["p1-1"].html.indexOf("不是 35 的因數") !== -1, state.fb["p1-1"].html);
    resetAll();
    fill("q1t-L0", 1); fill("q1t-R0", 35); fill("q1t-L1", 5); fill("q1t-R1", 5); fillSeq(35, "q1m", 5);
    runCheck("p1q1");
    assert(rows, "第 1 題 35：配對不對（5 配 5）→ 不通過", !isDone("p1", 1), state.fb["p1-1"].html);
    resetAll();
    fillT(35, "q1t"); fill("q1m0", 35); fill("q1m1", 70); fill("q1m2", 105); fill("q1m3", 140);
    runCheck("p1q1");
    assert(rows, "第 1 題 35：倍數少於五個 → 不通過", !isDone("p1", 1) && state.fb["p1-1"].html.indexOf("少於 5 個") !== -1, state.fb["p1-1"].html);
    resetAll();
    fillT(35, "q1t"); fill("q1m0", 35); fill("q1m1", 70); fill("q1m2", 100); fill("q1m3", 140); fill("q1m4", 175);
    runCheck("p1q1");
    assert(rows, "第 1 題 35：倍數寫錯（100）→ 不通過", !isDone("p1", 1), state.fb["p1-1"].html);

    /* 第一部分 對照 */
    resetAll();
    state.choice.c1a = "finite"; state.choice.c1b = "infinite"; state.choice.c1c = "yes"; state.choice.c1d = "yes"; state.choice.c1e = "yes";
    runCheck("p1c");
    assert(rows, "第一部分對照：正確答案 → 通過", isDone("p1", 2), "");
    resetAll();
    state.choice.c1a = "infinite"; state.choice.c1b = "infinite"; state.choice.c1c = "yes"; state.choice.c1d = "yes"; state.choice.c1e = "yes";
    runCheck("p1c");
    assert(rows, "第一部分對照：以為因數無限個 → 不通過", !isDone("p1", 2), "");

    /* 第二部分 第 2 題 */
    resetAll();
    DATA.q2.forEach(function (it) {
      fillT(it.n, "q2t" + it.n);
      fill("q2c" + it.n, factorsOf(it.n).length);
      state.choice["q2j" + it.n] = it.cat;
    });
    runCheck("p2q2");
    assert(rows, "第 2 題：七個判斷全部正確 → 通過", isDone("p2", 0), state.fb["p2-0"] && state.fb["p2-0"].html);
    var expectCats = { 1: "neither", 2: "prime", 9: "comp", 13: "prime", 15: "comp", 21: "comp", 25: "comp" };
    DATA.q2.forEach(function (it) {
      assert(rows, "第 2 題：" + it.n + " 的正確判斷是「" + CATS[expectCats[it.n]] + "」", it.cat === expectCats[it.n], it.cat);
      resetAll();
      DATA.q2.forEach(function (o) {
        fillT(o.n, "q2t" + o.n);
        fill("q2c" + o.n, factorsOf(o.n).length);
        state.choice["q2j" + o.n] = o.n === it.n ? (o.cat === "prime" ? "comp" : "prime") : o.cat;
      });
      runCheck("p2q2");
      assert(rows, "第 2 題：" + it.n + " 判斷錯誤 → 不通過", !isDone("p2", 0), "");
    });

    /* 第 3 題 */
    function fillQ3(div, q, p0, p1) {
      resetAll();
      state.choice.q3div = String(div);
      fill("q3q", q);
      fill("q3p0", p0); fill("q3p1", p1);
      factorsOf(15).forEach(function (v, i) { fill("q3f15-" + i, v); });
      factorsOf(13).forEach(function (v, i) { fill("q3f13-" + i, v); });
      factorsOf(1).forEach(function (v, i) { fill("q3f1-" + i, v); });
      state.choice.q3j15 = "comp"; state.choice.q3d13 = "no"; state.choice.q3j13 = "prime"; state.choice.q3d1 = "no"; state.choice.q3j1 = "neither";
    }
    fillQ3(3, 5, 3, 5); runCheck("p2q3");
    assert(rows, "第 3 題：3｜15，下面 5，15 = 3 × 5 → 通過", isDone("p2", 1), state.fb["p2-1"] && state.fb["p2-1"].html);
    fillQ3(5, 3, 5, 3); runCheck("p2q3");
    assert(rows, "第 3 題：5｜15，下面 3，15 = 5 × 3 → 通過", isDone("p2", 1), state.fb["p2-1"] && state.fb["p2-1"].html);
    fillQ3(3, 5, 1, 15); runCheck("p2q3");
    assert(rows, "第 3 題：15 = 1 × 15（不是質數相乘）→ 不通過", !isDone("p2", 1), state.fb["p2-1"] && state.fb["p2-1"].html);
    fillQ3(3, 5, 3, 5); state.choice.q3j1 = "prime"; runCheck("p2q3");
    assert(rows, "第 3 題：判斷 1 是質數 → 不通過", !isDone("p2", 1), "");

    /* 兩法：14 和 21、5 和 6、22 和 33 */
    [["p3", "p3L", "p3S", 1, 2], ["p4", "p4L", "p4S", 0, 1], ["p5", "p5L", "p5S", 0, 1]].forEach(function (x) {
      var p = x[0], P = DATA.pairs[p];
      var label = P.a + " 和 " + P.b;
      resetAll(); fillListing(P, x[1]); runCheck("list:" + p + ":" + x[3] + ":" + x[1]);
      assert(rows, label + " 列舉法：正確 → 通過", isDone(p, x[3]), state.fb[stepKey(p, x[3])] && state.fb[stepKey(p, x[3])].html);
      resetAll(); fillListing(P, x[1]); fill(x[1] + "hcf", P.lcm); fill(x[1] + "lcm", P.hcf);
      runCheck("list:" + p + ":" + x[3] + ":" + x[1]);
      assert(rows, label + " 列舉法：H.C.F. 和 L.C.M. 對調 → 不通過", !isDone(p, x[3]) && state.fb[stepKey(p, x[3])].html.indexOf("對調") !== -1, "");

      resetAll(); fillSD(P, x[2]); runCheck("sd:" + p + ":" + x[4] + ":" + x[2]);
      assert(rows, label + " 短除法：正確 → 通過", isDone(p, x[4]), state.fb[stepKey(p, x[4])] && state.fb[stepKey(p, x[4])].html);
      resetAll(); fillSD(P, x[2]); fill(x[2] + "hcf", P.lcm); fill(x[2] + "lcm", P.hcf);
      runCheck("sd:" + p + ":" + x[4] + ":" + x[2]);
      assert(rows, label + " 短除法：H.C.F. 和 L.C.M. 對調 → 不通過", !isDone(p, x[4]), "");
    });

    /* 短除法漏乘餘下的數 */
    resetAll(); fillSD(DATA.pairs.p3, "p3S");
    state.slots["p3Sf1"] = ""; state.slots["p3Sf2"] = ""; fill("p3Slcm", 7);
    runCheck("sd:p3:2:p3S");
    assert(rows, "14 和 21 短除法：L.C.M. 只寫 7（漏乘餘下的數）→ 不通過", !isDone("p3", 2) && state.fb["p3-2"].html.indexOf("漏乘") !== -1, state.fb["p3-2"].html);

    /* 5 和 6 不可接受「沒有公因數」 */
    resetAll(); fillListing(DATA.pairs.p4, "p4L"); state.slots["p4Lhcf"] = "0";
    runCheck("list:p4:0:p4L");
    assert(rows, "5 和 6 列舉法：H.C.F. 寫 0 → 不通過", !isDone("p4", 0) && state.fb["p4-0"].html.indexOf("公因數 1") !== -1, state.fb["p4-0"].html);
    resetAll(); fillSD(DATA.pairs.p4, "p4S"); state.slots["p4Shcf"] = "0";
    runCheck("sd:p4:1:p4S");
    assert(rows, "5 和 6 短除法：H.C.F. 寫 0 → 不通過並提示應寫 1", !isDone("p4", 1) && state.fb["p4-1"].html.indexOf("H.C.F. = 1") !== -1, state.fb["p4-1"].html);
    resetAll(); fillSD(DATA.pairs.p4, "p4S"); state.choice["p4Sdiv"] = "2";
    runCheck("sd:p4:1:p4S");
    assert(rows, "5 和 6 短除法：選 2 作共同除數 → 不通過", !isDone("p4", 1), state.fb["p4-1"].html);
    resetAll();
    state.choice["p4csame"] = "same"; state.choice["p4none"] = "right";
    runCheck("cmp:p4:2");
    assert(rows, "5 和 6 對照：認為「沒有公因數」是對的 → 不通過", !isDone("p4", 2), state.fb["p4-2"].html);
    resetAll();
    state.choice["p4csame"] = "same"; state.choice["p4none"] = "wrong";
    runCheck("cmp:p4:2");
    assert(rows, "5 和 6 對照：認為「沒有公因數」是錯的 → 通過", isDone("p4", 2), state.fb["p4-2"].html);
    var clar = clarify56After();
    assert(rows, "5 和 6 做完後有澄清：應寫 H.C.F. = 1", clar.indexOf("H.C.F. = 1") !== -1 && clar.indexOf("沒有公因數」是<strong>錯的</strong>") !== -1, "");

    /* ===== 修正：用字統一為「因數」；可加減空格；重複值 ===== */
    resetAll();
    var zfHtml = srcWithoutSelftest();
    var zfTxt = allText();
    var kpLabel = ($("keypadTarget") || {}).textContent || "";
    var ZWORD = "\u6b63\u56e0\u6578";
    var jsSrc = "";
    try {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", "js/app.js", false);
      xhr.send(null);
      jsSrc = xhr.responseText || "";
    } catch (e) { jsSrc = ""; }
    assert(rows, "畫面與 HTML 沒有「" + ZWORD + "」" + (jsSrc ? "（js/app.js 也沒有）" : "（file:// 未能讀取 js/app.js 原始碼）"),
      zfHtml.indexOf(ZWORD) === -1 && zfTxt.indexOf(ZWORD) === -1 && kpLabel.indexOf(ZWORD) === -1 && jsSrc.indexOf(ZWORD) === -1, "");

    /* 14 和 21 公因數：只填 1、7（後面有空格）→ 正確 */
    resetAll(); fillListing(DATA.pairs.p3, "p3L");
    delete state.slots["p3Lcf2"];
    state.nSlots["p3Lcf"] = 3;
    runCheck("list:p3:1:p3L");
    assert(rows, "14 和 21 列舉法：公因數只填 1、7（第三格空白）→ 通過", isDone("p3", 1), state.fb["p3-1"] && state.fb["p3-1"].html);

    /* 第 3 題：13 只填 1、13；1 只填 1 */
    fillQ3(3, 5, 3, 5);
    delete state.slots["q3f13-2"];
    state.nSlots["q3f13-"] = 3;
    ["q3f1-0", "q3f1-1", "q3f1-2"].forEach(function (id) { delete state.slots[id]; });
    fill("q3f1-1", 1);
    state.nSlots["q3f1-"] = 3;
    runCheck("p2q3");
    assert(rows, "第 3 題：13 的因數只填 1、13；1 的因數只填 1（有空格）→ 通過", isDone("p2", 1), state.fb["p2-1"] && state.fb["p2-1"].html);

    /* 重複值：15 填 1、3、5、5 */
    fillQ3(3, 5, 3, 5);
    state.nSlots["q3f15-"] = 4;
    fill("q3f15-0", 1); fill("q3f15-1", 3); fill("q3f15-2", 5); fill("q3f15-3", 5);
    runCheck("p2q3");
    var dupHtml = (state.fb["p2-1"] && state.fb["p2-1"].html) || "";
    assert(rows, "第 3 題：15 的因數填 1、3、5、5 → 不通過，指出「5 寫了兩次」及「還漏了因數：15」",
      !isDone("p2", 1) && dupHtml.indexOf("5 寫了兩次") !== -1 && dupHtml.indexOf("還漏了因數：15") !== -1, dupHtml);
    /* 公因數重複 */
    resetAll(); fillListing(DATA.pairs.p3, "p3L");
    state.nSlots["p3Lcf"] = 3; fill("p3Lcf2", 7);
    runCheck("list:p3:1:p3L");
    var dupCf = (state.fb["p3-1"] && state.fb["p3-1"].html) || "";
    assert(rows, "14 和 21 列舉法：公因數填 1、7、7 → 不通過，指出「7 寫了兩次」", !isDone("p3", 1) && dupCf.indexOf("7 寫了兩次") !== -1, dupCf);

    /* 加格／刪格 */
    resetAll();
    function cntSlots(prefix) { return document.querySelectorAll('#view-' + state.view + ' button.slot[data-slot^="' + prefix + '"]').length; }
    function clickGrow(key, actName) {
      var b = document.querySelector('button[data-act="' + actName + '"][data-grow="' + key + '"]');
      if (b) b.click();
      return !!b;
    }
    state.view = "p2"; state.step.p2 = 1; render();
    ["home", "p1", "p2", "p3", "p4", "p5"].forEach(function (k) { $("view-" + k).hidden = (k !== "p2"); });
    var g0 = cntSlots("q3f13-");
    var hadAdd = clickGrow("q3f13-", "grow-add");
    var g1 = cntSlots("q3f13-");
    fill("q3f13-2", 13); render();
    clickGrow("q3f13-", "grow-del");
    var g2 = cntSlots("q3f13-");
    var cleared = slotVal("q3f13-2") === "";
    clickGrow("q3f13-", "grow-del");
    var g3 = cntSlots("q3f13-");
    assert(rows, "加格／刪格：13 的因數開始 " + g0 + " 格 → 加一格 " + g1 + " → 刪一格 " + g2 + " → 刪一格 " + g3 + "（最少 1 格）",
      hadAdd && g0 === 2 && g1 === 3 && g2 === 2 && g3 === 1 && cleared, "");
    resetAll();
    state.view = "p3"; state.step.p3 = 1; render();
    ["home", "p1", "p2", "p3", "p4", "p5"].forEach(function (k) { $("view-" + k).hidden = (k !== "p3"); });
    var t0 = document.querySelectorAll('#view-p3 button.slot[data-slot^="p3LtA-L"]').length;
    clickGrow("p3LtA", "grow-add");
    var t1 = document.querySelectorAll('#view-p3 button.slot[data-slot^="p3LtA-L"]').length;
    var tB0 = document.querySelectorAll('#view-p3 button.slot[data-slot^="p3LtB-L"]').length;
    assert(rows, "加對／刪對：14 的 T 型圖開始 " + t0 + " 對 → 加一對 " + t1 + "；21 的 T 型圖不受影響（" + tB0 + " 對）",
      t0 === TROW_INIT && t1 === TROW_INIT + 1 && tB0 === TROW_INIT, "");
    resetAll();

    /* 挑戰說明 */
    resetAll(); state.choice["p5csame"] = "same"; state.choice["p5why"] = "a";
    runCheck("cmp:p5:2");
    assert(rows, "挑戰：說明兩法答案為何相同（正確選項）→ 通過", isDone("p5", 2), "");

    /* 四句判斷 */
    var expStmt = [true, true, true, true];
    DATA.stmts.forEach(function (s, i) {
      assert(rows, "判斷句 " + (i + 1) + " 的正確答案是「" + (expStmt[i] ? "對" : "錯") + "」", s.ans === expStmt[i], s.text);
    });
    resetAll();
    DATA.stmts.forEach(function (s, i) { state.choice["st" + i] = s.ans ? "true" : "false"; });
    runCheck("p4st");
    assert(rows, "4 句判斷：全部答對 → 通過", isDone("p4", 3), "");
    for (var k = 0; k < 4; k++) {
      resetAll();
      DATA.stmts.forEach(function (s, i) { state.choice["st" + i] = (i === k ? !s.ans : s.ans) ? "true" : "false"; });
      runCheck("p4st");
      assert(rows, "4 句判斷：第 " + (k + 1) + " 句答錯 → 不通過", !isDone("p4", 3), "");
    }

    /* 逐步解鎖 */
    resetAll();
    assert(rows, "第 1 題未完成時，對照重點未解鎖", !unlocked("p1", 2), "");

    var failed = rows.filter(function (x) { return !x.ok; });
    var lines = rows.map(function (x) { return (x.ok ? "PASS" : "FAIL") + "  " + x.name + (x.detail ? "  :: " + String(x.detail).replace(/<[^>]+>/g, "") : ""); });
    lines.push("");
    lines.push(failed.length ? ("FAILED " + failed.length + " / " + rows.length) : ("ALL PASSED  " + rows.length + " checks"));
    if (window.__pageErrors && window.__pageErrors.length) lines.push("JS errors: " + window.__pageErrors.join(" | "));
    var out = $("selftestOut");
    out.hidden = false;
    out.textContent = lines.join("\n");
    var bad = failed.length || (window.__pageErrors && window.__pageErrors.length);
    document.body.setAttribute("data-selftest", bad ? "fail" : "pass");
    document.title = (bad ? "SELFTEST FAIL" : "SELFTEST PASS") + " — 小四數學對照溫習";
    window.__SELFTEST__ = { rows: rows, failed: failed, passed: !bad };
    return window.__SELFTEST__;
  }

  /* ===================== 初始化 ===================== */
  function init() {
    $("remToolBody").innerHTML = remToolHTML();
    bind();
    var params = new URLSearchParams(window.location.search);
    if (params.get("selftest") === "1") {
      showView("home");
      runSelfTest();
    } else if (params.get("scene")) {
      applyScene(params.get("scene"));
    } else {
      showView("home");
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
