((root, factory) => {
  const grading = factory();
  if (typeof module === "object" && module.exports) module.exports = grading;
  else root.studyMapGrading = grading;
})(typeof window === "undefined" ? globalThis : window, () => {
  function normalize(value) {
    return String(value ?? "")
      .replace(/\\frac\s*{([^{}]+)}{([^{}]+)}/g, "$1/$2")
      .replace(/\\text\s*{([^{}]*)}/g, "$1")
      .replace(/\\sqrt\s*{([^{}]+)}/g, "sqrt($1)")
      .replace(/\\pi/g, "pi")
      .replace(/\\(?:times|cdot)/g, "*")
      .replace(/\\(?:,|;|:|!)/g, "")
      .replace(/{,}/g, ".")
      .replace(/(\d),(\d)/g, "$1.$2")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .replace(/[−–]/g, "-")
      .toLocaleLowerCase("vi")
      .replace(/[${}\s\\]/g, "")
      .replace(/[^a-z0-9.+*/^=-]/g, "");
  }

  function parseDecimal(value) {
    const match = value.match(/^([+-]?)(\d*)(?:\.(\d*))?$/);
    if (!match || (!match[2] && !match[3])) return null;
    const fraction = match[3] || "";
    const digits = `${match[2] || "0"}${fraction}`;
    const numerator = BigInt(digits) * (match[1] === "-" ? -1n : 1n);
    return { numerator, denominator: 10n ** BigInt(fraction.length) };
  }

  function parseRational(value) {
    const parts = value.split("/");
    if (parts.length > 2) return null;
    const numerator = parseDecimal(parts[0]);
    if (!numerator) return null;
    if (parts.length === 1) return numerator;

    const denominator = parseDecimal(parts[1]);
    if (!denominator || denominator.numerator === 0n) return null;
    return {
      numerator: numerator.numerator * denominator.denominator,
      denominator: numerator.denominator * denominator.numerator
    };
  }

  function numericAnswer(value) {
    const match = value.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d*)?|\.\d+))?)([a-z].*)?$/);
    if (!match) return null;
    const rational = parseRational(match[1]);
    return rational ? { ...rational, unit: match[2] || "" } : null;
  }

  function compare(studentAnswer, expectedAnswer) {
    const student = normalize(studentAnswer);
    const expected = normalize(expectedAnswer);
    if (student === expected) return true;

    const studentNumber = numericAnswer(student);
    const expectedNumber = numericAnswer(expected);
    if (!studentNumber || !expectedNumber) return false;
    if (studentNumber.unit && studentNumber.unit !== expectedNumber.unit) return false;

    return studentNumber.numerator * expectedNumber.denominator
      === expectedNumber.numerator * studentNumber.denominator;
  }

  return { normalize, compare };
});
