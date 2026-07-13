import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useApp } from '../../context/AppContext.jsx';
import { useFireCalc } from '../../hooks/useFireCalc.js';
import { formatCurrency } from '../../lib/formatters.js';
import { Card, Button } from '../shared/UI.jsx';
import { ArrowRight } from 'lucide-react';
import { AIInsightCard } from '../shared/AIInsight.jsx';
import { PAGE_INSIGHTS } from '../../lib/aiAgents.js';

const COLORS = ['#ea580c', '#f97316', '#fb923c', '#fbbf24', '#34d399', '#4ade80', '#22d3ee', '#3b82f6', '#8b5cf6', '#a78bfa', '#f472b6', '#94a3b8'];

export default function Portfolio() {
  const { state, dispatch } = useApp();
  const { profile, projections } = useFireCalc();
  const portfolio = state.portfolio;

  if (!profile || !projections) return null;

  const fc = (v) => formatCurrency(v, profile.currency);
  const fireNumber = projections.fireNumber;
  const monthlyExpAtFire = projections.monthlyExpAtRetirement;

  // Current portfolio from onboarding
  const currentPortfolio = [
    { name: 'India Stocks / Equity MFs', value: profile.indiaStocks || 0, color: '#ea580c' },
    { name: 'India Bonds / FDs / Debt', value: profile.indiaBonds || 0, color: '#3b82f6' },
    { name: 'REITs / Gold / Other', value: profile.indiaOther || 0, color: '#fbbf24' },
    { name: 'Cash / Savings', value: profile.cashSavings || 0, color: '#94a3b8' },
    { name: 'US Stocks / ETFs', value: (profile.usStocks || 0) * profile.usdInr, color: '#4ade80' },
    { name: 'US Bonds / ETFs', value: (profile.usBonds || 0) * profile.usdInr, color: '#22d3ee' },
  ].filter(a => a.value > 0);
  const currentTotal = currentPortfolio.reduce((s, a) => s + a.value, 0);

  const currentPassive = (profile.currentDividendIncome || 0) + (profile.currentRentalIncome || 0) + (profile.currentInterestIncome || 0);

  // Ideal portfolio
  const idealData = portfolio.map((a, i) => ({
    ...a,
    amount: a.alloc * fireNumber,
    monthlyIncome: a.alloc * fireNumber * a.yield / 12,
    color: COLORS[i],
  }));
  const totalIdealIncome = idealData.reduce((s, a) => s + a.monthlyIncome, 0);
  const totalAlloc = portfolio.reduce((s, a) => s + a.alloc, 0);
  const blendedYield = portfolio.reduce((s, a) => s + (a.alloc * a.yield), 0) / (totalAlloc || 1);

  // Gap: what to buy more
  const currentMap = {
    stocks: (profile.indiaStocks || 0) + (profile.usStocks || 0) * profile.usdInr,
    bonds: (profile.indiaBonds || 0) + (profile.usBonds || 0) * profile.usdInr,
    reits: (profile.indiaOther || 0),
    cash: (profile.cashSavings || 0),
  };
  const idealMap = {
    stocks: idealData.filter(a => a.name.toLowerCase().includes('stock') || a.name.toLowerCase().includes('nifty') || a.name.toLowerCase().includes('etf')).reduce((s, a) => s + a.amount, 0),
    bonds: idealData.filter(a => a.name.toLowerCase().includes('bond') || a.name.toLowerCase().includes('ncd') || a.name.toLowerCase().includes('debt')).reduce((s, a) => s + a.amount, 0),
    reits: idealData.filter(a => a.name.toLowerCase().includes('reit') || a.name.toLowerCase().includes('invit') || a.name.toLowerCase().includes('gold')).reduce((s, a) => s + a.amount, 0),
  };

  const currentPieData = currentPortfolio.map(a => ({ name: a.name, value: Math.round(a.value / 100000), fill: a.color }));
  const idealPieData = idealData.filter(a => a.alloc > 0).map(a => ({ name: a.name, value: +(a.alloc * 100).toFixed(1), fill: a.color }));

  const updateAlloc = (id, newAlloc) => {
    dispatch({ type: 'UPDATE_PORTFOLIO_ITEM', id, updates: { alloc: newAlloc / 100 } });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold">💼 Portfolio Planner</h2>
        <p className="text-sm text-text-muted mt-1">Your current investments vs what you need to reach FIRE</p>
      </div>

      {/* AI Portfolio Advice — at top */}
      <AIInsightCard
        agentId={PAGE_INSIGHTS.portfolio.agent}
        prompt={PAGE_INSIGHTS.portfolio.prompt}
        title="💼 AI Portfolio Recommendation"
      />

      {/* Current vs Needed - Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Current Portfolio */}
        <Card>
          <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">📊 Your Current Portfolio</h3>
          <div className="space-y-2 text-sm">
            {currentPortfolio.map((a, i) => (
              <div key={i} className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: a.color }} />
                  <span className="text-text-secondary text-xs">{a.name}</span>
                </div>
                <span className="font-mono font-semibold text-xs">{fc(a.value)}</span>
              </div>
            ))}
            <div className="border-t border-bg-border pt-2 flex justify-between font-semibold">
              <span>Total</span>
              <span className="font-mono">{fc(currentTotal)}</span>
            </div>
            <div className="border-t border-bg-border pt-2">
              <div className="flex justify-between text-xs">
                <span className="text-text-muted">Current passive income</span>
                <span className={`font-mono font-semibold ${currentPassive > 0 ? 'text-wealth-400' : 'text-danger-500'}`}>{currentPassive > 0 ? fc(currentPassive) : '₹0'}/mo</span>
              </div>
            </div>
          </div>
          {currentPieData.length > 0 && (
            <ResponsiveContainer width="100%" height={160} className="mt-3">
              <PieChart>
                <Pie data={currentPieData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} dataKey="value" stroke="#0d0d0d" strokeWidth={2}>
                  {currentPieData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 12, fontSize: 11 }} formatter={v => `₹${v}L`} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* What you need */}
        <Card className="!border-fire-500/30">
          <h3 className="text-sm font-semibold text-fire-400 uppercase tracking-wider mb-3">🎯 What You Need at FIRE</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-text-muted text-xs">FIRE Corpus needed</span>
              <span className="font-mono font-bold text-fire-400">{fc(fireNumber)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-xs">Monthly expense at retirement</span>
              <span className="font-mono font-semibold">{fc(monthlyExpAtFire)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-muted text-xs">Passive income needed</span>
              <span className="font-mono font-semibold text-fire-400">{fc(monthlyExpAtFire)}/mo</span>
            </div>
            <div className="border-t border-bg-border pt-2">
              <p className="text-xs text-text-muted mb-2">How much to invest where (at target):</p>
              <div className="space-y-1.5">
                <GapRow label="Stocks / Equity" current={currentMap.stocks} needed={idealMap.stocks} fc={fc} />
                <GapRow label="Bonds / Debt" current={currentMap.bonds} needed={idealMap.bonds} fc={fc} />
                <GapRow label="REITs / Gold / Alt" current={currentMap.reits} needed={idealMap.reits} fc={fc} />
              </div>
            </div>
            <div className="border-t border-bg-border pt-2 flex justify-between font-semibold">
              <span className="text-xs">Generates monthly income</span>
              <span className="font-mono text-wealth-400">{fc(totalIdealIncome)}/mo</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Ideal Portfolio Allocation Table */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider">📋 Ideal Portfolio Mix (Editable)</h3>
          <p className="text-xs text-text-muted">At {(blendedYield * 100).toFixed(2)}% average yield</p>
        </div>
        {Math.abs(totalAlloc - 1) > 0.001 && (
          <div className="bg-danger-500/10 border border-danger-500/30 rounded-lg px-3 py-2 text-xs text-danger-500 mb-3">
            ⚠️ Total is {(totalAlloc * 100).toFixed(1)}% — should add up to 100%
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#1a2744] text-white">
                <th className="px-3 py-2 text-left font-medium">Asset Class</th>
                <th className="px-2 py-2 text-center font-medium">Mkt</th>
                <th className="px-2 py-2 text-right font-medium">Share %</th>
                <th className="px-2 py-2 text-right font-medium">Amount</th>
                <th className="px-2 py-2 text-right font-medium">Yield %</th>
                <th className="px-2 py-2 text-right font-medium">Monthly Income</th>
                <th className="px-2 py-2 text-center font-medium">Risk</th>
              </tr>
            </thead>
            <tbody>
              {idealData.map((a, i) => (
                <tr key={a.id} className={`border-b border-bg-border/30 ${i % 2 === 0 ? 'bg-bg-base' : 'bg-bg-surface/30'} hover:bg-bg-elevated/50`}>
                  <td className="px-3 py-1.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: a.color }} />
                      <span>{a.name}</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-center">{a.market === 'IN' ? '🇮🇳' : '🇺🇸'}</td>
                  <td className="px-2 py-1.5 text-right">
                    <input type="number" value={(a.alloc * 100).toFixed(0)} onChange={e => updateAlloc(a.id, Number(e.target.value))}
                      className="w-14 bg-bg-elevated border border-bg-border rounded px-1.5 py-0.5 text-right font-mono text-fire-400 focus:border-fire-500 outline-none" min={0} max={100} />
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono">{fc(a.amount)}</td>
                  <td className="px-2 py-1.5 text-right font-mono">{(a.yield * 100).toFixed(1)}%</td>
                  <td className="px-2 py-1.5 text-right font-mono text-wealth-400 font-semibold">{fc(a.monthlyIncome)}</td>
                  <td className="px-2 py-1.5 text-center">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${a.risk === 'Low' ? 'bg-wealth-600/10 text-wealth-400' : a.risk === 'Med' ? 'bg-warn-500/10 text-warn-500' : 'bg-danger-500/10 text-danger-500'}`}>{a.risk}</span>
                  </td>
                </tr>
              ))}
              <tr className="bg-[#1a2744] text-white font-semibold">
                <td className="px-3 py-2">TOTAL</td>
                <td />
                <td className="px-2 py-2 text-right font-mono">{(totalAlloc * 100).toFixed(0)}%</td>
                <td className="px-2 py-2 text-right font-mono">{fc(totalAlloc * fireNumber)}</td>
                <td className="px-2 py-2 text-right font-mono">{(blendedYield * 100).toFixed(1)}%</td>
                <td className="px-2 py-2 text-right font-mono text-wealth-400">{fc(totalIdealIncome)}/mo</td>
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bottom Summary */}
      <Card className={`!p-4 ${totalIdealIncome >= monthlyExpAtFire ? '!border-wealth-600/30 bg-wealth-600/5' : '!border-warn-500/30 bg-warn-500/5'}`}>
        <div className="grid grid-cols-3 gap-4 text-center text-sm">
          <div>
            <p className="text-xs text-text-muted">Portfolio generates</p>
            <p className="font-mono font-bold text-wealth-400 text-lg">{fc(totalIdealIncome)}/mo</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">You need</p>
            <p className="font-mono font-bold text-fire-400 text-lg">{fc(monthlyExpAtFire)}/mo</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Coverage</p>
            <p className={`font-mono font-bold text-lg ${totalIdealIncome >= monthlyExpAtFire ? 'text-wealth-400' : 'text-warn-500'}`}>
              {monthlyExpAtFire > 0 ? ((totalIdealIncome / monthlyExpAtFire) * 100).toFixed(1) : 0}%
              {totalIdealIncome >= monthlyExpAtFire ? ' ✅' : ' ⚠️'}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

function GapRow({ label, current, needed, fc }) {
  const gap = needed - current;
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-text-muted w-28">{label}</span>
      <span className="font-mono w-20 text-right">{fc(current)}</span>
      <ArrowRight size={12} className="text-fire-400 mx-1" />
      <span className="font-mono w-20 text-right text-fire-400">{fc(needed)}</span>
      <span className={`font-mono w-20 text-right ${gap > 0 ? 'text-warn-500' : 'text-wealth-400'}`}>
        {gap > 0 ? `+${fc(gap)}` : '✅'}
      </span>
    </div>
  );
}
