import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StudyProvider, useStudy } from '@/contexts/StudyContext';

const db = vi.hoisted(() => ({
  exam: {
    id: 'exam-1',
    user_id: 'user-1',
    name: 'Simulado TRT',
    date: '2026-12-10',
    kind: 'simulado',
    subject_ids: ['subject-1'],
    notes: '',
    url: null,
    subject_question_counts: { 'subject-1': 10 },
  },
  results: [
    {
      exam_id: 'exam-1',
      subject_id: 'subject-1',
      user_id: 'user-1',
      questions_total: 10,
      questions_correct: 8,
    },
  ] as Array<{
    exam_id: string;
    subject_id: string;
    user_id: string;
    questions_total: number;
    questions_correct: number;
  }>,
}));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-1' } }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => {
      let operation = 'select';
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        limit: () => query,
        in: () => query,
        not: () => query,
        maybeSingle: () => query,
        single: () => query,
        update: () => { operation = 'update'; return query; },
        insert: () => { operation = 'insert'; return query; },
        upsert: (rows: typeof db.results) => {
          operation = 'upsert';
          if (table === 'exam_subject_results') {
            for (const row of rows) {
              const index = db.results.findIndex(result =>
                result.exam_id === row.exam_id && result.subject_id === row.subject_id,
              );
              if (index >= 0) db.results[index] = row;
              else db.results.push(row);
            }
          }
          return query;
        },
        delete: () => { operation = 'delete'; return query; },
        then: (resolve: (result: unknown) => unknown) => Promise.resolve(resolve({
          error: null,
          data: operation !== 'select' ? null
            : table === 'subjects' ? [{ id: 'subject-1', name: 'Direito Administrativo', user_id: 'user-1' }]
            : table === 'exams' ? [{ ...db.exam }]
            : table === 'exam_subject_results' ? db.results.map(result => ({ ...result }))
            : table === 'user_settings' ? { active_cycle_index: 0, completed_cycles_count: 0 }
            : [],
        })),
      };
      return query;
    },
  },
}));

describe('exam result persistence', () => {
  beforeEach(() => {
    db.results = [{
      exam_id: 'exam-1',
      subject_id: 'subject-1',
      user_id: 'user-1',
      questions_total: 10,
      questions_correct: 8,
    }];
  });

  it('saves updated totals and correct answers and restores them on reload', async () => {
    const first = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    expect(first.result.current.exams[0].results[0]).toEqual({
      subjectId: 'subject-1', questionsTotal: 10, questionsCorrect: 8,
    });

    const updated = [{ subjectId: 'subject-1', questionsTotal: 20, questionsCorrect: 15 }];
    await act(async () => { await first.result.current.saveExamResults('exam-1', updated); });
    expect(first.result.current.exams[0].results).toEqual(updated);
    expect(db.results[0].questions_total).toBe(20);
    expect(db.results[0].questions_correct).toBe(15);

    first.unmount();
    const reloaded = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(reloaded.result.current.loading).toBe(false));
    expect(reloaded.result.current.exams[0].results).toEqual(updated);
  });
});
