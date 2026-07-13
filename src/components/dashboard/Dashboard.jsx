import { useMemo, useState } from 'react';
import { AreaChart, Area, ComposedChart, BarChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid, Legend } from 'recharts';
import { Download, TrendingUp, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react';
import { useFireCalc } from '../../hooks/useFireCalc.js';
import { useExport } from '../../hooks/useExport.js';
import { formatCurrency, formatPct } from '../../lib/formatters.js';
import { Card, Button } from '../shared/UI.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { AIInsightCard } from '../shared/AIInsight.jsx';
import { PAGE_INSIGHTS } from '../../lib/aiAgents.js';

export default function Dashboard({ onNavigate }) {
  const { profile, projections } = useFireCalc();
  const { exportXlsx } = useExport();
  const { state } = useApp();

  if (!profile || !projections) return null;

  const fc = (v) => formatCurrency(v, profile.currency);
  const coveragePct = projections.coverage * 100;
  const isAchieved = coveragePct >= 100;
  const totalPassive = (profile.currentPassiveIncome || 0) || ((profile.currentDividendIncome || 0) + (profile.currentRentalIncome || 0) + (profile.currentInterestIncome || 0));
  const hasPassive = totalPassive > 0;
  const additionalSIP = projections.additionalSIPNeeded;
  const totalSIPNeeded = profile.monthlySIP + additionalSIP;
  const portfolio = state.portfolio;
  const fireNumber = projections.fireNumber;

  const idealMonthlyIncome = portfolio.reduce((s, a) => s + (a.alloc * fireNumber * a.yield / 12), 0);

  return (
    <div className="space-y-6">
      {/* FIRE Number Hero */}
      <div className="text-center py-3">
        <p className="text-sm text-text-muted uppercase tracking-wider mb-1">Your FIRE Target</p>
        <div className="relative inline-block">
          <div className={`absolute inset-0 ${isAchieved ? 'bg-wealth-400/20' : 'bg-fire-500/20'} rounded-full blur-3xl fire-pulse`} />
          <p className={`text-5xl md:text-6xl font-display font-extrabold ${isAchieved ? 'text-wealth-400' : 'text-fire-400'} relative`}>🔥 {fc(projections.fireNumber)}</p>
        </div>
        <p className="text-sm text-text-muted mt-2">
          {isAchieved ? <span className="text-wealth-400 font-semibold">✅ Fully Covered!</span>
            : <span className="text-warn-500 font-semibold">⚠️ {coveragePct.toFixed(0)}% covered — Action needed</span>}
        </p>
      </div>

      {/* AI Personalized Advice — FIRE Coach Agent */}
      <AIInsightCard
        agentId={PAGE_INSIGHTS.dashboard.agent}
        prompt={PAGE_INSIGHTS.dashboard.prompt}
        title="🐉 Your Personalized FIRE Guidance"
        onNavigate={onNavigate}
      />

      {/* YOUR ACTION PLAN - the most important section */}
      {!isAchieved && (
        <Card className="!p-5 !border-fire-500/40 bg-gradient-to-br from-fire-600/5 to-bg-surface">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-fire-400 mb-4">🎯 Your Action Plan — How to Reach FIRE</h3>
          <div className="space-y-4">
            {/* Current vs Needed SIP */}
            <div className="bg-bg-elevated rounded-xl p-4">
              <p className="text-xs text-text-muted mb-2 uppercase tracking-wider">Monthly Investment (SIP)</p>
              <div className="flex items-center gap-3">
                <div className="text-center flex-1">
                  <p className="text-xs text-text-muted">Current SIP</p>
                  <p className="font-mono font-bold text-lg">{fc(profile.monthlySIP)}</p>
                </div>
                <ArrowRight size={20} className="text-fire-400 shrink-0" />
                <div className="text-center flex-1">
                  <p className="text-xs text-text-muted">Need to save</p>
                  <p className="font-mono font-bold text-lg text-fire-400">{fc(totalSIPNeeded)}</p>
                </div>
              </div>
              <p className="text-xs text-warn-500 mt-2 text-center font-semibold">↑ Increase SIP by {fc(additionalSIP)}/month</p>
            </div>

            {/* Passive Income Current vs Needed */}
            <div className="bg-bg-elevated rounded-xl p-4">
              <p className="text-xs text-text-muted mb-2 uppercase tracking-wider">Monthly Passive Income</p>
              <div className="flex items-center gap-3">
                <div className="text-center flex-1">
                  <p className="text-xs text-text-muted">Today</p>
                  <p className={`font-mono font-bold text-lg ${hasPassive ? 'text-wealth-400' : 'text-danger-500'}`}>{hasPassive ? fc(totalPassive) : '₹0'}</p>
                </div>
                <ArrowRight size={20} className="text-wealth-400 shrink-0" />
                <div className="text-center flex-1">
                  <p className="text-xs text-text-muted">Need at retirement</p>
                  <p className="font-mono font-bold text-lg text-wealth-400">{fc(projections.monthlyExpAtRetirement)}</p>
                </div>
              </div>
              {!hasPassive && <p className="text-xs text-warn-500 mt-2 text-center">⚠️ You have no passive income yet — see Portfolio for how to build it</p>}
            </div>

            {/* How to invest corpus */}
            <div className="bg-bg-elevated rounded-xl p-4">
              <p className="text-xs text-text-muted mb-2 uppercase tracking-wider">Investment Strategy (at {(profile.dividendYield * 100).toFixed(1)}% yield)</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-muted">Build corpus to</span>
                  <span className="font-mono font-bold text-fire-400">{fc(fireNumber)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Invest in stocks/equity ({((portfolio.filter(a => a.yield < 0.04).reduce((s,a)=>s+a.alloc,0))*100).toFixed(0)}%)</span>
                  <span className="font-mono font-semibold">{fc(fireNumber * portfolio.filter(a => a.yield < 0.04).reduce((s,a)=>s+a.alloc,0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Invest in bonds/debt ({((portfolio.filter(a => a.yield >= 0.04 && a.yield < 0.06).reduce((s,a)=>s+a.alloc,0))*100).toFixed(0)}%)</span>
                  <span className="font-mono font-semibold">{fc(fireNumber * portfolio.filter(a => a.yield >= 0.04 && a.yield < 0.06).reduce((s,a)=>s+a.alloc,0))}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-muted">Invest in REITs/high-yield ({((portfolio.filter(a => a.yield >= 0.06).reduce((s,a)=>s+a.alloc,0))*100).toFixed(0)}%)</span>
                  <span className="font-mono font-semibold">{fc(fireNumber * portfolio.filter(a => a.yield >= 0.06).reduce((s,a)=>s+a.alloc,0))}</span>
                </div>
                <div className="border-t border-bg-border pt-1 flex justify-between font-semibold">
                  <span className="text-text-muted">This generates monthly income of</span>
                  <span className="font-mono text-wealth-400">{fc(idealMonthlyIncome)}</span>
                </div>
              </div>
            </div>

            {/* Year-wise milestones */}
            <div className="bg-bg-elevated rounded-xl p-4">
              <p className="text-xs text-text-muted mb-2 uppercase tracking-wider">Year-by-Year Milestones</p>
              <div className="space-y-1 text-xs">
                {projections.yearlyProjection.filter((_, i) => i > 0 && i <= projections.yearsToRetirement && i % 2 === 0).slice(0, 5).map(row => (
                  <div key={row.year} className="flex justify-between">
                    <span className="text-text-muted">Age {row.age} ({row.year})</span>
                    <span className="font-mono">Wealth: {fc(row.totalEOY)} | Income: {fc(row.monthlyPassiveIncome)}/mo | Coverage: <span className={row.coverage >= 1 ? 'text-wealth-400' : ''}>{(row.coverage * 100).toFixed(0)}%</span></span>
                  </div>
                ))}
              </div>
              <Button variant="ghost" onClick={() => onNavigate?.('projections')} className="!py-1.5 !px-3 text-xs mt-2 w-full">View Full Projection Table →</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Two-column inputs/results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT: Inputs */}
        <Card>
          <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-4">📋 Your Inputs</h3>
          <div className="space-y-1 text-sm">
            <SectionHeader title="Personal" />
            <InfoRow label="Age / Retire at / Life Exp." value={`${profile.currentAge} → ${profile.retirementAge} → ${profile.lifeExpectancy}`} />
            <InfoRow label="Dependents" value={`${profile.dependents}${profile.children ? `, ${profile.children} kids` : ''}${profile.agingParents ? `, ${profile.agingParents} parents` : ''}`} />
            <SectionHeader title="Expenses & Lifestyle" />
            <InfoRow label="Monthly Expenses" value={fc(profile.monthlyExpense)} />
            <InfoRow label="Lifestyle Multiplier" value={`${profile.lifestyleMultiplier}x`} />
            <InfoRow label="Inflation" value={`${(profile.indiaInflation * 100).toFixed(1)}%`} />
            <SectionHeader title="Savings" />
            <InfoRow label="Monthly SIP" value={fc(profile.monthlySIP)} />
            <InfoRow label="Step-up" value={`${(profile.stepupRate * 100).toFixed(0)}%/yr`} />
            <SectionHeader title="Current Portfolio" />
            <InfoRow label="India Stocks" value={fc(profile.indiaStocks || 0)} />
            <InfoRow label="India Bonds/FD" value={fc(profile.indiaBonds || 0)} />
            <InfoRow label="Cash/Savings" value={fc(profile.cashSavings || 0)} />
            <InfoRow label="US Portfolio" value={`$${(profile.usPortfolioUSD || 0).toLocaleString()}`} />
            <InfoRow label="Total Net Worth" value={fc(profile.currentNW)} bold />
            <SectionHeader title="Returns" />
            <InfoRow label="Portfolio Return" value={`${(profile.portfolioReturn * 100).toFixed(1)}%`} />
            <InfoRow label="Yield" value={`${(profile.dividendYield * 100).toFixed(1)}%`} />
            <InfoRow label="Real Return" value={`${((profile.portfolioReturn - profile.indiaInflation) * 100).toFixed(1)}%`} />
            <SectionHeader title="Current Passive Income" />
            <InfoRow label="Dividends" value={fc(profile.currentDividendIncome || 0)} />
            <InfoRow label="Rental" value={fc(profile.currentRentalIncome || 0)} />
            <InfoRow label="Interest" value={fc(profile.currentInterestIncome || 0)} />
            <InfoRow label="Total Passive Income" value={fc(totalPassive)} color={hasPassive ? 'text-wealth-400' : 'text-danger-500'} bold />
          </div>
        </Card>

        {/* RIGHT: Results */}
        <Card className={isAchieved ? '!border-wealth-600/30' : '!border-fire-600/30'}>
          <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-4">🎯 FIRE Results</h3>
          <div className="space-y-1 text-sm">
            <SectionHeader title="Amount Needed to Retire" />
            <InfoRow label="Years to Retirement" value={`${projections.yearsToRetirement} yrs`} highlight />
            <InfoRow label="Monthly expense at retirement" value={fc(projections.monthlyExpAtRetirement)} />
            <InfoRow label="Annual expense at retirement" value={fc(projections.annualExpAtRetirement)} />
            <InfoRow label="Target (25x annual expense)" value={fc(projections.fireNumber4Pct)} />
            <InfoRow label="Target (income method)" value={fc(projections.fireNumberYield)} />
            <InfoRow label="Your Retirement Target" value={fc(projections.fireNumber)} color="text-fire-400" bold />
            <SectionHeader title="Where Your Money Grows To" />
            <InfoRow label="Current wealth grown" value={fc(projections.nwGrowth)} />
            <InfoRow label="SIP savings grown" value={fc(projections.sipGrowth)} />
            <InfoRow label="US investments grown" value={fc(projections.usGrowth)} />
            <InfoRow label="Total You'll Have" value={fc(projections.projectedCorpus)} color="text-wealth-400" bold />
            <SectionHeader title="Gap — How Far Are You?" />
            <InfoRow label="Amount still needed" value={fc(projections.gap)} color="text-fire-400" bold />
            <InfoRow label="How much you've covered" value={`${coveragePct.toFixed(1)}%`} color={isAchieved ? 'text-wealth-400' : 'text-fire-400'} bold />
            <InfoRow label="Extra monthly saving needed" value={fc(additionalSIP)} color="text-warn-500" highlight />
            <InfoRow label="Total monthly saving" value={fc(totalSIPNeeded)} highlight />
            <SectionHeader title="Monthly Income at Retirement" />
            <InfoRow label="Passive income you'll earn" value={fc(projections.monthlyPassiveIncome)} color="text-wealth-400" />
            <InfoRow label="Monthly expense then" value={fc(projections.monthlyExpAtRetirement)} />
            <InfoRow label="Income covers expenses?" value={isAchieved ? '✅ Yes' : `⚠️ Only ${coveragePct.toFixed(0)}%`} color={isAchieved ? 'text-wealth-400' : 'text-warn-500'} />
            <SectionHeader title="Quick Math" />
            <InfoRow label="Money doubles in" value={`${projections.yearsToDouble.toFixed(1)} yrs`} />
            <InfoRow label="Inflation halves value in" value={`${projections.inflationHalves.toFixed(1)} yrs`} />
          </div>
        </Card>
      </div>

      {/* Charts */}
      <WealthJourneyChart profile={profile} projections={projections} fc={fc} />
      <IncomeExpenseChart profile={profile} fc={fc} />

      <div className="flex gap-3 flex-wrap">
        <Button variant="ghost" onClick={exportXlsx} className="!py-2 !px-4 text-sm"><Download size={14} className="inline mr-2" />Excel</Button>
        <Button variant="ghost" onClick={() => onNavigate?.('projections')} className="!py-2 !px-4 text-sm">📊 Projections</Button>
        <Button variant="ghost" onClick={() => onNavigate?.('portfolio')} className="!py-2 !px-4 text-sm">💼 Portfolio</Button>
        <Button variant="ghost" onClick={() => onNavigate?.('chat')} className="!py-2 !px-4 text-sm">🤖 AI Advisor</Button>
      </div>
    </div>
  );
}

function SectionHeader({ title }) {
  return <div className="pt-2 pb-0.5 text-xs font-semibold text-fire-400/80 uppercase tracking-wider border-b border-bg-border/50">{title}</div>;
}

function InfoRow({ label, value, color = '', bold = false, highlight = false }) {
  return (
    <div className={`flex justify-between items-center py-0.5 ${highlight ? 'bg-warn-500/10 -mx-3 px-3 py-1 rounded-lg' : ''}`}>
      <span className="text-text-muted text-xs">{label}</span>
      <span className={`font-mono text-xs ${bold ? 'font-bold' : 'font-medium'} ${color || 'text-text-primary'}`}>{value}</span>
    </div>
  );
}

/* ─── Wealth Journey Chart — Configurable Multi-Scenario ─── */
function WealthJourneyChart({ profile, projections, fc }) {
  const [expectedReturn, setExpectedReturn] = useState(Math.round(profile.portfolioReturn * 100));
  const [bullReturn, setBullReturn] = useState(Math.round(profile.portfolioReturn * 100) + 3);
  const [bearReturn, setBearReturn] = useState(Math.max(4, Math.round(profile.portfolioReturn * 100) - 4));
  const [monthlySIP, setMonthlySIP] = useState(profile.monthlySIP);
  const [stepup, setStepup] = useState(Math.round(profile.stepupRate * 100));
  const [chartEndAge, setChartEndAge] = useState(50);
  const [showTable, setShowTable] = useState(false);

  const buildProjection = (returnPct) => {
    const r = returnPct / 100;
    const years = chartEndAge - profile.currentAge;
    let corpus = profile.currentNW;
    let sip = monthlySIP;
    const data = [];

    // Start point — current age, current NW
    data.push({ age: profile.currentAge, nw: Math.round(corpus) });

    for (let i = 0; i < years; i++) {
      const age = profile.currentAge + i + 1;
      const isRetired = age > profile.retirementAge;
      if (i > 0 && !isRetired) sip = sip * (1 + stepup / 100);
      const annualSIP = isRetired ? 0 : sip * 12;
      const growth = corpus * r;
      const sipGrowth = isRetired ? 0 : annualSIP * (r / 2);
      corpus = corpus + annualSIP + growth + sipGrowth;
      data.push({ age, nw: Math.round(corpus) });
    }
    return data;
  };

  // FIRE Goal = fixed target at retirement (what you need to sustain lifestyle)
  const fireTarget = useMemo(() => {
    const inf = profile.indiaInflation;
    const yearsToRetire = profile.retirementAge - profile.currentAge;
    const annualExpAtRetirement = profile.monthlyExpense * profile.lifestyleMultiplier * Math.pow(1 + inf, yearsToRetire) * 12;
    const divYield = profile.dividendYield || 0.035;
    return Math.round(annualExpAtRetirement / divYield);
  }, [profile]);

  const chartData = useMemo(() => {
    const expected = buildProjection(expectedReturn);
    const bull = buildProjection(bullReturn);
    const bear = buildProjection(bearReturn);

    return expected.map((row, i) => {
      const expectedNW = row.nw;
      const gap = Math.max(0, fireTarget - expectedNW);
      return {
        age: row.age,
        expected: expectedNW,
        bull: bull[i]?.nw || 0,
        bear: bear[i]?.nw || 0,
        fireNeed: fireTarget,
        gap,
      };
    });
  }, [expectedReturn, bullReturn, bearReturn, monthlySIP, stepup, chartEndAge, profile, fireTarget]);

  const atRetire = chartData.find(r => r.age === profile.retirementAge);

  return (
    <Card>
      <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-1">📈 Net Worth Growth vs FIRE Goal</h3>
      <p className="text-xs text-text-muted mb-4">Starting NW: <span className="font-mono text-fire-400">{fc(profile.currentNW)}</span> at age {profile.currentAge} — FIRE Target: <span className="font-mono text-[#f59e0b]">{fc(fireTarget)}</span> (fixed corpus needed to retire)</p>

      {/* Configurable Inputs */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-5 p-3 bg-bg-elevated rounded-xl">
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Expected %</label><span className="text-[10px] font-mono text-[#4ade80]">{expectedReturn}%</span></div>
          <input type="range" min={5} max={20} value={expectedReturn} onChange={e => setExpectedReturn(+e.target.value)} className="w-full accent-[#4ade80] h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Bull %</label><span className="text-[10px] font-mono text-[#60a5fa]">{bullReturn}%</span></div>
          <input type="range" min={8} max={25} value={bullReturn} onChange={e => setBullReturn(+e.target.value)} className="w-full accent-[#60a5fa] h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Bear %</label><span className="text-[10px] font-mono text-[#f87171]">{bearReturn}%</span></div>
          <input type="range" min={2} max={12} value={bearReturn} onChange={e => setBearReturn(+e.target.value)} className="w-full accent-[#f87171] h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Monthly SIP</label><span className="text-[10px] font-mono text-fire-400">₹{monthlySIP.toLocaleString('en-IN')}</span></div>
          <input type="range" min={10000} max={500000} step={5000} value={monthlySIP} onChange={e => setMonthlySIP(+e.target.value)} className="w-full accent-fire-500 h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Step-up %/yr</label><span className="text-[10px] font-mono text-fire-400">{stepup}%</span></div>
          <input type="range" min={0} max={30} value={stepup} onChange={e => setStepup(+e.target.value)} className="w-full accent-fire-500 h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Show till age</label><span className="text-[10px] font-mono text-text-primary">{chartEndAge}</span></div>
          <input type="range" min={profile.retirementAge} max={70} value={chartEndAge} onChange={e => setChartEndAge(+e.target.value)} className="w-full accent-fire-500 h-1.5" />
        </div>
      </div>

      {/* Chart */}
      <ResponsiveContainer width="100%" height={340}>
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
          <XAxis dataKey="age" stroke="#606060" tick={{ fontSize: 11 }} />
          <YAxis stroke="#606060" tick={{ fontSize: 10 }} tickFormatter={v => fc(v)} />
          <Tooltip
            contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 12, fontSize: 12 }}
            formatter={(v, name) => [fc(v), name]}
            labelFormatter={v => `Age ${v}`}
          />
          <Legend />
          <ReferenceLine x={profile.retirementAge} stroke="#ea580c" strokeDasharray="5 5" label={{ value: `FIRE @ ${profile.retirementAge}`, fill: '#ea580c', fontSize: 11, position: 'top' }} />
          <Line type="monotone" dataKey="fireNeed" name="FIRE Goal (Need)" stroke="#f59e0b" strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="bull" name={`Bull (${bullReturn}%)`} stroke="#60a5fa" strokeDasharray="5 3" strokeWidth={1.5} dot={false} />
          <Area type="monotone" dataKey="expected" name={`Expected (${expectedReturn}%)`} stroke="#4ade80" fill="#4ade80" fillOpacity={0.12} strokeWidth={2.5} />
          <Line type="monotone" dataKey="bear" name={`Bear (${bearReturn}%)`} stroke="#f87171" strokeDasharray="5 3" strokeWidth={1.5} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Gap Table at key ages */}
      <button onClick={() => setShowTable(!showTable)} className="mt-4 text-xs text-fire-400 hover:text-fire-300 font-medium">
        {showTable ? '▾ Hide' : '▸ Show'} detailed table
      </button>
      {showTable && <div className="mt-2 overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead>
            <tr className="bg-bg-elevated text-text-muted">
              <th className="px-2 py-1.5 text-left font-medium">Age</th>
              <th className="px-2 py-1.5 text-right font-medium">Your NW (Expected)</th>
              <th className="px-2 py-1.5 text-right font-medium">FIRE Need</th>
              <th className="px-2 py-1.5 text-right font-medium">Gap</th>
              <th className="px-2 py-1.5 text-right font-medium">Bull NW</th>
              <th className="px-2 py-1.5 text-right font-medium">Bear NW</th>
            </tr>
          </thead>
          <tbody>
            {chartData.filter((_, i) => i === 0 || i === chartData.length - 1 || (i % 2 === 0)).map((row) => {
              const isRetireAge = row.age === profile.retirementAge;
              return (
                <tr key={row.age} className={`border-b border-bg-border/30 ${isRetireAge ? 'bg-fire-600/10 font-semibold' : ''}`}>
                  <td className="px-2 py-1 font-mono">{row.age}{isRetireAge ? ' 🔥' : ''}</td>
                  <td className="px-2 py-1 text-right font-mono text-[#4ade80]">{fc(row.expected)}</td>
                  <td className="px-2 py-1 text-right font-mono text-[#f59e0b]">{fc(row.fireNeed)}</td>
                  <td className={`px-2 py-1 text-right font-mono font-semibold ${row.gap > 0 ? 'text-danger-500' : 'text-wealth-400'}`}>
                    {row.gap > 0 ? fc(row.gap) : '✅ Covered'}
                  </td>
                  <td className="px-2 py-1 text-right font-mono text-[#60a5fa]">{fc(row.bull)}</td>
                  <td className="px-2 py-1 text-right font-mono text-[#f87171]">{fc(row.bear)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>}

      {/* Bottom summary */}
      <div className={`mt-3 flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl text-sm ${atRetire?.gap > 0 ? 'bg-fire-600/10 border border-fire-500/30' : 'bg-wealth-600/10 border border-wealth-600/30'}`}>
        {atRetire?.gap > 0 ? (
          <>
            <span className="text-fire-400 font-semibold">⚠️ Gap at {profile.retirementAge}:</span>
            <span className="font-mono font-bold text-fire-400">{fc(atRetire.gap)}</span>
            <span className="text-text-muted text-xs">Need {fc(atRetire.fireNeed)} — you'll have {fc(atRetire.expected)}</span>
          </>
        ) : (
          <>
            <span className="text-wealth-400 font-semibold">✅ On track!</span>
            <span className="text-text-muted text-xs">You'll have {fc(atRetire?.expected || 0)} — need {fc(atRetire?.fireNeed || 0)}</span>
          </>
        )}
      </div>
    </Card>
  );
}

/* ─── Income vs Expense Chart — Configurable ─── */
function IncomeExpenseChart({ profile, fc }) {
  const [salaryGrowth, setSalaryGrowth] = useState(8);
  const [passiveGrowth, setPassiveGrowth] = useState(Math.round(profile.portfolioReturn * 100));
  const [expenseGrowth, setExpenseGrowth] = useState(Math.round(profile.indiaInflation * 100));
  const [chartEndAge, setChartEndAge] = useState(50);

  const chartData = useMemo(() => {
    const years = chartEndAge - profile.currentAge;
    let salary = (profile.monthlySalary || 0) * 12;
    let passiveBase = profile.currentNW;
    let sip = profile.monthlySIP;
    const divYield = profile.dividendYield || 0.035;
    const stepup = profile.stepupRate;
    const r = passiveGrowth / 100;
    const data = [];

    for (let i = 0; i <= years; i++) {
      const age = profile.currentAge + i;
      const isRetired = age >= profile.retirementAge;

      // Salary grows each year, drops to 0 at retirement
      if (i > 0) salary = salary * (1 + salaryGrowth / 100);
      const actualSalary = isRetired ? 0 : Math.round(salary);

      // Corpus grows (SIP + returns) → passive income = corpus × yield
      if (i > 0) {
        if (!isRetired) {
          if (i > 1) sip = sip * (1 + stepup);
          passiveBase = passiveBase + sip * 12 + passiveBase * r + (sip * 12 * r / 2);
        } else {
          passiveBase = passiveBase + passiveBase * r;
        }
      }
      const passiveIncome = Math.round(passiveBase * divYield);

      // Expenses grow with expense growth rate
      const expense = Math.round(profile.monthlyExpense * profile.lifestyleMultiplier * Math.pow(1 + expenseGrowth / 100, i) * 12);

      const totalIncome = actualSalary + passiveIncome;
      const shortfall = Math.max(0, expense - totalIncome);
      const surplus = Math.max(0, totalIncome - expense);
      data.push({ age, salary: actualSalary, passiveIncome, expense, shortfall, surplus });
    }
    return data;
  }, [salaryGrowth, passiveGrowth, expenseGrowth, chartEndAge, profile]);

  return (
    <Card>
      <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-1">💰 Annual Income vs Expenses</h3>
      <p className="text-xs text-text-muted mb-4">Regular income + passive income vs expenses — yearly projection</p>

      {/* Configurable Inputs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5 p-3 bg-bg-elevated rounded-xl">
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Salary Growth %/yr</label><span className="text-[10px] font-mono text-[#60a5fa]">{salaryGrowth}%</span></div>
          <input type="range" min={0} max={20} value={salaryGrowth} onChange={e => setSalaryGrowth(+e.target.value)} className="w-full accent-[#60a5fa] h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Portfolio Return %</label><span className="text-[10px] font-mono text-[#4ade80]">{passiveGrowth}%</span></div>
          <input type="range" min={4} max={20} value={passiveGrowth} onChange={e => setPassiveGrowth(+e.target.value)} className="w-full accent-[#4ade80] h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Expense Growth %/yr</label><span className="text-[10px] font-mono text-[#ea580c]">{expenseGrowth}%</span></div>
          <input type="range" min={2} max={12} value={expenseGrowth} onChange={e => setExpenseGrowth(+e.target.value)} className="w-full accent-[#ea580c] h-1.5" />
        </div>
        <div>
          <div className="flex justify-between"><label className="text-[10px] text-text-muted">Show till age</label><span className="text-[10px] font-mono text-text-primary">{chartEndAge}</span></div>
          <input type="range" min={profile.retirementAge} max={70} value={chartEndAge} onChange={e => setChartEndAge(+e.target.value)} className="w-full accent-fire-500 h-1.5" />
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
          <XAxis dataKey="age" stroke="#606060" tick={{ fontSize: 11 }} />
          <YAxis stroke="#606060" tick={{ fontSize: 10 }} tickFormatter={v => fc(v)} />
          <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 12, fontSize: 12 }} formatter={v => fc(v)} labelFormatter={v => `Age ${v}`} />
          <Legend />
          <ReferenceLine x={profile.retirementAge} stroke="#ea580c" strokeDasharray="5 5" label={{ value: 'Retire', fill: '#ea580c', fontSize: 10, position: 'top' }} />
          <Bar dataKey="salary" name="Regular Income" fill="#60a5fa" radius={[2, 2, 0, 0]} stackId="income" />
          <Bar dataKey="passiveIncome" name="Passive Income" fill="#4ade80" radius={[2, 2, 0, 0]} stackId="income" />
          <Line type="monotone" dataKey="expense" name="Annual Expenses" stroke="#ea580c" strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="shortfall" name="Shortfall" stroke="#f87171" strokeDasharray="4 2" strokeWidth={1.5} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
      {/* Shortfall/surplus callout at retirement */}
      {(() => {
        const atRetire = chartData.find(r => r.age === profile.retirementAge);
        if (!atRetire) return null;
        return (
          <div className={`mt-3 flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl text-sm ${atRetire.shortfall > 0 ? 'bg-fire-600/10 border border-fire-500/30' : 'bg-wealth-600/10 border border-wealth-600/30'}`}>
            {atRetire.shortfall > 0 ? (
              <>
                <span className="text-fire-400 font-semibold">⚠️ Income shortfall at {profile.retirementAge}:</span>
                <span className="font-mono font-bold text-fire-400">{fc(atRetire.shortfall)}/yr</span>
                <span className="text-text-muted text-xs">Income: {fc(atRetire.salary + atRetire.passiveIncome)} vs Expense: {fc(atRetire.expense)}</span>
              </>
            ) : (
              <>
                <span className="text-wealth-400 font-semibold">✅ Surplus at {profile.retirementAge}:</span>
                <span className="font-mono font-bold text-wealth-400">{fc(atRetire.surplus)}/yr</span>
                <span className="text-text-muted text-xs">Income: {fc(atRetire.salary + atRetire.passiveIncome)} vs Expense: {fc(atRetire.expense)}</span>
              </>
            )}
          </div>
        );
      })()}
      <p className="text-[10px] text-text-muted text-center mt-2">After retirement (age {profile.retirementAge}), salary drops to ₹0 — passive income must cover expenses. <span className="text-[#f87171]">Red dashed = shortfall.</span></p>
    </Card>
  );
}
