import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  Droplets,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Sprout,
  X,
} from 'lucide-react';
import { AlertItem, AppView, UserProfile } from '../types/canecare';
import { formatRelativeTime } from '../utils/storage';

interface AppShellProps {
  user: UserProfile;
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onSignOut: () => void;
  liveFeedEnabled: boolean;
  onToggleLiveFeed: () => void;
  alerts: AlertItem[];
  onMarkAlertRead: (id: string) => void;
  onMarkAllAlertsRead: () => void;
  activeIrrigatingCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppView; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'soil-health', label: 'Soil Health', icon: Sprout },
  { id: 'schedules', label: 'Schedules', icon: CalendarClock },
  { id: 'reports', label: 'Water Reports', icon: BarChart3 },
  { id: 'notifications', label: 'Alerts', icon: Bell },
];

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Dashboard',
  'soil-health': 'Soil Health Monitor',
  schedules: 'Irrigation Schedule',
  reports: 'Water Usage Report',
  notifications: 'Notifications & Alerts',
};

export function AppShell({
  user,
  activeView,
  onChangeView,
  onSignOut,
  liveFeedEnabled,
  onToggleLiveFeed,
  alerts,
  onMarkAlertRead,
  onMarkAllAlertsRead,
  activeIrrigatingCount,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const unreadCount = alerts.filter((a) => !a.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBellOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleNav = (view: AppView) => {
    onChangeView(view);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex items-center justify-between border-b border-[#DDE2DA] px-5 py-4">
          <button
            type="button"
            onClick={() => handleNav('dashboard')}
            className="font-display text-xl font-bold tracking-tight text-[#142018] whitespace-nowrap shrink-0"
          >
            CaneCare
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-md p-1.5 text-[#4E5F54] hover:bg-[#EFF2EC] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#E8F2EC] text-[#1A6B3C]'
                    : 'text-[#4E5F54] hover:bg-[#EFF2EC] hover:text-[#142018]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={isActive ? 2 : 1.75} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'notifications' && unreadCount > 0 && (
                  <span className="font-mono text-xs font-semibold text-[#BE3426] tabular-nums">
                    {unreadCount}
                  </span>
                )}
                {item.id === 'schedules' && activeIrrigatingCount > 0 && (
                  <span className="flex items-center gap-1 font-mono text-xs font-medium text-[#1B6B8A] tabular-nums">
                    <Droplets className="h-3 w-3" />
                    {activeIrrigatingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#DDE2DA] p-4">
        <div className="mb-3 min-w-0 px-1">
          <p className="truncate text-sm font-semibold text-[#142018]">{user.name}</p>
          <p className="truncate text-xs text-[#6A7B70]">
            {user.farmName} · {user.acreage} ac
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#4E5F54] transition-colors hover:bg-[#EFF2EC] hover:text-[#142018]"
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F7F4] text-[#142018]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[248px] shrink-0 border-r border-[#DDE2DA] lg:block">
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#142018]/35"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[264px] max-w-[82vw] border-r border-[#DDE2DA] bg-white shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-4 border-b border-[#DDE2DA] bg-[#F6F7F4]/95 px-4 backdrop-blur-sm md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-[#4E5F54] hover:bg-[#EFF2EC] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden truncate text-[#6A7B70] sm:inline">{user.farmName}</span>
              <span className="hidden text-[#DDE2DA] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-[#142018]">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLiveFeed}
              title={liveFeedEnabled ? 'Pause live sensor feed' : 'Resume live sensor feed'}
              className={`inline-flex min-h-[36px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                liveFeedEnabled
                  ? 'border-[#1A6B3C]/30 bg-[#E8F2EC] text-[#1A6B3C]'
                  : 'border-[#DDE2DA] bg-white text-[#4E5F54] hover:bg-[#EFF2EC]'
              }`}
            >
              <Radio className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
              <span className="hidden sm:inline">
                {liveFeedEnabled ? 'Live feed on' : 'Live feed paused'}
              </span>
              <span className="sm:hidden">{liveFeedEnabled ? 'Live' : 'Paused'}</span>
            </button>

            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={bellOpen}
                className="relative flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#DDE2DA] bg-white text-[#142018] transition-colors hover:bg-[#EFF2EC]"
              >
                <Bell className="h-4 w-4" strokeWidth={1.8} />
                {unreadCount > 0 && (
                  <span className="ml-1 font-mono text-xs font-semibold text-[#BE3426] tabular-nums pr-0.5">
                    {unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#DDE2DA] bg-white shadow-lg">
                  <div className="flex items-center justify-between border-b border-[#DDE2DA] px-4 py-3">
                    <span className="text-sm font-semibold text-[#142018]">Recent alerts</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllAlertsRead}
                        className="text-xs font-medium text-[#1A6B3C] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[320px] divide-y divide-[#DDE2DA] overflow-y-auto">
                    {alerts.slice(0, 5).length === 0 ? (
                      <div className="px-4 py-8 text-center text-xs text-[#6A7B70]">
                        No field alerts right now.
                      </div>
                    ) : (
                      alerts.slice(0, 5).map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            onMarkAlertRead(alert.id);
                            setBellOpen(false);
                            onChangeView('notifications');
                          }}
                          className={`block w-full px-4 py-3 text-left transition-colors hover:bg-[#F6F7F4] ${
                            alert.read ? 'opacity-75' : 'bg-[#FAFCF9]'
                          }`}
                        >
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
                                  : 'Update'}{' '}
                              · {alert.category}
                            </span>
                            <span className="font-mono tabular-nums">
                              {formatRelativeTime(alert.timestamp)}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-medium text-[#142018]">{alert.title}</p>
                        </button>
                      ))
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      onChangeView('notifications');
                    }}
                    className="block w-full border-t border-[#DDE2DA] bg-[#F6F7F4] px-4 py-2.5 text-center text-xs font-semibold text-[#1A6B3C] hover:bg-[#EFF2EC]"
                  >
                    View all notifications
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
