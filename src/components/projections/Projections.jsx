import { useState, useMemo } from 'react';
import { useFireCalc } from '../../hooks/useFireCalc.js';
import { useExport } from '../../hooks/useExport.js';
import { useApp } from '../../context/AppContext.jsx';
import { formatCurrency, formatPct } from '../../lib/formatters.js';
import { Card, Button, Input, Slider } from '../shared/UI.jsx';
import { Download, Plus, Trash2, Copy } from 'lucide-react';
import { AIInsightCard } from '../shared/AIInsight.jsx';
import { PAGE_INSIGHTS } from '../../lib/aiAgents.js';

function computeScenario(params) {
  const {
    currentAge, retirementAge, lifeExpectancy, monthlySalary, salaryGrowthRate,
    monthlyExpense, lifestyleMultiplier, inflation,
    currentNW, monthlySIP, stepupRate, portfolioReturn,
    stocksPct, stocksReturn, bondsPct, bondsReturn,
    dividendYield, emergencyMonths,
  } = params;

  const blendedReturn = (stocksPct / 100) * (stocksReturn / 100) + (bondsPct / 100) * (bondsReturn / 100);
  const actualReturn = blendedReturn || portfolioReturn / 100;
  const inf = inflation / 100;
  const years = lifeExpectancy - currentAge;
  const yearsToRetire = retirementAge - currentAge;
  const emergencyFundNeeded = monthlyExpense * emergencyMonths;

  let corpus = currentNW;
  let sip = monthlySIP;
  let salary = monthlySalary;
  const rows = [];

  for (let i = 0; i < years; i++) {
    const age = currentAge + 1 + i;
    const isRetired = age > retirementAge;
    if (i > 0 && !isRetired) sip = sip * (1 + stepupRate / 100);
    if (i > 0) salary = salary * (1 + salaryGrowthRate / 100);

    const corpusBOY = corpus;
    const annualSIP = isRetired ? 0 : sip * 12;
    const growthOnCorpus = corpusBOY * actualReturn;
    const growthOnSIPs = isRetired ? 0 : annualSIP * (actualReturn / 2);
    const totalEOY = corpusBOY + annualSIP + growthOnCorpus + growthOnSIPs;

    const monthlyExp = monthlyExpense * lifestyleMultiplier * Math.pow(1 + inf, i);
    const annualExp = monthlyExp * 12;
    const monthlyPassiveIncome = totalEOY * (dividendYield / 100) / 12;
    const annualPassiveIncome = monthlyPassiveIncome * 12;
    const coverage = monthlyExp > 0 ? monthlyPassiveIncome / monthlyExp : 0;

    // FIRE number for this year's expense level
    const fireNumberThisYear = annualExp / (dividendYield / 100);
    const gap = Math.max(0, fireNumberThisYear - totalEOY);
    const emergencyShortfall = Math.max(0, emergencyFundNeeded * Math.pow(1 + inf, i) - totalEOY * 0.03);

    const canRetire = coverage >= 1;

    rows.push({
      year: new Date().getFullYear() + i,
      age,
      salary: isRetired ? 0 : Math.round(salary),
      monthlySIP: isRetired ? 0 : Math.round(sip),
      annualSIP: Math.round(annualSIP),
      corpusStart: Math.round(corpusBOY),
      growthOnCorpus: Math.round(growthOnCorpus),
      growthOnSIPs: Math.round(growthOnSIPs),
      totalYearEnd: Math.round(totalEOY),
      monthlyExpense: Math.round(monthlyExp),
      annualExpense: Math.round(annualExp),
      monthlyPassiveIncome: Math.round(monthlyPassiveIncome),
      annualPassiveIncome: Math.round(annualPassiveIncome),
      fireNumber: Math.round(fireNumberThisYear),
      gap: Math.round(gap),
      emergencyFundNeeded: Math.round(emergencyFundNeeded * Math.pow(1 + inf, i)),
      emergencyShortfall: Math.round(emergencyShortfall),
      coverage,
      canRetire,
      isRetired,
    });
    corpus = totalEOY;
  }

  // Find earliest retirement year
  const firstCanRetire = rows.find(r => r.canRetire && !r.isRetired);

  return { rows, blendedReturn, firstCanRetire };
}

