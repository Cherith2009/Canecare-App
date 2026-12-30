import {
  AlertThresholds,
  CaneCareState,
  DailyReportPoint,
  FieldZone,
  IrrigationSchedule,
  SoilHistoryPoint,
  WaterUsageLog,
  WeeklyReportPoint,
} from '../types/canecare';

export const ASSET_IMAGES = {
  heroField: '/src/assets/images/hero_sugarcane_field_1798645952441.jpg',
  authMist: '/src/assets/images/auth_irrigation_mist_1798645952997.jpg',
  sensorProbe: '/src/assets/images/soil_sensor_probe_1798645953385.jpg',
  valveStation: '/src/assets/images/drip_valve_station_1798645954600.jpg',
};

function makeHistory(baseMoisture: number, baseTemp: number): SoilHistoryPoint[] {
  const now = Date.now();
  const points: SoilHistoryPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const t = new Date(now - i * 5 * 60_000);
    const label = t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const moistureWave = Math.sin(i * 0.65) * 1.8 + (i * 0.18);
    const tempWave = Math.cos(i * 0.5) * 0.6;
    points.push({
      time: label,
      moisture: Number(Math.max(18, Math.min(92, baseMoisture + moistureWave - 1)).toFixed(1)),
      temperature: Number((baseTemp + tempWave).toFixed(1)),
    });
  }
  return points;
}

function makeInitialZones(): FieldZone[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'zone-north',
      name: 'North Ratoon Block',
      cropStage: 'Grand Growth',
      soilType: 'Clay Loam',
      areaAcres: 12.5,
      sensorId: 'CC-S101',
      moisture: 62.4,
      temperature: 26.8,
      ph: 6.5,
      ec: 1.4,
      battery: 94,
      signal: 98,
      status: 'optimal',
      targetMoisture: 60,
      lastUpdated: nowIso,
      isIrrigating: false,
      flowRateLpm: 95,
      history: makeHistory(62.4, 26.8),
    },
    {
      id: 'zone-east',
      name: 'East Loam Terrace',
      cropStage: 'Tillering',
      soilType: 'Silty Loam',
      areaAcres: 9.0,
      sensorId: 'CC-S102',
      moisture: 44.2,
      temperature: 28.4,
      ph: 6.8,
      ec: 1.7,
      battery: 87,
      signal: 91,
      status: 'needs-water',
      targetMoisture: 58,
      lastUpdated: nowIso,
      isIrrigating: false,
      flowRateLpm: 80,
      history: makeHistory(44.2, 28.4),
    },
    {
      id: 'zone-south',
      name: 'South Riverbank',
      cropStage: 'Ripening',
      soilType: 'Alluvial',
      areaAcres: 11.2,
      sensorId: 'CC-S103',
      moisture: 68.1,
      temperature: 25.6,
      ph: 6.3,
      ec: 1.1,
      battery: 79,
      signal: 95,
      status: 'optimal',
      targetMoisture: 55,
      lastUpdated: nowIso,
      isIrrigating: false,
      flowRateLpm: 105,
      history: makeHistory(68.1, 25.6),
    },
    {
      id: 'zone-west',
      name: 'West Ridge Plot',
      cropStage: 'Germination',
      soilType: 'Sandy Loam',
      areaAcres: 9.3,
      sensorId: 'CC-S104',
      moisture: 31.8,
      temperature: 30.1,
      ph: 7.0,
      ec: 2.1,
      battery: 34,
      signal: 72,
      status: 'critical',
      targetMoisture: 62,
      lastUpdated: nowIso,
      isIrrigating: false,
      flowRateLpm: 72,
      history: makeHistory(31.8, 30.1),
    },
  ];
}

function formatDayLabel(daysAgo: number): { label: string; date: string } {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    label: d.toLocaleDateString([], { weekday: 'short', day: 'numeric' }),
    date: d.toISOString().slice(0, 10),
  };
}

