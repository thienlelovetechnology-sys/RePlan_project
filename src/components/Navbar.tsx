import React from 'react';
import {
  ShieldAlert,
  Brain,
  Sparkles,
  Calendar,
  BookOpen,
  UserCheck,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  Database,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onResetSeed: () => void;
  isResetting: boolean;
  calendarSynced: boolean;
  onSyncCalendar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onResetSeed,
  isResetting,
  calendarSynced,
  onSyncCalendar,
}) => {
  const navItems = [
    { id: 'knowledge', label: 'Learn & Knowledge Hub', icon: Database, badge: 'Ask Files & Quizzes' },
    { id: 'radar', label: 'Failure Risk Radar', icon: ShieldAlert, badge: 'High Risk' },
    { id: 'recovery', label: 'AI Recovery & Friction', icon: Sparkles, badge: '3 Policies' },
    { id: 'calendar', label: 'Resilient Calendar', icon: Calendar },
    { id: 'tasks', label: 'Courses & Tasks', icon: BookOpen },
    { id: 'profile', label: 'AI Model Adaptation', icon: UserCheck },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-6 h-6 text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                  RePlan AI
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-medium border border-indigo-500/30">
                  Resilience Coach
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Predictive Risk Engine & AI Study Recovery
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center space-x-3">
            <button
              onClick={onSyncCalendar}
              className={`flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all ${
                calendarSynced
                  ? 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
              }`}
              title="Google Calendar Integration Status"
            >
              <CheckCircle2 className={`w-3.5 h-3.5 ${calendarSynced ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className="hidden md:inline">
                {calendarSynced ? 'Google Calendar Synced' : 'Sync Google Calendar'}
              </span>
            </button>

            <button
              onClick={onResetSeed}
              disabled={isResetting}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-all disabled:opacity-50"
              title="Reset state to Alex's Broken Week scenario"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Reset Broken Week</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 overflow-x-auto no-scrollbar pt-1 pb-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.id === 'radar'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
