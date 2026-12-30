import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { NotificationsView } from './components/NotificationsView';
import { ReportsView } from './components/ReportsView';
import { ScheduleModal } from './components/ScheduleModal';
import { ScheduleView } from './components/ScheduleView';
import { SoilHealthView } from './components/SoilHealthView';
import { ToastStack } from './components/ToastStack';
import { WelcomeScreen } from './components/WelcomeScreen';
import { createInitialFarmState, DEMO_USER } from './data/seedData';
import {
  AlertCategory,
  AlertItem,
  AlertSeverity,
  AlertThresholds,
  AppView,
  CaneCareState,
  IrrigationSchedule,
  ScreenMode,
  SensorStatus,
  ToastItem,
  UserProfile,
} from './types/canecare';
import { loadFarmState, loadSession, saveFarmState, saveSession } from './utils/storage';

function computeZoneStatus(
  moisture: number,
  thresholds: AlertThresholds
): SensorStatus {
  if (moisture < thresholds.criticalMoisturePct) return 'critical';
  if (moisture < thresholds.lowMoisturePct) return 'needs-water';
  return 'optimal';
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => loadSession());
  const [screen, setScreen] = useState<ScreenMode>(() => (loadSession() ? 'app' : 'welcome'));
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>('login');
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [farmState, setFarmState] = useState<CaneCareState>(() => {
    const existing = loadSession();
    return existing ? loadFarmState(existing.id) : createInitialFarmState();
  });
  const [liveFeedEnabled, setLiveFeedEnabled] = useState(true);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<IrrigationSchedule | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const lastAlertCooldownRef = useRef<Map<string, number>>(new Map());

  // Persist farm state whenever it changes for the signed-in user
  useEffect(() => {
    if (user) {
      saveFarmState(user.id, farmState);
    }
  }, [user, farmState]);

  // Clean up toast timers on unmount
  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  const pushToast = useCallback((title: string, message: string, severity: AlertSeverity) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, title, message, severity }, ...prev].slice(0, 3));
    const timerId = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      toastTimersRef.current.delete(id);
    }, 4500);
    toastTimersRef.current.set(id, timerId);
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timerId = toastTimersRef.current.get(id);
    if (timerId) {
      window.clearTimeout(timerId);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const createAlert = useCallback(
    (
      category: AlertCategory,
      severity: AlertSeverity,
      title: string,
      message: string,
      zoneId?: string,
      cooldownKey?: string
    ) => {
      if (cooldownKey) {
        const last = lastAlertCooldownRef.current.get(cooldownKey) ?? 0;
        if (Date.now() - last < 45_000) return;
        lastAlertCooldownRef.current.set(cooldownKey, Date.now());
      }
      const alert: AlertItem = {
        id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        severity,
        title,
        message,
        zoneId,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setFarmState((prev) => ({
        ...prev,
        alerts: [alert, ...prev.alerts].slice(0, 40),
      }));
      pushToast(title, message, severity);
    },
    [pushToast]
  );

  // Live sensor drift every 3.5 seconds when live feed is enabled
  useEffect(() => {
    if (screen !== 'app' || !liveFeedEnabled) return;

    const interval = window.setInterval(() => {
      const nowIso = new Date().toISOString();
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      setFarmState((prev) => {
        const nextZones = prev.zones.map((zone) => {
          const isRaining = prev.weather.rainMm >= 2;
          const deltaMoisture = zone.isIrrigating
            ? 0.45 + Math.random() * 0.2
            : isRaining
              ? 0.22 + Math.random() * 0.12
              : (Math.random() - 0.56) * 0.35;
          const nextMoisture = Number(
            Math.max(15, Math.min(92, zone.moisture + deltaMoisture)).toFixed(1)
          );
          const nextTemp = Number(
            Math.max(18, Math.min(39, zone.temperature + (Math.random() - 0.5) * 0.2)).toFixed(1)
          );
          const nextStatus = computeZoneStatus(nextMoisture, prev.thresholds);
          const nextHistory = [
            ...zone.history.slice(-11),
            { time: timeLabel, moisture: nextMoisture, temperature: nextTemp },
          ];
          return {
            ...zone,
            moisture: nextMoisture,
            temperature: nextTemp,
            status: nextStatus,
            lastUpdated: nowIso,
            history: nextHistory,
          };
        });

        return {
          ...prev,
          zones: nextZones,
          lastSyncAt: nowIso,
        };
      });
    }, 3500);

    return () => window.clearInterval(interval);
  }, [screen, liveFeedEnabled]);

  // Active irrigation 1-second timer (countdown, tank drain, report accumulation)
  useEffect(() => {
    if (screen !== 'app') return;
    const hasRunning =
      farmState.zones.some((z) => z.isIrrigating) ||
      farmState.schedules.some((s) => s.status === 'running');
    if (!hasRunning) return;

    const timer = window.setInterval(() => {
      let completedNames: string[] = [];
      let lowTankHit = false;

      setFarmState((prev) => {
        let tankLiters = prev.tank.currentLiters;
        let usedAdded = 0;

        const nextSchedules = prev.schedules.map((sch) => {
          if (sch.status !== 'running') return sch;
          const nextElapsed = (sch.elapsedSeconds ?? 0) + 1;
          const nextRemaining = Math.max(0, (sch.remainingSeconds ?? sch.durationMinutes * 60) - 1);
          if (nextRemaining <= 0) {
            completedNames.push(sch.name);
            return {
              ...sch,
              status: 'scheduled' as const,
              elapsedSeconds: 0,
              remainingSeconds: undefined,
              lastRun: `Today · ${new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}`,
            };
          }
          return {
            ...sch,
            elapsedSeconds: nextElapsed,
            remainingSeconds: nextRemaining,
          };
        });

        const nextZones = prev.zones.map((zone) => {
          if (!zone.isIrrigating) return zone;
          const stillScheduled = nextSchedules.some(
            (s) => s.zoneId === zone.id && s.status === 'running'
          );
          const hadCompletedSch = completedNames.some((name) =>
            prev.schedules.find((s) => s.name === name && s.zoneId === zone.id)
          );
          if (hadCompletedSch && !stillScheduled) {
            return { ...zone, isIrrigating: false };
          }
          const litersPerSec = zone.flowRateLpm / 60;
          if (tankLiters <= litersPerSec) {
            lowTankHit = true;
            return { ...zone, isIrrigating: false };
          }
          tankLiters -= litersPerSec;
          usedAdded += litersPerSec;
          return zone;
        });

        const nextTankPct = Number(
          Math.max(0, (tankLiters / Math.max(1, prev.tank.capacityLiters)) * 100).toFixed(1)
        );
        if (nextTankPct <= prev.thresholds.lowTankPct) {
          lowTankHit = true;
        }

        const nextDaily = prev.dailyReport.map((pt, idx) =>
          idx === prev.dailyReport.length - 1
            ? { ...pt, used: Math.round(pt.used + usedAdded) }
            : pt
        );
        const nextWeekly = prev.weeklyReport.map((pt, idx) =>
          idx === prev.weeklyReport.length - 1
            ? { ...pt, used: Math.round(pt.used + usedAdded) }
            : pt
        );

        return {
          ...prev,
          zones: nextZones,
          schedules: nextSchedules,
          dailyReport: nextDaily,
          weeklyReport: nextWeekly,
          tank: {
            ...prev.tank,
            currentLiters: Math.round(tankLiters),
            levelPct: nextTankPct,
          },
        };
      });

      if (completedNames.length > 0) {
        pushToast(
          'Irrigation cycle complete',
          `${completedNames[0]} finished and closed its valve automatically.`,
          'info'
        );
      }
      if (lowTankHit) {
        createAlert(
          'tank',
          'warning',
          'Water tank reserve running low',
          'Reservoir A dropped below your configured minimum threshold. Consider refilling soon.',
          undefined,
          'tank-low'
        );
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [screen, farmState.zones, farmState.schedules, pushToast, createAlert]);

  const handleAuthenticated = (profile: UserProfile) => {
    setUser(profile);
    saveSession(profile);
    setFarmState(loadFarmState(profile.id));
    setActiveView('dashboard');
    setScreen('app');
    pushToast('Signed in', `Welcome back to ${profile.farmName}.`, 'info');
  };

  const handleSignOut = () => {
    saveSession(null);
    setUser(null);
    setScreen('welcome');
  };

  const handleTryDemo = () => {
    handleAuthenticated(DEMO_USER);
  };

  const logWaterEvent = useCallback(
    (
      zoneId: string,
      source: 'Scheduled' | 'Manual' | 'Rain Skipped',
      durationMinutes: number,
      volumeLiters: number
    ) => {
      setFarmState((prev) => {
        const zone = prev.zones.find((z) => z.id === zoneId);
        const today = new Date().toISOString().slice(0, 10);
        const deltaPct =
          source === 'Rain Skipped'
            ? 0
            : -Number(((volumeLiters / Math.max(1, prev.tank.capacityLiters)) * 100).toFixed(1));
        return {
          ...prev,
          usageLogs: [
            {
              id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              date: today,
              timestamp: new Date().toISOString(),
              zoneId,
              zoneName: zone?.name ?? zoneId,
              source,
              durationMinutes,
              volumeLiters: Math.round(volumeLiters),
              tankDeltaPct: deltaPct,
            },
            ...prev.usageLogs,
          ].slice(0, 60),
        };
      });
    },
    []
  );

  const handleStartQuickIrrigation = (zoneId: string) => {
    const zone = farmState.zones.find((z) => z.id === zoneId);
    if (!zone) return;
    if (farmState.tank.levelPct <= 2) {
      createAlert(
        'tank',
        'critical',
        'Cannot start irrigation — tank empty',
        'Refill Reservoir A before opening block valves.'
      );
      return;
    }
    setFarmState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => (z.id === zoneId ? { ...z, isIrrigating: true } : z)),
    }));
    logWaterEvent(zoneId, 'Manual', 15, zone.flowRateLpm * 15);
    pushToast(
      `Irrigating ${zone.name}`,
      `Valve opened at ${zone.flowRateLpm} L/min.`,
      'info'
    );
  };

  const handleStopZoneIrrigation = (zoneId: string) => {
    const zone = farmState.zones.find((z) => z.id === zoneId);
    setFarmState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => (z.id === zoneId ? { ...z, isIrrigating: false } : z)),
      schedules: prev.schedules.map((s) =>
        s.zoneId === zoneId && s.status === 'running'
          ? { ...s, status: 'scheduled', remainingSeconds: undefined, elapsedSeconds: 0 }
          : s
      ),
    }));
    if (zone) {
      pushToast(`Stopped ${zone.name}`, 'Irrigation valve closed.', 'info');
    }
  };

  const handlePauseAllIrrigation = () => {
    setFarmState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) => ({ ...z, isIrrigating: false })),
      schedules: prev.schedules.map((s) =>
        s.status === 'running'
          ? { ...s, status: 'scheduled', remainingSeconds: undefined, elapsedSeconds: 0 }
          : s
      ),
    }));
    pushToast('All valves stopped', 'All active irrigation cycles have been closed.', 'info');
  };

  const handleStartSchedule = (scheduleId: string) => {
    const sch = farmState.schedules.find((s) => s.id === scheduleId);
    if (!sch) return;
    if (farmState.weather.rainMm >= farmState.thresholds.rainThresholdMm && farmState.thresholds.rainAutoSkip) {
      logWaterEvent(sch.zoneId, 'Rain Skipped', 0, 0);
      setFarmState((prev) => ({
        ...prev,
        dailyReport: prev.dailyReport.map((p, i) =>
          i === prev.dailyReport.length - 1
            ? { ...p, rainSaved: p.rainSaved + sch.estimatedLiters }
            : p
        ),
      }));
      createAlert(
        'rain',
        'info',
        `${sch.name} skipped due to rain`,
        `Auto-skip saved ${sch.estimatedLiters.toLocaleString()} L while rainfall is ${farmState.weather.rainMm.toFixed(1)} mm.`,
        sch.zoneId
      );
      return;
    }

    setFarmState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) =>
        s.id === scheduleId
          ? {
              ...s,
              status: 'running',
              elapsedSeconds: 0,
              remainingSeconds: s.durationMinutes * 60,
            }
          : s
      ),
      zones: prev.zones.map((z) => (z.id === sch.zoneId ? { ...z, isIrrigating: true } : z)),
    }));
    logWaterEvent(sch.zoneId, 'Scheduled', sch.durationMinutes, sch.estimatedLiters);
    pushToast(`Started ${sch.name}`, `Scheduled for ${sch.durationMinutes} min.`, 'info');
  };

  const handleStopSchedule = (scheduleId: string) => {
    const sch = farmState.schedules.find((s) => s.id === scheduleId);
    if (!sch) return;
    setFarmState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) =>
        s.id === scheduleId
          ? {
              ...s,
              status: 'scheduled',
              elapsedSeconds: 0,
              remainingSeconds: undefined,
            }
          : s
      ),
      zones: prev.zones.map((z) => (z.id === sch.zoneId ? { ...z, isIrrigating: false } : z)),
    }));
    pushToast(`Stopped ${sch.name}`, 'Cycle ended early and valve closed.', 'info');
  };

  const handleTogglePauseSchedule = (scheduleId: string) => {
    setFarmState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) =>
        s.id === scheduleId
          ? { ...s, status: s.status === 'paused' ? 'scheduled' : 'paused' }
          : s
      ),
    }));
  };

  const handleSaveSchedule = (
    payload: Omit<
      IrrigationSchedule,
      'id' | 'status' | 'lastRun' | 'remainingSeconds' | 'elapsedSeconds'
    >,
    existingId?: string
  ) => {
    if (existingId) {
      setFarmState((prev) => ({
        ...prev,
        schedules: prev.schedules.map((s) =>
          s.id === existingId ? { ...s, ...payload } : s
        ),
      }));
      pushToast('Schedule updated', `${payload.name} saved.`, 'info');
    } else {
      const next: IrrigationSchedule = {
        ...payload,
        id: `sch-${Date.now()}`,
        status: 'scheduled',
      };
      setFarmState((prev) => ({
        ...prev,
        schedules: [next, ...prev.schedules],
      }));
      pushToast('Schedule created', `${payload.name} added for ${payload.startTime}.`, 'info');
    }
    setEditingSchedule(null);
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    const sch = farmState.schedules.find((s) => s.id === scheduleId);
    setFarmState((prev) => ({
      ...prev,
      schedules: prev.schedules.filter((s) => s.id !== scheduleId),
      zones:
        sch && sch.status === 'running'
          ? prev.zones.map((z) => (z.id === sch.zoneId ? { ...z, isIrrigating: false } : z))
          : prev.zones,
    }));
    pushToast('Schedule removed', sch ? `${sch.name} deleted.` : 'Schedule deleted.', 'info');
  };

  const handleSyncSensors = () => {
    const nowIso = new Date().toISOString();
    setFarmState((prev) => ({
      ...prev,
      lastSyncAt: nowIso,
      zones: prev.zones.map((z) => ({
        ...z,
        lastUpdated: nowIso,
        signal: Math.min(100, Math.max(70, z.signal + Math.round((Math.random() - 0.3) * 3))),
      })),
    }));
    pushToast('Sensors synced', 'Latest readings collected from all 4 field probes.', 'info');
  };

  const handleCalibrateZone = (zoneId: string) => {
    const nowIso = new Date().toISOString();
    const zone = farmState.zones.find((z) => z.id === zoneId);
    setFarmState((prev) => ({
      ...prev,
      zones: prev.zones.map((z) =>
        z.id === zoneId
          ? { ...z, lastUpdated: nowIso, signal: Math.min(100, z.signal + 4) }
          : z
      ),
    }));
    pushToast(
      'Probe calibrated',
      `${zone?.sensorId ?? zoneId} baseline zero-point refreshed.`,
      'info'
    );
  };

  const handleSimulateRain = () => {
    setFarmState((prev) => ({
      ...prev,
      weather: {
        ...prev.weather,
        condition: 'Light Rain',
        rainMm: 6.4,
        rainExpectedPct: 85,
        humidityPct: 88,
      },
      zones: prev.zones.map((z) => ({
        ...z,
        isIrrigating: prev.thresholds.rainAutoSkip ? false : z.isIrrigating,
        moisture: Number(Math.min(92, z.moisture + 4.2).toFixed(1)),
        status: computeZoneStatus(Math.min(92, z.moisture + 4.2), prev.thresholds),
      })),
      schedules: prev.thresholds.rainAutoSkip
        ? prev.schedules.map((s) =>
            s.status === 'running'
              ? { ...s, status: 'scheduled', remainingSeconds: undefined, elapsedSeconds: 0 }
              : s
          )
        : prev.schedules,
      dailyReport: prev.dailyReport.map((p, idx) =>
        idx === prev.dailyReport.length - 1 ? { ...p, rainSaved: p.rainSaved + 2400 } : p
      ),
    }));
    createAlert(
      'rain',
      'info',
      'Rain detected — 6.4 mm/hr',
      farmState.thresholds.rainAutoSkip
        ? 'Active valves were paused automatically to conserve 2,400 L of water.'
        : 'Rain sensor triggered across Greenleaf station. Review open valves.'
    );
  };

  const handleSimulateDrySpell = () => {
    const targetZone = farmState.zones[1] ?? farmState.zones[0];
    if (!targetZone) return;
    const nextMoisture = Number(Math.max(18, farmState.thresholds.criticalMoisturePct - 4.2).toFixed(1));
    setFarmState((prev) => ({
      ...prev,
      weather: {
        ...prev.weather,
        condition: 'Clear',
        rainMm: 0,
        ambientTempC: 32.1,
        rainExpectedPct: 5,
      },
      zones: prev.zones.map((z) =>
        z.id === targetZone.id
          ? {
              ...z,
              moisture: nextMoisture,
              temperature: 32.4,
              status: 'critical',
            }
          : z
      ),
    }));
    createAlert(
      'moisture',
      'critical',
      `Critical moisture drop in ${targetZone.name}`,
      `Probe ${targetZone.sensorId} fell to ${nextMoisture}% during hot, dry conditions. Immediate irrigation advised.`,
      targetZone.id
    );
  };

  const handleSimulateLowTank = () => {
    const nextLiters = Math.round(farmState.tank.capacityLiters * 0.18);
    setFarmState((prev) => ({
      ...prev,
      tank: {
        ...prev.tank,
        currentLiters: nextLiters,
        levelPct: 18,
      },
    }));
    createAlert(
      'tank',
      'critical',
      'Water tank below reserve threshold (18%)',
      `Only ${nextLiters.toLocaleString()} L remains in Reservoir A. Schedule refill before next automated cycle.`
    );
  };

  const handleRefillTank = () => {
    const nextLiters = Math.round(farmState.tank.capacityLiters * 0.95);
    setFarmState((prev) => ({
      ...prev,
      tank: {
        ...prev.tank,
        currentLiters: nextLiters,
        levelPct: 95,
        lastRefilled: new Date().toISOString(),
      },
    }));
    createAlert(
      'tank',
      'info',
      'Reservoir A refilled to 95%',
      `${nextLiters.toLocaleString()} L is now available for scheduled irrigation.`
    );
  };

  if (screen === 'welcome') {
    return (
      <>
        <WelcomeScreen
          onGetStarted={() => {
            setAuthInitialMode('signup');
            setScreen('auth');
          }}
          onSignIn={() => {
            setAuthInitialMode('login');
            setScreen('auth');
          }}
          onTryDemo={handleTryDemo}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (screen === 'auth' || !user) {
    return (
      <>
        <AuthScreen
          initialMode={authInitialMode}
          onBack={() => setScreen('welcome')}
          onAuthenticated={handleAuthenticated}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const activeIrrigatingCount = farmState.zones.filter((z) => z.isIrrigating).length;

  return (
    <>
      <AppShell
        user={user}
        activeView={activeView}
        onChangeView={setActiveView}
        onSignOut={handleSignOut}
        liveFeedEnabled={liveFeedEnabled}
        onToggleLiveFeed={() => setLiveFeedEnabled((prev) => !prev)}
        alerts={farmState.alerts}
        onMarkAlertRead={(id) =>
          setFarmState((prev) => ({
            ...prev,
            alerts: prev.alerts.map((a) => (a.id === id ? { ...a, read: true } : a)),
          }))
        }
        onMarkAllAlertsRead={() =>
          setFarmState((prev) => ({
            ...prev,
            alerts: prev.alerts.map((a) => ({ ...a, read: true })),
          }))
        }
        activeIrrigatingCount={activeIrrigatingCount}
      >
        {activeView === 'dashboard' && (
          <DashboardView
            user={user}
            state={farmState}
            onNavigate={setActiveView}
            onStartQuickIrrigation={handleStartQuickIrrigation}
            onStopZoneIrrigation={handleStopZoneIrrigation}
            onPauseAllIrrigation={handlePauseAllIrrigation}
            onOpenNewSchedule={() => {
              setEditingSchedule(null);
              setScheduleModalOpen(true);
            }}
            onSyncSensors={handleSyncSensors}
            onSimulateRain={handleSimulateRain}
            onStartSchedule={handleStartSchedule}
            onStopSchedule={handleStopSchedule}
          />
        )}

        {activeView === 'soil-health' && (
          <SoilHealthView
            zones={farmState.zones}
            liveFeedEnabled={liveFeedEnabled}
            onToggleLiveFeed={() => setLiveFeedEnabled((prev) => !prev)}
            onSyncSensors={handleSyncSensors}
            onCalibrateZone={handleCalibrateZone}
            onStartZoneIrrigation={handleStartQuickIrrigation}
            onStopZoneIrrigation={handleStopZoneIrrigation}
          />
        )}

        {activeView === 'schedules' && (
          <ScheduleView
            schedules={farmState.schedules}
            zones={farmState.zones}
            onCreateNew={() => {
              setEditingSchedule(null);
              setScheduleModalOpen(true);
            }}
            onEdit={(sch) => {
              setEditingSchedule(sch);
              setScheduleModalOpen(true);
            }}
            onStart={handleStartSchedule}
            onStop={handleStopSchedule}
            onTogglePause={handleTogglePauseSchedule}
            onDelete={handleDeleteSchedule}
          />
        )}

        {activeView === 'reports' && (
          <ReportsView
            farmName={user.farmName}
            zones={farmState.zones}
            dailyReport={farmState.dailyReport}
            weeklyReport={farmState.weeklyReport}
            usageLogs={farmState.usageLogs}
          />
        )}

        {activeView === 'notifications' && (
          <NotificationsView
            alerts={farmState.alerts}
            thresholds={farmState.thresholds}
            tank={farmState.tank}
            weather={farmState.weather}
            onMarkRead={(id) =>
              setFarmState((prev) => ({
                ...prev,
                alerts: prev.alerts.map((a) => (a.id === id ? { ...a, read: true } : a)),
              }))
            }
            onMarkAllRead={() =>
              setFarmState((prev) => ({
                ...prev,
                alerts: prev.alerts.map((a) => ({ ...a, read: true })),
              }))
            }
            onDismiss={(id) =>
              setFarmState((prev) => ({
                ...prev,
                alerts: prev.alerts.filter((a) => a.id !== id),
              }))
            }
            onClearRead={() =>
              setFarmState((prev) => ({
                ...prev,
                alerts: prev.alerts.filter((a) => !a.read),
              }))
            }
            onUpdateThresholds={(next) =>
              setFarmState((prev) => ({
                ...prev,
                thresholds: next,
                zones: prev.zones.map((z) => ({
                  ...z,
                  status: computeZoneStatus(z.moisture, next),
                })),
              }))
            }
            onSimulateRain={handleSimulateRain}
            onSimulateDrySpell={handleSimulateDrySpell}
            onSimulateLowTank={handleSimulateLowTank}
            onRefillTank={handleRefillTank}
          />
        )}
      </AppShell>

      <ScheduleModal
        open={scheduleModalOpen}
        editingSchedule={editingSchedule}
        zones={farmState.zones}
        onClose={() => {
          setScheduleModalOpen(false);
          setEditingSchedule(null);
        }}
        onSave={handleSaveSchedule}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
