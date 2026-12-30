import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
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
  DailyReportPoint,
  FieldZone,
  WaterUsageLog,
  WeeklyReportPoint,
} from '../types/canecare';
import { exportWaterLogsCsv, formatLiters } from '../utils/storage';

interface ReportsViewProps {
  farmName: string;
  zones: FieldZone[];
  dailyReport: DailyReportPoint[];
  weeklyReport: WeeklyReportPoint[];
  usageLogs: WaterUsageLog[];
}

export function ReportsView({
  farmName,
  zones,
  dailyReport,
  weeklyReport,
  usageLogs,
}: ReportsViewProps) {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly'>('daily');
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const chartData = timeframe === 'daily' ? dailyReport : weeklyReport;
  const totalUsed = chartData.reduce((s, d) => s + d.used, 0);
  const totalTarget = chartData.reduce((s, d) => s + d.target, 0);
  const totalSaved = chartData.reduce((s, d) => s + d.rainSaved, 0);
  const avgUsed = totalUsed / Math.max(1, chartData.length);
  const efficiencyPct =
    totalTarget > 0 ? Math.round(((totalTarget - totalUsed) / totalTarget) * 100) : 0;

  const zoneTotals = useMemo(() => {
    const map = new Map<string, number>();
    zones.forEach((z) => map.set(z.id, 0));
    usageLogs.forEach((log) => {
      map.set(log.zoneId, (map.get(log.zoneId) ?? 0) + log.volumeLiters);
    });
    return zones.map((z) => ({
      name: z.name.split(' ')[0],
      fullName: z.name,
      volume: Math.round(map.get(z.id) ?? 0),
    }));
  }, [zones, usageLogs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return usageLogs.filter((log) => {
      const matchesZone = zoneFilter === 'all' || log.zoneId === zoneFilter;
      const matchesQuery =
        !q ||
        log.zoneName.toLowerCase().includes(q) ||
        log.source.toLowerCase().includes(q) ||
        log.date.includes(q);
      return matchesZone && matchesQuery;
    });
  }, [usageLogs, zoneFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#142018] md:text-3xl">
            Water Usage Report
          </h1>
          <p className="mt-1 text-sm text-[#4E5F54]">
            Track daily and weekly irrigation volumes, target budgets, and rain-saved water.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 rounded-lg bg-[#EFF2EC] p-1">
            <button
              type="button"
              onClick={() => setTimeframe('daily')}
              className={`min-h-[34px] whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                timeframe === 'daily'
                  ? 'bg-white text-[#142018] shadow-sm'
                  : 'text-[#4E5F54] hover:text-[#142018]'
              }`}
            >
              Daily (7 days)
            </button>
            <button
              type="button"
              onClick={() => setTimeframe('weekly')}
              className={`min-h-[34px] whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                timeframe === 'weekly'
                  ? 'bg-white text-[#142018] shadow-sm'
                  : 'text-[#4E5F54] hover:text-[#142018]'
              }`}
            >
              Weekly (8 wks)
            </button>
          </div>

          <button
            type="button"
            onClick={() => exportWaterLogsCsv(filteredLogs, farmName)}
            className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#DDE2DA] bg-white px-4 py-2 text-xs font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <p className="text-xs text-[#6A7B70]">
            Total used ({timeframe === 'daily' ? '7 days' : '8 weeks'})
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#142018] tabular-nums md:text-3xl">
            {formatLiters(totalUsed)}
          </p>
          <p className="mt-1 text-xs text-[#6A7B70] tabular-nums">
            Target {formatLiters(totalTarget)}
          </p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <p className="text-xs text-[#6A7B70]">
            {timeframe === 'daily' ? 'Daily average' : 'Weekly average'}
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#142018] tabular-nums md:text-3xl">
            {formatLiters(avgUsed)}
          </p>
          <p className="mt-1 text-xs text-[#6A7B70]">Across all active blocks</p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <p className="text-xs text-[#6A7B70]">Saved via rain skip</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#1A6B3C] tabular-nums md:text-3xl">
            {formatLiters(totalSaved)}
          </p>
          <p className="mt-1 text-xs text-[#6A7B70]">Automatic rainfall protection</p>
        </div>

        <div className="rounded-xl border border-[#DDE2DA] bg-white p-5">
          <p className="text-xs text-[#6A7B70]">Budget variance</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums md:text-3xl ${
              efficiencyPct >= 0 ? 'text-[#1A6B3C]' : 'text-[#B86E0A]'
            }`}
          >
            {efficiencyPct >= 0 ? `-${efficiencyPct}%` : `+${Math.abs(efficiencyPct)}%`}
          </p>
          <p className="mt-1 text-xs text-[#6A7B70]">
            {efficiencyPct >= 0 ? 'Under water allocation' : 'Above water allocation'}
          </p>
        </div>
      </section>

      {/* Primary Charts Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#DDE2DA] bg-white p-6 lg:col-span-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#142018]">
                {timeframe === 'daily' ? 'Daily consumption graph' : 'Weekly consumption graph'}
              </h2>
              <p className="text-xs text-[#6A7B70]">
                Actual volume applied vs. target budget and rain savings (L)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#4E5F54]">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#1B6B8A]" />
                Used
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#1A6B3C]" />
                Rain saved
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#DDE2DA]" />
                Target
              </span>
            </div>
          </div>

          <div className="mt-6 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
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
                    name === 'used'
                      ? 'Water Used'
                      : name === 'rainSaved'
                        ? 'Rain Saved'
                        : 'Target Budget',
                  ]}
                />
                <Bar dataKey="used" fill="#1B6B8A" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="rainSaved" fill="#1A6B3C" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="target" fill="#DDE2DA" radius={[4, 4, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#DDE2DA] bg-white p-6 lg:col-span-4">
          <h2 className="font-display text-lg font-semibold text-[#142018]">
            Usage by block
          </h2>
          <p className="text-xs text-[#6A7B70]">Logged liters applied per sugarcane zone</p>

          <div className="mt-6 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={zoneTotals}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E9EDE6" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#6A7B70' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `${(v / 1000).toFixed(1)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={56}
                  tick={{ fontSize: 12, fill: '#142018' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F2F5F0' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DDE2DA',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown) => [`${Number(value).toLocaleString()} L`, 'Volume']}
                />
                <Bar dataKey="volume" fill="#1A6B3C" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Detailed Log Table */}
      <section className="rounded-xl border border-[#DDE2DA] bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-[#DDE2DA] px-6 py-4 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#142018]">
              Irrigation activity log
            </h2>
            <p className="text-xs text-[#6A7B70]">
              {filteredLogs.length} recorded {filteredLogs.length === 1 ? 'event' : 'events'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6A7B70]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search block or source…"
                className="min-h-[36px] w-[200px] rounded-lg border border-[#DDE2DA] bg-white pl-8 pr-3 text-xs text-[#142018] focus:border-[#1A6B3C] focus:outline-none"
              />
            </div>

            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              aria-label="Filter by block"
              className="min-h-[36px] rounded-lg border border-[#DDE2DA] bg-white px-3 text-xs text-[#142018] focus:border-[#1A6B3C] focus:outline-none"
            >
              <option value="all">All blocks</option>
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DDE2DA] bg-[#F6F7F4] text-xs font-medium text-[#6A7B70]">
                <th className="px-6 py-3">Date</th>
                <th className="px-4 py-3">Block</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Duration</th>
                <th className="px-4 py-3 text-right">Volume</th>
                <th className="px-6 py-3 text-right">Tank delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE2DA]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#6A7B70]">
                    No usage logs match your current search or filter.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F9FAF7]">
                    <td className="px-6 py-3 font-mono text-xs text-[#4E5F54] tabular-nums">
                      {log.date}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#142018]">{log.zoneName}</td>
                    <td className="px-4 py-3 text-xs text-[#4E5F54]">
                      <span
                        className={
                          log.source === 'Rain Skipped'
                            ? 'font-medium text-[#1A6B3C]'
                            : log.source === 'Manual'
                              ? 'font-medium text-[#1B6B8A]'
                              : ''
                        }
                      >
                        {log.source}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#4E5F54] tabular-nums">
                      {log.durationMinutes} min
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#142018] tabular-nums">
                      {formatLiters(log.volumeLiters)}
                    </td>
                    <td className="px-6 py-3 text-right font-mono text-xs text-[#6A7B70] tabular-nums">
                      {log.tankDeltaPct === 0 ? '0.0%' : `${log.tankDeltaPct.toFixed(1)}%`}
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
