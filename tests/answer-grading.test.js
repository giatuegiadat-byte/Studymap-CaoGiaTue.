const test = require("node:test");
const assert = require("node:assert/strict");
const { compare } = require("../answer-grading.js");

test("accepts equivalent fractions and decimal forms", () => {
  assert.equal(compare("2/4", "1/2"), true);
  assert.equal(compare("0.5", "1/2"), true);
  assert.equal(compare("1,25", "5/4"), true);
  assert.equal(compare("-2/4", "-0.5"), true);
});

test("accepts equivalent numeric answers with the expected unit", () => {
  assert.equal(compare("1.5", "3/2 cm"), true);
  assert.equal(compare("3/2 cm", "1.5 cm"), true);
  assert.equal(compare("26 cm", "26 cm"), true);
});

test("does not accept unequal values, zero denominators, or mismatched units", () => {
  assert.equal(compare("1/3", "1/2"), false);
  assert.equal(compare("1/0", "1"), false);
  assert.equal(compare("100 cm", "1 m"), false);
  assert.equal(compare("2 kg", "2"), false);
});

test("preserves normalized text and LaTeX comparisons", () => {
  assert.equal(compare("AL₂O₃", "Al₂O₃"), true);
  assert.equal(compare("\\frac{3}{4}", "3/4"), true);
  assert.equal(compare("đường thẳng", "Đường thẳng"), true);
});
