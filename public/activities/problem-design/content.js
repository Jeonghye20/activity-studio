/* =========================================================
   문제 설계 — 세트 내용 (글·놀이 기구·구간 값·정답)
   구간 값은 여기(segs)에만 둔다. 엔진이 greedy 로 계산하며
   코드에 거리·시간 숫자를 직접 쓰지 않는다.
   길 모양(bow)·팻말 위치(at)도 여기서 정한다.
   ========================================================= */
window.DESIGN_CONTENTS = window.DESIGN_CONTENTS || {};

window.DESIGN_CONTENTS.park = {
  title: "놀이공원 한 바퀴, 어떤 순서가 좋을까?",
  labelTag: "문제 설계",
  stages: ["내 순서", "상태 정하기", "알고리즘 ㉮", "알고리즘 ㉯", "고르기"],
  answersBanner: "정답 보기 중입니다. 학생 화면에는 보이지 않습니다.",

  // 보드판 640×440 위 칸 중심 좌표. gate 는 출발점, slot 은 상태 자리 순서
  mapW: 640, mapH: 440, btn: 92,
  sceneImg: "park-scene.jpg",
  spots: [
    { key: "gate",   name: "정문",     img: "spot-gate.png",   x: 103, y: 234, gate: true },
    { key: "wheel",  name: "회전목마", img: "spot-carousel.png", x: 227, y: 104, slot: 0 },
    { key: "bumper", name: "범퍼카",   img: "spot-bumper.png", x: 269, y: 341, slot: 1 },
    { key: "viking", name: "바이킹",   img: "spot-viking.png", x: 498, y: 326, slot: 2 },
    { key: "train",  name: "은하열차", img: "spot-train.png",  x: 533, y: 111, slot: 3 },
  ],
  // 상태 자리 순서: 회전목마 · 범퍼카 · 바이킹 · 은하열차 (0/1 네 자리)
  slotOrder: ["wheel", "bumper", "viking", "train"],

  // 길 10개. d=이동 거리(m), t=이동 시간(분)
  //   bow: 곡선 휨(+ 판 바깥쪽 / − 판 가운데쪽 / 0 직선). at: 팻말 위치(a 칸에서부터 비율)
  segs: [
    { a: "gate",   b: "wheel",  d: 150, t: 12, bow:  30, at: 0.50 },
    { a: "gate",   b: "bumper", d: 250, t: 3,  bow:  30, at: 0.50 },  // 범퍼카–정문 둘레
    { a: "gate",   b: "viking", d: 500, t: 11, bow:   0, at: 0.66 },
    { a: "gate",   b: "train",  d: 550, t: 13, bow:   0, at: 0.62 },
    { a: "wheel",  b: "bumper", d: 300, t: 4,  bow: -20, at: 0.42 },  // 가운데쪽
    { a: "wheel",  b: "viking", d: 450, t: 8,  bow:   0, at: 0.60 },
    { a: "wheel",  b: "train",  d: 350, t: 5,  bow:  30, at: 0.50 },  // 회전목마–은하열차 둘레
    { a: "bumper", b: "viking", d: 200, t: 7,  bow:  30, at: 0.50 },  // 바이킹–범퍼카 둘레
    { a: "bumper", b: "train",  d: 400, t: 14, bow:   0, at: 0.70 },
    { a: "viking", b: "train",  d: 250, t: 6,  bow:  24, at: 0.50 },  // 은하열차–바이킹 둘레
  ],

  // 규칙 판 이름 + 단계별 알고리즘 번호 줄(교과서 구조)
  rules: {
    mine:  { name: "내 순서" },
    algoA: { name: "알고리즘 ㉮" },
    algoB: { name: "알고리즘 ㉯" },
  },
  algoSteps: {
    mine: [
      "정문에서 출발한다.",
      "내가 정한 순서대로 놀이 기구로 이동한다.",
      "모든 놀이 기구를 이용했다면 종료한다.",
    ],
    algoA: [
      "정문에서 출발한다.",
      "이용하지 않은 놀이 기구를 확인한다.",
      "그중에서 현재 위치에서 이동 거리가 가장 가까운 놀이 기구로 이동한다.",
      "모든 놀이 기구를 이용했다면 종료하고, 그렇지 않다면 ②로 이동한다.",
    ],
    algoB: [
      "정문에서 출발한다.",
      "이용하지 않은 놀이 기구를 확인한다.",
      "그중에서 현재 위치에서 이동 시간이 가장 짧은 놀이 기구로 이동한다.",
      "모든 놀이 기구를 이용했다면 종료하고, 그렇지 않다면 ②로 이동한다.",
    ],
  },

  // 지시 한 줄 (한 군데만 [[ ]] 보라 형광펜)
  instr: {
    s1: "내가 정한 순서대로 [[놀이 기구 네 가지]]를 눌러 보자.",
    s2: "모든 놀이 기구를 이용한 [[목표 상태]]를 나타내 보자.",
    s3: "현재 위치에서 [[이동 거리가 가장 가까운]] 놀이 기구를 눌러 보자.",
    s4: "현재 위치에서 [[이동 시간이 가장 짧은]] 놀이 기구를 눌러 보자.",
    s5: "목적에 알맞은 [[알고리즘]]을 골라 보자.",
  },

  // 판 아래 범례 한 줄
  legend: {
    reach: "지금 갈 수 있는 길",
    past: "지나온 길",
    s1: "팻말: 이동 거리 · 이동 시간",
    s3: "팻말에서 굵은 글자: 이동 거리",
    s4: "팻말에서 굵은 글자: 이동 시간",
  },

  // 설계 도우미 안내 글 (기본). {d}{t}{spot}{n} 은 계산 값으로 채운다.
  guideDefault: {
    s1: "길마다 있는 팻말은 그 길의 이동 거리와 이동 시간입니다. 순서는 자유롭게 정합니다.",
    s2: "이용하지 않았으면 0, 이용했으면 1입니다.",
    s3: "노란 길의 팻말에서 이동 거리를 비교해 보자.",
    s4: "노란 길의 팻말에서 이동 시간을 비교해 보자. 가까워도 붐벼서 오래 걸리는 길이 있습니다.",
    s5: "내 순서와 두 알고리즘의 이동 거리 · 이동 시간을 비교해 보자.",
  },
  guide: {
    s1done: "내 순서를 설계 노트에 기록했습니다. 이제 알고리즘이 정한 순서와 비교해 보자.",
    s2wrong: "다시 생각해 보자 · 0은 아직 이용하지 않은 놀이 기구입니다.",
    s2right: "맞습니다. 목표 상태는 1111입니다.",
    s3wrong: "다시 생각해 보자 · {spot}까지는 {n} m입니다. 이동 거리가 더 가까운 놀이 기구가 있습니다.",
    s3step: "{spot}를 이용했습니다. 여기에서 다음 놀이 기구를 골라 보자.",
    s3done: "알고리즘 ㉮로 놀이 기구를 모두 이용했습니다. 이동 거리는 {d} m, 이동 시간은 {t}분입니다.",
    s4wrong: "다시 생각해 보자 · {spot}까지는 {n}분입니다. 이동 시간이 더 짧은 놀이 기구가 있습니다.",
    s4step: "{spot}를 이용했습니다. 여기에서 다음 놀이 기구를 골라 보자.",
    s4done: "알고리즘 ㉯로 놀이 기구를 모두 이용했습니다. 이동 거리는 {d} m, 이동 시간은 {t}분입니다.",
  },

  // 2단계
  problem: {
    sceneCaption: "놀이공원 정문에서 출발하여 놀이 기구 네 가지를 모두 이용하려고 합니다.",
    problemTitle: "문제 상황",
    methodTitle: "상태를 나타내는 방법",
    zero: "0 이용하지 않음",
    one: "1 이용함",
    initRow: "초기 상태",
    goalRow: "목표 상태",
    hintTap: "숫자를 누르면 0과 1이 바뀝니다.",
    confirmBtn: "목표 상태 확인하기",
    answerTag: "✓ 정답 1111",
  },

  // 도움말 (3·4단계, 2단계로 열림)
  help: {
    one: "노란 길의 팻말을 서로 비교해 보자.",
    two: "노란 길 가운데 숫자가 가장 작은 길을 골라 보자.",
    btnShow: "도움말 보기",
    btnMore: "도움말 하나 더",
    btnHide: "도움말 닫기",
  },

  // 설계 노트 (기록 내용·채워지는 시점은 그대로, 모양만 표 형태)
  note: {
    initial: "단계를 마칠 때마다 알아낸 것을 여기에 기록합니다.",
    orderHeader: "이용한 순서 · 이동 거리 · 이동 시간",
    nameProblem: "문제",
    nameMine: "내 순서",
    nameA: "알고리즘 ㉮",
    nameB: "알고리즘 ㉯",
    nameFound: "알아낸 것",
    problemInit: "초기 상태",
    problemGoal: "목표 상태",
    found: "목적에 따라 좋은 알고리즘이 달라집니다.",
  },

  // 5단계 비교 표
  compare: {
    title: "세 가지 방법 비교",
    corner: "구분",
    colMine: "내 순서", colA: "알고리즘 ㉮", colB: "알고리즘 ㉯",
    rowCriteria: "기준",
    rowDist: "이동 거리",
    rowTime: "이동 시간",
    critMine: "내가 정한 순서",
    critA: "이동 거리가 가장 가까운 순서",
    critB: "이동 시간이 가장 짧은 순서",
  },

  // 5단계 목적 카드
  purposes: [
    {
      key: "p1", n: "목적 1", answer: "A",
      text: "많이 걷지 않고 놀이 기구 네 가지를 모두 이용하려고 합니다.",
      right: "이동 거리가 {dA} m로 더 짧은 알고리즘 ㉮가 알맞습니다.",
      wrong: "다시 생각해 보자 · 알고리즘 ㉯는 {dB} m를 이동합니다. 이동 거리를 다시 비교해 보자.",
    },
    {
      key: "p2", n: "목적 2", answer: "B",
      text: "가장 짧은 시간 안에 놀이 기구 네 가지를 모두 이용하려고 합니다.",
      right: "이동 시간이 {tB}분으로 더 짧은 알고리즘 ㉯가 알맞습니다.",
      wrong: "다시 생각해 보자 · 알고리즘 ㉮는 {tA}분이 걸립니다. 이동 시간을 다시 비교해 보자.",
    },
  ],
  optionA: "알고리즘 ㉮",
  optionB: "알고리즘 ㉯",

  finish: {
    title: "설계를 마쳤습니다.",
    body: "같은 문제도 여러 가지 알고리즘으로 해결할 수 있습니다. 문제 상황과 목적에 따라 좋은 알고리즘을 선택해야 합니다.",
    writePrompt: "내가 놀이공원에 간다면 어떤 기준으로 순서를 정할지 써 보자.",
  },

  ui: {
    distUnit: "m", timeUnit: "분",
    distLabel: "이동 거리", timeLabel: "이동 시간",
    stateTitle: "현재 상태", stateChange: "상태 변화",
    orderTitle: "이용한 순서", orderEmpty: "놀이 기구를 누르면 여기에 순서가 보입니다.",
    nth: function (n) { return n + "번째"; },
    here: "현재 위치", ariaFrom: "현재 위치에서", used: "✓ 이용함", start: "출발",
    answerTag: "✓ 정답",
    answerOrder: "정답 순서: ",
    nextTag: "다음",
    cbInit: "초기 상태", cbGoal: "목표 상태",
    noteTitle: "설계 노트",
    noteCount: function (n) { return "기록 " + n + " / 5"; },
    stepDone: function (n) { return "마친 단계 " + n + " / 5"; },
    retryStep: "이 단계 다시 하기",
    nextStep: function (name) { return "다음 단계 · " + name; },
    lockStep: "이 단계를 마치면 다음으로 갈 수 있습니다.",
    doneMsg: "활동을 마쳤습니다",
    helpBtn: "도움말 보기",
  },

  heroImg: "assets/park-scene-wide.jpg",
};
