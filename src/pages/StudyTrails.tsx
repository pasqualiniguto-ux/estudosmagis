import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { ChevronDown, ChevronRight, Loader2, Plus, Trash2, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import AppNavigation from '@/components/AppNavigation';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  formatTaskCompletionDate,
  getTrailProgress,
  normalizeImportedTrails,
  type StudyTrail,
  type StudyTrailTask,
} from '@/lib/studyTrails';

async function getUserId() {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error('Sessão expirada. Entre novamente.');
  return data.user.id;
}

async function loadStudyTrails(): Promise<StudyTrail[]> {
  const [trailsResult, tasksResult] = await Promise.all([
    supabase.from('study_trails').select('*').order('sort_order', { ascending: true }).order('id', { ascending: true }),
    supabase.from('study_trail_tasks').select('*').order('sort_order', { ascending: true }).order('id', { ascending: true }),
  ]);
  if (trailsResult.error) throw trailsResult.error;
  if (tasksResult.error) throw tasksResult.error;

  const tasks: StudyTrailTask[] = (tasksResult.data ?? []).map((row) => ({
    id: row.id,
    trailId: row.trail_id,
    taskNumber: row.task_number,
    subject: row.subject,
    topic: row.topic,
    exercise: row.exercise,
    sourceProgress: row.source_progress,
    done: row.done,
    completedAt: row.completed_at,
    sortOrder: row.sort_order,
  }));

  return (trailsResult.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
    tasks: tasks.filter((task) => task.trailId === row.id),
  }));
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Não consegui ler o arquivo.'));
    reader.readAsDataURL(file);
  });
}

