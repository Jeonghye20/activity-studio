/* =========================================================
   탈출 게임 공통 모듈 (AI 연구소 · 미래 직업 박람회 등 세트를 더해 씀)
   EscapeRoom.mount(root, { content, answers, student, code, set, persist,
                            embedded, onChange, onSolved })
     → { setAnswers(on), setStudent(s), reset(), getState(), destroy() }
   - 글 · 그림 · 배치는 content(세트)에서만 읽는다. 화면 문구를 박지 않는다.
   - 전시물: content.pieceOrder 의 이름마다 content[이름] 이 전시물 하나.
     전시물의 kind 로 종류를 고른다.
       compare  두 장치에 같은 입력을 넣어 비교 → 질문 두 개
       pick     카드 여러 장 중 맞는 것만 켜기 → 한 번에 판정
       sequence 장면마다 이름표 끼우기 → 움직이는 그림이 다음 장면으로
     kind 가 없으면 예전 이름(kiosk=compare, fans=pick, car=sequence)을 따른다.
   - C.review 가 있으면 문이 열린 뒤 '배운 것 정리하기'(정리 질문 + 보기별 오답 설명)로 이어진다.
   - 상태는 한 덩어리(st)로 관리하고 localStorage 에 저장한다(명세 5).
     전시물 상태는 st[전시물 이름] — AI 연구소의 예전 저장값과 같은 모양.
   ========================================================= */
