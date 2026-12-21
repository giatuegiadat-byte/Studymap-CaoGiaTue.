const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const questionData = require("../data/question-bank");
const grading = require("../answer-grading");

const DATA_DIRECTORY = path.join(__dirname, "..", "data");
let curriculumQuestions;
let allQuestions;

function loadCurriculumQuestions() {
  if (curriculumQuestions) return curriculumQuestions;

  const sandbox = {};
  sandbox.window = sandbox;
  const context = vm.createContext(sandbox);
  const dataFiles = fs.readdirSync(DATA_DIRECTORY)
    .filter((name) => /^(?:toan|khtn|tienganh|tinhoc)[6789]\.js$/.test(name))
    .sort();
  for (const name of ["catalog.js", ...dataFiles]) {
    const filename = path.join(DATA_DIRECTORY, name);
    vm.runInContext(fs.readFileSync(filename, "utf8"), context, {
      filename,
      timeout: 1_000
    });
  }

  const registered = sandbox.studyMapData?.grades;
  if (!registered) throw new Error("Không tải được ngân hàng bài tập dùng để xác minh đáp án.");

  const loadedQuestions = new Map();
  for (const [grade, subjects] of Object.entries(registered)) {
    for (const [subject, course] of Object.entries(subjects)) {
      for (const lesson of course.lessons || []) {
        for (const item of lesson.exercises || []) {
          if (!loadedQuestions.has(item.id)) loadedQuestions.set(item.id, []);
          loadedQuestions.get(item.id).push({
            id: item.id,
            grade,
            question: item.question,
            options: item.options,
            answer: item.answer,
            identity: `curriculum:${grade}:${subject}:${lesson.id}:${item.id}`
          });
        }
      }
    }
  }
  curriculumQuestions = loadedQuestions;
  return loadedQuestions;
}

function collectQuestions() {
  if (allQuestions) return allQuestions;
  const loadedQuestions = [];
  const questionBank = questionData.questionBank;
  questionData.moRongNganHang();
  const addQuestions = (grade, subject, questions) => {
    for (const [index, item] of (questions || []).entries()) {
      const hasChoiceAnswer = Array.isArray(item.options) && Number.isInteger(item.answer);
      const hasPartAnswers = item.loaiCauHoi === "tu-luan-nhieu-y" && Array.isArray(item.parts);
      if (hasChoiceAnswer || hasPartAnswers) {
        loadedQuestions.push({
          ...item,
          grade,
          identity: `bank:${grade}:${subject}:${index}`
        });
      }
    }
  };
  for (const [grade, subjects] of Object.entries(questionBank)) {
    for (const [subject, questions] of Object.entries(subjects)) {
      addQuestions(grade, subject, questions);
      if (subject === "toan") {
        addQuestions(grade, subject, questionData.moRongHSGToan(grade));
        addQuestions(grade, subject, questionData.moRongThuThachToan(grade));
        const topics = new Set([
          ...questions,
          ...questionData.moRongToan(grade),
          ...questionData.moRongThuThachToan(grade)
        ].map((item) => item.topic));
        for (const topic of topics) {
          addQuestions(grade, subject, questionData.moRongBoTroToan(grade, topic));
        }
      } else if (subject === "khtn") {
        for (const branch of ["ly", "hoa", "sinh"]) {
          addQuestions(grade, subject, questionData.moRongKHTNBoMon(grade, branch));
          addQuestions(grade, subject, questionData.moRongThuThachKHTN(grade, branch));
        }
      } else if (subject === "anh") {
        for (const skill of ["doc", "nghe", "noi"]) {
          addQuestions(grade, subject, questionData.moRongTiengAnh(skill));
          addQuestions(grade, subject, questionData.moRongThuThachTiengAnh(grade, skill));
        }
      }
    }
  }
  for (const questions of loadCurriculumQuestions().values()) {
    loadedQuestions.push(...questions);
  }
  allQuestions = loadedQuestions;
  return loadedQuestions;
}