export default function StudyTrails() {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [expandedTrails, setExpandedTrails] = useState<Record<string, boolean>>({});
  const [addTrailOpen, setAddTrailOpen] = useState(false);
  const [newTrailName, setNewTrailName] = useState('');
  const [addTaskTrailId, setAddTaskTrailId] = useState<string | null>(null);
  const [newTaskSubject, setNewTaskSubject] = useState('');
  const [newTaskTopic, setNewTaskTopic] = useState('');
  const [newTaskExercise, setNewTaskExercise] = useState('');
  const [trailToDelete, setTrailToDelete] = useState<StudyTrail | null>(null);

  const trailsQuery = useQuery({ queryKey: ['study-trails'], queryFn: loadStudyTrails });
  const trails = trailsQuery.data ?? [];
  const invalidateTrails = () => queryClient.invalidateQueries({ queryKey: ['study-trails'] });
  const showError = (error: unknown, title: string) => {
    toast({ title, description: error instanceof Error ? error.message : 'Tente novamente.', variant: 'destructive' });
  };

  const toggleMutation = useMutation({
    mutationFn: async (task: StudyTrailTask) => {
      const done = !task.done;
      const { error } = await supabase
        .from('study_trail_tasks')
        .update({ done, completed_at: done ? new Date().toISOString() : null })
        .eq('id', task.id);
      if (error) throw error;
    },
    onSuccess: invalidateTrails,
    onError: (error) => showError(error, 'Erro ao atualizar a tarefa'),
  });

  const addTrailMutation = useMutation({
    mutationFn: async (name: string) => {
      const userId = await getUserId();
      const { error } = await supabase.from('study_trails').insert({ user_id: userId, name, sort_order: trails.length });
      if (error) throw error;
    },
    onSuccess: () => {
      setAddTrailOpen(false);
      setNewTrailName('');
      invalidateTrails();
      toast({ title: 'Trilha adicionada' });
    },
    onError: (error) => showError(error, 'Erro ao adicionar a trilha'),
  });

  const addTaskMutation = useMutation({
    mutationFn: async (input: { trailId: string; subject: string; topic: string; exercise: string }) => {
      const userId = await getUserId();
      const trail = trails.find((item) => item.id === input.trailId);
      const highestNumber = Math.max(0, ...trails.flatMap((item) => item.tasks.map((task) => task.taskNumber ?? 0)));
      const { error } = await supabase.from('study_trail_tasks').insert({
        user_id: userId,
        trail_id: input.trailId,
        task_number: highestNumber + 1,
        subject: input.subject,
        topic: input.topic,
        exercise: input.exercise,
        source_progress: '',
        sort_order: trail?.tasks.length ?? 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setAddTaskTrailId(null);
      setNewTaskSubject('');
      setNewTaskTopic('');
      setNewTaskExercise('');
      invalidateTrails();
      toast({ title: 'Tarefa adicionada' });
    },
    onError: (error) => showError(error, 'Erro ao adicionar a tarefa'),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase.from('study_trail_tasks').delete().eq('id', taskId);
      if (error) throw error;
    },
    onSuccess: invalidateTrails,
    onError: (error) => showError(error, 'Erro ao excluir a tarefa'),
  });

  const deleteTrailMutation = useMutation({
    mutationFn: async (trailId: string) => {
      const { error } = await supabase.from('study_trails').delete().eq('id', trailId);
      if (error) throw error;
    },
    onSuccess: () => {
      setTrailToDelete(null);
      invalidateTrails();
      toast({ title: 'Trilha excluída' });
    },
    onError: (error) => showError(error, 'Erro ao excluir a trilha'),
  });

  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        throw new Error('Selecione um arquivo PDF.');
      }
      if (file.size > 20 * 1024 * 1024) throw new Error('O PDF deve ter no máximo 20 MB.');
      const pdf = await fileToDataUrl(file);
      const { data, error } = await supabase.functions.invoke('parse-study-trails', {
        body: { pdf, filename: file.name },
      });
      if (error) {
        let message = error.message;
        if (error instanceof FunctionsHttpError) {
          try {
            const details = await error.context.json() as { error?: string };
            message = details.error || message;
          } catch {
            // Keep the function's original error message.
          }
        }
        throw new Error(message);
      }

      const importedTrails = normalizeImportedTrails(data);
      const userId = await getUserId();
      const insertedTrailIds: string[] = [];
      try {
        for (const [trailIndex, importedTrail] of importedTrails.entries()) {
          const { data: insertedTrail, error: trailError } = await supabase
            .from('study_trails')
            .insert({ user_id: userId, name: importedTrail.name, sort_order: trails.length + trailIndex })
            .select('id')
            .single();
          if (trailError) throw trailError;
          insertedTrailIds.push(insertedTrail.id);

          if (importedTrail.tasks.length > 0) {
            const rows = importedTrail.tasks.map((task, taskIndex) => ({
              user_id: userId,
              trail_id: insertedTrail.id,
              task_number: task.number,
              subject: task.subject,
              topic: task.topic,
              exercise: task.exercise,
              source_progress: task.progress,
              sort_order: taskIndex,
            }));
            const { error: tasksError } = await supabase.from('study_trail_tasks').insert(rows);
            if (tasksError) throw tasksError;
          }
        }
      } catch (error) {
        if (insertedTrailIds.length > 0) {
          await supabase.from('study_trails').delete().in('id', insertedTrailIds);
        }
        throw error;
      }
      return importedTrails;
    },
    onSuccess: (importedTrails) => {
      setExpandedTrails({});
      invalidateTrails();
      toast({
        title: 'Trilhas importadas',
        description: `${importedTrails.length} trilhas e ${importedTrails.reduce((sum, trail) => sum + trail.tasks.length, 0)} tarefas organizadas conforme o PDF.`,
      });
    },
    onError: (error) => showError(error, 'Não consegui importar o PDF'),
    onSettled: () => {
      if (fileRef.current) fileRef.current.value = '';
    },
  });

  const overallProgress = getTrailProgress(trails.flatMap((trail) => trail.tasks));
  const openAddTask = (trailId: string) => {
    setAddTaskTrailId(trailId);
    setNewTaskSubject('');
    setNewTaskTopic('');
    setNewTaskExercise('');
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      <AppNavigation />
      <main className="container max-w-4xl py-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-foreground">Trilhas</h1>
            <p className="mt-1 text-sm text-muted-foreground">Controle suas tarefas de estudo semanais.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              aria-label="Arquivo PDF das trilhas"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) importMutation.mutate(file);
              }}
            />
            <Button variant="outline" size="sm" disabled={importMutation.isPending} onClick={() => fileRef.current?.click()}>
              {importMutation.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Upload className="mr-1 h-4 w-4" />}
              {importMutation.isPending ? 'Importando...' : 'Importar PDF'}
            </Button>
            <Button size="sm" onClick={() => setAddTrailOpen(true)}>
              <Plus className="mr-1 h-4 w-4" /> Nova trilha
            </Button>
          </div>
        </div>

        {trails.length > 0 && (
          <div className="mb-5 rounded-lg border border-border bg-card p-3">
            <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
              <span>Progresso geral</span>
              <span>{overallProgress.done} de {overallProgress.total} tarefas · {overallProgress.percentage}%</span>
            </div>
            <Progress value={overallProgress.percentage} className="h-1.5" aria-label="Progresso geral das trilhas" />
          </div>
        )}

        {trailsQuery.isLoading && <p className="py-10 text-center text-sm text-muted-foreground">Carregando trilhas...</p>}
        {trailsQuery.isError && (
          <div className="rounded-lg border border-border p-4 text-sm">
            <p className="text-foreground">Não consegui carregar suas trilhas.</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => trailsQuery.refetch()}>Tentar novamente</Button>
          </div>
        )}
        {!trailsQuery.isLoading && !trailsQuery.isError && trails.length === 0 && (
          <div className="rounded-lg border border-dashed border-border py-12 text-center">
            <p className="text-sm font-medium text-foreground">Nenhuma trilha cadastrada</p>
            <p className="mt-1 text-sm text-muted-foreground">Importe um PDF ou crie uma trilha para começar.</p>
          </div>
        )}

        <div className="space-y-3">
          {trails.map((trail, trailIndex) => {
            const progress = getTrailProgress(trail.tasks);
            const expanded = expandedTrails[trail.id] ?? trailIndex === 0;
            return (
              <section key={trail.id} className="rounded-lg border border-border bg-card" aria-label={trail.name}>
                <div className="flex items-center gap-1 p-3">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    aria-expanded={expanded}
                    aria-label={`${expanded ? 'Ocultar' : 'Mostrar'} tarefas de ${trail.name}`}
                    onClick={() => setExpandedTrails((current) => ({ ...current, [trail.id]: !expanded }))}
                  >
                    {expanded ? <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                    <span className="truncate text-sm font-medium text-foreground">{trail.name}</span>
                    <span className="hidden text-xs text-muted-foreground sm:inline">Trilha semanal</span>
                  </button>
                  <span className="shrink-0 text-xs text-muted-foreground">{progress.done}/{progress.total}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                    aria-label={`Excluir ${trail.name}`}
                    onClick={() => setTrailToDelete(trail)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                <div className="px-3 pb-3">
                  <Progress value={progress.percentage} className="h-1.5" aria-label={`Progresso de ${trail.name}`} />
                </div>
                {expanded && (
                  <div className="border-t border-border px-3">
                    {trail.tasks.length === 0 ? (
                      <p className="py-4 text-center text-xs text-muted-foreground">Nenhuma tarefa nesta trilha.</p>
                    ) : (
                      <ul>
                        {trail.tasks.map((task) => {
                          const completionDate = formatTaskCompletionDate(task.completedAt);
                          const taskLabel = task.taskNumber ?? task.topic;
                          return (
                            <li key={task.id} className="flex gap-3 border-b border-border/60 py-3 last:border-0">
                              <Checkbox
                                checked={task.done}
                                disabled={toggleMutation.isPending}
                                aria-label={`${task.done ? 'Reabrir' : 'Concluir'} tarefa ${taskLabel}`}
                                className="mt-0.5"
                                onCheckedChange={() => toggleMutation.mutate(task)}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start gap-2">
                                  {task.taskNumber !== null && <span className="shrink-0 text-xs text-muted-foreground">#{task.taskNumber}</span>}
                                  <p className={`text-sm ${task.done ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{task.topic}</p>
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {task.subject || 'Sem disciplina'}
                                  {task.exercise && ` · Exerc.: ${task.exercise}`}
                                  {task.sourceProgress && ` · Progresso: ${task.sourceProgress}`}
                                </p>
                                {task.done && completionDate && <p className="mt-1 text-xs text-muted-foreground">Concluída em {completionDate}</p>}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                                aria-label={`Excluir tarefa ${taskLabel}`}
                                disabled={deleteTaskMutation.isPending}
                                onClick={() => deleteTaskMutation.mutate(task.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <Button variant="ghost" size="sm" className="my-2 text-xs" onClick={() => openAddTask(trail.id)}>
                      <Plus className="mr-1 h-3.5 w-3.5" /> Adicionar tarefa
                    </Button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </main>

      <Dialog open={addTrailOpen} onOpenChange={setAddTrailOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Nova trilha</DialogTitle>
            <DialogDescription>Crie uma trilha semanal para organizar suas tarefas.</DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="trail-name">Nome da trilha</Label>
            <Input id="trail-name" className="mt-1" value={newTrailName} onChange={(event) => setNewTrailName(event.target.value)} placeholder="Ex: Trilha 01" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddTrailOpen(false)}>Cancelar</Button>
            <Button disabled={!newTrailName.trim() || addTrailMutation.isPending} onClick={() => addTrailMutation.mutate(newTrailName.trim())}>
              {addTrailMutation.isPending ? 'Adicionando...' : 'Adicionar trilha'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addTaskTrailId !== null} onOpenChange={(open) => !open && setAddTaskTrailId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova tarefa</DialogTitle>
            <DialogDescription>Adicione uma tarefa à trilha selecionada.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="task-subject">Disciplina</Label>
              <Input id="task-subject" className="mt-1" value={newTaskSubject} onChange={(event) => setNewTaskSubject(event.target.value)} placeholder="Ex: Direito Constitucional" />
            </div>
            <div>
              <Label htmlFor="task-topic">Tema da aula</Label>
              <Input id="task-topic" className="mt-1" value={newTaskTopic} onChange={(event) => setNewTaskTopic(event.target.value)} placeholder="Ex: Direitos fundamentais" />
            </div>
            <div>
              <Label htmlFor="task-exercise">Exercícios (opcional)</Label>
              <Input id="task-exercise" className="mt-1" value={newTaskExercise} onChange={(event) => setNewTaskExercise(event.target.value)} placeholder="Ex: 20 questões" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddTaskTrailId(null)}>Cancelar</Button>
            <Button
              disabled={!newTaskTopic.trim() || !addTaskTrailId || addTaskMutation.isPending}
              onClick={() => addTaskTrailId && addTaskMutation.mutate({ trailId: addTaskTrailId, subject: newTaskSubject.trim(), topic: newTaskTopic.trim(), exercise: newTaskExercise.trim() })}
            >
              {addTaskMutation.isPending ? 'Adicionando...' : 'Adicionar tarefa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={trailToDelete !== null} onOpenChange={(open) => !open && setTrailToDelete(null)}>
        <AlertDialogContent className="sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir trilha?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso excluirá {trailToDelete?.name} e todas as suas tarefas. Não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => trailToDelete && deleteTrailMutation.mutate(trailToDelete.id)}
            >
              Excluir trilha
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
