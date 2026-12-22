import { useState } from 'react';
import { CheckCircle2, Circle, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import AppNavigation from '@/components/AppNavigation';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useStudy } from '@/contexts/StudyContext';
import { useToast } from '@/hooks/use-toast';

function topicLines(value: string) {
  return value.split('\n').map(line => line.trim()).filter(Boolean);
}

export function formatLastStudyDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(value));
}

type DeleteTarget =
  | { type: 'subject'; subjectId: string; name: string }
  | { type: 'topic'; subjectId: string; topicId: string; name: string };

export default function TopicGoals() {
  const {
    subjects,
    loading,
    addSubject,
    updateSubject,
    removeSubject,
    addTopic,
    updateTopic,
    removeTopic,
    markTopicAsRead,
    clearTopicLastRead,
  } = useStudy();
  const { toast } = useToast();

  const [addingSubject, setAddingSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectTopics, setNewSubjectTopics] = useState('');
  const [savingSubject, setSavingSubject] = useState(false);

  const [addTopicsSubjectId, setAddTopicsSubjectId] = useState<string | null>(null);
  const [newTopics, setNewTopics] = useState('');
  const [savingTopics, setSavingTopics] = useState(false);

  const [editingSubject, setEditingSubject] = useState<{ id: string; name: string } | null>(null);
  const [editingTopic, setEditingTopic] = useState<{ subjectId: string; topicId: string; name: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [pendingTopicId, setPendingTopicId] = useState<string | null>(null);

  const totalTopics = subjects.reduce((sum, subject) => sum + subject.topics.length, 0);
  const completedTopics = subjects.reduce(
    (sum, subject) => sum + subject.topics.filter(topic => topic.lastReadAt).length,
    0,
  );
  const overallPercentage = totalTopics ? (completedTopics / totalTopics) * 100 : 0;

  const handleAddSubject = async () => {
    const name = newSubjectName.trim();
    if (!name || savingSubject) return;
    setSavingSubject(true);
    const subjectId = await addSubject(name);
    if (!subjectId) {
      toast({ title: 'Não foi possível adicionar a matéria', variant: 'destructive' });
      setSavingSubject(false);
      return;
    }

    let failedTopics = 0;
    for (const topicName of topicLines(newSubjectTopics)) {
      const added = await addTopic(subjectId, topicName);
      if (!added) failedTopics += 1;
    }

    setAddingSubject(false);
    setNewSubjectName('');
    setNewSubjectTopics('');
    setSavingSubject(false);
    toast({
      title: 'Matéria adicionada',
      description: failedTopics ? `${failedTopics} assunto(s) não puderam ser adicionados.` : undefined,
      variant: failedTopics ? 'destructive' : 'default',
    });
  };

  const handleAddTopics = async () => {
    if (!addTopicsSubjectId || savingTopics) return;
    const lines = topicLines(newTopics);
    if (!lines.length) return;
    setSavingTopics(true);
    let addedCount = 0;
    for (const topicName of lines) {
      const added = await addTopic(addTopicsSubjectId, topicName);
      if (added) addedCount += 1;
    }
    setSavingTopics(false);
    if (!addedCount) {
      toast({ title: 'Não foi possível adicionar os assuntos', variant: 'destructive' });
      return;
    }
    setAddTopicsSubjectId(null);
    setNewTopics('');
    toast({
      title: `${addedCount} assunto(s) adicionado(s)`,
      description: addedCount < lines.length ? 'Alguns assuntos não puderam ser adicionados.' : undefined,
      variant: addedCount < lines.length ? 'destructive' : 'default',
    });
  };

  const toggleGoal = async (subjectId: string, topicId: string, completed: boolean, topicName: string) => {
    setPendingTopicId(topicId);
    const saved = completed
      ? await clearTopicLastRead(subjectId, topicId)
      : await markTopicAsRead(subjectId, topicId);
    setPendingTopicId(null);
    if (!saved) {
      toast({ title: 'Não foi possível atualizar a meta', variant: 'destructive' });
      return;
    }
    toast({
      title: completed ? 'Meta reaberta' : 'Meta concluída',
      description: completed ? topicName : `Último estudo de “${topicName}” registrado hoje.`,
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'subject') {
      removeSubject(deleteTarget.subjectId);
    } else {
      removeTopic(deleteTarget.subjectId, deleteTarget.topicId);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-0">
      <AppNavigation />
      <main className="container max-w-3xl py-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold text-foreground">Metas por assunto</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Marque um assunto como estudado para registrar a data do último estudo.
            </p>
          </div>
          <Button size="sm" onClick={() => setAddingSubject(true)}>
            <Plus className="mr-1 h-4 w-4" /> Nova matéria
          </Button>
        </div>

        {!loading && totalTopics > 0 && (
          <section className="mb-6" aria-label="Progresso geral">
            <div className="mb-2 flex justify-between text-xs text-muted-foreground">
              <span>Progresso geral</span>
              <span>{completedTopics} de {totalTopics} concluídos</span>
            </div>
            <Progress value={overallPercentage} className="h-1.5" />
          </section>
        )}

        {loading ? (
          <p className="py-12 text-center text-sm text-muted-foreground">Carregando metas...</p>
        ) : subjects.length === 0 ? (
          <div className="border-y border-border py-12 text-center">
            <p className="text-sm font-medium text-foreground">Nenhuma matéria cadastrada</p>
            <p className="mt-1 text-sm text-muted-foreground">Adicione uma matéria e seus assuntos para começar.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {subjects.map(subject => {
              const doneCount = subject.topics.filter(topic => topic.lastReadAt).length;
              const percentage = subject.topics.length ? (doneCount / subject.topics.length) * 100 : 0;
              return (
                <section key={subject.id} className="rounded-lg border border-border bg-card" aria-label={subject.name}>
                  <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: subject.color || 'hsl(var(--muted-foreground))' }} />
                        <h2 className="truncate text-sm font-semibold text-foreground">{subject.name}</h2>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {subject.topics.length ? `${doneCount} de ${subject.topics.length} assuntos concluídos` : 'Nenhum assunto cadastrado'}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setAddTopicsSubjectId(subject.id); setNewTopics(''); }}>
                      <Plus className="mr-1 h-3.5 w-3.5" /> Assuntos
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" aria-label={`Editar matéria ${subject.name}`} onClick={() => setEditingSubject({ id: subject.id, name: subject.name })}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" aria-label={`Excluir matéria ${subject.name}`} onClick={() => setDeleteTarget({ type: 'subject', subjectId: subject.id, name: subject.name })}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    {subject.topics.length > 0 && <Progress value={percentage} className="h-1 w-full" />}
                  </div>

                  {subject.topics.length > 0 && (
                    <ul>
                      {subject.topics.map(topic => {
                        const completed = Boolean(topic.lastReadAt);
                        const pending = pendingTopicId === topic.id;
                        return (
                          <li key={topic.id} className="flex items-center gap-3 border-b border-border/60 px-3 py-3 last:border-b-0">
                            <button
                              type="button"
                              className={`shrink-0 ${completed ? 'text-primary' : 'text-muted-foreground'}`}
                              aria-label={completed ? `Reabrir meta ${topic.name}` : `Concluir meta ${topic.name}`}
                              disabled={pending}
                              onClick={() => toggleGoal(subject.id, topic.id, completed, topic.name)}
                            >
                              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : completed ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-medium ${completed ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{topic.name}</p>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {topic.lastReadAt ? `Último estudo: ${formatLastStudyDate(topic.lastReadAt)}` : 'Ainda não estudado'}
                              </p>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground" aria-label={`Editar assunto ${topic.name}`} onClick={() => setEditingTopic({ subjectId: subject.id, topicId: topic.id, name: topic.name })}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive" aria-label={`Excluir assunto ${topic.name}`} onClick={() => setDeleteTarget({ type: 'topic', subjectId: subject.id, topicId: topic.id, name: topic.name })}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>

      <Dialog open={addingSubject} onOpenChange={setAddingSubject}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nova matéria</DialogTitle>
            <DialogDescription>Cadastre a matéria e, se quiser, seus assuntos na mesma etapa.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-goal-subject">Matéria</Label>
              <Input id="new-goal-subject" value={newSubjectName} onChange={event => setNewSubjectName(event.target.value)} placeholder="Ex: Direito Constitucional" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-goal-topics">Assuntos (um por linha)</Label>
              <Textarea id="new-goal-topics" value={newSubjectTopics} onChange={event => setNewSubjectTopics(event.target.value)} placeholder={'Princípios fundamentais\nDireitos e deveres individuais'} rows={5} />
            </div>
            <Button className="w-full" disabled={!newSubjectName.trim() || savingSubject} onClick={handleAddSubject}>
              {savingSubject && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Adicionar matéria
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(addTopicsSubjectId)} onOpenChange={open => { if (!open) setAddTopicsSubjectId(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar assuntos</DialogTitle>
            <DialogDescription>Escreva um assunto por linha.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="additional-goal-topics">Assuntos</Label>
              <Textarea id="additional-goal-topics" value={newTopics} onChange={event => setNewTopics(event.target.value)} rows={5} autoFocus />
            </div>
            <Button className="w-full" disabled={!topicLines(newTopics).length || savingTopics} onClick={handleAddTopics}>
              {savingTopics && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Adicionar assuntos
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingSubject)} onOpenChange={open => { if (!open) setEditingSubject(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar matéria</DialogTitle>
            <DialogDescription>Altere o nome da matéria.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Label htmlFor="edit-goal-subject">Matéria</Label>
            <Input id="edit-goal-subject" value={editingSubject?.name ?? ''} onChange={event => setEditingSubject(current => current ? { ...current, name: event.target.value } : current)} />
            <Button className="w-full" disabled={!editingSubject?.name.trim()} onClick={() => { if (editingSubject) updateSubject(editingSubject.id, { name: editingSubject.name.trim() }); setEditingSubject(null); }}>Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingTopic)} onOpenChange={open => { if (!open) setEditingTopic(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar assunto</DialogTitle>
            <DialogDescription>Altere o nome desta meta de estudo.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Label htmlFor="edit-goal-topic">Assunto</Label>
            <Input id="edit-goal-topic" value={editingTopic?.name ?? ''} onChange={event => setEditingTopic(current => current ? { ...current, name: event.target.value } : current)} />
            <Button className="w-full" disabled={!editingTopic?.name.trim()} onClick={() => { if (editingTopic) updateTopic(editingTopic.subjectId, editingTopic.topicId, { name: editingTopic.name.trim() }); setEditingTopic(null); }}>Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent className="sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>{deleteTarget?.type === 'subject' ? 'Excluir matéria?' : 'Excluir assunto?'}</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === 'subject'
                ? `“${deleteTarget.name}” e todos os seus assuntos serão removidos. Essa ação não pode ser desfeita.`
                : `A meta “${deleteTarget?.name}” e seu registro de último estudo serão removidos.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
