import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TopicGoals, { formatLastStudyDate } from '@/pages/TopicGoals';

const study = vi.hoisted(() => ({
  subjects: [
    {
      id: 'subject-1',
      name: 'Direito Constitucional',
      color: '#3b82f6',
      category: 'specific',
      topics: [
        { id: 'topic-1', name: 'Direitos fundamentais' },
        { id: 'topic-2', name: 'Controle de constitucionalidade', lastReadAt: '2026-12-22T15:00:00.000Z' },
      ],
    },
  ],
  addSubject: vi.fn(),
  updateSubject: vi.fn(),
  removeSubject: vi.fn(),
  addTopic: vi.fn(),
  updateTopic: vi.fn(),
  removeTopic: vi.fn(),
  markTopicAsRead: vi.fn(),
  clearTopicLastRead: vi.fn(),
}));

vi.mock('@/components/AppNavigation', () => ({ default: () => <nav /> }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/contexts/StudyContext', () => ({ useStudy: () => ({ ...study, loading: false }) }));

describe('Metas por assunto', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    study.addSubject.mockResolvedValue('new-subject-id');
    study.addTopic.mockResolvedValue(true);
    study.markTopicAsRead.mockResolvedValue(true);
    study.clearTopicLastRead.mockResolvedValue(true);
  });

  it('shows the saved last study date and records completion for a pending goal', async () => {
    render(<TopicGoals />);

    expect(screen.getByText('Último estudo: 22/12/2026')).toBeInTheDocument();
    expect(formatLastStudyDate('2026-12-23T01:00:00.000Z')).toBe('22/12/2026');

    fireEvent.click(screen.getByRole('button', { name: 'Concluir meta Direitos fundamentais' }));
    await waitFor(() => expect(study.markTopicAsRead).toHaveBeenCalledWith('subject-1', 'topic-1'));
    expect(study.clearTopicLastRead).not.toHaveBeenCalled();
  });

  it('adds a subject and each of its topic goals', async () => {
    render(<TopicGoals />);

    fireEvent.click(screen.getByRole('button', { name: 'Nova matéria' }));
    fireEvent.change(screen.getByLabelText('Matéria'), { target: { value: 'Português' } });
    fireEvent.change(screen.getByLabelText('Assuntos (um por linha)'), { target: { value: 'Concordância\n\nRegência' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar matéria' }));

    await waitFor(() => expect(study.addSubject).toHaveBeenCalledWith('Português'));
    await waitFor(() => expect(study.addTopic).toHaveBeenCalledTimes(2));
    expect(study.addTopic).toHaveBeenNthCalledWith(1, 'new-subject-id', 'Concordância');
    expect(study.addTopic).toHaveBeenNthCalledWith(2, 'new-subject-id', 'Regência');
  });

  it('reopens a completed goal without recording a new study date', async () => {
    render(<TopicGoals />);

    fireEvent.click(screen.getByRole('button', { name: 'Reabrir meta Controle de constitucionalidade' }));
    await waitFor(() => expect(study.clearTopicLastRead).toHaveBeenCalledWith('subject-1', 'topic-2'));
    expect(study.markTopicAsRead).not.toHaveBeenCalled();
  });
});
