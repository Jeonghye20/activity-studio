/* =========================================================
   탈출 게임 — 미래 직업 박람회 입장권을 찾아라 (Ⅴ-1-02, 교과서 216~219 · 239쪽)
   글 · 그림 주소 · 배치만 모은 세트 파일. 화면 문구는 개발 명세(박람회_개발명세.md)와 같게.
   - 지시/안내 문장에서 [[ ]] 안은 보라 형광펜 강조입니다.
   - 좌표는 판 본문 왼쪽 위 기준 px (시안과 같은 값).
   - index.html?set=jobfair 이면 이 파일을 스스로 불러옵니다.
   ========================================================= */
window.ESCAPE_CONTENTS = window.ESCAPE_CONTENTS || {};

window.ESCAPE_CONTENTS.jobfair = {
  set: "jobfair",
  lab: "별숲 미래 직업 박람회",

  // 머리 줄
  header: {
    lobbyTitle: "별숲 미래 직업 박람회 · 입구 홀",
    pieceLabel: "입장권 조각",
    toLobby: "입구 홀",
    fullscreen: "전체화면",
    fullscreenExit: "전체화면 끝내기",
    help: "도움말",
    helpInst: "지금 할 일",
    close: "닫기",
    narrowNotice: "전체화면으로 크게 풀어 보자.",
    narrowBtn: "전체화면으로 풀기",
    pieceCount: ["모은 조각 없음", "모은 조각 한 개", "모은 조각 두 개", "모은 조각 세 개"],
  },

  // 부스 · 전시장 문 화면 이름 (머리 줄 · 로비 이름표)
  viewName: {
    diner: "시간 여행 식당",
    charge: "로봇 일꾼 충전소",
    comic: "만화 작업실",
    door: "전시장 문",
  },

  // 조각 칸 순서
  pieceOrder: ["diner", "charge", "comic"],

  // 입구 홀 (로비)
  lobby: {
    sign: "미래 직업 박람회",
    keeperSay: {
      none: "어서 와. 나는 박람회 안내 로봇이야. 부스 세 곳에 입장권 조각을 숨겨 뒀어. 직업이 어떻게 바뀌어 왔는지 살펴보면 찾을 수 있어.",
      some: "잘 찾았어. 남은 부스도 둘러봐.",
      all: "조각 세 개를 다 모았구나. 이제 전시장 문 앞으로 와.",
    },
    inst: {
      notAll: "부스를 눌러 [[입장권 조각]]을 찾아보자.",
      all: "[[전시장 문]]을 눌러 입장권을 끼워 보자.",
    },
    doorLockedNote: "전시장 문은 조각 세 개를 모으면 열 수 있습니다.",
    foundSuffix: " · 조각 찾음",
    tags: [
      { key: "diner", left: 24, top: 470 },
      { key: "charge", left: 600, top: 538 },
      { key: "comic", left: 840, top: 430 },
      { key: "door", left: 530, top: 300 },
    ],
    layout: {
      bodyH: 590,                                          // 본문 높이 (충전소가 잘리지 않게)
      bg: { src: "bg-hall.jpg", w: 1034, top: 0 },
      sign: { left: 246, top: 3, w: 538, h: 102, size: 34 },
      keeper: { kind: "body", left: 300, top: 412, w: 107 },  // 서 있는 안내 로봇
      bubble: { left: 112, top: 238, w: 300, tail: "down-right" },
    },
  },

  // ---------- 시간 여행 식당 (sequence, 216쪽 요식업) ----------
  diner: {
    kind: "sequence",
    inst: "손님이 들어간 식당마다 알맞은 [[단계 이름표]]를 붙여 보자.",
    sceneChip: "지금 식당",
    arriveChip: "도착",
    guide: "이름표를 눌러 빛나는 칸에 붙입니다.",
    wrong: "이름표가 떨어졌습니다. 이 식당에서 누가 주문을 받는지 다시 살펴보자.",
    slotHere: "여기에 붙이기",
    labelOrder: ["지능화", "인간의 노동", "자동화"],
    scenes: [
      { carX: 139, text: "사람이 직접 주문을 받고 음식을 나릅니다.", answer: "인간의 노동", hl: "사람이 직접" },
      { carX: 459, text: "무인 단말기를 이용해 주문합니다.", answer: "자동화", hl: "무인 단말기" },
      { carX: 690, text: "로봇이 주문을 받고 음식을 나릅니다.", answer: "지능화", hl: "로봇이 주문을 받고" },
    ],
    arriveX: 880,
    arriveText: "손님이 식사를 마쳤습니다. 식탁 위에서 입장권 조각을 찾았습니다.",
    scene: {
      h: 355, winH: 361, viewBox: "0 0 992 355",
      overlays: [{ src: "bg-street.jpg", left: 0, top: 0, w: 992, h: 355 }],
      mover: "walker.png",
      car: { top: 158, w: 110, h: 188 },             // 직원과 같은 키
      moverTag: "손님",                                  // 머리 위 노란 이름표
      zoom: 1, camMin: 0, camLead: 0,                     // 화면이 움직이지 않음
      lines: "",
      // 식당 세 곳의 구역 (rx · rw = 노란 점선 테두리 자리)
      zones: [{ x: 0, w: 362, rx: 4, rw: 358 }, { x: 362, w: 313 }, { x: 675, w: 317, rw: 313 }],
      ring: { top: 30, h: 316 },
      pieceOffset: { x: -100, y: -8 },                     // 조각 자리 left 780 · top 150
      labels: [
        { cls: "es-sc-shop", text: "옛날 식당", style: "left:85px;top:53px;width:206px;height:41px;color:#6b3f17" },
        { cls: "es-sc-shop", text: "요즘 식당", style: "left:413px;top:52px;width:206px;height:41px;color:#1864ab" },
        { cls: "es-sc-shop", text: "미래 식당", style: "left:737px;top:52px;width:184px;height:41px;color:#5f3dc4" },
      ],
    },
  },

  // ---------- 로봇 일꾼 충전소 (pick, 216~217쪽 건설업 · 물류업) ----------
  charge: {
    kind: "pick",
    inst: "[[지능화]]된 일 카드만 켜서 로봇 팔을 움직여 보자.",
    figure: false,          // 카드 그림 없이 글 카드
    cols: 3, rows: 2,
    topMax: 1,              // 윗줄에 켜야 할 카드는 1장만
    switchOff: "전원 꺼짐",
    switchOn: "전원 켜짐",
    sendBtn: "전원 보내기",
    onCount: function (n) { return "켠 카드 " + n + "장"; },
    // answer = 켜야 맞는 카드(지능화). 단계 이름은 화면에 보이지 않음
    units: [
      { label: "건설업", prop: "icon-build.png", color: "#ffec99", stage: "인간의 노동", answer: false,
        card: "사람이 직접 규격에 맞추어 종이에 설계 도면을 그린다." },
      { label: "건설업", prop: "icon-build.png", color: "#ffec99", stage: "자동화", answer: false,
        card: "다양한 설계 도면을 이용할 수 있으며, 규격에 따라 정확한 설계 도면을 그린다." },
      { label: "건설업", prop: "icon-build.png", color: "#ffec99", stage: "지능화", answer: true,
        card: "인공지능이 요구 사항에 맞게 설계 도면을 그려 주고, 예상 건축물 표본을 만들어 준다." },
      { label: "물류업", prop: "icon-logi.png", color: "#ffd8a8", stage: "인간의 노동", answer: false,
        card: "사람이 직접 물건을 들어서 옮기거나 간단한 도구를 이용한다." },
      { label: "물류업", prop: "icon-logi.png", color: "#ffd8a8", stage: "자동화", answer: false,
        card: "물건의 이동 목적지에 따라 자동으로 분류하고 적재한다." },
      { label: "물류업", prop: "icon-logi.png", color: "#ffd8a8", stage: "지능화", answer: true,
        card: "로봇과 인공지능을 이용해 물건의 분류와 적재, 배송을 최적화한다." },
    ],
    cover: {
      stand: "charge-stand.png", cloth: "charge-lid.png",
      standAlt: "충전대 위의 잠긴 노란 상자와 주황 로봇 팔",
      box: { w: 200, h: 150 },
      standBox: { left: 0, top: 0, w: 200 },
      clothBox: { left: 12, top: 30, w: 118 },
      pieceBox: { left: 44, top: 22, w: 54 },
      shakeWhole: true,     // 틀리면 충전대까지 들썩임
      start: "상자 안에 입장권 조각이 있습니다. 지능화된 일 카드만 켜야 로봇 팔이 상자를 엽니다.",
      wrong: "로봇 팔이 꿈쩍하지 않습니다. 데이터를 분석하고 판단·예측하여 일하는 카드를 찾아보자.",
      help2: "'인공지능'이라는 말이 들어간 카드를 살펴보자.",
      done: "로봇 팔이 상자를 열었습니다. 입장권 조각을 찾았습니다.",
    },
  },

  // ---------- 만화 작업실 (compare, 217쪽 만화 출판업) ----------
  comic: {
    kind: "compare",
    inst: "요청 쪽지를 바꿔 가며 두 작업대에 [[같은 쪽지]]를 넣어 보자.",
    cardTitle: "요청 쪽지",
    cardJoin: " · ",                 // 카드 첫 줄 "쪽지 하나 · 그려 줄 것"
    oftenLabel: "그려 줄 것",
    searchedTag: "✓ 그려 봄",
    queryTitle: "작업",
    query: "만화 한 컷",
    searchBtn: "그리기",
    slot: false,                     // 카드 틈 · 끼운 카드 글 숨김
    cards: [
      { name: "쪽지 하나", face: "note-1.png", fields: "웃는 주인공" },
      { name: "쪽지 둘", face: "note-2.png", fields: "비 오는 거리" },
    ],
    // 작업대 이름판은 '가 / 나'만 (질문 1의 답이 드러나지 않게)
    boothLayout: {
      screen: "left:22px;top:11px;width:324px;height:138px",
      plate: "left:116px;top:202px;width:136px;height:26px",
    },
    booths: [
      { key: "ga", plate: "작업대 가", img: "desk-tablet.png", alt: "펜이 놓인 만화 작업대",
        head: "그려 놓은 그림 3장",
        sub: "그려 놓은 등장인물과 배경을 다시 씁니다.",
        pics: [
          { src: "tile-1.jpg", label: "주인공 기본 얼굴" },
          { src: "tile-2.jpg", label: "교실 배경" },
          { src: "tile-3.jpg", label: "골목 배경" },
        ] },
      { key: "na", plate: "작업대 나", img: "desk-ai.png", alt: "자판이 놓인 만화 작업대", accent: true, perCard: true,
        head: function (card) { return "'" + card.fields + "' 그림을 새로 만들었습니다."; },
        sub: "쪽지의 글자를 읽고 그림을 만듭니다.",
        pics: [
          [{ src: "tile-4.jpg", label: "웃는 주인공" }],
          [{ src: "tile-5.jpg", label: "비 오는 거리" }],
        ] },
    ],
    beforeSearch: ["그리기를 누르면", "그림이 나옵니다."],
    locked: function (remain) { return "쪽지 두 장으로 모두 그려 보면 질문이 열립니다. 남은 쪽지: " + remain; },
    remainWords: ["", "한 장", "두 장"],
    q1: {
      prompt: "글자를 입력하여 원하는 그림을 자동 생성하는 작업대는 어느 쪽입니까?",
      choices: ["작업대 가", "작업대 나"],
      answer: 1,
      wrong: "쪽지를 바꿨을 때 그림이 새로 생긴 작업대를 살펴보자.",
      help2: "작업대 나는 쪽지마다 다른 그림을 새로 만들었습니다.",
    },
    q2: {
      prompt: "작업대 나가 보여 주는 변화는 어느 단계입니까?",
      choices: ["자동화", "지능화"],
      answer: 1,
      wrong: "그려 놓은 그림을 다시 쓰는 것과 그림을 새로 만드는 것을 견주어 보자.",
      help2: "글자를 입력하여 원하는 그림을 자동 생성하는 것은 지능화입니다.",
    },
    foundMsg: "✓ 작업대 서랍에서 입장권 조각을 찾았습니다.",
  },

  // ---------- 전시장 문 (공통 마지막 문, 219쪽 핵심 콕콕 · 217쪽) ----------
  door: {
    inst: "낱말을 눌러 [[빈칸]]을 채워 보자.",
    helpInst: {
      blank: "낱말을 눌러 빈칸을 채워 보자.",
      last: "안내 로봇의 마지막 질문에 답해 보자.",
      open: "문이 열렸습니다. 박람회 입장권을 확인해 보자.",
    },
    sign: "미래 직업 전시장",
    cardTitle: "별숲 미래 직업 박람회 입장권",
    cardCount: function (n, total) { return "조각 " + n + " / " + total; },
    sentence: [
      { t: "디지털 사회에서는 지식, 기술과 함께 " },
      { blank: 0 },
      { t: "과 아이디어가 더욱 중요해지고 있으며, 정보의 공유와 소통을 통한 협력적인 업무 처리와 인공지능을 포함한 디지털 기술과의 " },
      { blank: 1 },
      { t: "도 강조되고 있습니다." },
    ],
    words: ["창의성", "반복", "협업", "속도", "정확성", "경쟁"],
    // 빈칸 순서 고정: 첫째 창의성 · 둘째 협업
    blankAccept: [["창의성"], ["협업"]],
    blankShow: ["창의성", "협업"],
    wrongWord: "낱말이 튕겨 나왔습니다. 이 낱말은 지금 빈칸에 맞지 않습니다.",
    help2Blank: "사람만이 할 수 있는 능력과, 디지털 기술과 함께 일하는 방법을 찾아보자.",
    keeperSay: {
      blank: "조각 세 개를 다 모았구나. 입장권에 적힌 문장을 완성해 줘.",
      last: "마지막 질문이야. 나는 손님 데이터를 분석해서, 덜 붐비는 부스를 예측하고 안내했어. 나는 어느 단계일까?",
      open: "맞아, 나는 지능화된 안내 로봇이야. 어서 들어와!",
    },
    lastQ: {
      prompt: "안내 로봇이 하는 일은 어느 단계입니까?",
      choices: ["자동화", "지능화"],
      answer: 1,
      wrong: "안내 로봇은 데이터를 분석하고 예측해서 일했습니다. 다시 생각해 보자.",
    },
    // 문 그림 자리
    layout: {
      hole: { left: 78, top: 299, w: 246, h: 317, radius: 123 },
      frame: { left: 32, top: 189, w: 340 },
      sign: { left: 32, top: 190, w: 340, h: 76, size: 26 },
      keeper: { left: 150, top: 20, w: 104 },
      leafShift: 124,
    },
    // 박람회 입장권 + 뒷면
    pass: {
      title: "박람회 입장권",
      lab: "별숲 미래 직업 박람회",
      photo: false,
      classLine: function (g, k, n) { return g + "학년 " + k + "반 " + n + "번"; },
      back: {
        title: "입장권 뒷면 · 오늘의 새 직업",
        lines: [
          { b: "프롬프트 엔지니어", t: ": 대화를 통해 생성형 인공지능을 훈련시키는 직업" },
          { b: "가상 인간 개발 · 운영", t: ": 방송과 연예 분야에 등장한 가상 인간을 개발하고 운영하는 직업" },
        ],
      },
    },
    next: {
      title: "다음에 할 일",
      text: "내가 희망하는 직업이 10년 후 어떻게 바뀔지 예상해 보고, 그 직업에서 나만이 할 수 있는 능력을 써 보자.",
    },
  },

  // 정답 보기(교사)
  answers: {
    banner: "정답 보기 중입니다. 학생 화면에는 보이지 않습니다.",
    tag: "✓ 정답",
    openLocked: true,   // 잠긴 질문(만화 작업실)도 열어서 정답 표시
  },

  // 그림 주소 (assets/jobfair/ 안)
  assetBase: "assets/jobfair/",
  assets: {
    keeperDefault: "guide-default.png",
    keeperSurprise: "guide-surprise.png",
    keeperPraise: "guide-praise.png",
    piece: "ticket-piece.png",
    doorLab: "door-hall.jpg",
    doorPanel: "door-panel.png",
    doorFrame: "door-frame.png",
  },
  alt: {
    piece: "입장권 조각",
    keeperLobby: "안내 로봇",
    keeperDoor: "안내 로봇",
    keeperSurprise: "안내 로봇이 놀란 얼굴",
    keeperPraise: "안내 로봇이 웃으며 엄지를 세움",
    mover: "손님",
    doorView: "문 뒤 전시장. 요리 로봇, 드론 배송, 그림 그리는 태블릿 부스가 보인다.",
  },
};
