/* =========================================================
   장치 수리 센터 — 소리에 반응하는 애니메이션 장치 모듈
   ClapCenter.mount(root, { content, answers, embedded, onChange, onSolved })
     → { setAnswers(on), reset(), getState(), destroy() }
   - 글은 content(= content-clap.js)에서만 읽는다.
   - 바깥과 주고받기: index.html 과 같은 방식(source:"repair-engine").
   - 두 부분으로 나눈다:
       PART ② 이 장치(소리 반응 애니메이션) 동작 흉내  — DEVICE
       PART ① 요청·블록·보기·완료 공통 부분            — mount
     온도 알림이·이심전심 활동지는 PART ① 을 그대로 쓰고 ② 만 바꾼다.
   ========================================================= */
(function () {
  "use strict";

  // ====================================================================
  // PART ② 소리에 반응하는 애니메이션 장치 — 동작 흉내
  //   DEVICE 는 요청 상태(r)와 그리기/알림 콜백(api)만 받아 동작을 흉내 낸다.
  //   r.flag(작동 시작) · melody · led · sound · dancing · running 을 바꾸고 api.render() 로 다시 그린다.
  // ====================================================================
  var DEVICE = (function () {
    var LED_MS = 400, PAUSE1 = 1000, PAUSE2 = 2000;
    var SOUND_IDLE = 12, SOUND_CLAP = 255, THRESH = 250;

    // 코드 모델: 세 '작동 시작 저장' 블록의 값. 완성 코드는 start=0 · sound=1 · loop=0.
    function freshCode(def) {
      var c = { startSave: 0, soundSave: 1, loopSave: 0 };
      c[def.bug] = def.fixedVal === 1 ? 0 : 1;   // 고장 자리를 바른 값의 반대로
      return c;
    }
    function fixCode(c) { c.startSave = 0; c.soundSave = 1; c.loopSave = 0; }

    // 요청 장치 초기 상태(r 에 바로 얹는 값)
    function initFields(def) {
      var powered = def.action !== "power"; // 요청1·2는 켜 둔 상태, 요청3은 꺼 둔 상태
      return {
        flag: powered ? 0 : null, melody: powered ? "power" : "none",
        led: null, ledPic: 0, sound: SOUND_IDLE, dancing: false,
        running: null, powered: powered,
      };
    }

    function clearTimers(r) {
      (r._timers || []).forEach(clearTimeout);
      if (r._led) clearInterval(r._led);
      r._timers = []; r._led = null;
    }
    function stop(r) { clearTimers(r); r.dancing = false; r.running = null; }

    // 소리 크기 막대를 255로 잠깐 올렸다 내린다
    function flashSound(r, api) {
      r.sound = SOUND_CLAP; api.render();
      r._timers = r._timers || [];
      r._timers.push(setTimeout(function () { r.sound = SOUND_IDLE; api.render(); }, 650));
    }

    // 장치 켜기(시작하면 실행)
    function power(r, api) {
      clearTimers(r);
      r.powered = true; r.dancing = false; r.melody = "power";
      r.sound = SOUND_IDLE; r.led = null; r.ledPic = 0;
      r.flag = r.code.startSave; r.running = "start";
      api.render();
      if (r.flag === 1) { api.autoDance(); startDance(r, api, "power"); }  // 고장 요청3: 켜자마자 춤
      else api.settle("power");                                           // 바르게 고친 뒤: 조용히 기다림
    }

    // 박수(큰 소리 감지될 때 실행)
    function clap(r, api) {
      if (r.dancing) { flashSound(r, api); return; } // 춤추는 동안 다시 눌러도 처음부터 다시 않음
      if (!r.powered) { r.powered = true; r.melody = "power"; }
      r.running = "sound"; flashSound(r, api);
      r.flag = r.code.soundSave; api.render();
      if (r.flag === 1) startDance(r, api, "clap");
      else api.settle("clap");                        // 고장 요청1: 춤 안 춤
    }

    // 춤 시작: LED 돌리기 + 멜로디 차례
    function startDance(r, api, action) {
      if (r.dancing) return;
      r.dancing = true; r.running = "loop"; r.ledPic = 0;
      r._timers = r._timers || [];
      // LED 돌리기(그림1→2→3→…). flag 0이 되면 그림3까지 보여 주고 멈춘다
      r._led = setInterval(function () {
        r.ledPic = (r.ledPic % 3) + 1; r.led = r.ledPic; api.render();
        if (r.flag === 0 && r.ledPic === 3) {
          clearInterval(r._led); r._led = null;
          r.dancing = false; r.running = null; api.render();
          api.settle(action);
        }
      }, LED_MS);
      melodyCycle(r, api);
    }

    // 멜로디 한 바퀴: 1초 쉼 → 뛰어 오르는 → 2초 쉼 → 뛰어 내리는 + 마지막 블록 저장
    function melodyCycle(r, api) {
      r._timers.push(setTimeout(function () {
        r.melody = "up"; api.render();
        r._timers.push(setTimeout(function () {
          r.melody = "down"; r.flag = r.code.loopSave; api.render();
          if (r.flag === 1) { melodyCycle(r, api); api.keepDancing(); } // 고장 요청2: 계속 춤
          // flag 0이면 LED 돌리기가 그림3에서 멈추며 api.settle() 을 부른다
        }, PAUSE2));
      }, PAUSE1));
    }

    return {
      THRESH: THRESH, SOUND_IDLE: SOUND_IDLE, SOUND_CLAP: SOUND_CLAP,
      freshCode: freshCode, fixCode: fixCode, initFields: initFields,
      clearTimers: clearTimers, stop: stop, power: power, clap: clap,
    };
  })();

  // ====================================================================
  // PART ① 공통 — 요청·블록·보기·완료·설명서·간판·아래 줄·정답 보기
  // ====================================================================

  // 코드 트리(블록 배치). 저장 블록만 값이 r.code 에서 온다. leaf 는 누를 수 있는 블록.
  function codeTree(C) {
    var cd = C.code;
    return [
      { key: "start", kind: "blue", label: cd.startHat, children: [
        { leaf: "startSave", save: true },
        { leaf: "soundSet", kind: "sound", tokens: cd.soundSet },
        { leaf: "playPower", kind: "sound", tokens: cd.playPower },
      ] },
      { key: "sound", kind: "purple", label: cd.soundHat, children: [
        { leaf: "soundSave", save: true },
      ] },
      { key: "loop1", kind: "blue", label: cd.loopHat, children: [
        { iff: cd.ifLabel, children: [
          { leaf: "pause1", kind: "blue", tokens: cd.pause1 },
          { leaf: "playUp", kind: "sound", tokens: cd.playUp },
          { leaf: "pause2", kind: "blue", tokens: cd.pause2 },
          { leaf: "playDown", kind: "sound", tokens: cd.playDown },
          { leaf: "loopSave", save: true },
        ] },
      ] },
      { key: "loop2", kind: "blue", label: cd.loopHat, children: [
        { iff: cd.ifLabel, children: [
          { leaf: "led1", led: 1 }, { leaf: "led2", led: 2 }, { leaf: "led3", led: 3 },
        ] },
      ] },
    ];
  }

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

  function mount(root, opts) {
    opts = opts || {};
    var C = opts.content || window.CLAP_CONTENT;
    var onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
    var onSolved = typeof opts.onSolved === "function" ? opts.onSolved : function () {};
    var embedded = !!opts.embedded;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var TREE = codeTree(C);

    function freshReq(i) {
      var def = C.requests[i];
      var r = {
        def: def, code: DEVICE.freshCode(def),
        blockFixed: false, choice: null, done: false, hintsSeen: 0,
        reqFolded: false, memoKey: def.action === "power" ? "introPower" : "introClap",
        _timers: [], _led: null,
      };
      var f = DEVICE.initFields(def);
      for (var k in f) r[k] = f[k];
      return r;
    }
    var st = { cur: 0, answers: !!opts.answers, manualOpen: false, reqs: [0, 1, 2].map(freshReq) };

    root.classList.add("rp-root", "cl-root");
    root.style.setProperty("--mon-img", 'url("assets/frame-monitor.png")');
    root.style.setProperty("--brush-img", 'url("assets/highlight-brush.svg")');
    root.innerHTML = "";
    var board = h("div", "rp-board");
    root.append(board);

    function cur() { return st.reqs[st.cur]; }
    function fixedCount() { return st.reqs.filter(function (r) { return r.done; }).length; }
    function allDone() { return st.reqs.every(function (r) { return r.done; }); }
    function readyToTest(r) { return r.blockFixed && r.choice != null && r.def.choices[r.choice].correct; }

    function emit() {
      onChange({
        requests: st.reqs.map(function (r) { return { fixed: r.blockFixed, choice: r.choice, hintsSeen: r.hintsSeen }; }),
        fixedCount: fixedCount(), allDone: allDone(),
      });
      if (allDone()) onSolved();
    }

    // DEVICE 가 부르는 콜백 (현재 요청 r 에 묶는다)
    function apiFor(r) {
      return {
        render: render, reduced: reduced,
        autoDance: function () { if (!r.blockFixed) r.memoKey = "discover"; },      // 요청3: 켜자마자 춤
        keepDancing: function () { if (!r.blockFixed) { r.memoKey = "discover"; render(); } }, // 요청2: 계속 춤
        settle: function (action) {   // 장치가 멈춰 조용해짐
          if (!r.blockFixed) { if (action === r.def.action) r.memoKey = "discover"; } // 안내한 동작일 때만 문제 설명
          else if (readyToTest(r) && !r.done) { r.done = true; r.memoKey = "afterTest"; }
          render(); emit();
        },
      };
    }

    // ---- 동작 ----
    function doClap() { var r = cur(); DEVICE.clap(r, apiFor(r)); render(); }
    function doPower() { var r = cur(); DEVICE.power(r, apiFor(r)); render(); }

    function clickBlock(leafKey) {
      var r = cur();
      if (r.blockFixed) return;
      if (leafKey === r.def.bug) {
        DEVICE.stop(r);
        DEVICE.fixCode(r.code);
        r.blockFixed = true; r.memoKey = "fixed";
        // 고치면 장치를 멈추고 기다리는 상태로(설명서대로 재시험)
        r.dancing = false; r.led = null; r.melody = r.powered ? "power" : "none";
        r.flag = r.powered ? 0 : null; r.running = null; r.sound = DEVICE.SOUND_IDLE;
      } else {
        r.memoKey = "again";
      }
      render(); emit();
    }
    function clickChoice(idx) {
      var r = cur();
      if (!r.blockFixed) return;
      r.choice = idx;
      r.memoKey = r.def.choices[idx].correct ? "choiceRight" : "pickPrompt";
      render(); emit();
    }
    function showHint() {
      var r = cur();
      if (r.hintsSeen >= 2) return;
      r.hintsSeen += 1; r.memoKey = "hint";
      render(); emit();
    }
    function gotoRequest(i) {
      DEVICE.stop(cur());
      st.cur = i;
      var r = cur();
      DEVICE.stop(r);
      var f = DEVICE.initFields(r.def);
      for (var k in f) r[k] = f[k];
      r.hintsSeen = 0; r.reqFolded = false;
      r.memoKey = r.def.action === "power" ? "introPower" : "introClap";
      render();
    }
    function nextRequest() {
      if (!cur().done) return;
      var nx = st.reqs.findIndex(function (r) { return !r.done; });
      if (nx >= 0) gotoRequest(nx);
    }

    // ---- 텍스트 파서 ----
    function memoFrag(text) {
      var frag = document.createDocumentFragment();
      text.split(/(\[\[.*?\]\])/).forEach(function (seg) {
        if (/^\[\[.*\]\]$/.test(seg)) frag.append(h("span", "rp-hl", { text: seg.slice(2, -2) }));
        else if (seg) frag.append(document.createTextNode(seg));
      });
      return frag;
    }

    // ---- 블록 렌더 ----
    function tokensKids(tokens) {
      var kids = [];
      tokens.forEach(function (tk) {
        if (tk.v) kids.push(h("span", "cell-v", { text: tk.t }));
        else if (tk.n) kids.push(h("span", "cell-n", { text: tk.t }));
        else if (tk.c) kids.push(h("span", "cell-c", { text: tk.t }));
        else kids.push(document.createTextNode(tk.t + " "));
      });
      return kids;
    }
    // 저장 블록: 작동 시작  에  [값]  저장
    function saveTokens(val) {
      return [{ t: C.code.runVar, v: true }, { t: C.code.setPre }, { t: String(val), n: true }, { t: C.code.setVerb }];
    }
    function miniLed(n) {
      var pat = C.led.pics[n - 1];
      var kids = [];
      for (var y = 0; y < 5; y++) for (var x = 0; x < 5; x++) kids.push(h("i", pat[y][x] === "1" ? "on" : null));
      return h("span", "cl-mini-led", null, kids);
    }

    // leaf 블록 하나(누를 수 있음/정답 보기 표시 포함)
    function leafEl(node, r) {
      var isBug = node.save && node.leaf === r.def.bug && !r.blockFixed;
      var kind = node.save ? "red" : (node.led ? "blue" : node.kind);
      var clickable = !r.blockFixed;
      var cls = "rp-blk " + kind + (clickable ? " clickable" : "");
      if (st.answers && isBug) cls += " bugmark";
      if (r.blockFixed && node.save && node.leaf === r.def.bug) cls += " fixed";
      var kids = [h("span", "rp-ans-tag wrong")];
      if (node.save) kids = kids.concat(tokensKids(saveTokens(r.code[node.leaf])));
      else if (node.led) { kids.push(document.createTextNode(C.code.ledOut + " ")); kids.push(miniLed(node.led)); }
      else kids = kids.concat(tokensKids(node.tokens));
      var el = h(clickable ? "button" : "div", cls, clickable ? { type: "button" } : null, kids);
      if (clickable) el.addEventListener("click", function () { clickBlock(node.leaf); });
      if (st.answers && isBug) {
        var tg = el.querySelector(".rp-ans-tag.wrong");
        if (tg) tg.textContent = C.answers.wrongTag;
      }
      return el;
    }

    // 정답 보기: 저장 버그 아래에 바른 값 블록(초록)
    function rightEl(leaf) {
      var correct = { startSave: 0, soundSave: 1, loopSave: 0 }[leaf];
      var kids = [h("span", "rp-ans-tag right")];
      kids = kids.concat(tokensKids(saveTokens(correct)));
      var el = h("div", "rp-blk red fixed", null, kids);
      el.querySelector(".rp-ans-tag.right").textContent = C.answers.rightTag;
      return h("div", "rp-ans-right", null, [el]);
    }

    function nodeEls(node, r) {
      // 만약(iff) 묶음
      if (node.iff) {
        var inner = [];
        node.children.forEach(function (c) { inner = inner.concat(nodeEls(c, r)); });
        var ifTop = h("div", "cl-if-top", { text: node.iff });
        return [h("div", "cl-if", null, [ifTop, h("div", "cl-if-wrap", null, inner)])];
      }
      // leaf 블록
      var out = [leafEl(node, r)];
      if (st.answers && node.save && node.leaf === r.def.bug && !r.blockFixed) out.push(rightEl(node.leaf));
      return out;
    }

    function codeEl(r) {
      var canvas = h("div", "rp-canvas");
      TREE.forEach(function (hat) {
        var ran = (r.running === "start" && hat.key === "start")
          || (r.running === "sound" && hat.key === "sound")
          || (r.running === "loop" && hat.key.indexOf("loop") === 0);
        var inner = [];
        hat.children.forEach(function (c) { inner = inner.concat(nodeEls(c, r)); });
        var hatBox = h("div", "rp-hat " + hat.kind + (ran ? " ran" : ""), null, [
          h("div", "rp-hat-top", { text: hat.label }),
          h("span", "rp-ran-tag", { text: C.ui.justRan }),
          h("div", "rp-hat-wrap " + hat.kind, null, inner),
        ]);
        canvas.append(hatBox);
      });
      return h("div", "rp-code", null, [
        h("div", "rp-code-top", null, [h("span", "tab", { text: C.ui.codeTab }), h("span", "nm", { text: C.deviceName })]),
        h("div", "rp-code-main", null, [
          h("div", "rp-toolbar", null, [
            toolRow("blue", "기본"), toolRow("purple", "입력"),
            toolRow("red", "변수"), toolRow("logic", "논리"), toolRow("sound", "소리"),
          ]),
          canvas,
        ]),
      ]);
    }
    function toolRow(cls, nm) { return h("div", "rp-tool-row", null, [h("span", "rp-tool " + cls), h("span", "rp-tool-nm", { text: nm })]); }

    // ---- 장치(SVG + LED) ----
    function deviceEl(r) {
      var ledDots = [];
      var pat = r.led == null ? null : C.led.pics[r.led - 1];
      for (var y = 0; y < 5; y++) for (var x = 0; x < 5; x++) {
        var on = pat && pat[y][x] === "1";
        ledDots.push(h("i", on ? "on" : null));
      }
      var notes = [];
      for (var i = 0; i < 4; i++) notes.push(h("span", "cl-note n" + i, { html: i % 2 ? "&#9835;" : "&#9834;" }));
      var wrap = h("div", "cl-device" + (r.dancing && !reduced ? " dancing" : ""), null, [
        spanHTML(deviceSvg()),
        h("div", "cl-led-grid", null, ledDots),
        h("div", "cl-notes", null, notes),
      ]);
      return wrap;
    }
    function deviceSvg() {
      return '' +
        '<svg class="cl-dev-svg" viewBox="0 0 200 150" aria-hidden="true">' +
        '<rect x="6" y="6" width="188" height="120" rx="16" fill="#0f1216" stroke="#000" stroke-width="2"/>' +
        // 노란 모서리
        '<path d="M6 22 V18 a12 12 0 0 1 12 -12 h4" fill="none" stroke="#ffd43b" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M194 22 V18 a12 12 0 0 0 -12 -12 h-4" fill="none" stroke="#ffd43b" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M6 110 V114 a12 12 0 0 0 12 12 h4" fill="none" stroke="#ffd43b" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M194 110 V114 a12 12 0 0 1 -12 12 h-4" fill="none" stroke="#ffd43b" stroke-width="5" stroke-linecap="round"/>' +
        // 마이크 표시(왼쪽 위)
        '<g transform="translate(22,20)"><rect x="0" y="0" width="9" height="15" rx="4.5" fill="none" stroke="#f1b50a" stroke-width="2"/><path d="M-3 10 a7.5 7.5 0 0 0 15 0" fill="none" stroke="#f1b50a" stroke-width="2"/><line x1="4.5" y1="18" x2="4.5" y2="22" stroke="#f1b50a" stroke-width="2"/></g>' +
        // 양쪽 버튼(장식)
        '<circle cx="24" cy="86" r="12" fill="#fff" stroke="#2b2f36" stroke-width="2.5"/><text x="24" y="91" font-size="12" font-weight="800" text-anchor="middle" fill="#111">A</text>' +
        '<circle cx="176" cy="86" r="12" fill="#fff" stroke="#2b2f36" stroke-width="2.5"/><text x="176" y="91" font-size="12" font-weight="800" text-anchor="middle" fill="#111">B</text>' +
        // 금색 연결 핀
        '<g fill="url(#clpin)">' +
        pins() + '</g>' +
        '<defs><linearGradient id="clpin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4c542"/><stop offset="1" stop-color="#d9a521"/></linearGradient></defs>' +
        '</svg>';
    }
    function pins() {
      var s = "", xs = [40, 68, 96, 124, 152];
      xs.forEach(function (x) { s += '<rect x="' + x + '" y="128" width="20" height="18" rx="2"/>'; });
      return s;
    }

    // ---- 소리 크기 막대 ----
    function soundbarEl(r) {
      var pct = Math.round((r.sound / 255) * 100);
      var markPct = Math.round((DEVICE.THRESH / 255) * 100);
      var loud = r.sound >= DEVICE.THRESH;
      return h("div", "cl-soundbar", null, [
        h("div", "cl-sb-head", null, [
          h("span", "cl-sb-name", { text: C.ui.soundName }),
          h("span", "cl-sb-val" + (loud ? " loud" : ""), { text: String(r.sound) }),
        ]),
        h("div", "cl-sb-track", null, [
          h("div", "cl-sb-fill" + (loud ? " loud" : ""), { style: "width:" + pct + "%" }),
          h("div", "cl-sb-mark", { style: "left:" + markPct + "%" }),
          h("div", "cl-sb-marklabel", { style: "left:" + markPct + "%", text: C.ui.threshLabel }),
        ]),
      ]);
    }

    // ---- 값 줄 (멜로디 · 작동 시작) ----
    function valuesEl(r) {
      var melodyTxt = { none: C.ui.melodyNone, power: C.ui.melodyPower, up: C.ui.melodyUp, down: C.ui.melodyDown }[r.melody] || C.ui.melodyNone;
      return h("div", "rp-values cl-values", null, [
        h("div", "rp-val left", null, [
          h("div", "cl-note-ic", null, [spanHTML(noteSvg())]),
          h("div", "rp-val-col", null, [h("span", "nm", { text: C.ui.melodyName }), h("span", "vv sm", { text: melodyTxt })]),
        ]),
        h("div", "rp-val right", null, [
          h("div", "cl-flag-ic" + (r.flag === 1 ? " on" : ""), null, [spanHTML(flagSvg())]),
          h("div", "rp-val-col", null, [h("span", "rp-redlabel", { text: C.ui.runVar }), h("span", "vv", { text: r.flag == null ? "-" : String(r.flag) })]),
        ]),
      ]);
    }

    // ---- 로봇 말풍선 ----
    function sayEl(r) {
      var theme = sayTheme(r);
      return h("div", "cl-say " + theme, null, [
        h("img", "cl-bot", { src: "assets/bot-" + botKey(r) + ".png", alt: "조수 로봇" }),
        h("div", "cl-bubble", null, [
          h("span", "cl-bubble-tail"),
          h("div", "cl-bubble-text", null, [memoTextFrag(r)]),
        ]),
      ]);
    }
    function sayTheme(r) {
      var k = r.memoKey;
      if (r.done || k === "fixed" || k === "choiceRight" || k === "afterTest") return "green";
      if (k === "again") return "orange";
      return "mint";
    }
    function memoTextFrag(r) {
      var k = r.memoKey;
      // 다 마쳐도 로봇 말은 마지막 요청의 'afterTest'("장치가 설명서대로 움직입니다.")를 그대로 둔다.
      // (마무리 안내는 두 칸 아래 마무리 카드에서만 보여 중복을 없앤다)
      if (k === "hint") return memoFrag(r.def.hints[Math.max(0, r.hintsSeen - 1)]);
      if (k === "fixed") return memoFrag(r.def.memoFixed);
      if (k === "discover") return memoFrag(r.def.discover);
      var map = {
        introClap: C.memo.introClap, introPower: C.memo.introPower, again: C.memo.again,
        pickPrompt: C.memo.pickPrompt, choiceRight: C.memo.choiceRight, afterTest: C.memo.afterTest,
      };
      return memoFrag(map[k] || (r.def.action === "power" ? C.memo.introPower : C.memo.introClap));
    }
    function botKey(r) {
      if (r.memoKey === "again") return "surprise";
      if (r.done || r.memoKey === "fixed" || r.memoKey === "choiceRight" || r.memoKey === "afterTest") return "praise";
      if (r.memoKey === "discover") return "surprise";
      return "default";
    }

    // ================= 렌더 =================
    function render() {
      root.classList.toggle("answers", st.answers);
      board.innerHTML = "";
      var r = cur();

      board.append(h("div", "rp-ans-banner", null, [
        spanHTML('<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5c4700" stroke-width="2.4"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>'),
        C.answers.banner,
      ]));

      // 1) 간판
      var tabs = st.reqs.map(function (rq, i) {
        return h("button", "rp-tab" + (i === st.cur ? " on" : ""), { type: "button", on: { click: function () { gotoRequest(i); } } },
          [rq.done ? h("span", "tick", { text: "✓" }) : null, "요청 " + rq.def.no]);
      });
      board.append(h("div", "rp-sign", null, [
        h("div", "rp-sign-l", null, [
          h("div", "rp-sign-txt", null, [h("div", "sm", { text: C.center }), h("div", "lg", { text: C.title })]),
          h("img", null, { src: "assets/prop-tools.png", alt: "" }),
        ]),
        h("div", "rp-tabs", null, tabs),
      ]));

      // 2) 요청서 줄
      board.append(reqRow(r));

      // 3) 설명서
      board.append(manualEl());

      // 4) 두 칸
      board.append(colsEl(r));

      // 5) 마무리 카드 (세 요청을 모두 고친 뒤, 두 칸 아래 폭 전체)
      if (allDone()) board.append(finishEl());

      // 6) 아래 줄
      board.append(bottomEl());
    }

    // 마무리 카드: 바구니 그림 / 글 두 줄 / 메이크코드 버튼 (가로 폭 전체)
    function finishEl() {
      return h("div", "cl-finish", null, [
        h("img", "cl-finish-pic", { src: "assets/prop-tray.png", alt: "" }),
        h("div", "cl-finish-txt", null, [
          h("div", "l1", { text: C.ui.allDoneLine1 }),
          h("div", "l2", { text: C.ui.allDoneLine2 }),
        ]),
        h("a", "rp-btn-green cl-finish-btn", { href: C.ui.makecodeUrl, target: "_blank", rel: "noopener" }, [C.ui.makecode, extLinkIcon()]),
      ]);
    }

    function reqRow(r) {
      var techSrc = r.done ? "tech-praise" : (r.memoKey === "again" ? "tech-surprise" : "tech-default");
      var kids = [h("img", "rp-tech", { src: "assets/" + techSrc + ".png", alt: "수리 기사" })];
      var mon;
      if (r.reqFolded) {
        mon = h("div", "rp-monitor", null, [
          h("div", "rp-mon-folded", null, [
            h("b", null, { text: "요청 " + r.def.no }), "· " + r.def.name + " · " + r.def.say,
            h("button", "un", { type: "button", on: { click: function () { r.reqFolded = false; render(); } } }, C.ui.reqUnfold),
          ]),
        ]);
      } else {
        var friend = "fr-" + friendKey(r.def.name) + (r.done ? "-happy" : "-worry");
        mon = h("div", "rp-monitor", null, [
          h("div", "rp-mon-box", null, [
            h("div", "rp-mon-top", null, [
              h("span", "rp-mon-no", { text: "수리 요청 " + r.def.no + "번" }),
              h("span", "rp-mon-state" + (r.done ? " done" : ""), { text: r.done ? C.ui.doneTag : C.ui.received }),
            ]),
            h("div", "rp-mon-body", null, [
              h("img", "rp-friend", { src: "assets/" + friend + ".png", alt: r.def.name }),
              h("div", "rp-mon-who", null, [
                h("b", null, { text: "맡긴 사람 " + r.def.name }),
                h("div", "rp-mon-say", { text: r.def.say }),
                h("button", "rp-mon-foldbtn", { type: "button", on: { click: function () { r.reqFolded = true; render(); } } }, C.ui.reqFold),
              ]),
            ]),
            r.done ? h("img", "rp-mon-stamp", { src: "assets/prop-stamp.png", alt: "" }) : null,
          ]),
        ]);
      }
      kids.push(mon);
      if (!st.manualOpen) {
        kids.push(h("div", "rp-manual-side cl-manual-side", null, [
          h("div", "rp-tablet-thumb", null, [
            h("div", "rp-tablet-bezel", null, [
              h("div", "rp-tablet-screen", null, [
                h("img", null, { src: "assets/prop-dance-device.png", alt: "" }),
                h("div", "rp-tablet-lines", null, [h("i"), h("i"), h("i"), h("i")]),
              ]),
            ]),
          ]),
          h("button", "rp-btn-green", { type: "button", on: { click: function () { st.manualOpen = true; render(); } } }, C.ui.manualOpen),
        ]));
      }
      return h("div", "rp-reqrow", null, kids);
    }

    function manualEl() {
      var wrap = h("div", "rp-manual" + (st.manualOpen ? " open" : ""));
      if (!st.manualOpen) return wrap;
      var rows = C.manual.rows.map(function (it) {
        return h("div", "cl-manual-row", null, [h("span", "cl-manual-name", { text: it.name }), h("span", "cl-manual-desc", { text: it.desc })]);
      });
      wrap.append(h("div", "rp-tablet", null, [
        h("div", "rp-status-bar", null, ["9:41", h("span", "r", null, [wifiSvg(), "82%"])]),
        h("div", "rp-screen2", null, [
          h("div", "rp-manual-head", null, [
            h("span", "t1", { text: C.ui.manualTitle }),
            h("button", "close", { type: "button", on: { click: function () { st.manualOpen = false; render(); } } }, C.ui.manualClose),
          ]),
          h("div", "cl-manual-body", null, [
            h("div", "cl-manual-rows", null, rows),
            h("img", "cl-manual-pic", { src: "assets/prop-dance-device.png", alt: "" }),
          ]),
        ]),
        h("div", "rp-home-bar"),
      ]));
      return wrap;
    }

    function colsEl(r) {
      var inst1 = r.def.action === "power" ? C.inst1Power : C.inst1Clap;
      var clapLabel = r.def.action === "power" ? C.ui.powerBtn : C.ui.clapBtn;
      var left = h("div", "rp-col-left", null, [
        h("div", "rp-inst", null, [h("span", "num", { text: "1" }), h("span", "tx", { text: inst1 })]),
        h("div", "cl-mat", null, [
          h("div", "cl-device-wrap", null, [deviceEl(r)]),
          soundbarEl(r),
          h("div", "cl-mat-row", null, [
            h("button", "cl-clap-btn", { type: "button", on: { click: doClap } }, [clapIcon(), C.ui.clapBtn]),
            h("button", "cl-power-btn", { type: "button", on: { click: doPower } }, [powerIcon(), C.ui.powerBtn]),
          ]),
        ]),
        valuesEl(r),
        sayEl(r),
        inst3El(r),
      ]);

      var helpLabel = r.hintsSeen === 0 ? C.ui.hintOpen : (r.hintsSeen === 1 ? C.ui.hintMore : C.ui.hintAllSeen);
      var right = h("div", "rp-col-right", null, [
        h("div", "rp-inst", null, [
          h("span", "num", { text: "2" }), h("span", "tx", { text: C.inst2 }),
          h("button", "help", { type: "button", disabled: r.hintsSeen >= 2 ? "" : null, on: { click: showHint } }, helpLabel),
        ]),
        codeEl(r),
      ]);
      return h("div", "rp-cols cl-cols", null, [left, right]);
    }

    // 지시 3(생긴 일) · 지시 4(다시 시험) · 완료 카드 — 왼쪽 칸
    function inst3El(r) {
      var show = r.blockFixed || st.answers;
      var wrap = h("div", "rp-inst3 cl-inst3" + (show ? " show" : ""));
      if (!show) return wrap;

      if (r.done) {
        // 완료 카드가 지시 3·4 자리를 대신한다 (두 줄 배치)
        var friend = "fr-" + friendKey(r.def.name) + "-happy";
        wrap.append(h("div", "rp-done-card cl-done-card show", null, [
          h("div", "cl-done-main", null, [
            h("div", "cl-done-row1", null, [
              h("img", "cl-done-friend", { src: "assets/" + friend + ".png", alt: "" }),
              h("div", "cl-done-h", { text: "✓ 수리 끝 · " + r.def.name }),
            ]),
            h("div", "cl-done-row2", null, [
              h("div", "cl-done-bubble", { text: "“" + r.def.done + "”" }),
              h("img", "cl-done-stamp", { src: "assets/prop-stamp.png", alt: "" }),
            ]),
          ]),
          h("img", "cl-done-tech", { src: "assets/tech-praise.png", alt: "" }),
        ]));
        return wrap;
      }

      // 지시 3
      wrap.append(h("div", "rp-inst", null, [h("span", "num", { text: "3" }), h("span", "tx", { text: C.inst3 })]));
      var cards = r.def.choices.map(function (ch, i) {
        var cls = "rp-choice cl-choice" + (ch.correct ? " is-correct" : "");
        if (r.choice === i) cls += ch.correct ? " right" : " wrong";
        var mk = (r.choice === i) ? (ch.correct ? h("span", "mk", { text: "✓ " }) : h("span", "mk", { text: "[다시] " })) : null;
        var inner = [h("span", "dot"), mk, h("span", "cl-choice-txt", { text: ch.text }), h("span", "ans-pick", { text: C.answers.pickTag })];
        var card = h("button", cls, { type: "button", on: { click: function () { clickChoice(i); } } }, inner);
        var box = [card];
        // 다른 보기를 고르면 아래에 까닭 한 줄
        if (r.choice === i && !ch.correct && ch.reason) box.push(h("div", "cl-choice-reason", { text: ch.reason }));
        return h("div", "cl-choice-wrap", null, box);
      });
      wrap.append(h("div", "rp-choices cl-choices", null, cards));

      // 지시 4 (맞는 보기를 고른 뒤)
      if (readyToTest(r)) {
        wrap.append(h("div", "rp-inst cl-inst4", null, [h("span", "num", { text: "4" }), h("span", "tx", { text: C.inst4 })]));
        var testFn = r.def.action === "power" ? doPower : doClap;
        wrap.append(h("button", "rp-btn-green cl-test-btn", { type: "button", on: { click: testFn } }, [
          r.def.action === "power" ? powerIcon() : clapIcon(), r.def.testBtn,
        ]));
      }
      return wrap;
    }

    function bottomEl() {
      var r = cur();
      var all = allDone();
      var right;
      if (all) {
        right = embedded ? null : h("button", "rp-next ready", { type: "button", on: { click: function () { onSolved(); } } }, C.ui.submit);
      } else if (r.done) {
        right = h("button", "rp-next ready", { type: "button", on: { click: nextRequest } }, C.ui.nextReq);
      } else {
        var lock = !r.blockFixed ? C.ui.bottomLockFix : (r.choice == null || !r.def.choices[r.choice].correct ? C.ui.bottomLockChoice : C.ui.bottomLockTest);
        right = h("span", "cl-lock", { text: lock });
      }
      return h("div", "rp-bottom", null, [
        h("span", "rp-progress", null, [memoFragPlain(C.ui.fixedCount(fixedCount()))]),
        right,
      ]);
    }

    // ---- 작은 헬퍼 ----
    function spanHTML(s) { var e = h("span"); e.innerHTML = s; return e.firstChild; }
    function memoFragPlain(text) {
      var m = text.match(/(\D*)(\d+)(.*)/);
      if (!m) return document.createTextNode(text);
      var f = document.createDocumentFragment();
      f.append(document.createTextNode(m[1])); f.append(h("b", null, { text: m[2] })); f.append(document.createTextNode(m[3]));
      return f;
    }
    function friendKey(name) { return name === "하윤" ? "hayun" : name === "도현" ? "dohyun" : "seoa"; }
    function clapIcon() { return spanHTML('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11l-3 3 3 3 4-2"/><path d="M17 11l3 3-3 3-4-2"/><path d="M9 10l3-5 3 5"/><path d="M12 5v6"/></svg>'); }
    function powerIcon() { return spanHTML('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.5 7a8 8 0 1 0 11 0"/></svg>'); }
    function extLinkIcon() { return spanHTML('<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="margin-left:2px"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'); }
    function noteSvg() { return '<svg viewBox="0 0 24 24" fill="#c2255c"><path d="M9 17a3 3 0 1 1-2-2.83V5l10-2v9.5a3 3 0 1 1-2-2.3V6.3L9 7.6z"/></svg>'; }
    function flagSvg() { return '<svg viewBox="0 0 24 24" fill="none" stroke="#d01c3f" stroke-width="2.2" stroke-linejoin="round"><path d="M6 21V4h10l-2 3 2 3H6"/></svg>'; }
    function wifiSvg() { return spanHTML('<svg width="15" height="12" viewBox="0 0 24 18" fill="#cfd4e0"><path d="M12 15a2 2 0 110 4 2 2 0 010-4zM5 9a10 10 0 0114 0l-2 2a7 7 0 00-10 0zM1 5a16 16 0 0122 0l-2 2a13 13 0 00-18 0z"/></svg>'); }
    // 접힌 태블릿 안: LED 화면에 사람 모양
    function ledPersonSvg() { return '<svg class="cl-ledperson" viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="6" fill="#0f1216"/><g fill="#ff6b6b"><circle cx="20" cy="13" r="4.5"/><rect x="17.5" y="18" width="5" height="11" rx="2"/><rect x="9" y="20" width="9" height="3.6" rx="1.8" transform="rotate(20 13 22)"/><rect x="22" y="20" width="9" height="3.6" rx="1.8" transform="rotate(-20 27 22)"/><rect x="14" y="28" width="4" height="9" rx="1.8" transform="rotate(12 16 32)"/><rect x="22" y="28" width="4" height="9" rx="1.8" transform="rotate(-12 24 32)"/></g></svg>'; }

    render();
    emit();

    return {
      setAnswers: function (on) { st.answers = !!on; render(); },
      reset: function () {
        st.reqs.forEach(DEVICE.stop);
        st = { cur: 0, answers: st.answers, manualOpen: false, reqs: [0, 1, 2].map(freshReq) };
        render(); emit();
      },
      getState: function () {
        return { requests: st.reqs.map(function (r) { return { fixed: r.blockFixed, choice: r.choice, hintsSeen: r.hintsSeen }; }), fixedCount: fixedCount(), allDone: allDone() };
      },
      destroy: function () { st.reqs.forEach(DEVICE.stop); root.innerHTML = ""; root.classList.remove("rp-root", "cl-root", "answers"); },
    };
  }

  window.ClapCenter = { mount: mount };
})();
