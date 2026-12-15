/* =========================================================
   탈출 게임 — OX 퀴즈 금고를 열어라 (Ⅲ-2-04, 교과서 2023판 134~137쪽 · 161쪽)
   글 · 그림 주소 · 배치만 모은 세트 파일. 화면 문구는 시안(OX 퀴즈 금고 뼈대 시안)과 같게.
   - 지시/안내 문장에서 [[ ]] 안은 보라 형광펜 강조입니다.
   - 좌표는 판 본문 왼쪽 위 기준 px.
   - index.html?set=oxquiz 이면 이 파일을 스스로 불러옵니다.
   - 교과서에 없는 것: 퀴즈 대회 · 진행자 하랑 · 참가자 민서 · 준호 이야기, 책 제목 5권, 오답 설명, 정리 질문 ② · ④
   ========================================================= */
window.ESCAPE_CONTENTS = window.ESCAPE_CONTENTS || {};

(function () {
  var O = "◯", X = "×";

  // ---------- 상품 책장: 리스트 '도서명' 의 장면별 모습 ----------
  // 책: 그림 · 제목. 장면 순서: 0 처음 → 1 추가 뒤 → 2 삭제 뒤(뒤 항목이 한 칸씩 앞으로) → 3 수정 뒤
  var BOOK = {
    star: { img: "book-1.png", t: "별을 세는 컴퓨터" },
    lost: { img: "book-7.png", t: "어떤 신세계" },
    town: { img: "book-2.png", t: "우리 동네 데이터 탐험" },
    math1: { img: "book-3.png", t: "수학 탐정단 1권" },
    math2: { img: "book-3.png", t: "수학 탐정단 2권", cls: "new" },
    robot: { img: "book-4.png", t: "로봇과 보낸 여름 방학" },
    sea: { img: "book-5.png", t: "바다를 지키는 아이들" },
    animal: { img: "book-6.png", t: "이렇게나 똑똑한 동물들", cls: "new" },
  };
  var SHELF_STATES = [
    ["star", "lost", "town", "math1", "robot", "sea", null],
    ["star", "lost", "town", "math1", "robot", "sea", "animal"],
    ["star", "town", "math1", "robot", "sea", "animal", null],
    ["star", "town", "math2", "robot", "sea", "animal", null],
  ];
  var TARGET = [6, 1, 2];                                      // 장면마다 카트가 멈추는 칸(0부터)
  var SLOT_X = [82, 177, 269, 360, 452, 544, 638];              // 칸 가운데 x (책장 그림 left 20, 너비 680)
  var SHELF_TOP = 34;

  function shelfBuild(step, arrived, x) {
    var h = x.h, A = x.A, out = [];
    var items = SHELF_STATES[arrived ? 3 : step];
    var count = items.filter(Boolean).length;
    out.push(h("div", "ox-shelfhead", { style: "position:absolute;left:20px;top:6px;z-index:2;display:flex;align-items:center;gap:8px" }, [
      h("span", null, { text: "도서명", style: "font-size:13px;font-weight:900;background:#ffd43b;border:2px solid #172036;border-radius:6px;padding:1px 10px" }),
      h("span", null, { text: "상품으로 줄 책을 담은 리스트 · 항목 " + count + "개", style: "font-size:12.5px;color:#5d6880;font-weight:700" }),
    ]));
    out.push(h("div", "ox-floor"));
    items.forEach(function (key, i) {
      var cx = SLOT_X[i], b = key ? BOOK[key] : null;
      if (b) out.push(h("img", "ox-book", { src: A + b.img, alt: "", style: "left:" + (cx - 32) + "px;top:" + (SHELF_TOP + 38) + "px;width:64px;height:94px" }));
      out.push(h("span", "ox-no", { text: String(i + 1), style: "left:" + (cx - 20) + "px;top:" + (SHELF_TOP + 145) + "px;height:21px;line-height:21px" }));
      var cls = "ox-tt" + (!b ? " dim" : (b.cls && ((key === "animal" && (arrived || step >= 1)) || key === "math2") ? " " + b.cls : ""));
      out.push(h("span", cls, { text: b ? b.t : "비어 있음", style: "left:" + (cx - 52) + "px;top:" + (SHELF_TOP + 203) + "px" }));
    });
    if (!arrived) {
      var tc = SLOT_X[TARGET[step]];
      out.push(h("span", "ox-target", { "aria-hidden": "true", style: "left:" + (tc - 46) + "px;top:" + (SHELF_TOP + 22) + "px;width:92px;height:117px" }));
    }
    return out;
  }

  // ---------- 답안 보관함: 보관함 가(변수 상자) ----------
  function varBoxes(card, x) {
    var h = x.h, A = x.A, ten = card.vals.length > 5;
    return h("div", "ox-vars" + (ten ? " ten" : ""), null, card.vals.map(function (v, i) {
      return h("span", "ox-vb", null, [
        h("span", "ox-cd", null, [x.mark(v, ten ? 28 : 36)]),
        h("img", null, { src: A + "box-var.png", alt: "" }),
        h("span", "ox-vn", { text: "기록" + (i + 1) }),
      ]);
    }));
  }
  // 보관함 나: 이름 하나 + 번호 칸. 10칸이면 6~10번 칸을 다음 줄에 이어 붙임
  function listBox(card, x) {
    if (card.vals.length <= 5) return x.listRow({ name: "기록", vals: card.vals, scale: 0.74 });
    return x.h("div", "ox-list2", null, [
      x.listRow({ name: "기록", vals: card.vals.slice(0, 5), scale: 0.66 }),
      x.listRow({ name: "", cont: true, start: 5, vals: card.vals.slice(5), scale: 0.66 }),
    ]);
  }

  window.ESCAPE_CONTENTS.oxquiz = {
    set: "oxquiz",
    lab: "별숲 OX 퀴즈 대회",

    header: {
      lobbyTitle: "별숲 OX 퀴즈 대회 · 결승전 스튜디오",
      pieceLabel: "금고 열쇠 조각",
      toLobby: "스튜디오",
      fullscreen: "전체화면",
      fullscreenExit: "전체화면 끝내기",
      help: "도움말",
      helpInst: "지금 할 일",
      close: "닫기",
      narrowNotice: "전체화면으로 크게 풀어 보자.",
      narrowBtn: "전체화면으로 풀기",
      pieceCount: ["모은 조각 없음", "모은 조각 한 개", "모은 조각 두 개", "모은 조각 세 개"],
    },

    viewName: {
      boxes: "답안 보관함",
      shelf: "상품 책장",
      grader: "채점 기계",
      door: "금고",
      review: "배운 것 정리하기",
      reviewEnd: "배운 것 정리하기 · 끝",
    },

    pieceOrder: ["boxes", "shelf", "grader"],

    // ---------- 결승전 스튜디오 (로비) ----------
    lobby: {
      sign: "OX 퀴즈",
      keeperSay: {
        none: "어서 와. 나는 진행자 하랑이야. 오늘은 별숲 OX 퀴즈 대회 결승전! 우승 상품은 이 금고 안에 있어. 퀴즈 장치 세 곳에 숨긴 열쇠 조각을 모아 금고를 열면, 네가 오늘의 퀴즈 왕이야.",
        some: "잘 찾았어. 남은 퀴즈 장치도 둘러봐.",
        all: "조각 세 개를 다 모았구나. 이제 금고 앞으로 와.",
      },
      inst: {
        notAll: "이름표를 눌러 [[금고 열쇠 조각]]을 찾아보자.",
        all: "[[금고]]를 눌러 열쇠 조각을 끼워 보자.",
      },
      doorLockedNote: "금고는 조각 세 개를 모으면 열 수 있습니다.",
      foundSuffix: "",
      tags: [
        { key: "boxes", left: 244, top: 467 },
        { key: "door", left: 436, top: 467 },
        { key: "shelf", left: 634, top: 467 },
        { key: "grader", left: 850, top: 467 },
      ],
      layout: {
        bodyH: 557,
        bg: { src: "bg-studio.jpg", w: 1034, top: 0 },
        sign: { left: 325, top: 98, w: 584, h: 52, size: 40 },
        keeper: { kind: "body", left: 8, top: 224, w: 226 },
        bubble: { left: 20, top: 64, w: 290 },
        labels: [
          { cls: "ox-o", style: "left:426px;top:111px" },
          { cls: "ox-x", style: "left:724px;top:111px" },
          { cls: "ox-sub", text: "결승전", style: "left:325px;top:150px;width:584px;height:34px" },
          { cls: "es-plate", text: "진행자 하랑", style: "left:39px;top:451px;width:161px;height:50px;font-size:23px" },
        ],
      },
    },

    // ---------- 답안 보관함 (compare, 134쪽 변수와 리스트) ----------
    boxes: {
      kind: "compare",
      inst: "퀴즈 카드를 바꿔 가며 두 보관함에 [[같은 카드]]를 넣어 보자.",
      cardTitle: "퀴즈 카드",
      cardJoin: " · ",
      oftenLabel: "OX 퀴즈",
      searchedTag: "✓ 넣기 완료",
      searchBtn: "답 넣기",
      query: null,
      slot: false,
      cards: [
        { name: "카드 하나", face: "quiz-card.png", fields: "5문제의 답", vals: [O, O, X, O, X] },
        { name: "카드 둘", face: "quiz-card.png", fields: "10문제의 답", vals: [O, O, X, O, X, X, O, O, X, O] },
      ],
      booths: [
        { key: "ga", panel: true, plate: "보관함 가", note: "칸마다 이름이 따로 붙어 있습니다.",
          build: varBoxes,
          head: function (card) { return "변수 " + card.vals.length + "개: 기록1 ~ 기록" + card.vals.length; } },
        { key: "na", panel: true, plate: "보관함 나", note: "이름 하나에 번호 칸이 이어집니다.",
          build: listBox,
          head: function (card) { return "리스트 1개: 기록 · 항목 " + card.vals.length + "개"; } },
      ],
      beforeSearch: ["카드를 고르고 [답 넣기]를 누르면", "카드에 적힌 답이 보관함에 들어갑니다."],
      locked: function (remain) { return "카드 두 장을 모두 넣어 보면 질문이 열립니다. 남은 카드: " + remain; },
      remainWords: ["", "한 장", "두 장"],
      q1: {
        prompt: "하나의 이름으로 여러 개의 자료를 저장하는 보관함은 어느 쪽입니까?",
        choices: ["보관함 가", "보관함 나"],
        answer: 1,
        wrong: "보관함마다 이름이 몇 개 붙었는지 세어 보자.",
        help2: "보관함 나는 문제가 늘어도 이름 '기록' 하나에 번호 칸만 늘었습니다.",
      },
      q2: {
        prompt: "보관함 가의 칸 하나에는 자료를 몇 개 저장합니까?",
        choices: ["하나", "여러 개"],
        answer: 0,
        wrong: "보관함 가의 칸 하나에 카드가 몇 장 들어 있는지 보자.",
        help2: "변수는 하나의 자료만 저장할 수 있습니다.",
      },
      foundMsg: "✓ 보관함 나의 마지막 칸에서 금고 열쇠 조각을 찾았습니다.",
    },

    // ---------- 상품 책장 (sequence, 135~136쪽 도서명 리스트 추가 · 삭제 · 수정) ----------
    shelf: {
      kind: "sequence",
      inst: "카트가 멈춘 곳마다 알맞은 [[리스트 작업 이름표]]를 붙여 보자.",
      sceneChip: function (n, total) { return "상황 " + n + "/" + total; },
      arriveChip: "도착",
      guide: "이름표를 눌러 빛나는 칸에 붙입니다.",
      wrong: "이름표가 떨어졌습니다. 책이 늘었는지, 없어졌는지, 이름이 바뀌었는지 살펴보자.",
      slotHere: "여기에 붙이기",
      labelOrder: ["수정", "추가", "삭제"],
      scenes: [
        { carX: SLOT_X[6] - 50, text: "새 책 '이렇게나 똑똑한 동물들'이 들어왔습니다.", answer: "추가", hl: "들어왔습니다" },
        { carX: SLOT_X[1] - 50, text: "'어떤 신세계' 책을 잃어버렸습니다.", answer: "삭제", hl: "잃어버렸습니다" },
        { carX: SLOT_X[2] - 50, text: "'수학 탐정단 1권'은 사실 2권입니다. 이름이 잘못 들어갔습니다.", answer: "수정", hl: "이름이 잘못" },
      ],
      arriveX: 790,
      arriveText: "카트가 책장 끝에 닿았습니다. 카트 바닥에서 금고 열쇠 조각을 찾았습니다.",
      scene: {
        h: 360, winH: 360, viewBox: "0 0 998 360",
        overlays: [{ src: "bookshelf.png", left: 20, top: SHELF_TOP, w: 680, h: 199 }],
        mover: "book-cart.png",
        car: { top: 266, w: 100, h: 91 },
        zoom: 1, camMin: 0, camLead: 0,
        lines: "",
        pieceOffset: { x: 22, y: -48 },
        build: shelfBuild,
      },
    },

    // ---------- 채점 기계 (pick 리스트 모양, 137쪽 OX 퀴즈 점수 확인) ----------
    grader: {
      kind: "pick",
      inst: "결승 진출자 [[민서의 답안]]을 채점해 보자.",
      shuffle: false,                 // 번호가 곧 뜻이라 자리를 섞지 않음
      lists: {
        scale: 1.0,
        lead: "같은 번호끼리 두 리스트를 견주어, 답이 같으면 [[맞힘]]을 누르자.",
        rows: [
          { key: "a", name: "정답", cap: "문제의 답" },
          { key: "s", name: "기록", cap: "민서가<br>고른 답" },
        ],
      },
      switchOff: "맞힘",
      switchOn: "맞힘 ✓",
      sendBtn: "점수 확인",
      onCount: function (n) { return "맞힌 문제 " + n + "개 · 점수 " + n + "점"; },
      units: [
        { a: O, s: O, answer: true },
        { a: X, s: O, answer: false },
        { a: O, s: O, answer: true },
        { a: O, s: X, answer: false },
        { a: X, s: X, answer: true },
      ],
      cover: {
        machine: "grader.png",
        machineAlt: "채점 기계. 위에 창 두 줄, 가운데 점수등 다섯 개, 아래에 서랍",
        box: { w: 240, h: 182 },
        lamps: [{ left: 35, top: 107 }, { left: 78, top: 107 }, { left: 120, top: 107 }, { left: 162, top: 107 }, { left: 204, top: 107 }],
        pieceBox: { left: 88, top: 116, w: 64 },
        start: "채점 기계 서랍 안에 금고 열쇠 조각이 있습니다. [맞힘]을 하나 누를 때마다 점수등이 하나 켜집니다. 점수를 맞게 세고 [점수 확인]을 누르면 서랍이 열립니다.",
        wrong: function (n) { return "서랍이 열리지 않습니다. 지금 점수는 " + n + "점입니다. 1번부터 5번까지 같은 번호끼리 하나씩 다시 견주어 보자."; },
        help2: "정답과 기록이 둘 다 ◯이거나 둘 다 ×인 번호만 맞힌 문제입니다.",
        host: {},
        done: "3점이 맞습니다. 서랍이 열리고 금고 열쇠 조각이 나왔습니다.",
      },
    },

    // ---------- 금고 (공통 마지막 문, 134쪽 핵심 콕콕) ----------
    door: {
      inst: "낱말을 눌러 [[빈칸]]을 채워 보자.",
      helpInst: {
        blank: "낱말을 눌러 빈칸을 채워 보자.",
        last: "진행자 하랑의 마지막 질문에 답해 보자.",
        open: "금고가 열렸습니다. 퀴즈 왕 인증서를 확인하고, 배운 것을 정리해 보자.",
      },
      cardTitle: "금고 열쇠",
      cardCount: function (n, total) { return "조각 " + n + " / " + total; },
      sentence: [
        { blank: 0 },
        { t: "는 하나의 자료만 저장할 수 있기 때문에 여러 개의 자료를 저장해야 할 때에는 " },
        { blank: 1 },
        { t: "를 이용한다." },
      ],
      words: ["변수", "신호", "리스트", "함수", "장면", "오브젝트"],
      blankAccept: [["변수"], ["리스트"]],
      blankShow: ["변수", "리스트"],
      wrongWord: "낱말이 튕겨 나왔습니다. 이 낱말은 지금 빈칸에 맞지 않습니다.",
      help2Blank: "보관함 가와 보관함 나에서 본 두 저장 장소의 이름을 떠올려 보자.",
      keeperSay: {
        blank: "조각 세 개를 다 모았구나. 금고 열쇠에 적힌 문장을 완성해 줘.",
        last: "마지막 질문이야. 나는 다섯 문제의 답을 몇 개의 이름으로 저장했을까?",
        open: "맞아, 다섯 문제의 답을 리스트 '기록' 하나에 저장했어. 이름은 하나야. 축하해!",
      },
      lastQ: {
        prompt: "진행자 하랑은 다섯 문제의 답을 몇 개의 이름으로 저장했습니까?",
        choices: ["다섯 개", "하나"],
        answer: 1,
        wrong: "보관함 나를 떠올려 보자. 답이 다섯 개여도 이름은 몇 개였는지 살펴보자.",
      },
      layout: {
        kind: "safe",
        body: { left: 152, top: 265, w: 240, h: 271 },
        keeper: { left: 4, top: 279, w: 180 },
        plate: { text: "진행자 하랑", style: "left:29px;top:460px;width:128px;height:39px;font-size:18px" },
      },
      pass: {
        title: "퀴즈 왕 인증서",
        lab: "별숲 OX 퀴즈 대회 결승전",
        photo: false,
        classLine: function (g, k, n) { return g + "학년 " + k + "반 " + n + "번"; },
      },
      next: {
        title: "다음에 할 일",
        text: "정보 윤리 주제로 ◯× 문제를 하나 만들어 보자.",
      },
    },

    // ---------- 배운 것 정리하기 (탈출 게임 공통 틀 2026-12-14) ----------
    review: {
      ctaHead: "하나만 더! 오늘 배운 것을 정리해 보자.",
      ctaSub: "질문 4개 · 틀려도 왜 그런지 바로 알려 줍니다.",
      ctaBtn: "배운 것 정리하기",
      helpInst: "보기를 눌러 답을 고르고, 설명을 읽어 보자.",
      qLabel: function (n, t) { return "질문 " + n + " / " + t; },
      note: "틀려도 괜찮아요. 왜 아닌지 보고 다시 고를 수 있습니다.",
      rightTag: "✓ 맞음",
      againTag: "다시",
      rightHead: "맞아요",
      wrongHead: "이 보기가 아닌 까닭",
      lookLabel: "다시 볼 곳",
      prevBtn: "이전 질문",
      nextBtn: "다음 질문",
      endBtn: "정리 끝",
      pickHint: "보기를 눌러 답을 골라 보자.",
      questions: [
        { prompt: "리스트는 무엇입니까?", short: "리스트의 뜻", answer: 1, opts: [
          { t: "하나의 자료만 저장할 수 있는 저장 장소", e: "하나의 자료만 저장하는 것은 변수입니다. 보관함 가의 칸 하나에 답이 하나씩만 들어갔던 것을 떠올려 보자.", look: "답안 보관함" },
          { t: "변수를 여러 개 모아 놓은 것으로, 하나의 이름으로 여러 개의 자료를 저장하는 저장 장소", e: "리스트 '기록' 하나에 다섯 문제의 답을 모두 저장했습니다." },
          { t: "명령어를 처리 순서대로 모아 놓은 것", e: "명령어를 처리 순서대로 모아 놓은 것은 프로그램입니다. 리스트는 자료를 저장하는 곳입니다." } ] },
        { prompt: "◯× 문제가 5개에서 10개로 늘었습니다. 답을 저장하는 알맞은 방법은 무엇입니까?", short: "문제가 늘 때", answer: 1, opts: [
          { t: "변수를 10개 만든다.", e: "변수는 하나의 자료만 저장하므로 문제가 늘 때마다 이름을 새로 만들어야 합니다. 보관함 가에 10문제 카드를 넣었을 때를 떠올려 보자.", look: "답안 보관함" },
          { t: "리스트 하나의 항목 수를 10으로 늘린다.", e: "리스트는 이름은 그대로 두고 항목만 늘리면 됩니다." } ] },
        { prompt: "도서명 리스트의 '어떤 신세계' 책을 잃어버렸습니다. 어떤 작업을 해야 합니까?", short: "리스트 작업", answer: 1, opts: [
          { t: "추가", e: "추가는 새 항목을 넣는 작업입니다. 책이 없어졌으니 항목을 빼야 합니다.", look: "상품 책장" },
          { t: "삭제", e: "없어진 책은 리스트에서 그 항목을 삭제합니다. 삭제하면 뒤의 항목이 한 칸씩 앞으로 옵니다." },
          { t: "수정", e: "수정은 잘못 들어간 값을 바르게 바꾸는 작업입니다. '수학 탐정단 1권'을 '2권'으로 고친 장면이 수정이었습니다.", look: "상품 책장" } ] },
        { prompt: "다른 참가자 준호의 답안입니다. 같은 번호끼리 정답과 기록을 견주면 준호의 점수는 몇 점입니까?", short: "점수 세기", answer: 1,
          data: { rows: [
            { name: "정답", cap: "문제의 답", vals: [O, X, X, O, O] },
            { name: "기록", cap: "준호가<br>고른 답", vals: [O, O, X, O, X] },
          ] },
          opts: [
            { t: "2점", e: "4번을 빠뜨렸습니다. 4번은 정답도 ◯, 기록도 ◯라서 맞힌 문제입니다.", look: "채점 기계", hl: [3] },
            { t: "3점", e: "1번, 3번, 4번이 같아서 3점입니다. 채점 기계에서 같은 번호끼리 견주고, 맞힐 때마다 점수를 1점씩 올린 방법과 같습니다.", hl: [0, 2, 3] },
            { t: "5점", e: "문제 수를 모두 센 것입니다. 점수는 정답과 기록이 같은 번호만 셉니다. 2번과 5번은 서로 다릅니다.", look: "채점 기계", hl: [1, 4] } ] },
      ],
      end: {
        say: "질문 네 개를 모두 풀었어. 오늘 배운 것을 한 번 더 읽어 봐.",
        plate: { text: "진행자 하랑", style: "left:21px;top:151px;width:106px;height:32px;font-size:15px" },
        learnedTitle: "오늘 배운 것",
        learned: [
          "[[변수]]는 하나의 자료만 저장할 수 있기 때문에 여러 개의 자료를 저장해야 할 때에는 [[리스트]]를 이용한다.",
          "리스트는 변수를 여러 개 모아 놓은 것으로, 하나의 이름으로 여러 개의 자료를 저장한다. 항목을 추가 · 삭제 · 수정할 수 있다.",
          "정답 리스트와 기록 리스트를 같은 번호끼리 견주어, 같을 때마다 점수를 1씩 늘리면 점수를 확인할 수 있다.",
        ],
        againTitle: "다시 생각해 본 질문",
        againTail: " · 한 번 더 골라서 맞혔습니다.",
        againNone: "모든 질문을 한 번에 맞혔습니다.",
      },
    },

    // 리스트 그림 (보관함 나 · 채점 기계 · 정리 질문 공통)
    listImg: { head: "list-head.png", cell: "list-cell.png" },

    answers: {
      banner: "정답 보기 중입니다. 학생 화면에는 보이지 않습니다.",
      tag: "✓ 정답",
      openLocked: true,
    },

    assetBase: "assets/oxquiz/",
    assets: {
      keeperDefault: "host-default.png",
      keeperSurprise: "host-surprise.png",
      keeperPraise: "host-praise.png",
      piece: "key-piece.png",
      safeBody: "safe-body.png",
      safeDoor: "safe-door.png",
    },
    alt: {
      piece: "금고 열쇠 조각",
      keeperLobby: "진행자 하랑",
      keeperDoor: "진행자 하랑",
      keeperSurprise: "진행자 하랑이 놀란 얼굴",
      keeperPraise: "진행자 하랑이 웃으며 엄지를 세움",
      mover: "도서 카트",
      safeOpen: "열린 금고 안의 트로피와 상장",
      safeClosed: "닫힌 금고",
    },
  };
})();
