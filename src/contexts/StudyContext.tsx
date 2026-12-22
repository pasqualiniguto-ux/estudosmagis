import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef } from 'react';
import { Subject, Topic, ScheduleEntry, CycleEntry, DailyProgress, StudyLog, Exam, ExamSubjectResult, Note } from '@/types/study';
import { supabase } from '@/integrations/supabase/client';
import { validateExamResults } from '@/lib/examResults';
import { useAuth } from '@/contexts/AuthContext';

interface TopicStats {
  total: number;
  correct: number;
  wrong: number;
  percentage: number;
}

export interface SchedulePreset {
  id: string;
  name: string;
  createdAt: string;
}

interface StudyContextType {
  subjects: Subject[];
  scheduleEntries: ScheduleEntry[];
  cycleEntries: CycleEntry[];
  activeCycleIndex: number;
  completedCyclesCount: number;
  dailyProgress: DailyProgress[];
  studyLogs: StudyLog[];
  exams: Exam[];
  notes: Note[];
  loading: boolean;
  addSubject: (name: string, color?: string, category?: 'specific' | 'general') => Promise<string | undefined>;
  updateSubject: (id: string, updates: Partial<Subject>) => void;
  removeSubject: (id: string) => void;
  addTopic: (subject_id: string, name: string, pdfUrl?: string, webUrl?: string, parentId?: string) => Promise<boolean>;
  updateTopic: (subjectId: string, topicId: string, updates: Partial<Topic>) => void;
  removeTopic: (subjectId: string, topicId: string) => void;
  markTopicAsRead: (subjectId: string, topicId: string) => Promise<boolean>;
  clearTopicLastRead: (subjectId: string, topicId: string) => Promise<boolean>;
  reorderTopic: (subjectId: string, topicId: string, direction: 'up' | 'down') => void;
  moveTopicToIndex: (subjectId: string, topicId: string, toIndex: number) => void;
  addScheduleEntry: (subjectId: string, plannedMinutes: number, recurring: boolean, dayOfWeek: number, date?: string) => void;
  updateScheduleEntry: (id: string, updates: { notes?: string; dayOfWeek?: number; date?: string | null; recurring?: boolean }) => void;
  removeScheduleEntry: (id: string) => void;
  clearSchedule: () => void;
  addCycleEntry: (subjectId: string, plannedMinutes: number | null) => Promise<void>;
  updateCycleObservations: (id: string, notes: string) => Promise<void>;
  updateCyclePlannedTime: (id: string, plannedMinutes: number) => Promise<void>;
  removeCycleEntry: (id: string) => void;
  reorderCycleEntries: (startIndex: number, endIndex: number) => void;
  advanceCycle: () => void;
  regressCycle: () => void;
  setCompletedCyclesCount: (count: number) => void;
  addStudiedTime: (entryId: string, date: string, seconds: number) => void;
  getProgressForEntry: (entryId: string, date: string) => number;
  getTotalProgressForEntry: (entryId: string) => number;
  getEntriesForDate: (date: string) => ScheduleEntry[];
  addStudyLog: (log: Omit<StudyLog, 'id'>) => void;
  updateStudyLog: (id: string, updates: Partial<Omit<StudyLog, 'id'>>) => void;
  removeStudyLog: (id: string) => void;
  getTopicStats: (topicId: string) => TopicStats;
  getSubjectStats: (subjectId: string) => TopicStats;
  addExam: (exam: Omit<Exam, 'id' | 'results'>) => Promise<string | undefined>;
  removeExam: (id: string) => void;
  updateExam: (id: string, exam: Partial<Omit<Exam, 'id' | 'results'>>) => Promise<void>;
  saveExamResults: (examId: string, results: ExamSubjectResult[]) => Promise<void>;
  noteFont: string;
  noteSize: string;
  setNoteFont: (font: string) => void;
  setNoteSize: (size: string) => void;
  addNote: (subjectId?: string) => Promise<string | undefined>;
  updateNote: (id: string, updates: Partial<Note>) => void;
  removeNote: (id: string) => void;
  schedulePresets: SchedulePreset[];
  saveSchedulePreset: (name: string) => Promise<string | null>;
  applySchedulePreset: (presetId: string, mode: 'replace' | 'merge') => Promise<void>;
  renameSchedulePreset: (presetId: string, name: string) => Promise<void>;
  deleteSchedulePreset: (presetId: string) => Promise<void>;
}

const StudyContext = createContext<StudyContextType | null>(null);

