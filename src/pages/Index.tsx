import { useState } from 'react';
import AppNavigation from '@/components/AppNavigation';
import StudyTimer from '@/components/StudyTimer';
import { useStudy } from '@/contexts/StudyContext';
import { CycleEntry } from '@/types/study';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Play, Plus, Clock, ClipboardList, Trash2, ArrowRight, ArrowLeft, RotateCw, RotateCcw, BookOpen, Pencil, MessageSquare, StickyNote } from 'lucide-react';
import FixedCycleItems from '@/components/FixedCycleItems';
import CycleEntryTimes from '@/components/CycleEntryTimes';

function fmtTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0 && m > 0) return `${h}h${String(m).padStart(2, '0')}min`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
}

function fmtPlanned(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h${String(m).padStart(2, '0')}`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
}

import { todayStr as getTodayStr } from '@/lib/dateUtils';

export default function Index() {
  const { subjects, cycleEntries, activeCycleIndex, completedCyclesCount, studyLogs, updateStudyLog, removeStudyLog, addCycleEntry, updateCycleObservations, updateCyclePlannedTime, removeCycleEntry, addStudiedTime, addStudyLog, getProgressForEntry, getTotalProgressForEntry, advanceCycle, regressCycle, setCompletedCyclesCount } = useStudy();

  const [plannedEntry, setPlannedEntry] = useState<CycleEntry | null>(null);
  const [plannedHours, setPlannedHours] = useState('0');
  const [plannedMins, setPlannedMins] = useState('0');
  const [savingPlanned, setSavingPlanned] = useState(false);
  const [plannedError, setPlannedError] = useState('');
  const plannedTotal = Number(plannedHours) * 60 + Number(plannedMins);
  const validPlanned = plannedHours.trim() !== '' && plannedMins.trim() !== ''
    && Number.isInteger(Number(plannedHours)) && Number(plannedHours) >= 0
    && Number.isInteger(Number(plannedMins)) && Number(plannedMins) >= 0 && Number(plannedMins) <= 59
    && plannedTotal > 0 && plannedTotal <= 2147483647;

  const savePlannedTime = async () => {
    if (!plannedEntry || savingPlanned || !validPlanned) return;
    setSavingPlanned(true);
    setPlannedError('');
    try {
      await updateCyclePlannedTime(plannedEntry.id, plannedTotal);
      setPlannedEntry(null);
    } catch {
      setPlannedError('Não foi possível salvar o tempo previsto. Tente novamente.');
    } finally {
      setSavingPlanned(false);
    }
  };

  const [noteEntry, setNoteEntry] = useState<CycleEntry | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [noteError, setNoteError] = useState('');

  const saveObservations = async (text: string) => {
    if (!noteEntry || savingNotes) return;
    setSavingNotes(true);
    setNoteError('');
    try {
      await updateCycleObservations(noteEntry.id, text);
      setNoteEntry(null);
    } catch {
      setNoteError('Não foi possível salvar as observações. Tente novamente.');
    } finally {
      setSavingNotes(false);
    }
  };

  // Observation editor
  const [editObsLog, setEditObsLog] = useState<{ id: string; topicName: string; notes: string } | null>(null);
  const [obsText, setObsText] = useState('');

  const todayStr = getTodayStr();

  // Add block state
  const [addSubjectId, setAddSubjectId] = useState('');
  const [addUntimed, setAddUntimed] = useState(false);
  const [addHours, setAddHours] = useState(1);
  const [addMinutes, setAddMinutes] = useState(0);
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState('');

  // Timer
  const [timerEntry, setTimerEntry] = useState<CycleEntry | null>(null);

  // Manual time
  const [manualEntry, setManualEntry] = useState<CycleEntry | null>(null);
  const [manualHours, setManualHours] = useState(0);
  const [manualMins, setManualMins] = useState(0);

  // Manual log
  const [logEntry, setLogEntry] = useState<CycleEntry | null>(null);
  const [logTopicId, setLogTopicId] = useState('');
  const [logCorrect, setLogCorrect] = useState(0);
  const [logWrong, setLogWrong] = useState(0);
  const [logTimeH, setLogTimeH] = useState(0);
  const [logTimeM, setLogTimeM] = useState(0);

  const handleAddBlock = async () => {
    if (!addSubjectId || addSaving) return;
    const totalMin = addHours * 60 + addMinutes;
    if (!addUntimed && totalMin <= 0) return;
    setAddSaving(true);
    setAddError('');
    try {
      await addCycleEntry(addSubjectId, addUntimed ? null : totalMin);
      setAddSubjectId('');
      setAddHours(1);
      setAddMinutes(0);
    } catch {
      setAddError('Não foi possível adicionar a matéria. Tente novamente.');
    } finally {
      setAddSaving(false);
    }
  };

  const handleManualTime = () => {
    if (!manualEntry) return;
    const totalSec = manualHours * 3600 + manualMins * 60;
    if (totalSec > 0) addStudiedTime(manualEntry.id, todayStr, totalSec);
    setManualEntry(null);
    setManualHours(0);
    setManualMins(0);
  };

  const handleManualLog = () => {
    if (!logEntry) return;
    const subject = subjects.find(s => s.id === logEntry.subjectId);
    const topic = subject?.topics.find(t => t.id === logTopicId);
    const timeSec = logTimeH * 3600 + logTimeM * 60;
    if (timeSec > 0) addStudiedTime(logEntry.id, todayStr, timeSec);
    addStudyLog({
      subjectId: logEntry.subjectId,
      topicId: logTopicId || '',
      topicName: topic?.name || '',
      date: todayStr,
      timeStudiedSeconds: timeSec,
      questionsCorrect: logCorrect,
      questionsWrong: logWrong,
      scheduleEntryId: logEntry.id,
    });
    setLogEntry(null);
    resetLogForm();
  };

  const resetLogForm = () => {
    setLogTopicId('');
    setLogCorrect(0);
    setLogWrong(0);
    setLogTimeH(0);
    setLogTimeM(0);
  };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <AppNavigation />
      <main className="container py-6 md:py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-foreground">Ciclo de Estudos</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Adicionar Bloco e Gerenciamento */}
          <div className="col-span-1 border-b lg:border-b-0 lg:border-r pb-6 lg:pb-0 lg:pr-8 h-fit">
            <h2 className="text-base font-medium mb-4">Adicionar ao Ciclo</h2>
            {subjects.length === 0 ? (
              <p className="text-sm text-muted-foreground">Adicione matérias na aba "Matérias" primeiro.</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Matéria</label>
                  <Select value={addSubjectId} onValueChange={setAddSubjectId}>
                    <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>
                      {subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Duração</label>
                  <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de duração">
                    <Button type="button" variant={addUntimed ? 'outline' : 'default'} onClick={() => setAddUntimed(false)} aria-pressed={!addUntimed}>Com tempo</Button>
                    <Button type="button" variant={addUntimed ? 'default' : 'outline'} onClick={() => setAddUntimed(true)} aria-pressed={addUntimed}>Sem tempo</Button>
                  </div>
                </div>
                {!addUntimed ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Horas</label>
                      <Input type="number" min={0} max={23} value={addHours} onChange={e => setAddHours(Number(e.target.value))} />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Minutos</label>
                      <Input type="number" min={0} max={59} value={addMinutes} onChange={e => setAddMinutes(Number(e.target.value))} />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">O cronômetro contará o tempo estudado, sem uma meta para cumprir.</p>
                )}
                <Button className="w-full" onClick={() => void handleAddBlock()} disabled={addSaving || !addSubjectId || (!addUntimed && addHours * 60 + addMinutes <= 0)}>
                  <Plus className="h-4 w-4 mr-1" /> {addSaving ? 'Adicionando...' : addUntimed ? 'Adicionar sem tempo' : 'Adicionar Bloco'}
                </Button>
                {addError && <p role="alert" className="text-sm text-destructive">{addError}</p>}
              </div>
            )}
          </div>

          {/* Listagem do Ciclo */}
          <div className="col-span-1 lg:col-span-2">
            <FixedCycleItems />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
              <h2 className="text-base font-medium text-center sm:text-left">Seu Ciclo (Ordem)</h2>
              <div className="flex items-center gap-2 self-center sm:self-auto">
                <div className="text-xs text-muted-foreground py-1.5">
                  Ciclos concluídos: <span className="text-foreground font-medium ml-1">{completedCyclesCount}</span>
                </div>
                {completedCyclesCount > 0 && (
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground border" onClick={() => setCompletedCyclesCount(0)} title="Zerar contagem">
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
            {cycleEntries.length === 0 ? (
              <div className="border-y py-10 px-4 flex flex-col items-center justify-center text-muted-foreground">
                <p>O seu ciclo está vazio.</p>
                <p className="text-sm">Adicione blocos ao lado para começar seu ciclo de estudos!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cycleEntries.map((entry, index) => {
                  const subject = subjects.find(s => s.id === entry.subjectId);
                  const isActive = index === activeCycleIndex;
                  const studied = getTotalProgressForEntry(entry.id);
                  const plannedSec = (entry.plannedMinutes ?? 0) * 60;
                  const progress = plannedSec > 0 ? Math.min(studied / plannedSec, 1) : 0;

                  const entryLogs = studyLogs
                    .filter(l => l.scheduleEntryId === entry.id)
                    .slice()
                    .reverse();

                  return (
                    <div
                      key={entry.id}
                      className={`relative flex flex-col gap-3 p-4 rounded-lg border transition-colors ${
                        isActive ? 'bg-card border-primary/50' : 'bg-card border-border'
                      }`}
                    >
                      {isActive && (
                        <div className="self-start text-xs font-medium text-primary">
                          <span>Estudando</span>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="flex items-center justify-center text-muted-foreground font-medium text-xs h-5 w-5 shrink-0">
                              {index + 1}
                            </span>
                            <h3 className="font-medium text-foreground break-words min-w-0">
                              {subject?.name || '—'}
                            </h3>
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-muted-foreground mt-2">
                            <div className="flex items-center gap-1">
                              {entry.plannedMinutes === null ? (
                                <span>Sem tempo previsto · Estudado: {fmtTime(studied)}</span>
                              ) : (
                                <>
                                  <span>Tempo: {fmtTime(studied)} / {fmtPlanned(entry.plannedMinutes)}</span>
                                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0"
                                    title="Editar tempo previsto" aria-label={`Editar tempo previsto — ${subject?.name || 'Matéria'}`}
                                    onClick={() => {
                                      setPlannedEntry(entry);
                                      setPlannedHours(String(Math.floor(entry.plannedMinutes! / 60)));
                                      setPlannedMins(String(entry.plannedMinutes! % 60));
                                      setPlannedError('');
                                    }}>
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                </>
                              )}
                            </div>
                            {entry.plannedMinutes !== null && <Progress value={progress * 100} className="h-1.5 w-full sm:w-24" />}
                          </div>
                          <div className="mt-2">
                            <CycleEntryTimes entryId={entry.id} subjectName={subject?.name} />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-0 justify-end">
                          <Button variant="outline" size="icon" className="h-8 w-8 text-primary" onClick={() => setTimerEntry(entry)} title="Cronômetro">
                            <Play className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => { setManualEntry(entry); setManualHours(0); setManualMins(0); }} title="Tempo manual">
                            <Clock className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => { setLogEntry(entry); resetLogForm(); }} title="Registrar estudo">
                            <ClipboardList className="h-4 w-4" />
                          </Button>

                          {isActive && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="ml-2 gap-1 px-3"
                                onClick={regressCycle}
                                disabled={activeCycleIndex === 0 && completedCyclesCount === 0}
                                title="Voltar ao bloco anterior"
                              >
                                <ArrowLeft className="h-4 w-4" /> Voltar
                              </Button>
                              {index === cycleEntries.length - 1 ? (
                                <Button size="sm" className="gap-1 px-3 bg-primary text-primary-foreground hover:bg-primary/90" onClick={advanceCycle}>
                                  Recomeçar Ciclo <RotateCw className="h-3.5 w-3.5" />
                                </Button>
                              ) : (
                                <Button size="sm" className="gap-1 px-3" onClick={advanceCycle}>
                                  Avançar <ArrowRight className="h-4 w-4" />
                                </Button>
                              )}
                            </>
                          )}
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive ml-1" onClick={() => removeCycleEntry(entry.id)} title="Remover bloco">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {entry.notes && (
                        <div className="border-t border-border pt-3">
                          <span className="text-sm font-semibold text-foreground">Observações</span>
                          <p className="mt-1 max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground [overflow-wrap:anywhere]">
                            {entry.notes}
                          </p>
                        </div>
                      )}
                      <Button variant="outline" size="sm" className="h-auto min-h-9 w-full gap-1.5 py-2 whitespace-normal" onClick={() => {
                        setNoteEntry(entry);
                        setNoteText(entry.notes || '');
                        setNoteError('');
                      }}>
                        <StickyNote className="h-4 w-4 shrink-0" />
                        {entry.notes ? 'Editar observações' : 'Adicionar observações'}
                      </Button>

                      {entryLogs.length > 0 && (
                        <div className="border-t border-border/60 pt-2 mt-1 space-y-1">
                          {entryLogs.map(log => (
                            <div key={log.id} className="group flex items-start gap-2 text-xs text-muted-foreground">
                              <BookOpen className="h-3 w-3 mt-0.5 shrink-0 opacity-70" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-medium text-foreground/80 truncate">
                                    {log.topicName || 'Sem assunto'}
                                  </span>
                                  {(log.questionsCorrect > 0 || log.questionsWrong > 0) && (
                                    <span className="text-[10px]">{log.questionsCorrect}✓ {log.questionsWrong}✗</span>
                                  )}
                                  {log.timeStudiedSeconds > 0 && (
                                    <span className="text-[10px] opacity-70">· {fmtTime(log.timeStudiedSeconds)}</span>
                                  )}
                                </div>
                                {log.notes && (
                                  <p className="text-[11px] italic opacity-80 mt-0.5 whitespace-pre-wrap break-words">
                                    “{log.notes}”
                                  </p>
                                )}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                title={log.notes ? 'Editar observação' : 'Adicionar observação'}
                                onClick={() => {
                                  setEditObsLog({ id: log.id, topicName: log.topicName, notes: log.notes || '' });
                                  setObsText(log.notes || '');
                                }}
                              >
                                {log.notes ? <Pencil className="h-3 w-3" /> : <MessageSquare className="h-3 w-3" />}
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                                title="Excluir registro"
                                onClick={() => {
                                  if (confirm('Excluir este registro de estudo?')) removeStudyLog(log.id);
                                }}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Reusing Timer Dialog - Pass entry and today's date */}
      {timerEntry && (
        <StudyTimer entry={timerEntry} date={todayStr} open={!!timerEntry} onClose={() => setTimerEntry(null)} />
      )}

      {/* Manual Time Dialog */}
      <Dialog open={!!plannedEntry} onOpenChange={open => { if (!open && !savingPlanned) setPlannedEntry(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Tempo previsto — {subjects.find(s => s.id === plannedEntry?.subjectId)?.name || 'Matéria'}</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={event => { event.preventDefault(); void savePlannedTime(); }}>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="planned-hours">Horas</Label>
                <Input id="planned-hours" type="number" min={0} step={1} value={plannedHours}
                  onChange={event => setPlannedHours(event.target.value)} disabled={savingPlanned} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="planned-minutes">Minutos</Label>
                <Input id="planned-minutes" type="number" min={0} max={59} step={1} value={plannedMins}
                  onChange={event => setPlannedMins(event.target.value)} disabled={savingPlanned} />
              </div>
            </div>
            {!validPlanned && <p role="alert" className="text-sm text-destructive">Informe horas e minutos válidos, com um total maior que zero.</p>}
            {plannedError && <p role="alert" className="text-sm text-destructive">{plannedError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" disabled={savingPlanned} onClick={() => setPlannedEntry(null)}>Cancelar</Button>
              <Button type="submit" disabled={savingPlanned || !validPlanned}>{savingPlanned ? 'Salvando...' : 'Salvar'}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!manualEntry} onOpenChange={o => { if (!o) setManualEntry(null); }}>
        <DialogContent className="sm:max-w-xs">
          <DialogHeader>
            <DialogTitle>Adicionar tempo manual</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Horas</label>
                <Input type="number" min={0} value={manualHours} onChange={e => setManualHours(Number(e.target.value))} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Minutos</label>
                <Input type="number" min={0} max={59} value={manualMins} onChange={e => setManualMins(Number(e.target.value))} />
              </div>
            </div>
            <Button className="w-full" onClick={handleManualTime}>Adicionar</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manual Study Log Dialog */}
      <Dialog open={!!logEntry} onOpenChange={o => { if (!o) setLogEntry(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Registrar estudo manual</DialogTitle>
          </DialogHeader>
          {logEntry && (() => {
            const subject = subjects.find(s => s.id === logEntry.subjectId);
            return (
              <div className="space-y-4 py-2">
                <p className="text-sm text-muted-foreground">Matéria: <span className="text-foreground font-medium">{subject?.name}</span></p>
                {subject && subject.topics.length > 0 && (
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Assunto</label>
                    <Select value={logTopicId} onValueChange={setLogTopicId}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        {subject.topics.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Tempo (horas)</label>
                    <Input type="number" min={0} value={logTimeH} onChange={e => setLogTimeH(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Tempo (min)</label>
                    <Input type="number" min={0} max={59} value={logTimeM} onChange={e => setLogTimeM(Number(e.target.value))} />
                  </div>
                </div>
                {logEntry.plannedMinutes !== null && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => {
                      setLogTimeH(Math.floor(logEntry.plannedMinutes! / 60));
                      setLogTimeM(logEntry.plannedMinutes! % 60);
                    }}
                  >
                    Cumpri o tempo previsto ({fmtPlanned(logEntry.plannedMinutes)})
                  </Button>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Questões certas</label>
                    <Input type="number" min={0} value={logCorrect} onChange={e => setLogCorrect(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Questões erradas</label>
                    <Input type="number" min={0} value={logWrong} onChange={e => setLogWrong(Number(e.target.value))} />
                  </div>
                </div>
                <Button className="w-full" onClick={handleManualLog}>Salvar</Button>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      <Dialog open={!!noteEntry} onOpenChange={open => { if (!open && !savingNotes) setNoteEntry(null); }}>
        <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Observações — {subjects.find(s => s.id === noteEntry?.subjectId)?.name || 'Matéria'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Label htmlFor="cycle-observations">Observações</Label>
            <Textarea
              id="cycle-observations"
              className="min-h-72 max-h-[55dvh] resize-y text-base leading-relaxed sm:text-sm"
              rows={12}
              placeholder="Assuntos, páginas, exercícios, dúvidas e outras anotações..."
              value={noteText}
              onChange={event => setNoteText(event.target.value)}
              disabled={savingNotes}
            />
            {noteError && <p role="alert" className="text-sm text-destructive">{noteError}</p>}
            <div className="flex flex-wrap gap-2">
              <Button className="flex-1" disabled={savingNotes} onClick={() => saveObservations(noteText)}>{savingNotes ? 'Salvando...' : 'Salvar'}</Button>
              {noteText && <Button variant="outline" disabled={savingNotes} onClick={() => saveObservations('')}>Limpar</Button>}
              <Button variant="ghost" disabled={savingNotes} onClick={() => setNoteEntry(null)}>Cancelar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Observation Dialog */}
      <Dialog open={!!editObsLog} onOpenChange={o => { if (!o) setEditObsLog(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Observação</DialogTitle>
          </DialogHeader>
          {editObsLog && (
            <div className="space-y-3 py-2">
              <p className="text-xs text-muted-foreground">
                Assunto: <span className="text-foreground font-medium">{editObsLog.topicName || 'Sem assunto'}</span>
              </p>
              <Textarea
                placeholder="Ex.: revisar súmulas vinculantes; questão 3 errei por desatenção..."
                value={obsText}
                onChange={e => setObsText(e.target.value)}
                rows={5}
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setEditObsLog(null)}>Cancelar</Button>
                <Button onClick={() => {
                  updateStudyLog(editObsLog.id, { notes: obsText.trim() });
                  setEditObsLog(null);
                }}>Salvar</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
