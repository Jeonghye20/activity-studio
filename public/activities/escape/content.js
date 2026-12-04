/* =========================================================
   탈출 게임 — 내용 데이터 (교사가 글자만 고치는 곳)
   화면에 나오는 모든 글 · 그림 주소 · 배치 좌표를 여기 모읍니다.
   코드(escape.js)에는 화면 문구를 박지 않습니다.
   - 지시/안내 문장에서 [[ ]] 안은 보라 형광펜 강조입니다.
   - 좌표는 판 본문(1034×560) 왼쪽 위 기준 px. 명세 3-1과 같은 값입니다.
   - 세트를 더 만들 때는 window.ESCAPE_CONTENTS 에 세트 이름으로 추가합니다.
   ========================================================= */
window.ESCAPE_CONTENTS = window.ESCAPE_CONTENTS || {};

window.ESCAPE_CONTENTS.ailab = {
  // 세트 이름(저장 키 · 끼우는 주소 ?set= 과 같게)
  set: "ailab",
  lab: "별숲 AI 연구소",

  // 머리 줄
  header: {
    lobbyTitle: "별숲 AI 연구소 · 로비",
    pieceLabel: "출입 카드 조각",
    toLobby: "로비",
    fullscreen: "전체화면",
    fullscreenExit: "전체화면 끝내기",
    help: "도움말",
    helpInst: "지금 할 일",
    close: "닫기",
    // 좁게 끼웠을 때 안내 띠 (끼운 자리 880px 미만)
    narrowNotice: "전체화면으로 크게 풀어 보자.",
    narrowBtn: "전체화면으로 풀기",
    // 로비에서 조각 칸 옆에 붙는 글 (모은 조각 수)
    pieceCount: ["모은 조각 없음", "모은 조각 한 개", "모은 조각 두 개", "모은 조각 세 개"],
  },

  // 전시물 · 출입문 화면 이름 (머리 줄 · 로비 이름표)
  viewName: {
    kiosk: "도서 검색대",
    fans: "선풍기 진열대",
    car: "자율 주행 자동차",
    door: "출입문",
  },

  // 조각 칸 순서 (도서 검색대 · 선풍기 진열대 · 자율 주행 자동차)
  pieceOrder: ["kiosk", "fans", "car"],

  // 로비
  lobby: {
    sign: "별숲 AI 연구소",

    // 상태별 지킴이 말 (조각 수: 0 / 1~2 / 3)
    keeperSay: {
      none: "어서 와. 나는 출입문 지킴이야. 이 문은 인공지능을 아는 사람에게만 열려. 로비 전시물 세 개에 출입 카드 조각을 숨겨 뒀어.",
      some: "잘 찾았어. 남은 전시물도 살펴봐.",
      all: "조각 세 개를 다 모았구나. 이제 문 앞으로 와.",
    },

    // 상태별 지시 (아래 줄 왼쪽, 형광펜 한 군데)
    inst: {
      notAll: "전시물을 눌러 [[출입 카드 조각]]을 찾아보자.",
      all: "[[출입문]]을 눌러 카드를 끼워 보자.",
    },

    // 아래 줄 오른쪽 안내 · 잠긴 출입문 안내 (같은 글)
    doorLockedNote: "출입문은 조각 세 개를 모으면 열 수 있습니다.",

    // 조각을 찾은 전시물 이름표 뒤에 붙는 글
    foundSuffix: " · 조각 찾음",

    // 이름표 4개 (명세 3-1 표의 좌표)
    tags: [
      { key: "kiosk", left: 112, top: 206 },
      { key: "fans", left: 790, top: 400 },
      { key: "car", left: 432, top: 408 },
      { key: "door", left: 462, top: 306 },
    ],

    // 그림 배치 (본문 좌표)
    layout: {
      bg: { src: "bg-lobby.jpg", w: 1034, top: -72 },
      sign: { left: 404, top: 11, w: 227, h: 52 },
      keeper: { left: 442, top: 100, w: 152, h: 65 },
      bubble: { left: 722, top: 34, w: 296 },
    },
  },

  // ---------- 도서 검색대 (compare, 교과서 168쪽) ----------
  kiosk: {
    kind: "compare",
    inst: "손님 카드를 바꿔 가며 두 검색대에 [[같은 검색어]]를 넣어 보자.",
    cardTitle: "손님 카드",
    oftenLabel: "자주 산 분야",
    searchedTag: "✓ 검색해 봄",
    queryTitle: "검색어",
    query: "과학",
    queryHead: "검색어: 과학",
    searchBtn: "검색하기",
    // 손님 카드 두 장
    cards: [
      { name: "손님 하나", face: "guest-1.jpg", fields: "과학, 추리", color: "#a5d8ff" },
      { name: "손님 둘", face: "guest-2.jpg", fields: "요리, 여행", color: "#fff3bf" },
    ],
    // 검색대 두 대
    //  head · sub: 글 또는 function(카드). items: 목록, perCard 면 카드별 목록. accent 면 머리 글 진주황
    booths: [
      // 검색대 가: 손님이 바뀌어도 같은 3권
      { key: "ga", plate: "검색대 가", shop: "별숲 서점",
        head: "'과학'이 들어간 도서 3권",
        sub: "검색어가 들어간 도서 목록입니다.",
        items: ["과학 실험 100가지", "생활 속 과학", "과학의 역사"] },
      // 검색대 나: 손님마다 다른 2권
      { key: "na", plate: "검색대 나", shop: "숲속 서점", accent: true, perCard: true,
        head: function (card) { return card.name + " 님께 추천하는 도서입니다."; },
        sub: function (card) { return "선호 분야: " + card.fields; },
        items: [
          ["과학 수사 이야기", "별과 우주의 과학"], // 손님 하나
          ["요리 속 과학", "과학 여행 안내서"],     // 손님 둘
        ] },
    ],
    beforeSearch: ["검색하기를 누르면", "결과가 나옵니다."],
    // 아래 질문
    locked: function (remain) { return "손님 카드 두 장으로 모두 검색하면 질문이 열립니다. 남은 카드: " + remain; },
    remainWords: ["", "한 장", "두 장"], // index = 남은 카드 수
    q1: {
      prompt: "인공지능 소프트웨어를 쓰는 검색대는 어느 쪽입니까?",
      choices: ["검색대 가", "검색대 나"],
      answer: 1,
      wrong: "손님 카드를 바꿨을 때 결과가 달라진 검색대를 다시 살펴보자.",
      help2: "검색대 나는 손님에 따라 다른 도서를 추천했습니다.",
    },
    q2: {
      prompt: "그렇게 고른 까닭을 골라 보자.",
      choices: ["입력이 같아도 다른 결과를 보여 주기도 합니다.", "입력이 같다면 출력 결과는 항상 같습니다."],
      answer: 0,
      wrong: "검색어는 같았습니다. 두 손님이 받은 결과를 견주어 보자.",
      help2: "검색대 나는 손님에 따라 다른 도서를 추천했습니다.",
    },
    foundMsg: "✓ 검색대 서랍에서 출입 카드 조각을 찾았습니다.",
  },

  // ---------- 선풍기 진열대 (pick, 교과서 169쪽) ----------
  fans: {
    kind: "pick",
    inst: "[[인공지능 기능]]이 있는 선풍기만 켜서, 그 바람으로 덮개를 날려 보자.",
    switchOff: "전원 꺼짐",
    switchOn: "전원 켜짐",
    sendBtn: "바람 보내기",
    onCount: function (n) { return "켠 선풍기 " + n + "대"; },
    qMark: "?",
    // 선풍기 6종 (N 고정, 색·소품·인공지능 여부가 묶임). ai = 켜야 맞는 카드
    // 그림은 fan-body-N · fan-blade-N (body · blade 로 바꿀 수 있고, 그림 한 장이면 img)
    // color = 기능 이름표 바탕(그 선풍기의 연한 색). 글자·테두리는 #172036.
    units: [
      { n: 0, label: "버튼", card: "버튼을 누를 때마다 미풍, 약풍, 강풍, 끄기의 순서로 작동한다.", color: "#74c0fc", prop: "prop-0.png", ai: false },
      { n: 1, label: "온도 센서", card: "센서로 온도를 감지하고 사용자가 설정한 온도에 맞게 작동한다.", color: "#ffa94d", prop: "prop-1.png", ai: false },
      { n: 2, label: "리모컨", card: "리모컨의 전원을 누르면 선풍기가 작동한다.", color: "#8ce99a", prop: "prop-2.png", ai: false },
      { n: 3, label: "음성 인식", card: "음성으로 바람의 세기나 작동 시간을 조절할 수 있다.", color: "#e599f7", prop: "prop-3.png", ai: true },
      { n: 4, label: "사용자 인식", card: "특정 사용자를 인식하고 그 사람이 선호하는 바람 세기와 방향으로 작동한다.", color: "#ffa8a8", prop: "prop-4.png", ai: true },
      { n: 5, label: "사용 기록 학습", card: "사용자가 선풍기를 쓴 기록을 학습하여 자주 쓰는 시간에 스스로 작동한다.", color: "#ffe066", prop: "prop-5-record.svg", ai: true },
    ],
    cover: {
      start: "덮개 아래에 출입 카드 조각이 있습니다. 인공지능 선풍기 세 대가 함께 불어야 덮개가 날아갑니다.",
      wrong: "덮개가 꿈쩍하지 않습니다. 미리 정한 명령과 규칙만 따르는 선풍기를 찾아보자.",
      help2: "도움말: 온도 센서 선풍기는 입력된 명령만 수행합니다. 스스로 학습하거나 판단하지 않습니다.",
      done: "인공지능 선풍기 세 대의 바람이 덮개를 날렸습니다. 출입 카드 조각을 찾았습니다.",
    },
  },

  // ---------- 자율 주행 자동차 (sequence, 교과서 166~167쪽) ----------
  car: {
    kind: "sequence",
    inst: "자동차가 멈춘 곳마다 알맞은 [[특성 이름표]]를 계기판에 끼워 보자.",
    sceneChip: "지금 장면",
    arriveChip: "도착",
    guide: "이름표를 눌러 빛나는 칸에 끼웁니다.",
    wrong: "이름표가 튕겨 나왔습니다. 이 장면에서 자동차가 하는 일을 다시 살펴보자.",
    slotHere: "여기에 끼우기",
    // 이름표 줄 보이는 순서
    labelOrder: ["예측", "학습", "자율성", "상황 인식 및 이해", "최적화"],
    // 장면 다섯 개 (순서 고정)
    scenes: [
      // lines = 그 장면에서만 보이는 장식 선(SVG, 장면 992×270 좌표)
      { carX: 20, text: "자동차가 카메라, 라이다, 레이더로 신호등과 차선, 보행자를 구분합니다.", answer: "상황 인식 및 이해", hl: "구분합니다",
        // 자동차 지붕 센서 → 학생 · 신호등 (주황 점선 두 줄)
        lines: '<g class="es-line-grp">'
          + '<path d="M96 150 L281 120" stroke="#e8890c" stroke-width="2.4" stroke-dasharray="6 5" fill="none" stroke-linecap="round"/>'
          + '<path d="M96 150 L346 118" stroke="#e8890c" stroke-width="2.4" stroke-dasharray="6 5" fill="none" stroke-linecap="round"/>'
          + '</g>' },
      { carX: 170, text: "자동차가 많은 양의 주행 데이터를 바탕으로 더 안전하고 정확하게 주행합니다.", answer: "학습", hl: "주행 데이터를 바탕으로",
        // 데이터 장치 → 자동차 쪽으로 내려오는 한 줄
        lines: '<g class="es-line-grp">'
          + '<path d="M430 166 Q362 198 300 208" stroke="#e8890c" stroke-width="2.4" stroke-dasharray="6 5" fill="none" stroke-linecap="round"/>'
          + '</g>' },
      { carX: 340, text: "자동차가 여러 변수를 따져 가장 빠른 길을 찾습니다.", answer: "최적화", hl: "가장 빠른 길",
        // 큰길 → 샛길 입구로 휘어 드는 노란 굽은 화살표
        lines: '<g class="es-line-grp">'
          + '<path d="M498 200 Q566 152 616 122" stroke="#ffd43b" stroke-width="6" fill="none" stroke-linecap="round"/>'
          + '<path d="M616 122 l-17 1 7 15 z" fill="#ffd43b"/>'
          + '</g>' },
      { carX: 520, text: "자동차가 옆 차와 사람의 행동을 내다보고 미리 속도를 줄입니다.", answer: "예측", hl: "내다보고",
        marks: [{ cls: "es-sc-excl", text: "!" }] },  // 아이 위 빨간 "!"
      { carX: 640, text: "자동차가 운전자의 개입 없이 앞차와 간격을 지키며 달립니다.", answer: "자율성", hl: "운전자의 개입 없이" },
    ],
    arriveX: 720,
    arriveText: "자동차가 도착했습니다. 트렁크에서 출입 카드 조각을 찾았습니다.",
    // 도로 장면 배치 (장면 992×270 기준)
    scene: {
      overlays: [
        { src: "bg-road.jpg", left: 0, top: 0, w: 992, h: 270 },
        { src: "road-branch.png", left: 548, top: 86, w: 150, h: 85 },
        { src: "person-student.png", left: 262, top: 96, w: 38, h: 72 },
        { src: "prop-light.png", left: 330, top: 62, w: 33, h: 104 },
        { src: "prop-data.png", left: 408, top: 72, w: 54, h: 92 },
        { src: "prop-sign.png", left: 486, top: 70, w: 86, h: 96 },
        { src: "person-child.png", left: 716, top: 102, w: 63, h: 66 },
        { src: "car-blue.png", left: 872, top: 174, w: 104, h: 52 },
      ],
      // 움직이는 그림 (오른쪽을 향함)
      mover: "car-orange.png",
      car: { top: 146, w: 132, h: 80 },
      // 화면 따라가기: 장면을 zoom 배로 키우고 움직이는 그림을 따라감
      zoom: 1.4, camMin: -402, camLead: 200,
      // 늘 보이는 장식 선: 오른쪽 끝 남색 도착 기둥
      lines: '<rect x="972" y="118" width="20" height="134" rx="4" fill="#172036"/>',
      // 그림 위 글자 (자리는 escape.css)
      labels: [
        { cls: "es-sc-tag es-sc-data", text: "주행 데이터" },
        { cls: "es-sc-sign", text: "빠른 길" },
      ],
    },
  },

  // ---------- 출입문 (공통 틀의 마지막 문, 교과서 165쪽) ----------
  door: {
    inst: "낱말을 눌러 [[빈칸]]을 채워 보자.",
    // 도움말 창 '지금 할 일' (단계에 맞게)
    helpInst: {
      blank: "낱말을 눌러 빈칸을 채워 보자.",
      last: "지킴이의 마지막 질문에 답해 보자.",
      open: "문이 열렸습니다. 일일 연구원증을 확인해 보자.",
    },
    cardTitle: "별숲 AI 연구소 출입 카드",
    // 카드 문장 (빈칸 3개)
    sentence: [
      { t: "인공지능이란 인간이 하는 " },
      { blank: 0 },
      { t: ", " },
      { blank: 1 },
      { t: " 등의 지능적 기능을 컴퓨팅 시스템이 수행할 수 있도록 하는 " },
      { blank: 2 },
      { t: "입니다." },
    ],
    // 낱말(이 순서). 맞게 넣은 낱말은 사라진다
    words: ["인식", "하드웨어", "판단", "계산", "소프트웨어", "저장"],
    // 빈칸별 정답: 0·1은 인식/판단 아무 순서, 2는 소프트웨어
    blankAccept: [["인식", "판단"], ["인식", "판단"], ["소프트웨어"]],
    wrongWord: "낱말이 튕겨 나왔습니다. 이 낱말은 지금 빈칸에 맞지 않습니다.",
    help2Blank: "인식과 판단은 사람이 하는 지능적 기능입니다. 인공지능은 기계 장치가 아니라 프로그램입니다.",
    keeperSay: {
      blank: "조각 세 개를 다 모았구나. 카드에 적힌 문장을 완성해 줘.",
      last: "마지막 질문이야. 나는 방금 네 카드를 알아보고, 문을 열지 판단했어. 그럼 나는 인공지능일까?",
      open: "맞아, 나도 인공지능이야. 어서 들어와!",
    },
    lastQ: {
      prompt: "지킴이는 인공지능입니까?",
      choices: ["인공지능이다", "인공지능이 아니다"],
      answer: 0,
      wrong: "지킴이는 카드를 인식하고, 문을 열지 판단했습니다. 다시 생각해 보자.",
    },
    // 일일 연구원증
    pass: {
      title: "일일 연구원증",
      lab: "별숲 AI 연구소",
      classLine: function (g, k, n) { return g + "학년 " + k + "반 " + n + "번"; },
    },
    // 다음에 할 일 (채점 안 함, 안내 글만)
    next: {
      title: "다음에 할 일",
      text: "안경, 우산, 헤드폰에 인공지능을 넣으면 어떤 기능이 생길지 써 보자.",
    },
  },

  // 정답 보기(교사)
  answers: {
    banner: "정답 보기 중입니다. 학생 화면에는 보이지 않습니다.",
    tag: "✓ 정답",
  },

  // 그림 주소 (assets/ 안)
  assetBase: "assets/",
  assets: {
    keeperDefault: "keeper-default.png",
    keeperSurprise: "keeper-surprise.png",
    keeperPraise: "keeper-praise.png",
  },
};
