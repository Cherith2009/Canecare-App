import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { FieldZone, IrrigationSchedule, ScheduleMode } from '../types/canecare';
import { formatLiters } from '../utils/storage';

interface ScheduleModalProps {
  open: boolean;
  editingSchedule: IrrigationSchedule | null;
  zones: FieldZone[];
  onClose: () => void;
  onSave: (payload: Omit<IrrigationSchedule, 'id' | 'status' | 'lastRun' | 'remainingSeconds' | 'elapsedSeconds'>, existingId?: string) => void;
}

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ScheduleModal({
  open,
  editingSchedule,
  zones,
  onClose,
  onSave,
}: ScheduleModalProps) {
  const [name, setName] = useState('');
  const [zoneId, setZoneId] = useState(zones[0]?.id ?? '');
  const [selectedDays, setSelectedDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [startTime, setStartTime] = useState('06:00');
  const [durationMinutes, setDurationMinutes] = useState('40');
  const [mode, setMode] = useState<ScheduleMode>('automatic');
  const [moistureThreshold, setMoistureThreshold] = useState('58');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingSchedule) {
      setName(editingSchedule.name);
      setZoneId(editingSchedule.zoneId);
      setSelectedDays(
        editingSchedule.days.includes('Daily') ? [...WEEK_DAYS] : editingSchedule.days
      );
      setStartTime(editingSchedule.startTime);
      setDurationMinutes(String(editingSchedule.durationMinutes));
      setMode(editingSchedule.mode);
      setMoistureThreshold(String(editingSchedule.moistureThreshold));
    } else {
      setName('');
      setZoneId(zones[0]?.id ?? '');
      setSelectedDays(['Mon', 'Wed', 'Fri']);
      setStartTime('06:00');
      setDurationMinutes('40');
      setMode('automatic');
      setMoistureThreshold('58');
    }
    setError('');
  }, [open, editingSchedule, zones]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const selectedZone = zones.find((z) => z.id === zoneId) ?? zones[0];
  const parsedDuration = Math.max(1, Number(durationMinutes) || 0);
  const estimatedLiters = Math.round(parsedDuration * (selectedZone?.flowRateLpm ?? 80));

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Enter a clear schedule name.');
      return;
    }
    if (selectedDays.length === 0) {
      setError('Select at least one day of the week.');
      return;
    }
    const dur = Number(durationMinutes);
    if (!Number.isFinite(dur) || dur < 1 || dur > 240) {
      setError('Duration must be between 1 and 240 minutes.');
      return;
    }
    const thresh = Number(moistureThreshold);
    if (!Number.isFinite(thresh) || thresh < 15 || thresh > 90) {
      setError('Moisture threshold must be between 15% and 90%.');
      return;
    }

    const daysValue =
      selectedDays.length === 7
        ? ['Daily']
        : WEEK_DAYS.filter((d) => selectedDays.includes(d));

    onSave(
      {
        name: name.trim(),
        zoneId,
        days: daysValue,
        startTime,
        durationMinutes: Math.round(dur),
        mode,
        moistureThreshold: Math.round(thresh),
        estimatedLiters,
      },
      editingSchedule?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142018]/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[520px] overflow-hidden rounded-xl border border-[#DDE2DA] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#DDE2DA] px-6 py-4">
          <h2
            id="schedule-modal-title"
            className="font-display text-lg font-semibold text-[#142018]"
          >
            {editingSchedule ? 'Edit irrigation schedule' : 'New irrigation schedule'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-[#6A7B70] hover:bg-[#EFF2EC] hover:text-[#142018]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-4 overflow-y-auto p-6">
          <div>
            <label htmlFor="sch-name" className="block text-sm font-medium text-[#142018]">
              Schedule name
            </label>
            <input
              id="sch-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Morning Drip — North Block"
              className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2.5 text-sm text-[#142018] focus:border-[#1A6B3C] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sch-zone" className="block text-sm font-medium text-[#142018]">
                Sugarcane block
              </label>
              <select
                id="sch-zone"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2.5 text-sm text-[#142018] focus:border-[#1A6B3C] focus:outline-none"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} ({z.flowRateLpm} L/min)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sch-mode" className="block text-sm font-medium text-[#142018]">
                Trigger mode
              </label>
              <select
                id="sch-mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as ScheduleMode)}
                className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2.5 text-sm text-[#142018] focus:border-[#1A6B3C] focus:outline-none"
              >
                <option value="automatic">Automatic (Timed)</option>
                <option value="moisture-triggered">Moisture-Triggered</option>
                <option value="manual">Manual Start</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#142018]">Days of week</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {WEEK_DAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    aria-pressed={active}
                    className={`min-h-[36px] min-w-[48px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#1A6B3C] bg-[#1A6B3C] text-white'
                        : 'border-[#DDE2DA] bg-white text-[#4E5F54] hover:bg-[#EFF2EC]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="sch-time" className="block text-sm font-medium text-[#142018]">
                Start time
              </label>
              <input
                id="sch-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2.5 font-mono text-sm text-[#142018] tabular-nums focus:border-[#1A6B3C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sch-duration" className="block text-sm font-medium text-[#142018]">
                Duration (min)
              </label>
              <input
                id="sch-duration"
                type="number"
                min="1"
                max="240"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2.5 font-mono text-sm text-[#142018] tabular-nums focus:border-[#1A6B3C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sch-thresh" className="block text-sm font-medium text-[#142018]">
                Stop at (%)
              </label>
              <input
                id="sch-thresh"
                type="number"
                min="15"
                max="90"
                value={moistureThreshold}
                onChange={(e) => setMoistureThreshold(e.target.value)}
                className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2.5 font-mono text-sm text-[#142018] tabular-nums focus:border-[#1A6B3C] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg bg-[#F6F7F4] px-4 py-3 text-xs text-[#4E5F54]">
            Estimated water delivery:{' '}
            <span className="font-mono font-semibold text-[#142018] tabular-nums">
              {formatLiters(estimatedLiters)}
            </span>{' '}
            at {selectedZone?.flowRateLpm ?? 80} L/min
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#BE3426]/25 bg-[#FBEAE8] px-3.5 py-2.5 text-sm text-[#962419]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[#DDE2DA] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-[#DDE2DA] bg-white px-4 py-2 text-sm font-medium text-[#142018] hover:bg-[#EFF2EC]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-[#1A6B3C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#145630]"
            >
              {editingSchedule ? 'Save Changes' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
