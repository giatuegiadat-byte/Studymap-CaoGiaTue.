const assert = require("node:assert/strict");
const { test } = require("node:test");
const questionData = require("../data/question-bank");
const { questionBank } = questionData;
const { verifyAnswerProof } = require("../api/question-validation");

test("validates a reordered question against the server-owned answer bank", () => {
  const question = questionBank["6"].toan[0];
  const options = [...question.options].reverse();
  const proof = {
    source: "bank",
    question: question.question,
    options,
    answer: question.options[question.answer],
    mode: "choice",
    grade: "6"
  };

  assert.match(verifyAnswerProof(proof).questionId, /^bank:[a-f0-9]{64}$/);
  assert.equal(verifyAnswerProof(proof).grade, "6");
});

test("validates questions produced by the shared quiz generators", () => {
  const generatedQuestions = [
    [questionData.moRongToan("8")[0], "8"],
    [questionData.moRongThuThachToan("9")[0], "9"],
    [questionData.moRongKHTN("6")[0], "6"],
    [questionData.moRongKHTNBoMon("7", "hoa")[0], "7"],
    [questionData.moRongThuThachKHTN("8", "ly")[0], "8"],
    [questionData.moRongTiengAnh("doc")[0], "6"],
    [questionData.moRongThuThachTiengAnh("9", "nghe")[0], "9"],
    [questionData.moRongBoTroToan("6", "Chu vi hình chữ nhật")[0], "6"]
  ];
  for (const [question, grade] of generatedQuestions) {
    const verified = verifyAnswerProof({
      source: "bank",
      question: question.question,
      options: question.options,
      answer: question.options[question.answer],
      mode: "choice",
      grade
    });
    assert.ok(verified, question.question);
    assert.equal(verified.grade, grade);
  }
});

test("validates multi-part HSG answers on the server", () => {
  const question = questionData.moRongHSGToan("7")[0];
  assert.ok(verifyAnswerProof({
    source: "parts",
    question: question.question,
    answers: question.parts.map((part) => part.answer),
    grade: "7"
  }));
  assert.equal(verifyAnswerProof({
    source: "parts",
    question: question.question,
    answers: question.parts.map((part, index) => index ? part.answer : "đáp án sai"),
    grade: "7"
  }), null);
});

test("rejects a client-claimed correct answer that disagrees with the canonical bank", () => {
  const question = questionBank["6"].toan[0];
  const proof = {
    source: "bank",
    question: question.question,
    options: question.options,
    answer: question.options[(question.answer + 1) % question.options.length],
    mode: "choice"
  };

  assert.equal(verifyAnswerProof(proof), null);
});

test("validates curriculum answers by canonical exercise id", () => {
  assert.deepEqual(verifyAnswerProof({
    source: "curriculum",
    questionId: "t6-1-1",
    answer: "2 ∈ A"
  }), { questionId: "curriculum:6:toan:toan6-bai-1:t6-1-1", grade: "6" });
});

test("uses the grade attached to the canonical question, not an unrelated profile grade", () => {
  const question = questionBank["6"].toan[0];
  const verified = verifyAnswerProof({
    source: "bank",
    question: question.question,
    options: question.options,
    answer: question.options[question.answer],
    mode: "choice",
    grade: "8"
  });

  assert.equal(verified.grade, "6");
});

test("rejects unknown questions, malformed options, and forged curriculum ids", () => {
  assert.equal(verifyAnswerProof({
    source: "bank",
    question: "client invented question",
    options: ["a", "b", "c", "d"],
    answer: "a",
    mode: "choice"
  }), null);
  assert.equal(verifyAnswerProof({
    source: "bank",
    question: "x",
    options: ["a", "b"],
    answer: "a",
    mode: "choice"
  }), null);
  assert.equal(verifyAnswerProof({
    source: "curriculum",
    questionId: "client-invented-id",
    answer: "correct"
  }), null);
});
