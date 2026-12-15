import { describe, expect, it } from 'vitest';
import { calculateExamPerformance, resultPercentage, validateExamResults } from '@/lib/examResults';

const results = [
  { subjectId: 'administrativo', questionsTotal: 10, questionsCorrect: 8 },
  { subjectId: 'constitucional', questionsTotal: 10, questionsCorrect: 5 },
];

describe('exam performance', () => {
  it('calculates 80% for 8 correct answers out of 10', () => {
    expect(resultPercentage(8, 10)).toBe(80);
  });

  it('combines subject results into 13 correct answers out of 20 and 65%', () => {
    expect(calculateExamPerformance(results)).toEqual({
      questionsTotal: 20,
      questionsCorrect: 13,
      percentage: 65,
    });
  });

  it('rejects more correct answers than the total', () => {
    expect(() => validateExamResults([
      { subjectId: 'administrativo', questionsTotal: 10, questionsCorrect: 11 },
    ])).toThrow();
  });

  it('accepts valid per-subject results', () => {
    expect(() => validateExamResults(results)).not.toThrow();
  });
});
