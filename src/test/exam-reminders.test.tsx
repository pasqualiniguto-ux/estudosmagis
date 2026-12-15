import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExamReminders from '@/components/ExamReminders';
import type { Exam, Subject } from '@/types/study';

const study = vi.hoisted(() => ({
  exams: [] as Exam[],
  addExam: vi.fn(async () => 'new-exam'),
  updateExam: vi.fn(async () => undefined),
  removeExam: vi.fn(),
  saveExamResults: vi.fn(async () => undefined),
}));

const subjects: Subject[] = [{
  id: 'subject-1', name: 'Direito Administrativo', category: 'specific', topics: [],
}];

vi.mock('@/contexts/StudyContext', () => ({
  useStudy: () => ({
    subjects,
    exams: study.exams,
    addExam: study.addExam,
    updateExam: study.updateExam,
    removeExam: study.removeExam,
    saveExamResults: study.saveExamResults,
  }),
}));

describe('Provas', () => {
  beforeEach(() => {
    study.exams = [];
    study.addExam.mockClear();
    study.updateExam.mockClear();
    study.saveExamResults.mockClear();
  });

  it('registers 8 correct answers out of 10 for a subject', async () => {
    render(<ExamReminders />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Desempenho' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Desempenho' }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar desempenho' }));
    fireEvent.change(screen.getByLabelText('Nome da avaliação'), { target: { value: 'Prova TRT 2025' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Direito Administrativo' }));
    fireEvent.change(screen.getByLabelText('Total de questões de Direito Administrativo'), { target: { value: '10' } });
    fireEvent.change(screen.getByLabelText('Acertos em Direito Administrativo'), { target: { value: '8' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar desempenho' }));

    await waitFor(() => expect(study.addExam).toHaveBeenCalledOnce());
    expect(study.addExam).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Prova TRT 2025', kind: 'prova', subjectIds: ['subject-1'],
    }));
    expect(study.saveExamResults).toHaveBeenCalledWith('new-exam', [{
      subjectId: 'subject-1', questionsTotal: 10, questionsCorrect: 8,
    }]);
  });

  it('shows 65% overall and 80% in a subject with 8 correct answers out of 10', () => {
    study.exams = [{
      id: 'exam-1',
      name: 'Simulado TRT 01',
      date: '2026-12-10',
      kind: 'simulado',
      subjectIds: ['subject-1', 'subject-2'],
      notes: '',
      subjectQuestionCounts: { 'subject-1': 10, 'subject-2': 10 },
      results: [
        { subjectId: 'subject-1', questionsTotal: 10, questionsCorrect: 8 },
        { subjectId: 'subject-2', questionsTotal: 10, questionsCorrect: 5 },
      ],
    }];
    render(<ExamReminders />);
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Desempenho' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Desempenho' }));

    expect(screen.getByText('65%')).toBeInTheDocument();
    expect(screen.getByText('13 acertos de 20 questões')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('8/10')).toBeInTheDocument();
  });
});
