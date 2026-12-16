import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StudyProvider, useStudy } from '@/contexts/StudyContext';

const db = vi.hoisted(() => ({
  entry: { id: 'block-1', subject_id: 'subject-1', planned_minutes: 30, is_untimed: false, sort_order: 0, notes: '' },
  inserted: null as any,
  deletedTables: [] as string[],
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
        maybeSingle: () => query,
        single: () => query,
        update: (values: { notes?: string; planned_minutes?: number; is_untimed?: boolean }) => {
          operation = 'update';
          if (table === 'cycle_entries' && values.notes !== undefined) db.entry.notes = values.notes;
          if (table === 'cycle_entries' && values.planned_minutes !== undefined) db.entry.planned_minutes = values.planned_minutes;
          if (table === 'cycle_entries' && values.is_untimed !== undefined) db.entry.is_untimed = values.is_untimed;
          return query;
        },
        insert: (values: any) => {
          operation = 'insert';
          if (table === 'cycle_entries') db.inserted = { id: 'block-2', ...values };
          return query;
        },
        upsert: () => { operation = 'upsert'; return query; },
        delete: () => { operation = 'delete'; db.deletedTables.push(table); return query; },
        then: (resolve: (result: unknown) => unknown) => Promise.resolve(resolve({
          error: null,
          data: operation === 'update' && table === 'cycle_entries' ? { id: db.entry.id }
            : operation === 'insert' && table === 'cycle_entries' ? { id: 'block-2' }
            : operation !== 'select' ? null
            : table === 'subjects' ? [{ id: 'subject-1', name: 'Direito' }]
            : table === 'cycle_entries' ? [{ ...db.entry }, ...(db.inserted ? [{ ...db.inserted }] : [])]
            : table === 'user_settings' ? { active_cycle_index: 0, completed_cycles_count: 0 }
            : [],
        })),
      };
      return query;
    },
  },
}));

describe('cycle observations', () => {
  beforeEach(() => {
    db.entry.notes = '';
    db.entry.planned_minutes = 30;
    db.entry.is_untimed = false;
    db.inserted = null;
    db.deletedTables = [];
  });

  it('adds an untimed subject and keeps it untimed after reload', async () => {
    const first = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    await act(async () => { await first.result.current.addCycleEntry('subject-1', null); });

    expect(first.result.current.cycleEntries[1].plannedMinutes).toBeNull();
    expect(db.inserted.is_untimed).toBe(true);
    expect(db.inserted.planned_minutes).toBe(0);

    first.unmount();
    const reloaded = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(reloaded.result.current.loading).toBe(false));
    expect(reloaded.result.current.cycleEntries[1].plannedMinutes).toBeNull();
  });

  it('edits the planned duration without deleting progress or observations and persists after reload', async () => {
    db.entry.notes = 'Revisar os artigos.';
    const first = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    await act(async () => { await first.result.current.updateCyclePlannedTime('block-1', 90); });
    expect(first.result.current.cycleEntries[0].plannedMinutes).toBe(90);
    expect(first.result.current.cycleEntries[0].notes).toBe('Revisar os artigos.');
    expect(db.deletedTables).toEqual([]);
    first.unmount();
    const reloaded = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(reloaded.result.current.loading).toBe(false));
    expect(reloaded.result.current.cycleEntries[0].plannedMinutes).toBe(90);
  });

  it('rejects invalid durations without changing the saved time', async () => {
    const hook = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(hook.result.current.loading).toBe(false));
    for (const minutes of [0, -1, 1.5, NaN, Infinity, 2147483648]) {
      await expect(hook.result.current.updateCyclePlannedTime('block-1', minutes)).rejects.toThrow();
    }
    expect(db.entry.planned_minutes).toBe(30);
    expect(hook.result.current.cycleEntries[0].plannedMinutes).toBe(30);
  });

  it('preserves multiline observations after completing and restarting the cycle and reloading', async () => {
    const notes = 'Revisar artigos 1 a 5.\nResolver questões e anotar dúvidas.';
    const first = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(first.result.current.loading).toBe(false));
    await act(async () => { await first.result.current.updateCycleObservations('block-1', notes); });
    await act(async () => { await first.result.current.advanceCycle(); });
    expect(first.result.current.completedCyclesCount).toBe(1);
    expect(first.result.current.activeCycleIndex).toBe(0);
    expect(first.result.current.cycleEntries[0].notes).toBe(notes);
    expect(db.entry.notes).toBe(notes);
    expect(db.deletedTables).toEqual(['daily_progress']);
    first.unmount();
    const reloaded = renderHook(() => useStudy(), { wrapper: StudyProvider });
    await waitFor(() => expect(reloaded.result.current.loading).toBe(false));
    expect(reloaded.result.current.cycleEntries[0].notes).toBe(notes);
  });
});