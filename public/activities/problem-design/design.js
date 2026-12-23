/* =========================================================
   문제 설계 — 놀이공원 알고리즘 비교 모듈 (보드판 지도)
   DesignStudio.mount(root, { content, answers, embedded, onChange, onSolved })
     → { setAnswers(on), reset(), getState(), destroy() }
   - 글·값·정답은 content(= content.js)에서만 읽는다. segs 로 직접 계산한다.
   - 바깥과 주고받기: 수리 센터·예상 스튜디오와 같은 이름(source:"repair-engine").
   ========================================================= */
(function () {
  "use strict";

  function h(tag, cls, attrs, kids) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (var k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k === "on") { for (var ev in attrs[k]) e.addEventListener(ev, attrs[k][ev]); }
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    [].concat(kids || []).forEach(function (c) { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  }
  function spanHTML(s) { var e = h("span"); e.innerHTML = s; return e.firstChild; }
  function hlFrag(text) {
    var frag = document.createDocumentFragment();
    String(text).split(/(\[\[.*?\]\])/).forEach(function (seg) {
      if (/^\[\[.*\]\]$/.test(seg)) frag.append(h("span", "ds-hl", { text: seg.slice(2, -2) }));
      else if (seg) frag.append(document.createTextNode(seg));
    });
    return frag;
  }
  function fill(tmpl, map) { return String(tmpl).replace(/\{(\w+)\}/g, function (_, k) { return map[k] != null ? map[k] : "{" + k + "}"; }); }
  function reducedMotion() { try { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }

  function mount(root, opts) {
    opts = opts || {};
    var C = opts.content || (window.DESIGN_CONTENTS && window.DESIGN_CONTENTS.park);
    var onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
    var onSolved = typeof opts.onSolved === "function" ? opts.onSolved : function () {};

    var SP = {}; C.spots.forEach(function (s) { SP[s.key] = s; });
    var RIDES = C.slotOrder.slice();                 // 상태 자리 순서 = 놀이 기구 네 가지
    var CENTER = { x: C.mapW / 2, y: C.mapH / 2 };
    var PIECE_DX = 18, PIECE_DY = -60;               // 말을 칸 오른쪽 위에 세움
    function assetUrl(f) { return "/activities/problem-design/assets/" + f; }

    // ----- 구간 값 계산 -----
    function segByKeys(a, b) {
      for (var i = 0; i < C.segs.length; i++) {
        var s = C.segs[i];
        if ((s.a === a && s.b === b) || (s.a === b && s.b === a)) return s;
      }
      return null;
    }
    function segVal(a, b, metric) { var s = segByKeys(a, b); return s ? s[metric] : Infinity; }
    function greedy(metric) {               // 현재 위치에서 metric 이 가장 작은 곳부터
      var cur = "gate", remain = RIDES.slice(), order = [];
      while (remain.length) {
        var best = null, bv = Infinity;
        remain.forEach(function (k) { var v = segVal(cur, k, metric); if (v < bv) { bv = v; best = k; } });
        order.push(best); cur = best; remain = remain.filter(function (k) { return k !== best; });
      }
      return order;
    }
    function totals(order) {
      var d = 0, t = 0, c = "gate";
      order.forEach(function (k) { d += segVal(c, k, "d"); t += segVal(c, k, "t"); c = k; });
      return { d: d, t: t };
    }
    var ALGO_A = greedy("d"), ALGO_B = greedy("t");
    var TA = totals(ALGO_A), TB = totals(ALGO_B);
    var FILLVALS = { dA: TA.d, tA: TA.t, dB: TB.d, tB: TB.t };

    // ----- 길 기하(직선/곡선) -----
    function ctrlPoint(s) {                  // 곡선 제어점(직선이면 null)
      if (!s.bow) return null;
      var A = SP[s.a], B = SP[s.b];
      var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len, ny = dx / len;                                   // 수직 단위 벡터
      var away = ((mx - CENTER.x) * nx + (my - CENTER.y) * ny) >= 0 ? 1 : -1; // 판 바깥 방향
      var sign = s.bow > 0 ? away : -away, k = Math.abs(s.bow) * 2;        // 가운데가 bow 만큼 휘게
      return { x: mx + nx * k * sign, y: my + ny * k * sign };
    }
    function pathD(s) {
      var A = SP[s.a], B = SP[s.b], P = ctrlPoint(s);
      if (!P) return "M" + A.x + " " + A.y + " L" + B.x + " " + B.y;
      return "M" + A.x + " " + A.y + " Q" + P.x + " " + P.y + " " + B.x + " " + B.y;
    }
    function pointOn(s, fromKey, f) {         // fromKey 기준 f(0..1) 위치
      var t = s.a === fromKey ? f : 1 - f;
      var A = SP[s.a], B = SP[s.b], P = ctrlPoint(s);
      if (!P) return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
      var u = 1 - t;
      return { x: u * u * A.x + 2 * u * t * P.x + t * t * B.x, y: u * u * A.y + 2 * u * t * P.y + t * t * B.y };
    }

    function stateStr(visited) {
      return RIDES.map(function (k) { return visited.indexOf(k) >= 0 ? "1" : "0"; }).join("");
    }
    function stateSeq(visited) {           // 0000 → ... 누적
      var seq = ["0000"], acc = [];
      visited.forEach(function (k) { acc.push(k); seq.push(stateStr(acc)); });
      return seq;
    }

    function fresh() {
      return {
        answers: !!opts.answers,
        stage: 1,
        s1: { visited: [] },
        s2: { goal: [0, 0, 0, 0], confirmed: false },
        s3: { visited: [] },
        s4: { visited: [] },
        s5: { p1: null, p2: null },
        writeText: "",
        help: 0,
        guide: null,            // {face, text} 덮어쓰기(없으면 기본)
        lastMove: null,         // {from, to} 말 애니메이션
      };
    }
    var st = fresh();

    root.classList.add("ds-root");
    root.innerHTML = "";
    var board = h("div", "ds-board");
    root.append(board);

    // ----- 단계 완료 -----
    function stageDone(n) {
      if (n === 1) return st.s1.visited.length === 4;
      if (n === 2) return st.s2.confirmed;
      if (n === 3) return st.s3.visited.length === 4;
      if (n === 4) return st.s4.visited.length === 4;
      if (n === 5) return st.s5.p1 === "A" && st.s5.p2 === "B";
      return false;
    }
    function firstOpen() { for (var n = 1; n <= 5; n++) if (!stageDone(n)) return n; return 5; }
    function isOpen(n) { return st.answers || n <= firstOpen(); }
    function doneCount() { var c = 0; for (var n = 1; n <= 5; n++) if (stageDone(n)) c++; return c; }
    function finished() { return stageDone(5); }
    function mapStage() { return st.stage === 1 || st.stage === 3 || st.stage === 4; }
    function curVisited() { return st.stage === 1 ? st.s1.visited : st.stage === 3 ? st.s3.visited : st.s4.visited; }
    function curPos(visited) { return visited.length ? visited[visited.length - 1] : "gate"; }

    function emit() {
      onChange({ cur: st.stage, allDone: finished() });
      if (finished()) onSolved();
    }

    // ----- 동작 -----
    function goStage(n) { if (isOpen(n)) { st.stage = n; st.help = 0; st.guide = null; st.lastMove = null; render(); } }
    function clickRideS1(key) {
      if (st.answers || st.stage !== 1) return;
      if (st.s1.visited.indexOf(key) >= 0) return;
      var from = curPos(st.s1.visited);
      st.s1.visited.push(key);
      st.lastMove = { from: from, to: key };
      st.guide = st.s1.visited.length === 4 ? { face: "praise", text: C.guide.s1done } : null;
      render(); emit();
    }
    function toggleGoal(i) {
      if (st.answers || st.stage !== 2 || st.s2.confirmed) return;
      st.s2.goal[i] = st.s2.goal[i] ? 0 : 1;
      render();
    }
    function confirmGoal() {
      if (st.answers || st.stage !== 2) return;
      if (st.s2.goal.join("") === "1111") { st.s2.confirmed = true; st.guide = { face: "praise", text: C.guide.s2right }; }
      else st.guide = { face: "surprise", text: C.guide.s2wrong };
      render(); emit();
    }
    function clickRideAlgo(key, stageNo) {
      var isA = stageNo === 3;
      var sKey = isA ? "s3" : "s4", order = isA ? ALGO_A : ALGO_B, metric = isA ? "d" : "t";
      if (st.answers || st.stage !== stageNo) return;
      var vis = st[sKey].visited;
      if (vis.indexOf(key) >= 0) return;
      var expected = order[vis.length], from = curPos(vis);
      if (key === expected) {
        vis.push(key);
        st.lastMove = { from: from, to: key };
        if (vis.length === 4) {
          st.guide = { face: "praise", text: fill(isA ? C.guide.s3done : C.guide.s4done, isA ? { d: TA.d, t: TA.t } : { d: TB.d, t: TB.t }) };
        } else {
          st.guide = { face: "default", text: fill(isA ? C.guide.s3step : C.guide.s4step, { spot: SP[key].name }) };
        }
      } else {
        var dist = segVal(from, key, metric);
        st.guide = { face: "surprise", text: fill(isA ? C.guide.s3wrong : C.guide.s4wrong, { spot: SP[key].name, n: dist }) };
      }
      render(); emit();
    }
    function retryStage() {
      if (st.answers) return;
      if (st.stage === 1) st.s1.visited = [];
      else if (st.stage === 3) st.s3.visited = [];
      else if (st.stage === 4) st.s4.visited = [];
      st.guide = null; st.lastMove = null;
      render(); emit();
    }
    function pickPurpose(card, opt) {
      if (st.answers || st.stage !== 5) return;
      var pk = card === "p1" ? "p1" : "p2";
      if (card === "p2" && st.s5.p1 !== "A") return;   // 둘째는 첫째를 맞혀야 열림
      if (st.s5[pk] === "A" || st.s5[pk] === "B") {
        var ans = card === "p1" ? "A" : "B";
        if (st.s5[pk] === ans) return;                  // 맞힌 카드는 잠금
      }
      st.s5[pk] = opt;
      render(); emit();
    }
    function toggleHelp() { st.help = (st.help + 1) % 3; render(); }

    // ================= 렌더 조각 =================
    function headerEl() {
      var tabs = C.stages.map(function (name, i) {
        var n = i + 1, done = stageDone(n), on = st.stage === n, open = isOpen(n);
        return h("button", "ds-stage" + (on ? " on" : "") + (done ? " done" : "") + (open ? "" : " locked"),
          { type: "button", disabled: open ? null : "", "aria-disabled": open ? null : "true", on: { click: function () { goStage(n); } } },
          [h("span", "ds-stage-no", { text: done ? "✓" : String(n) }), h("span", "ds-stage-nm", { text: name })]);
      });
      return h("div", "ds-head", null, [
        h("div", "ds-head-l", null, [h("span", "ds-tag", { text: C.labelTag }), h("h2", "ds-title", { text: C.title })]),
        h("div", "ds-stages", null, tabs),
      ]);
    }

    function instrEl() {
      var key = "s" + st.stage;
      var right = null;
      if (st.stage === 3 || st.stage === 4) {
        var label = st.help === 0 ? C.help.btnShow : st.help === 1 ? C.help.btnMore : C.help.btnHide;
        right = h("button", "ds-help-btn", { type: "button", on: { click: toggleHelp } }, label);
      }
      return h("div", "ds-instr-row", null, [
        h("span", "ds-instr-no", { text: String(st.stage) }),
        h("div", "ds-instr", null, [hlFrag(C.instr[key])]),
        right,
      ]);
    }

    function guideEl() {
      var g = st.guide || { face: "default", text: C.guideDefault["s" + st.stage] };
      var faceImg = { "default": "planner-default.png", surprise: "planner-surprise.png", praise: "planner-praise.png" }[g.face];
      var kids = [h("p", "ds-guide-say", { text: g.text })];
      if ((st.stage === 3 || st.stage === 4) && st.help > 0) {
        var lines = [C.help.one]; if (st.help > 1) lines.push(C.help.two);
        kids.push(h("div", "ds-help-box", null, lines.map(function (t) { return h("p", "ds-help-line", { text: "· " + t }); })));
      }
      return h("div", "ds-guide " + g.face, null, [
        h("img", "ds-planner", { src: assetUrl(faceImg), alt: "설계 도우미" }),
        h("div", "ds-guide-body", null, kids),
      ]);
    }

    // ----- 보드판 지도 -----
    var plannerEl = null;
    function mapEl() {
      var stageNo = st.stage, visited = curVisited(), pos = curPos(visited);
      var order = stageNo === 3 ? ALGO_A : stageNo === 4 ? ALGO_B : null;
      var nextKey = order ? order[visited.length] : null;
      var unvisited = RIDES.filter(function (k) { return visited.indexOf(k) < 0; });

      // 지나온 길(연속 구간): 마지막 구간만 진하게
      var travelNodes = ["gate"].concat(visited), traveled = {};
      for (var i = 1; i < travelNodes.length; i++) {
        var ts = segByKeys(travelNodes[i - 1], travelNodes[i]);
        if (ts) traveled[ts.a + "|" + ts.b] = { last: i === travelNodes.length - 1 };
      }
      // 지금 갈 수 있는 길: 현재 위치 → 아직 이용하지 않은 놀이 기구
      var reach = {};
      unvisited.forEach(function (k) { var s = segByKeys(pos, k); if (s) reach[s.a + "|" + s.b] = true; });

      // ---- 길 SVG (흰 디딤돌 → 지나온 길 → 노란 길) ----
      var base = "", past = "", yellow = "";
      C.segs.forEach(function (s) {
        var d = pathD(s), key = s.a + "|" + s.b;
        base += '<path d="' + d + '" class="ds-road-sh"/><path d="' + d + '" class="ds-road-base"/>';
        if (traveled[key]) past += '<path d="' + d + '" class="ds-road-past' + (traveled[key].last ? " last" : "") + '"/>';
        else if (reach[key]) yellow += '<path d="' + d + '" class="ds-road-reach-o"/><path d="' + d + '" class="ds-road-reach"/>';
      });
      var svg = spanHTML('<svg class="ds-roads" viewBox="0 0 ' + C.mapW + ' ' + C.mapH + '" width="' + C.mapW + '" height="' + C.mapH + '">' + base + past + yellow + '</svg>');

      // ---- 팻말 ----
      var signs = C.segs.map(function (s) {
        var key = s.a + "|" + s.b, p = pointOn(s, s.a, s.at != null ? s.at : 0.5);
        var cls = "ds-sign " + (traveled[key] ? "past" : reach[key] ? "reach" : "dim");
        var distBold = stageNo !== 4, timeBold = stageNo !== 3;   // s1 둘 다, s3 거리, s4 시간
        return h("div", cls, { style: "left:" + p.x + "px;top:" + p.y + "px" }, [
          h("b", "ds-sign-d" + (distBold ? " on" : ""), { text: s.d + " " + C.ui.distUnit }),
          h("span", "ds-sign-dot", { text: "·" }),
          h("b", "ds-sign-t" + (timeBold ? " on" : ""), { text: s.t + C.ui.timeUnit }),
        ]);
      });

      // ---- 칸 ----
      var spotsEls = C.spots.map(function (spot) {
        var isRide = !spot.gate, isVisited = visited.indexOf(spot.key) >= 0, isCur = spot.key === pos;
        var clickable = isRide && !st.answers && !isVisited;      // 지도 단계에서 미이용 칸은 모두 누를 수 있음
        var answersNext = st.answers && order && spot.key === nextKey && !isVisited;
        var cls = "ds-spot" + (isVisited ? " used" : "") + (isCur ? " cur" : "") + (spot.gate ? " gate" : "") + (answersNext ? " ans-next" : "");
        var style = "left:" + (spot.x - C.btn / 2) + "px;top:" + (spot.y - C.btn / 2) + "px;width:" + C.btn + "px;height:" + C.btn + "px";
        var labelTx = null, labelCls = "";
        if (spot.gate) { labelTx = C.ui.start; labelCls = "start"; }
        else if (isVisited) { labelTx = C.ui.nth(visited.indexOf(spot.key) + 1); labelCls = "used"; }
        else if (answersNext) { labelTx = C.ui.nextTag; labelCls = "next"; }
        var inner = [];
        if (labelTx) inner.push(h("span", "ds-spot-lb " + labelCls, { text: labelTx }));
        inner.push(h("span", "ds-spot-circ", null, [
          h("img", "ds-spot-img", { src: assetUrl(spot.img), alt: "" }),
          h("span", "ds-spot-nm", { text: spot.name }),
        ]));
        if (clickable) {
          var d = segVal(pos, spot.key, "d"), t = segVal(pos, spot.key, "t");
          var aria = spot.name + ", " + C.ui.ariaFrom + " " + d + " " + C.ui.distUnit + ", " + t + C.ui.timeUnit;
          var handler = stageNo === 1 ? function () { clickRideS1(spot.key); } : function () { clickRideAlgo(spot.key, stageNo); };
          return h("button", cls, { type: "button", style: style, "aria-label": aria, on: { click: handler } }, inner);
        }
        return h("div", cls, { style: style }, inner);
      });

      // ---- 말(설계 도우미) ----
      plannerEl = h("img", "ds-piece", { src: assetUrl("planner-default.png"), alt: "" });
      var pc = SP[pos];
      plannerEl.style.left = (pc.x + PIECE_DX) + "px";
      plannerEl.style.top = (pc.y + PIECE_DY) + "px";

      var mapBox = h("div", "ds-boardmap", { style: "width:" + C.mapW + "px;height:" + C.mapH + "px" },
        [svg].concat(signs).concat(spotsEls).concat([plannerEl]));
      return h("div", "ds-map-frame", null, [mapBox, legendEl()]);
    }

    function legendEl() {
      var L = C.legend, extra = L["s" + st.stage] || L.s1;
      return h("div", "ds-legend", null, [
        h("span", "ds-lg-item", null, [h("span", "ds-lg-bar yellow"), L.reach]),
        h("span", "ds-lg-item", null, [h("span", "ds-lg-bar navy"), L.past]),
        h("span", "ds-lg-sep"),
        h("span", "ds-lg-note", { text: extra }),
      ]);
    }

    function runPieceAnim() {
      var mv = st.lastMove; st.lastMove = null;
      if (!mv || !plannerEl || reducedMotion()) return;     // 이미 도착 위치에 그려 둠
      var s = segByKeys(mv.from, mv.to); if (!s) return;
      var el = plannerEl, start = null, dur = 500;
      function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
      function frame(now) {
        if (el !== plannerEl) return;                       // 그새 다시 렌더됨
        if (start == null) start = now;
        var f = Math.min(1, (now - start) / dur), p = pointOn(s, mv.from, ease(f));
        el.style.left = (p.x + PIECE_DX) + "px"; el.style.top = (p.y + PIECE_DY) + "px";
        if (f < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    // ----- 오른쪽(지도 단계) -----
    function rulePanel() {
      var key = st.stage === 1 ? "mine" : st.stage === 3 ? "algoA" : "algoB";
      var r = C.rules[key], steps = C.algoSteps[key], CN = ["①", "②", "③", "④", "⑤"];
      var list = steps.map(function (tx, i) {
        return h("li", "ds-rule-li", null, [h("span", "ds-rule-num", { text: CN[i] }), h("span", null, { text: tx })]);
      });
      var kids = [h("span", "ds-rule-nm", { text: r.name }), h("ol", "ds-rule-steps", null, list)];
      if (st.answers && (st.stage === 3 || st.stage === 4)) {
        var order = st.stage === 3 ? ALGO_A : ALGO_B;
        kids.push(h("p", "ds-rule-ans", { text: C.ui.answerOrder + order.map(function (k) { return SP[k].name; }).join(" → ") }));
      }
      return h("div", "ds-rule", null, kids);
    }
    // 판·범례 아래 '상태 변화' 한 줄 카드: 상태 칸 5개를 화살표로 이음
    function changeCardEl() {
      var visited = curVisited(), seq = stateSeq(visited);   // seq.length = visited.length + 1
      function digitsOf(ssStr, changedIdx) {
        var out = [];
        for (var d = 0; d < 4; d++) out.push(h("span", "ds-cb-d" + (d === changedIdx ? " on" : ""), { text: ssStr[d] }));
        return out;
      }
      function cellCol(i) {
        var filled = i <= visited.length, cell;
        if (filled) {
          var changedIdx = i >= 1 ? RIDES.indexOf(visited[i - 1]) : -1;   // 이 칸에서 1로 바뀐 자리
          cell = h("div", "ds-cb-cell", null, digitsOf(seq[i], changedIdx));
        } else {
          cell = h("div", "ds-cb-cell empty");
        }
        var cap = i === 0 ? C.ui.cbInit : (i === 4 && visited.length === 4 ? C.ui.cbGoal : null);
        var kids = [cell];
        if (cap) kids.push(h("span", "ds-cb-cap", { text: cap }));
        return h("div", "ds-cb-col", null, kids);
      }
      function arrowCol(moveIdx) {
        var rideKey = visited[moveIdx - 1], done = !!rideKey;    // 그 이동에서 이용한 놀이 기구
        var label = done ? moveIdx + " " + SP[rideKey].name : String(moveIdx);
        return h("div", "ds-cb-arrow" + (done ? "" : " pend"), null, [h("span", "ds-cb-move", { text: label }), h("span", "ds-cb-ln")]);
      }
      var track = [];
      for (var i = 0; i < 5; i++) { if (i >= 1) track.push(arrowCol(i)); track.push(cellCol(i)); }
      return h("div", "ds-changebar", null, [h("span", "ds-cb-label", { text: C.ui.stateChange }), h("div", "ds-cb-track", null, track)]);
    }

    // 오른쪽 칸: 현재 상태(자리 안내판). 방금 1로 바뀐 칸만 '바뀐 자리 표시'
    function currentStatePanel() {
      var visited = curVisited(), ss = stateStr(visited);
      var lastSlot = visited.length ? RIDES.indexOf(visited[visited.length - 1]) : -1;
      var cells = RIDES.map(function (k, i) {
        var v = ss[i];
        return h("div", "ds-cs-cell", null, [
          h("img", "ds-cs-img", { src: assetUrl(SP[k].img), alt: "" }),
          h("span", "ds-cs-v" + (v === "1" ? " on" : "") + (i === lastSlot ? " changed" : ""), { text: v }),
          h("span", "ds-cs-nm", { text: SP[k].name }),
        ]);
      });
      return h("div", "ds-cstate", null, [h("span", "ds-cs-label", { text: C.ui.stateTitle }), h("div", "ds-cs-cells", null, cells)]);
    }
    function distTimePanel() {
      var t = totals(curVisited());
      var dHi = st.stage === 3, tHi = st.stage === 4;
      return h("div", "ds-dt", null, [
        h("div", "ds-dt-box" + (dHi ? " hi" : ""), null, [h("span", "ds-dt-k", { text: C.ui.distLabel }), h("span", "ds-dt-v", { text: t.d + " " + C.ui.distUnit })]),
        h("div", "ds-dt-box" + (tHi ? " hi" : ""), null, [h("span", "ds-dt-k", { text: C.ui.timeLabel }), h("span", "ds-dt-v", { text: t.t + C.ui.timeUnit })]),
      ]);
    }
    function mapRightEl() { return h("div", "ds-map-right", null, [rulePanel(), distTimePanel(), currentStatePanel()]); }

    // ----- 2단계 -----
    function stageTwoEl() {
      var P = C.problem;
      var left = h("div", "ds-two-left", null, [
        h("img", "ds-scene", { src: assetUrl(C.sceneImg), alt: "" }),
        h("div", "ds-two-prob", null, [h("span", "ds-two-k", { text: P.problemTitle }), h("p", null, { text: P.sceneCaption })]),
        h("div", "ds-two-method", null, [
          h("span", "ds-two-k", { text: P.methodTitle }),
          h("div", "ds-method-row", null, [h("span", "ds-mcell", { text: P.zero }), h("span", "ds-mcell", { text: P.one })]),
        ]),
      ]);
      var head = h("tr", null, null, [h("th", null, { text: "" })].concat(RIDES.map(function (k) {
        return h("th", null, null, [h("img", "ds-th-img", { src: assetUrl(SP[k].img), alt: "" }), h("span", null, { text: SP[k].name })]);
      })));
      var initRow = h("tr", null, null, [h("td", "ds-row-k", { text: P.initRow })].concat(RIDES.map(function () { return h("td", null, null, [h("span", "ds-gval", { text: "0" })]); })));
      var goalCells = RIDES.map(function (k, i) {
        var v = st.s2.goal[i];
        return h("td", null, null, [h("button", "ds-gbtn" + (v ? " on" : ""), { type: "button", disabled: st.s2.confirmed || st.answers ? "" : null, on: { click: function () { toggleGoal(i); } } }, String(v))]);
      });
      var goalRow = h("tr", null, null, [h("td", "ds-row-k", { text: P.goalRow })].concat(goalCells));
      var rightKids = [
        h("table", "ds-gtable", null, [h("thead", null, null, [head]), h("tbody", null, null, [initRow, goalRow])]),
      ];
      if (st.answers) rightKids.push(h("div", "ds-two-ans", { text: P.answerTag }));
      rightKids.push(h("button", "ds-confirm", { type: "button", disabled: st.answers ? "" : null, on: { click: confirmGoal } }, P.confirmBtn));
      var right = h("div", "ds-two-right", null, rightKids);
      return h("div", "ds-cols-main", null, [left, right]);
    }

    // ----- 5단계 -----
    function compareEl() {
      var K = C.compare, mine = totals(st.s1.visited);
      function row(k, mv, av, bv) { return h("tr", null, null, [h("td", "ds-cmp-k", { text: k }), h("td", null, { text: mv }), h("td", null, { text: av }), h("td", null, { text: bv })]); }
      var head = h("tr", null, null, [h("th", null, { text: K.corner }), h("th", null, { text: K.colMine }), h("th", null, { text: K.colA }), h("th", null, { text: K.colB })]);
      var table = h("table", "ds-cmp", null, [h("thead", null, null, [head]), h("tbody", null, null, [
        row(K.rowCriteria, K.critMine, K.critA, K.critB),
        row(K.rowDist, mine.d + " " + C.ui.distUnit, TA.d + " " + C.ui.distUnit, TB.d + " " + C.ui.distUnit),
        row(K.rowTime, mine.t + C.ui.timeUnit, TA.t + C.ui.timeUnit, TB.t + C.ui.timeUnit),
      ])]);

      var cards = C.purposes.map(function (p) {
        var pick = st.s5[p.key];
        var locked = p.key === "p2" && st.s5.p1 !== "A" && !st.answers;
        var correct = pick === p.answer;
        var opts = [["A", C.optionA], ["B", C.optionB]].map(function (o) {
          var sel = pick === o[0];
          var isAns = o[0] === p.answer;
          var cls = "ds-opt" + (sel ? " sel" : "") + (sel && isAns ? " ok" : "") + (sel && !isAns ? " redo" : "") + (st.answers && isAns ? " is-correct" : "");
          var optLocked = correct || st.answers;
          var kids = [h("span", "ds-radio"), h("span", null, { text: o[1] })];
          if (st.answers && isAns) kids.push(h("span", "ds-ans-tag", { text: C.ui.answerTag }));
          else if (sel && !isAns) kids.push(h("span", "ds-redo-tag", { text: "다시" }));
          return h("button", cls, { type: "button", disabled: optLocked ? "" : null, on: { click: function () { pickPurpose(p.key, o[0]); } } }, kids);
        });
        var showEx = (pick != null) || st.answers;
        var exText = st.answers ? fill(p.right, FILLVALS) : (pick === p.answer ? fill(p.right, FILLVALS) : fill(p.wrong, FILLVALS));
        var inner = [
          h("div", "ds-pc-head", null, [h("span", "ds-pc-n", { text: p.n }), h("p", "ds-pc-tx", { text: p.text })]),
          h("div", "ds-opts", null, opts),
        ];
        if (showEx) inner.push(h("div", "ds-pc-ex" + ((st.answers || pick === p.answer) ? " ok" : " redo"), { text: exText }));
        return h("div", "ds-pcard" + (locked ? " locked" : ""), null, inner);
      });

      var kids = [h("div", "ds-cols-main", null, [h("div", "ds-cmp-wrap", null, [table]), h("div", "ds-pcards", null, cards)])];
      if (finished()) kids.push(finishEl());
      return h("div", null, null, kids);
    }

    function finishEl() {
      var F = C.finish;
      var ta = h("textarea", "ds-write", { rows: "3" });
      ta.value = st.writeText;
      ta.addEventListener("input", function () { st.writeText = ta.value; });
      return h("div", "ds-finish", null, [
        h("div", "ds-finish-l", null, [h("div", "ds-finish-title", { text: F.title }), h("p", "ds-finish-body", { text: F.body })]),
        h("div", "ds-finish-r", null, [h("label", "ds-write-lb", { text: F.writePrompt }), ta]),
      ]);
    }

    // ----- 설계 노트 -----
    function orderFrag(keys) {
      var f = document.createDocumentFragment();
      keys.forEach(function (k, i) {
        if (i) f.append(h("span", "ds-note-arrow", { text: " → " }));
        f.append(h("span", "ds-note-ride", { text: SP[k].name }));
      });
      return f;
    }
    function orderRow(name, keys, d, t) {
      return h("div", "ds-note-row ds-note-order", null, [
        h("div", "ds-note-nm", { text: name }),
        h("div", "ds-note-ord", null, [orderFrag(keys)]),
        h("div", "ds-note-d", { text: d + " " + C.ui.distUnit }),
        h("div", "ds-note-t", { text: t + C.ui.timeUnit }),
      ]);
    }
    // 기록 수: 문제 · 내 순서 · 알고리즘 ㉮ · 알고리즘 ㉯ · 알아낸 것 (다섯 줄 기준)
    function noteCount() {
      return [stageDone(2), stageDone(1), stageDone(3), stageDone(4), stageDone(5)].filter(Boolean).length;
    }
    function noteHead() {
      return h("div", "ds-note-head", null, [
        h("span", "ds-note-title", { text: C.ui.noteTitle }),
        h("span", "ds-note-count", { text: C.ui.noteCount(noteCount()) }),
      ]);
    }
    function noteEl() {
      var N = C.note;
      if (noteCount() === 0) {
        return h("div", "ds-note empty", null, [noteHead()]);   // 기록 없으면 제목 한 줄 높이로 얇게
      }
      var rows = [];
      if (stageDone(2)) {
        rows.push(h("div", "ds-note-row ds-note-problem", null, [
          h("div", "ds-note-nm", { text: N.nameProblem }),
          h("div", "ds-note-full", null, [
            N.problemInit + " ", h("b", null, { text: stateStr([]) }), " → " + N.problemGoal + " ", h("b", null, { text: stateStr(RIDES) }),
          ]),
        ]));
      }
      var orderRows = [];
      if (stageDone(1)) { var m = totals(st.s1.visited); orderRows.push(orderRow(N.nameMine, st.s1.visited, m.d, m.t)); }
      if (stageDone(3)) orderRows.push(orderRow(N.nameA, ALGO_A, TA.d, TA.t));
      if (stageDone(4)) orderRows.push(orderRow(N.nameB, ALGO_B, TB.d, TB.t));
      if (orderRows.length) {
        rows.push(h("div", "ds-note-ordhead", { text: N.orderHeader }));
        orderRows.forEach(function (r) { rows.push(r); });
      }
      if (stageDone(5)) {
        rows.push(h("div", "ds-note-row ds-note-found", null, [
          h("div", "ds-note-nm", { text: N.nameFound }),
          h("div", "ds-note-full", { text: N.found }),
        ]));
      }
      return h("div", "ds-note", null, [noteHead(), h("div", "ds-note-rows", null, rows)]);
    }

    // ----- 아래 줄 -----
    function bottomEl() {
      var left = [h("span", "ds-done-ct", { text: C.ui.stepDone(doneCount()) })];
      if (mapStage() && curVisited().length) left.push(h("button", "ds-retry", { type: "button", on: { click: retryStage } }, C.ui.retryStep));
      var right;
      if (finished()) right = h("span", "ds-done-msg", { text: C.ui.doneMsg });
      else if (stageDone(st.stage) && st.stage < 5) right = h("button", "ds-next", { type: "button", on: { click: function () { goStage(st.stage + 1); } } }, C.ui.nextStep(C.stages[st.stage]));
      else right = h("span", "ds-lock", { text: C.ui.lockStep });
      return h("div", "ds-bottom", null, [h("div", "ds-bottom-l", null, left), right]);
    }

    // ================= 렌더 =================
    function render() {
      root.classList.toggle("answers", st.answers);
      plannerEl = null;
      board.innerHTML = "";
      if (st.answers) {
        board.append(h("div", "ds-ans-banner", null, [
          spanHTML('<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5c4700" stroke-width="2.4"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>'),
          C.answersBanner,
        ]));
      }
      board.append(headerEl());
      board.append(instrEl());
      board.append(guideEl());

      if (st.stage === 2) board.append(stageTwoEl());
      else if (st.stage === 5) board.append(compareEl());
      else {
        board.append(h("div", "ds-cols-main", null, [h("div", "ds-map-wrap", null, [mapEl()]), mapRightEl()]));
        board.append(changeCardEl());
      }

      board.append(noteEl());
      board.append(bottomEl());

      if (mapStage()) runPieceAnim();
    }

    render();
    emit();

    return {
      setAnswers: function (on) { st.answers = !!on; render(); },
      reset: function () { st = fresh(); render(); emit(); },
      getState: function () { return { cur: st.stage, allDone: finished() }; },
      destroy: function () { root.innerHTML = ""; root.classList.remove("ds-root", "answers"); },
    };
  }

  window.DesignStudio = { mount: mount };
})();
