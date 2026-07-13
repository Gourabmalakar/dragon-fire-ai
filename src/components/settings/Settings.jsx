import { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useFireCalc } from '../../hooks/useFireCalc.js';
import { Card, Button, Input, Slider, Select } from '../shared/UI.jsx';
import { getProviders, testConnection } from '../../lib/aiProviders.js';
import { STORAGE_KEYS } from '../../lib/storage.js';
import { glossary } from '../../data/glossary.js';
import { formatCurrency } from '../../lib/formatters.js';
import { Sun, Moon, CheckCircle, XCircle } from 'lucide-react';

export default function Settings() {
  const { state, dispatch, addToast } = useApp();
  const { profile } = useFireCalc();
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [testFb1, setTestFb1] = useState(null);
  const [testingFb1, setTestingFb1] = useState(false);
  const [testFb2, setTestFb2] = useState(null);
  const [testingFb2, setTestingFb2] = useState(false);
  const [openGlossary, setOpenGlossary] = useState(null);

  if (!profile) return null;

  const update = (field, value) => {
    dispatch({ type: 'UPDATE_PROFILE', field, value });
  };

  const updateSettings = (payload) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload });
  };

  const handleTest = async (provider, apiKey, setResult, setLoading) => {
    if (!provider || !apiKey) return;
    setLoading(true);
    setResult(null);
    try {
      const result = await testConnection(provider, apiKey);
      setResult(result);
    } catch (e) {
      setResult({ success: false, error: e.message });
    }
    setLoading(false);
  };

  const handleExportJSON = () => {
    const data = {
      profile: state.profile,
      portfolio: state.portfolio,
      scenarios: state.scenarios,
      settings: { ...state.settings, apiKey: '', fallbackKey1: '', fallbackKey2: '' },
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dragonfire_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Data exported successfully', 'success');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        if (data.profile) dispatch({ type: 'SET_PROFILE', payload: data.profile });
        if (data.portfolio) dispatch({ type: 'SET_PORTFOLIO', payload: data.portfolio });
        addToast('Data imported successfully', 'success');
      } catch {
        addToast('Invalid file format', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (window.confirm('This will delete all your data and start fresh. Are you sure?')) {
      dispatch({ type: 'RESET_ALL' });
      addToast('All data cleared — restarting', 'info');
    }
  };

  const providers = getProviders();
  const fc = (v) => formatCurrency(v, profile.currency);
  const totalPassive = (profile.currentDividendIncome || 0) + (profile.currentRentalIncome || 0) + (profile.currentInterestIncome || 0);

  return (
    <div className="space-y-6 max-w-3xl">
      <h2 className="text-2xl font-display font-bold">Settings</h2>

      {/* Personal Details */}
      <Card>
        <h3 className="font-semibold mb-4">Personal Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Name" value={profile.name} onChange={e => update('name', e.target.value)} />
          <div>
            <label className="text-sm text-text-secondary mb-1 block">Country</label>
            <select value={profile.country || 'India'} onChange={e => {
              const c = { India: { c: 'INR', inf: 0.06 }, USA: { c: 'USD', inf: 0.03 }, UK: { c: 'GBP', inf: 0.035 }, Singapore: { c: 'SGD', inf: 0.025 } }[e.target.value] || { c: 'INR', inf: 0.06 };
              update('country', e.target.value); update('currency', c.c); update('indiaInflation', c.inf);
            }} className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary focus:border-fire-500 outline-none">
              <option value="India">India</option>
              <option value="USA">USA</option>
              <option value="UK">UK</option>
              <option value="Singapore">Singapore</option>
            </select>
          </div>
          <Slider label="Current Age" value={profile.currentAge} onChange={v => update('currentAge', v)} min={18} max={65} />
          <Slider label="Retirement Age" value={profile.retirementAge} onChange={v => update('retirementAge', v)} min={profile.currentAge + 1} max={70} />
          <Slider label="Life Expectancy" value={profile.lifeExpectancy} onChange={v => update('lifeExpectancy', v)} min={70} max={100} />
          <div>
            <label className="text-sm text-text-secondary mb-1 block">Household</label>
            <select value={profile.dependents || 'solo'} onChange={e => update('dependents', e.target.value)}
              className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary focus:border-fire-500 outline-none">
              <option value="solo">Just me</option>
              <option value="me+partner">With partner</option>
              <option value="family">Family + kids</option>
              <option value="extended">+ Aging parents</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Income */}
      <Card>
        <h3 className="font-semibold mb-4">Income & Savings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Monthly Salary (after tax)" type="number" value={profile.monthlySalary || 0} onChange={e => update('monthlySalary', Number(e.target.value))} />
          <Input label="Monthly SIP / Savings" type="number" value={profile.monthlySIP} onChange={e => update('monthlySIP', Number(e.target.value))} />
          <Input label="Monthly Expenses" type="number" value={profile.monthlyExpense} onChange={e => update('monthlyExpense', Number(e.target.value))} />
          <Slider label="Annual SIP Step-up %" value={Math.round(profile.stepupRate * 100)} onChange={v => update('stepupRate', v / 100)} min={0} max={30} suffix="%" />
        </div>
        <div className="mt-3 p-3 bg-bg-elevated rounded-xl">
          <p className="text-xs text-text-muted mb-2">Other Monthly Income (optional)</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MiniInput label="Rental" value={profile.otherIncome?.rental || 0} onChange={v => update('otherIncome', { ...profile.otherIncome, rental: v })} />
            <MiniInput label="Freelance" value={profile.otherIncome?.freelance || 0} onChange={v => update('otherIncome', { ...profile.otherIncome, freelance: v })} />
            <MiniInput label="Business" value={profile.otherIncome?.business || 0} onChange={v => update('otherIncome', { ...profile.otherIncome, business: v })} />
            <MiniInput label="Spouse" value={profile.otherIncome?.spouse || 0} onChange={v => update('otherIncome', { ...profile.otherIncome, spouse: v })} />
          </div>
        </div>
      </Card>

      {/* Current Wealth */}
      <Card>
        <h3 className="font-semibold mb-4">Current Wealth & Investments</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Cash / Bank Savings" type="number" value={profile.cashSavings || 0} onChange={e => update('cashSavings', Number(e.target.value))} />
          <Input label="India Stocks / Equity MFs" type="number" value={profile.indiaStocks || 0} onChange={e => update('indiaStocks', Number(e.target.value))} />
          <Input label="India Bonds / FDs / Debt" type="number" value={profile.indiaBonds || 0} onChange={e => update('indiaBonds', Number(e.target.value))} />
          <Input label="REITs / Gold / Other" type="number" value={profile.indiaOther || 0} onChange={e => update('indiaOther', Number(e.target.value))} />
          <Input label="US Stocks / ETFs ($)" type="number" value={profile.usStocks || 0} onChange={e => update('usStocks', Number(e.target.value))} />
          <Input label="US Bonds ($)" type="number" value={profile.usBonds || 0} onChange={e => update('usBonds', Number(e.target.value))} />
        </div>
        <div className="mt-3 flex items-center justify-between bg-fire-600/5 border border-fire-500/30 rounded-xl px-4 py-3">
          <span className="text-sm font-semibold">Total Net Worth</span>
          <span className="font-mono font-bold text-lg text-fire-400">{fc(profile.currentNW)}</span>
        </div>
        <div className="mt-3 p-3 bg-bg-elevated rounded-xl">
          <p className="text-xs text-text-muted mb-2">Current Passive Income (monthly)</p>
          <div className="grid grid-cols-3 gap-3">
            <MiniInput label="Dividends" value={profile.currentDividendIncome || 0} onChange={v => update('currentDividendIncome', v)} />
            <MiniInput label="Rental" value={profile.currentRentalIncome || 0} onChange={v => update('currentRentalIncome', v)} />
            <MiniInput label="Interest" value={profile.currentInterestIncome || 0} onChange={v => update('currentInterestIncome', v)} />
          </div>
          <p className="text-xs text-text-muted mt-2">Total: <span className="font-mono text-fire-400">{fc(totalPassive)}/mo</span></p>
        </div>
      </Card>

      {/* Retirement Goals */}
      <Card>
        <h3 className="font-semibold mb-4">Retirement Goals</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-text-secondary mb-1 block">Lifestyle in Retirement</label>
            <select value={profile.lifestyleMultiplier} onChange={e => update('lifestyleMultiplier', Number(e.target.value))}
              className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary focus:border-fire-500 outline-none">
              <option value={0.8}>Less than now (0.8x)</option>
              <option value={1.0}>Same as now (1.0x)</option>
              <option value={1.25}>A bit more (1.25x)</option>
              <option value={1.5}>Much more (1.5x)</option>
            </select>
          </div>
          <div>
            <label className="text-sm text-text-secondary mb-1 block">Risk Appetite</label>
            <select value={profile.riskTolerance} onChange={e => {
              const r = { conservative: { ret: 9, yld: 4 }, balanced: { ret: 11, yld: 3.5 }, aggressive: { ret: 13, yld: 3 } }[e.target.value] || { ret: 11, yld: 3.5 };
              update('riskTolerance', e.target.value); update('portfolioReturn', r.ret / 100); update('dividendYield', r.yld / 100);
            }} className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary focus:border-fire-500 outline-none">
              <option value="conservative">Safe (~9% return)</option>
              <option value="balanced">Balanced (~11% return)</option>
              <option value="aggressive">Growth (~13% return)</option>
            </select>
          </div>
          <Slider label="Emergency Fund (months)" value={profile.emergencyMonths || 6} onChange={v => update('emergencyMonths', v)} min={3} max={24} />
        </div>
      </Card>

      {/* Return Assumptions */}
      <Card>
        <h3 className="font-semibold mb-4">Return Assumptions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Slider label="Portfolio Return %" value={Math.round(profile.portfolioReturn * 100)} onChange={v => update('portfolioReturn', v / 100)} min={6} max={18} suffix="%" />
          <Slider label="Dividend Yield %" value={+(profile.dividendYield * 100).toFixed(1)} onChange={v => update('dividendYield', v / 100)} min={2} max={8} step={0.5} suffix="%" />
          <Slider label="Inflation %" value={Math.round(profile.indiaInflation * 100)} onChange={v => update('indiaInflation', v / 100)} min={3} max={10} suffix="%" />
          <Input label="USD/INR Rate" type="number" value={profile.usdInr} onChange={e => update('usdInr', Number(e.target.value))} />
        </div>
      </Card>

      {/* AI Configuration */}
      <Card>
        <h3 className="font-semibold mb-4">AI Configuration</h3>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Primary AI Provider"
              value={state.settings.provider}
              onChange={e => { updateSettings({ provider: e.target.value }); setTestResult(null); }}
              options={[{ value: '', label: 'Select provider...' }, ...providers.map(p => ({ value: p.key, label: p.name }))]}
            />
            {state.settings.provider && (
              <Input
                label="API Key"
                type="password"
                value={state.settings.apiKey}
                onChange={e => { updateSettings({ apiKey: e.target.value }); setTestResult(null); }}
                placeholder="Paste your API key"
              />
            )}
          </div>
          {state.settings.provider && state.settings.apiKey && (
            <div className="flex items-center gap-3">
              <Button variant="ghost" onClick={() => handleTest(state.settings.provider, state.settings.apiKey, setTestResult, setTesting)} disabled={testing} className="!py-2 !px-4 text-sm">
                {testing ? 'Testing...' : 'Test Connection'}
              </Button>
              {testResult && (
                <span className={`inline-flex items-center gap-1 text-sm ${testResult.success ? 'text-wealth-400' : 'text-danger-500'}`}>
                  {testResult.success ? <><CheckCircle size={14} /> Connected!</> : <><XCircle size={14} /> {testResult.error?.slice(0, 80)}</>}
                </span>
              )}
            </div>
          )}

          {/* Fallback providers */}
          <div className="border-t border-bg-border pt-4 mt-4">
            <p className="text-xs text-text-muted mb-3">Fallback providers (used if primary fails — can use same provider with a different key)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select label="Fallback 1 Provider" value={state.settings.fallbackProvider1 || ''} onChange={e => { updateSettings({ fallbackProvider1: e.target.value }); setTestFb1(null); }}
                options={[{ value: '', label: 'None' }, ...providers.map(pp => ({ value: pp.key, label: pp.name }))]} />
              {state.settings.fallbackProvider1 && (
                <Input label="Fallback 1 Key" type="password" value={state.settings.fallbackKey1 || ''} onChange={e => { updateSettings({ fallbackKey1: e.target.value }); setTestFb1(null); }} placeholder="API key" />
              )}
            </div>
            {state.settings.fallbackProvider1 && state.settings.fallbackKey1 && (
              <div className="flex items-center gap-3 mt-2">
                <Button variant="ghost" onClick={() => handleTest(state.settings.fallbackProvider1, state.settings.fallbackKey1, setTestFb1, setTestingFb1)} disabled={testingFb1} className="!py-1.5 !px-3 text-xs">
                  {testingFb1 ? 'Testing...' : 'Test Fallback 1'}
                </Button>
                {testFb1 && (
                  <span className={`inline-flex items-center gap-1 text-xs ${testFb1.success ? 'text-wealth-400' : 'text-danger-500'}`}>
                    {testFb1.success ? <><CheckCircle size={12} /> OK</> : <><XCircle size={12} /> Failed</>}
                  </span>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <Select label="Fallback 2 Provider" value={state.settings.fallbackProvider2 || ''} onChange={e => { updateSettings({ fallbackProvider2: e.target.value }); setTestFb2(null); }}
                options={[{ value: '', label: 'None' }, ...providers.map(pp => ({ value: pp.key, label: pp.name }))]} />
              {state.settings.fallbackProvider2 && (
                <Input label="Fallback 2 Key" type="password" value={state.settings.fallbackKey2 || ''} onChange={e => { updateSettings({ fallbackKey2: e.target.value }); setTestFb2(null); }} placeholder="API key" />
              )}
            </div>
            {state.settings.fallbackProvider2 && state.settings.fallbackKey2 && (
              <div className="flex items-center gap-3 mt-2">
                <Button variant="ghost" onClick={() => handleTest(state.settings.fallbackProvider2, state.settings.fallbackKey2, setTestFb2, setTestingFb2)} disabled={testingFb2} className="!py-1.5 !px-3 text-xs">
                  {testingFb2 ? 'Testing...' : 'Test Fallback 2'}
                </Button>
                {testFb2 && (
                  <span className={`inline-flex items-center gap-1 text-xs ${testFb2.success ? 'text-wealth-400' : 'text-danger-500'}`}>
                    {testFb2.success ? <><CheckCircle size={12} /> OK</> : <><XCircle size={12} /> Failed</>}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Display */}
      <Card>
        <h3 className="font-semibold mb-4">Display & Theme</h3>
        <div className="flex items-center gap-4">
          <button
            onClick={() => updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' })}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-bg-border hover:border-fire-600/40 transition-colors"
          >
            {state.settings.theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
            {state.settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </button>
        </div>
      </Card>

      {/* Saved Profiles */}
      <Card>
        <h3 className="font-semibold mb-4">Saved Profiles</h3>
        <p className="text-xs text-text-muted mb-3">Save your current plan and switch between different scenarios.</p>
        <div className="space-y-2 mb-4">
          {state.savedProfiles.length === 0 ? (
            <p className="text-sm text-text-muted py-4 text-center">No saved profiles yet</p>
          ) : (
            state.savedProfiles.map(slot => (
              <div key={slot.id} className="flex items-center justify-between px-4 py-3 rounded-xl border border-bg-border hover:border-fire-600/40 transition-colors">
                <div>
                  <p className="text-sm font-semibold">{slot.name}</p>
                  <p className="text-xs text-text-muted">Saved {new Date(slot.savedAt).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => {
                    dispatch({ type: 'LOAD_PROFILE_SLOT', id: slot.id });
                    addToast(`Loaded "${slot.name}"`, 'success');
                  }} className="!py-1.5 !px-3 text-xs">Load</Button>
                  <button onClick={() => {
                    dispatch({ type: 'DELETE_PROFILE_SLOT', id: slot.id });
                    addToast(`Deleted "${slot.name}"`, 'info');
                  }} className="text-xs text-text-muted hover:text-danger-500 px-2">x</button>
                </div>
              </div>
            ))
          )}
        </div>
        <Button variant="ghost" onClick={() => {
          const name = window.prompt('Name this profile:', profile.name ? `${profile.name}'s Plan` : 'My FIRE Plan');
          if (!name) return;
          dispatch({ type: 'SAVE_PROFILE_SLOT', name });
          addToast(`Profile "${name}" saved!`, 'success');
        }} className="!py-2 !px-4 text-sm">Save Current Profile</Button>
      </Card>

      {/* Data Management */}
      <Card>
        <h3 className="font-semibold mb-4">Data Management</h3>
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" onClick={handleExportJSON} className="!py-2 !px-4 text-sm">Export Data (JSON)</Button>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-bg-border text-sm cursor-pointer hover:border-fire-600/40 transition-colors">
            Import Data (JSON)
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>
          <Button variant="ghost" onClick={() => { dispatch({ type: 'CLEAR_CHAT' }); addToast('Chat cleared', 'info'); }} className="!py-2 !px-4 text-sm">
            Clear Chat History
          </Button>
          <Button variant="danger" onClick={handleReset} className="!py-2 !px-4 text-sm">Reset All Data</Button>
        </div>
      </Card>

      {/* Glossary */}
      <Card>
        <h3 className="font-semibold mb-4">FIRE Concepts Glossary</h3>
        <div className="space-y-2">
          {glossary.map((cat, ci) => (
            <div key={ci}>
              <button
                onClick={() => setOpenGlossary(openGlossary === ci ? null : ci)}
                className="w-full text-left px-4 py-3 rounded-xl border border-bg-border hover:border-fire-600/40 transition-colors font-medium text-sm"
              >
                {openGlossary === ci ? '▾' : '▸'} {cat.category}
              </button>
              {openGlossary === ci && (
                <div className="mt-2 space-y-2 pl-4">
                  {cat.items.map((item, ii) => (
                    <div key={ii} className="bg-bg-elevated rounded-xl px-4 py-3">
                      <p className="font-medium text-sm text-fire-400">{item.term}</p>
                      <p className="text-xs text-text-secondary mt-1">{item.definition}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function MiniInput({ label, value, onChange }) {
  return (
    <div>
      <label className="text-[10px] text-text-muted block mb-0.5">{label}</label>
      <input type="number" value={value || ''} onChange={e => onChange(Number(e.target.value) || 0)} placeholder="0"
        className="w-full bg-bg-elevated border border-bg-border rounded-lg px-2 py-1.5 text-xs font-mono text-text-primary focus:border-fire-500 outline-none" />
    </div>
  );
}
