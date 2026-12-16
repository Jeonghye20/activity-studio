/* =========================================================
   예상 → 실행 → 비교 스튜디오 모듈
   PredictStudio.mount(root, { content, answers, embedded, onChange, onSolved })
     → { setAnswers(on), reset(), getState(), destroy() }
   - 글·값은 content(= content.js)에서만 읽는다.
   - 바깥과 주고받기: 수리 센터와 같은 이름(source:"repair-engine").
   ========================================================= */
(function () {
  "use strict";

  var CW = 490, CH = 452, CX = 245, CY = 226; // 도화지 크기·중심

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

  // 거북이: 가운데에서 오른쪽을 보고 시작, 시계 방향 회전. 한 '이동'이 선 하나
  function buildSteps(innerN, outerN, side, innerRot, outerRot, cx, cy) {
    var segs = [], x = cx, y = cy, head = 0;
    function rad(d) { return d * Math.PI / 180; }
    for (var o = 1; o <= outerN; o++) {
      for (var i = 1; i <= innerN; i++) {
        var nx = x + side * Math.cos(rad(head)), ny = y + side * Math.sin(rad(head));
        segs.push({ x1: x, y1: y, x2: nx, y2: ny, o: o, i: i, innerLast: i === innerN });
        x = nx; y = ny; head += innerRot;
      }
      head += outerRot;
    }
    return segs;
  }

  // 작은 문양 미리보기 SVG (보기 카드용). bbox 에 맞춰 보여 준다.
  function miniSvg(innerN, outerN, side) {
    var segs = buildSteps(innerN, outerN, side, 360 / innerN, 360 / outerN, 0, 0);
    var minX = 0, minY = 0, maxX = 0, maxY = 0;
    segs.forEach(function (s) {
      minX = Math.min(minX, s.x1, s.x2); minY = Math.min(minY, s.y1, s.y2);
      maxX = Math.max(maxX, s.x1, s.x2); maxY = Math.max(maxY, s.y1, s.y2);
    });
    var pad = 6, w = maxX - minX + pad * 2, hh = maxY - minY + pad * 2;
    var lines = segs.map(function (s) {
      return '<line x1="' + (s.x1 - minX + pad) + '" y1="' + (s.y1 - minY + pad) + '" x2="' + (s.x2 - minX + pad) + '" y2="' + (s.y2 - minY + pad) + '" stroke="#1c2a5e" stroke-width="2.4" stroke-linecap="round"/>';
    }).join("");
    return '<svg viewBox="0 0 ' + w + ' ' + hh + '" class="pd-mini">' + lines + '</svg>';
  }

  function mount(root, opts) {
    opts = opts || {};
    var C = opts.content || (window.PREDICT_CONTENTS && window.PREDICT_CONTENTS.pattern);
    var onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
    var onSolved = typeof opts.onSolved === "function" ? opts.onSolved : function () {};
    var embedded = !!opts.embedded;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function freshProb(i) {
      var def = C.problems[i];
      var p = {
        def: def, idx: i, choice: null, k: 0, total: 0, segs: [],
        running: false, ranDone: false, correct: null, done: false,
        innerN: def.innerN || null, outerN: def.outerN || null,
        side: def.side, innerRot: def.innerRot || null, outerRot: def.outerRot || null,
        hi: { move: false, outerTurn: false }, timer: null, robot: "intro",
      };
      if (!def.pick) { // 1·2번: 값이 정해져 있다
        p.innerRot = p.innerRot || 360 / p.innerN;
        p.outerRot = p.outerRot || 360 / p.outerN;
        p.segs = buildSteps(p.innerN, p.outerN, p.side, p.innerRot, p.outerRot, CX, CY);
        p.total = p.innerN * p.outerN;
      }
      return p;
    }
    var st = { cur: 0, answers: !!opts.answers, explainText: "", probs: [0, 1, 2].map(freshProb) };

    root.classList.add("pd-root");
    root.style.setProperty("--brush-img", 'url("/activities/repair/assets/highlight-brush.svg")');
    root.innerHTML = "";
    var board = h("div", "pd-board");
    root.append(board);

    function cur() { return st.probs[st.cur]; }
    function doneCount() { return st.probs.filter(function (p) { return p.done; }).length; }
    function allDone() { return st.probs.every(function (p) { return p.done; }); }
    function explainOk() { return st.explainText.replace(/\s/g, "").length >= 10; }
    function finished() { return allDone() && explainOk(); }

    function emit() {
      onChange({ cur: st.cur, doneCount: doneCount(), allDone: finished() });
      if (finished()) onSolved();
    }

    function clearTimer(p) { if (p.timer) { clearInterval(p.timer); p.timer = null; } p.running = false; }

    // ---- 동작 ----
    function pickChoice(idx) {
      var p = cur();
      if (p.k > 0 && !p.def.pick) return;           // 1·2번: 그리기 시작하면 바꿀 수 없다
      clearTimer(p);
      p.choice = idx;
      if (p.def.pick) {                             // 3번: 고른 값을 블록·변수 칸에 넣고 다시 그릴 준비
        var vc = p.def.valueChoices[idx];
        p.innerN = vc.inner; p.outerN = vc.outer;
        p.innerRot = 360 / p.innerN; p.outerRot = 360 / p.outerN;
        p.segs = buildSteps(p.innerN, p.outerN, p.side, p.innerRot, p.outerRot, CX, CY);
        p.total = p.innerN * p.outerN;
        p.k = 0; p.ranDone = false; p.correct = null; p.done = false;
      }
      p.robot = "afterPredict";
      p.hi = { move: false, outerTurn: false };
      render(); emit();
    }

    function stepOnce() {
      var p = cur();
      if (p.choice == null || p.ranDone) return;
      if (p.k >= p.total) return;
      p.k += 1;
      var s = p.segs[p.k - 1];
      p.hi = { move: true, outerTurn: s.innerLast };
      p.robot = "stepping";
      if (p.k >= p.total) finishRun(p);
      else { render(); emit(); }
    }

    function runAll() {
      var p = cur();
      if (p.choice == null) return;
      if (p.ranDone) { restart(p); return; }
      clearTimer(p);
      if (reduced) { p.k = p.total; finishRun(p); return; }
      p.running = true;
      p.timer = setInterval(function () {
        if (p.k >= p.total) { finishRun(p); return; }
        p.k += 1;
        var s = p.segs[p.k - 1];
        p.hi = { move: true, outerTurn: s.innerLast };
        p.robot = "stepping";
        if (p.k >= p.total) finishRun(p);
        else render();
      }, p.def.stepMs);
    }

    function restart(p) {
      clearTimer(p);
      p.k = 0; p.ranDone = false; p.hi = { move: false, outerTurn: false };
      p.robot = "afterPredict";
      render(); emit();
    }

    function finishRun(p) {
      clearTimer(p);
      p.ranDone = true; p.hi = { move: false, outerTurn: false };
      p.correct = p.choice === p.def.answer;
      if (p.def.pick) p.done = p.correct;   // 3번: 맞아야 마친 것
      else p.done = true;                   // 1·2번: 결과를 보면 넘어간다
      p.robot = p.def.pick && !p.correct ? "wrong3" : (p.correct ? "right" : "wrong");
      render(); emit();
    }

    function gotoProblem(i) {
      clearTimer(cur());
      st.cur = i; render();
    }
    function nextProblem() {
      if (!cur().done) return;
      var nx = st.probs.findIndex(function (p) { return !p.done; });
      if (nx >= 0) gotoProblem(nx);
      else render(); // 모두 마침 → 설명 쓰기
    }

    // ---- 텍스트 파서 (보라 형광펜) ----
    function hlFrag(text) {
      var frag = document.createDocumentFragment();
      text.split(/(\[\[.*?\]\])/).forEach(function (seg) {
        if (/^\[\[.*\]\]$/.test(seg)) frag.append(h("span", "pd-hl", { text: seg.slice(2, -2) }));
        else if (seg) frag.append(document.createTextNode(seg));
      });
      return frag;
    }

    // ---- 블록 렌더 ----
    function numCell(v) { return h("span", "pd-num", { text: String(v) }); }
    function varBlk(label) { return h("span", "pd-var", { text: label }); }
    function calcBlk(label) { return h("span", "pd-calc", null, [C.blk.divide + " ", varBlk(label)]); }

    function moveBlock(p) {
      var kids = [C.blk.moveA + " "];
      kids.push(p.def.variableBlock ? varBlk(C.blk.valLen) : numCell(p.def.moveVal));
      kids.push(" " + C.blk.moveB);
      return h("div", "pd-blk move" + (p.hi.move ? " hi" : ""), null, kids);
    }
    function turnBlock(p, which) { // which: 'inner' | 'outer'
      var kids = [C.blk.turnA + " "];
      if (p.def.variableBlock) kids.push(calcBlk(which === "inner" ? C.blk.valSide : C.blk.valTurn));
      else kids.push(numCell((which === "inner" ? p.def.innerRot : p.def.outerRot) + C.blk.deg));
      kids.push(" " + C.blk.turnB);
      var hi = which === "outer" && p.hi.outerTurn;
      return h("div", "pd-blk move" + (hi ? " hi" : ""), null, kids);
    }
    function repeatTop(p, which) { // 'outer' | 'inner'
      var kids = [];
      if (p.def.variableBlock) kids.push(varBlk(which === "outer" ? C.blk.valTurn : C.blk.valSide));
      else kids.push(numCell(which === "outer" ? p.def.outerN : p.def.innerN));
      kids.push(" " + C.blk.repeat);
      return h("div", "pd-loop-top", null, kids);
    }

    function blockEl(p) {
      var innerLoop = h("div", "pd-loop inner", null, [
        repeatTop(p, "inner"),
        h("div", "pd-loop-body inner", null, [moveBlock(p), turnBlock(p, "inner")]),
      ]);
      var outerLoop = h("div", "pd-loop outer", null, [
        repeatTop(p, "outer"),
        h("div", "pd-loop-body outer", null, [innerLoop, turnBlock(p, "outer")]),
      ]);
      var kids = [
        h("div", "pd-hat", { text: p.def.startHat }),
        h("div", "pd-blk brush", { text: C.blk.drawStart }),
        outerLoop,
      ];
      if (p.def.variableBlock) kids.push(h("div", "pd-blk brush", { text: C.blk.drawStop }));
      return h("div", "pd-code", null, kids);
    }

    // 바깥 n · 안 n 칸
    function countersEl(p) {
      var curOuter = p.k > 0 ? p.segs[p.k - 1].o : 0;
      var curInner = p.k > 0 ? p.segs[p.k - 1].i : 0;
      var outerN = p.outerN || (p.def.target ? p.def.target.outer : 0);
      var innerN = p.innerN || (p.def.target ? p.def.target.inner : 0);
      function row(label, n, filled) {
        var boxes = [];
        for (var i = 1; i <= n; i++) boxes.push(h("span", "pd-cbox" + (i <= filled ? " on" : "")));
        return h("div", "pd-crow", null, [
          h("span", "pd-clabel", { text: label + " " + filled }),
          h("div", "pd-cboxes", null, boxes),
        ]);
      }
      return h("div", "pd-counters", null, [
        row(C.ui.outerLabel, outerN, curOuter),
        row(C.ui.innerLabel, innerN, curInner),
      ]);
    }

    // 변수 칸 (2·3번)
    function varsEl(p) {
      function box(name, val) {
        return h("div", "pd-vbox", null, [h("span", "nm", { text: name }), h("span", "vv", { text: val == null ? "?" : String(val) })]);
      }
      var inner = p.def.pick ? (p.choice != null ? p.innerN : null) : p.def.innerN;
      var outer = p.def.pick ? (p.choice != null ? p.outerN : null) : p.def.outerN;
      return h("div", "pd-vars", null, [
        box(C.ui.varSide, inner), box(C.ui.varLen, p.def.moveVal), box(C.ui.varTurn, outer),
      ]);
    }

    // ---- 도화지 ----
    function canvasEl(p) {
      var parts = ['<svg viewBox="0 0 ' + CW + ' ' + CH + '" class="pd-canvas-svg">'];
      // 3번 흐린 목표 문양
      if (p.def.target) {
        var tg = buildSteps(p.def.target.inner, p.def.target.outer, p.side, 360 / p.def.target.inner, 360 / p.def.target.outer, CX, CY);
        tg.forEach(function (s) { parts.push('<line x1="' + s.x1 + '" y1="' + s.y1 + '" x2="' + s.x2 + '" y2="' + s.y2 + '" stroke="#9db9e8" stroke-width="5" stroke-linecap="round" opacity="0.6"/>'); });
      }
      // 그린 선
      for (var i = 0; i < p.k; i++) {
        var s = p.segs[i];
        var last = i === p.k - 1 && !p.ranDone;
        parts.push('<line x1="' + s.x1 + '" y1="' + s.y1 + '" x2="' + s.x2 + '" y2="' + s.y2 + '" stroke="' + (last ? "#e8590c" : "#1c2a5e") + '" stroke-width="3.2" stroke-linecap="round"/>');
      }
      parts.push('</svg>');
      var kids = [spanHTML(parts.join(""))];
      // 연필
      if (p.choice != null && p.k > 0 && p.k < p.total) {
        var s2 = p.segs[p.k - 1];
        var ang = Math.atan2(s2.y2 - s2.y1, s2.x2 - s2.x1) * 180 / Math.PI;
        var pen = h("div", "pd-pencil", { style: "left:" + (s2.x2 / CW * 100) + "%;top:" + (s2.y2 / CH * 100) + "%;transform:translate(-2px,-100%) rotate(" + ang + "deg)" }, [spanHTML(pencilSvg())]);
        kids.push(pen);
      }
      kids.push(h("span", "pd-tape l"), h("span", "pd-tape r"));
      kids.push(h("span", "pd-drawn", { text: C.ui.drawn(p.k) }));
      return h("div", "pd-paper", null, kids);
    }

    // ---- 예상 카드 ----
    function predictEl(p) {
      var cards;
      if (p.def.shapeChoices) {
        cards = p.def.shapeChoices.map(function (ch, i) { return choiceCard(p, i, spanHTML(miniSvg(ch.inner, ch.outer, ch.side)), ch.label); });
      } else if (p.def.valueChoices) {
        cards = p.def.valueChoices.map(function (ch, i) { return choiceCard(p, i, null, ch.t); });
      } else {
        cards = p.def.choices.map(function (ch, i) { return choiceCard(p, i, null, ch.t); });
      }
      return h("div", "pd-predict", null, [
        h("div", "pd-predict-head", null, [h("span", "pd-tag", { text: C.ui.predictTag }), h("span", "pd-q", { text: p.def.question })]),
        h("div", "pd-choices", null, cards),
      ]);
    }
    function choiceCard(p, i, vis, label) {
      var sel = p.choice === i;
      var cls = "pd-choice" + (sel ? " sel" : "") + (p.def.answer === i ? " is-correct" : "");
      var locked = (p.k > 0 && !p.def.pick) || (p.def.pick && p.done);
      var kids = [];
      if (vis) kids.push(h("div", "pd-choice-vis", null, [vis]));
      kids.push(h("span", "pd-choice-txt", { text: label }));
      kids.push(h("span", "pd-ans-tag", { text: C.ui.answerTag }));
      return h("button", cls, { type: "button", disabled: locked ? "" : null, on: { click: function () { pickChoice(i); } } }, kids);
    }

    // ---- 결과 줄 ----
    function resultEl(p) {
      var show = p.ranDone || st.answers;
      var theme = st.answers ? "" : (p.correct ? "green" : "orange");
      var botKey = p.ranDone ? (p.correct ? "praise" : "surprise") : "default";
      var lines = [];
      if (p.ranDone) {
        lines.push(h("div", "pd-rline", null, [h("span", "pd-rk", { text: C.ui.mine }), h("span", null, { text: minePredict(p) })]));
        lines.push(h("div", "pd-rline", null, [h("span", "pd-rk", { text: C.ui.resultLabel }), h("span", null, { text: resultText(p) })]));
      }
      if (p.ranDone || st.answers) lines.push(h("div", "pd-rexplain", { text: p.def.explain }));
      var robot = p.ranDone
        ? (p.def.pick && !p.correct ? C.robot.wrong3 : (p.correct ? C.robot.right : C.robot.wrong))
        : (p.choice != null ? C.robot.afterPredict : C.robot.intro);
      return h("div", "pd-result " + theme + (show ? " show" : ""), null, [
        h("img", "pd-bot", { src: "/activities/repair/assets/bot-" + botKey + ".png", alt: "조수 로봇" }),
        h("div", "pd-result-body", null, [
          h("div", "pd-robot", null, [hlFrag(robot)]),
          lines.length ? h("div", "pd-rlines", null, lines) : null,
        ]),
      ]);
    }
    function minePredict(p) {
      if (p.choice == null) return "-";
      if (p.def.shapeChoices) return p.def.shapeChoices[p.choice].label;
      if (p.def.valueChoices) return p.def.valueChoices[p.choice].t;
      return p.def.choices[p.choice].t;
    }
    function resultText(p) {
      if (p.def.pick) return p.correct ? p.def.resultSame : p.def.resultDiff;
      return p.def.result;
    }

    // ---- 설명 쓰기 ----
    function explainEl() {
      var show = allDone() || st.answers;
      var wrap = h("div", "pd-explain" + (show ? " show" : ""));
      if (!show) return wrap;
      wrap.append(h("div", "pd-explain-q", { text: C.explain.prompt }));
      var ta = h("textarea", "pd-explain-ta", { rows: "3", placeholder: "안쪽 반복과 바깥쪽 반복이 하는 일을 적어 보세요." });
      ta.value = st.explainText;
      ta.addEventListener("input", function () { st.explainText = ta.value; updateBottom(); emit(); });
      wrap.append(ta);
      if (st.answers) wrap.append(h("div", "pd-explain-ex", null, [h("b", null, { text: "예시 답 " }), C.explain.example]));
      return wrap;
    }

    // ---- 아래 줄 ----
    function bottomEl() {
      var p = cur();
      var right;
      if (finished()) right = h("span", "pd-donemsg", { text: C.ui.doneMsg });
      else if (allDone()) right = h("span", "pd-lock", { text: C.ui.lockExplain });
      else if (p.done) right = h("button", "pd-next ready", { type: "button", on: { click: nextProblem } }, C.ui.nextBtn);
      else right = h("span", "pd-lock", { text: C.ui.lockResult });
      return h("div", "pd-bottom", null, [
        h("span", "pd-progress", null, [progressFrag()]),
        right,
      ]);
    }
    function progressFrag() {
      var t = C.ui.progress(doneCount());
      var m = t.match(/(\D*)(\d+)(.*)/);
      if (!m) return document.createTextNode(t);
      var f = document.createDocumentFragment();
      f.append(document.createTextNode(m[1])); f.append(h("b", null, { text: m[2] })); f.append(document.createTextNode(m[3]));
      return f;
    }
    function updateBottom() {
      var old = board.querySelector(".pd-bottom");
      if (old) old.replaceWith(bottomEl());
    }

    // ---- 버튼 줄(도화지 아래) ----
    function runRowEl(p) {
      var canRun = p.choice != null;
      var step = h("button", "pd-btn-ghost", { type: "button", disabled: canRun && !p.ranDone ? null : "", on: { click: stepOnce } }, C.ui.stepBtn);
      var runLabel = !canRun ? C.ui.lockRun : (p.ranDone ? C.ui.rerunBtn : C.ui.runBtn);
      var run = h("button", "pd-btn-green" + (canRun ? "" : " locked"), { type: "button", disabled: canRun ? null : "", on: { click: runAll } }, runLabel);
      return h("div", "pd-runrow", null, [step, run]);
    }

    // ================= 렌더 =================
    function render() {
      root.classList.toggle("answers", st.answers);
      board.innerHTML = "";
      var p = cur();

      // 정답 보기 띠
      board.append(h("div", "pd-ans-banner", null, [
        spanHTML('<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5c4700" stroke-width="2.4"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>'),
        C.answersBanner,
      ]));

      // 1) 머리 줄
      var tabs = st.probs.map(function (pr, i) {
        return h("button", "pd-tab" + (i === st.cur ? " on" : ""), { type: "button", on: { click: function () { gotoProblem(i); } } },
          [pr.done ? h("span", "tick", { text: "✓" }) : null, pr.def.tab]);
      });
      board.append(h("div", "pd-headrow", null, [
        h("div", "pd-title", null, [spanHTML(patternIconSvg()), h("span", "t", { text: C.title })]),
        h("div", "pd-tabs", null, tabs),
      ]));

      // 2) 예상 칸
      board.append(predictEl(p));

      // 3) 두 칸
      var leftKids = [
        h("div", "pd-codebar", null, [
          h("span", "pd-codebar-l", { text: C.ui.penObj }),
          h("span", "pd-codebar-r", { text: C.ui[p.def.page] }),
        ]),
      ];
      if (p.def.variableBlock) leftKids.push(varsEl(p));
      leftKids.push(blockEl(p));
      leftKids.push(countersEl(p));
      var right = h("div", "pd-col-right", null, [canvasEl(p), runRowEl(p)]);
      board.append(h("div", "pd-cols", null, [h("div", "pd-col-left", null, leftKids), right]));

      // 4) 결과 줄
      board.append(resultEl(p));

      // 5) 설명 쓰기
      board.append(explainEl());

      // 6) 아래 줄
      board.append(bottomEl());
    }

    // ---- SVG ----
    function pencilSvg() {
      return '<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(45 12 12)"><rect x="10.5" y="2" width="3" height="14" fill="#f4b400"/><rect x="10.5" y="2" width="3" height="3" fill="#e86a2b"/><polygon points="10.5,16 13.5,16 12,20" fill="#e3bb8a"/><polygon points="11.4,18.4 12.6,18.4 12,20" fill="#333"/></g></svg>';
    }
    function patternIconSvg() {
      var segs = buildSteps(4, 6, 12, 90, 60, 0, 0);
      var minX = 0, minY = 0, maxX = 0, maxY = 0;
      segs.forEach(function (s) { minX = Math.min(minX, s.x1, s.x2); minY = Math.min(minY, s.y1, s.y2); maxX = Math.max(maxX, s.x1, s.x2); maxY = Math.max(maxY, s.y1, s.y2); });
      var pad = 3, w = maxX - minX + pad * 2, hh = maxY - minY + pad * 2;
      var lines = segs.map(function (s) { return '<line x1="' + (s.x1 - minX + pad) + '" y1="' + (s.y1 - minY + pad) + '" x2="' + (s.x2 - minX + pad) + '" y2="' + (s.y2 - minY + pad) + '" stroke="#087f5b" stroke-width="1.6" stroke-linecap="round"/>'; }).join("");
      return '<svg viewBox="0 0 ' + w + ' ' + hh + '" class="pd-titleicon">' + lines + '</svg>';
    }

    render();
    emit();

    return {
      setAnswers: function (on) { st.answers = !!on; render(); },
      reset: function () {
        st.probs.forEach(clearTimer);
        st = { cur: 0, answers: st.answers, explainText: "", probs: [0, 1, 2].map(freshProb) };
        render(); emit();
      },
      getState: function () { return { cur: st.cur, doneCount: doneCount(), allDone: finished() }; },
      destroy: function () { st.probs.forEach(clearTimer); root.innerHTML = ""; root.classList.remove("pd-root", "answers"); },
    };
  }

  window.PredictStudio = { mount: mount };
})();
