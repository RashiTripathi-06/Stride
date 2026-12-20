import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { FieldLabel, Input, Select, Textarea } from '@/components/ui/Input';
import { useStrideMutations } from '@/hooks/useStrideData';
import { todayISO } from '@/lib/utils/date';
import { DSA_SESSION_TYPES, type Category, type DsaTopic } from '@/types/domain';
import type { DsaSessionType } from '@/types/database';
import { useFocusTimer } from './FocusTimerProvider';

export function FocusCompletionModal({
  categories,
  dsaTopics,
}: {
  categories: Category[];
  dsaTopics: DsaTopic[];
}) {
  const {
    state,
    elapsedMinutes,
    completionModalOpen,
    setCompletionModalOpen,
    markLogged,
    reset,
  } = useFocusTimer();
  const mutations = useStrideMutations();

  const [duration, setDuration] = useState(elapsedMinutes);
  const [title, setTitle] = useState(state.label || 'Focus session');
  const [categoryId, setCategoryId] = useState<string>(state.categoryId ?? '');
  const [sessionType, setSessionType] = useState<DsaSessionType>(state.dsaSessionType);
  const [questionsCompleted, setQuestionsCompleted] = useState('0');
  const [notes, setNotes] = useState('');
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);

  useEffect(() => {
    if (completionModalOpen) {
      setDuration(Math.max(1, elapsedMinutes));
      setTitle(state.label || 'Focus session');
      setCategoryId(state.categoryId ?? '');
      setSessionType(state.dsaSessionType);
      setQuestionsCompleted('0');
      setNotes('');
      setSelectedTopicIds([]);
    }
  }, [completionModalOpen, elapsedMinutes, state.label, state.categoryId, state.dsaSessionType]);

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (state.loggedToActivity) return;

    const nowIso = new Date().toISOString();
    const startIso = state.startedAtMs ? new Date(state.startedAtMs).toISOString() : null;

    if (state.isDsa) {
      await mutations.recordDsaSession.mutateAsync({
        session_date: todayISO(),
        duration_minutes: Math.max(1, Number(duration) || 1),
        session_type: sessionType,
        questions_completed: Math.max(0, Number(questionsCompleted) || 0),
        notes: notes.trim(),
        topic_ids: selectedTopicIds,
        start_time: startIso,
        end_time: nowIso,
      });
    } else {
      await mutations.createLog.mutateAsync({
        date: todayISO(),
        title: title.trim() || 'Focus session',
        description: notes.trim(),
        category_id: categoryId || null,
        planned_activity_id: state.plannedActivityId,
        start_time: startIso,
        end_time: nowIso,
        duration_minutes: Math.max(1, Number(duration) || 1),
        source: 'timer',
      });
    }

    if (state.plannedActivityId) {
      await mutations.updatePlanned.mutateAsync({
        id: state.plannedActivityId,
        patch: { status: 'completed' },
      });
    }

    markLogged();
  };

  const isPending = mutations.recordDsaSession.isPending || mutations.createLog.isPending;

  return (
    <Dialog
      open={completionModalOpen}
      onClose={() => setCompletionModalOpen(false)}
      title={state.isDsa ? 'Complete DSA Study Session' : 'Log Focus Session'}
      description={
        state.isDsa
          ? 'Record your completed questions and a quick note for future review.'
          : 'Save your completed focus duration to your activity log.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="timer-dur">Total duration (minutes)</FieldLabel>
            <Input
              id="timer-dur"
              type="number"
              min={1}
              max={1440}
              required
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            />
          </div>

          {state.isDsa ? (
            <div>
              <FieldLabel htmlFor="timer-dsa-type">Session type</FieldLabel>
              <Select
                id="timer-dsa-type"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value as DsaSessionType)}
              >
                {DSA_SESSION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <div>
              <FieldLabel htmlFor="timer-cat">Category</FieldLabel>
              <Select
                id="timer-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        {state.isDsa ? (
          <>
            <div>
              <FieldLabel htmlFor="timer-q-count">How many questions did you complete?</FieldLabel>
              <Input
                id="timer-q-count"
                type="number"
                min={0}
                max={500}
                required
                value={questionsCompleted}
                onChange={(e) => setQuestionsCompleted(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="timer-notes" hint="Optional">
                Session Notes
              </FieldLabel>
              <Textarea
                id="timer-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What did you study, understand, or struggle with?"
              />
            </div>

            {dsaTopics.length > 0 && (
              <div>
                <FieldLabel hint="Optional">Topics Covered</FieldLabel>
                <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto pt-1">
                  {dsaTopics.map((topic) => {
                    const active = selectedTopicIds.includes(topic.id);
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => toggleTopic(topic.id)}
                        className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {topic.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <FieldLabel htmlFor="timer-title">Activity title</FieldLabel>
              <Input
                id="timer-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel htmlFor="timer-desc" hint="Optional">
                Notes
              </FieldLabel>
              <Textarea
                id="timer-desc"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Brief summary of what you accomplished..."
              />
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={reset}>
            Discard
          </Button>
          <Button type="submit" loading={isPending}>
            Save Session
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