export function StudyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [scheduleEntries, setScheduleEntries] = useState<ScheduleEntry[]>([]);
  const [cycleEntries, setCycleEntries] = useState<CycleEntry[]>([]);
  const [activeCycleIndex, setActiveCycleIndex] = useState(0);
  const [completedCyclesCount, setCompletedCyclesCountState] = useState(0);
  const [dailyProgress, setDailyProgress] = useState<DailyProgress[]>([]);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteFont, setNoteFontState] = useState('sans');
  const [noteSize, setNoteSizeState] = useState('md');
  const [schedulePresets, setSchedulePresets] = useState<SchedulePreset[]>([]);
  const [loading, setLoading] = useState(true);
  const migrationDone = useRef(false);

  // Load all data when user logs in
  useEffect(() => {
    if (!user) {
      setSubjects([]);
      setScheduleEntries([]);
      setCycleEntries([]);
      setActiveCycleIndex(0);
      setCompletedCyclesCountState(0);
      setDailyProgress([]);
      setStudyLogs([]);
      setExams([]);
      setNotes([]);
      setSchedulePresets([]);
      setNoteFontState('sans');
      setNoteSizeState('md');
      setLoading(false);
      migrationDone.current = false;
      return;
    }
    loadAllData();
  }, [user?.id]);

  async function migrateLocalStorage() {
    if (!user || migrationDone.current) return;
    migrationDone.current = true;

    const localSubjects = loadLS<any[]>('study_subjects', []);
    if (localSubjects.length === 0) return; // Nothing to migrate

    try {
      // Map old subject IDs to new UUIDs
      const subjectIdMap: Record<string, string> = {};

      for (const s of localSubjects) {
        const { data } = await supabase.from('subjects').insert({
          user_id: user.id,
          name: s.name,
          color: s.color || null,
        }).select('id').single();
        if (data) {
          subjectIdMap[s.id] = data.id;
          // Insert topics
          if (s.topics?.length) {
            const topicRows = s.topics.map((t: any) => ({
              subject_id: data.id,
              user_id: user.id,
              name: t.name,
            }));
            await supabase.from('topics').insert(topicRows);
          }
        }
      }

      // Schedule entries
      const localSchedule = loadLS<any[]>('study_schedule_v2', []);
      if (localSchedule.length) {
        const rows = localSchedule
          .filter((e: any) => subjectIdMap[e.subjectId])
          .map((e: any) => ({
            user_id: user.id,
            subject_id: subjectIdMap[e.subjectId],
            planned_minutes: e.plannedMinutes,
            recurring: e.recurring,
            day_of_week: e.dayOfWeek,
            date: e.date || null,
          }));
        if (rows.length) await supabase.from('schedule_entries').insert(rows);
      }

      // Cycle entries
      const localCycle = loadLS<any[]>('study_cycle_entries', []);
      if (localCycle.length) {
        const rows = localCycle
          .filter((e: any) => subjectIdMap[e.subjectId])
          .map((e: any) => ({
            user_id: user.id,
            subject_id: subjectIdMap[e.subjectId],
            planned_minutes: e.plannedMinutes ?? 0,
            is_untimed: e.plannedMinutes == null,
            sort_order: e.order,
          }));
        if (rows.length) await supabase.from('cycle_entries').insert(rows);
      }

      // Study logs
      const localLogs = loadLS<any[]>('study_logs', []);
      if (localLogs.length) {
        const rows = localLogs
          .filter((l: any) => subjectIdMap[l.subjectId])
          .map((l: any) => ({
            user_id: user.id,
            subject_id: subjectIdMap[l.subjectId],
            topic_id: l.topicId || '',
            topic_name: l.topicName || '',
            date: l.date,
            time_studied_seconds: l.timeStudiedSeconds,
            questions_correct: l.questionsCorrect,
            questions_wrong: l.questionsWrong,
            schedule_entry_id: l.scheduleEntryId || '',
          }));
        if (rows.length) await supabase.from('study_logs').insert(rows);
      }

      // Exams
      const localExams = loadLS<any[]>('study_exams', []);
      if (localExams.length) {
        const rows = localExams.map((e: any) => ({
          user_id: user.id,
          name: e.name,
          date: e.date,
          subject_ids: (e.subjectIds || []).map((sid: string) => subjectIdMap[sid] || sid),
          notes: e.notes || '',
          url: e.url || null,
          kind: e.kind === 'simulado' ? 'simulado' : 'prova',
        }));
        if (rows.length) await supabase.from('exams').insert(rows);
      }

      // User settings
      const localCycleIdx = loadLS<number>('study_active_cycle_index', 0);
      const localCompletedCycles = loadLS<number>('study_completed_cycles', 0);
      await supabase.from('user_settings').upsert({
        user_id: user.id,
        active_cycle_index: localCycleIdx,
        completed_cycles_count: localCompletedCycles,
      }, { onConflict: 'user_id' });

      // Clear localStorage after successful migration
      ['study_subjects', 'study_schedule_v2', 'study_cycle_entries', 'study_active_cycle_index',
       'study_completed_cycles', 'study_daily_progress', 'study_logs', 'study_exams'].forEach(k => localStorage.removeItem(k));

    } catch (err) {
      console.error('Migration error:', err);
    }
  }

  async function loadAllData() {
    if (!user) return;
    setLoading(true);

    // Check if user has data in DB already
    const { data: existingSubjects } = await supabase
      .from('subjects')
      .select('id')
      .eq('user_id', user.id)
      .limit(1);

    if (!existingSubjects?.length) {
      await migrateLocalStorage();
    }

    // Now load everything
    const [subjectsRes, topicsRes, scheduleRes, cycleRes, progressRes, logsRes, examsRes, examResultsRes, notesRes, settingsRes, presetsRes] = await Promise.all([
      supabase.from('subjects').select('*').eq('user_id', user.id),
      supabase.from('topics').select('*').eq('user_id', user.id).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
      supabase.from('schedule_entries').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
      supabase.from('cycle_entries').select('*').eq('user_id', user.id).order('sort_order'),
      supabase.from('daily_progress').select('*').eq('user_id', user.id),
      supabase.from('study_logs').select('*').eq('user_id', user.id),
      supabase.from('exams').select('*').eq('user_id', user.id),
      supabase.from('exam_subject_results').select('*').eq('user_id', user.id),
      supabase.from('notes').select('*').eq('user_id', user.id).order('updated_at', { ascending: false }),
      supabase.from('user_settings').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('schedule_presets' as any).select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);

    // Build subjects with their topics
    const topicsBySubject: Record<string, Topic[]> = {};
    (topicsRes.data || []).forEach((t: any) => {
      if (!topicsBySubject[t.subject_id]) topicsBySubject[t.subject_id] = [];
      topicsBySubject[t.subject_id].push({
        id: t.id,
        name: t.name,
        pdfUrl: t.pdf_url || undefined,
        webUrl: t.web_url || undefined,
        lastReadAt: t.last_read_at || undefined,
        parentId: t.parent_id || undefined,
      });
    });

    setSubjects((subjectsRes.data || []).map((s: any) => ({
      id: s.id,
      name: s.name,
      color: s.color,
      pdfUrl: s.pdf_url || undefined,
      webUrl: s.web_url || undefined,
      category: (s.category === 'general' ? 'general' : 'specific') as 'specific' | 'general',
      topics: topicsBySubject[s.id] || [],
    })));

    setScheduleEntries((scheduleRes.data || []).map((e: any) => ({
      id: e.id,
      subjectId: e.subject_id,
      plannedMinutes: e.planned_minutes,
      recurring: e.recurring,
      dayOfWeek: e.day_of_week,
      date: e.date,
      notes: e.notes || '',
    })));

    setCycleEntries((cycleRes.data || []).map((e: any) => ({
      id: e.id,
      subjectId: e.subject_id,
      plannedMinutes: e.is_untimed ? null : e.planned_minutes,
      order: e.sort_order,
      notes: e.notes || '',
    })));

    setDailyProgress((progressRes.data || []).map((p: any) => ({
      id: p.id,
      entryId: p.entry_id,
      subjectId: p.subject_id,
      date: p.date,
      studiedSeconds: p.studied_seconds,
    })));

    setStudyLogs((logsRes.data || []).map((l: any) => ({
      id: l.id,
      subjectId: l.subject_id,
      topicId: l.topic_id,
      topicName: l.topic_name,
      date: l.date,
      timeStudiedSeconds: l.time_studied_seconds,
      questionsCorrect: l.questions_correct,
      questionsWrong: l.questions_wrong,
      scheduleEntryId: l.schedule_entry_id,
      notes: l.notes || '',
    })));

    const resultsByExam: Record<string, ExamSubjectResult[]> = {};
    (examResultsRes.data || []).forEach((r: any) => {
      if (!resultsByExam[r.exam_id]) resultsByExam[r.exam_id] = [];
      resultsByExam[r.exam_id].push({
        subjectId: r.subject_id,
        questionsTotal: r.questions_total,
        questionsCorrect: r.questions_correct,
      });
    });

    setExams((examsRes.data || []).map((e: any) => ({
      id: e.id,
      name: e.name,
      date: e.date,
      kind: e.kind === 'simulado' ? 'simulado' : 'prova',
      subjectIds: e.subject_ids || [],
      notes: e.notes,
      url: e.url,
      subjectQuestionCounts: e.subject_question_counts || {},
      results: resultsByExam[e.id] || [],
    })));

    setNotes((notesRes.data || []).map((n: any) => ({
      id: n.id,
      subjectId: n.subject_id || undefined,
      title: n.title,
      content: n.content || '',
      createdAt: n.created_at,
      updatedAt: n.updated_at,
    })));

    setSchedulePresets(((presetsRes as any).data || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      createdAt: p.created_at,
    })));

    if (settingsRes.data) {
      setActiveCycleIndex(settingsRes.data.active_cycle_index);
      setCompletedCyclesCountState(settingsRes.data.completed_cycles_count);
      const settingsAny = settingsRes.data as any;
      if (settingsAny.note_font) setNoteFontState(settingsAny.note_font);
      if (settingsAny.note_size) setNoteSizeState(settingsAny.note_size);
    }

    setLoading(false);
  }

  // --- CRUD operations ---

  const addSubject = useCallback(async (name: string, color?: string, category: 'specific' | 'general' = 'specific') => {
    if (!user) return undefined;
    const { data, error } = await supabase.from('subjects').insert({
      user_id: user.id, name, color: color || null, category,
    } as any).select('id').single();
    if (error || !data) {
      console.error('Erro ao adicionar matéria:', error);
      return undefined;
    }
    setSubjects(prev => [...prev, { id: data.id, name, color, category, topics: [] }]);
    return data.id as string;
  }, [user]);

  const updateSubject = useCallback(async (id: string, updates: Partial<Subject>) => {
    if (!user) return;
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.color !== undefined) dbUpdates.color = updates.color;
    if (updates.pdfUrl !== undefined) dbUpdates.pdf_url = updates.pdfUrl;
    if (updates.webUrl !== undefined) dbUpdates.web_url = updates.webUrl;
    if ((updates as any).category !== undefined) dbUpdates.category = (updates as any).category;
    await supabase.from('subjects').update(dbUpdates).eq('id', id);
    setSubjects(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  }, [user]);

  const removeSubject = useCallback(async (id: string) => {
    if (!user) return;
    await supabase.from('subjects').delete().eq('id', id);
    setSubjects(prev => prev.filter(s => s.id !== id));
    setScheduleEntries(prev => prev.filter(e => e.subjectId !== id));
    setCycleEntries(prev => prev.filter(e => e.subjectId !== id));
  }, [user]);

  const addTopic = useCallback(async (subjectId: string, name: string, pdfUrl?: string, webUrl?: string, parentId?: string) => {
    if (!user) return false;
    // Consultar o maior sort_order atual no banco para evitar duplicatas quando
    // vários assuntos são adicionados em sequência (loop sem await entre estados).
    const { data: maxRow, error: orderError } = await supabase
      .from('topics')
      .select('sort_order')
      .eq('subject_id', subjectId)
      .order('sort_order', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (orderError) {
      console.error('Erro ao consultar ordem dos assuntos:', orderError);
      return false;
    }
    const nextOrder = ((maxRow as any)?.sort_order ?? -1) + 1;
    const { data, error } = await supabase.from('topics').insert({
      subject_id: subjectId, user_id: user.id, name, pdf_url: pdfUrl || null, web_url: webUrl || null,
      sort_order: nextOrder, parent_id: parentId || null,
    } as any).select('id').single();
    if (error || !data) {
      console.error('Erro ao adicionar assunto:', error);
      return false;
    }
    setSubjects(prev => prev.map(s =>
      s.id === subjectId
        ? { ...s, topics: [...s.topics, { id: data.id, name, pdfUrl, webUrl, parentId }] }
        : s
    ));
    return true;
  }, [user]);


  const updateTopic = useCallback(async (subjectId: string, topicId: string, updates: Partial<Topic>) => {
    if (!user) return;
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.pdfUrl !== undefined) dbUpdates.pdf_url = updates.pdfUrl;
    if (updates.webUrl !== undefined) dbUpdates.web_url = updates.webUrl;
    if (updates.lastReadAt !== undefined) dbUpdates.last_read_at = updates.lastReadAt;
    await supabase.from('topics').update(dbUpdates).eq('id', topicId);
    setSubjects(prev => prev.map(s =>
      s.id === subjectId
        ? { ...s, topics: s.topics.map(t => t.id === topicId ? { ...t, ...updates } : t) }
        : s
    ));
  }, [user]);

  const markTopicAsRead = useCallback(async (subjectId: string, topicId: string) => {
    if (!user) return false;
    const now = new Date().toISOString();
    const { error } = await supabase.from('topics').update({ last_read_at: now } as any).eq('id', topicId).eq('user_id', user.id);
    if (error) {
      console.error('Erro ao registrar último estudo:', error);
      return false;
    }
    setSubjects(prev => prev.map(s =>
      s.id === subjectId
        ? { ...s, topics: s.topics.map(t => t.id === topicId ? { ...t, lastReadAt: now } : t) }
        : s
    ));
    return true;
  }, [user]);

  const clearTopicLastRead = useCallback(async (subjectId: string, topicId: string) => {
    if (!user) return false;
    const { error } = await supabase.from('topics').update({ last_read_at: null } as any).eq('id', topicId).eq('user_id', user.id);
    if (error) {
      console.error('Erro ao limpar último estudo:', error);
      return false;
    }
    setSubjects(prev => prev.map(s =>
      s.id === subjectId
        ? { ...s, topics: s.topics.map(t => t.id === topicId ? { ...t, lastReadAt: undefined } : t) }
        : s
    ));
    return true;
  }, [user]);

  const removeTopic = useCallback(async (subjectId: string, topicId: string) => {
    if (!user) return;
    await supabase.from('topics').delete().eq('id', topicId);
    setSubjects(prev => prev.map(s => {
      if (s.id !== subjectId) return s;
      // remove o assunto e todos os seus subassuntos (o banco apaga em cascata)
      const toRemove = new Set([topicId]);
      let changed = true;
      while (changed) {
        changed = false;
        s.topics.forEach(t => {
          if (t.parentId && toRemove.has(t.parentId) && !toRemove.has(t.id)) {
            toRemove.add(t.id);
            changed = true;
          }
        });
      }
      return { ...s, topics: s.topics.filter(t => !toRemove.has(t.id)) };
    }));
  }, [user]);

  const reorderTopic = useCallback(async (subjectId: string, topicId: string, direction: 'up' | 'down') => {
    if (!user) return;
    // Pega snapshot fora do updater para evitar problemas com strict mode (double-invoke).
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;
    const idx = subject.topics.findIndex(t => t.id === topicId);
    if (idx === -1) return;
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= subject.topics.length) return;

    const newTopics = [...subject.topics];
    [newTopics[idx], newTopics[target]] = [newTopics[target], newTopics[idx]];

    // Atualização otimista na UI
    setSubjects(prev => prev.map(s => s.id === subjectId ? { ...s, topics: newTopics } : s));

    // Persiste reescrevendo os sort_orders sequencialmente para garantir entrega.
    // Sequencial em vez de Promise.all para evitar perdas em matérias com muitos assuntos.
    try {
      for (let i = 0; i < newTopics.length; i++) {
        await supabase.from('topics').update({ sort_order: i } as any).eq('id', newTopics[i].id);
      }
    } catch (e) {
      console.error('Erro ao salvar ordem dos assuntos:', e);
    }
  }, [user, subjects]);

  const moveTopicToIndex = useCallback(async (subjectId: string, topicId: string, toIndex: number) => {
    if (!user) return;
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;
    const fromIndex = subject.topics.findIndex(t => t.id === topicId);
    if (fromIndex === -1) return;
    const clampedTo = Math.max(0, Math.min(subject.topics.length - 1, toIndex));
    if (fromIndex === clampedTo) return;

    const newTopics = [...subject.topics];
    const [moved] = newTopics.splice(fromIndex, 1);
    newTopics.splice(clampedTo, 0, moved);

    setSubjects(prev => prev.map(s => s.id === subjectId ? { ...s, topics: newTopics } : s));

    try {
      for (let i = 0; i < newTopics.length; i++) {
        await supabase.from('topics').update({ sort_order: i } as any).eq('id', newTopics[i].id);
      }
    } catch (e) {
      console.error('Erro ao salvar ordem dos assuntos:', e);
    }
  }, [user, subjects]);

  const addScheduleEntry = useCallback(async (subjectId: string, plannedMinutes: number, recurring: boolean, dayOfWeek: number, date?: string) => {
    if (!user) return;
    const { data } = await supabase.from('schedule_entries').insert({
      user_id: user.id,
      subject_id: subjectId,
      planned_minutes: plannedMinutes,
      recurring,
      day_of_week: dayOfWeek,
      date: recurring ? null : (date || null),
    }).select('id').single();
    if (data) {
      setScheduleEntries(prev => [...prev, {
        id: data.id, subjectId, plannedMinutes, recurring, dayOfWeek,
        date: recurring ? undefined : date,
      }]);
    }
  }, [user]);

  const updateScheduleEntry = useCallback(async (id: string, updates: { notes?: string; dayOfWeek?: number; date?: string | null; recurring?: boolean }) => {
    if (!user) return;
    const dbUpdates: any = {};
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.dayOfWeek !== undefined) dbUpdates.day_of_week = updates.dayOfWeek;
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.recurring !== undefined) dbUpdates.recurring = updates.recurring;
    await supabase.from('schedule_entries').update(dbUpdates).eq('id', id);
    setScheduleEntries(prev => prev.map(e => e.id === id ? {
      ...e,
      ...(updates.notes !== undefined ? { notes: updates.notes } : {}),
      ...(updates.dayOfWeek !== undefined ? { dayOfWeek: updates.dayOfWeek } : {}),
      ...(updates.date !== undefined ? { date: updates.date ?? undefined } : {}),
      ...(updates.recurring !== undefined ? { recurring: updates.recurring } : {}),
    } : e));
  }, [user]);

  const removeScheduleEntry = useCallback(async (id: string) => {
    if (!user) return;
    await supabase.from('schedule_entries').delete().eq('id', id);
    setScheduleEntries(prev => prev.filter(e => e.id !== id));
  }, [user]);

  const clearSchedule = useCallback(async () => {
    if (!user) return;
    await supabase.from('schedule_entries').delete().eq('user_id', user.id);
    setScheduleEntries([]);
  }, [user]);

  const addCycleEntry = useCallback(async (subjectId: string, plannedMinutes: number | null) => {
    if (!user) throw new Error('Entre na sua conta para adicionar uma matéria ao ciclo.');
    if (plannedMinutes !== null && (!Number.isInteger(plannedMinutes) || plannedMinutes <= 0 || plannedMinutes > 2147483647)) {
      throw new Error('Informe um tempo previsto válido ou escolha a opção sem tempo.');
    }
    const order = cycleEntries.length;
    const { data, error } = await supabase.from('cycle_entries').insert({
      user_id: user.id,
      subject_id: subjectId,
      planned_minutes: plannedMinutes ?? 0,
      is_untimed: plannedMinutes === null,
      sort_order: order,
    }).select('id').single();
    if (error) throw error;
    if (data) {
      setCycleEntries(prev => [...prev, { id: data.id, subjectId, plannedMinutes, order }]);
    }
  }, [user, cycleEntries.length]);

  const updateCycleObservations = useCallback(async (id: string, notes: string) => {
    if (!user) throw new Error('Entre na sua conta para salvar as observações.');
    const { error } = await supabase.from('cycle_entries').update({ notes }).eq('id', id).eq('user_id', user.id);
    if (error) throw error;
    setCycleEntries(prev => prev.map(entry => entry.id === id ? { ...entry, notes } : entry));
  }, [user]);

  const updateCyclePlannedTime = useCallback(async (id: string, plannedMinutes: number) => {
    if (!user) throw new Error('Entre na sua conta para salvar o tempo previsto.');
    if (!Number.isInteger(plannedMinutes) || plannedMinutes <= 0 || plannedMinutes > 2147483647) {
      throw new Error('Informe um tempo previsto válido, maior que zero.');
    }
    const { data, error } = await supabase.from('cycle_entries')
      .update({ planned_minutes: plannedMinutes, is_untimed: false }).eq('id', id).eq('user_id', user.id)
      .select('id').single();
    if (error) throw error;
    if (!data) throw new Error('Não foi possível salvar o tempo previsto.');
    setCycleEntries(prev => prev.map(entry => entry.id === id ? { ...entry, plannedMinutes } : entry));
  }, [user]);

  const removeCycleEntry = useCallback(async (id: string) => {
    if (!user) return;
    await supabase.from('cycle_entries').delete().eq('id', id);
    setCycleEntries(prev => {
      const filtered = prev.filter(e => e.id !== id);
      // Re-order
      filtered.forEach((e, idx) => {
        e.order = idx;
        supabase.from('cycle_entries').update({ sort_order: idx }).eq('id', e.id);
      });
      return [...filtered];
    });
    setActiveCycleIndex(prev => prev > 0 ? prev - 1 : 0);
    await saveSettings(activeCycleIndex > 0 ? activeCycleIndex - 1 : 0, completedCyclesCount);
  }, [user, activeCycleIndex, completedCyclesCount]);

  const reorderCycleEntries = useCallback(async (startIndex: number, endIndex: number) => {
    if (!user) return;
    setCycleEntries(prev => {
      const result = Array.from(prev);
      const [removed] = result.splice(startIndex, 1);
      result.splice(endIndex, 0, removed);
      const reordered = result.map((e, idx) => ({ ...e, order: idx }));
      // Update DB
      reordered.forEach(e => {
        supabase.from('cycle_entries').update({ sort_order: e.order }).eq('id', e.id);
      });
      return reordered;
    });
  }, [user]);

  const advanceCycle = useCallback(async () => {
    if (!user || cycleEntries.length === 0) return;
    const nextIndex = (activeCycleIndex + 1) % cycleEntries.length;
    let newCompleted = completedCyclesCount;
    if (nextIndex === 0 && cycleEntries.length > 0) {
      newCompleted = completedCyclesCount + 1;
      setCompletedCyclesCountState(newCompleted);
      // Restarting the cycle: reset the accumulated time of every cycle item
      const cycleIds = cycleEntries.map(e => e.id);
      setDailyProgress(prev => prev.filter(p => !cycleIds.includes(p.entryId)));
      await supabase.from('daily_progress').delete().eq('user_id', user.id).in('entry_id', cycleIds);
    }
    setActiveCycleIndex(nextIndex);
    await saveSettings(nextIndex, newCompleted);
  }, [user, cycleEntries, activeCycleIndex, completedCyclesCount]);

  const regressCycle = useCallback(async () => {
    if (!user || cycleEntries.length === 0) return;
    const wrapping = activeCycleIndex === 0;
    const prevIndex = wrapping ? cycleEntries.length - 1 : activeCycleIndex - 1;
    let newCompleted = completedCyclesCount;
    if (wrapping && completedCyclesCount > 0) {
      newCompleted = completedCyclesCount - 1;
      setCompletedCyclesCountState(newCompleted);
    }
    setActiveCycleIndex(prevIndex);
    await saveSettings(prevIndex, newCompleted);
  }, [user, cycleEntries.length, activeCycleIndex, completedCyclesCount]);

  const setCompletedCyclesCount = useCallback(async (count: number) => {
    if (!user) return;
    setCompletedCyclesCountState(count);
    await saveSettings(activeCycleIndex, count);
  }, [user, activeCycleIndex]);

  async function saveSettings(cycleIdx: number, completedCount: number) {
    if (!user) return;
    await supabase.from('user_settings').upsert({
      user_id: user.id,
      active_cycle_index: cycleIdx,
      completed_cycles_count: completedCount,
    }, { onConflict: 'user_id' });
  }

  const addStudiedTime = useCallback(async (entryId: string, date: string, seconds: number) => {
    if (!user) return;
    const subjectId = scheduleEntries.find(e => e.id === entryId)?.subjectId
                   || cycleEntries.find(e => e.id === entryId)?.subjectId;

    // Check if progress exists
    const existing = dailyProgress.find(p => p.entryId === entryId && p.date === date);
    if (existing) {
      const newSeconds = existing.studiedSeconds + seconds;
      await supabase.from('daily_progress').update({ studied_seconds: newSeconds }).eq('id', existing.id);
      setDailyProgress(prev => prev.map(p =>
        p.id === existing.id ? { ...p, studiedSeconds: newSeconds } : p
      ));
    } else {
      const { data } = await supabase.from('daily_progress').insert({
        user_id: user.id,
        entry_id: entryId,
        subject_id: subjectId || null,
        date,
        studied_seconds: seconds,
      }).select('id').single();
      if (data) {
        setDailyProgress(prev => [...prev, {
          id: data.id, entryId, subjectId, date, studiedSeconds: seconds,
        }]);
      }
    }
  }, [user, scheduleEntries, cycleEntries, dailyProgress]);

  const getProgressForEntry = useCallback((entryId: string, date: string): number => {
    const p = dailyProgress.find(dp => dp.entryId === entryId && dp.date === date);
    return p?.studiedSeconds || 0;
  }, [dailyProgress]);

  const getTotalProgressForEntry = useCallback((entryId: string): number => {
    return dailyProgress
      .filter(dp => dp.entryId === entryId)
      .reduce((sum, dp) => sum + (dp.studiedSeconds || 0), 0);
  }, [dailyProgress]);

  const getEntriesForDate = useCallback((dateStr: string): ScheduleEntry[] => {
    const d = new Date(dateStr + 'T12:00:00');
    const ourDay = (d.getDay() + 6) % 7;
    return scheduleEntries.filter(e => {
      if (e.recurring) return e.dayOfWeek === ourDay;
      return e.date === dateStr;
    });
  }, [scheduleEntries]);

  const addStudyLog = useCallback(async (log: Omit<StudyLog, 'id'>) => {
    if (!user) return;
    const { data } = await supabase.from('study_logs').insert({
      user_id: user.id,
      subject_id: log.subjectId,
      topic_id: log.topicId,
      topic_name: log.topicName,
      date: log.date,
      time_studied_seconds: log.timeStudiedSeconds,
      questions_correct: log.questionsCorrect,
      questions_wrong: log.questionsWrong,
      schedule_entry_id: log.scheduleEntryId,
      notes: log.notes || '',
    }).select('id').single();
    if (data) {
      setStudyLogs(prev => [...prev, { ...log, id: data.id }]);
    }
  }, [user]);

  const updateStudyLog = useCallback(async (id: string, updates: Partial<Omit<StudyLog, 'id'>>) => {
    if (!user) return;
    const dbUpdates: any = {};
    if (updates.questionsCorrect !== undefined) dbUpdates.questions_correct = updates.questionsCorrect;
    if (updates.questionsWrong !== undefined) dbUpdates.questions_wrong = updates.questionsWrong;
    if (updates.topicName !== undefined) dbUpdates.topic_name = updates.topicName;
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.timeStudiedSeconds !== undefined) dbUpdates.time_studied_seconds = updates.timeStudiedSeconds;
    await supabase.from('study_logs').update(dbUpdates).eq('id', id);
    setStudyLogs(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  }, [user]);

  const removeStudyLog = useCallback(async (id: string) => {
    if (!user) return;
    await supabase.from('study_logs').delete().eq('id', id);
    setStudyLogs(prev => prev.filter(l => l.id !== id));
  }, [user]);

  const getTopicStats = useCallback((topicId: string): TopicStats => {
    const logs = studyLogs.filter(l => l.topicId === topicId);
    const correct = logs.reduce((sum, l) => sum + l.questionsCorrect, 0);
    const wrong = logs.reduce((sum, l) => sum + l.questionsWrong, 0);
    const total = correct + wrong;
    return { total, correct, wrong, percentage: total > 0 ? (correct / total) * 100 : -1 };
  }, [studyLogs]);

  const getSubjectStats = useCallback((subjectId: string): TopicStats => {
    const logs = studyLogs.filter(l => l.subjectId === subjectId);
    const correct = logs.reduce((sum, l) => sum + l.questionsCorrect, 0);
    const wrong = logs.reduce((sum, l) => sum + l.questionsWrong, 0);
    const total = correct + wrong;
    return { total, correct, wrong, percentage: total > 0 ? (correct / total) * 100 : -1 };
  }, [studyLogs]);

  const addExam = useCallback(async (exam: Omit<Exam, 'id' | 'results'>): Promise<string | undefined> => {
    if (!user) return undefined;
    const { data, error } = await supabase.from('exams').insert({
      user_id: user.id,
      name: exam.name,
      date: exam.date,
      kind: exam.kind,
      subject_ids: exam.subjectIds,
      notes: exam.notes,
      url: exam.url || null,
      subject_question_counts: exam.subjectQuestionCounts || {},
    }).select('id').single();
    if (error) throw error;
    if (data) {
      setExams(prev => [...prev, { ...exam, results: [], id: data.id }]);
      return data.id;
    }
    return undefined;
  }, [user]);

  const removeExam = useCallback(async (id: string) => {
    if (!user) return;
    await supabase.from('exams').delete().eq('id', id);
    setExams(prev => prev.filter(e => e.id !== id));
  }, [user]);

  const updateExam = useCallback(async (id: string, updates: Partial<Omit<Exam, 'id' | 'results'>>) => {
    if (!user) return;
    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.date !== undefined) dbUpdates.date = updates.date;
    if (updates.kind !== undefined) dbUpdates.kind = updates.kind;
    if (updates.subjectIds !== undefined) dbUpdates.subject_ids = updates.subjectIds;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.url !== undefined) dbUpdates.url = updates.url;
    if (updates.subjectQuestionCounts !== undefined) dbUpdates.subject_question_counts = updates.subjectQuestionCounts;
    const { error } = await supabase.from('exams').update(dbUpdates).eq('id', id);
    if (error) throw error;
    setExams(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e));
  }, [user]);

  const saveExamResults = useCallback(async (examId: string, results: ExamSubjectResult[]) => {
    if (!user) return;
    validateExamResults(results);

    if (results.length > 0) {
      const { error } = await supabase.from('exam_subject_results').upsert(results.map(result => ({
        user_id: user.id,
        exam_id: examId,
        subject_id: result.subjectId,
        questions_total: result.questionsTotal,
        questions_correct: result.questionsCorrect,
      })), { onConflict: 'exam_id,subject_id' });
      if (error) throw error;
    }

    let deleteQuery = supabase.from('exam_subject_results').delete()
      .eq('exam_id', examId)
      .eq('user_id', user.id);
    if (results.length > 0) {
      deleteQuery = deleteQuery.not('subject_id', 'in', `(${results.map(result => result.subjectId).join(',')})`);
    }
    const { error: deleteError } = await deleteQuery;
    if (deleteError) throw deleteError;

    setExams(prev => prev.map(exam => exam.id === examId ? { ...exam, results } : exam));
  }, [user]);

  const addNote = useCallback(async (subjectId?: string) => {
    if (!user) return;
    try {
      const { data, error } = await supabase.from('notes').insert({
        user_id: user.id,
        subject_id: subjectId || null,
        title: 'Nova Nota',
        content: '',
      }).select('id, created_at, updated_at').single();
      
      if (error) throw error;
      
      if (data) {
        const newNote: Note = {
          id: data.id,
          subjectId,
          title: 'Nova Nota',
          content: '',
          createdAt: data.created_at,
          updatedAt: data.updated_at,
        };
        setNotes(prev => [newNote, ...prev]);
        return data.id;
      }
    } catch (error: any) {
      console.error('Erro ao adicionar nota:', error);
      throw error;
    }
  }, [user]);

  const updateNote = useCallback(async (id: string, updates: Partial<Note>) => {
    if (!user) return;
    const dbUpdates: any = {};
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.content !== undefined) dbUpdates.content = updates.content;
    if (updates.subjectId !== undefined) dbUpdates.subject_id = updates.subjectId || null;
    
    await supabase.from('notes').update(dbUpdates).eq('id', id);
    setNotes(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
  }, [user]);

  const removeNote = useCallback(async (id: string) => {
    if (!user) return;
    await supabase.from('notes').delete().eq('id', id);
    setNotes(prev => prev.filter(n => n.id !== id));
  }, [user]);

  const setNoteFont = useCallback(async (font: string) => {
    if (!user) return;
    setNoteFontState(font);
    await supabase.from('user_settings').upsert({ user_id: user.id, note_font: font });
  }, [user]);

  const setNoteSize = useCallback(async (size: string) => {
    if (!user) return;
    setNoteSizeState(size);
    await supabase.from('user_settings').upsert({ user_id: user.id, note_size: size });
  }, [user]);

  const saveSchedulePreset = useCallback(async (name: string): Promise<string | null> => {
    if (!user) return null;
    const trimmed = name.trim();
    if (!trimmed) return null;
    const { data: preset } = await (supabase.from('schedule_presets' as any).insert({
      user_id: user.id, name: trimmed,
    }).select('id, created_at').single() as any);
    if (!preset) return null;
    if (scheduleEntries.length > 0) {
      const rows = scheduleEntries.map(e => ({
        user_id: user.id,
        preset_id: preset.id,
        subject_id: e.subjectId,
        planned_minutes: e.plannedMinutes,
        recurring: e.recurring,
        day_of_week: e.dayOfWeek,
        date: e.recurring ? null : (e.date || null),
        notes: e.notes || '',
      }));
      await (supabase.from('schedule_preset_entries' as any).insert(rows) as any);
    }
    setSchedulePresets(prev => [{ id: preset.id, name: trimmed, createdAt: preset.created_at }, ...prev]);
    return preset.id as string;
  }, [user, scheduleEntries]);

  const applySchedulePreset = useCallback(async (presetId: string, mode: 'replace' | 'merge') => {
    if (!user) return;
    const { data: rows } = await (supabase.from('schedule_preset_entries' as any)
      .select('*').eq('preset_id', presetId).eq('user_id', user.id) as any);
    if (!rows) return;
    if (mode === 'replace') {
      await supabase.from('schedule_entries').delete().eq('user_id', user.id);
      setScheduleEntries([]);
    }
    if (rows.length === 0) return;
    const insertRows = rows.map((r: any) => ({
      user_id: user.id,
      subject_id: r.subject_id,
      planned_minutes: r.planned_minutes,
      recurring: r.recurring,
      day_of_week: r.day_of_week,
      date: r.recurring ? null : (r.date || null),
      notes: r.notes || '',
    }));
    const { data: inserted } = await supabase.from('schedule_entries').insert(insertRows).select('*');
    if (inserted) {
      const newEntries: ScheduleEntry[] = inserted.map((e: any) => ({
        id: e.id,
        subjectId: e.subject_id,
        plannedMinutes: e.planned_minutes,
        recurring: e.recurring,
        dayOfWeek: e.day_of_week,
        date: e.date || undefined,
        notes: e.notes || '',
      }));
      setScheduleEntries(prev => mode === 'replace' ? newEntries : [...prev, ...newEntries]);
    }
  }, [user]);

  const renameSchedulePreset = useCallback(async (presetId: string, name: string) => {
    if (!user) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    await (supabase.from('schedule_presets' as any).update({ name: trimmed }).eq('id', presetId) as any);
    setSchedulePresets(prev => prev.map(p => p.id === presetId ? { ...p, name: trimmed } : p));
  }, [user]);

  const deleteSchedulePreset = useCallback(async (presetId: string) => {
    if (!user) return;
    await (supabase.from('schedule_presets' as any).delete().eq('id', presetId) as any);
    setSchedulePresets(prev => prev.filter(p => p.id !== presetId));
  }, [user]);


  return (
    <StudyContext.Provider value={{
      subjects, scheduleEntries, cycleEntries, activeCycleIndex, completedCyclesCount, dailyProgress, studyLogs, exams, notes, loading,
      noteFont, noteSize, setNoteFont, setNoteSize,
      addSubject, updateSubject, removeSubject, addTopic, updateTopic, removeTopic, markTopicAsRead, clearTopicLastRead, reorderTopic, moveTopicToIndex,
      addScheduleEntry, updateScheduleEntry, removeScheduleEntry, clearSchedule, addStudiedTime,
      addCycleEntry, updateCycleObservations, updateCyclePlannedTime, removeCycleEntry, reorderCycleEntries, advanceCycle, regressCycle, setCompletedCyclesCount,
      getProgressForEntry, getTotalProgressForEntry, getEntriesForDate,
      addStudyLog, updateStudyLog, removeStudyLog, getTopicStats, getSubjectStats,
      addExam, removeExam, updateExam, saveExamResults,
      addNote, updateNote, removeNote,
      schedulePresets, saveSchedulePreset, applySchedulePreset, renameSchedulePreset, deleteSchedulePreset,
    }}>
      {children}
    </StudyContext.Provider>
  );
}

function loadLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error('useStudy must be used within StudyProvider');
  return ctx;
}
