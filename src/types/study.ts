export type SubjectCategory = 'specific' | 'general';

export interface Subject {
  id: string;
  name: string;
  color?: string;
  pdfUrl?: string;
  webUrl?: string;
  category: SubjectCategory;
  topics: Topic[];
}

export interface Topic {
  id: string;
  name: string;
  pdfUrl?: string;
  webUrl?: string;
  lastReadAt?: string; // ISO timestamp of last manual read/review mark
  parentId?: string; // subtópico: id do assunto pai
}

export interface ScheduleEntry {
  id: string;
  subjectId: string;
  plannedMinutes: number;
  recurring: boolean;
  dayOfWeek: number; // 0=Mon, 1=Tue ... 6=Sun
  date?: string; // YYYY-MM-DD for one-time entries
  notes?: string;
}

export interface CycleEntry {
  id: string;
  subjectId: string;
  plannedMinutes: number | null;
  order: number;
  notes?: string;
}

export interface DailyProgress {
  id: string;
  entryId: string;
  subjectId?: string;
  date: string; // YYYY-MM-DD
  studiedSeconds: number;
}

export interface StudyLog {
  id: string;
  subjectId: string;
  topicId: string;
  topicName: string;
  date: string;
  timeStudiedSeconds: number;
  questionsCorrect: number;
  questionsWrong: number;
  scheduleEntryId: string;
  notes?: string;
}

export type ExamKind = 'prova' | 'simulado';

export interface ExamSubjectResult {
  subjectId: string;
  questionsTotal: number;
  questionsCorrect: number;
}

export interface Exam {
  id: string;
  name: string;
  date: string;
  kind: ExamKind;
  subjectIds: string[];
  notes: string;
  url?: string;
  subjectQuestionCounts?: Record<string, number>;
  results: ExamSubjectResult[];
}

export interface NoteBlock {
  id: string;
  text: string;
  level: number;
  collapsed?: boolean;
  type?: 'text' | 'h1' | 'h2' | 'h3';
}

export interface Note {
  id: string;
  subjectId?: string;
  title: string;
  content: string; // Will store JSON.stringify(NoteBlock[])
  createdAt: string;
  updatedAt: string;
}
