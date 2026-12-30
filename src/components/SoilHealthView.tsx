import { useState } from 'react';
import { BatteryCharging, Droplets, Radio, RefreshCw, SlidersHorizontal, Square, Wifi } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FieldZone, SensorStatus } from '../types/canecare';
import { formatRelativeTime } from '../utils/storage';

interface SoilHealthViewProps {
  zones: FieldZone[];
  liveFeedEnabled: boolean;
  onToggleLiveFeed: () => void;
  onSyncSensors: () => void;
  onCalibrateZone: (zoneId: string) => void;
  onStartZoneIrrigation: (zoneId: string) => void;
  onStopZoneIrrigation: (zoneId: string) => void;
}

function statusLabel(status: SensorStatus, isIrrigating: boolean): string {
  if (isIrrigating) return 'Irrigating';
  if (status === 'critical') return 'Critical';
  if (status === 'needs-water') return 'Needs water';
  if (status === 'offline') return 'Offline';
  return 'Optimal';
}

function statusColorClass(status: SensorStatus, isIrrigating: boolean): string {
  if (isIrrigating) return 'text-[#1B6B8A]';
  if (status === 'critical') return 'text-[#BE3426]';
  if (status === 'needs-water') return 'text-[#B86E0A]';
  if (status === 'offline') return 'text-[#6A7B70]';
  return 'text-[#1A6B3C]';
}

