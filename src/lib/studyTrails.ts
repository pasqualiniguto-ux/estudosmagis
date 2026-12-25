export interface StudyTrailTask {
  id: string;
  trailId: string;
  taskNumber: number | null;
  subject: string;
  topic: string;
  exercise: string;
  sourceProgress: string;
  done: boolean;
  completedAt: string | null;
  sortOrder: number;
}

export interface StudyTrail {
  id: string;
  name: string;
  sortOrder: number;
  tasks: StudyTrailTask[];
}

export interface ImportedStudyTrailTask {
  number: number | null;
  subject: string;
  topic: string;
  exercise: string;
  progress: string;
}

export interface ImportedStudyTrail {
  name: string;
  tasks: ImportedStudyTrailTask[];
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('O documento não contém trilhas válidas.');
  }
  return value as Record<string, unknown>;
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`O documento contém uma tarefa sem ${field}.`);
  }
  return value.trim();
}

function optionalText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeImportedTrails(value: unknown): ImportedStudyTrail[] {
  const root = asRecord(value);
  const rawTrails = root.trails;
  if (!Array.isArray(rawTrails)) throw new Error('Nenhuma trilha foi encontrada no documento.');

  const trails = rawTrails.map((rawTrail) => {
    const trail = asRecord(rawTrail);
    const name = requiredText(trail.name, 'nome');
    if (!Array.isArray(trail.tasks)) throw new Error(`A trilha ${name} não contém uma lista de tarefas.`);

    const tasks = trail.tasks.map((rawTask) => {
      const task = asRecord(rawTask);
      const number = task.number;
      if (number !== null && (typeof number !== 'number' || !Number.isInteger(number))) {
        throw new Error(`A trilha ${name} contém uma tarefa com número inválido.`);
      }
      return {
        number: typeof number === 'number' ? number : null,
        subject: optionalText(task.subject),
        topic: requiredText(task.topic, 'tema'),
        exercise: optionalText(task.exercise),
        progress: optionalText(task.progress),
      };
    });

    return { name, tasks };
  });

  if (!trails.length) throw new Error('Nenhuma trilha foi encontrada no documento.');
  return trails;
}

export function getTrailProgress(tasks: Pick<StudyTrailTask, 'done'>[]) {
  const total = tasks.length;
  const done = tasks.filter((task) => task.done).length;
  return {
    total,
    done,
    percentage: total === 0 ? 0 : Math.round((done / total) * 100),
  };
}

export function formatTaskCompletionDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(date);
}
