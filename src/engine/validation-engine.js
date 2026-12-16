/**
 * KANJI QUEST — Answer Validation Engine (Game Engine Module 2)
 * Validates player answers strictly against normalized content entities.
 * Supports MCQ, multi-valid-answer Kanji Combination, readings, and ordered slots.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.ValidationEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  function validateMcq(question, selectedIndex) {
    const idx = Number(selectedIndex);
    const isValidChoice = Number.isInteger(idx) && idx >= 0 && idx < (question.options || []).length;
    const isCorrect = isValidChoice && idx === question.answerIndex;
    const expectedText = (question.options || [])[question.answerIndex] || '';
    const chosenText = isValidChoice ? question.options[idx] : '';

    let explanation = question.explanationVi || '';
    if (!explanation && question.type === 'kanji_reading') {
      const kindLabel = question.readingKind === 'onyomi' ? 'Onyomi' : 'Kunyomi';
      explanation = `${question.kanji}${question.hanViet ? ` (${question.hanViet})` : ''} — ${question.meaningVi}. ${kindLabel}: ${expectedText}.`;
    } else if (!explanation && (question.type === 'vocab_mcq' || question.type === 'vocab_cloze')) {
      explanation = `${question.word}（${question.kana}）: ${question.meaningVi}.${question.exampleJa ? ` VD: ${question.exampleJa}` : ''}`;
    }

    return {
      isCorrect,
      status: isCorrect ? 'correct' : 'wrong',
      entityId: question.entityId || question.id,
      chosen: chosenText,
      expected: expectedText,
      explanation
    };
  }

  /**
   * Validates Kanji Combination against the target compound AND checks the full verified
   * compound dictionary so accidental valid alternative compounds get helpful feedback.
   */
  function validateCombination(question, placedChars, verifiedCompounds = []) {
    const assembled = (Array.isArray(placedChars) ? placedChars : []).join('').trim();
    if (!assembled || assembled.length < question.slotCount) {
      return {
        isCorrect: false,
        status: 'incomplete',
        entityId: question.entityId,
        assembled,
        expected: question.targetWord,
        explanation: `Hãy đặt đủ ${question.slotCount} ô Kanji vào khay trước khi kiểm tra.`
      };
    }

    if (assembled === question.targetWord) {
      return {
        isCorrect: true,
        status: 'correct',
        entityId: question.entityId,
        assembled,
        expected: question.targetWord,
        kana: question.targetKana,
        hanViet: question.targetHanViet,
        meaningVi: question.promptVi,
        exampleJa: question.exampleJa,
        exampleVi: question.exampleVi,
        explanation: `Chính xác! ${question.targetWord}（${question.targetKana}）${question.targetHanViet ? ` [${question.targetHanViet}]` : ''} nghĩa là "${question.promptVi}".`
      };
    }

    const altMatch = (verifiedCompounds || []).find(c => c.word === assembled);
    if (altMatch) {
      return {
        isCorrect: false,
        status: 'valid_other_word',
        entityId: question.entityId,
        assembled,
        expected: question.targetWord,
        altMatch,
        explanation: `${assembled}（${altMatch.kana}）là từ có nghĩa "${altMatch.meaningVi}" — đúng tiếng Nhật nhưng chưa khớp nghĩa mục tiêu "${question.promptVi}". Hãy thử lại!`
      };
    }

    return {
      isCorrect: false,
      status: 'wrong',
      entityId: question.entityId,
      assembled,
      expected: question.targetWord,
      explanation: `Tổ hợp「${assembled}」chưa khớp từ mục tiêu "${question.promptVi}". Gợi ý: ${question.hintStep1}.`
    };
  }

  function validateSequence(expectedTokens, submittedTokens, explanationVi = '') {
    const exp = Array.isArray(expectedTokens) ? expectedTokens.map(String) : [];
    const sub = Array.isArray(submittedTokens) ? submittedTokens.map(String) : [];
    const isCorrect = exp.length === sub.length && exp.every((t, i) => t === sub[i]);
    return {
      isCorrect,
      status: isCorrect ? 'correct' : 'wrong',
      expected: exp.join(''),
      chosen: sub.join(''),
      explanation: explanationVi || (isCorrect ? 'Sắp xếp chính xác!' : `Thứ tự đúng: ${exp.join(' ')}`)
    };
  }

  return {
    validateMcq,
    validateCombination,
    validateSequence
  };
});
