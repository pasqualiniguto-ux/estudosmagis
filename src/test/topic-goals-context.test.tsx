import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StudyProvider, useStudy } from '@/contexts/StudyContext';

const db = vi.hoisted(() => ({
  topic: {
    id: 'topic-1',
    subject_id: 'subject-1',
    user_id: 'user-1',
    name: 'Direitos fundamentais',
    last_read_at: null as string | null,
    sort_order: 0,
  },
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
        maybeSingle: () => query,
        single: () => query,
        update: (values: { last_read_at?: string | null }) => {
          operation = 'update';
          if (table === 'topics' && values.last_read_at !== undefined) db.topic.last_read_at = values.last_read_at;
          return query;
        },
        insert: () => { operation = 'insert'; return query; },
        upsert: () => { operation = 'upsert'; return query; },
        delete: () => { operation = 'delete'; return query; },
        then: (resolve: (result: unknown) => unknown) => Promise.resolve(resolve({
          error: null,
          data: operation !== 'select' ? null
            : table === 'subjects' ? [{ id: 'subject-1', user_id: 'user-1', name: 'Direito Constitucional', category: 'specific' }]
            : table === 'topics' ? [{ ...db.topic }]
            : table === 'user_settings' ? { active_cycle_index: 0, completed_cycles_count: 0 }
            : [],
        })),
      };
      return query;
    },
  },
}));

describe('persistência das metas por assunto', () => {
  beforeEach(() => { db.topic.last_read_at = null; });

  it('keeps the completion date after reloading and clears it when reopened', async () => {
    const first = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(first.result.current.loading).toBe(false));

    await act(async () => {
      await expect(first.result.current.markTopicAsRead('subject-1', 'topic-1')).resolves.toBe(true);
    });
    const savedDate = first.result.current.subjects[0].topics[0].lastReadAt;
    expect(savedDate).toBeTruthy();
    expect(db.topic.last_read_at).toBe(savedDate);

    first.unmount();
    const reloaded = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(reloaded.result.current.loading).toBe(false));
    expect(reloaded.result.current.subjects[0].topics[0].lastReadAt).toBe(savedDate);

    await act(async () => {
      await expect(reloaded.result.current.clearTopicLastRead('subject-1', 'topic-1')).resolves.toBe(true);
    });
    expect(db.topic.last_read_at).toBeNull();
    expect(reloaded.result.current.subjects[0].topics[0].lastReadAt).toBeUndefined();
  });
});
