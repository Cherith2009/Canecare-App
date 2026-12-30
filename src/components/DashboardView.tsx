import {
  ArrowRight,
  CalendarPlus,
  CloudRain,
  Droplets,
  PauseCircle,
  Play,
  RefreshCw,
  Square,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AppView,
  CaneCareState,
  UserProfile,
} from '../types/canecare';
import { formatCountdown, formatLiters, formatRelativeTime } from '../utils/storage';

interface DashboardViewProps {
  user: UserProfile;
  state: CaneCareState;
  onNavigate: (view: AppView) => void;
  onStartQuickIrrigation: (zoneId: string) => void;
  onStopZoneIrrigation: (zoneId: string) => void;
  onPauseAllIrrigation: () => void;
  onOpenNewSchedule: () => void;
  onSyncSensors: () => void;
  onSimulateRain: () => void;
  onStartSchedule: (scheduleId: string) => void;
  onStopSchedule: (scheduleId: string) => void;
}

export function DashboardView({
  user,
  state,
  onNavigate,
  onStartQuickIrrigation,
  onStopZoneIrrigation,
  onPauseAllIrrigation,
  onOpenNewSchedule,
  onSyncSensors,
  onSimulateRain,
  onStartSchedule,
  onStopSchedule,
}: DashboardViewProps) {
  const avgMoisture =
    state.zones.reduce((sum, z) => sum + z.moisture, 0) / Math.max(1, state.zones.length);
  const avgTemp =
    state.zones.reduce((sum, z) => sum + z.temperature, 0) / Math.max(1, state.zones.length);
  const todayReport = state.dailyReport[state.dailyReport.length - 1];
  const todayUsed = todayReport?.used ?? 0;
  const todayTarget = todayReport?.target ?? 12000;
  const pctOfTarget = Math.round((todayUsed / Math.max(1, todayTarget)) * 100);

  const runningZones = state.zones.filter((z) => z.isIrrigating);
  const driestZone = [...state.zones].sort((a, b) => a.moisture - b.moisture)[0];
  const unreadAlerts = state.alerts.filter((a) => !a.read);

  const moistureStateLabel =
    avgMoisture < state.thresholds.criticalMoisturePct
      ? 'Critical'
      : avgMoisture < state.thresholds.lowMoisturePct
        ? 'Low'
        : 'Optimal';

  const tankStateLabel =
    state.tank.levelPct <= state.thresholds.lowTankPct
      ? 'Reserve low'
      : state.tank.levelPct < 50
        ? 'Moderate'
        : 'Healthy';

  const todayDateStr = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Greeting & Field Weather Summary */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142018] md:text-3xl">
            Good day, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-[#4E5F54]">
            {todayDateStr} · {state.weather.condition} ·{' '}
            <span className="font-mono tabular-nums">{state.weather.ambientTempC.toFixed(1)}°C</span>{' '}
            · Rain {state.weather.rainExpectedPct}%
          </p>
        </div>
        <p className="text-xs text-[#6A7B70]">
          Last probe sync {formatRelativeTime(state.lastSyncAt)}
        </p>
      </div>

      {/* Quick Actions Bar */}
      <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => onStartQuickIrrigation(driestZone.id)}
          className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-[#1A6B3C] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#145630]"
        >
          <Play className="h-4 w-4" strokeWidth={1.9} />
          Irrigate {driestZone.name.split(' ')[0]} ({driestZone.moisture.toFixed(0)}%)
        </button>

        {runningZones.length > 0 && (
          <button
            type="button"
            onClick={onPauseAllIrrigation}
            className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#BE3426]/30 bg-[#FBEAE8] px-4 py-2 text-sm font-medium text-[#962419] transition-colors hover:bg-[#F5D8D4]"
          >
            <PauseCircle className="h-4 w-4" strokeWidth={1.8} />
            Stop All Valves ({runningZones.length})
          </button>
        )}

        <button
          type="button"
          onClick={onOpenNewSchedule}
          className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#DDE2DA] bg-white px-4 py-2 text-sm font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
        >
          <CalendarPlus className="h-4 w-4 text-[#4E5F54]" strokeWidth={1.8} />
          Add Schedule
        </button>

        <button
          type="button"
          onClick={onSyncSensors}
          className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#DDE2DA] bg-white px-4 py-2 text-sm font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
        >
          <RefreshCw className="h-4 w-4 text-[#4E5F54]" strokeWidth={1.8} />
          Sync Sensors
        </button>

        <button
          type="button"
          onClick={onSimulateRain}
          className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-[#DDE2DA] bg-white px-4 py-2 text-sm font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
        >
          <CloudRain className="h-4 w-4 text-[#1B6B8A]" strokeWidth={1.8} />
          Simulate Rain
        </button>
      </section>

      {/* Active Irrigation Strip */}
      {runningZones.length > 0 && (
        <section
          aria-label="Active irrigation"
          className="rounded-xl border border-[#1B6B8A]/30 bg-[#E6F1F5] p-5"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold text-[#1B6B8A]">
                Irrigation running · {runningZones.length} active{' '}
                {runningZones.length === 1 ? 'valve' : 'valves'}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-2">
                {runningZones.map((zone) => {
                  const activeSch = state.schedules.find(
                    (s) => s.zoneId === zone.id && s.status === 'running'
                  );
                  return (
                    <div key={zone.id} className="flex items-center gap-3 text-sm">
                      <span className="font-semibold text-[#142018]">{zone.name}</span>
                      <span className="font-mono text-xs text-[#4E5F54] tabular-nums">
                        {zone.flowRateLpm} L/min
                        {activeSch && activeSch.remainingSeconds !== undefined
                          ? ` · ${formatCountdown(activeSch.remainingSeconds)} left`
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          activeSch
                            ? onStopSchedule(activeSch.id)
                            : onStopZoneIrrigation(zone.id)
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#1B6B8A]/30 bg-white px-2.5 py-1 text-xs font-medium text-[#142018] hover:bg-[#F6F7F4]"
                      >
                        <Square className="h-3 w-3 fill-current" />
                        Stop
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('schedules')}
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-semibold text-[#1B6B8A] hover:underline"
            >
              Manage schedule
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* 4-Column KPI Strip */}
      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#6A7B70]">
            <span>Avg soil moisture</span>
            <span
              className={
                moistureStateLabel === 'Critical'
                  ? 'font-medium text-[#BE3426]'
                  : moistureStateLabel === 'Low'
                    ? 'font-medium text-[#B86E0A]'
                    : 'font-medium text-[#1A6B3C]'
              }
            >
              {moistureStateLabel}
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#142018] tabular-nums">
            {avgMoisture.toFixed(1)}%
          </p>
          <p className="mt-1.5 text-xs text-[#6A7B70]">
            Across {state.zones.length} field blocks · target 58%
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#6A7B70]">
            <span>Soil temperature</span>
            <span
              className={
                avgTemp >= state.thresholds.highTempC
                  ? 'font-medium text-[#B86E0A]'
                  : 'font-medium text-[#1A6B3C]'
              }
            >
              {avgTemp >= state.thresholds.highTempC ? 'Warm' : 'Nominal'}
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#142018] tabular-nums">
            {avgTemp.toFixed(1)}°C
          </p>
          <p className="mt-1.5 text-xs text-[#6A7B70]">
            Optimal root range 24–29°C
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#6A7B70]">
            <span>Water tank level</span>
            <span
              className={
                tankStateLabel === 'Reserve low'
                  ? 'font-medium text-[#BE3426]'
                  : tankStateLabel === 'Moderate'
                    ? 'font-medium text-[#B86E0A]'
                    : 'font-medium text-[#1B6B8A]'
              }
            >
              {tankStateLabel}
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#142018] tabular-nums">
            {state.tank.levelPct.toFixed(0)}%
          </p>
          <p className="mt-1.5 text-xs text-[#6A7B70] tabular-nums">
            {formatLiters(state.tank.currentLiters)} of {formatLiters(state.tank.capacityLiters)}
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <div className="flex items-center justify-between text-xs text-[#6A7B70]">
            <span>Water used today</span>
            <span className="font-mono font-medium text-[#4E5F54] tabular-nums">
              {pctOfTarget}% of target
            </span>
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#142018] tabular-nums">
            {Math.round(todayUsed).toLocaleString()} L
          </p>
          <p className="mt-1.5 text-xs text-[#6A7B70] tabular-nums">
            Daily target {formatLiters(todayTarget)}
          </p>
        </div>
      </section>

      {/* Main 2-Column Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Chart + Upcoming Schedules */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-xl border border-[#DDE2DA] bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#142018]">
                  Daily water usage
                </h2>
                <p className="text-xs text-[#6A7B70]">Last 7 days consumption vs. daily budget (L)</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#1A6B3C] hover:underline"
              >
                Full report
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-5 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={state.dailyReport} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9EDE6" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#6A7B70' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#6A7B70' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    cursor={{ fill: '#F2F5F0' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #DDE2DA',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown, name: unknown) => [
                      `${Number(value).toLocaleString()} L`,
                      name === 'used' ? 'Used' : 'Target',
                    ]}
                  />
                  <Bar dataKey="used" fill="#1B6B8A" radius={[4, 4, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="target" fill="#DDE2DA" radius={[4, 4, 0, 0]} maxBarSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-xl border border-[#DDE2DA] bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#142018]">
                  Irrigation schedule
                </h2>
                <p className="text-xs text-[#6A7B70]">Start a programmed block or edit timing</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('schedules')}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#1A6B3C] hover:underline"
              >
                All schedules
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#DDE2DA]">
              {state.schedules.slice(0, 4).map((sch) => {
                const zone = state.zones.find((z) => z.id === sch.zoneId);
                const isRunning = sch.status === 'running';
                return (
                  <div
                    key={sch.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-2 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#142018]">{sch.name}</p>
                      <p className="mt-0.5 text-xs text-[#6A7B70] tabular-nums">
                        {sch.days.join(', ')} · {sch.startTime} · {sch.durationMinutes} min ·{' '}
                        {zone?.name ?? sch.zoneId}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`hidden text-xs font-medium sm:inline ${
                          isRunning
                            ? 'text-[#1B6B8A]'
                            : sch.status === 'paused'
                              ? 'text-[#6A7B70]'
                              : 'text-[#1A6B3C]'
                        }`}
                      >
                        {isRunning
                          ? formatCountdown(sch.remainingSeconds ?? 0)
                          : sch.status === 'paused'
                            ? 'Paused'
                            : 'Scheduled'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          isRunning ? onStopSchedule(sch.id) : onStartSchedule(sch.id)
                        }
                        className={`inline-flex min-h-[34px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          isRunning
                            ? 'border border-[#DDE2DA] bg-white text-[#142018] hover:bg-[#EFF2EC]'
                            : 'bg-[#E8F2EC] text-[#1A6B3C] hover:bg-[#D7E9DE]'
                        }`}
                      >
                        {isRunning ? (
                          <>
                            <Square className="h-3 w-3 fill-current" />
                            Stop
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3" />
                            Start
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Live Zone Moisture + Recent Alerts */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-xl border border-[#DDE2DA] bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#142018]">
                  Soil moisture by block
                </h2>
                <p className="text-xs text-[#6A7B70]">Live probe readings vs. target</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('soil-health')}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#1A6B3C] hover:underline"
              >
                Monitor
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {state.zones.map((zone) => {
                const barColor =
                  zone.status === 'critical'
                    ? 'bg-[#BE3426]'
                    : zone.status === 'needs-water'
                      ? 'bg-[#B86E0A]'
                      : 'bg-[#1A6B3C]';
                const statusText =
                  zone.isIrrigating
                    ? 'Irrigating'
                    : zone.status === 'critical'
                      ? 'Critical'
                      : zone.status === 'needs-water'
                        ? 'Needs water'
                        : 'Optimal';

                return (
                  <div key={zone.id}>
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-[#142018]">{zone.name}</span>
                      <span className="font-mono text-xs font-semibold text-[#142018] tabular-nums shrink-0">
                        {zone.moisture.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFF2EC]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          zone.isIrrigating ? 'bg-[#1B6B8A]' : barColor
                        }`}
                        style={{ width: `${Math.max(4, Math.min(100, zone.moisture))}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-[#6A7B70]">
                      <span>
                        {zone.sensorId} · {zone.temperature.toFixed(1)}°C · {statusText}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          zone.isIrrigating
                            ? onStopZoneIrrigation(zone.id)
                            : onStartQuickIrrigation(zone.id)
                        }
                        className="inline-flex items-center gap-1 font-medium text-[#1A6B3C] hover:underline"
                      >
                        <Droplets className="h-3 w-3" />
                        {zone.isIrrigating ? 'Stop' : 'Water'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-[#DDE2DA] bg-white p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#142018]">
                  Recent alerts
                </h2>
                <p className="text-xs text-[#6A7B70]">
                  {unreadAlerts.length} unread of {state.alerts.length} total
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-xs font-medium text-[#1A6B3C] hover:underline"
              >
                All alerts
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#DDE2DA]">
              {state.alerts.slice(0, 3).map((alert) => (
                <div key={alert.id} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6A7B70]">
                    <span
                      className={
                        alert.severity === 'critical'
                          ? 'font-medium text-[#BE3426]'
                          : alert.severity === 'warning'
                            ? 'font-medium text-[#B86E0A]'
                            : 'font-medium text-[#1B6B8A]'
                      }
                    >
                      {alert.severity === 'critical'
                        ? 'Critical'
                        : alert.severity === 'warning'
                          ? 'Warning'
                          : 'Notice'}{' '}
                      · {alert.category}
                    </span>
                    <span className="font-mono tabular-nums">
                      {formatRelativeTime(alert.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#142018]">{alert.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-[#4E5F54]">{alert.message}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