function makeDailyReport(): DailyReportPoint[] {
  const rows = [
    { daysAgo: 6, used: 11400, target: 12000, rainSaved: 0 },
    { daysAgo: 5, used: 10800, target: 12000, rainSaved: 1200 },
    { daysAgo: 4, used: 7200, target: 12000, rainSaved: 4800 },
    { daysAgo: 3, used: 9600, target: 12000, rainSaved: 2400 },
    { daysAgo: 2, used: 11900, target: 12000, rainSaved: 0 },
    { daysAgo: 1, used: 10200, target: 12000, rainSaved: 800 },
    { daysAgo: 0, used: 6850, target: 12000, rainSaved: 0 },
  ];
  return rows.map((r) => {
    const info = formatDayLabel(r.daysAgo);
    return {
      label: r.daysAgo === 0 ? 'Today' : info.label,
      date: info.date,
      used: r.used,
      target: r.target,
      rainSaved: r.rainSaved,
    };
  });
}

function makeWeeklyReport(): WeeklyReportPoint[] {
  return [
    { label: 'Wk 45', used: 78400, target: 84000, rainSaved: 6200 },
    { label: 'Wk 46', used: 81200, target: 84000, rainSaved: 3400 },
    { label: 'Wk 47', used: 66900, target: 84000, rainSaved: 18500 },
    { label: 'Wk 48', used: 74500, target: 84000, rainSaved: 9200 },
    { label: 'Wk 49', used: 79800, target: 84000, rainSaved: 2800 },
    { label: 'Wk 50', used: 71300, target: 84000, rainSaved: 12400 },
    { label: 'Wk 51', used: 68900, target: 84000, rainSaved: 14100 },
    { label: 'This Wk', used: 67950, target: 84000, rainSaved: 9200 },
  ];
}

function makeSchedules(): IrrigationSchedule[] {
  return [
    {
      id: 'sch-1',
      name: 'Morning Drip — North Block',
      zoneId: 'zone-north',
      days: ['Mon', 'Wed', 'Fri'],
      startTime: '05:30',
      durationMinutes: 45,
      mode: 'automatic',
      moistureThreshold: 58,
      estimatedLiters: 4275,
      status: 'scheduled',
      lastRun: 'Yesterday · 05:30',
    },
    {
      id: 'sch-2',
      name: 'Recovery Cycle — West Ridge',
      zoneId: 'zone-west',
      days: ['Daily'],
      startTime: '06:15',
      durationMinutes: 35,
      mode: 'moisture-triggered',
      moistureThreshold: 60,
      estimatedLiters: 2520,
      status: 'scheduled',
      lastRun: '2 days ago · 06:20',
    },
    {
      id: 'sch-3',
      name: 'Evening Mist — East Loam',
      zoneId: 'zone-east',
      days: ['Tue', 'Thu', 'Sat'],
      startTime: '17:45',
      durationMinutes: 40,
      mode: 'automatic',
      moistureThreshold: 55,
      estimatedLiters: 3200,
      status: 'scheduled',
      lastRun: 'Yesterday · 17:45',
    },
    {
      id: 'sch-4',
      name: 'Riverbank Supplemental',
      zoneId: 'zone-south',
      days: ['Sun', 'Wed'],
      startTime: '07:00',
      durationMinutes: 30,
      mode: 'manual',
      moistureThreshold: 50,
      estimatedLiters: 3150,
      status: 'paused',
      lastRun: '4 days ago · 07:00',
    },
  ];
}

