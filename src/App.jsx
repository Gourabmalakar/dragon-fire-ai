import { useState, lazy, Suspense } from 'react';
import { Flame, TrendingUp, Briefcase, GitCompare, MessageSquare, Settings as SettingsIcon, RotateCcw, Save } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { useFireCalc } from './hooks/useFireCalc.js';
import { formatCurrency, formatPct } from './lib/formatters.js';
import { ToastContainer } from './components/shared/Toast.jsx';
import OnboardingWizard from './components/onboarding/OnboardingWizard.jsx';
import './App.css';

const Dashboard = lazy(() => import('./components/dashboard/Dashboard.jsx'));
const Projections = lazy(() => import('./components/projections/Projections.jsx'));
const Portfolio = lazy(() => import('./components/portfolio/Portfolio.jsx'));
const Scenarios = lazy(() => import('./components/scenarios/Scenarios.jsx'));
const Chat = lazy(() => import('./components/chat/Chat.jsx'));
const SettingsPage = lazy(() => import('./components/settings/Settings.jsx'));

function AppContent() {
  const { state } = useApp();
  const profile = state.profile;

  if (!profile || !profile.onboardingComplete) {
    return <OnboardingWizard />;
  }

  return <MainApp />;
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: Flame },
  { id: 'projections', label: 'Projections', icon: TrendingUp },
  { id: 'portfolio', label: 'Portfolio', icon: Briefcase },
  { id: 'scenarios', label: 'Scenarios', icon: GitCompare },
  { id: 'chat', label: 'AI Advisor', icon: MessageSquare },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function MainApp() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { profile, projections } = useFireCalc();
  const { state, dispatch, addToast } = useApp();

  const fc = (v) => formatCurrency(v, profile?.currency);

  const handleReset = () => {
    if (window.confirm('This will erase all your data and start fresh. Are you sure?')) {
      dispatch({ type: 'RESET_ALL' });
    }
  };

  const handleSaveProfile = () => {
    const name = window.prompt('Name this saved profile:', profile?.name ? `${profile.name}'s Plan` : 'My FIRE Plan');
    if (!name) return;
    dispatch({ type: 'SAVE_PROFILE_SLOT', name });
    addToast(`Profile "${name}" saved!`, 'success');
  };

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard onNavigate={setActiveTab} />;
      case 'projections': return <Projections />;
      case 'portfolio': return <Portfolio />;
      case 'scenarios': return <Scenarios />;
      case 'chat': return <Chat onNavigate={setActiveTab} />;
      case 'settings': return <SettingsPage />;
      default: return <Dashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-bg-base flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 border-r border-bg-border bg-bg-surface p-4 fixed h-full z-10">
        <div className="flex items-center gap-2 mb-8">
          <span className="text-2xl">🐉🔥</span>
          <span className="font-display font-bold text-lg">Dragon Fire</span>
        </div>
        <nav className="space-y-1 flex-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  isActive
                    ? 'bg-fire-600/10 text-fire-400 border border-fire-600/30'
                    : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </button>
            );
          })}
        </nav>
        {projections && (
          <div className="border-t border-bg-border pt-4 space-y-2 text-xs">
            <p className="text-text-muted uppercase tracking-wider font-medium">Quick Stats</p>
            <div className="flex justify-between"><span className="text-text-muted">Net Worth</span><span className="font-mono">{fc(profile?.currentNW)}</span></div>
            <div className="flex justify-between"><span className="text-text-muted">Retire in</span><span className="font-mono">{projections.yearsToRetirement} yrs</span></div>
            <div className="flex justify-between"><span className="text-text-muted">Coverage</span><span className="font-mono">{formatPct(projections.coverage, 0)}</span></div>
          </div>
        )}
        <div className="border-t border-bg-border pt-3 mt-3 space-y-1.5">
          <button onClick={handleSaveProfile}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-text-muted hover:text-wealth-400 hover:bg-bg-elevated transition-colors">
            <Save size={14} /> Save Profile
          </button>
          <button onClick={handleReset}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-text-muted hover:text-danger-500 hover:bg-bg-elevated transition-colors">
            <RotateCcw size={14} /> Reset & Start Over
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-60 pb-20 lg:pb-6">
        <div className="max-w-6xl mx-auto p-4 lg:p-6">
          <Suspense fallback={<div className="flex items-center justify-center py-20"><span className="text-text-muted">Loading...</span></div>}>
            {renderTab()}
          </Suspense>
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-bg-surface border-t border-bg-border flex z-20">
        {NAV_ITEMS.slice(0, 5).map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-xs transition-colors ${
                isActive ? 'text-fire-400' : 'text-text-muted'
              }`}
            >
              <Icon size={20} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
      <ToastContainer />
    </AppProvider>
  );
}
