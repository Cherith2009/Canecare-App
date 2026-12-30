import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, CloudRain, Droplets, Flame, Trash2, Waves } from 'lucide-react';
import { AlertCategory, AlertItem, AlertThresholds, TankState, WeatherState } from '../types/canecare';
import { formatLiters, formatRelativeTime } from '../utils/storage';

interface NotificationsViewProps {
  alerts: AlertItem[];
  thresholds: AlertThresholds;
  tank: TankState;
  weather: WeatherState;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDismiss: (id: string) => void;
  onClearRead: () => void;
  onUpdateThresholds: (next: AlertThresholds) => void;
  onSimulateRain: () => void;
  onSimulateDrySpell: () => void;
  onSimulateLowTank: () => void;
  onRefillTank: () => void;
}

export function NotificationsView({
  alerts,
  thresholds,
  tank,
  weather,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  onClearRead,
  onUpdateThresholds,
  onSimulateRain,
  onSimulateDrySpell,
  onSimulateLowTank,
  onRefillTank,
}: NotificationsViewProps) {
  const [filter, setFilter] = useState<'all' | 'unread' | AlertCategory>('all');
  const [draft, setDraft] = useState<AlertThresholds>(thresholds);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(thresholds);
  }, [thresholds]);

  const unreadCount = alerts.filter((a) => !a.read).length;
  const filteredAlerts = alerts.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !a.read;
    return a.category === filter;
  });

  const handleSaveThresholds = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: AlertThresholds = {
      lowMoisturePct: Math.max(15, Math.min(75, Math.round(draft.lowMoisturePct))),
      criticalMoisturePct: Math.max(10, Math.min(60, Math.round(draft.criticalMoisturePct))),
      highTempC: Math.max(20, Math.min(48, Math.round(draft.highTempC))),
      lowTankPct: Math.max(5, Math.min(60, Math.round(draft.lowTankPct))),
      rainAutoSkip: draft.rainAutoSkip,
      rainThresholdMm: Math.max(1, Math.min(50, Math.round(draft.rainThresholdMm))),
    };
    onUpdateThresholds(cleaned);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142018] md:text-3xl">
            Notifications &amp; Alerts
          </h1>
          <p className="mt-1 text-sm text-[#4E5F54]">
            Real-time alerts for soil moisture drops, rainfall events, and reservoir tank levels.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#142018] hover:bg-[#EFF2EC]"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          )}
          {alerts.some((a) => a.read) && (
            <button
              type="button"
              onClick={onClearRead}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-1.5 text-xs font-medium text-[#4E5F54] hover:bg-[#EFF2EC]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear read
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Alert Inbox */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFF2EC] p-1">
            {([
              { id: 'all', label: `All (${alerts.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'moisture', label: 'Moisture' },
              { id: 'rain', label: 'Rain' },
              { id: 'tank', label: 'Water Tank' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[34px] whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                  filter === tab.id
                    ? 'bg-white text-[#142018] shadow-sm'
                    : 'text-[#4E5F54] hover:text-[#142018]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-[#DDE2DA] bg-white">
            {filteredAlerts.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Bell className="mx-auto h-9 w-9 text-[#6A7B70]/60" strokeWidth={1.5} />
                <p className="mt-3 text-sm font-semibold text-[#142018]">No alerts in this category</p>
                <p className="mt-1 text-xs text-[#6A7B70]">
                  Use the field simulation controls on the right to test real-time alerts.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#DDE2DA]">
                {filteredAlerts.map((alert) => {
                  const Icon =
                    alert.category === 'rain'
                      ? CloudRain
                      : alert.category === 'tank'
                        ? Waves
                        : Droplets;
                  const severityText =
                    alert.severity === 'critical'
                      ? 'Critical'
                      : alert.severity === 'warning'
                        ? 'Warning'
                        : 'Update';
                  const severityColor =
                    alert.severity === 'critical'
                      ? 'text-[#BE3426]'
                      : alert.severity === 'warning'
                        ? 'text-[#B86E0A]'
                        : 'text-[#1B6B8A]';

                  return (
                    <li
                      key={alert.id}
                      className={`flex items-start justify-between gap-4 px-5 py-4 transition-colors ${
                        alert.read ? 'bg-white opacity-80' : 'bg-[#FAFCF9]'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${severityColor}`} strokeWidth={1.9} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6A7B70]">
                            <span className={`font-semibold ${severityColor}`}>{severityText}</span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize">{alert.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatRelativeTime(alert.timestamp)}
                            </span>
                            {!alert.read && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#1A6B3C]">New</span>
                              </>
                            )}
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#142018]">{alert.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#4E5F54]">
                            {alert.message}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!alert.read && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(alert.id)}
                            className="whitespace-nowrap rounded-md border border-[#DDE2DA] bg-white px-2.5 py-1 text-xs font-medium text-[#142018] hover:bg-[#EFF2EC]"
                          >
                            Mark read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDismiss(alert.id)}
                          aria-label={`Dismiss ${alert.title}`}
                          className="rounded-md p-1.5 text-[#6A7B70] hover:bg-[#EFF2EC] hover:text-[#142018]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Right: Field Event Controls + Alert Thresholds */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-[#DDE2DA] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#142018]">
              Test real-time alerts
            </h2>
            <p className="mt-1 text-xs text-[#6A7B70]">
              Current tank: <span className="font-mono font-medium text-[#142018] tabular-nums">{tank.levelPct.toFixed(0)}%</span> ({formatLiters(tank.currentLiters)}) · Weather: {weather.condition}
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={onSimulateRain}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2 text-xs font-medium text-[#142018] hover:bg-[#EFF2EC]"
              >
                <CloudRain className="h-3.5 w-3.5 text-[#1B6B8A]" />
                Simulate Rain Event
              </button>
              <button
                type="button"
                onClick={onSimulateDrySpell}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2 text-xs font-medium text-[#142018] hover:bg-[#EFF2EC]"
              >
                <Flame className="h-3.5 w-3.5 text-[#B86E0A]" />
                Simulate Moisture Drop
              </button>
              <button
                type="button"
                onClick={onSimulateLowTank}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2 text-xs font-medium text-[#142018] hover:bg-[#EFF2EC]"
              >
                <Waves className="h-3.5 w-3.5 text-[#BE3426]" />
                Test Low Tank Alert
              </button>
              <button
                type="button"
                onClick={onRefillTank}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#E8F2EC] px-3.5 py-2 text-xs font-semibold text-[#1A6B3C] hover:bg-[#D7E9DE]"
              >
                <Droplets className="h-3.5 w-3.5" />
                Refill Cistern to 95%
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-[#DDE2DA] bg-white p-5">
            <h2 className="font-display text-base font-semibold text-[#142018]">
              Alert thresholds
            </h2>
            <p className="mt-1 text-xs text-[#6A7B70]">
              Alerts fire automatically when probes cross these values.
            </p>

            <form onSubmit={handleSaveThresholds} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="th-low-m" className="block text-xs font-medium text-[#142018]">
                    Low moisture (%)
                  </label>
                  <input
                    id="th-low-m"
                    type="number"
                    min="15"
                    max="75"
                    value={draft.lowMoisturePct}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, lowMoisturePct: Number(e.target.value) }))
                    }
                    className="mt-1 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1A6B3C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="th-crit-m" className="block text-xs font-medium text-[#142018]">
                    Critical (%)
                  </label>
                  <input
                    id="th-crit-m"
                    type="number"
                    min="10"
                    max="60"
                    value={draft.criticalMoisturePct}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        criticalMoisturePct: Number(e.target.value),
                      }))
                    }
                    className="mt-1 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1A6B3C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="th-temp" className="block text-xs font-medium text-[#142018]">
                    High temp (°C)
                  </label>
                  <input
                    id="th-temp"
                    type="number"
                    min="20"
                    max="48"
                    value={draft.highTempC}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, highTempC: Number(e.target.value) }))
                    }
                    className="mt-1 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1A6B3C] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="th-tank" className="block text-xs font-medium text-[#142018]">
                    Low tank (%)
                  </label>
                  <input
                    id="th-tank"
                    type="number"
                    min="5"
                    max="60"
                    value={draft.lowTankPct}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, lowTankPct: Number(e.target.value) }))
                    }
                    className="mt-1 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3 py-2 font-mono text-sm tabular-nums focus:border-[#1A6B3C] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#DDE2DA] px-3 py-2.5">
                <span className="text-xs font-medium text-[#142018]">
                  Auto-skip irrigation on rain
                </span>
                <input
                  type="checkbox"
                  checked={draft.rainAutoSkip}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, rainAutoSkip: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#1A6B3C]"
                />
              </label>

              <button
                type="submit"
                className="min-h-[40px] w-full rounded-lg bg-[#1A6B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#145630]"
              >
                {savedNotice ? 'Thresholds Saved' : 'Save Thresholds'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
