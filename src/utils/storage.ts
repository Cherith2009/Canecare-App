import { CaneCareState, StoredAccount, UserProfile, WaterUsageLog } from '../types/canecare';
import { createInitialFarmState } from '../data/seedData';

const ACCOUNTS_KEY = 'canecare_accounts_v1';
const SESSION_KEY = 'canecare_session_v1';
const STATE_PREFIX = 'canecare_farm_state_v1_';

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadSession(): UserProfile | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function saveSession(user: UserProfile | null): void {
  try {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export function loadFarmState(userId: string): CaneCareState {
  try {
    const raw = localStorage.getItem(`${STATE_PREFIX}${userId}`);
    if (raw) {
      return JSON.parse(raw) as CaneCareState;
    }
  } catch {
    // fallback to seed state
  }
  return createInitialFarmState();
}

export function saveFarmState(userId: string, state: CaneCareState): void {
  try {
    localStorage.setItem(`${STATE_PREFIX}${userId}`, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatLiters(liters: number): string {
  return `${Math.round(liters).toLocaleString()} L`;
}

export function exportWaterLogsCsv(logs: WaterUsageLog[], farmName: string): void {
  const header = ['Date', 'Timestamp', 'Zone', 'Source', 'Duration (min)', 'Volume (L)', 'Tank Delta (%)'];
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows = logs.map((l) => [
    l.date,
    new Date(l.timestamp).toLocaleString(),
    l.zoneName,
    l.source,
    l.durationMinutes,
    Math.round(l.volumeLiters),
    l.tankDeltaPct.toFixed(1),
  ]);
  const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${farmName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-water-report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