(function () {
  "use strict";

  // ---- DOM 헬퍼 (수리 센터 · 의견 저울과 같은 방식) ----
  function h(tag, cls, attrs, kids) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (var k in attrs) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "html") e.innerHTML = attrs[k];
      else if (k === "on") { for (var ev in attrs[k]) e.addEventListener(ev, attrs[k][ev]); }
      else if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    [].concat(kids || []).forEach(function (c) {
      if (c == null || c === false) return;
      e.append(c.nodeType ? c : document.createTextNode(c));
    });
    return e;
  }
  function svg(s) { var e = h("span", "es-ic"); e.innerHTML = s; return e; }
  // [[ ]] 보라 형광펜 조각
  function hlFrag(text) {
    var frag = document.createDocumentFragment();
    (text || "").split(/(\[\[.*?\]\])/).forEach(function (seg) {
      if (/^\[\[.*\]\]$/.test(seg)) frag.append(h("span", "es-hl", { text: seg.slice(2, -2) }));
      else if (seg) frag.append(document.createTextNode(seg));
    });
    return frag;
  }

  // 아이콘 (SVG, 이모지 금지)
  function doorIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="#e8890c" stroke-width="2.2" stroke-linejoin="round"><path d="M6 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17"/><path d="M4 21h16"/><circle cx="13" cy="12" r="1.1" fill="#e8890c" stroke="none"/></svg>';
  }
  function lockIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="1.6"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  }
  function expandIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  }
  function helpIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.3 9.3a2.7 2.7 0 0 1 5.2 1c0 1.8-2.5 2.2-2.5 3.7"/><circle cx="12" cy="17" r="0.8" fill="currentColor" stroke="none"/></svg>';
  }
  function backIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  }
  function bookIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="#172036" stroke-width="2" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/></svg>';
  }
  function closeIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  }
  function personIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="#5d6880" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>';
  }
  function eyeIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="#5c4700" stroke-width="2.2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/></svg>';
  }

  function mount(root, opts) {
    opts = opts || {};
    var C = opts.content || (window.ESCAPE_CONTENTS && window.ESCAPE_CONTENTS.ailab) || {};
    var A = C.assetBase || "assets/";
    var onChange = typeof opts.onChange === "function" ? opts.onChange : function () {};
    var onSolved = typeof opts.onSolved === "function" ? opts.onSolved : function () {};
    var persist = opts.persist !== false;                 // 교사 활동지 화면이면 false
    var embedded = !!opts.embedded;                        // 활동지에 끼워진 경우
    var setName = opts.set || C.set || "ailab";
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var student = opts.student || null;
    var solvedSent = false;

    // ---- 저장 키 (세트 + 활동 코드 + 학생) ----
    function studentId() {
      if (!student) return "solo";
      return [student.grade, student.klass, student.no, student.name].filter(Boolean).join("-") || "solo";
    }
    var storeKey = "escape:" + setName + ":" + (opts.code || "local") + ":" + studentId();

    // ---- 전시물 목록 · 종류 ----
    var EX = C.pieceOrder || ["kiosk", "fans", "car"];
    var LEGACY_KIND = { kiosk: "compare", fans: "pick", car: "sequence" };
    function kindOf(id) { return (C[id] && C[id].kind) || LEGACY_KIND[id] || ""; }
    function isExhibit(id) { return EX.indexOf(id) >= 0; }
    function fill(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
    function blankCount() { return (C.door.sentence || []).filter(function (s) { return s.blank != null; }).length; }
    // 그림 · 대체 글 (세트에 없으면 AI 연구소 이름)
    function asset(k, dflt) { return (C.assets && C.assets[k]) || dflt; }
    var ALT = Object.assign({ piece: "출입 카드 조각", keeperLobby: "출입문 지킴이", keeperDoor: "지킴이", mover: "자율 주행 자동차" }, C.alt || {});

    // ---- 상태 (명세 5, 한 덩어리) ----
    function freshExhibit(id) {
      var E = C[id], k = kindOf(id);
      if (k === "compare") return { card: 0, shown: false, searched: fill(E.cards.length, false), q1: null, q2: null, wrong: { q1: 0, q2: 0 } };
      if (k === "pick") return { order: null, on: fill(E.units.length, false), tries: 0, solved: false, result: null };
      if (k === "sequence") return { step: 0, wrongAt: fill(E.scenes.length, 0) };
      return {};
    }
    function freshReview() {
      var n = C.review.questions.length;
      return { q: 0, tried: C.review.questions.map(function () { return []; }), ok: fill(n, false), last: null };
    }
    function freshState() {
      var s = { view: "lobby", pieces: {} };
      EX.forEach(function (id) { s.pieces[id] = false; });
      EX.forEach(function (id) { s[id] = freshExhibit(id); });
      s.door = { blanks: fill(blankCount(), null), blankWrong: 0, last: null, lastWrong: 0, open: false };
      if (C.review) s.review = freshReview();
      return s;
    }
    var st = freshState();
    var shownAnswers = !!opts.answers;
    var justFound = false;     // 조각을 방금 찾음 → 로비 복귀 시 2초 칭찬
    var lobbyPraise = false;   // 로비 지킴이 칭찬 표정(2초)
    var doorSurprise = false;  // 출입문에서 맞지 않는 답 → 다음 누름까지 놀람
    var helpOpen = false;      // 도움말 창 열림
    var praiseTimer = null;

    // 저장된 상태 이어 하기
    if (persist) {
      try {
        var saved = JSON.parse(localStorage.getItem(storeKey) || "null");
        if (saved && saved.pieces) st = Object.assign(freshState(), saved);
      } catch (e) { /* 저장값이 깨졌으면 처음부터 */ }
    }
    function pieceCount() {
      return EX.reduce(function (n, k) { return n + (st.pieces[k] ? 1 : 0); }, 0);
    }
    function allPieces() { return pieceCount() >= EX.length; }

    function save() {
      if (!persist) return;
      try { localStorage.setItem(storeKey, JSON.stringify(st)); } catch (e) { /* 용량 초과 등 무시 */ }
    }
    function emit() {
      save();
      onChange({
        view: st.view,
        pieces: pieceCount(),
        done: !!st.door.open,
        tries: triesAll(),
        answers: {},
      });
      if (st.door.open && !solvedSent) { solvedSent = true; onSolved(); }
    }

    // 수업 중 '도움 필요'용 틀린 횟수 (전시물별 + 출입문)
    function triesOf(id) {
      var s = st[id], k = kindOf(id);
      if (k === "compare") return s.wrong.q1 + s.wrong.q2;
      if (k === "pick") return s.tries;
      if (k === "sequence") return s.wrongAt.reduce(function (a, b) { return a + b; }, 0);
      return 0;
    }
    function triesAll() {
      var t = {};
      EX.forEach(function (id) { t[id] = triesOf(id); });
      t.door = st.door.blankWrong + st.door.lastWrong;
      return t;
    }

    // ---- 화면 이동 ----
    function go(view) {
      if (view === "door" && !allPieces() && !shownAnswers) { shakeDoorNote(); return; }
      if ((view === "review" || view === "reviewEnd") && !(C.review && (st.door.open || shownAnswers))) return;
      helpOpen = false;
      if (view === "door") doorSurprise = false;
      if (view === "lobby" && justFound) {
        justFound = false; lobbyPraise = true;
        if (praiseTimer) clearTimeout(praiseTimer);
        praiseTimer = setTimeout(function () { lobbyPraise = false; render(); }, 2000);
      }
      st.view = view;
      render(); emit();
    }
    function shakeDoorNote() {
      var note = board.querySelector(".es-door-note");
      if (!note || reduced) return;
      note.classList.remove("shake"); void note.offsetWidth; note.classList.add("shake");
    }

    // ---- 판 틀 ----
    root.classList.add("es-root");
    var setCls = "es-set-" + String(setName).replace(/[^a-z0-9-]/gi, "");
    root.classList.add(setCls);              // 세트 전용 CSS 는 이 클래스 아래에만
    root.innerHTML = "";
    // 좁게 끼웠을 때 안내 띠 (판 위, 원래 크기 — 줄어든 판과 함께 작아지지 않음)
    var narrow = h("div", "es-narrow", { style: "display:none" }, [
      h("span", "es-narrow-txt", { text: (C.header && C.header.narrowNotice) || "" }),
      h("button", "es-narrow-btn", { type: "button", on: { click: toggleFull } }, (C.header && C.header.narrowBtn) || ""),
    ]);
    var stage = h("div", "es-stage");
    var board = h("div", "es-board");
    stage.append(board);
    root.append(narrow);
    root.append(stage);

    // 끼운 자리가 1040px 보다 좁으면 판 전체를 비율대로 줄임. 전체화면이면 화면에 맞게 키움
    // 정답 보기로 늘어난 판 높이(board.offsetHeight)를 그대로 반영한다
    function fit() {
      var bh = board.offsetHeight || 720;
      if (document.fullscreenElement) {
        narrow.style.display = "none";
        var availW = stage.clientWidth || window.innerWidth;
        var availH = stage.clientHeight || window.innerHeight;
        var fsc = Math.min(availW / 1040, availH / bh);
        board.style.transform = "scale(" + fsc + ")";
        stage.style.height = "";
        return;
      }
      var avail = stage.clientWidth || root.clientWidth || 1040;
      narrow.style.display = (embedded && avail < 880) ? "flex" : "none";
      var scale = avail < 1040 ? avail / 1040 : 1;
      board.style.transform = scale < 1 ? "scale(" + scale + ")" : "";
      stage.style.height = Math.round(bh * scale) + "px";
    }

    // ---- 지킴이 말풍선: 한 글자씩 쓰기 (40ms, 말이 바뀔 때만) ----
    var bubble = { span: null, target: "", shown: 0, timer: null, done: {} };
    function bubbleStop() { if (bubble.timer) { clearInterval(bubble.timer); bubble.timer = null; } }
    function bubbleReveal() {
      if (!bubble.target) return;
      bubbleStop();
      bubble.shown = bubble.target.length;
      if (bubble.span) bubble.span.textContent = bubble.target;
      bubble.done[bubble.target] = true;
    }
    function bubbleAttach(span, full) {
      bubble.span = span;
      if (reduced || bubble.done[full]) {              // 움직임 끔 · 이미 다 쓴 말 → 한 번에
        bubbleStop();
        bubble.target = full; bubble.shown = full.length; bubble.done[full] = true;
        span.textContent = full;
        return;
      }
      if (bubble.target === full && bubble.timer) {    // 같은 말을 이어 쓰는 중
        span.textContent = full.slice(0, bubble.shown);
        return;
      }
      bubbleStop();                                     // 새 말: 처음부터 한 글자씩
      bubble.target = full; bubble.shown = 0;
      span.textContent = "";
      bubble.timer = setInterval(function () {
        bubble.shown++;
        if (bubble.span) bubble.span.textContent = bubble.target.slice(0, bubble.shown);
        if (bubble.shown >= bubble.target.length) { bubbleStop(); bubble.done[bubble.target] = true; }
      }, 40);
    }
    // 말풍선 DOM: 전체 글자(숨김)로 크기를 잡아 두고, 그 위에 쓰는 글자를 얹는다
    function makeBubble(cls, full, attrs) {
      var anim = h("span", "es-bubble-anim", { "aria-hidden": "true" });
      var inner = h("div", "es-bubble-txt", null, [
        h("span", "es-bubble-full", { "aria-hidden": "true", text: full }),
        anim,
      ]);
      var a = Object.assign({
        role: "button", tabindex: "0", "aria-label": full,
        on: {
          click: bubbleReveal,
          keydown: function (e) { if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") { e.preventDefault(); bubbleReveal(); } },
        },
      }, attrs || {});
      var el = h("div", cls, a, [inner]);
      bubbleAttach(anim, full);
      return el;
    }

    // ================= 공통 머리 줄 =================
    function headerEl() {
      var onLobby = st.view === "lobby";
      // 왼쪽
      var left;
      if (onLobby) {
        left = h("div", "es-head-l", null, [
          svg(doorIcon()),
          h("span", "es-head-title", { text: C.header.lobbyTitle }),
        ]);
      } else {
        left = h("div", "es-head-l", null, [
          h("button", "es-back", { type: "button", on: { click: function () { go("lobby"); } } },
            [svg(backIcon()), h("span", null, { text: C.header.toLobby })]),
          h("span", "es-head-name", { text: C.viewName[st.view] || "" }),
        ]);
      }
      // 오른쪽: 출입 카드 조각 + 조각 칸 세 개 (+ 로비에서만 모은 조각 수) + 전체화면
      var slots = EX.map(function (key) {
        return h("span", "es-slot" + (st.pieces[key] ? " filled" : ""), { "aria-hidden": "true" });
      });
      var rightKids = [
        h("span", "es-head-piece", { text: C.header.pieceLabel }),
        h("span", "es-slots", null, slots),
      ];
      if (onLobby) rightKids.push(h("span", "es-head-count", { text: C.header.pieceCount[pieceCount()] }));
      // 도움말 버튼 (전시물 · 출입문 머리 줄, 전체화면 왼쪽). 로비는 아래 줄에 둠
      if (!onLobby) rightKids.push(h("button", "es-ghost es-help", { type: "button", on: { click: openHelp } },
        [svg(helpIcon()), h("span", null, { text: C.header.help })]));
      // 전체화면 버튼
      var fullLabel = isFull() ? C.header.fullscreenExit : C.header.fullscreen;
      rightKids.push(h("button", "es-ghost es-full", { type: "button", "aria-label": fullLabel, on: { click: toggleFull } },
        [svg(expandIcon()), h("span", null, { text: fullLabel })]));
      var right = h("div", "es-head-r", null, rightKids);
      return h("div", "es-head", null, [left, right]);
    }

    // ================= 로비 =================
    function lobbyBody() {
      var L = C.lobby, lay = L.layout;
      var body = h("div", "es-body es-lobby", lay.bodyH ? { style: "flex:none;height:" + lay.bodyH + "px" } : null);

      // 배경
      body.append(h("img", "es-bg", { src: A + lay.bg.src, alt: "",
        style: "width:" + lay.bg.w + "px;top:" + lay.bg.top + "px;left:0" }));

      // 간판 글자
      body.append(h("div", "es-sign", { style: pos(lay.sign) + ";width:" + lay.sign.w + "px;height:" + lay.sign.h + "px" + (lay.sign.size ? ";font-size:" + lay.sign.size + "px" : ""), text: L.sign }));

      // 지킴이 (표정은 상태에 따라). kind:"body" 면 서 있는 캐릭터 — 높이는 그림 비율대로
      var kb = lay.keeper.kind === "body";
      body.append(h("img", "es-keeper" + (kb ? " body" : ""), { src: A + keeperFace(), alt: keeperAlt(ALT.keeperLobby),
        style: pos(lay.keeper) + ";width:" + lay.keeper.w + "px;height:" + (kb ? "auto" : lay.keeper.h + "px") }));

      // 말풍선
      var cnt = pieceCount();
      var say = cnt >= 3 ? L.keeperSay.all : cnt >= 1 ? L.keeperSay.some : L.keeperSay.none;
      body.append(makeBubble("es-bubble" + (lay.bubble.tail ? " tail-" + lay.bubble.tail : ""), say, { style: pos(lay.bubble) + ";width:" + lay.bubble.w + "px" }));

      // 그림 위 글자 · 장식 (세트 값 lay.labels: [{cls, text, style}])
      (lay.labels || []).forEach(function (lb) {
        body.append(h("div", "es-lb" + (lb.cls ? " " + lb.cls : ""), { text: lb.text || null, style: lb.style || null, "aria-hidden": lb.text ? null : "true" }));
      });

      // 이름표 4개
      L.tags.forEach(function (t) {
        body.append(tagEl(t));
      });

      return body;
    }
    function pos(o) { return "left:" + o.left + "px;top:" + o.top + "px"; }
    // {left,top,w,h} → 인라인 자리 (없으면 null). h 가 없으면 그림 비율대로
    function boxStyle(b) {
      if (!b) return null;
      var o = [];
      if (b.left != null) o.push("left:" + b.left + "px");
      if (b.top != null) o.push("top:" + b.top + "px");
      if (b.w != null) o.push("width:" + b.w + "px");
      o.push("height:" + (b.h != null ? b.h + "px" : "auto"));
      return o.join(";");
    }

    function tagEl(t) {
      var L = C.lobby;
      var name = C.viewName[t.key];
      var found = !!st.pieces[t.key];
      var isDoor = t.key === "door";
      var locked = isDoor && !allPieces() && !shownAnswers;

      var cls = "es-tag";
      if (found) cls += " found";
      if (locked) cls += " locked";

      var kids = [];
      if (found) {
        kids.push(h("span", "es-tag-check", { text: "✓" }));
        kids.push(h("span", "es-tag-name", { text: name + L.foundSuffix }));
      } else if (locked) {
        kids.push(svg(lockIcon()));
        kids.push(h("span", "es-tag-name", { text: name }));
      } else {
        kids.push(h("span", "es-tag-dot", { "aria-hidden": "true" }));
        kids.push(h("span", "es-tag-name", { text: name }));
      }

      return h("button", cls, {
        type: "button",
        style: "left:" + t.left + "px;top:" + t.top + "px",
        on: { click: function () { go(t.key); } },
      }, kids);
    }

    function lobbyBottom() {
      var L = C.lobby;
      var inst = allPieces() ? L.inst.all : L.inst.notAll;
      return h("div", "es-bottom", null, [
        h("div", "es-inst", null, [hlFrag(inst)]),
        h("div", "es-bottom-r", null, [
          h("span", "es-door-note", { text: L.doorLockedNote }),
          // 도움말 버튼 (로비는 아래 줄)
          h("button", "es-ghost es-help", { type: "button", on: { click: openHelp } },
            [svg(helpIcon()), h("span", null, { text: C.header.help })]),
        ]),
      ]);
    }

    // ================= 전시물 · 출입문 =================
    function stubBody() { return h("div", "es-body es-stub"); }

    // 지시 한 줄 (전시물 · 출입문 공통, 형광펜 한 군데)
    function instBar(txt) {
      return h("div", "es-instbar", null, [hlFrag(txt)]);
    }

    // 조각 그림 (전시물 공통)
    function pieceImg(cls, style) {
      return h("img", cls, { src: A + asset("piece", "card-piece.png"), alt: ALT.piece, style: style || null });
    }
    function foundNow(id) { st.pieces[id] = true; justFound = true; }

    // ---------- 세트 그림 함수에 넘기는 도구 ----------
    function hookCtx() { return { h: h, A: C.assetBase || A, answers: shownAnswers, listRow: listRow, mark: markEl }; }
    // 리스트 한 줄: 설명 · 이름판(머리 그림) · 번호 칸(칸 그림 + 위에 꽂힌 카드). C.listImg = { head, cell }
    //  o = { name, cap, vals, scale(1=칸 90px), hl:[칸 번호], hlColor:'orange'|'green', start(번호 시작, 0부터), cont(이어지는 줄: 이름판 자리 비움) }
    // ◯ · × 를 글자 대신 도형으로 (글꼴마다 크기가 달라지지 않게). sz = 칸 너비
    function markEl(v, sz) {
      var d = Math.round(sz * .62), t = Math.max(2, Math.round(sz * .12));
      if (v === "◯") return h("span", "es-mk-o", { "aria-label": "◯", style: "width:" + d + "px;height:" + d + "px;border-width:" + t + "px" });
      var bar = "left:" + Math.round((d - t) / 2) + "px;top:-" + Math.round(d * .12) + "px;width:" + t + "px;height:" + Math.round(d * 1.24) + "px;border-radius:" + t + "px";
      return h("span", "es-mk-x", { "aria-label": "×", style: "width:" + d + "px;height:" + d + "px" }, [
        h("span", null, { style: bar + ";transform:rotate(45deg)" }), h("span", null, { style: bar + ";transform:rotate(-45deg)" }),
      ]);
    }
    // 리스트 한 줄: 설명 · 이름판(머리 그림) · 번호 칸(칸 그림 + 위에 올린 카드). C.listImg = { head, cell }
    //  o = { name, cap, vals, scale(1=칸 90px), hl:[칸 번호], hlColor:'orange'|'green', start(번호 시작, 0부터), cont(이어지는 줄: 이름판 자리 비움) }
    //  카드는 칸 위에 통째로 올리고, 번호 · 이름은 그림 속 작은 판 위에 흰 판을 따로 그려 가운데 맞춤
    function listRow(o) {
      var k = o.scale || 1, LI = C.listImg || {};
      var cw = Math.round(90 * k), ch = Math.round(79 * k), hw = Math.round(88 * k);
      var cdw = Math.max(18, Math.round(42 * k)), cdh = Math.max(19, Math.round(44 * k)), peek = cdh + Math.round(4 * k);
      var nw = Math.max(24, Math.round(34 * k)), nh = Math.max(16, Math.round(20 * k));
      var cells = o.vals.map(function (v, i) {
        var hl = (o.hl || []).indexOf(i) >= 0;
        return h("span", "es-lr-cell" + (hl ? " hl " + (o.hlColor || "orange") : ""), { style: "width:" + cw + "px;height:" + (ch + peek) + "px" }, [
          h("span", "es-lr-card", { style: "left:" + Math.round((cw - cdw) / 2) + "px;width:" + cdw + "px;height:" + cdh + "px" }, [markEl(v, cdw)]),
          h("img", null, { src: (C.assetBase || A) + LI.cell, alt: "", style: "width:" + cw + "px;height:" + ch + "px" }),
          h("span", "es-lr-no", { text: String(i + 1 + (o.start || 0)), style: "left:" + Math.round((cw - nw) / 2) + "px;top:" + (peek + Math.round(.859 * ch) - Math.round(nh / 2)) + "px;width:" + nw + "px;height:" + nh + "px;font-size:" + Math.max(11, Math.round(13 * k)) + "px" }),
        ]);
      });
      return h("div", "es-lr", null, [
        o.cap != null ? h("span", "es-lr-cap", { html: o.cap, style: "width:" + Math.round(104 * Math.max(k, .85)) + "px;padding-bottom:" + Math.round(22 * k) + "px" }) : null,
        o.cont ? h("span", "es-lr-head", { style: "width:" + hw + "px;height:" + ch + "px", "aria-hidden": "true" }) : h("span", "es-lr-head", { style: "width:" + hw + "px;height:" + ch + "px" }, [
          h("img", null, { src: (C.assetBase || A) + LI.head, alt: "", style: "width:" + hw + "px;height:" + ch + "px" }),
          h("span", "es-lr-name", { text: o.name, style: "left:" + Math.round(hw * .08) + "px;top:" + Math.round(ch * .1) + "px;width:" + Math.round(hw * .84) + "px;height:" + Math.round(ch * .3) + "px;font-size:" + Math.max(13, Math.round(17 * k)) + "px" }),
        ]),
      ].concat(cells));
    }

    // ---------- compare: 두 장치 비교 (예: 도서 검색대) ----------
    function cmpSolved(id) { return !!st.pieces[id]; }
    function cmpAllSearched(id) { return st[id].searched.every(Boolean); }

    function cmpSelectCard(id, i) {
      var s = st[id];
      if (s.card === i) return;
      s.card = i;
      s.shown = false;          // 카드를 바꾸면 두 장치 결과를 지움
      render(); save();
    }
    function cmpSearch(id) {
      var s = st[id];
      s.searched[s.card] = true;
      s.shown = true;
      render(); emit();
    }
    function cmpAnswer(id, q, i) {
      if (cmpSolved(id)) return;
      var K = C[id], s = st[id], def = K[q];
      s[q] = i;
      if (i !== def.answer) { s.wrong[q] += 1; }
      else if (s.q1 === K.q1.answer && s.q2 === K.q2.answer) { foundNow(id); }   // 두 질문을 다 맞히면 (순서 상관없음)
      render(); emit();
    }

    function compareBody(id) {
      var K = C[id];
      var stack = K.layout === "stack";
      var body = h("div", "es-ebody es-kiosk" + (stack ? " stack" : ""));
      // 위: 카드 열 + 장치 두 대 (K.layout:'stack' 이면 장치 두 대를 위아래로)
      body.append(h("div", "es-kiosk-top", null, stack
        ? [cmpCardCol(id, K), h("div", "es-bstack", null, [cmpBooth(id, K, 0), cmpBooth(id, K, 1)])]
        : [cmpCardCol(id, K), cmpBooth(id, K, 0), cmpBooth(id, K, 1)]));
      // 아래: 질문
      body.append(cmpQuestions(id, K));
      return body;
    }

    function cmpCardCol(id, K) {
      var s = st[id];
      var cards = K.cards.map(function (c, i) {
        var on = s.card === i;
        var info = K.cardJoin
          ? [h("div", "es-guest-lbl", { text: c.name + K.cardJoin + K.oftenLabel }), h("div", "es-guest-field big", { text: c.fields })]
          : [h("div", "es-guest-name", { text: c.name }), h("div", "es-guest-lbl", { text: K.oftenLabel }), h("div", "es-guest-field", { text: c.fields })];
        if (s.searched[i]) info.push(h("div", "es-guest-done", { text: K.searchedTag }));
        return h("button", "es-guest" + (on ? " on" : ""), { type: "button", "aria-pressed": K.cardJoin ? (on ? "true" : "false") : null, on: { click: function () { cmpSelectCard(id, i); } } }, [
          c.face ? h("img", "es-guest-face", { src: C.assetBase + c.face, alt: K.cardJoin ? "" : c.name }) : null,
          h("div", "es-guest-info", null, info),
        ]);
      });
      return h("div", "es-kiosk-cards", null, [
        h("div", "es-col-title", { text: K.cardTitle }),
        h("div", "es-guest-list", null, cards),
        K.query != null ? h("div", "es-col-title", { text: K.queryTitle }) : null,
        K.query != null ? h("div", "es-query-row", null, [
          h("div", "es-query-box", { text: K.query }),
          h("button", "es-primary es-search", { type: "button", on: { click: function () { cmpSearch(id); } } }, K.searchBtn),
        ]) : h("button", "es-primary es-search wide", { type: "button", on: { click: function () { cmpSearch(id); } } }, K.searchBtn),
      ]);
    }

    // 장치 결과: head · sub 는 글 또는 함수(카드), items 는 목록 또는 카드별 목록(perCard)
    function val(v, card) { return typeof v === "function" ? v(card) : v; }
    function cmpBooth(id, K, b) {
      var booth = K.booths[b];
      var s = st[id];
      var card = K.cards[s.card];
      // booth.build(card, ctx, cardIndex) → 결과 화면을 세트가 그림. booth.panel 이면 장치 그림 없이 이름판 + 결과 칸
      if (booth.panel) {
        // stack 배치: 결과 글을 제목 줄 오른쪽 끝에 두고, 그림은 그 아래 가운데
        var stackL = K.layout === "stack";
        var msg = s.shown && booth.head ? h("span", "es-bp-msg", { text: val(booth.head, card) }) : null;
        var inner = !s.shown
          ? h("div", "es-booth-pre", null, K.beforeSearch.map(function (t) { return h("div", null, { text: t }); }))
          : h("div", "es-bp-res", null, [booth.build ? booth.build(card, hookCtx(), s.card) : null, stackL ? null : msg]);
        return h("div", "es-booth es-booth-panel", null, [
          h("div", "es-bp-title", null, [
            h("span", "es-bp-plate", { text: booth.plate }),
            booth.note ? h("span", "es-bp-note", { text: booth.note }) : null,
            stackL ? h("span", "es-bp-sp") : null,
            stackL ? msg : null,
          ]),
          inner,
        ]);
      }
      var screen;
      if (!s.shown) {
        screen = h("div", "es-booth-pre", null, K.beforeSearch.map(function (t) { return h("div", null, { text: t }); }));
      } else {
        var res;
        if (booth.pics) {          // 결과를 그림 칸으로: [{src,label}] (perCard 면 카드마다)
          var pics = booth.perCard ? booth.pics[s.card] : booth.pics;
          res = h("div", "es-booth-pics", null, pics.map(function (p) {
            return h("div", "es-booth-pic", null, [
              h("img", null, { src: C.assetBase + p.src, alt: p.label }),
              h("div", "es-booth-piclbl", { text: p.label }),
            ]);
          }));
        } else {
          var items = booth.perCard ? booth.items[s.card] : booth.items;
          res = h("ul", "es-booklist", null, items.map(function (t, i) { return bookItem(t, i); }));
        }
        screen = h("div", "es-booth-res", null, [
          h("div", "es-booth-head" + (booth.accent ? " orange" : ""), { text: val(booth.head, card) }),
          h("div", "es-booth-sub", { text: val(booth.sub, card) }),
          res,
        ]);
      }
      // 장치 그림 위에 얹기 (자리는 세트의 boothLayout, 장치마다 booth.layout 으로 바꿀 수 있음)
      var L = Object.assign({}, K.boothLayout || {}, booth.layout || {});
      var showSlot = K.slot !== false;
      return h("div", "es-booth", null, [
        h("img", "es-booth-img", { src: C.assetBase + (booth.img || K.boothImg || "kiosk.png"), alt: booth.alt || "" }),
        h("div", "es-booth-screen", { style: L.screen || null }, [
          booth.shop ? h("div", "es-booth-screenhead", null, [
            svg(bookIcon()),
            h("span", "es-booth-shop", { text: booth.shop }),
            h("span", "es-booth-query", { text: K.queryHead }),
          ]) : null,
          screen,
        ]),
        showSlot ? h("div", "es-booth-slot", { style: "background:" + card.color + (L.slot ? ";" + L.slot : "") }) : null,
        showSlot ? h("div", "es-booth-inserted", { text: card.name, style: L.inserted || null }) : null,
        h("div", "es-booth-plate", { text: booth.plate, style: L.plate || null }),
      ]);
    }
    function bookItem(t, i) {
      var cols = ["#4dabf7", "#fcc419", "#82c91e", "#ff922b", "#20c997"];
      return h("li", "es-book", null, [
        h("span", "es-book-chip", { style: "background:" + cols[i % cols.length] }),
        h("span", null, { text: t }),
      ]);
    }

    function cmpQuestions(id, K) {
      var s = st[id];
      // 정답 보기에서 C.answers.openLocked 면 잠긴 질문도 열어 정답 표시
      var openForAns = shownAnswers && C.answers && C.answers.openLocked;
      if (!cmpAllSearched(id) && !openForAns) {
        var remain = s.searched.filter(function (v) { return !v; }).length;
        return h("div", "es-kiosk-q", null, [
          h("div", "es-q-locked", null, [svg(lockIcon()), h("span", null, { text: K.locked(K.remainWords[remain]) })]),
        ]);
      }
      var kids;
      if (K.layout === "stack") {
        // 질문 두 줄: 번호 · 질문(아래에 틀림 글) · 보기 두 개. 두 질문을 함께 보여 줌
        kids = [h("div", "es-q-rows", null, [cmpQuestion(id, K, "q1", 1), cmpQuestion(id, K, "q2", 2)])];
      } else {
        var cols = [cmpQuestion(id, K, "q1")];
        if (s.q1 === K.q1.answer || openForAns) cols.push(cmpQuestion(id, K, "q2"));
        kids = [h("div", "es-q-cols", null, cols)];
      }
      if (cmpSolved(id)) {
        kids.push(h("div", "es-q-found", null, [
          pieceImg("es-q-piece"),
          h("span", null, { text: K.foundMsg }),
        ]));
      }
      return h("div", "es-kiosk-q", null, kids);
    }
    function cmpQuestion(id, K, q, num) {
      var def = K[q];
      var picked = st[id][q];
      var correct = picked === def.answer;
      var kids = [h("div", "es-q-prompt", { text: def.prompt })];
      var choices = def.choices.map(function (txt, i) {
        var cls = "es-choice";
        if (picked === i) cls += correct ? " right" : " wrong";
        if (shownAnswers && i === def.answer) cls += " ans";
        var mark = picked === i ? h("span", "es-choice-mk", { text: correct ? "✓ " : "다시 " }) : null;
        return h("button", cls, { type: "button", disabled: cmpSolved(id) ? "" : null, on: { click: function () { cmpAnswer(id, q, i); } } }, [
          h("span", "es-choice-dot"), mark, h("span", null, { text: txt }),
          shownAnswers && i === def.answer ? h("span", "es-ans-tag", { text: "✓ 정답" }) : null,
        ]);
      });
      var notes = [];
      // 틀림 글 / 2단계 도움말
      if (picked != null && !correct) {
        notes.push(h("div", "es-q-wrong", { text: def.wrong }));
        if (st[id].wrong[q] >= 2) notes.push(h("div", "es-q-help2", { text: def.help2 }));
      }
      if (num) {   // 한 줄 모양 (stack)
        return h("div", "es-qrow", null, [
          h("span", "es-q-num", { text: String(num) }),
          h("div", "es-qrow-text", null, kids.concat(notes)),
          h("div", "es-choices", null, choices),
        ]);
      }
      kids.push(h("div", "es-choices", null, choices));
      return h("div", "es-qblock", null, kids.concat(notes));
    }

    // ---------- pick: 맞는 것만 골라 켜기 (예: 선풍기 진열대) ----------
    // 맞는 카드 = units[].answer (없으면 units[].ai)
    function pkIsAns(u) { return u.answer != null ? !!u.answer : !!u.ai; }
    function pkCols(F) { return F.cols || 3; }
    function pkRows(F) { return F.rows || Math.ceil(F.units.length / pkCols(F)); }
    // 자리 섞기 — 윗줄에 맞는 카드가 1장 이상, (한 줄 칸 수 − 1)장 이하가 될 때까지 다시 섞음
    //  F.topMax 가 있으면 윗줄 맞는 카드를 그 수 이하로
    function pkShuffle(F) {
      var n = F.units.length, cols = pkCols(F);
      var topMax = F.topMax != null ? F.topMax : cols - 1;
      var idx = []; for (var q = 0; q < n; q++) idx.push(q);
      function ansTop(order) { var c = 0; for (var p = 0; p < cols; p++) if (pkIsAns(F.units[order[p]])) c++; return c; }
      var guard = 0, c;
      do {
        for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
        c = ansTop(idx);
      } while ((c < 1 || c > topMax) && ++guard < 60);
      return idx.slice();
    }
    function pkInit(id) {
      if (st[id].order) return;
      var F = C[id];
      // F.shuffle === false 면 자리를 섞지 않음 (번호가 곧 뜻인 카드)
      st[id].order = F.shuffle === false ? F.units.map(function (_, i) { return i; }) : pkShuffle(F);
      save();
    }
    function pkCorrect(id) {
      var F = C[id], s = st[id];
      return s.on.every(function (v, p) { return v === pkIsAns(F.units[s.order[p]]); });
    }
    function pkOnCount(id) { return st[id].on.filter(Boolean).length; }

    function pkToggle(id, pos) {
      var s = st[id];
      if (s.solved) return;
      s.on[pos] = !s.on[pos];
      s.result = null;           // 스위치를 바꾸면 틀림 표시를 지움
      render(); save();
    }
    function pkSend(id) {
      var s = st[id];
      if (s.solved) return;
      if (pkCorrect(id)) { s.solved = true; s.result = "done"; foundNow(id); }
      else { s.tries += 1; s.result = "wrong"; }
      render(); emit();
    }

    function pickBody(id) {
      pkInit(id);
      var F = C[id];
      if (F.lists) return pickListsBody(id, F);
      var body = h("div", "es-ebody es-fans" + (F.bodyClass ? " " + F.bodyClass : ""));
      // 진열대 (칸 × 줄)
      var shelf = h("div", "es-shelf");
      var rows = pkRows(F), cols = pkCols(F);
      for (var row = 0; row < rows; row++) {
        var rowEl = h("div", "es-shelf-row");
        for (var col = 0; col < cols; col++) {
          var p = row * cols + col;
          if (p < F.units.length) rowEl.append(pkCell(id, F, p));
        }
        shelf.append(rowEl);
        if (row < rows - 1) shelf.append(h("div", "es-shelf-bar"));
      }
      body.append(shelf);
      body.append(pkBottom(id, F));
      return body;
    }

    // 카드 그림: 회전 날개(blade) + 몸통(body) 두 겹, 또는 그림 한 장(img)
    function pkFigure(u, on) {
      if (u.img) {
        return h("div", "es-fan es-pk-fig" + (on ? " on" : ""), null, [
          h("img", "es-pk-img", { src: C.assetBase + u.img, alt: "" }),
        ]);
      }
      return h("div", "es-fan", null, [
        on ? h("div", "es-wind", null, [h("i"), h("i"), h("i")]) : null,
        h("img", "es-fan-blade" + (on ? " spin" : ""), { src: C.assetBase + (u.blade || "fan-blade-" + u.n + ".png"), alt: "" }),
        h("img", "es-fan-body", { src: C.assetBase + (u.body || "fan-body-" + u.n + ".png"), alt: "" }),
      ]);
    }

    function pkCell(id, F, pos) {
      var s = st[id];
      var u = F.units[s.order[pos]];
      var on = s.on[pos];
      // 소품 + 이름표
      var prop = u.prop ? h("div", "es-fan-prop", null, [
        h("img", null, { src: C.assetBase + u.prop, alt: "" }),
        u.propText ? h("span", "es-fan-proptext", { text: u.propText }) : null,
      ]) : null;
      var right = h("div", "es-fan-right", null, [
        h("div", "es-fan-tagrow", null, [
          prop,
          h("span", "es-fan-tag", { style: "background:" + u.color, text: u.label }),
          shownAnswers && pkIsAns(u) ? h("span", "es-fan-anstag", { text: C.answers.tag }) : null,
        ]),
        h("div", "es-fan-card", { text: u.card }),
        h("button", "es-switch" + (on ? " on" : ""), {
          type: "button", role: "switch", "aria-checked": on ? "true" : "false",
          disabled: s.solved ? "" : null,
          on: { click: function () { pkToggle(id, pos); } },
        }, [h("span", "es-switch-knob"), h("span", "es-switch-lbl", { text: on ? F.switchOn : F.switchOff })]),
      ]);
      // F.figure:false 면 카드 그림 없이 글 카드 (소품 그림 + 이름표 + 문장 + 스위치)
      if (F.figure === false) return h("div", "es-fan-cell es-pk-text" + (on ? " on" : ""), null, [right]);
      return h("div", "es-fan-cell", null, [pkFigure(u, on), right]);
    }

    function pkBottom(id, F) {
      var cm = F.cover, s = st[id];
      var state = s.result;         // null | 'wrong' | 'done'
      // 자리: cm.box(덮개 전체) · standBox · clothBox · pieceBox. shakeWhole 이면 틀릴 때 받침까지 들썩임
      var coverCls = "es-cover" + (state === "done" ? " flew" : state === "wrong" ? " shake" : "") + (cm.shakeWhole ? " whole" : "");
      var cover = h("div", coverCls, { style: boxStyle(cm.box) }, [
        state === "done" ? pieceImg("es-cover-piece", boxStyle(cm.pieceBox)) : null,
        h("img", "es-cover-stand", { src: C.assetBase + (cm.stand || "cover-stand.png"), alt: cm.standAlt || "", style: boxStyle(cm.standBox) }),
        h("img", "es-cover-cloth", { src: C.assetBase + (cm.cloth || "cover-cloth.png"), alt: "", style: boxStyle(cm.clothBox) }),
        F.qMark ? h("span", "es-cover-q", { text: F.qMark }) : null,
      ]);
      // 안내 글
      var msgKids, msgCls = "es-cover-msg";
      if (state === "done") { msgCls += " green"; msgKids = [h("div", null, { text: cm.done })]; }
      else if (state === "wrong") {
        msgCls += " orange";
        msgKids = [h("div", null, { text: cm.wrong })];
        if (s.tries >= 2) msgKids.push(h("div", "es-cover-help2", { text: cm.help2 }));
      } else msgKids = [h("div", null, { text: cm.start })];

      return h("div", "es-fans-bottom", null, [
        cover,
        h("div", msgCls, null, msgKids),
        h("div", "es-fans-send", null, [
          h("span", "es-fans-count", { text: F.onCount(pkOnCount(id)) }),
          h("button", "es-primary", { type: "button", disabled: s.solved ? "" : null, on: { click: function () { pkSend(id); } } }, F.sendBtn),
        ]),
      ]);
    }

    // pick 의 리스트 모양 (F.lists): 리스트 두 줄을 위아래로 놓고 번호마다 버튼 하나
    //  F.lists = { lead, rows:[{key, name, cap}] } · units[i][key] = 칸 값 · cover.machine 그림 + lamps 자리
    function pickListsBody(id, F) {
      var s = st[id], LS = F.lists, cm = F.cover, state = s.result, k = LS.scale || 1;
      var rows = LS.rows.map(function (r) {
        return listRow({ name: r.name, cap: r.cap, scale: k, vals: s.order.map(function (u) { return F.units[u][r.key]; }) });
      });
      // 버튼 줄을 번호 칸에 맞춤 (listRow 와 같은 셈)
      var colW = Math.round(90 * k) - 3, padL = Math.round(104 * Math.max(k, .85)) + Math.round(88 * k) - 3;
      var btns = s.order.map(function (u, p) {
        var on = s.on[p], isAns = pkIsAns(F.units[u]);
        return h("span", "es-pkl-btncol", { style: "width:" + colW + "px" }, [
          h("button", "es-pkl-ok" + (on ? " on" : ""), {
            type: "button", "aria-pressed": on ? "true" : "false", "aria-label": (p + 1) + "번 " + F.switchOff,
            disabled: s.solved ? "" : null, on: { click: function () { pkToggle(id, p); } },
          }, on ? F.switchOn : F.switchOff),
          shownAnswers && isAns ? h("span", "es-pkl-ans", { text: C.answers.tag }) : null,
        ]);
      });
      var panel = h("div", "es-pkl-panel", null, [h("div", "es-pkl-lead", null, [hlFrag(LS.lead)])].concat(rows, [h("div", "es-pkl-btns", { style: "padding-left:" + padL + "px" }, btns)]));
      // 오른쪽 기계: 그림 + 켜진 등(켠 수만큼) + 끝나면 조각
      var n = pkOnCount(id);
      var lamps = (cm.lamps || []).map(function (lp, i) {
        return i < n ? h("span", "es-pkl-lamp", { style: "left:" + lp.left + "px;top:" + lp.top + "px" }) : null;
      });
      var machine = h("div", "es-pkl-machine" + (state === "wrong" ? " shake" : state === "done" ? " done" : ""), { style: boxStyle(cm.box) }, [
        h("img", "es-pkl-mimg", { src: C.assetBase + cm.machine, alt: cm.machineAlt || "", style: boxStyle(cm.box) }),
      ].concat(lamps, [state === "done" ? pieceImg("es-pkl-piece", boxStyle(cm.pieceBox)) : null]));
      var right = h("div", "es-pkl-right", null, [
        machine,
        h("span", "es-pkl-count", { text: F.onCount(n) }),
        h("button", "es-primary es-pkl-send", { type: "button", disabled: s.solved ? "" : null, on: { click: function () { pkSend(id); } } }, F.sendBtn),
      ]);
      var msgKids, msgCls = "es-pkl-msg", face = C.assets.keeperDefault;
      if (state === "done") { msgCls += " green"; face = C.assets.keeperPraise; msgKids = [h("div", null, { text: cm.done })]; }
      else if (state === "wrong") {
        msgCls += " orange"; face = C.assets.keeperSurprise;
        msgKids = [h("div", null, { text: typeof cm.wrong === "function" ? cm.wrong(n) : cm.wrong })];
        if (s.tries >= 2) msgKids.push(h("div", "es-cover-help2", { text: cm.help2 }));
      } else msgKids = [h("div", null, { text: cm.start })];
      // cm.host: 아래 띠에 안내 캐릭터 + 말풍선으로 안내 (빈 곳을 채우고, 상태에 따라 표정이 바뀜)
      var msg = cm.host
        ? h("div", msgCls + " host", null, [
            h("span", "es-pkl-host", null, [
              h("img", null, { src: A + face, alt: keeperAlt(ALT.keeperLobby) }),
              cm.host.plate ? h("span", "es-lb es-plate", { text: cm.host.plate.text, style: cm.host.plate.style }) : null,
            ]),
            h("div", "es-pkl-say", { "aria-live": "polite" }, msgKids),
          ])
        : h("div", msgCls, null, msgKids);
      return h("div", "es-ebody es-pklists", null, [
        h("div", "es-pkl-top", null, [panel, right]),
        msg,
      ]);
    }

    // ---------- sequence: 장면마다 이름표 끼우기 (예: 자율 주행 자동차) ----------
    function sqScenes(id) { return C[id].scenes; }
    function sqArrived(id) { return st[id].step >= sqScenes(id).length; }
    function sqCurX(id) { return sqArrived(id) ? C[id].arriveX : sqScenes(id)[st[id].step].carX; }
    // 화면 따라가기: zoom(1.4) · camMin(-402) · camLead(200)
    function sqCamX(id) {
      var S = C[id].scene, z = S.zoom || 1.4;
      var min = S.camMin != null ? S.camMin : -402, lead = S.camLead != null ? S.camLead : 200;
      return Math.max(min, Math.min(0, -(sqCurX(id) * z - lead)));
    }
    function sqSceneOf(id, label) { var s = sqScenes(id); for (var i = 0; i < s.length; i++) if (s[i].answer === label) return i; return -1; }

    function sqPlace(id, label) {
      if (sqArrived(id)) return;
      var s = st[id];
      var def = sqScenes(id)[s.step];
      if (label === def.answer) {
        s.step += 1;
        if (sqArrived(id)) foundNow(id);
      } else {
        s.wrongAt[s.step] += 1;
      }
      render(); emit();
    }

    // 장면 글에 핵심 구절 형광펜 (같은 장면 두 번 틀림)
    function sqTextFrag(id) {
      if (sqArrived(id)) return document.createTextNode(C[id].arriveText);
      var def = sqScenes(id)[st[id].step];
      if (st[id].wrongAt[st[id].step] >= 2 && def.hl && def.text.indexOf(def.hl) >= 0) {
        var frag = document.createDocumentFragment();
        var parts = def.text.split(def.hl);
        frag.append(document.createTextNode(parts[0]));
        frag.append(h("span", "es-hl", { text: def.hl }));
        frag.append(document.createTextNode(parts.slice(1).join(def.hl)));
        return frag;
      }
      return document.createTextNode(def.text);
    }

    function sequenceBody(id) {
      var CA = C[id], S = CA.scene, s = st[id];
      var body = h("div", "es-ebody es-car");

      // 장면 창
      var scene = h("div", "es-scene", { style: "transform: translateX(" + sqCamX(id) + "px) scale(" + (S.zoom || 1.4) + ")" + (S.h ? ";height:" + S.h + "px" : "") });
      // 바닥 그림들
      S.overlays.forEach(function (o) {
        scene.append(h("img", "es-sc-img", { src: C.assetBase + o.src, alt: "",
          style: "left:" + o.left + "px;top:" + o.top + "px;width:" + o.w + "px;height:" + o.h + "px" }));
      });
      // 장식 선 — 늘 보이는 것(S.lines) + 장면별(scenes[i].lines)
      scene.append(sqLinesSvg(id));
      // 구역(zones): 지금 구역은 밝게, 지난 구역 흰 막 45%, 남은 구역 25% + 지금 구역 노란 점선 테두리
      if (S.zones) {
        var arrivedZ = sqArrived(id);
        if (S.zoneDim !== false) S.zones.forEach(function (z, i) {
          var op = (arrivedZ || i === s.step) ? 0 : (i < s.step ? 0.45 : 0.25);
          scene.append(h("div", "es-sc-dim", { "aria-hidden": "true", style: "left:" + z.x + "px;width:" + z.w + "px;opacity:" + op }));
        });
        if (!arrivedZ) {
          var zr = S.zones[s.step], ring = S.ring || {};
          var rx = zr.rx != null ? zr.rx : zr.x, rw = zr.rw != null ? zr.rw : zr.w;
          scene.append(h("div", "es-sc-ring", { "aria-hidden": "true",
            style: "left:" + rx + "px;width:" + rw + "px;top:" + (ring.top != null ? ring.top : 30) + "px;height:" + (ring.h != null ? ring.h : 316) + "px" }));
        }
      }
      // 세트가 장면마다 그리는 것 (S.build(step, arrived, ctx) → 요소 목록)
      if (S.build) [].concat(S.build(s.step, sqArrived(id), hookCtx()) || []).forEach(function (n) { if (n) scene.append(n); });
      // 그림 위 글자 (늘 보임)
      (S.labels || []).forEach(function (lb) { scene.append(h("div", lb.cls, { text: lb.text, style: lb.style || null })); });
      // 장면별 표시 (예: 아이 위 빨간 "!")
      if (!sqArrived(id)) (sqScenes(id)[s.step].marks || []).forEach(function (m) {
        scene.append(h("div", m.cls, { text: m.text, style: m.style || null }));
      });
      // 움직이는 그림
      var carX = sqCurX(id);
      scene.append(h("img", "es-sc-car", { src: C.assetBase + (S.mover || "car-orange.png"), alt: ALT.mover,
        style: "left:" + carX + "px;top:" + S.car.top + "px;width:" + S.car.w + "px;height:" + S.car.h + "px" }));
      // 움직이는 그림 머리 위 이름표 (S.moverTag 가 있을 때만, 그림과 함께 움직임)
      if (S.moverTag) {
        scene.append(h("div", "es-sc-movertag", { "aria-hidden": "true", text: S.moverTag,
          style: "left:" + (carX + S.car.w / 2) + "px;top:" + (S.car.top - 36) + "px" }));
      }
      if (sqArrived(id)) {
        var po = S.pieceOffset || { x: 104, y: -30 };
        scene.append(pieceImg("es-sc-piece", "left:" + (carX + po.x) + "px;top:" + (S.car.top + po.y) + "px"));
      }
      body.append(h("div", "es-road-win", S.winH ? { style: "height:" + S.winH + "px" } : null, [scene]));

      // 장면 글 줄
      body.append(h("div", "es-scene-line", null, [
        h("span", "es-scene-chip" + (sqArrived(id) ? " arrive" : ""), { text: sqArrived(id) ? CA.arriveChip : (typeof CA.sceneChip === "function" ? CA.sceneChip(st[id].step + 1, CA.scenes.length) : CA.sceneChip) }),
        h("span", "es-scene-text", null, [sqTextFrag(id)]),
      ]));

      // 계기판
      body.append(sqDash(id, CA));
      return body;
    }

    function sqLinesSvg(id) {
      var ns = "http://www.w3.org/2000/svg";
      var S = C[id].scene;
      var g = document.createElementNS(ns, "svg");
      g.setAttribute("class", "es-sc-lines");
      g.setAttribute("viewBox", S.viewBox || "0 0 992 270");
      var out = S.lines || "";
      if (!sqArrived(id)) out += sqScenes(id)[st[id].step].lines || "";
      g.innerHTML = out;
      return g;
    }

    function sqDash(id, CA) {
      var sc = sqScenes(id), s = st[id], arrived = sqArrived(id);
      // 빈칸 (장면 수만큼)
      var slots = sc.map(function (one, i) {
        var cls = "es-slot5";
        var inner;
        if (i < s.step) { cls += " done"; inner = [h("span", "es-slot5-ck", { text: "✓ " }), one.answer]; }
        else if (shownAnswers) { cls += (i === s.step && !arrived) ? " here" : " empty"; inner = [h("span", "es-slot5-ans", { text: one.answer })]; }
        else if (i === s.step && !arrived) { cls += " here"; inner = [CA.slotHere]; }
        else { cls += " empty"; inner = []; }
        return h("div", cls, null, inner);
      });
      // 이름표 줄 (아직 안 끼운 것만)
      var labels = CA.labelOrder.filter(function (lb) { return sqSceneOf(id, lb) >= s.step; }).map(function (lb) {
        return h("button", "es-carlabel", { type: "button", disabled: arrived ? "" : null, on: { click: function () { sqPlace(id, lb); } } }, lb);
      });
      // 오른쪽 안내 (도착하면 숨김)
      var wrong = !arrived && s.wrongAt[s.step] > 0;
      var guide = h("div", "es-car-guide" + (wrong ? " wrong" : ""), { text: arrived ? "" : (wrong ? CA.wrong : CA.guide) });

      return h("div", "es-dash", null, [
        h("div", "es-dash-slots", null, slots),
        h("div", "es-dash-foot", null, [
          h("div", "es-dash-labels", null, labels),
          guide,
        ]),
      ]);
    }

    // ---------- 지킴이 표정 ----------
    // 표정별 대체 글 (C.alt.keeperSurprise · keeperPraise 가 있으면)
    function keeperAlt(base) {
      var f = keeperFace();
      if (f === C.assets.keeperSurprise && ALT.keeperSurprise) return ALT.keeperSurprise;
      if (f === C.assets.keeperPraise && ALT.keeperPraise) return ALT.keeperPraise;
      return base;
    }
    function keeperFace() {
      if (st.view === "door") {
        if (st.door.open) return C.assets.keeperPraise;
        if (doorSurprise) return C.assets.keeperSurprise;
        return C.assets.keeperDefault;
      }
      if (st.view === "lobby" && lobbyPraise) return C.assets.keeperPraise;
      return C.assets.keeperDefault;
    }

    // ---------- 출입문 (마지막 문) ----------
    function doorStep() {
      if (st.door.open) return 3;
      if (st.door.blanks.every(function (b) { return b != null; })) return 2;
      return 1;
    }
    function doorWord(word) {
      if (doorStep() !== 1) return;
      doorSurprise = false;
      var target = st.door.blanks.indexOf(null);
      if (target < 0) return;
      if (C.door.blankAccept[target].indexOf(word) >= 0) st.door.blanks[target] = word;
      else { st.door.blankWrong += 1; doorSurprise = true; }
      render(); emit();
    }
    function doorLast(i) {
      if (doorStep() !== 2) return;
      doorSurprise = false;
      st.door.last = i;
      if (i === C.door.lastQ.answer) st.door.open = true;
      else { st.door.lastWrong += 1; doorSurprise = true; }
      render(); emit();
    }

    function doorBody() {
      var D = C.door;
      var body = h("div", "es-ebody es-door");
      body.append(doorGraphic());
      body.append(doorRight(D));
      return body;
    }
    // 문 그림. C.door.layout 이 있으면 문틀 · 구멍(아치) · 문짝 · 캐릭터 자리를 세트 값으로
    //  layout = { hole:{left,top,w,h,radius}, frame:{left,top,w}, keeper:{left,top,w}, sign:{left,top,w,h,size}, leafShift }
    function doorGraphic() {
      var open = st.door.open, DL = C.door.layout;
      if (!DL) {
        var hole0 = h("div", "es-door-hole", null, [
          h("img", "es-door-lab", { src: A + asset("doorLab", "door-lab.jpg"), alt: "" }),
          h("img", "es-door-leaf l" + (open ? " open" : ""), { src: A + asset("doorPanel", "door-panel.png"), alt: "" }),
          h("img", "es-door-leaf r" + (open ? " open" : ""), { src: A + asset("doorPanel", "door-panel.png"), alt: "" }),
        ]);
        return h("div", "es-door-left", null, [
          h("div", "es-door-band"),
          hole0,
          h("img", "es-door-frame", { src: A + asset("doorFrame", "door-frame.png"), alt: "" }),
          h("img", "es-door-keeper", { src: A + keeperFace(), alt: ALT.keeperDoor }),
        ]);
      }
      if (DL.kind === "safe") return safeGraphic(DL, open);
      var H = DL.hole, half = H.w / 2, shift = DL.leafShift != null ? DL.leafShift : half;
      var leafStyle = "width:" + half + "px;height:" + H.h + "px;--es-leaf:" + shift + "px";
      var hole = h("div", "es-door-hole", { style: "left:" + H.left + "px;top:" + H.top + "px;width:" + H.w + "px;height:" + H.h + "px" + (H.radius ? ";border-radius:" + H.radius + "px " + H.radius + "px 0 0" : "") }, [
        h("img", "es-door-lab", { src: A + asset("doorLab", "door-lab.jpg"), alt: ALT.doorView || "", style: "width:100%;height:100%" }),
        h("img", "es-door-leaf l" + (open ? " open" : ""), { src: A + asset("doorPanel", "door-panel.png"), alt: "", style: leafStyle }),
        h("img", "es-door-leaf r" + (open ? " open" : ""), { src: A + asset("doorPanel", "door-panel.png"), alt: "", style: leafStyle + ";left:" + half + "px" }),
      ]);
      var F = DL.frame, K = DL.keeper, SG = DL.sign;
      return h("div", "es-door-left", null, [
        h("div", "es-door-band"),
        hole,
        h("img", "es-door-frame", { src: A + asset("doorFrame", "door-frame.png"), alt: "", style: boxStyle(F) }),
        SG ? h("div", "es-door-sign", { text: C.door.sign, style: pos(SG) + ";width:" + SG.w + "px;height:" + SG.h + "px" + (SG.size ? ";font-size:" + SG.size + "px" : "") }) : null,
        h("img", "es-door-keeper body", { src: A + keeperFace(), alt: keeperAlt(ALT.keeperDoor), style: boxStyle(K) }),
      ]);
    }
    // 금고 문 (DL.kind:"safe"): 몸통 그림 위에 문짝 그림을 겹치고, 열리면 문짝이 왼쪽 경첩으로 돌아감
    //  DL = { kind:'safe', body:{left,top,w,h}, keeper:{left,top,w}, plate:{text, style} }
    function safeGraphic(DL, open) {
      return h("div", "es-door-left es-safe", null, [
        h("div", "es-door-band"),
        h("img", "es-safe-body", { src: A + asset("safeBody", ""), alt: open ? (ALT.safeOpen || "") : "", style: boxStyle(DL.body) }),
        h("div", "es-safe-door" + (open ? " open" : ""), { style: boxStyle(DL.body) }, [
          h("img", null, { src: A + asset("safeDoor", ""), alt: open ? "" : (ALT.safeClosed || "") }),
        ]),
        h("img", "es-door-keeper body", { src: A + keeperFace(), alt: keeperAlt(ALT.keeperDoor), style: boxStyle(DL.keeper) }),
        DL.plate ? h("div", "es-lb es-plate", { text: DL.plate.text, style: DL.plate.style }) : null,
      ]);
    }
    function doorRight(D) {
      var step = doorStep();
      var sayKey = step === 3 ? "open" : step === 2 ? "last" : "blank";
      var right = h("div", "es-door-right", null, [
        makeBubble("es-door-bubble", D.keeperSay[sayKey]),
        doorCard(D),
      ]);
      if (step === 1) right.append(doorStep1(D));
      else if (step === 2) right.append(doorStep2(D));
      else right.append(doorStep3(D));
      return right;
    }
    function pieceMini() { return h("img", "es-door-minipiece", { src: A + asset("piece", "card-piece.png"), alt: "" }); }
    function doorCard(D) {
      var sent = h("div", "es-door-sentence");
      D.sentence.forEach(function (seg) {
        if (seg.t != null) { sent.append(document.createTextNode(seg.t)); return; }
        var val = st.door.blanks[seg.blank];
        if (val != null) sent.append(h("span", "es-blank filled", { text: val }));
        else if (shownAnswers) sent.append(h("span", "es-blank ans", { text: D.blankShow ? D.blankShow[seg.blank] : D.blankAccept[seg.blank][seg.blank === 1 ? 1 : 0] }));
        else sent.append(h("span", "es-blank"));
      });
      // D.cardCount(조각 수 → 글) 가 있으면 작은 조각 · 바코드 대신 "조각 3 / 3"
      var head = D.cardCount
        ? [h("span", "es-door-cardtitle", { text: D.cardTitle }), h("span", "es-door-cardcount", { text: D.cardCount(pieceCount(), EX.length) })]
        : [h("span", "es-door-cardpieces", null, EX.map(pieceMini)), h("span", "es-door-cardtitle", { text: D.cardTitle }), h("span", "es-door-barcode", { "aria-hidden": "true" })];
      return h("div", "es-door-card", null, [
        h("div", "es-door-cardhead", null, head),
        sent,
      ]);
    }
    function doorStep1(D) {
      var placed = st.door.blanks.filter(Boolean);
      var btns = D.words.filter(function (w) { return placed.indexOf(w) < 0; }).map(function (w) {
        return h("button", "es-word", { type: "button", on: { click: function () { doorWord(w); } } }, w);
      });
      var kids = [
        h("div", "es-door-inst", null, [hlFrag(D.inst)]),
        h("div", "es-wordrow", null, btns),
      ];
      if (st.door.blankWrong > 0) {
        kids.push(h("div", "es-door-wrong", { text: D.wrongWord }));
        if (st.door.blankWrong >= 2) kids.push(h("div", "es-door-help2", { text: D.help2Blank }));
      }
      return h("div", "es-door-step", null, kids);
    }
    function doorStep2(D) {
      var q = D.lastQ, picked = st.door.last;
      var choices = q.choices.map(function (txt, i) {
        var cls = "es-choice";
        if (picked === i) cls += i === q.answer ? " right" : " wrong";
        if (shownAnswers && i === q.answer) cls += " ans";
        return h("button", cls, { type: "button", on: { click: function () { doorLast(i); } } }, [
          h("span", "es-choice-dot"),
          picked === i ? h("span", "es-choice-mk", { text: i === q.answer ? "✓ " : "다시 " }) : null,
          h("span", null, { text: txt }),
          shownAnswers && i === q.answer ? h("span", "es-ans-tag", { text: "✓ 정답" }) : null,
        ]);
      });
      var kids = [h("div", "es-q-prompt", { text: q.prompt }), h("div", "es-choices", null, choices)];
      if (picked != null && picked !== q.answer) kids.push(h("div", "es-door-wrong", { text: q.wrong }));
      return h("div", "es-door-step", null, kids);
    }
    function doorStep3(D) {
      var p = D.pass;
      var nameLine = student && student.name ? student.name : "";
      var classLine = (student && (student.grade || student.klass || student.no))
        ? p.classLine(student.grade || "", student.klass || "", student.no || "") : "";
      var pass = h("div", "es-pass", null, [
        h("div", "es-pass-head", { text: p.title }),
        h("div", "es-pass-body", null, [
          p.photo === false ? null : h("div", "es-pass-photo", null, [svg(personIcon())]),
          h("div", "es-pass-info", null, [
            h("div", "es-pass-name", { text: nameLine }),
            classLine ? h("div", "es-pass-class", { text: classLine }) : null,
            h("div", "es-pass-lab", { text: p.lab }),
          ]),
        ]),
      ]);
      var next = h("div", "es-nextbox", null, [
        h("div", "es-nextbox-head", { text: D.next.title }),
        h("div", "es-nextbox-text", { text: D.next.text }),
      ]);
      // 입장권 뒷면 (제목 + 줄 목록 {b: 굵은 이름, t: 설명})
      if (p.back) {
        var back = h("div", "es-pass-back", null, [h("div", "es-pass-backhead", { text: p.back.title })].concat(
          p.back.lines.map(function (ln) { return h("div", "es-pass-backline", null, [h("b", null, { text: ln.b }), ln.t]); })));
        return h("div", "es-door-step es-door-end", null, [h("div", "es-pass-row", null, [pass, back]), next]);
      }
      // 정리 질문이 있으면 인증서 옆에 '배운 것 정리하기' (다음에 할 일은 정리 끝 화면으로)
      if (C.review) {
        var R = C.review;
        var go2 = h("div", "es-rv-cta", null, [
          h("div", "es-rv-cta-head", { text: R.ctaHead }),
          h("div", "es-rv-cta-sub", { text: R.ctaSub }),
          h("button", "es-primary es-rv-cta-btn", { type: "button", on: { click: function () { go("review"); } } }, R.ctaBtn),
        ]);
        return h("div", "es-door-step es-door-end", null, [h("div", "es-pass-row", null, [pass, go2])]);
      }
      return h("div", "es-door-step es-door-end", null, [pass, next]);
    }

    // ---------- 배운 것 정리하기 (C.review, 탈출 게임 공통 틀 2026-12-14) ----------
    //  C.review = { questions:[{prompt, short, data, answer, opts:[{t, e, look, hl}]}], ... 글 }
    //  틀린 보기를 고르면 그 보기 아래에 '이 보기가 아닌 까닭' + 다시 볼 곳. 벌 없이 다시 고름
    function rv() { if (!st.review) st.review = freshReview(); return st.review; }
    function rvPick(i) {
      var R = C.review, r = rv(), q = R.questions[r.q];
      if (r.ok[r.q]) return;
      if (r.tried[r.q].indexOf(i) < 0) r.tried[r.q].push(i);
      r.last = i;
      if (i === q.answer) r.ok[r.q] = true;
      render(); emit();
    }
    function rvMove(d) {
      var r = rv(), n = C.review.questions.length;
      r.q = Math.max(0, Math.min(n - 1, r.q + d)); r.last = null;
      render(); save();
    }
    function reviewBody() {
      var R = C.review, r = rv(), q = R.questions[r.q], solved = r.ok[r.q] || false;
      var dots = R.questions.map(function (_, i) {
        return h("span", "es-rv-dot" + (r.ok[i] ? " ok" : "") + (i === r.q ? " cur" : ""), { "aria-hidden": "true" });
      });
      var top = h("div", "es-rv-top", null, [
        h("span", "es-rv-no", { text: R.qLabel(r.q + 1, R.questions.length) }),
        h("span", "es-rv-dots", null, dots),
        h("span", "es-rv-note", { text: R.note }),
      ]);
      var kids = [top, h("div", "es-rv-prompt", { text: q.prompt })];
      // 자료(리스트 두 줄). 고른 보기의 hl 칸을 표시
      if (q.data) {
        var lastOpt = r.last != null ? q.opts[r.last] : null;
        var hl = lastOpt ? (lastOpt.hl || []) : [];
        var hc = r.last === q.answer ? "green" : "orange";
        kids.push(h("div", "es-rv-data", null, q.data.rows.map(function (row) {
          return listRow({ name: row.name, cap: row.cap, vals: row.vals, scale: .66, hl: hl, hlColor: hc });
        })));
      }
      var opts = q.opts.map(function (o, i) {
        var right = i === q.answer, tried = r.tried[r.q].indexOf(i) >= 0;
        var cls = "es-rv-op", tag = null;
        if ((tried && right) || (shownAnswers && right)) { cls += " right"; tag = shownAnswers && !tried ? C.answers.tag : R.rightTag; }
        else if (tried) { cls += " wrong"; tag = R.againTag; }
        var show = shownAnswers || (tried && (r.last === i || right));
        var box = show ? h("div", "es-rv-ex" + (right ? " right" : ""), null, [
          h("div", "es-rv-exhead", { text: right ? R.rightHead : R.wrongHead }),
          h("div", "es-rv-extxt", { text: o.e }),
          !right && o.look ? h("span", "es-rv-look", { text: R.lookLabel + " · " + o.look }) : null,
        ]) : null;
        return h("div", "es-rv-oprow", null, [
          h("button", cls, { type: "button", disabled: solved && !shownAnswers ? "" : null, on: { click: function () { rvPick(i); } } }, [
            h("span", "es-rv-ring"), h("span", "es-rv-optxt", { text: o.t }), tag ? h("span", "es-rv-tag", { text: tag }) : null,
          ]),
          box,
        ]);
      });
      kids.push(h("div", "es-rv-opts", null, opts));
      var last = r.q === R.questions.length - 1;
      var foot = h("div", "es-rv-foot", null, [
        h("button", "es-ghost", { type: "button", disabled: r.q === 0 ? "" : null, on: { click: function () { rvMove(-1); } } }, R.prevBtn),
        h("span", null, { style: "flex:1" }),
        (solved || shownAnswers) && !last ? h("button", "es-primary", { type: "button", on: { click: function () { rvMove(1); } } }, R.nextBtn) : null,
        (solved || shownAnswers) && last ? h("button", "es-primary", { type: "button", on: { click: function () { go("reviewEnd"); } } }, R.endBtn) : null,
        !solved && !shownAnswers ? h("span", "es-rv-hint", { text: R.pickHint }) : null,
      ]);
      return h("div", "es-ebody es-review", null, [h("div", "es-rv-main", null, kids), foot]);
    }
    function reviewEndBody() {
      var R = C.review, r = rv(), E = R.end;
      // 한 번 이상 틀렸다가 맞힌 질문
      var again = R.questions.map(function (q, i) { return { q: q, i: i, wrong: r.tried[i].some(function (t) { return t !== q.answer; }) }; })
        .filter(function (x) { return x.wrong; });
      var left = h("div", "es-rve-left", null, [
        h("div", "es-rve-keeper", null, [
          h("img", null, { src: A + C.assets.keeperPraise, alt: ALT.keeperPraise || "" }),
          E.plate ? h("span", "es-lb es-plate", { text: E.plate.text, style: E.plate.style }) : null,
        ]),
        makeBubble("es-rve-bubble", E.say),
      ]);
      var right = h("div", "es-rve-right", null, [
        h("div", "es-rve-card", null, [h("div", "es-rve-head", { text: E.learnedTitle })].concat(E.learned.map(function (ln) {
          return h("div", "es-rve-ln", null, [h("span", "es-rve-ck", { text: "✓" }), h("span", null, null, [hlFrag(ln)])]);
        }))),
        h("div", "es-rve-again", null, [
          h("b", null, { text: E.againTitle }),
          h("span", null, { text: again.length ? again.map(function (x) { return (x.i + 1) + "번 " + x.q.short; }).join(" · ") + E.againTail : E.againNone }),
        ]),
        h("div", "es-nextbox", null, [
          h("div", "es-nextbox-head", { text: C.door.next.title }),
          h("div", "es-nextbox-text", { text: C.door.next.text }),
        ]),
      ]);
      return h("div", "es-ebody es-review-end", null, [left, right]);
    }

    // ---------- 도움말 창 ----------
    function openHelp() { helpOpen = true; render(); var x = board.querySelector(".es-modal-close"); if (x) x.focus(); }
    function closeHelp() { if (!helpOpen) return; helpOpen = false; render(); }
    function helpContent() {
      var v = st.view, inst = "", hints = [];
      if (v === "lobby") inst = allPieces() ? C.lobby.inst.all : C.lobby.inst.notAll;
      else if (isExhibit(v)) {
        var E = C[v], k = kindOf(v), x = st[v];
        inst = E.inst;
        if (k === "compare") {
          if (x.wrong.q1 > 0) hints.push(E.q1.wrong);
          if (x.wrong.q1 >= 2) hints.push(E.q1.help2);
          if (x.wrong.q2 > 0) hints.push(E.q2.wrong);
          if (x.wrong.q2 >= 2) hints.push(E.q2.help2);
        } else if (k === "pick") {
          if (x.tries > 0) hints.push(typeof E.cover.wrong === "function" ? E.cover.wrong(pkOnCount(v)) : E.cover.wrong);
          if (x.tries >= 2) hints.push(E.cover.help2);
        } else if (k === "sequence") {
          if (!sqArrived(v) && x.wrongAt[x.step] > 0) hints.push(E.wrong);
        }
      } else if (v === "review" || v === "reviewEnd") {
        inst = C.review.helpInst;
      } else if (v === "door") {
        var ds = doorStep();
        inst = ds === 3 ? C.door.helpInst.open : ds === 2 ? C.door.helpInst.last : C.door.helpInst.blank;
        if (st.door.blankWrong > 0) hints.push(C.door.wrongWord);
        if (st.door.blankWrong >= 2) hints.push(C.door.help2Blank);
        if (st.door.lastWrong > 0) hints.push(C.door.lastQ.wrong);
      }
      return { inst: inst, hints: hints };
    }
    function helpModal() {
      var hc = helpContent();
      var panel = h("div", "es-modal-panel", { role: "dialog", "aria-modal": "true" }, [
        h("div", "es-modal-head", null, [
          h("span", "es-modal-title", { text: C.header.help }),
          h("button", "es-modal-close", { type: "button", "aria-label": C.header.close, on: { click: closeHelp } }, [svg(closeIcon())]),
        ]),
        h("div", "es-modal-sect", null, [
          h("div", "es-modal-label", { text: C.header.helpInst }),
          h("div", "es-modal-inst", null, [hlFrag(hc.inst)]),
        ]),
      ]);
      if (hc.hints.length) {
        panel.append(h("div", "es-modal-sect", null, [
          h("div", "es-modal-label", { text: C.header.help }),
          h("ul", "es-modal-hints", null, hc.hints.map(function (t) { return h("li", null, { text: t }); })),
        ]));
      }
      var overlay = h("div", "es-modal", { on: { click: function (e) { if (e.target === overlay) closeHelp(); } } }, [panel]);
      return overlay;
    }

    // ---------- 전체화면 ----------
    function isFull() { return !!document.fullscreenElement; }
    function toggleFull() {
      try {
        if (isFull()) { if (document.exitFullscreen) document.exitFullscreen(); }
        else if (stage.requestFullscreen) stage.requestFullscreen();
      } catch (e) { /* 전체화면 불가 환경 무시 */ }
    }

    // ---------- 전시물 본문 선택 ----------
    function viewBody() {
      if (isExhibit(st.view)) {
        var k = kindOf(st.view);
        if (k === "compare") return compareBody(st.view);
        if (k === "pick") return pickBody(st.view);
        if (k === "sequence") return sequenceBody(st.view);
      }
      if (st.view === "door") return doorBody();
      if (st.view === "review" && C.review) return reviewBody();
      if (st.view === "reviewEnd" && C.review) return reviewEndBody();
      return stubBody();
    }

    // ================= 렌더 =================
    function render() {
      root.classList.toggle("es-answers", shownAnswers);
      board.innerHTML = "";
      board.style.height = "720px";
      if (shownAnswers) board.append(h("div", "es-ans-banner", null, [svg(eyeIcon()), h("span", null, { text: C.answers.banner })]));
      board.append(headerEl());
      if (st.view === "lobby") {
        board.append(lobbyBody());
        board.append(lobbyBottom());
      } else {
        if (isExhibit(st.view) && C[st.view]) board.append(instBar(C[st.view].inst));
        board.append(viewBody());
      }
      if (helpOpen) board.append(helpModal());
      // 정답 보기: 노란 띠만큼 판 높이를 늘린다(원래 720 배치는 그대로)
      var extra = 0;
      var bnr = board.querySelector(".es-ans-banner"); if (bnr) extra += bnr.offsetHeight;
      board.style.height = (720 + extra) + "px";
      fit();
    }

    // 첫 그리기
    render();
    emit();

    // 크기 맞춤 · 키보드 · 전체화면
    var ro = window.ResizeObserver ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(stage);
    window.addEventListener("resize", fit);
    function onKey(e) { if (e.key === "Escape" && helpOpen) closeHelp(); }
    function onFull() { render(); fit(); }
    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFull);

    return {
      setAnswers: function (on) { shownAnswers = !!on; render(); },
      setStudent: function (s) { student = s || null; render(); },
      reset: function () {
        st = freshState(); solvedSent = false;
        try { localStorage.removeItem(storeKey); } catch (e) {}
        render(); emit();
      },
      getState: function () {
        return { view: st.view, pieces: pieceCount(), done: !!st.door.open, state: JSON.parse(JSON.stringify(st)) };
      },
      destroy: function () {
        if (ro) ro.disconnect();
        window.removeEventListener("resize", fit);
        document.removeEventListener("keydown", onKey);
        document.removeEventListener("fullscreenchange", onFull);
        if (praiseTimer) clearTimeout(praiseTimer);
        bubbleStop();
        root.innerHTML = "";
        root.classList.remove("es-root", "es-answers", setCls);
      },
    };
  }

  window.EscapeRoom = { mount: mount };
})();
