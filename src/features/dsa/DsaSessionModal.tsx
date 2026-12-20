import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { FieldLabel, Input, Select, Textarea } from '@/components/ui/Input';
import { useStrideMutations } from '@/hooks/useStrideData';
import { todayISO } from '@/lib/utils/date';
import { DSA_SESSION_TYPES, type DsaSession, type DsaTopic } from '@/types/domain';
import type { DsaSessionType } from '@/types/database';

export function DsaSessionModal({
  open,
  onClose,
  topics,
  initialSession,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  topics: DsaTopic[];
  initialSession?: DsaSession | null;
  defaultDate?: string;
}) {
  const mutations = useStrideMutations();
  const [sessionDate, setSessionDate] = useState(
    initialSession?.session_date ?? defaultDate ?? todayISO()
  );
  const [sessionType, setSessionType] = useState<DsaSessionType>(
    initialSession?.session_type ?? 'solving_problems'
  );
  const [durationMinutes, setDurationMinutes] = useState(
    initialSession?.duration_minutes ?? 60
  );
  const [questionsCompleted, setQuestionsCompleted] = useState(
    String(initialSession?.questions_completed ?? 0)
  );
  const [notes, setNotes] = useState(initialSession?.notes ?? '');
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>(
    initialSession?.topics.map((t) => t.id) ?? []
  );
  const [newTopicName, setNewTopicName] = useState('');

  const toggleTopic = (id: string) => {
    setSelectedTopicIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleAddCustomTopic = async () => {
    const trimmed = newTopicName.trim();
    if (!trimmed) return;
    const created = await mutations.createDsaTopic.mutateAsync(trimmed);
    setSelectedTopicIds((prev) => [...prev, created.id]);
    setNewTopicName('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const qCount = Math.max(0, Number(questionsCompleted) || 0);
    const dur = Math.max(1, Number(durationMinutes) || 1);

    if (initialSession) {
      await mutations.updateDsaSession.mutateAsync({
        id: initialSession.id,
        patch: {
          session_date: sessionDate,
          session_type: sessionType,
          duration_minutes: dur,
          questions_completed: qCount,
          notes: notes.trim(),
        },
        topicIds: selectedTopicIds,
      });
    } else {
      await mutations.recordDsaSession.mutateAsync({
        session_date: sessionDate,
        session_type: sessionType,
        duration_minutes: dur,
        questions_completed: qCount,
        notes: notes.trim(),
        topic_ids: selectedTopicIds,
      });
    }
    onClose();
  };

  const isPending = mutations.recordDsaSession.isPending || mutations.updateDsaSession.isPending;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={initialSession ? 'Edit DSA Study Session' : 'Log DSA Study Session'}
      description="Record what you actually studied in a few seconds."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="dsa-date">Session date</FieldLabel>
            <Input
              id="dsa-date"
              type="date"
              required
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
            />
          </div>
          <div>
            <FieldLabel htmlFor="dsa-type">Session type</FieldLabel>
            <Select
              id="dsa-type"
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
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="dsa-duration">Duration (minutes)</FieldLabel>
            <Input
              id="dsa-duration"
              type="number"
              min={1}
              max={1440}
              required
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
            />
          </div>
          <div>
            <FieldLabel htmlFor="dsa-questions">How many questions did you complete?</FieldLabel>
            <Input
              id="dsa-questions"
              type="number"
              min={0}
              max={500}
              required
              value={questionsCompleted}
              onChange={(e) => setQuestionsCompleted(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[30, 45, 60, 90, 120].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setDurationMinutes(m)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                durationMinutes === m
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {m >= 60 ? `${m / 60}h` : `${m}m`}
            </button>
          ))}
        </div>

        <div>
          <FieldLabel htmlFor="dsa-notes" hint="Optional">
            Session Notes
          </FieldLabel>
          <Textarea
            id="dsa-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What did you study, understand, struggle with, or need to revisit?"
          />
        </div>

        <div>
          <FieldLabel hint="Optional">Topics Covered</FieldLabel>
          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto pt-1">
            {topics.map((topic) => {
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
          <div className="mt-2 flex gap-2">
            <Input
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              placeholder="Add custom topic..."
              className="h-8 text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleAddCustomTopic()}
              disabled={!newTopicName.trim()}
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            {initialSession ? 'Save Changes' : 'Save Session'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
