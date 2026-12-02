/* =========================================================
   탈출 게임 공통 모듈 — AI 연구소 출입문을 열어라
   EscapeRoom.mount(root, { content, answers, student, code, set, persist,
                            embedded, devPieces, onChange, onSolved })
     → { setAnswers(on), reset(), getState(), destroy() }
   - 글은 content(= content.js)에서만 읽는다. escape.js 에 화면 문구를 박지 않는다.
   - 상태는 한 덩어리(st)로 관리하고 localStorage 에 저장한다(명세 5).
   - 이번 단계(1): 판 틀 · 머리 줄 · 조각 칸 · 로비 · 화면 이동 · 상태 저장.
     전시물/출입문은 빈 틀(머리 줄 + 빈 본문)만. 전체화면 · 도움말 버튼은 모양만.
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

    // ---- 상태 (명세 5, 한 덩어리) ----
    function freshState() {
      return {
        view: "lobby",
        pieces: { kiosk: false, fans: false, car: false },
        kiosk: { card: 0, shown: false, searched: [false, false], q1: null, q2: null, wrong: { q1: 0, q2: 0 } },
        fans: { order: null, on: [false, false, false, false, false, false], tries: 0, solved: false, result: null },
        car: { step: 0, wrongAt: [0, 0, 0, 0, 0] },
        door: { blanks: [null, null, null], blankWrong: 0, last: null, lastWrong: 0, open: false },
      };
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
      return (C.pieceOrder || ["kiosk", "fans", "car"]).reduce(function (n, k) { return n + (st.pieces[k] ? 1 : 0); }, 0);
    }
    function allPieces() { return pieceCount() >= 3; }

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
        tries: { kiosk: 0, fans: st.fans.tries, car: 0, door: st.door.blankWrong + st.door.lastWrong },
        answers: {},
      });
      if (st.door.open && !solvedSent) { solvedSent = true; onSolved(); }
    }

    // ---- 화면 이동 ----
    function go(view) {
      if (view === "door" && !allPieces() && !shownAnswers) { shakeDoorNote(); return; }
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
      var slots = (C.pieceOrder || ["kiosk", "fans", "car"]).map(function (key) {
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
      var body = h("div", "es-body es-lobby");

      // 배경
      body.append(h("img", "es-bg", { src: A + lay.bg.src, alt: "",
        style: "width:" + lay.bg.w + "px;top:" + lay.bg.top + "px;left:0" }));

      // 간판 글자
      body.append(h("div", "es-sign", { style: pos(lay.sign) + ";width:" + lay.sign.w + "px;height:" + lay.sign.h + "px", text: L.sign }));

      // 지킴이 화면 (표정은 상태에 따라)
      body.append(h("img", "es-keeper", { src: A + keeperFace(), alt: "출입문 지킴이",
        style: pos(lay.keeper) + ";width:" + lay.keeper.w + "px;height:" + lay.keeper.h + "px" }));

      // 말풍선
      var cnt = pieceCount();
      var say = cnt >= 3 ? L.keeperSay.all : cnt >= 1 ? L.keeperSay.some : L.keeperSay.none;
      body.append(makeBubble("es-bubble", say, { style: pos(lay.bubble) + ";width:" + lay.bubble.w + "px" }));

      // 이름표 4개
      L.tags.forEach(function (t) {
        body.append(tagEl(t));
      });

      return body;
    }
    function pos(o) { return "left:" + o.left + "px;top:" + o.top + "px"; }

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

    // ---------- 도서 검색대 (compare) ----------
    var KO = function () { return C.kiosk; };
    function kioskSolved() { return !!st.pieces.kiosk; }
    function kioskBothSearched() { return st.kiosk.searched[0] && st.kiosk.searched[1]; }

    function kioskSelectCard(i) {
      if (st.kiosk.card === i) return;
      st.kiosk.card = i;
      st.kiosk.shown = false;          // 카드를 바꾸면 두 검색대 결과를 지움
      render(); save();
    }
    function kioskSearch() {
      st.kiosk.searched[st.kiosk.card] = true;
      st.kiosk.shown = true;
      render(); emit();
    }
    function kioskAnswer(q, i) {
      if (kioskSolved()) return;
      var def = KO()[q];
      st.kiosk[q] = i;
      if (i !== def.answer) { st.kiosk.wrong[q] += 1; }
      else if (q === "q2" && st.kiosk.q1 === KO().q1.answer) { st.pieces.kiosk = true; justFound = true; }
      render(); emit();
    }

    function kioskBody() {
      var K = KO();
      var body = h("div", "es-ebody es-kiosk");
      // 위: 손님 카드 열 + 검색대 두 대
      body.append(h("div", "es-kiosk-top", null, [
        kioskCardCol(K),
        kioskBooth(K, 0),
        kioskBooth(K, 1),
      ]));
      // 아래: 질문
      body.append(kioskQuestions(K));
      return body;
    }

    function kioskCardCol(K) {
      var cards = K.cards.map(function (c, i) {
        var on = st.kiosk.card === i;
        return h("button", "es-guest" + (on ? " on" : ""), { type: "button", on: { click: function () { kioskSelectCard(i); } } }, [
          h("img", "es-guest-face", { src: C.assetBase + c.face, alt: c.name }),
          h("div", "es-guest-info", null, [
            h("div", "es-guest-name", { text: c.name }),
            h("div", "es-guest-lbl", { text: K.oftenLabel }),
            h("div", "es-guest-field", { text: c.fields }),
            st.kiosk.searched[i] ? h("div", "es-guest-done", { text: K.searchedTag }) : null,
          ]),
        ]);
      });
      return h("div", "es-kiosk-cards", null, [
        h("div", "es-col-title", { text: K.cardTitle }),
        h("div", "es-guest-list", null, cards),
        h("div", "es-col-title", { text: K.queryTitle }),
        h("div", "es-query-row", null, [
          h("div", "es-query-box", { text: K.query }),
          h("button", "es-primary es-search", { type: "button", on: { click: kioskSearch } }, K.searchBtn),
        ]),
      ]);
    }

    function kioskBooth(K, b) {
      var booth = K.booths[b];
      var card = st.kiosk.card;
      var shown = st.kiosk.shown;
      var screen;
      if (!shown) {
        screen = h("div", "es-booth-pre", null, K.beforeSearch.map(function (t) { return h("div", null, { text: t }); }));
      } else if (b === 0) {
        screen = h("div", "es-booth-res", null, [
          h("div", "es-booth-head", { text: K.gaHead }),
          h("div", "es-booth-sub", { text: K.gaSub }),
          h("ul", "es-booklist", null, K.gaBooks.map(function (t, i) { return bookItem(t, i); })),
        ]);
      } else {
        screen = h("div", "es-booth-res", null, [
          h("div", "es-booth-head orange", { text: K.naHead(K.cards[card].name) }),
          h("div", "es-booth-sub", { text: K.naSub(K.cards[card].fields) }),
          h("ul", "es-booklist", null, K.naBooks[card].map(function (t, i) { return bookItem(t, i); })),
        ]);
      }
      // kiosk 그림 위에 얹기
      return h("div", "es-booth", null, [
        h("img", "es-booth-img", { src: C.assetBase + "kiosk.png", alt: "" }),
        h("div", "es-booth-screen", null, [
          h("div", "es-booth-screenhead", null, [
            svg(bookIcon()),
            h("span", "es-booth-shop", { text: booth.shop }),
            h("span", "es-booth-query", { text: K.queryHead }),
          ]),
          screen,
        ]),
        h("div", "es-booth-slot", { style: "background:" + K.cards[card].color }),
        h("div", "es-booth-inserted", { text: K.cards[card].name }),
        h("div", "es-booth-plate", { text: booth.plate }),
      ]);
    }
    function bookItem(t, i) {
      var cols = ["#4dabf7", "#fcc419", "#82c91e", "#ff922b", "#20c997"];
      return h("li", "es-book", null, [
        h("span", "es-book-chip", { style: "background:" + cols[i % cols.length] }),
        h("span", null, { text: t }),
      ]);
    }

    function kioskQuestions(K) {
      if (!kioskBothSearched()) {
        var remain = (st.kiosk.searched[0] ? 0 : 1) + (st.kiosk.searched[1] ? 0 : 1);
        return h("div", "es-kiosk-q", null, [
          h("div", "es-q-locked", null, [svg(lockIcon()), h("span", null, { text: K.locked(K.remainWords[remain]) })]),
        ]);
      }
      var cols = [questionBlock(K, "q1")];
      if (st.kiosk.q1 === K.q1.answer) cols.push(questionBlock(K, "q2"));
      var kids = [h("div", "es-q-cols", null, cols)];
      if (kioskSolved()) {
        kids.push(h("div", "es-q-found", null, [
          h("img", "es-q-piece", { src: C.assetBase + "card-piece.png", alt: "출입 카드 조각" }),
          h("span", null, { text: K.foundMsg }),
        ]));
      }
      return h("div", "es-kiosk-q", null, kids);
    }
    function questionBlock(K, q) {
      var def = K[q];
      var picked = st.kiosk[q];
      var correct = picked === def.answer;
      var kids = [h("div", "es-q-prompt", { text: def.prompt })];
      var choices = def.choices.map(function (txt, i) {
        var cls = "es-choice";
        if (picked === i) cls += correct ? " right" : " wrong";
        if (shownAnswers && i === def.answer) cls += " ans";
        var mark = picked === i ? h("span", "es-choice-mk", { text: correct ? "✓ " : "다시 " }) : null;
        return h("button", cls, { type: "button", disabled: kioskSolved() ? "" : null, on: { click: function () { kioskAnswer(q, i); } } }, [
          h("span", "es-choice-dot"), mark, h("span", null, { text: txt }),
          shownAnswers && i === def.answer ? h("span", "es-ans-tag", { text: "✓ 정답" }) : null,
        ]);
      });
      kids.push(h("div", "es-choices", null, choices));
      // 틀림 글 / 2단계 도움말
      if (picked != null && !correct) {
        kids.push(h("div", "es-q-wrong", { text: def.wrong }));
        if (st.kiosk.wrong[q] >= 2) kids.push(h("div", "es-q-help2", { text: def.help2 }));
      }
      return h("div", "es-qblock", null, kids);
    }

    // ---------- 선풍기 진열대 (pick) ----------
    function fansUnits() { return C.fans.units; }
    // 자리 섞기 — 윗줄(0,1,2)에 인공지능 선풍기가 1대 또는 2대일 때까지 다시 섞음
    function shuffleFans() {
      var idx = [0, 1, 2, 3, 4, 5];
      function aiTop(order) { var c = 0; for (var p = 0; p < 3; p++) if (fansUnits()[order[p]].ai) c++; return c; }
      var guard = 0, c;
      do {
        for (var i = idx.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
        c = aiTop(idx);
      } while ((c < 1 || c > 2) && ++guard < 60);
      return idx.slice();
    }
    function fansInit() { if (!st.fans.order) { st.fans.order = shuffleFans(); save(); } }
    function fansOnUnits() {
      var out = [];
      st.fans.on.forEach(function (v, p) { if (v) out.push(fansUnits()[st.fans.order[p]].n); });
      return out;
    }
    function fansCorrect() { return fansOnUnits().sort(function (a, b) { return a - b; }).join(",") === "3,4,5"; }
    function fansOnCount() { return st.fans.on.filter(Boolean).length; }

    function fansToggle(pos) {
      if (st.fans.solved) return;
      st.fans.on[pos] = !st.fans.on[pos];
      st.fans.result = null;           // 스위치를 바꾸면 틀림 표시를 지움
      render(); save();
    }
    function fansSend() {
      if (st.fans.solved) return;
      if (fansCorrect()) { st.fans.solved = true; st.pieces.fans = true; st.fans.result = "done"; justFound = true; }
      else { st.fans.tries += 1; st.fans.result = "wrong"; }
      render(); emit();
    }

    function fansBody() {
      fansInit();
      var F = C.fans;
      var body = h("div", "es-ebody es-fans");
      // 진열대 (3칸 × 2줄)
      var shelf = h("div", "es-shelf");
      for (var row = 0; row < 2; row++) {
        var rowEl = h("div", "es-shelf-row");
        for (var col = 0; col < 3; col++) rowEl.append(fanCell(F, row * 3 + col));
        shelf.append(rowEl);
        if (row === 0) shelf.append(h("div", "es-shelf-bar"));
      }
      body.append(shelf);
      body.append(fansBottom(F));
      return body;
    }

    function fanCell(F, pos) {
      var u = F.units[st.fans.order[pos]];
      var on = st.fans.on[pos];
      // 선풍기 그림: blade(아래, 회전) + body(위)
      var fan = h("div", "es-fan", null, [
        on ? h("div", "es-wind", null, [h("i"), h("i"), h("i")]) : null,
        h("img", "es-fan-blade" + (on ? " spin" : ""), { src: C.assetBase + "fan-blade-" + u.n + ".png", alt: "" }),
        h("img", "es-fan-body", { src: C.assetBase + "fan-body-" + u.n + ".png", alt: "" }),
      ]);
      // 소품 + 이름표
      var prop = h("div", "es-fan-prop", null, [
        h("img", null, { src: C.assetBase + u.prop, alt: "" }),
        u.propText ? h("span", "es-fan-proptext", { text: u.propText }) : null,
      ]);
      var right = h("div", "es-fan-right", null, [
        h("div", "es-fan-tagrow", null, [
          prop,
          h("span", "es-fan-tag", { style: "background:" + u.color, text: u.label }),
          shownAnswers && u.ai ? h("span", "es-fan-anstag", { text: C.answers.tag }) : null,
        ]),
        h("div", "es-fan-card", { text: u.card }),
        h("button", "es-switch" + (on ? " on" : ""), {
          type: "button", role: "switch", "aria-checked": on ? "true" : "false",
          disabled: st.fans.solved ? "" : null,
          on: { click: function () { fansToggle(pos); } },
        }, [h("span", "es-switch-knob"), h("span", "es-switch-lbl", { text: on ? F.switchOn : F.switchOff })]),
      ]);
      return h("div", "es-fan-cell", null, [fan, right]);
    }

    function fansBottom(F) {
      var cm = F.cover;
      var state = st.fans.result;         // null | 'wrong' | 'done'
      var coverCls = "es-cover" + (state === "done" ? " flew" : state === "wrong" ? " shake" : "");
      var cover = h("div", coverCls, null, [
        state === "done" ? h("img", "es-cover-piece", { src: C.assetBase + "card-piece.png", alt: "출입 카드 조각" }) : null,
        h("img", "es-cover-stand", { src: C.assetBase + "cover-stand.png", alt: "" }),
        h("img", "es-cover-cloth", { src: C.assetBase + "cover-cloth.png", alt: "" }),
        h("span", "es-cover-q", { text: F.qMark }),
      ]);
      // 안내 글
      var msgKids, msgCls = "es-cover-msg";
      if (state === "done") { msgCls += " green"; msgKids = [h("div", null, { text: cm.done })]; }
      else if (state === "wrong") {
        msgCls += " orange";
        msgKids = [h("div", null, { text: cm.wrong })];
        if (st.fans.tries >= 2) msgKids.push(h("div", "es-cover-help2", { text: cm.help2 }));
      } else msgKids = [h("div", null, { text: cm.start })];

      return h("div", "es-fans-bottom", null, [
        cover,
        h("div", msgCls, null, msgKids),
        h("div", "es-fans-send", null, [
          h("span", "es-fans-count", { text: F.onCount(fansOnCount()) }),
          h("button", "es-primary", { type: "button", disabled: st.fans.solved ? "" : null, on: { click: fansSend } }, F.sendBtn),
        ]),
      ]);
    }

    // ---------- 자율 주행 자동차 (sequence) ----------
    function carScenes() { return C.car.scenes; }
    function carArrived() { return st.car.step >= carScenes().length; }
    function carCurX() { return carArrived() ? C.car.arriveX : carScenes()[st.car.step].carX; }
    function carCamX() { var x = carCurX(); return Math.max(-402, Math.min(0, -(x * 1.4 - 200))); }
    function carSceneOf(label) { var s = carScenes(); for (var i = 0; i < s.length; i++) if (s[i].answer === label) return i; return -1; }

    function carPlace(label) {
      if (carArrived()) return;
      var def = carScenes()[st.car.step];
      if (label === def.answer) {
        st.car.step += 1;
        if (carArrived()) { st.pieces.car = true; justFound = true; }
      } else {
        st.car.wrongAt[st.car.step] += 1;
      }
      render(); emit();
    }

    // 장면 글에 핵심 구절 형광펜 (같은 장면 두 번 틀림)
    function carSceneTextFrag() {
      if (carArrived()) return document.createTextNode(C.car.arriveText);
      var def = carScenes()[st.car.step];
      if (st.car.wrongAt[st.car.step] >= 2 && def.hl && def.text.indexOf(def.hl) >= 0) {
        var frag = document.createDocumentFragment();
        var parts = def.text.split(def.hl);
        frag.append(document.createTextNode(parts[0]));
        frag.append(h("span", "es-hl", { text: def.hl }));
        frag.append(document.createTextNode(parts.slice(1).join(def.hl)));
        return frag;
      }
      return document.createTextNode(def.text);
    }

    function carBody() {
      var CA = C.car, S = CA.scene;
      var body = h("div", "es-ebody es-car");

      // 도로 장면 창
      var scene = h("div", "es-scene", { style: "transform: translateX(" + carCamX() + "px) scale(1.4)" });
      // 바닥 그림들
      S.overlays.forEach(function (o) {
        scene.append(h("img", "es-sc-img", { src: C.assetBase + o.src, alt: "",
          style: "left:" + o.left + "px;top:" + o.top + "px;width:" + o.w + "px;height:" + o.h + "px" }));
      });
      // 장식 선 (주황 점선 · 노란 화살표 · 도착 기둥) — 장면별로 보임
      scene.append(carLinesSvg());
      // 그림 위 글자
      scene.append(h("div", "es-sc-tag es-sc-data", { text: S.dataLabel }));
      scene.append(h("div", "es-sc-sign", { text: S.signLabel }));
      // 아이 위 빨간 "!" — 장면 4(step 3)에서만
      if (st.car.step === 3) scene.append(h("div", "es-sc-excl", { text: "!" }));
      // 자동차 (오른쪽을 향함)
      var carX = carCurX();
      scene.append(h("img", "es-sc-car", { src: C.assetBase + "car-orange.png", alt: "자율 주행 자동차",
        style: "left:" + carX + "px;top:" + S.car.top + "px;width:" + S.car.w + "px;height:" + S.car.h + "px" }));
      if (carArrived()) {
        // 지붕 오른쪽 위 (아이 머리와 겹치지 않는 자리)
        scene.append(h("img", "es-sc-piece", { src: C.assetBase + "card-piece.png", alt: "출입 카드 조각",
          style: "left:" + (carX + 104) + "px;top:" + (S.car.top - 30) + "px" }));
      }
      body.append(h("div", "es-road-win", null, [scene]));

      // 장면 글 줄
      body.append(h("div", "es-scene-line", null, [
        h("span", "es-scene-chip" + (carArrived() ? " arrive" : ""), { text: carArrived() ? CA.arriveChip : CA.sceneChip }),
        h("span", "es-scene-text", null, [carSceneTextFrag()]),
      ]));

      // 계기판
      body.append(carDash(CA));
      return body;
    }

    function carLinesSvg() {
      var ns = "http://www.w3.org/2000/svg";
      var s = document.createElementNS(ns, "svg");
      s.setAttribute("class", "es-sc-lines");
      s.setAttribute("viewBox", "0 0 992 270");
      var step = st.car.step;
      var out = "";
      // 오른쪽 끝 남색 도착 기둥 (늘 보임)
      out += '<rect x="972" y="118" width="20" height="134" rx="4" fill="#172036"/>';
      // 장면 1(step 0): 자동차 지붕 센서 → 학생 · 신호등 (주황 점선 두 줄)
      if (step === 0) {
        out += '<g class="es-line-grp">'
          + '<path d="M96 150 L281 120" stroke="#e8890c" stroke-width="2.4" stroke-dasharray="6 5" fill="none" stroke-linecap="round"/>'
          + '<path d="M96 150 L346 118" stroke="#e8890c" stroke-width="2.4" stroke-dasharray="6 5" fill="none" stroke-linecap="round"/>'
          + '</g>';
      }
      // 장면 2(step 1): 데이터 장치 → 자동차 쪽으로 내려오는 한 줄
      if (step === 1) {
        out += '<g class="es-line-grp">'
          + '<path d="M430 166 Q362 198 300 208" stroke="#e8890c" stroke-width="2.4" stroke-dasharray="6 5" fill="none" stroke-linecap="round"/>'
          + '</g>';
      }
      // 장면 3(step 2): 큰길 → 샛길 입구로 휘어 드는 노란 굽은 화살표
      if (step === 2) {
        out += '<g class="es-line-grp">'
          + '<path d="M498 200 Q566 152 616 122" stroke="#ffd43b" stroke-width="6" fill="none" stroke-linecap="round"/>'
          + '<path d="M616 122 l-17 1 7 15 z" fill="#ffd43b"/>'
          + '</g>';
      }
      s.innerHTML = out;
      return s;
    }

    function carDash(CA) {
      var s = carScenes();
      // 빈칸 다섯 개
      var slots = s.map(function (sc, i) {
        var cls = "es-slot5";
        var inner;
        if (i < st.car.step) { cls += " done"; inner = [h("span", "es-slot5-ck", { text: "✓ " }), sc.answer]; }
        else if (shownAnswers) { cls += (i === st.car.step && !carArrived()) ? " here" : " empty"; inner = [h("span", "es-slot5-ans", { text: sc.answer })]; }
        else if (i === st.car.step && !carArrived()) { cls += " here"; inner = [CA.slotHere]; }
        else { cls += " empty"; inner = []; }
        return h("div", cls, null, inner);
      });
      // 이름표 줄 (아직 안 끼운 것만)
      var labels = CA.labelOrder.filter(function (lb) { return carSceneOf(lb) >= st.car.step; }).map(function (lb) {
        return h("button", "es-carlabel", { type: "button", disabled: carArrived() ? "" : null, on: { click: function () { carPlace(lb); } } }, lb);
      });
      // 오른쪽 안내 (도착하면 숨김)
      var wrong = !carArrived() && st.car.wrongAt[st.car.step] > 0;
      var guide = h("div", "es-car-guide" + (wrong ? " wrong" : ""), { text: carArrived() ? "" : (wrong ? CA.wrong : CA.guide) });

      return h("div", "es-dash", null, [
        h("div", "es-dash-slots", null, slots),
        h("div", "es-dash-foot", null, [
          h("div", "es-dash-labels", null, labels),
          guide,
        ]),
      ]);
    }

    // ---------- 지킴이 표정 ----------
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
    function doorGraphic() {
      var open = st.door.open;
      var hole = h("div", "es-door-hole", null, [
        h("img", "es-door-lab", { src: A + "door-lab.jpg", alt: "" }),
        h("img", "es-door-leaf l" + (open ? " open" : ""), { src: A + "door-panel.png", alt: "" }),
        h("img", "es-door-leaf r" + (open ? " open" : ""), { src: A + "door-panel.png", alt: "" }),
      ]);
      return h("div", "es-door-left", null, [
        h("div", "es-door-band"),
        hole,
        h("img", "es-door-frame", { src: A + "door-frame.png", alt: "" }),
        h("img", "es-door-keeper", { src: A + keeperFace(), alt: "지킴이" }),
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
    function pieceMini() { return h("img", "es-door-minipiece", { src: A + "card-piece.png", alt: "" }); }
    function doorCard(D) {
      var sent = h("div", "es-door-sentence");
      D.sentence.forEach(function (seg) {
        if (seg.t != null) { sent.append(document.createTextNode(seg.t)); return; }
        var val = st.door.blanks[seg.blank];
        if (val != null) sent.append(h("span", "es-blank filled", { text: val }));
        else if (shownAnswers) sent.append(h("span", "es-blank ans", { text: D.blankAccept[seg.blank][seg.blank === 1 ? 1 : 0] }));
        else sent.append(h("span", "es-blank"));
      });
      return h("div", "es-door-card", null, [
        h("div", "es-door-cardhead", null, [
          h("span", "es-door-cardpieces", null, [pieceMini(), pieceMini(), pieceMini()]),
          h("span", "es-door-cardtitle", { text: D.cardTitle }),
          h("span", "es-door-barcode", { "aria-hidden": "true" }),
        ]),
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
          h("div", "es-pass-photo", null, [svg(personIcon())]),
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
      return h("div", "es-door-step es-door-end", null, [pass, next]);
    }

    // ---------- 도움말 창 ----------
    function openHelp() { helpOpen = true; render(); var x = board.querySelector(".es-modal-close"); if (x) x.focus(); }
    function closeHelp() { if (!helpOpen) return; helpOpen = false; render(); }
    function helpContent() {
      var v = st.view, inst = "", hints = [];
      if (v === "lobby") inst = allPieces() ? C.lobby.inst.all : C.lobby.inst.notAll;
      else if (v === "kiosk") {
        inst = C.kiosk.inst;
        if (st.kiosk.wrong.q1 > 0) hints.push(C.kiosk.q1.wrong);
        if (st.kiosk.wrong.q1 >= 2) hints.push(C.kiosk.q1.help2);
        if (st.kiosk.wrong.q2 > 0) hints.push(C.kiosk.q2.wrong);
        if (st.kiosk.wrong.q2 >= 2) hints.push(C.kiosk.q2.help2);
      } else if (v === "fans") {
        inst = C.fans.inst;
        if (st.fans.tries > 0) hints.push(C.fans.cover.wrong);
        if (st.fans.tries >= 2) hints.push(C.fans.cover.help2);
      } else if (v === "car") {
        inst = C.car.inst;
        if (!carArrived() && st.car.wrongAt[st.car.step] > 0) hints.push(C.car.wrong);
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
      if (st.view === "kiosk") return kioskBody();
      if (st.view === "fans") return fansBody();
      if (st.view === "car") return carBody();
      if (st.view === "door") return doorBody();
      return stubBody();
    }

    // ================= 렌더 =================
    var INST = { kiosk: "kiosk", fans: "fans", car: "car" };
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
        var key = INST[st.view];
        if (key && C[key]) board.append(instBar(C[key].inst));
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
        root.classList.remove("es-root", "es-answers");
      },
    };
  }

  window.EscapeRoom = { mount: mount };
})();
