export type AppView =
  | 'dashboard'
  | 'soil-health'
  | 'schedules'
  | 'reports'
  | 'notifications';

export type ScreenMode = 'welcome' | 'auth' | 'app';

export type SensorStatus = 'optimal' | 'needs-water' | 'critical' | 'offline';

export type ScheduleMode = 'automatic' | 'manual' | 'moisture-triggered';

export type ScheduleStatus = 'running' | 'scheduled' | 'paused' | 'completed';

export type AlertCategory = 'moisture' | 'rain' | 'tank' | 'sensor';

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface StoredAccount {
  id: string;
  name: string;
  email: string;
  farmName: string;
  acreage: number;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  farmName: string;
  acreage: number;
  role: string;
  isDemo?: boolean;
}

export interface SoilHistoryPoint {
  time: string;
  moisture: number;
  temperature: number;
}

export interface FieldZone {
  id: string;
  name: string;
  cropStage: string;
  soilType: string;
  areaAcres: number;
  sensorId: string;
  moisture: number; // %
  temperature: number; // °C
  ph: number;
  ec: number; // mS/cm
  battery: number; // %
  signal: number; // %
  status: SensorStatus;
  targetMoisture: number; // %
  lastUpdated: string;
  isIrrigating: boolean;
  flowRateLpm: number; // liters per minute
  history: SoilHistoryPoint[];
}

export interface IrrigationSchedule {
  id: string;
  name: string;
  zoneId: string;
  days: string[]; // ['Mon', 'Wed', 'Fri']
  startTime: string; // '05:30'
  durationMinutes: number;
  mode: ScheduleMode;
  moistureThreshold: number; // %
  estimatedLiters: number;
  status: ScheduleStatus;
  lastRun?: string;
  remainingSeconds?: number;
  elapsedSeconds?: number;
}

export interface WaterUsageLog {
  id: string;
  date: string; // ISO date string 'YYYY-MM-DD'
  timestamp: string;
  zoneId: string;
  zoneName: string;
  source: 'Scheduled' | 'Manual' | 'Rain Skipped';
  durationMinutes: number;
  volumeLiters: number;
  tankDeltaPct: number;
}

export interface DailyReportPoint {
  label: string;
  date: string;
  used: number;
  target: number;
  rainSaved: number;
}

export interface WeeklyReportPoint {
  label: string;
  used: number;
  target: number;
  rainSaved: number;
}

export interface AlertItem {
  id: string;
  category: AlertCategory;
  severity: AlertSeverity;
  title: string;
  message: string;
  zoneId?: string;
  timestamp: string;
  read: boolean;
}

export interface AlertThresholds {
  lowMoisturePct: number;
  criticalMoisturePct: number;
  highTempC: number;
  lowTankPct: number;
  rainAutoSkip: boolean;
  rainThresholdMm: number;
}

export interface WeatherState {
  condition: 'Clear' | 'Partly Cloudy' | 'Light Rain' | 'Heavy Rain';
  ambientTempC: number;
  humidityPct: number;
  rainMm: number;
  windKph: number;
  rainExpectedPct: number;
}

export interface TankState {
  capacityLiters: number;
  currentLiters: number;
  levelPct: number;
  refillRateLpm: number;
  lastRefilled: string;
}

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
}

export interface CaneCareState {
  zones: FieldZone[];
  schedules: IrrigationSchedule[];
  usageLogs: WaterUsageLog[];
  dailyReport: DailyReportPoint[];
  weeklyReport: WeeklyReportPoint[];
  alerts: AlertItem[];
  thresholds: AlertThresholds;
  weather: WeatherState;
  tank: TankState;
  lastSyncAt: string;
}
