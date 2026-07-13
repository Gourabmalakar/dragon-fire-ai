import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, SkipForward } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { defaultProfile } from '../../data/defaultProfile.js';
import { Button, Input, Card } from '../shared/UI.jsx';
import { deriveProjections } from '../../lib/calculations.js';
import { formatCurrency } from '../../lib/formatters.js';

const STEPS = [
  { id: 'welcome', label: 'Start', emoji: '🐉' },
  { id: 'you', label: 'You', emoji: '👤' },
  { id: 'money-in', label: 'Income', emoji: '💰' },
  { id: 'money-have', label: 'Savings', emoji: '📊' },
  { id: 'vision', label: 'Goals', emoji: '🎯' },
  { id: 'ai-setup', label: 'AI', emoji: '🤖' },
  { id: 'plan', label: 'Plan', emoji: '🔥' },
];

export default function OnboardingWizard() {
  const { dispatch, addToast } = useApp();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [p, setP] = useState({ ...defaultProfile });

  const set = useCallback((f, v) => setP(prev => ({ ...prev, [f]: v })), []);

  const next = () => { setDir(1); step < STEPS.length - 1 ? setStep(s => s + 1) : finish(); };
  const back = () => { setDir(-1); setStep(s => Math.max(0, s - 1)); };

  const finish = () => {
    const indiaTotal = (p.indiaStocks||0) + (p.indiaBonds||0) + (p.indiaOther||0) + (p.cashSavings||0);
    const usTotal = ((p.usStocks||0) + (p.usBonds||0)) * p.usdInr;
    const passive = (p.currentDividendIncome||0) + (p.currentRentalIncome||0) + (p.currentInterestIncome||0);
    dispatch({ type: 'SET_PROFILE', payload: {
      ...p,
      currentNW: indiaTotal + usTotal,
      usPortfolioUSD: (p.usStocks||0) + (p.usBonds||0),
      currentPassiveIncome: passive,
      onboardingComplete: true,
      createdAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    }});
    // Save AI settings if user provided them during onboarding
    if (p.aiProvider && p.aiApiKey) {
      dispatch({ type: 'UPDATE_SETTINGS', payload: { provider: p.aiProvider, apiKey: p.aiApiKey } });
    }
    addToast('Your FIRE plan is ready! 🔥', 'success');
  };

  return (
    <div className="min-h-screen bg-bg-base flex flex-col">
      {/* Subway Progress */}
      {step > 0 && (
        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center justify-between max-w-xl mx-auto">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center flex-1 last:flex-none">
                <button
                  onClick={() => i < step ? (setDir(-1), setStep(i)) : undefined}
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm shrink-0 transition-all
                    ${i < step ? 'bg-fire-500 text-white cursor-pointer hover:scale-110' : ''}
                    ${i === step ? 'bg-fire-500 text-white ring-4 ring-fire-500/20 scale-110' : ''}
                    ${i > step ? 'bg-bg-border text-text-muted' : ''}`}
                  title={s.label}
                >
                  {s.emoji}
                </button>
                {i < STEPS.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-1 rounded ${i < step ? 'bg-fire-500' : 'bg-bg-border'}`} />
                )}
              </div>
            ))}
          </div>
          <div className="text-center mt-2">
            <span className="text-xs text-fire-400 font-medium">{STEPS[step].label}</span>
            {step > 0 && step < STEPS.length - 1 && (
              <button onClick={finish} className="text-xs text-text-muted hover:text-fire-400 ml-4">
                Skip to results <SkipForward size={10} className="inline" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 flex items-start justify-center p-4 overflow-y-auto">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ x: dir > 0 ? 200 : -200, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir > 0 ? -200 : 200, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-lg"
          >
            {step === 0 && <Welcome />}
            {step === 1 && <YouStep p={p} set={set} />}
            {step === 2 && <MoneyInStep p={p} set={set} />}
            {step === 3 && <MoneyHaveStep p={p} set={set} />}
            {step === 4 && <VisionStep p={p} set={set} />}
            {step === 5 && <AISetupStep p={p} set={set} />}
            {step === 6 && <PlanStep p={p} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Nav */}
      <div className="p-4 flex justify-between max-w-lg mx-auto w-full">
        {step > 0 ? (
          <button onClick={back} className="text-sm text-text-muted hover:text-text-primary">← Back</button>
        ) : <div />}
        <Button onClick={next} className="!px-8">
          {step === 0 ? "Let's Go 🔥" : step === STEPS.length - 1 ? 'Launch Dashboard 🚀' : step === 5 && !p.aiApiKey ? 'Skip →' : 'Next →'}
        </Button>
      </div>
    </div>
  );
}

