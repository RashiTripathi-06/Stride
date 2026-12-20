import { useState } from 'react';
import { Pause, Play, RotateCcw, Square, Code2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Input';
import { formatClockSeconds } from '@/lib/utils/date';
import { DSA_SESSION_TYPES, type Category, type PlannedActivity } from '@/types/domain';
import type { DsaSessionType } from '@/types/database';
import { useFocusTimer } from './FocusTimerProvider';

const PRESETS = [15, 25, 45, 60];

export function FocusTimerCard({
  categories,
  plannedActivities,
}: {
  categories: Category[];
  plannedActivities: PlannedActivity[];
}) {
  const {
    state,
    remainingSeconds,
    setLabel,
    setTargetMinutes,
    setCategoryId,
    setPlannedActivityId,
    setIsDsa,
    setDsaSessionType,
    start,
    pause,
    resume,
    stopEarly,
    reset,
    setCompletionModalOpen,
  } = useFocusTimer();

  const [customMinutes, setCustomMinutes] = useState('');
  const isIdle = state.status === 'idle';
  const isRunning = state.status === 'running';
  const isPaused = state.status === 'paused';
  const isCompleted = state.status === 'completed';

  const applyCustom = () => {
    const val = Number(customMinutes);
    if (Number.isFinite(val) && val >= 1 && val <= 240) {
      setTargetMinutes(Math.round(val));
      setCustomMinutes('');
    }
  };

  return (
    <Card>
      <CardHeader
        title="Focus Timer"
        subtitle={
          isRunning
            ? 'Session in progress'
            : isPaused
              ? 'Paused — timer state preserved'
              : 'Timestamp-accurate study & focus timer'
        }
        action={
          state.isDsa ? (
            <Badge tone="indigo">
              <Code2 className="h-3 w-3" /> DSA Mode
            </Badge>
          ) : null
        }
      />
      <CardBody className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p
              className={`font-mono text-4xl font-semibold tracking-tight ${
                isRunning
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-900 dark:text-white'
              }`}
              data-testid="timer-display"
            >
              {formatClockSeconds(remainingSeconds)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Target: {state.targetMinutes} min
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isIdle && (
              <Button onClick={start} size="lg" aria-label="Start timer">
                <Play className="h-4 w-4" /> Start
              </Button>
            )}
            {isRunning && (
              <>
                <Button onClick={pause} variant="secondary" aria-label="Pause timer">
                  <Pause className="h-4 w-4" /> Pause
                </Button>
                <Button onClick={stopEarly} variant="outline" aria-label="Stop and log timer">
                  <Square className="h-4 w-4" /> Finish
                </Button>
              </>
            )}
            {isPaused && (
              <>
                <Button onClick={resume} aria-label="Resume timer">
                  <Play className="h-4 w-4" /> Resume
                </Button>
                <Button onClick={stopEarly} variant="outline" aria-label="Stop and log timer">
                  <Square className="h-4 w-4" /> Finish
                </Button>
              </>
            )}
            {isCompleted && !state.loggedToActivity && (
              <Button onClick={() => setCompletionModalOpen(true)}>Save Session</Button>
            )}
            {!isIdle && (
              <Button onClick={reset} variant="ghost" size="icon" aria-label="Reset timer">
                <RotateCcw className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Input
            value={state.label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="What are you working on?"
            aria-label="Focus session label"
          />

          <div className="flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={state.isDsa}
                onChange={(e) => setIsDsa(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-indigo-600"
              />
              DSA Study Session
            </label>

            {state.isDsa ? (
              <Select
                value={state.dsaSessionType}
                onChange={(e) => setDsaSessionType(e.target.value as DsaSessionType)}
                aria-label="DSA session type"
                className="text-xs"
              >
                {DSA_SESSION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            ) : (
              <Select
                value={state.categoryId ?? ''}
                onChange={(e) => setCategoryId(e.target.value || null)}
                aria-label="Activity category"
                className="text-xs"
              >
                <option value="">Category (optional)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </div>
        </div>

        {plannedActivities.length > 0 && (
          <Select
            value={state.plannedActivityId ?? ''}
            onChange={(e) => setPlannedActivityId(e.target.value || null)}
            aria-label="Link to planned activity"
            className="text-xs"
          >
            <option value="">Link to planned activity (optional)</option>
            {plannedActivities.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </Select>
        )}

        {isIdle && (
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTargetMinutes(m)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  state.targetMinutes === m
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {m}m
              </button>
            ))}
            <div className="flex items-center gap-1">
              <Input
                type="number"
                min={1}
                max={240}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applyCustom()}
                placeholder="Custom"
                className="h-7 w-20 px-2 text-xs"
                aria-label="Custom minutes"
              />
              <Button type="button" variant="outline" size="sm" onClick={applyCustom}>
                Set
              </Button>
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
