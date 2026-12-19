/* =========================================================
   예상 → 실행 → 비교 스튜디오 — 내용 데이터 (교사가 글자·값만 고치는 곳)
   화면에 나오는 모든 글·값을 여기 모읍니다. 코드(predict.js)에는 글을 박지 않습니다.
   - 주소 끝 ?set=pattern 으로 세트를 고릅니다(없으면 pattern).
   - 로봇 말에서 [[ ]] 안은 보라 형광펜 강조입니다.
   - 계산기·입장료 활동지가 이 '예상 → 실행 → 비교' 틀을 다시 씁니다.
   ========================================================= */
window.PREDICT_CONTENTS = {
  pattern: {
    title: "반복 안의 반복, 어떤 문양일까?",

    // 블록 글 조각 (엔트리 표기 그대로)
    blk: {
      drawStart: "그리기 시작하기",
      drawStop: "그리기 멈추기",
      repeat: "번 반복하기",
      moveA: "이동 방향으로", moveB: "만큼 움직이기",
      turnA: "이동 방향을", turnB: "만큼 회전하기",
      deg: "°",
      divide: "360 /",
      valSide: "변의 개수 값", valLen: "변의 길이 값", valTurn: "회전 횟수 값",
    },

    ui: {
      predictTag: "예상",
      varSide: "변의 개수", varLen: "변의 길이", varTurn: "회전 횟수",
      outerLabel: "바깥", innerLabel: "안",
      drawn: (n) => `그린 선 ${n}`,
      stepBtn: "한 줄씩 그리기",
      runBtn: "끝까지 실행하기", rerunBtn: "다시 실행하기", lockRun: "예상을 먼저 골라 보자",
      mine: "내 예상", resultLabel: "실행 결과",
      nextBtn: "다음 문양",
      lockResult: "실행 결과를 확인하면 열립니다",
      lockExplain: "설명을 쓰면 활동이 끝납니다",
      doneMsg: "활동을 마쳤습니다",
      progress: (n) => `확인한 문양 ${n} / 3`,
      answerTag: "✓ 정답",
    },

    robot: {
      intro: "두 반복 블록의 값을 읽고 [[결과를 예상]]해 보세요.",
      afterPredict: "이제 [[실행]]해서 예상과 비교해 보세요.",
      stepping: "노란 테두리가 지금 실행한 블록입니다. [[안쪽 반복이 다 돌아야]] 바깥쪽 반복이 다음으로 넘어갑니다.",
      right: "예상이 [[맞았습니다.]]",
      wrong: "예상과 [[다릅니다.]]",
      wrong3: "문양이 서로 다릅니다. [[안쪽 반복이 어떤 도형]]을 그렸는지 보고 값을 다시 골라 보세요.",
    },

    explain: {
      prompt: "안쪽 반복과 바깥쪽 반복이 하는 일을 나누어 설명해 보자.",
      example: "안쪽 반복은 다각형 하나를 그리고, 바깥쪽 반복은 그 다각형을 돌려 가며 여러 번 그립니다.",
    },

    // 4단계: 정리하기 (마지막 단계)
    summary: {
      tab: "4. 정리하기",
      goBtn: "정리하러 가기",
      lockTab: "3번을 마치면 열립니다",
      q: "세 문양을 떠올리며, 안쪽 반복과 바깥쪽 반복이 하는 일을 나누어 설명해 보자.",
      cards: [
        { inner: 4, outer: 6, side: 30, cap: "1. 안쪽 4번 · 바깥 6번" },
        { inner: 4, outer: 10, side: 30, cap: "2. 안쪽 4번 · 바깥 10번" },
        { inner: 3, outer: 8, side: 30, cap: "3. 안쪽 3번 · 바깥 8번" },
      ],
      guide: "안쪽 반복과 바깥쪽 반복이 하는 일을 적어 보세요.",
    },

    answersBanner: "정답 보기 중입니다. 학생 화면에는 보이지 않습니다.",

    problems: [
      {
        tab: "1. 선은 몇 개일까", variableBlock: false,
        innerN: 4, outerN: 6, side: 145, moveVal: 100, innerRot: 90, outerRot: 60, stepMs: 150,
        startHat: "시작하기 버튼을 클릭했을 때",
        question: "연필이 그리는 선은 모두 몇 개일까요?",
        choices: [{ t: "6개" }, { t: "10개" }, { t: "24개" }], answer: 2,
        result: "24개",
        explain: "바깥쪽 반복이 한 번 도는 동안 안쪽 반복은 네 번 돕니다. 그래서 6 × 4 = 24개입니다.",
      },
      {
        tab: "2. 어떤 문양일까", variableBlock: true,
        innerN: 4, outerN: 10, side: 145, moveVal: 50, innerRot: 90, outerRot: 36, stepMs: 90,
        startHat: "오브젝트를 클릭했을 때",
        question: "프로그램을 실행하면 연필은 어떤 문양을 그릴까요?",
        shapeChoices: [
          { inner: 10, outer: 4, side: 24, label: "첫째 문양" },
          { inner: 4, outer: 10, side: 30, label: "둘째 문양" },
          { inner: 4, outer: 4, side: 30, label: "셋째 문양" },
        ], answer: 1,
        result: "둘째 문양",
        explain: "안쪽 반복이 사각형 하나를 그리고, 바깥쪽 반복이 사각형을 돌려 가며 10번 그립니다.",
      },
      {
        tab: "3. 값은 얼마일까", variableBlock: true, pick: true,
        side: 82, moveVal: 50, stepMs: 120,
        startHat: "오브젝트를 클릭했을 때",
        question: "연필이 도화지의 흐린 문양과 같은 문양을 그리려면, 두 변수에 어떤 값을 넣어야 할까요?",
        target: { inner: 3, outer: 8 },
        valueChoices: [
          { inner: 8, outer: 3, t: "변의 개수 8, 회전 횟수 3" },
          { inner: 3, outer: 3, t: "변의 개수 3, 회전 횟수 3" },
          { inner: 3, outer: 8, t: "변의 개수 3, 회전 횟수 8" },
        ], answer: 2,
        resultSame: "흐린 문양과 같음", resultDiff: "흐린 문양과 다름",
        explain: "안쪽 반복이 삼각형을 그리고, 바깥쪽 반복이 삼각형을 8번 돌려 그립니다.",
      },
    ],
  },
};
