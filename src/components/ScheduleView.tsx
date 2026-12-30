import { useState } from 'react';
import { CalendarClock, Pause, Pencil, Play, Plus, Square, Trash2 } from 'lucide-react';
import { FieldZone, IrrigationSchedule, ScheduleStatus } from '../types/canecare';
import { formatCountdown, formatLiters } from '../utils/storage';

interface ScheduleViewProps {
  schedules: IrrigationSchedule[];
  zones: FieldZone[];
  onCreateNew: () => void;
  onEdit: (schedule: IrrigationSchedule) => void;
  onStart: (scheduleId: string) => void;
  onStop: (scheduleId: string) => void;
  onTogglePause: (scheduleId: string) => void;
  onDelete: (scheduleId: string) => void;
}

export function ScheduleView({
  schedules,
  zones,
  onCreateNew,
  onEdit,
  onStart,
  onStop,
  onTogglePause,
  onDelete,
}: ScheduleViewProps) {
  const [filter, setFilter] = useState<'all' | ScheduleStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = schedules.filter((s) => (filter === 'all' ? true : s.status === filter));
  const totalWeeklyPlanned = schedules
    .filter((s) => s.status !== 'paused')
    .reduce((sum, s) => sum + s.estimatedLiters * (s.days.includes('Daily') ? 7 : s.days.length), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142018] md:text-3xl">
            Irrigation Schedule
          </h1>
          <p className="mt-1 text-sm text-[#4E5F54]">
            Manage drip cycles across blocks. Planned weekly volume:{' '}
            <span className="font-mono font-medium text-[#142018] tabular-nums">
              {formatLiters(totalWeeklyPlanned)}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#1A6B3C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#145630]"
        >
          <Plus className="h-4 w-4" strokeWidth={2} />
          New Schedule
        </button>
      </div>

      {/* Filter Segmented Bar */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFF2EC] p-1 sm:w-fit">
        {(['all', 'running', 'scheduled', 'paused'] as const).map((tab) => {
          const count =
            tab === 'all'
              ? schedules.length
              : schedules.filter((s) => s.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[34px] whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                filter === tab
                  ? 'bg-white text-[#142018] shadow-sm'
                  : 'text-[#4E5F54] hover:text-[#142018]'
              }`}
            >
              {tab === 'all'
                ? `All (${count})`
                : tab === 'running'
                  ? `Running (${count})`
                  : tab === 'scheduled'
                    ? `Scheduled (${count})`
                    : `Paused (${count})`}
            </button>
          );
        })}
      </div>

      {/* Schedules List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#DDE2DA] bg-white px-6 py-14 text-center">
          <CalendarClock className="mx-auto h-9 w-9 text-[#6A7B70]/60" strokeWidth={1.5} />
          <p className="mt-3 text-sm font-semibold text-[#142018]">
            No irrigation schedules in this view
          </p>
          <p className="mt-1 text-xs text-[#6A7B70]">
            Create a new drip cycle or switch your filter tab.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1A6B3C] px-4 py-2 text-sm font-medium text-white hover:bg-[#145630]"
          >
            <Plus className="h-4 w-4" />
            Add First Schedule
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((sch) => {
            const zone = zones.find((z) => z.id === sch.zoneId);
            const isRunning = sch.status === 'running';
            const totalSec = Math.max(1, sch.durationMinutes * 60);
            const elapsedSec = sch.elapsedSeconds ?? 0;
            const progressPct = isRunning ? Math.min(100, (elapsedSec / totalSec) * 100) : 0;

            return (
              <article
                key={sch.id}
                className={`flex flex-col justify-between rounded-xl border bg-white p-5 transition-colors ${
                  isRunning ? 'border-[#1B6B8A]/50' : 'border-[#DDE2DA]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-semibold text-[#142018]">
                        {sch.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-[#6A7B70]">
                        {zone?.name ?? sch.zoneId} ·{' '}
                        {sch.mode === 'moisture-triggered'
                          ? 'Moisture-triggered'
                          : sch.mode === 'manual'
                            ? 'Manual'
                            : 'Automatic'}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        isRunning
                          ? 'text-[#1B6B8A]'
                          : sch.status === 'paused'
                            ? 'text-[#6A7B70]'
                            : 'text-[#1A6B3C]'
                      }`}
                    >
                      {isRunning
                        ? 'Running'
                        : sch.status === 'paused'
                          ? 'Paused'
                          : 'Scheduled'}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#DDE2DA] py-3.5 text-xs sm:grid-cols-4">
                    <div>
                      <span className="block text-[#6A7B70]">Start</span>
                      <span className="mt-0.5 block font-mono font-semibold text-[#142018] tabular-nums">
                        {sch.startTime}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6A7B70]">Duration</span>
                      <span className="mt-0.5 block font-mono font-semibold text-[#142018] tabular-nums">
                        {sch.durationMinutes} min
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6A7B70]">Volume</span>
                      <span className="mt-0.5 block font-mono font-semibold text-[#142018] tabular-nums">
                        {formatLiters(sch.estimatedLiters)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#6A7B70]">Stop at</span>
                      <span className="mt-0.5 block font-mono font-semibold text-[#142018] tabular-nums">
                        {sch.moistureThreshold}%
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-[#4E5F54]">
                    Days: <span className="font-medium text-[#142018]">{sch.days.join(', ')}</span>
                    {sch.lastRun ? ` · Last run ${sch.lastRun}` : ''}
                  </p>

                  {isRunning && (
                    <div className="mt-3 rounded-lg bg-[#E6F1F5] p-3">
                      <div className="flex items-center justify-between text-xs font-medium text-[#1B6B8A]">
                        <span>Valve open · {zone?.flowRateLpm ?? 80} L/min</span>
                        <span className="font-mono tabular-nums">
                          {formatCountdown(sch.remainingSeconds ?? 0)} remaining
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full rounded-full bg-[#1B6B8A] transition-all duration-300"
                          style={{ width: `${Math.max(2, progressPct)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => (isRunning ? onStop(sch.id) : onStart(sch.id))}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        isRunning
                          ? 'border border-[#DDE2DA] bg-white text-[#142018] hover:bg-[#EFF2EC]'
                          : 'bg-[#1A6B3C] text-white hover:bg-[#145630]'
                      }`}
                    >
                      {isRunning ? (
                        <>
                          <Square className="h-3.5 w-3.5 fill-current" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" />
                          Start Now
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEdit(sch)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#4E5F54]" />
                      Edit
                    </button>

                    {!isRunning && (
                      <button
                        type="button"
                        onClick={() => onTogglePause(sch.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-3 py-1.5 text-xs font-medium text-[#4E5F54] transition-colors hover:bg-[#EFF2EC] hover:text-[#142018]"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        {sch.status === 'paused' ? 'Resume' : 'Pause'}
                      </button>
                    )}
                  </div>

                  {confirmDeleteId === sch.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(sch.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[34px] rounded-lg bg-[#BE3426] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#9E281C]"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] rounded-lg border border-[#DDE2DA] bg-white px-2.5 py-1 text-xs font-medium text-[#4E5F54] hover:bg-[#EFF2EC]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(sch.id)}
                      aria-label={`Delete ${sch.name}`}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#6A7B70] transition-colors hover:bg-[#FBEAE8] hover:text-[#BE3426]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