const defaultScenarioParams = (profile) => ({
  name: 'Base Case',
  currentAge: profile.currentAge,
  retirementAge: profile.retirementAge,
  lifeExpectancy: profile.lifeExpectancy,
  monthlySalary: profile.monthlySalary || 250000,
  salaryGrowthRate: 8,
  monthlyExpense: profile.monthlyExpense,
  lifestyleMultiplier: profile.lifestyleMultiplier,
  inflation: Math.round(profile.indiaInflation * 100),
  currentNW: profile.currentNW,
  monthlySIP: profile.monthlySIP,
  stepupRate: Math.round(profile.stepupRate * 100),
  portfolioReturn: Math.round(profile.portfolioReturn * 100),
  stocksPct: 50,
  stocksReturn: 12,
  bondsPct: 50,
  bondsReturn: 7,
  dividendYield: +(profile.dividendYield * 100).toFixed(1),
  emergencyMonths: profile.emergencyMonths,
});

export default function Projections() {
  const { profile } = useFireCalc();
  const { exportXlsx } = useExport();
  const { addToast } = useApp();

  const [scenarios, setScenarios] = useState(() => profile ? [defaultScenarioParams(profile)] : []);
  const [activeIdx, setActiveIdx] = useState(0);

  if (!profile) return null;

  const fc = (v) => formatCurrency(v, profile.currency);
  const active = scenarios[activeIdx] || scenarios[0];

  const updateActive = (field, value) => {
    setScenarios(prev => prev.map((s, i) => i === activeIdx ? { ...s, [field]: value } : s));
  };

  const addScenario = () => {
    const base = { ...defaultScenarioParams(profile), name: `Scenario ${scenarios.length + 1}` };
    setScenarios(prev => [...prev, base]);
    setActiveIdx(scenarios.length);
  };

  const duplicateScenario = () => {
    const dup = { ...active, name: `${active.name} (copy)` };
    setScenarios(prev => [...prev, dup]);
    setActiveIdx(scenarios.length);
  };

  const removeScenario = (idx) => {
    if (scenarios.length <= 1) return;
    setScenarios(prev => prev.filter((_, i) => i !== idx));
    setActiveIdx(Math.max(0, activeIdx - 1));
  };

  const result = useMemo(() => computeScenario(active), [active]);
  const rows = result.rows;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-2xl font-display font-bold">📈 Interactive Projections</h2>
          <p className="text-sm text-text-muted mt-1">Change any input and see how it affects your FIRE timeline</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={addScenario} className="!py-2 !px-3 text-xs"><Plus size={14} className="inline mr-1" />New Scenario</Button>
          <Button variant="ghost" onClick={exportXlsx} className="!py-2 !px-3 text-xs"><Download size={14} className="inline mr-1" />Excel</Button>
        </div>
      </div>

      {/* AI Projection Analysis — at top */}
      <AIInsightCard
        agentId={PAGE_INSIGHTS.projections.agent}
        prompt={PAGE_INSIGHTS.projections.prompt}
        title="📈 AI Projection Analysis"
      />

      {/* Scenario Tabs */}
      <div className="flex gap-2 overflow-x-auto">
        {scenarios.map((s, i) => (
          <button key={i} onClick={() => setActiveIdx(i)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm whitespace-nowrap transition-all ${activeIdx === i ? 'border-fire-500 bg-fire-500/10 text-fire-400' : 'border-bg-border text-text-muted hover:border-fire-600/40'}`}>
            {s.name}
            {scenarios.length > 1 && activeIdx === i && (
              <button onClick={(e) => { e.stopPropagation(); removeScenario(i); }} className="text-text-muted hover:text-danger-500"><Trash2 size={12} /></button>
            )}
          </button>
        ))}
      </div>

      {/* Editable Inputs Panel */}
      <Card className="!border-fire-500/20">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <input value={active.name} onChange={e => updateActive('name', e.target.value)}
              className="bg-transparent border-b border-bg-border text-lg font-display font-bold focus:border-fire-500 outline-none" />
            <button onClick={duplicateScenario} className="text-text-muted hover:text-fire-400"><Copy size={14} /></button>
          </div>
          {result.firstCanRetire && (
            <div className="bg-wealth-600/10 border border-wealth-600/30 rounded-lg px-3 py-1.5">
              <span className="text-xs text-wealth-400 font-semibold">🎯 Can retire at age {result.firstCanRetire.age} ({result.firstCanRetire.year})</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <MiniInput label="Monthly Salary" value={active.monthlySalary} onChange={v => updateActive('monthlySalary', v)} />
          <MiniSlider label="Salary Growth %/yr" value={active.salaryGrowthRate} onChange={v => updateActive('salaryGrowthRate', v)} min={0} max={25} />
          <MiniInput label="Monthly Expense" value={active.monthlyExpense} onChange={v => updateActive('monthlyExpense', v)} />
          <MiniSlider label="Lifestyle Scale" value={active.lifestyleMultiplier} onChange={v => updateActive('lifestyleMultiplier', v)} min={0.5} max={2} step={0.05} />
          <MiniInput label="Monthly SIP" value={active.monthlySIP} onChange={v => updateActive('monthlySIP', v)} />
          <MiniSlider label="SIP Step-up %/yr" value={active.stepupRate} onChange={v => updateActive('stepupRate', v)} min={0} max={30} />
          <MiniInput label="Current Net Worth" value={active.currentNW} onChange={v => updateActive('currentNW', v)} />
          <MiniSlider label="Retire Age" value={active.retirementAge} onChange={v => updateActive('retirementAge', v)} min={active.currentAge + 1} max={70} />
          <MiniSlider label="Inflation %" value={active.inflation} onChange={v => updateActive('inflation', v)} min={2} max={12} />
          <MiniSlider label="Dividend Yield %" value={active.dividendYield} onChange={v => updateActive('dividendYield', v)} min={1} max={10} step={0.5} />
          <MiniSlider label="Emergency (months)" value={active.emergencyMonths} onChange={v => updateActive('emergencyMonths', v)} min={3} max={24} />
          <MiniSlider label="Life Expectancy" value={active.lifeExpectancy} onChange={v => updateActive('lifeExpectancy', v)} min={60} max={100} />
        </div>

        {/* SIP Mix */}
        <div className="mt-4 p-3 bg-bg-elevated rounded-xl">
          <p className="text-xs text-text-muted uppercase tracking-wider mb-2">SIP Investment Mix</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MiniSlider label="Stocks %" value={active.stocksPct} onChange={v => { updateActive('stocksPct', v); updateActive('bondsPct', 100 - v); }} min={0} max={100} />
            <MiniSlider label="Stocks Return %" value={active.stocksReturn} onChange={v => updateActive('stocksReturn', v)} min={4} max={20} />
            <MiniSlider label="Bonds %" value={active.bondsPct} onChange={v => { updateActive('bondsPct', v); updateActive('stocksPct', 100 - v); }} min={0} max={100} />
            <MiniSlider label="Bonds Return %" value={active.bondsReturn} onChange={v => updateActive('bondsReturn', v)} min={2} max={12} />
          </div>
          <p className="text-xs text-fire-400 mt-2">Combined average return: <span className="font-mono font-bold">{(result.blendedReturn * 100).toFixed(1)}%</span></p>
        </div>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <SummaryCard label="Target Amount Needed" value={fc(rows.find(r => r.age === active.retirementAge)?.fireNumber || 0)} color="text-fire-400" />
        <SummaryCard label="What You'll Have" value={fc(rows.find(r => r.age === active.retirementAge)?.totalYearEnd || 0)} color="text-wealth-400" />
        <SummaryCard label="Gap at Retirement" value={fc(rows.find(r => r.age === active.retirementAge)?.gap || 0)} color="text-warn-500" />
        <SummaryCard label="Monthly Passive Income" value={`${fc(rows.find(r => r.age === active.retirementAge)?.monthlyPassiveIncome || 0)}/mo`} color="text-wealth-400" />
        <SummaryCard label="Coverage at Retirement" value={`${((rows.find(r => r.age === active.retirementAge)?.coverage || 0) * 100).toFixed(1)}%`} color={((rows.find(r => r.age === active.retirementAge)?.coverage || 0)) >= 1 ? 'text-wealth-400' : 'text-danger-500'} />
      </div>

      {/* Year-by-Year Table */}
      <Card className="!p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="bg-[#1a2744] text-white">
                <th className="sticky left-0 bg-[#1a2744] px-2 py-2 text-center font-medium">Year</th>
                <th className="px-2 py-2 text-center font-medium">Age</th>
                <th className="px-2 py-2 text-right font-medium">Salary/mo</th>
                <th className="px-2 py-2 text-right font-medium">SIP/mo</th>
                <th className="px-2 py-2 text-right font-medium">Start of Year</th>
                <th className="px-2 py-2 text-right font-medium">Growth</th>
                <th className="px-2 py-2 text-right font-medium">Total (Year End)</th>
                <th className="px-2 py-2 text-right font-medium">FIRE Number</th>
                <th className="px-2 py-2 text-right font-medium">Gap</th>
                <th className="px-2 py-2 text-right font-medium">Emergency Fund</th>
                <th className="px-2 py-2 text-right font-medium">Expense/mo</th>
                <th className="px-2 py-2 text-right font-medium">Passive Inc/mo</th>
                <th className="px-2 py-2 text-right font-medium">Passive Inc/yr</th>
                <th className="px-2 py-2 text-right font-medium">Coverage</th>
                <th className="px-2 py-2 text-center font-medium">Can Retire?</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, Math.min(rows.length, 50)).map((row, i) => {
                const isRetireYear = row.age === active.retirementAge;
                const bgClass = isRetireYear ? 'bg-fire-600/10 font-semibold'
                  : row.canRetire ? 'bg-wealth-600/5'
                  : i % 2 === 0 ? 'bg-bg-base' : 'bg-bg-surface/30';
                return (
                  <tr key={row.year} className={`border-b border-bg-border/30 ${bgClass}`}>
                    <td className="sticky left-0 bg-inherit px-2 py-1 text-center font-mono">{row.year}</td>
                    <td className="px-2 py-1 text-center font-mono">{row.age}</td>
                    <td className="px-2 py-1 text-right font-mono">{row.salary > 0 ? `₹${row.salary.toLocaleString('en-IN')}` : '—'}</td>
                    <td className="px-2 py-1 text-right font-mono">{row.monthlySIP > 0 ? `₹${row.monthlySIP.toLocaleString('en-IN')}` : '—'}</td>
                    <td className="px-2 py-1 text-right font-mono">{`₹${row.corpusStart.toLocaleString('en-IN')}`}</td>
                    <td className="px-2 py-1 text-right font-mono text-wealth-400">{`₹${(row.growthOnCorpus + row.growthOnSIPs).toLocaleString('en-IN')}`}</td>
                    <td className="px-2 py-1 text-right font-mono font-semibold">{`₹${row.totalYearEnd.toLocaleString('en-IN')}`}</td>
                    <td className="px-2 py-1 text-right font-mono text-fire-400">{`₹${row.fireNumber.toLocaleString('en-IN')}`}</td>
                    <td className={`px-2 py-1 text-right font-mono ${row.gap > 0 ? 'text-danger-500' : 'text-wealth-400'}`}>{row.gap > 0 ? `₹${row.gap.toLocaleString('en-IN')}` : '✅'}</td>
                    <td className="px-2 py-1 text-right font-mono">{`₹${row.emergencyFundNeeded.toLocaleString('en-IN')}`}</td>
                    <td className="px-2 py-1 text-right font-mono text-fire-400">{`₹${row.monthlyExpense.toLocaleString('en-IN')}`}</td>
                    <td className="px-2 py-1 text-right font-mono text-wealth-400">{`₹${row.monthlyPassiveIncome.toLocaleString('en-IN')}`}</td>
                    <td className="px-2 py-1 text-right font-mono text-wealth-400">{`₹${row.annualPassiveIncome.toLocaleString('en-IN')}`}</td>
                    <td className={`px-2 py-1 text-right font-mono font-semibold ${row.coverage >= 1 ? 'text-wealth-400' : row.coverage >= 0.5 ? 'text-warn-500' : 'text-danger-500'}`}>
                      {(row.coverage * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-1 text-center">{row.canRetire ? '✅' : '❌'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Scenario Comparison */}
      {scenarios.length > 1 && (
        <Card>
          <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-4">📊 Scenario Comparison (at retirement age)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-bg-elevated">
                  <th className="px-3 py-2 text-left font-medium">Scenario</th>
                  <th className="px-3 py-2 text-right font-medium">SIP/mo</th>
                  <th className="px-3 py-2 text-right font-medium">Avg Return</th>
                  <th className="px-3 py-2 text-right font-medium">Target Needed</th>
                  <th className="px-3 py-2 text-right font-medium">You'll Have</th>
                  <th className="px-3 py-2 text-right font-medium">Gap</th>
                  <th className="px-3 py-2 text-right font-medium">Passive/mo</th>
                  <th className="px-3 py-2 text-right font-medium">Coverage</th>
                  <th className="px-3 py-2 text-center font-medium">Earliest Retire</th>
                </tr>
              </thead>
              <tbody>
                {scenarios.map((s, i) => {
                  const r = computeScenario(s);
                  const atRetire = r.rows.find(row => row.age === s.retirementAge);
                  return (
                    <tr key={i} className={`border-b border-bg-border/30 ${i === activeIdx ? 'bg-fire-500/5' : ''}`}>
                      <td className="px-3 py-2 font-semibold">{s.name}</td>
                      <td className="px-3 py-2 text-right font-mono">{fc(s.monthlySIP)}</td>
                      <td className="px-3 py-2 text-right font-mono">{(r.blendedReturn * 100).toFixed(1)}%</td>
                      <td className="px-3 py-2 text-right font-mono text-fire-400">{fc(atRetire?.fireNumber || 0)}</td>
                      <td className="px-3 py-2 text-right font-mono text-wealth-400">{fc(atRetire?.totalYearEnd || 0)}</td>
                      <td className="px-3 py-2 text-right font-mono">{fc(atRetire?.gap || 0)}</td>
                      <td className="px-3 py-2 text-right font-mono text-wealth-400">{fc(atRetire?.monthlyPassiveIncome || 0)}</td>
                      <td className={`px-3 py-2 text-right font-mono font-semibold ${(atRetire?.coverage || 0) >= 1 ? 'text-wealth-400' : 'text-danger-500'}`}>
                        {((atRetire?.coverage || 0) * 100).toFixed(1)}%
                      </td>
                      <td className="px-3 py-2 text-center font-mono">{r.firstCanRetire ? `Age ${r.firstCanRetire.age}` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function MiniInput({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-[10px] text-text-muted mb-0.5">{label}</label>
      <input type="number" value={value} onChange={e => onChange(Number(e.target.value))}
        className="w-full bg-bg-elevated border border-bg-border rounded-lg px-2 py-1.5 text-xs font-mono text-text-primary focus:border-fire-500 outline-none" />
    </div>
  );
}

function MiniSlider({ label, value, onChange, min, max, step = 1 }) {
  return (
    <div>
      <div className="flex justify-between mb-0.5">
        <label className="text-[10px] text-text-muted">{label}</label>
        <span className="text-[10px] font-mono text-fire-400">{value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full accent-fire-500 h-1.5" />
    </div>
  );
}

function SummaryCard({ label, value, color = 'text-text-primary' }) {
  return (
    <Card className="!p-3">
      <p className="text-[10px] text-text-muted">{label}</p>
      <p className={`font-mono font-bold text-sm ${color}`}>{value}</p>
    </Card>
  );
}
