import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import StudyTimer from '@/components/StudyTimer';

const study = vi.hoisted(() => ({
  addStudiedTime: vi.fn(),
  addStudyLog: vi.fn(),
}));

vi.mock('@/contexts/StudyContext', () => ({
  useStudy: () => ({
    subjects: [{ id: 'subject-1', name: 'Direito', topics: [] }],
    addStudiedTime: study.addStudiedTime,
    addStudyLog: study.addStudyLog,
    getProgressForEntry: () => 0,
  }),
}));

describe('untimed cycle timer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    study.addStudiedTime.mockReset();
    study.addStudyLog.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts elapsed time upward and saves it only when stopped manually', () => {
    render(
      <StudyTimer
        entry={{ id: 'block-1', subjectId: 'subject-1', plannedMinutes: null, order: 0 }}
        date="2026-12-16"
        open
        onClose={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar' }));
    act(() => { vi.advanceTimersByTime(3100); });

    expect(screen.getByText('00:03')).toBeInTheDocument();
    expect(study.addStudiedTime).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Encerrar' }));
    expect(study.addStudiedTime).toHaveBeenCalledWith('block-1', '2026-12-16', 3);
    expect(screen.getByText(/Você estudou/)).toBeInTheDocument();
  });
});
