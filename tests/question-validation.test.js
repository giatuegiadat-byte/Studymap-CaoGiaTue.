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
    mode: "choice"
  };

  assert.match(verifyAnswerProof(proof).questionId, /^bank:[a-f0-9]{64}$/);
});

test("validates questions produced by the shared quiz generators", () => {
  const generatedQuestions = [
    questionData.moRongToan("8")[0],
    questionData.moRongThuThachToan("9")[0],
    questionData.moRongKHTN("6")[0],
    questionData.moRongKHTNBoMon("7", "hoa")[0],
    questionData.moRongThuThachKHTN("8", "ly")[0],
    questionData.moRongTiengAnh("doc")[0],
    questionData.moRongThuThachTiengAnh("9", "nghe")[0],
    questionData.moRongBoTroToan("6", "Chu vi hình chữ nhật")[0]
  ];
  for (const question of generatedQuestions) {
    assert.ok(verifyAnswerProof({
      source: "bank",
      question: question.question,
      options: question.options,
      answer: question.options[question.answer],
      mode: "choice"
    }), question.question);
  }
});

test("validates multi-part HSG answers on the server", () => {
  const question = questionData.moRongHSGToan("7")[0];
  assert.ok(verifyAnswerProof({
    source: "parts",
    question: question.question,
    answers: question.parts.map((part) => part.answer)
  }));
  assert.equal(verifyAnswerProof({
    source: "parts",
    question: question.question,
    answers: question.parts.map((part, index) => index ? part.answer : "đáp án sai")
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
  }), { questionId: "curriculum:6:toan:toan6-bai-1:t6-1-1" });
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