export function SoilHealthView({
  zones,
  liveFeedEnabled,
  onToggleLiveFeed,
  onSyncSensors,
  onCalibrateZone,
  onStartZoneIrrigation,
  onStopZoneIrrigation,
}: SoilHealthViewProps) {
  const [selectedZoneId, setSelectedZoneId] = useState<string>(zones[0]?.id ?? '');
  const [filter, setFilter] = useState<'all' | SensorStatus>('all');

  const selectedZone = zones.find((z) => z.id === selectedZoneId) ?? zones[0];
  const filteredZones = zones.filter((z) => (filter === 'all' ? true : z.status === filter));

  const ringRadius = 62;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const clampedMoisture = Math.max(0, Math.min(100, selectedZone.moisture));
  const strokeDashoffset = ringCircumference * (1 - clampedMoisture / 100);
  const strokeColor = selectedZone.isIrrigating
    ? '#1B6B8A'
    : selectedZone.status === 'critical'
      ? '#BE3426'
      : selectedZone.status === 'needs-water'
        ? '#B86E0A'
        : '#1A6B3C';

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142018] md:text-3xl">
            Soil Health Monitor
          </h1>
          <p className="mt-1 text-sm text-[#4E5F54]">
            Live subsurface moisture, root-zone temperature, chemistry, and probe diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLiveFeed}
            className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-medium transition-colors ${
              liveFeedEnabled
                ? 'border-[#1A6B3C]/30 bg-[#E8F2EC] text-[#1A6B3C]'
                : 'border-[#DDE2DA] bg-white text-[#4E5F54] hover:bg-[#EFF2EC]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            {liveFeedEnabled ? 'Live Feed: Active' : 'Live Feed: Paused'}
          </button>
          <button
            type="button"
            onClick={onSyncSensors}
            className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-4 py-2 text-xs font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Probes
          </button>
        </div>
      </div>

      {/* Zone Selector Tabs */}
      <div
        role="tablist"
        aria-label="Field blocks"
        className="flex flex-wrap gap-1.5 rounded-xl bg-[#EFF2EC] p-1.5"
      >
        {zones.map((zone) => {
          const active = zone.id === selectedZone.id;
          return (
            <button
              key={zone.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedZoneId(zone.id)}
              className={`min-h-[38px] flex-1 basis-[150px] whitespace-nowrap rounded-lg px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                active
                  ? 'bg-white text-[#142018] shadow-sm'
                  : 'text-[#4E5F54] hover:text-[#142018]'
              }`}
            >
              <span className="block truncate font-semibold">{zone.name}</span>
              <span className="mt-0.5 block font-mono text-[11px] text-[#6A7B70] tabular-nums">
                {zone.moisture.toFixed(1)}% · {zone.temperature.toFixed(1)}°C
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Zone Detail Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#DDE2DA] bg-white p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#142018]">
                {selectedZone.name}
              </h2>
              <p className="mt-0.5 text-xs text-[#6A7B70]">
                {selectedZone.sensorId} · {selectedZone.soilType} · {selectedZone.cropStage} ·{' '}
                {selectedZone.areaAcres} ac
              </p>
            </div>
            <span
              className={`shrink-0 text-xs font-semibold ${statusColorClass(
                selectedZone.status,
                selectedZone.isIrrigating
              )}`}
            >
              {statusLabel(selectedZone.status, selectedZone.isIrrigating)}
            </span>
          </div>

          {/* Crisp SVG Moisture Gauge */}
          <div className="my-6 flex flex-col items-center justify-center">
            <div className="relative flex h-[160px] w-[160px] items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                <circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  stroke="#EFF2EC"
                  strokeWidth="12"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={ringRadius}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-3xl font-semibold tracking-tight text-[#142018] tabular-nums">
                  {selectedZone.moisture.toFixed(1)}%
                </span>
                <span className="mt-0.5 text-xs text-[#6A7B70] tabular-nums">
                  Target {selectedZone.targetMoisture}%
                </span>
              </div>
            </div>
          </div>

          {/* Sensor Metrics Grid */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#DDE2DA] pt-5 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#6A7B70]">Soil temp</p>
              <p className="mt-0.5 font-mono font-semibold text-[#142018] tabular-nums">
                {selectedZone.temperature.toFixed(1)}°C
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6A7B70]">Soil pH</p>
              <p className="mt-0.5 font-mono font-semibold text-[#142018] tabular-nums">
                {selectedZone.ph.toFixed(1)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6A7B70]">Salinity (EC)</p>
              <p className="mt-0.5 font-mono font-semibold text-[#142018] tabular-nums">
                {selectedZone.ec.toFixed(1)} mS/cm
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-xs text-[#6A7B70]">
                <BatteryCharging className="h-3.5 w-3.5" /> Battery
              </p>
              <p
                className={`mt-0.5 font-mono font-semibold tabular-nums ${
                  selectedZone.battery < 40 ? 'text-[#B86E0A]' : 'text-[#142018]'
                }`}
              >
                {selectedZone.battery}%
              </p>
            </div>
            <div>
              <p className="flex items-center gap-1 text-xs text-[#6A7B70]">
                <Wifi className="h-3.5 w-3.5" /> Signal
              </p>
              <p className="mt-0.5 font-mono font-semibold text-[#142018] tabular-nums">
                {selectedZone.signal}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6A7B70]">Last read</p>
              <p className="mt-0.5 font-mono text-xs font-medium text-[#142018] tabular-nums">
                {formatRelativeTime(selectedZone.lastUpdated)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                selectedZone.isIrrigating
                  ? onStopZoneIrrigation(selectedZone.id)
                  : onStartZoneIrrigation(selectedZone.id)
              }
              className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                selectedZone.isIrrigating
                  ? 'border border-[#DDE2DA] bg-white text-[#142018] hover:bg-[#EFF2EC]'
                  : 'bg-[#1A6B3C] text-white hover:bg-[#145630]'
              }`}
            >
              {selectedZone.isIrrigating ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop Irrigation
                </>
              ) : (
                <>
                  <Droplets className="h-4 w-4" />
                  Irrigate Block
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onCalibrateZone(selectedZone.id)}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-4 py-2 text-sm font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#4E5F54]" />
              Calibrate
            </button>
          </div>
        </section>

        {/* Live Rolling Chart */}
        <section className="rounded-xl border border-[#DDE2DA] bg-white p-6 lg:col-span-7">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#142018]">
                Moisture &amp; temperature trend
              </h2>
              <p className="text-xs text-[#6A7B70]">
                Rolling probe history for {selectedZone.name}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#4E5F54]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-sm bg-[#1A6B3C]" />
                Moisture (%)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-sm bg-[#B86E0A]" />
                Temp (°C)
              </span>
            </div>
          </div>

          <div className="mt-6 h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={selectedZone.history}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="moistureFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1A6B3C" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#1A6B3C" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9EDE6" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 11, fill: '#6A7B70' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: '#6A7B70' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DDE2DA',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    name === 'moisture' ? `${Number(value).toFixed(1)}%` : `${Number(value).toFixed(1)}°C`,
                    name === 'moisture' ? 'Soil Moisture' : 'Soil Temperature',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="moisture"
                  stroke="#1A6B3C"
                  strokeWidth={2.2}
                  fill="url(#moistureFill)"
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="temperature"
                  stroke="#B86E0A"
                  strokeWidth={2}
                  fill="none"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* All Sensors Table */}
      <section className="rounded-xl border border-[#DDE2DA] bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-[#DDE2DA] px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#142018]">
              Field sensor network
            </h2>
            <p className="text-xs text-[#6A7B70]">All connected subsurface probes and valve status</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#EFF2EC] p-1">
            {(['all', 'optimal', 'needs-water', 'critical'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === tab
                    ? 'bg-white text-[#142018] shadow-sm'
                    : 'text-[#4E5F54] hover:text-[#142018]'
                }`}
              >
                {tab === 'all'
                  ? 'All'
                  : tab === 'optimal'
                    ? 'Optimal'
                    : tab === 'needs-water'
                      ? 'Needs water'
                      : 'Critical'}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DDE2DA] bg-[#F6F7F4] text-xs font-medium text-[#6A7B70]">
                <th className="px-6 py-3">Block / Probe</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Moisture</th>
                <th className="px-4 py-3 text-right">Temp</th>
                <th className="px-4 py-3 text-right">pH</th>
                <th className="px-4 py-3 text-right">Battery</th>
                <th className="px-4 py-3 text-right">Updated</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE2DA]">
              {filteredZones.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-[#6A7B70]">
                    No probes match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredZones.map((zone) => (
                  <tr
                    key={zone.id}
                    className={`transition-colors hover:bg-[#F9FAF7] ${
                      zone.id === selectedZone.id ? 'bg-[#FAFCF9]' : ''
                    }`}
                  >
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={() => setSelectedZoneId(zone.id)}
                        className="text-left"
                      >
                        <p className="font-medium text-[#142018] hover:text-[#1A6B3C]">
                          {zone.name}
                        </p>
                        <p className="font-mono text-xs text-[#6A7B70]">
                          {zone.sensorId} · {zone.soilType}
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-xs font-medium ${statusColorClass(
                          zone.status,
                          zone.isIrrigating
                        )}`}
                      >
                        {statusLabel(zone.status, zone.isIrrigating)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-medium text-[#142018] tabular-nums">
                      {zone.moisture.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[#4E5F54] tabular-nums">
                      {zone.temperature.toFixed(1)}°C
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-[#4E5F54] tabular-nums">
                      {zone.ph.toFixed(1)}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right font-mono tabular-nums ${
                        zone.battery < 40 ? 'font-medium text-[#B86E0A]' : 'text-[#4E5F54]'
                      }`}
                    >
                      {zone.battery}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-[#6A7B70] tabular-nums">
                      {formatRelativeTime(zone.lastUpdated)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          zone.isIrrigating
                            ? onStopZoneIrrigation(zone.id)
                            : onStartZoneIrrigation(zone.id)
                        }
                        className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          zone.isIrrigating
                            ? 'border border-[#DDE2DA] bg-white text-[#142018] hover:bg-[#EFF2EC]'
                            : 'bg-[#E8F2EC] text-[#1A6B3C] hover:bg-[#D7E9DE]'
                        }`}
                      >
                        {zone.isIrrigating ? 'Stop' : 'Irrigate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
