/* =========================================================
   AI 실험실 — 세트 내용 (글·소리 데이터·정답)
   화면에 나오는 모든 글은 여기에서만 읽는다. 로직은 ailab.js.
   다음 활동지(팔 동작·영화 후기)는 AILAB_CONTENTS 에 세트만 더한다.
   ========================================================= */
window.AILAB_CONTENTS = window.AILAB_CONTENTS || {};

window.AILAB_CONTENTS.laugh = {
  title: "박수도 웃음으로 세는 웃음 계수기",
  labelTag: "소리 실험실",
  stages: ["데이터 수집", "모델 생성 및 평가", "다시 실험하기"],
  answersBanner: "정답 보기 중입니다. 학생 화면에는 보이지 않습니다.",

  // 클래스(레이블). ink 는 머리 글자색.
  classes: [
    { key: "laugh", name: "웃음",      color: "#e6a700", ink: "#1d2433" },
    { key: "angry", name: "화남",      color: "#c2255c", ink: "#ffffff" },
    { key: "cry",   name: "울음",      color: "#1971c2", ink: "#ffffff" },
    { key: "noise", name: "생활 소음", color: "#495057", ink: "#ffffff" },
  ],

  // 소리 종류(이름에서 끝 숫자를 뺀 것) → 스티커 파일 이름
  stickers: {
    "웃음소리": "sticker-laugh",
    "화난 목소리": "sticker-angry",
    "울음소리": "sticker-cry",
    "박수 소리": "sticker-clap",
    "문 닫는 소리": "sticker-door",
    "자동차 소리": "sticker-door",
    "설거지 소리": "sticker-door",
    "초인종 소리": "sticker-door",
  },

  // 미리 들어 있는 소리 데이터 (클래스별 3개)
  preloaded: {
    laugh: ["웃음소리 1", "웃음소리 2", "웃음소리 3"],
    angry: ["화난 목소리 1", "화난 목소리 2", "화난 목소리 3"],
    cry:   ["울음소리 1", "울음소리 2", "울음소리 3"],
    noise: ["문 닫는 소리", "자동차 소리", "설거지 소리"],
  },

  // 학생이 담을 소리 데이터 (섞지 않은 순서). answer = 알맞은 클래스
  queue: [
    { name: "웃음소리 4",   kind: "웃음소리",   answer: "laugh" },
    { name: "박수 소리 1",  kind: "박수 소리",  answer: "noise" },
    { name: "화난 목소리 4", kind: "화난 목소리", answer: "angry" },
    { name: "울음소리 4",   kind: "울음소리",   answer: "cry" },
    { name: "박수 소리 2",  kind: "박수 소리",  answer: "noise" },
    { name: "웃음소리 5",   kind: "웃음소리",   answer: "laugh" },
    { name: "울음소리 5",   kind: "울음소리",   answer: "cry" },
    { name: "화난 목소리 5", kind: "화난 목소리", answer: "angry" },
  ],

  // 테스트 데이터 다섯 개 (정답). 평가 규칙은 ailab.js 참고
  tests: [
    { name: "웃음소리 6",   kind: "웃음소리",   answer: "laugh" },
    { name: "박수 소리 3",  kind: "박수 소리",  answer: "noise" },
    { name: "화난 목소리 6", kind: "화난 목소리", answer: "angry" },
    { name: "울음소리 6",   kind: "울음소리",   answer: "cry" },
    { name: "초인종 소리",  kind: "초인종 소리", answer: "noise" },
  ],

  // 다시 실험: '웃음'으로 옮길 박수 소리
  moveCards: ["박수 소리 1", "박수 소리 2"],
  moveTo: "laugh",

  // 지시 한 줄 (한 군데만 [[ ]] 보라 형광펜)
  instr: {
    collect:  "지금 담을 소리 데이터를 [[알맞은 클래스]]에 담아 보자.",
    allPlaced: "[[모델 학습하기]] 버튼을 눌러 모델을 학습시켜 보자.",
    wrong:    "잘못 담은 [[훈련 데이터]]를 눌러 다시 꺼내 보자.",
    allRight: "다시 실험하기 전에 결과를 [[예상]]해 보자.",
    predicted: "버튼을 눌러 [[예상]]을 확인해 보자.",
    redone:   "레이블을 바꾼 뒤의 [[평가 결과]]를 살펴보자.",
  },

  // 연구원의 말 (face: default / surprise / praise)
  researcher: {
    intro:        { face: "default",  say: "소리 분류 모델을 가르칠 훈련 데이터를 모으고 있어. 남은 소리 데이터를 알맞은 클래스에 담아 줘." },
    placed:       { face: "default",  say: "담았어. 다음 소리 데이터도 알맞은 클래스에 담아 줘." },
    allPlaced:    { face: "default",  say: "모두 담았어. 이제 모델을 학습시켜 보자." },
    pulled:       { face: "default",  say: "그 데이터를 다시 꺼냈어. 알맞은 클래스에 담아 줘." },
    evalWrong:    { face: "surprise", say: "틀리게 분류한 소리가 있어. 그 소리의 훈련 데이터를 어디에 담았는지 살펴보고, 눌러서 다시 꺼내 봐." },
    evalRight:    { face: "praise",   say: "테스트 데이터 다섯 개를 모두 바르게 분류했어. 실험을 하나 더 해 보자." },
    predictChose: { face: "default",  say: "좋아. 정말 그런지 실험으로 확인하자." },
    redoneRight:  { face: "praise",   say: "예상대로야. 박수 소리를 웃음으로 분류했어. 레이블 두 개만 바뀌어도 모델이 달라져." },
    redoneWrong:  { face: "surprise", say: "예상과 달랐어. 박수 소리를 웃음으로 분류했어. 레이블 두 개만 바뀌어도 모델이 달라져." },
  },

  ui: {
    researcherLabel: "연구원",
    nowTitle: "지금 담을 소리 데이터",
    remain: function (n) { return "남은 카드 " + n + "장"; },
    dropHere: "여기에 담기",
    trainTitle: "훈련 데이터",
    trainGuideCollect: "클래스 이름이나 '여기에 담기'를 누르면 지금 소리 데이터를 그 클래스에 담습니다.",
    trainGuideAll: "소리 데이터를 모두 담았습니다.",
    trainGuideRedone: "박수 소리 두 개를 '웃음' 클래스로 옮겼습니다.",
    countSuffix: "개",
    modelTitle: "소리 분류 모델",
    learnBtn: "모델 학습하기",
    learnedBtn: "학습을 완료했습니다",
    evalHead: "테스트 데이터 다섯 개로 평가한 결과",
    score: function (n) { return "5개 중 " + n + "개 맞음"; },
    firstLabel: "처음: ",
    evalWhy: "박수 소리를 '웃음'으로 가르쳤기 때문에, 모델이 박수 소리 3도 웃음으로 분류했습니다.",
    tableTest: "테스트 데이터",
    tableActual: "실제",
    tablePred: "모델의 예측",
    movedLegend: "주황색 테두리는 '웃음' 클래스로 옮긴 박수 소리입니다.",
    myPredict: "내 예상:",
    sameResult: "실제 결과와 같습니다",
    diffResult: "실제 결과와 다릅니다",
    chosenGuide: "예상을 골랐습니다. 버튼을 눌러 실험으로 확인해 봅시다.",
    classAnswerLabel: function (name) { return "알맞은 클래스: " + name; },
    ansTag: "✓ 정답",
    bottomRemain: function (n) { return "소리 데이터 " + n + "장이 남았습니다"; },
    bottomPlaced: "보라색 테두리는 내가 담은 소리 데이터입니다",
    bottomDone: "활동을 마쳤습니다",
    moveBtn: "박수 소리를 옮기고 다시 학습시키기",
  },

  predict: {
    tag: "예상",
    solve: "모델은 훈련 데이터에 붙인 레이블대로 학습합니다.",
    q: "박수 소리 두 개를 '웃음' 클래스로 옮기고 다시 학습시키면, 모델은 테스트 데이터의 박수 소리를 무엇으로 분류하겠습니까?",
    choices: [
      { t: "웃음으로 분류합니다.", ok: true,  ex: "모델은 훈련 데이터에 붙인 레이블대로 학습합니다. 아래 버튼을 눌러 확인해 보자." },
      { t: "생활 소음으로 분류합니다.", ok: false, ex: "다시 생각해 보자 · 훈련 데이터에서 박수 소리의 레이블이 무엇으로 바뀌는지 다시 살펴보자." },
      { t: "아무 클래스로도 분류하지 못합니다.", ok: false, ex: "다시 생각해 보자 · 분류 모델은 언제나 클래스 가운데 하나를 고릅니다." },
    ],
  },

  finish: {
    title: "실험을 마쳤습니다.",
    body1: "모델은 훈련 데이터로 학습합니다. 레이블을 잘못 붙인 데이터가 섞이면 모델도 잘못 분류합니다.",
    body2: "이제 엔트리에서 나만의 소리 분류 모델을 만들어 보자.",
    linkText: "엔트리 열기",
    linkUrl: "https://playentry.org",
    note: "이 화면은 모의 실험입니다. 실제 모델은 엔트리에서 학습시킵니다.",
  },

  heroImg: "assets/lab-scene.jpg",
  machineImg: "assets/sound-model.png",
};