function isShortString(value, maximum) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
}

function sameOptions(left, right) {
  if (!Array.isArray(left) || left.length !== 4
    || !left.every((item) => isShortString(item, 1_000))
    || !Array.isArray(right) || right.length !== 4) return false;
  const normalize = (items) => [...items].map((item) => item.trim()).sort();
  return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
}

function isCorrectAnswer(answer, expected, mode) {
  if (!isShortString(answer, 1_000) || !isShortString(expected, 1_000)) return false;
  if (mode === "text") return grading.compare(answer, expected);
  return answer.trim() === expected.trim();
}

function verifiedGrade(matches, requestedGrade) {
  const grades = [...new Set(matches.map((item) => String(item.grade)))];
  if (["6", "7", "8", "9"].includes(String(requestedGrade))
    && grades.includes(String(requestedGrade))) {
    return String(requestedGrade);
  }
  return grades.length === 1 ? grades[0] : "";
}

function verifyAnswerProof(proof) {
  if (!proof || typeof proof !== "object" || Array.isArray(proof)) return null;

  if (proof.source === "curriculum") {
    if (!isShortString(proof.questionId, 120) || !isShortString(proof.answer, 1_000)) return null;
    const matches = loadCurriculumQuestions().get(proof.questionId) || [];
    const valid = matches.filter((item) => Array.isArray(item.options)
      && Number.isInteger(item.answer)
      && isCorrectAnswer(proof.answer, item.options[item.answer], "choice"));
    if (!valid.length) return null;
    const identities = new Set(valid.map((item) => item.identity));
    if (identities.size !== 1) return null;
    return { questionId: valid[0].identity, grade: valid[0].grade };
  }

  if (proof.source === "parts") {
    if (!isShortString(proof.question, 2_000)
      || !Array.isArray(proof.answers)
      || proof.answers.length < 1
      || proof.answers.length > 10
      || !proof.answers.every((answer) => isShortString(answer, 1_000))) {
      return null;
    }
    const matches = collectQuestions().filter((item) =>
      item.question === proof.question
      && item.loaiCauHoi === "tu-luan-nhieu-y"
      && Array.isArray(item.parts)
      && item.parts.length === proof.answers.length
    );
    const valid = matches.filter((item) => item.parts.every((part, index) =>
      isShortString(part.answer, 1_000) && grading.compare(proof.answers[index], part.answer)
    ));
    if (!valid.length) return null;
    const grade = verifiedGrade(valid, proof.grade);
    if (!grade) return null;
    const identities = new Set(valid
      .filter((item) => String(item.grade) === grade)
      .map((item) => item.identity));
    if (identities.size !== 1) return null;
    return { questionId: [...identities][0], grade };
  }

  if (proof.source !== "bank"
    || !isShortString(proof.question, 2_000)
    || !isShortString(proof.answer, 1_000)
    || !["choice", "text"].includes(proof.mode)
    || !Array.isArray(proof.options)
    || proof.options.length !== 4
    || !proof.options.every((item) => isShortString(item, 1_000))) {
    return null;
  }

  const matches = collectQuestions().filter((item) =>
    item.question === proof.question && sameOptions(proof.options, item.options)
  );
  const validMatches = matches
    .filter((item) => Number.isInteger(item.answer) && item.options[item.answer] !== undefined);
  const validAnswers = new Set(validMatches.map((item) => item.options[item.answer].trim()));
  if (validAnswers.size !== 1) return null;

  const expected = [...validAnswers][0];
  if (!isCorrectAnswer(proof.answer, expected, proof.mode)) return null;
  const grade = verifiedGrade(validMatches, proof.grade);
  if (!grade) return null;
  const questionId = crypto.createHash("sha256")
    .update(JSON.stringify([
      proof.question,
      [...proof.options].map((item) => item.trim()).sort(),
      expected
    ]))
    .digest("hex");
  return {
    questionId: `bank:${questionId}`,
    grade
  };
}

module.exports = { verifyAnswerProof };
