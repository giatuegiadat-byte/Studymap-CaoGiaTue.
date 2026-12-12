const assert = require("node:assert/strict");
const { test } = require("node:test");
const { questionBank, moRongNganHang } = require("../data/question-bank");

moRongNganHang();

function assertUniqueQuestions(questions, label) {
  const prompts = questions.map((item) => item.question.trim().toLocaleLowerCase("vi"));
  assert.equal(new Set(prompts).size, prompts.length, `${label} contains repeated question prompts`);
}

test("expanded math banks contain unique geometry practice for every grade", () => {
  for (const grade of ["6", "7", "8", "9"]) {
    const questions = questionBank[grade].toan;
    assert.ok(questions.length >= 58, `Grade ${grade} math bank is too small`);
    assertUniqueQuestions(questions, `Grade ${grade} math`);
    const geometryQuestions = questions.filter((item) =>
      /hình|tam giác|tứ giác|góc|đường tròn|thể tích|đa giác|lục giác|tiếp tuyến|thấu kính|thales|đồng dạng|pythagore|lượng giác/i
        .test(item.topic)
    );
    assert.ok(geometryQuestions.length >= 10, `Grade ${grade} math needs more geometry questions`);
  }
});

test("expanded natural science and English banks do not repeat question prompts", () => {
  for (const grade of ["6", "7", "8", "9"]) {
    const scienceQuestions = questionBank[grade].khtn;
    assert.ok(scienceQuestions.length >= 56, `Grade ${grade} science bank is too small`);
    assertUniqueQuestions(scienceQuestions, `Grade ${grade} science`);

    for (const skill of ["doc", "nghe", "noi"]) {
      const skillQuestions = questionBank[grade].anh.filter((item) => item.skill === skill);
      assert.equal(skillQuestions.length, 38, `Grade ${grade} English ${skill} bank has an unexpected size`);
      assertUniqueQuestions(skillQuestions, `Grade ${grade} English ${skill}`);
    }
  }
});

test("all generated multiple-choice questions keep a valid answer index", () => {
  for (const grade of ["6", "7", "8", "9"]) {
    for (const subject of ["toan", "khtn", "anh"]) {
      for (const question of questionBank[grade][subject]) {
        assert.equal(question.options.length, 4, `${grade} ${subject}: ${question.question}`);
        assert.ok(question.answer >= 0 && question.answer < question.options.length);
      }
    }
  }
});

test("expanding the question bank repeatedly does not add duplicate questions", () => {
  const counts = Object.fromEntries(
    ["6", "7", "8", "9"].map((grade) => [
      grade,
      ["toan", "khtn", "anh"].map((subject) => questionBank[grade][subject].length)
    ])
  );
  moRongNganHang();
  for (const grade of ["6", "7", "8", "9"]) {
    ["toan", "khtn", "anh"].forEach((subject, index) => {
      assert.equal(questionBank[grade][subject].length, counts[grade][index]);
    });
  }
});
