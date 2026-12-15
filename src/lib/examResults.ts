import type { ExamSubjectResult } from '@/types/study';

export function resultPercentage(correct: number, total: number): number {
  return total > 0 ? (correct / total) * 100 : 0;
}

export function calculateExamPerformance(results: ExamSubjectResult[]) {
  const questionsTotal = results.reduce((sum, result) => sum + result.questionsTotal, 0);
  const questionsCorrect = results.reduce((sum, result) => sum + result.questionsCorrect, 0);
  return {
    questionsTotal,
    questionsCorrect,
    percentage: resultPercentage(questionsCorrect, questionsTotal),
  };
}

export function validateExamResults(results: ExamSubjectResult[]): void {
  const subjectIds = new Set<string>();
  for (const result of results) {
    if (!result.subjectId || subjectIds.has(result.subjectId)) {
      throw new Error('Cada matéria deve aparecer apenas uma vez.');
    }
    subjectIds.add(result.subjectId);
    if (!Number.isInteger(result.questionsTotal) || result.questionsTotal <= 0) {
      throw new Error('Informe um total de questões inteiro e maior que zero.');
    }
    if (
      !Number.isInteger(result.questionsCorrect) ||
      result.questionsCorrect < 0 ||
      result.questionsCorrect > result.questionsTotal
    ) {
      throw new Error('Os acertos devem estar entre zero e o total de questões.');
    }
  }
}

export function formatPercentage(value: number): string {
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}