/* ─── Step 0: Welcome ─── */
function Welcome() {
  return (
    <div className="text-center space-y-6 py-8">
      <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 2.5, repeat: Infinity }} className="text-7xl">🐉🔥</motion.div>
      <h1 className="text-4xl font-display font-extrabold bg-gradient-to-r from-fire-400 to-fire-300 bg-clip-text text-transparent">Dragon Fire AI</h1>
      <p className="text-text-secondary italic">"Calculated fire. Not just dreams."</p>
      <p className="text-sm text-text-muted max-w-sm mx-auto">Answer 4 quick questions and get your personalized FIRE roadmap in under 60 seconds.</p>
      <div className="flex justify-center gap-6 text-xs text-text-muted pt-2">
        <span>🔒 No signup</span><span>💾 Stays on device</span><span>🤖 AI-powered</span>
      </div>
    </div>
  );
}

/* ─── Step 1: You & Family ─── */
function YouStep({ p, set }) {
  return (
    <div className="space-y-5">
      <H title="About You" sub="The basics — takes 15 seconds" />
      <Input label="Your name" value={p.name} onChange={e => set('name', e.target.value)} placeholder="First name" />

      <div className="grid grid-cols-4 gap-2">
        <label className="text-sm text-text-secondary col-span-4">Your age</label>
        {[
          { label: '25–30', v: 27 }, { label: '30–35', v: 33 }, { label: '35–40', v: 37 }, { label: '40–45', v: 42 },
          { label: '45–50', v: 47 }, { label: '50–55', v: 52 }, { label: '55–60', v: 57 }, { label: '60+', v: 62 },
        ].map(o => (
          <Chip key={o.v} active={p.currentAge === o.v} onClick={() => set('currentAge', o.v)}>{o.label}</Chip>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label className="text-sm text-text-secondary col-span-3">Retire by age</label>
        {[40, 45, 50, 55, 60, 65].map(v => (
          <Chip key={v} active={p.retirementAge === v} onClick={() => set('retirementAge', v)}>{v}</Chip>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-2">
        <label className="text-sm text-text-secondary col-span-4">Country</label>
        {[
          { v: 'India', f: '🇮🇳', c: 'INR', inf: 0.06 }, { v: 'USA', f: '🇺🇸', c: 'USD', inf: 0.03 },
          { v: 'UK', f: '🇬🇧', c: 'GBP', inf: 0.035 }, { v: 'Singapore', f: '🇸🇬', c: 'SGD', inf: 0.025 },
        ].map(o => (
          <Chip key={o.v} active={p.country === o.v} onClick={() => { set('country', o.v); set('currency', o.c); set('indiaInflation', o.inf); }}>
            {o.f} {o.v}
          </Chip>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-sm text-text-secondary col-span-2">Household</label>
        {[
          { v: 'solo', label: '🧑 Just me' },
          { v: 'me+partner', label: '👫 With partner' },
          { v: 'family', label: '👨‍👩‍👧 Family + kids' },
          { v: 'extended', label: '👴 + Aging parents' },
        ].map(o => (
          <Chip key={o.v} active={p.dependents === o.v} onClick={() => set('dependents', o.v)}>{o.label}</Chip>
        ))}
      </div>
    </div>
  );
}

/* ─── Step 2: Money In ─── */
function MoneyInStep({ p, set }) {
  const totalIncome = (p.monthlySalary || 0) + Object.values(p.otherIncome).reduce((s, v) => s + (v||0), 0);
  const saveRate = totalIncome > 0 ? Math.round((p.monthlySIP / totalIncome) * 100) : 0;

  return (
    <div className="space-y-5">
      <H title="Your Income" sub="What comes in every month" />

      <NumInput label="Monthly salary (after tax)" value={p.monthlySalary} onChange={v => set('monthlySalary', v)} currency={p.currency} />
      <NumInput label="Monthly savings / SIP" value={p.monthlySIP} onChange={v => set('monthlySIP', v)} currency={p.currency} />

      <div className="grid grid-cols-4 gap-2">
        <label className="text-sm text-text-secondary col-span-4">Annual savings increase</label>
        {[0, 5, 10, 15, 20].map(v => (
          <Chip key={v} active={Math.round(p.stepupRate * 100) === v} onClick={() => set('stepupRate', v / 100)}>{v}%/yr</Chip>
        ))}
      </div>

      <div className="bg-bg-surface border border-bg-border rounded-xl p-3">
        <p className="text-xs text-text-muted mb-2">Any other monthly income? (optional — tap to add)</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { k: 'rental', label: '🏠 Rental' },
            { k: 'freelance', label: '💻 Freelance' },
            { k: 'business', label: '🏢 Business' },
            { k: 'spouse', label: '👫 Spouse' },
          ].map(o => (
            <MiniNum key={o.k} label={o.label} value={p.otherIncome[o.k]}
              onChange={v => set('otherIncome', { ...p.otherIncome, [o.k]: v })} />
          ))}
        </div>
      </div>

      {/* Live indicator */}
      <div className="flex items-center justify-between bg-bg-elevated rounded-xl px-4 py-3">
        <span className="text-xs text-text-muted">Savings rate</span>
        <span className={`font-mono font-bold text-lg ${saveRate >= 30 ? 'text-wealth-400' : saveRate >= 15 ? 'text-warn-500' : 'text-danger-500'}`}>{saveRate}%</span>
      </div>
    </div>
  );
}

/* ─── Step 3: Money You Have ─── */
function MoneyHaveStep({ p, set }) {
  const [showUS, setShowUS] = useState(false);
  const [usCurrency, setUsCurrency] = useState('INR'); // 'INR' or 'USD'
  const cashMonths = p.monthlyExpense > 0 ? Math.round((p.cashSavings||0) / p.monthlyExpense) : 0;
  const indiaTotal = (p.indiaStocks||0) + (p.indiaBonds||0) + (p.indiaOther||0);
  const usTotal = ((p.usStocks||0) + (p.usBonds||0)) * p.usdInr;
  const total = indiaTotal + (p.cashSavings||0) + usTotal;
  const hasPassive = (p.currentDividendIncome||0) + (p.currentRentalIncome||0) + (p.currentInterestIncome||0) > 0;

  // Convert between INR and USD for display
  const getUSDisplay = (usdVal) => usCurrency === 'USD' ? usdVal : Math.round((usdVal || 0) * p.usdInr);
  const setUSVal = (field, displayVal) => {
    const usdVal = usCurrency === 'USD' ? displayVal : Math.round(displayVal / p.usdInr);
    set(field, usdVal);
  };

  return (
    <div className="space-y-5">
      <H title="Your Wealth" sub="What you've saved & invested so far" />

      <NumInput label="💵 Cash in bank / savings" value={p.cashSavings||0} onChange={v => set('cashSavings', v)} currency={p.currency} />
      {p.cashSavings > 0 && (
        <p className={`text-xs px-3 py-1.5 rounded-lg ${cashMonths >= 6 ? 'bg-wealth-600/10 text-wealth-400' : 'bg-warn-500/10 text-warn-500'}`}>
          = {cashMonths} months of expenses {cashMonths >= 6 ? '✅' : '(aim for 6+ months)'}
        </p>
      )}

      <NumInput label="📈 Stocks / Equity MFs / ETFs" value={p.indiaStocks||0} onChange={v => set('indiaStocks', v)} currency={p.currency} />
      <NumInput label="🏦 Bonds / FDs / Debt / PPF" value={p.indiaBonds||0} onChange={v => set('indiaBonds', v)} currency={p.currency} />
      <NumInput label="🏢 REITs / Gold / Other" value={p.indiaOther||0} onChange={v => set('indiaOther', v)} currency={p.currency} />

      <button onClick={() => setShowUS(!showUS)} className="text-xs text-fire-400 hover:underline">
        {showUS ? '▾ Hide' : '▸ I also have'} US / international investments
      </button>
      {showUS && (
        <div className="bg-bg-surface border border-bg-border rounded-xl p-3 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-text-muted">Enter amounts in:</p>
            <div className="flex bg-bg-elevated rounded-lg p-0.5">
              <button onClick={() => setUsCurrency('INR')}
                className={`px-3 py-1 text-xs rounded-md transition-all ${usCurrency === 'INR' ? 'bg-fire-500 text-white font-semibold' : 'text-text-muted hover:text-text-primary'}`}>
                ₹ INR
              </button>
              <button onClick={() => setUsCurrency('USD')}
                className={`px-3 py-1 text-xs rounded-md transition-all ${usCurrency === 'USD' ? 'bg-fire-500 text-white font-semibold' : 'text-text-muted hover:text-text-primary'}`}>
                $ USD
              </button>
            </div>
          </div>
          <NumInput label={`🇺🇸 US Stocks / ETFs${usCurrency === 'INR' ? '' : ' ($)'}`} value={getUSDisplay(p.usStocks)} onChange={v => setUSVal('usStocks', v)} prefix={usCurrency === 'USD' ? '$' : '₹'} />
          <NumInput label={`🇺🇸 US Bonds${usCurrency === 'INR' ? '' : ' ($)'}`} value={getUSDisplay(p.usBonds)} onChange={v => setUSVal('usBonds', v)} prefix={usCurrency === 'USD' ? '$' : '₹'} />
          <div className="flex items-center gap-2 text-xs text-text-muted">
            <span>USD/INR rate:</span>
            <input type="number" value={p.usdInr} onChange={e => set('usdInr', Number(e.target.value))}
              className="w-16 bg-bg-elevated border border-bg-border rounded px-2 py-1 text-xs font-mono outline-none focus:border-fire-500" />
            {usCurrency === 'INR' && (p.usStocks > 0 || p.usBonds > 0) && (
              <span className="text-fire-400 font-mono">= ${((p.usStocks||0) + (p.usBonds||0)).toLocaleString()} USD</span>
            )}
            {usCurrency === 'USD' && (p.usStocks > 0 || p.usBonds > 0) && (
              <span className="text-fire-400 font-mono">= ₹{(((p.usStocks||0) + (p.usBonds||0)) * p.usdInr).toLocaleString('en-IN')}</span>
            )}
          </div>
        </div>
      )}

      {/* Quick passive income check */}
      <div className="bg-bg-surface border border-bg-border rounded-xl p-3 space-y-2">
        <p className="text-xs text-text-muted">Do you earn any passive income today? (monthly)</p>
        <div className="grid grid-cols-3 gap-2">
          <MiniNum label="Dividends" value={p.currentDividendIncome||0} onChange={v => set('currentDividendIncome', v)} />
          <MiniNum label="Rental" value={p.currentRentalIncome||0} onChange={v => set('currentRentalIncome', v)} />
          <MiniNum label="Interest" value={p.currentInterestIncome||0} onChange={v => set('currentInterestIncome', v)} />
        </div>
      </div>

      {/* Total */}
      <div className="bg-fire-600/5 border border-fire-500/30 rounded-xl px-4 py-3 flex justify-between items-center">
        <span className="text-sm font-semibold">Total net worth</span>
        <span className="font-mono font-bold text-xl text-fire-400">{formatCurrency(total, p.currency)}</span>
      </div>
    </div>
  );
}

/* ─── Step 4: Retirement Vision ─── */
function VisionStep({ p, set }) {
  return (
    <div className="space-y-5">
      <H title="Retirement Goals" sub="How you want to live — pick and go" />

      <NumInput label="Current monthly expenses (rent, food, bills — everything)" value={p.monthlyExpense} onChange={v => set('monthlyExpense', v)} currency={p.currency} />

      <div>
        <label className="text-sm text-text-secondary mb-2 block">In retirement, I want to spend...</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: 0.8, emoji: '🏕️', name: 'Less than now', desc: 'Simple life, smaller city, no EMIs', tag: '0.8×' },
            { v: 1.0, emoji: '🏡', name: 'Same as now', desc: 'Maintain current lifestyle', tag: '1.0×' },
            { v: 1.25, emoji: '✨', name: 'A bit more', desc: 'Better healthcare, travel, hobbies', tag: '1.25×' },
            { v: 1.5, emoji: '🏰', name: 'Much more', desc: 'Premium everything — luxury retirement', tag: '1.5×' },
          ].map(o => (
            <button key={o.v} onClick={() => set('lifestyleMultiplier', o.v)}
              className={`p-3 rounded-xl border text-left transition-all ${p.lifestyleMultiplier === o.v ? 'border-fire-500 bg-fire-500/10' : 'border-bg-border hover:border-fire-600/40'}`}>
              <div className="flex items-center gap-2">
                <span className="text-xl">{o.emoji}</span>
                <div>
                  <div className="text-xs font-semibold">{o.name} <span className="text-fire-400 font-mono">{o.tag}</span></div>
                  <div className="text-[10px] text-text-muted">{o.desc}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
        <p className="text-xs text-text-muted mt-2">
          → Monthly expense in retirement: <span className="font-mono text-fire-400">{formatCurrency(p.monthlyExpense * p.lifestyleMultiplier, p.currency)}</span> (before inflation)
        </p>
      </div>

      <div>
        <label className="text-sm text-text-secondary mb-2 block">Risk appetite for investments</label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { v: 'conservative', emoji: '🛡️', ret: 9, yld: 4, label: 'Safe' },
            { v: 'balanced', emoji: '⚖️', ret: 11, yld: 3.5, label: 'Balanced' },
            { v: 'aggressive', emoji: '🚀', ret: 13, yld: 3, label: 'Growth' },
          ].map(o => (
            <Chip key={o.v} active={p.riskTolerance === o.v} onClick={() => {
              set('riskTolerance', o.v); set('portfolioReturn', o.ret / 100); set('dividendYield', o.yld / 100);
            }}>
              {o.emoji} {o.label}<br/><span className="text-[10px] font-mono text-text-muted">~{o.ret}% return</span>
            </Chip>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label className="text-sm text-text-secondary col-span-3">Emergency fund (months of expenses in cash)</label>
        {[3, 6, 9, 12, 18, 24].map(v => (
          <Chip key={v} active={p.emergencyMonths === v} onClick={() => set('emergencyMonths', v)}>{v} mo</Chip>
        ))}
      </div>
    </div>
  );
}

/* ─── Step 5: AI Setup (Skippable) ─── */
function AISetupStep({ p, set }) {
  const [provider, setProvider] = useState(p.aiProvider || '');
  const [apiKey, setApiKey] = useState(p.aiApiKey || '');

  const providers = [
    { id: 'gemini', name: 'Google Gemini', desc: 'Free tier — 20 req/day', emoji: '✨' },
    { id: 'openai', name: 'OpenAI GPT-4o', desc: 'Paid — best quality', emoji: '🧠' },
    { id: 'anthropic', name: 'Anthropic Claude', desc: 'Paid — great reasoning', emoji: '🎯' },
    { id: 'mistral', name: 'Mistral Large', desc: 'Paid — fast & capable', emoji: '⚡' },
    { id: 'grok', name: 'xAI Grok', desc: 'Paid — creative', emoji: '🚀' },
  ];

  const handleProviderSelect = (id) => {
    setProvider(id);
    set('aiProvider', id);
  };

  const handleKeyChange = (v) => {
    setApiKey(v);
    set('aiApiKey', v);
  };

  return (
    <div className="space-y-5">
      <H title="AI Setup" sub="Optional — powers personalized insights & chat" />

      <div className="bg-bg-surface border border-bg-border rounded-xl p-4 space-y-2">
        <p className="text-xs text-text-muted">🤖 Dragon Fire AI uses LLMs to give you personalized FIRE advice. You can skip this and add it later in Settings.</p>
        <p className="text-xs text-fire-400 font-medium">Recommended: Google Gemini (free tier, no credit card needed)</p>
      </div>

      <div>
        <label className="text-sm text-text-secondary mb-2 block">Choose AI provider</label>
        <div className="space-y-2">
          {providers.map(prov => (
            <button key={prov.id} onClick={() => handleProviderSelect(prov.id)}
              className={`w-full p-3 rounded-xl border text-left transition-all flex items-center gap-3
                ${provider === prov.id ? 'border-fire-500 bg-fire-500/10' : 'border-bg-border hover:border-fire-600/40'}`}>
              <span className="text-xl">{prov.emoji}</span>
              <div>
                <div className="text-sm font-semibold">{prov.name}</div>
                <div className="text-[10px] text-text-muted">{prov.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {provider && (
        <div>
          <label className="text-sm text-text-secondary mb-1 block">API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={e => handleKeyChange(e.target.value)}
            placeholder="Paste your API key here"
            className="w-full bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary font-mono text-sm focus:border-fire-500 focus:ring-1 focus:ring-fire-500 outline-none"
          />
          <p className="text-[10px] text-text-muted mt-1">
            {provider === 'gemini' && '→ Get free key at ai.google.dev'}
            {provider === 'openai' && '→ Get key at platform.openai.com'}
            {provider === 'anthropic' && '→ Get key at console.anthropic.com'}
            {provider === 'mistral' && '→ Get key at console.mistral.ai'}
            {provider === 'grok' && '→ Get key at console.x.ai'}
          </p>
        </div>
      )}

      <div className="bg-bg-elevated rounded-xl px-4 py-3 text-center">
        <p className="text-xs text-text-muted">🔒 Your API key stays on your device — never sent to our servers</p>
      </div>
    </div>
  );
}

/* ─── Step 6: Your FIRE Plan ─── */
function PlanStep({ p }) {
  const proj = useMemo(() => {
    const indiaTotal = (p.indiaStocks||0) + (p.indiaBonds||0) + (p.indiaOther||0) + (p.cashSavings||0);
    const usTotal = ((p.usStocks||0) + (p.usBonds||0)) * p.usdInr;
    return deriveProjections({ ...p, currentNW: indiaTotal + usTotal, usPortfolioUSD: (p.usStocks||0) + (p.usBonds||0) });
  }, [p]);

  const fc = v => formatCurrency(v, p.currency);
  const passive = (p.currentDividendIncome||0) + (p.currentRentalIncome||0) + (p.currentInterestIncome||0);
  const addSIP = proj.additionalSIPNeeded;

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="text-center py-4">
        <p className="text-text-secondary">{p.name ? `${p.name}, here's` : "Here's"} your number:</p>
        <div className="relative inline-block mt-2">
          <div className="absolute inset-0 bg-fire-500/20 rounded-full blur-3xl fire-pulse" />
          <p className="text-5xl font-display font-extrabold text-fire-400 relative">🔥 {fc(proj.fireNumber)}</p>
        </div>
        <p className="text-xs text-text-muted mt-2">Retire by age {p.retirementAge} with {fc(proj.monthlyExpAtRetirement)}/month income</p>
      </div>

      {/* Where you are */}
      <Card className="!p-4">
        <p className="text-[10px] text-text-muted uppercase tracking-widest mb-2">Where you stand</p>
        <R l="Net worth today" v={fc((p.indiaStocks||0)+(p.indiaBonds||0)+(p.indiaOther||0)+(p.cashSavings||0)+((p.usStocks||0)+(p.usBonds||0))*p.usdInr)} />
        <R l="Monthly SIP" v={fc(p.monthlySIP)} />
        <R l="Passive income today" v={passive > 0 ? fc(passive)+'/mo' : 'None yet'} c={passive > 0 ? 'text-wealth-400' : 'text-text-muted'} />
        <R l={`Projected wealth at ${p.retirementAge}`} v={fc(proj.projectedCorpus)} c="text-wealth-400" />
        <R l="Coverage" v={`${(proj.coverage*100).toFixed(0)}%`} c={proj.coverage >= 1 ? 'text-wealth-400' : 'text-fire-400'} />
      </Card>

      {/* What to do */}
      {proj.gap > 0 && (
        <Card className="!p-4 !border-fire-500/30 bg-fire-600/5">
          <p className="text-[10px] text-fire-400 uppercase tracking-widest mb-2">Your action plan</p>
          <R l="Gap to close" v={fc(proj.gap)} c="text-fire-400" />
          <R l="Increase monthly SIP by" v={fc(addSIP)} c="text-warn-500" hl />
          <R l="New total SIP" v={fc(p.monthlySIP + addSIP)} c="text-fire-400" hl />
          <R l={`Passive income at ${p.retirementAge}`} v={`${fc(proj.fireNumber * p.dividendYield / 12)}/mo`} c="text-wealth-400" />
        </Card>
      )}

      {proj.coverage >= 1 && (
        <Card className="!p-4 !border-wealth-600/30 bg-wealth-600/5 text-center">
          <p className="text-wealth-400 font-semibold">✅ You're already on track to FIRE!</p>
          <p className="text-xs text-text-muted mt-1">Your projected wealth exceeds your target.</p>
        </Card>
      )}
    </div>
  );
}

/* ─── Shared micro-components ─── */
function H({ title, sub }) {
  return (
    <div className="mb-1">
      <h2 className="text-xl font-display font-bold">{title}</h2>
      <p className="text-sm text-text-muted">{sub}</p>
    </div>
  );
}

function Chip({ children, active, onClick }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-2 rounded-xl border text-xs text-center transition-all leading-tight
        ${active ? 'border-fire-500 bg-fire-500/10 text-fire-400 scale-[1.03]' : 'border-bg-border text-text-secondary hover:border-fire-600/40'}`}>
      {children}
    </button>
  );
}

function NumInput({ label, value, onChange, currency, prefix }) {
  const display = prefix || (currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '');
  return (
    <div>
      <label className="text-sm text-text-secondary mb-1 block">{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-sm">{display}</span>
        <input type="number" value={value || ''} onChange={e => onChange(Number(e.target.value) || 0)}
          className="w-full bg-bg-elevated border border-bg-border rounded-xl pl-7 pr-4 py-3 text-text-primary font-mono focus:border-fire-500 focus:ring-1 focus:ring-fire-500 outline-none" />
      </div>
    </div>
  );
}

function MiniNum({ label, value, onChange }) {
  return (
    <div>
      <label className="text-[10px] text-text-muted block mb-0.5">{label}</label>
      <input type="number" value={value || ''} onChange={e => onChange(Number(e.target.value) || 0)} placeholder="0"
        className="w-full bg-bg-elevated border border-bg-border rounded-lg px-2 py-1.5 text-xs font-mono text-text-primary focus:border-fire-500 outline-none" />
    </div>
  );
}

function R({ l, v, c = 'text-text-primary', hl = false }) {
  return (
    <div className={`flex justify-between py-0.5 ${hl ? 'bg-warn-500/10 -mx-2 px-2 py-1 rounded-lg' : ''}`}>
      <span className="text-text-muted text-xs">{l}</span>
      <span className={`font-mono font-semibold text-xs ${c}`}>{v}</span>
    </div>
  );
}
