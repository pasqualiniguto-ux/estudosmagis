import { useState } from 'react';
import { nowBrasilia, todayStr } from '@/lib/dateUtils';
import { useStudy } from '@/contexts/StudyContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, differenceInDays, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { CalendarIcon, Plus, Trash2, BookOpen, Clock, ExternalLink, Pencil, ChartNoAxesColumnIncreasing } from 'lucide-react';
import type { Exam, ExamKind, ExamSubjectResult } from '@/types/study';
import { calculateExamPerformance, formatPercentage, resultPercentage, validateExamResults } from '@/lib/examResults';

type DialogMode = 'upcoming' | 'performance';
type ResultInput = { total: string; correct: string };

export default function ExamReminders() {
  const { subjects, exams, addExam, removeExam, updateExam, saveExamResults } = useStudy();
  const [activeTab, setActiveTab] = useState<DialogMode>('upcoming');
  const [dialogMode, setDialogMode] = useState<DialogMode>('upcoming');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ExamKind>('prova');
  const [date, setDate] = useState<Date | undefined>();
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [url, setUrl] = useState('');
  const [questionCounts, setQuestionCounts] = useState<Record<string, number>>({});
  const [resultInputs, setResultInputs] = useState<Record<string, ResultInput>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingExamId(null);
    setName('');
    setKind('prova');
    setDate(undefined);
    setSelectedSubjects([]);
    setNotes('');
    setUrl('');
    setQuestionCounts({});
    setResultInputs({});
    setFormError('');
  };

  const openNew = (mode: DialogMode) => {
    resetForm();
    setDialogMode(mode);
    setDate(mode === 'performance' ? nowBrasilia() : undefined);
    setOpen(true);
  };

  const openEdit = (exam: Exam, mode: DialogMode) => {
    resetForm();
    setDialogMode(mode);
    setEditingExamId(exam.id);
    setName(exam.name);
    setKind(exam.kind);
    setDate(parseISO(exam.date));
    setSelectedSubjects([...exam.subjectIds]);
    setNotes(exam.notes);
    setUrl(exam.url || '');
    setQuestionCounts(exam.subjectQuestionCounts || {});
    setResultInputs(Object.fromEntries(exam.results.map(result => [
      result.subjectId,
      { total: String(result.questionsTotal), correct: String(result.questionsCorrect) },
    ])));
    setOpen(true);
  };

  const toggleSubject = (id: string) => {
    setSelectedSubjects(prev => {
      const next = prev.includes(id) ? prev.filter(subjectId => subjectId !== id) : [...prev, id];
      if (!next.includes(id)) {
        setQuestionCounts(current => {
          const copy = { ...current };
          delete copy[id];
          return copy;
        });
        setResultInputs(current => {
          const copy = { ...current };
          delete copy[id];
          return copy;
        });
      }
      return next;
    });
  };

  const updateResultInput = (subjectId: string, field: keyof ResultInput, value: string) => {
    setResultInputs(current => ({
      ...current,
      [subjectId]: { total: '', correct: '', ...current[subjectId], [field]: value },
    }));
  };

  const handleSave = async () => {
    if (!name.trim() || !date) return;
    setFormError('');

    const isPerformance = dialogMode === 'performance';
    if (isPerformance && selectedSubjects.length === 0) {
      setFormError('Selecione pelo menos uma matéria para registrar o desempenho.');
      return;
    }

    const results: ExamSubjectResult[] = selectedSubjects.map(subjectId => ({
      subjectId,
      questionsTotal: Number(resultInputs[subjectId]?.total || 0),
      questionsCorrect: Number(resultInputs[subjectId]?.correct || 0),
    }));

    if (isPerformance) {
      try {
        validateExamResults(results);
      } catch (error) {
        setFormError(error instanceof Error ? error.message : 'Confira os resultados informados.');
        return;
      }
    }

    const subjectQuestionCounts = isPerformance
      ? Object.fromEntries(results.map(result => [result.subjectId, result.questionsTotal]))
      : questionCounts;
    const data = {
      name: name.trim(),
      date: format(date, 'yyyy-MM-dd'),
      kind,
      subjectIds: selectedSubjects,
      notes,
      url: url.trim() || undefined,
      subjectQuestionCounts,
    };

    setSaving(true);
    try {
      let examId = editingExamId;
      if (examId) {
        await updateExam(examId, data);
      } else {
        examId = await addExam(data) || null;
      }
      if (!examId) throw new Error('Não foi possível salvar a avaliação.');
      if (isPerformance) await saveExamResults(examId, results);
      resetForm();
      setOpen(false);
      setActiveTab(dialogMode);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const getDaysLeft = (dateStr: string) => {
    const diff = differenceInDays(parseISO(dateStr), nowBrasilia());
    if (diff < 0) return 'Já passou';
    if (diff === 0) return 'Hoje!';
    if (diff === 1) return '1 dia';
    return `${diff} dias`;
  };

  const getDaysLeftColor = (dateStr: string) => {
    const diff = differenceInDays(parseISO(dateStr), nowBrasilia());
    if (diff < 0) return 'text-muted-foreground';
    if (diff <= 7) return 'text-destructive';
    if (diff <= 30) return 'text-performance-warning';
    return 'text-primary';
  };

  const getTotalQuestions = (exam: Exam) =>
    Object.values(exam.subjectQuestionCounts || {}).reduce((sum, count) => sum + count, 0);

  const upcomingExams = exams
    .filter(exam => exam.results.length === 0 && exam.date >= todayStr())
    .sort((a, b) => a.date.localeCompare(b.date));
  const performanceExams = exams
    .filter(exam => exam.results.length > 0 || exam.date < todayStr())
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Provas</h1>
        <Button size="sm" variant="outline" onClick={() => openNew(activeTab)}>
          <Plus className="h-4 w-4 mr-1" />
          {activeTab === 'upcoming' ? 'Nova prova' : 'Registrar desempenho'}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={value => setActiveTab(value as DialogMode)}>
        <TabsList className="grid w-full max-w-md grid-cols-2 mb-6">
          <TabsTrigger value="upcoming">Próximas provas</TabsTrigger>
          <TabsTrigger value="performance">Desempenho</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="mt-0">
          {upcomingExams.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground border-y border-border">
              <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Nenhuma prova futura cadastrada.</p>
              <Button variant="link" size="sm" onClick={() => openNew('upcoming')}>Cadastrar próxima prova</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingExams.map(exam => {
                const examSubjects = subjects.filter(subject => exam.subjectIds.includes(subject.id));
                const isExpanded = expandedId === exam.id;
                return (
                  <article key={exam.id} className="bg-card rounded-lg border border-border p-4">
                    <ExamCardHeader exam={exam} onEdit={() => openEdit(exam, 'upcoming')} onRemove={() => removeExam(exam.id)} />
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      <CalendarIcon className="h-3.5 w-3.5" />
                      <span>{format(parseISO(exam.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
                    </div>
                    <div className="flex items-center justify-between mb-3">
                      <div className={cn('flex items-center gap-1.5 text-sm font-semibold', getDaysLeftColor(exam.date))}>
                        <Clock className="h-4 w-4" />
                        <span>{getDaysLeft(exam.date)}</span>
                      </div>
                      {getTotalQuestions(exam) > 0 && (
                        <span className="text-xs text-muted-foreground font-medium">{getTotalQuestions(exam)} questões</span>
                      )}
                    </div>
                    {examSubjects.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {(isExpanded ? examSubjects : examSubjects.slice(0, 4)).map(subject => (
                          <span key={subject.id} className="text-[11px] px-2 py-0.5 rounded-sm bg-muted text-muted-foreground font-medium">
                            {subject.name}{exam.subjectQuestionCounts?.[subject.id] ? ` (${exam.subjectQuestionCounts[subject.id]}q)` : ''}
                          </span>
                        ))}
                        {!isExpanded && examSubjects.length > 4 && (
                          <Button variant="ghost" size="sm" className="h-5 px-1 text-[11px]" onClick={() => setExpandedId(exam.id)}>
                            +{examSubjects.length - 4}
                          </Button>
                        )}
                      </div>
                    )}
                    <ExamDetails exam={exam} expanded={isExpanded} onToggle={() => setExpandedId(isExpanded ? null : exam.id)} />
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="performance" className="mt-0">
          {performanceExams.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground border-y border-border">
              <ChartNoAxesColumnIncreasing className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Nenhum desempenho registrado.</p>
              <p className="text-xs mt-1">Registre provas antigas e simulados para acompanhar seus acertos por matéria.</p>
              <Button variant="link" size="sm" onClick={() => openNew('performance')}>Registrar primeiro desempenho</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {performanceExams.map(exam => {
                const performance = calculateExamPerformance(exam.results);
                const isExpanded = expandedId === exam.id;
                return (
                  <article key={exam.id} className="bg-card rounded-lg border border-border p-4">
                    <ExamCardHeader exam={exam} onEdit={() => openEdit(exam, 'performance')} onRemove={() => removeExam(exam.id)} />
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
                      <CalendarIcon className="h-3.5 w-3.5" />
                      <span>{format(parseISO(exam.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</span>
                    </div>

                    {exam.results.length > 0 ? (
                      <>
                        <div className="flex items-baseline justify-between border-y border-border py-3 mb-3">
                          <span className="text-sm text-muted-foreground">Resultado geral</span>
                          <div className="text-right">
                            <strong className="text-xl font-semibold text-foreground">{formatPercentage(performance.percentage)}</strong>
                            <span className="block text-xs text-muted-foreground">
                              {performance.questionsCorrect} acertos de {performance.questionsTotal} questões
                            </span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          {exam.results.map(result => {
                            const subject = subjects.find(item => item.id === result.subjectId);
                            return (
                              <div key={result.subjectId} className="flex items-center justify-between gap-3 text-sm">
                                <span className="text-foreground truncate">{subject?.name || 'Matéria removida'}</span>
                                <span className="text-muted-foreground whitespace-nowrap">
                                  {result.questionsCorrect}/{result.questionsTotal}
                                  <strong className="ml-2 font-medium text-foreground">{formatPercentage(resultPercentage(result.questionsCorrect, result.questionsTotal))}</strong>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="border-y border-border py-3 text-sm text-muted-foreground flex items-center justify-between gap-3">
                        <span>Desempenho ainda não registrado.</span>
                        <Button variant="link" size="sm" className="px-0" onClick={() => openEdit(exam, 'performance')}>Adicionar</Button>
                      </div>
                    )}
                    <ExamDetails exam={exam} expanded={isExpanded} onToggle={() => setExpandedId(isExpanded ? null : exam.id)} />
                  </article>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={nextOpen => { if (!saving) setOpen(nextOpen); }}>
        <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'performance'
                ? editingExamId ? 'Editar desempenho' : 'Registrar desempenho'
                : editingExamId ? 'Editar prova' : 'Nova prova'}
            </DialogTitle>
            <DialogDescription>
              {dialogMode === 'performance'
                ? 'Informe os acertos e o total de questões de cada matéria.'
                : 'Cadastre a data, as matérias e a quantidade prevista de questões.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label htmlFor="exam-kind" className="text-xs text-muted-foreground mb-1 block">Tipo de avaliação</label>
              <Select value={kind} onValueChange={value => setKind(value as ExamKind)}>
                <SelectTrigger id="exam-kind"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="prova">Prova</SelectItem>
                  <SelectItem value="simulado">Simulado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label htmlFor="exam-name" className="text-xs text-muted-foreground mb-1 block">Nome da avaliação</label>
              <Input id="exam-name" value={name} onChange={event => setName(event.target.value)} placeholder={kind === 'simulado' ? 'Ex: Simulado TRT 01' : 'Ex: Concurso TRT'} />
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Data da avaliação</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !date && 'text-muted-foreground')}>
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    {date ? format(date, 'dd/MM/yyyy') : 'Selecione a data'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={date} onSelect={setDate} initialFocus className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>

            {subjects.length > 0 && (
              <div>
                <label className="text-xs text-muted-foreground mb-2 block">
                  {dialogMode === 'performance' ? 'Desempenho por matéria' : 'Matérias exigidas e nº de questões'}
                </label>
                <div className="max-h-64 overflow-y-auto space-y-3 border border-border rounded-lg p-3">
                  {subjects.map(subject => {
                    const selected = selectedSubjects.includes(subject.id);
                    return (
                      <div key={subject.id} className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id={`subject-${subject.id}`}
                            checked={selected}
                            onCheckedChange={() => toggleSubject(subject.id)}
                            aria-label={`Selecionar ${subject.name}`}
                          />
                          <label htmlFor={`subject-${subject.id}`} className="text-sm text-foreground flex-1 truncate cursor-pointer">{subject.name}</label>
                          {selected && dialogMode === 'upcoming' && (
                            <Input
                              type="number"
                              min={0}
                              placeholder="Qtd"
                              aria-label={`Quantidade de questões de ${subject.name}`}
                              className="w-20 h-8 text-xs text-center"
                              value={questionCounts[subject.id] || ''}
                              onChange={event => setQuestionCounts(current => ({ ...current, [subject.id]: parseInt(event.target.value) || 0 }))}
                            />
                          )}
                        </div>
                        {selected && dialogMode === 'performance' && (
                          <div className="grid grid-cols-2 gap-2 pl-6">
                            <label className="text-xs text-muted-foreground">
                              Total de questões
                              <Input
                                type="number"
                                min={1}
                                step={1}
                                inputMode="numeric"
                                aria-label={`Total de questões de ${subject.name}`}
                                className="mt-1"
                                value={resultInputs[subject.id]?.total || ''}
                                onChange={event => updateResultInput(subject.id, 'total', event.target.value)}
                              />
                            </label>
                            <label className="text-xs text-muted-foreground">
                              Acertos
                              <Input
                                type="number"
                                min={0}
                                max={Number(resultInputs[subject.id]?.total) || undefined}
                                step={1}
                                inputMode="numeric"
                                aria-label={`Acertos em ${subject.name}`}
                                className="mt-1"
                                value={resultInputs[subject.id]?.correct || ''}
                                onChange={event => updateResultInput(subject.id, 'correct', event.target.value)}
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {subjects.length === 0 && dialogMode === 'performance' && (
              <p className="text-sm text-muted-foreground">Cadastre matérias antes de registrar o desempenho.</p>
            )}

            <div>
              <label htmlFor="exam-notes" className="text-xs text-muted-foreground mb-1 block">Observações (opcional)</label>
              <Textarea id="exam-notes" value={notes} onChange={event => setNotes(event.target.value)} placeholder="Anotações sobre a avaliação..." rows={3} />
            </div>

            <div>
              <label htmlFor="exam-url" className="text-xs text-muted-foreground mb-1 block">Link do edital ou banca (opcional)</label>
              <Input id="exam-url" value={url} onChange={event => setUrl(event.target.value)} placeholder="https://www.exemplo.com/edital" />
            </div>

            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <Button className="w-full" onClick={handleSave} disabled={saving || !name.trim() || !date}>
              {saving ? 'Salvando...' : dialogMode === 'performance' ? 'Salvar desempenho' : 'Salvar prova'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ExamCardHeader({ exam, onEdit, onRemove }: { exam: Exam; onEdit: () => void; onRemove: () => void }) {
  return (
    <div className="flex items-start justify-between gap-2 mb-2">
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold text-foreground text-sm truncate">{exam.name}</h2>
        <span className="text-[11px] text-muted-foreground">{exam.kind === 'simulado' ? 'Simulado' : 'Prova'}</span>
      </div>
      <div className="flex gap-1 shrink-0">
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" aria-label={`Editar ${exam.name}`} onClick={onEdit}>
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" aria-label={`Excluir ${exam.name}`} onClick={onRemove}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function ExamDetails({ exam, expanded, onToggle }: { exam: Exam; expanded: boolean; onToggle: () => void }) {
  if (!exam.notes && !exam.url) return null;
  return (
    <div className="mt-3 border-t border-border pt-2">
      <Button variant="ghost" size="sm" className="h-6 px-0 text-xs text-muted-foreground" onClick={onToggle}>
        {expanded ? 'Ocultar detalhes' : 'Ver detalhes'}
      </Button>
      {expanded && exam.notes && <p className="mt-2 text-xs text-muted-foreground whitespace-pre-wrap">{exam.notes}</p>}
      {expanded && exam.url && (
        <a
          href={exam.url.startsWith('http') ? exam.url : `https://${exam.url}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex items-center gap-1.5 text-xs text-primary hover:underline"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Acessar edital / banca
        </a>
      )}
    </div>
  );
}