function makeUsageLogs(): WaterUsageLog[] {
  const days = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    return d.toISOString().slice(0, 10);
  };
  return [
    {
      id: 'log-1',
      date: days(0),
      timestamp: new Date(Date.now() - 2 * 3600_000).toISOString(),
      zoneId: 'zone-north',
      zoneName: 'North Ratoon Block',
      source: 'Scheduled',
      durationMinutes: 45,
      volumeLiters: 4275,
      tankDeltaPct: -8.6,
    },
    {
      id: 'log-2',
      date: days(0),
      timestamp: new Date(Date.now() - 4 * 3600_000).toISOString(),
      zoneId: 'zone-east',
      zoneName: 'East Loam Terrace',
      source: 'Manual',
      durationMinutes: 32,
      volumeLiters: 2575,
      tankDeltaPct: -5.2,
    },
    {
      id: 'log-3',
      date: days(1),
      timestamp: new Date(Date.now() - 26 * 3600_000).toISOString(),
      zoneId: 'zone-west',
      zoneName: 'West Ridge Plot',
      source: 'Scheduled',
      durationMinutes: 40,
      volumeLiters: 2880,
      tankDeltaPct: -5.8,
    },
    {
      id: 'log-4',
      date: days(1),
      timestamp: new Date(Date.now() - 30 * 3600_000).toISOString(),
      zoneId: 'zone-south',
      zoneName: 'South Riverbank',
      source: 'Rain Skipped',
      durationMinutes: 0,
      volumeLiters: 0,
      tankDeltaPct: 0,
    },
    {
      id: 'log-5',
      date: days(1),
      timestamp: new Date(Date.now() - 34 * 3600_000).toISOString(),
      zoneId: 'zone-north',
      zoneName: 'North Ratoon Block',
      source: 'Scheduled',
      durationMinutes: 45,
      volumeLiters: 4275,
      tankDeltaPct: -8.6,
    },
    {
      id: 'log-6',
      date: days(2),
      timestamp: new Date(Date.now() - 52 * 3600_000).toISOString(),
      zoneId: 'zone-east',
      zoneName: 'East Loam Terrace',
      source: 'Scheduled',
      durationMinutes: 42,
      volumeLiters: 3360,
      tankDeltaPct: -6.7,
    },
    {
      id: 'log-7',
      date: days(3),
      timestamp: new Date(Date.now() - 75 * 3600_000).toISOString(),
      zoneId: 'zone-south',
      zoneName: 'South Riverbank',
      source: 'Scheduled',
      durationMinutes: 35,
      volumeLiters: 3675,
      tankDeltaPct: -7.4,
    },
  ];
}

export const DEFAULT_THRESHOLDS: AlertThresholds = {
  lowMoisturePct: 45,
  criticalMoisturePct: 35,
  highTempC: 31,
  lowTankPct: 25,
  rainAutoSkip: true,
  rainThresholdMm: 4,
};

export function createInitialFarmState(): CaneCareState {
  const now = Date.now();
  return {
    zones: makeInitialZones(),
    schedules: makeSchedules(),
    usageLogs: makeUsageLogs(),
    dailyReport: makeDailyReport(),
    weeklyReport: makeWeeklyReport(),
    alerts: [
      {
        id: 'alert-init-1',
        category: 'moisture',
        severity: 'critical',
        title: 'Low soil moisture in West Ridge Plot',
        message: 'Probe CC-S104 dropped to 31.8%, below the 35% critical germination threshold. Irrigation recommended.',
        zoneId: 'zone-west',
        timestamp: new Date(now - 14 * 60_000).toISOString(),
        read: false,
      },
      {
        id: 'alert-init-2',
        category: 'moisture',
        severity: 'warning',
        title: 'East Loam Terrace nearing target floor',
        message: 'Moisture is at 44.2% (target 58%). Scheduled evening drip cycle is ready to run.',
        zoneId: 'zone-east',
        timestamp: new Date(now - 52 * 60_000).toISOString(),
        read: false,
      },
      {
        id: 'alert-init-3',
        category: 'rain',
        severity: 'info',
        title: 'Light rainfall window forecast',
        message: 'Weather station shows 35% chance of passing showers overnight (estimated 3.5 mm).',
        timestamp: new Date(now - 140 * 60_000).toISOString(),
        read: true,
      },
      {
        id: 'alert-init-4',
        category: 'tank',
        severity: 'info',
        title: 'Main cistern at 74% capacity',
        message: '37,000 L available in Reservoir A — sufficient for approximately 3.2 scheduled irrigation days.',
        timestamp: new Date(now - 280 * 60_000).toISOString(),
        read: true,
      },
    ],
    thresholds: DEFAULT_THRESHOLDS,
    weather: {
      condition: 'Partly Cloudy',
      ambientTempC: 27.4,
      humidityPct: 64,
      rainMm: 0.4,
      windKph: 11,
      rainExpectedPct: 35,
    },
    tank: {
      capacityLiters: 50000,
      currentLiters: 37000,
      levelPct: 74,
      refillRateLpm: 180,
      lastRefilled: new Date(now - 18 * 3600_000).toISOString(),
    },
    lastSyncAt: new Date(now).toISOString(),
  };
}

export const DEMO_USER = {
  id: 'demo-greenleaf',
  name: 'Rohan Deshmukh',
  email: 'grower@greenleafestates.example',
  farmName: 'Greenleaf Estates',
  acreage: 42,
  role: 'Farm Manager',
  isDemo: true,
};
