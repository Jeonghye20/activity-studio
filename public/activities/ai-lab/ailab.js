/* =========================================================
   AI 실험실 — 소리 분류 모의 실험 모듈
   AiLabStudio.mount(root, { content, answers, embedded, onChange, onSolved })
     → { setAnswers(on), reset(), getState(), destroy() }
   - 글·데이터·정답은 content(= content.js)에서만 읽는다.
   - 바깥과 주고받기: 수리 센터·예상 스튜디오와 같은 이름(source:"repair-engine").
   - 실제 모델은 쓰지 않는다. 정해 둔 규칙대로 결과를 보여 주는 모의 실험이다.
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

  // [[ ]] → 보라 형광펜
  function hlFrag(text) {
    var frag = document.createDocumentFragment();
    String(text).split(/(\[\[.*?\]\])/).forEach(function (seg) {
      if (/^\[\[.*\]\]$/.test(seg)) frag.append(h("span", "al-hl", { text: seg.slice(2, -2) }));
      else if (seg) frag.append(document.createTextNode(seg));
    });
    return frag;
  }

  function mount(root, opts) {
    opts = opts || {};
    var C = opts.content || (window.AILAB_CONTENTS && window.AILAB_CONTENTS.laugh);
    var onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
    var onSolved = typeof opts.onSolved === "function" ? opts.onSolved : function () {};

    var CLASS = {}; C.classes.forEach(function (c) { CLASS[c.key] = c; });
    function kindOf(name) { // 이름에서 끝 숫자를 뺀 것
      return String(name).replace(/\s*\d+$/, "").trim();
    }
    function stickerOf(name) { return C.stickers[kindOf(name)] || "sticker-door"; }
    function assetUrl(file) { return "/activities/ai-lab/assets/" + file; }

    function fresh() {
      return {
        answers: !!opts.answers,
        place: {},        // 학생 카드 이름 → 담긴 클래스 key (없으면 아직 '지금 담을')
        moved: {},        // 다시 실험에서 '웃음'으로 옮긴 박수 카드 이름 → true
        learned: false,   // 이번 라운드에 학습했는가
        results: null,    // [{test, pred(key), ok}]
        score: 0,
        firstScore: null, // 처음 5/5를 맞힌 점수(다시 실험 화면에 표시)
        locked: false,    // 5개 모두 맞힌 뒤: 더는 꺼낼 수 없음
        predictChoice: null,
        redone: false,    // 다시 실험 완료
        talk: "intro",    // 연구원 말 키
      };
    }
    var st = fresh();

    root.classList.add("al-root");
    root.innerHTML = "";
    var board = h("div", "al-board");
    root.append(board);

    // ---------- 파생 상태 ----------
    function remainCards() { return C.queue.filter(function (c) { return !st.place[c.name]; }); }
    function curCard() { return remainCards()[0] || null; }
    function allPlaced() { return remainCards().length === 0; }
    // 현재 단계: 1 수집 · 2 모델 · 3 다시 실험
    function curStage() { return !allPlaced() ? 1 : !st.locked ? 2 : !st.redone ? 3 : 4; }
    function stageDone(n) {
      if (n === 1) return allPlaced();
      if (n === 2) return st.locked;
      if (n === 3) return st.redone;
      return false;
    }
    function finished() { return st.redone; }

    // 학생 카드 목록(클래스별, 담긴 순서)
    function studentIn(key) {
      return C.queue.filter(function (c) { return st.place[c.name] === key; });
    }

    // ---------- 평가 규칙 (모의) ----------
    // 테스트의 예측 = 정답. 단, 학생이 같은 종류를 다른 클래스에 담았으면 그 클래스로 예측.
    function evaluate() {
      var res = C.tests.map(function (t) {
        var mis = C.queue.filter(function (c) {
          return st.place[c.name] && kindOf(c.name) === t.kind && st.place[c.name] !== t.answer;
        });
        var pred = mis.length ? st.place[mis[0].name] : t.answer;
        return { test: t, pred: pred, ok: pred === t.answer };
      });
      return res;
    }

    function emit() {
      onChange({ cur: curStage(), allDone: finished() });
      if (finished()) onSolved();
    }

    // ---------- 동작 ----------
    function placeCurrent(key) {
      if (st.answers) return;              // 정답 보기 중에는 상태를 바꾸지 않는다
      var card = curCard();
      if (!card) return;
      st.place[card.name] = key;
      // 담으면 모델은 다시 학습해야 한다
      st.learned = false; st.results = null;
      st.talk = allPlaced() ? "allPlaced" : "placed";
      render(); emit();
    }
    function pullCard(name) {
      if (st.answers || st.locked) return; // 5개 맞힌 뒤에는 꺼낼 수 없다
      if (!st.place[name]) return;
      delete st.place[name];
      st.learned = false; st.results = null;
      st.talk = "pulled";
      render(); emit();
    }
    function learn() {
      if (st.answers || !allPlaced()) return;
      st.learned = true;
      st.results = evaluate();
      st.score = st.results.filter(function (r) { return r.ok; }).length;
      if (st.score === 5) { st.locked = true; st.firstScore = st.score; st.talk = "evalRight"; }
      else { st.talk = "evalWrong"; }
      render(); emit();
    }
    // B-6: 실험 전에는 정답 여부를 알려 주지 않는다. 어떤 보기든 고를 수 있고 바꿀 수 있다.
    function pickPredict(i) {
      if (st.answers || !st.locked || st.redone) return;
      st.predictChoice = i;
      st.talk = "predictChose";
      render(); emit();
    }
    function doMove() {
      if (st.answers || st.predictChoice == null || st.redone) return;
      C.moveCards.forEach(function (name) { st.place[name] = C.moveTo; st.moved[name] = true; });
      st.results = evaluate();
      st.score = st.results.filter(function (r) { return r.ok; }).length;
      st.redone = true;
      st.talk = C.predict.choices[st.predictChoice].ok ? "redoneRight" : "redoneWrong";
      render(); emit();
    }

    // ---------- 머리 띠 ----------
    function headerEl() {
      var stages = C.stages.map(function (name, i) {
        var n = i + 1, done = stageDone(n), on = curStage() === n;
        return h("div", "al-stage" + (on ? " on" : "") + (done ? " done" : ""), null, [
          h("span", "al-stage-no", { text: done ? "✓" : String(n) }),
          h("span", "al-stage-nm", { text: name }),
        ]);
      });
      return h("div", "al-head", null, [
        h("div", "al-head-l", null, [
          h("span", "al-tag", { text: C.labelTag }),
          h("h2", "al-title", { text: C.title }),
        ]),
        h("div", "al-stages", null, stages),
      ]);
    }

    // ---------- 연구원 줄 ----------
    function researcherEl() {
      var r = C.researcher[st.talk] || C.researcher.intro;
      var faceImg = { "default": "researcher-default.png", surprise: "researcher-surprise.png", praise: "researcher-praise.png" }[r.face];
      return h("div", "al-researcher " + r.face, null, [
        h("img", "al-res-img", { src: assetUrl(faceImg), alt: C.ui.researcherLabel }),
        h("div", "al-bubble", null, [
          h("span", "al-bubble-who", { text: C.ui.researcherLabel }),
          h("p", "al-bubble-say", { text: r.say }),
        ]),
      ]);
    }

    // ---------- 지시 줄 ----------
    function instrText() {
      if (!allPlaced()) return C.instr.collect;
      if (!st.learned) return C.instr.allPlaced;
      if (!st.locked) return C.instr.wrong;
      if (st.predictChoice == null) return C.instr.allRight;
      if (!st.redone) return C.instr.predicted;
      return C.instr.redone;
    }
    function instrEl() { return h("div", "al-instr", null, [hlFrag(instrText())]); }

    // ---------- 소리 스티커 ----------
    function sticker(name, px) {
      return h("img", "al-sticker", { src: assetUrl(stickerOf(name) + ".png"), alt: "", style: "width:" + px + "px;height:" + px + "px" });
    }
    function waveBar() {
      var bars = [];
      var hs = [10, 18, 26, 16, 30, 20, 12, 24, 14];
      hs.forEach(function (v) { bars.push(h("span", "al-wave-b", { style: "height:" + v + "px" })); });
      return h("div", "al-wave", null, bars);
    }

    // ---------- 왼쪽 칸 ----------
    function nowCardEl() {
      var card = curCard();
      var kids = [
        h("img", "al-scene", { src: assetUrl(C.heroImg.replace("assets/", "")), alt: "" }),
      ];
      if (card) {
        var inner = [
          h("div", "al-now-top", null, [sticker(card.name, 72), waveBar()]),
          h("div", "al-now-name", { text: card.name }),
          h("div", "al-now-remain", { text: C.ui.remain(remainCards().length) }),
        ];
        if (st.answers) inner.push(h("div", "al-ans-class", { text: C.ui.classAnswerLabel(CLASS[card.answer].name) }));
        kids.push(h("div", "al-now-card", null, [
          h("div", "al-now-head", { text: C.ui.nowTitle }),
          h("div", "al-now-body", null, inner),
        ]));
      }
      return h("div", "al-left", null, kids);
    }

    function modelPanelEl() {
      var kids = [
        h("div", "al-model-title", { text: C.ui.modelTitle }),
        h("img", "al-machine", { src: assetUrl(C.machineImg.replace("assets/", "")), alt: "" }),
      ];
      // 학습 버튼
      if (!st.learned) {
        kids.push(h("button", "al-learn", { type: "button", on: { click: learn } }, C.ui.learnBtn));
      } else {
        kids.push(h("div", "al-learned", { text: C.ui.learnedBtn }));
        // 평가 결과 다섯 칸
        kids.push(h("div", "al-eval-head", { text: C.ui.evalHead }));
        var boxes = st.results.map(function (r) {
          return h("span", "al-eval-box " + (r.ok ? "ok" : "diff"), { text: r.ok ? "✓" : "×" });
        });
        kids.push(h("div", "al-eval-boxes", null, boxes));
        // 다시 학습한 뒤: 점수 위에 처음 점수
        if (st.redone && st.firstScore != null) kids.push(h("div", "al-score-first", { text: C.ui.firstLabel + C.ui.score(st.firstScore) }));
        kids.push(h("div", "al-score", { text: C.ui.score(st.score) }));
        // 표 (테스트 데이터 / 실제 / 모델의 예측)
        var rows = st.results.map(function (r) {
          return h("tr", null, null, [
            h("td", "al-td-test", { text: r.test.name }),
            h("td", "al-td-actual", { text: CLASS[r.test.answer].name }),
            h("td", "al-td-pred " + (r.ok ? "ok" : "diff"), null, [
              CLASS[r.pred].name + " ",
              h("span", "al-pred-mark " + (r.ok ? "ok" : "diff"), { text: r.ok ? "✓" : "×" }),
            ]),
          ]);
        });
        kids.push(h("table", "al-table", null, [
          h("thead", null, null, [h("tr", null, null, [h("th", null, { text: C.ui.tableTest }), h("th", null, { text: C.ui.tableActual }), h("th", null, { text: C.ui.tablePred })])]),
          h("tbody", null, null, rows),
        ]));
      }
      return h("div", "al-left", null, [h("div", "al-model", null, kids)]);
    }

    // ---------- 오른쪽 칸 (훈련 데이터) ----------
    function trainGuide() {
      if (st.redone) return C.ui.trainGuideRedone;
      if (allPlaced()) return C.ui.trainGuideAll;
      return C.ui.trainGuideCollect;
    }
    function classCardRow(name, kind, placedKey) {
      // kind: 'pre' | 'stu' | 'moved'
      var card = curCard();
      var wrongHint = null;
      if (st.answers && kind === "stu") {
        var ans = (C.queue.filter(function (c) { return c.name === name; })[0] || {}).answer;
        if (ans && ans !== placedKey) wrongHint = h("span", "al-row-hint", { text: C.ui.classAnswerLabel(CLASS[ans].name) });
      }
      var clickable = kind !== "pre" && !st.locked && !st.answers;
      var attrs = { };
      if (clickable) { attrs.type = "button"; attrs.on = { click: function () { pullCard(name); } }; }
      var tag = clickable ? "button" : "div";
      return h(tag, "al-row al-row-" + kind + (wrongHint ? " wrong" : ""), attrs, [
        sticker(name, 28), h("span", "al-row-nm", { text: name }), wrongHint,
      ]);
    }
    function classColEl(cl) {
      var pre = (C.preloaded[cl.key] || []).map(function (nm) { return classCardRow(nm, "pre", cl.key); });
      var stu = studentIn(cl.key).map(function (c) {
        return classCardRow(c.name, st.moved[c.name] ? "moved" : "stu", cl.key);
      });
      // 클래스 이름(머리)을 눌러도 담긴다 — 수집 중일 때만
      var headClickable = !allPlaced() && !st.answers;
      var headAttrs = { style: "background:" + cl.color + ";color:" + cl.ink };
      if (headClickable) { headAttrs.type = "button"; headAttrs.title = "이 클래스에 담기"; headAttrs.on = { click: function () { placeCurrent(cl.key); } }; }
      var kids = [
        h(headClickable ? "button" : "div", "al-col-head" + (headClickable ? " clickable" : ""), headAttrs, [
          h("span", "al-col-nm", { text: cl.name }),
          h("span", "al-col-ct", { text: (pre.length + stu.length) + C.ui.countSuffix }),
        ]),
        h("div", "al-col-list", null, pre.concat(stu)),
      ];
      if (!allPlaced() && !st.answers) {
        kids.push(h("button", "al-drop", { type: "button", on: { click: function () { placeCurrent(cl.key); } } }, C.ui.dropHere));
      } else if (!allPlaced() && st.answers) {
        kids.push(h("div", "al-drop ghost", { text: C.ui.dropHere }));
      }
      return h("div", "al-col", null, kids);
    }
    function trainEl() {
      var cols = C.classes.map(classColEl);
      var kids = [
        h("div", "al-train-top", null, [
          h("span", "al-train-title", { text: C.ui.trainTitle }),
          h("span", "al-train-guide", { text: trainGuide() }),
        ]),
        h("div", "al-cols", null, cols),
      ];
      if (allPlaced()) {
        var leg = [h("span", "al-leg purple", { text: C.ui.bottomPlaced })];
        if (st.redone) leg.push(h("span", "al-leg orange", { text: C.ui.movedLegend }));
        kids.push(h("div", "al-legend", null, leg));
      }
      return h("div", "al-right", null, kids);
    }

    // ---------- 예상 질문 (B-6: 정답은 실험 뒤에만) ----------
    function predictEl() {
      var P = C.predict;
      // 실험 뒤(학생): 한 줄로 접고 이때 처음 결과를 알려 준다
      if (st.redone && !st.answers) {
        var ch = P.choices[st.predictChoice];
        var ok = ch.ok;
        return h("div", "al-predict done " + (ok ? "ok" : "diff"), null, [
          h("div", "al-predict-head", null, [h("span", "al-tag sm", { text: P.tag })]),
          h("div", "al-pred-result " + (ok ? "ok" : "diff"), null, [
            h("b", null, { text: C.ui.myPredict + " " }),
            ch.t + " · " + (ok ? C.ui.sameResult : C.ui.diffResult),
          ]),
          h("div", "al-pred-solve", { text: P.solve }),
        ]);
      }
      // 실험 전(학생) / 교사 정답 보기
      var cards = P.choices.map(function (ch, i) {
        var sel = st.predictChoice === i;
        var cls = "al-choice" + (sel ? " sel" : "");           // 고른 보기는 보라 테두리만
        if (st.answers && ch.ok) cls += " is-correct";
        var kids = [h("span", "al-radio"), h("span", "al-choice-txt", { text: ch.t })];
        if (st.answers && ch.ok) kids.push(h("span", "al-ans-tag", { text: C.ui.ansTag }));
        var inner = [h("button", cls, { type: "button", disabled: st.answers ? "" : null, on: { click: function () { pickPredict(i); } } }, kids)];
        if (st.answers) inner.push(h("div", "al-choice-ex", { text: ch.ex }));   // 교사만 보기별 안내
        return h("div", "al-choice-wrap", null, inner);
      });
      var kids = [
        h("div", "al-predict-head", null, [h("span", "al-tag sm", { text: P.tag }), h("span", "al-predict-q", { text: P.q })]),
        h("div", "al-choices", null, cards),
      ];
      if (!st.answers && st.predictChoice != null && !st.redone) {
        kids.push(h("div", "al-pred-chosen", { text: C.ui.chosenGuide }));
        kids.push(h("div", "al-move-row", null, [h("button", "al-move", { type: "button", on: { click: doMove } }, C.ui.moveBtn)]));
      }
      return h("div", "al-predict", null, kids);
    }

    // ---------- 마무리 카드 ----------
    function finishEl() {
      var F = C.finish;
      return h("div", "al-finish", null, [
        h("div", "al-finish-title", { text: F.title }),
        h("p", "al-finish-body", { text: F.body1 }),
        h("p", "al-finish-body", { text: F.body2 }),
        h("a", "al-finish-link", { href: F.linkUrl, target: "_blank", rel: "noopener noreferrer" }, [
          F.linkText + " ",
          spanHTML('<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>'),
        ]),
        h("div", "al-finish-note", { text: F.note }),
      ]);
    }

    // ---------- 아래 줄 ----------
    function bottomEl() {
      var txt;
      if (st.redone) txt = C.ui.bottomDone;
      else if (!allPlaced()) txt = C.ui.bottomRemain(remainCards().length);
      else txt = "";   // 담은 뒤 '보라 테두리' 설명은 훈련 데이터 아래 범례로 옮김
      return h("div", "al-bottom", null, [h("span", "al-bottom-txt", { text: txt })]);
    }

    // ================= 렌더 =================
    function render() {
      root.classList.toggle("answers", st.answers);
      board.innerHTML = "";

      if (st.answers) {
        board.append(h("div", "al-ans-banner", null, [
          spanHTML('<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5c4700" stroke-width="2.4"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>'),
          C.answersBanner,
        ]));
      }

      board.append(headerEl());
      board.append(researcherEl());
      board.append(instrEl());

      var left = allPlaced() ? modelPanelEl() : nowCardEl();
      var right = trainEl();
      if (st.redone) right.append(h("div", "al-why-big", { text: C.ui.evalWhy }));   // 결과 한 줄: 어두운 판 밖, 예상 카드 바로 위
      if (st.locked || st.answers) right.append(predictEl());   // 예상 질문을 훈련 데이터 아래로
      board.append(h("div", "al-cols-main", null, [left, right]));

      if (st.redone) board.append(finishEl());

      board.append(bottomEl());
    }

    render();
    emit();

    return {
      setAnswers: function (on) { st.answers = !!on; render(); },
      reset: function () { st = fresh(); render(); emit(); },
      getState: function () { return { cur: curStage(), allDone: finished() }; },
      destroy: function () { root.innerHTML = ""; root.classList.remove("al-root", "answers"); },
    };
  }

  window.AiLabStudio = { mount: mount };
})();
