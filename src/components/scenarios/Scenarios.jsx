import { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { useApp } from '../../context/AppContext.jsx';
import { useFireCalc } from '../../hooks/useFireCalc.js';
import { deriveScenarioProjections } from '../../lib/calculations.js';
import { prebuiltScenarios } from '../../data/scenarios.js';
import { formatCurrency, formatPct } from '../../lib/formatters.js';
import { Card, Button, Input, Slider } from '../shared/UI.jsx';

export default function Scenarios() {
  const { state, dispatch, addToast } = useApp();
  const { profile, projections } = useFireCalc();
  const [selected, setSelected] = useState(['base']);
  const [showBuilder, setShowBuilder] = useState(false);
  const [custom, setCustom] = useState({
    name: 'My Custom Scenario',
    retirementAge: profile?.retirementAge || 43,
    monthlyExpense: profile?.monthlyExpense || 150000,
    monthlySIP: profile?.monthlySIP || 80000,
    portfolioReturn: (profile?.portfolioReturn || 0.11) * 100,
    dividendYield: (profile?.dividendYield || 0.035) * 100,
  });

  if (!profile || !projections) return null;

  const fc = (v) => formatCurrency(v, profile.currency);

  const allScenarios = [...prebuiltScenarios, ...state.scenarios.map(s => ({ ...s, isCustom: true }))];

  const scenarioResults = useMemo(() => {
    return allScenarios.map(s => {
      const proj = deriveScenarioProjections(profile, s.overrides || {});
      return { ...s, projections: proj };
    });
  }, [profile, allScenarios]);

  const selectedResults = scenarioResults.filter(s => selected.includes(s.id));

  const toggleSelect = (id) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const comparisonData = selectedResults.map(s => ({
    name: s.name,
    fireNumber: Math.round(s.projections.fireNumber),
    corpus: Math.round(s.projections.projectedCorpus),
    coverage: +(s.projections.coverage * 100).toFixed(1),
  }));

  const saveCustom = () => {
    const overrides = {
      retirementAge: custom.retirementAge,
      monthlyExpense: custom.monthlyExpense,
      monthlySIP: custom.monthlySIP,
      portfolioReturn: custom.portfolioReturn / 100,
      dividendYield: custom.dividendYield / 100,
    };
    dispatch({
      type: 'SAVE_SCENARIO',
      payload: {
        id: `custom_${Date.now()}`,
        name: custom.name,
        description: 'Custom scenario',
        overrides,
      },
    });
    addToast('Scenario saved!', 'success');
    setShowBuilder(false);
  };

  const customProj = useMemo(() => {
    return deriveScenarioProjections(profile, {
      retirementAge: custom.retirementAge,
      monthlyExpense: custom.monthlyExpense,
      monthlySIP: custom.monthlySIP,
      portfolioReturn: custom.portfolioReturn / 100,
      dividendYield: custom.dividendYield / 100,
    });
  }, [profile, custom]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-display font-bold">Scenario Planner</h2>
        <Button variant="ghost" onClick={() => setShowBuilder(!showBuilder)} className="!py-2 !px-4 text-sm">
          {showBuilder ? 'Close Builder' : 'Build Custom'}
        </Button>
      </div>

      {/* Custom Builder */}
      {showBuilder && (
        <Card className="!border-fire-500/30">
          <h3 className="font-semibold mb-4">Build Custom Scenario</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Scenario Name" value={custom.name} onChange={e => setCustom(c => ({ ...c, name: e.target.value }))} />
            <Slider label="Retirement Age" value={custom.retirementAge} onChange={v => setCustom(c => ({ ...c, retirementAge: v }))} min={30} max={65} />
            <Input label="Monthly Expense" type="number" value={custom.monthlyExpense} onChange={e => setCustom(c => ({ ...c, monthlyExpense: Number(e.target.value) }))} />
            <Input label="Monthly SIP" type="number" value={custom.monthlySIP} onChange={e => setCustom(c => ({ ...c, monthlySIP: Number(e.target.value) }))} />
            <Slider label="Portfolio Return %" value={custom.portfolioReturn} onChange={v => setCustom(c => ({ ...c, portfolioReturn: v }))} min={6} max={18} suffix="%" />
            <Slider label="Dividend Yield %" value={custom.dividendYield} onChange={v => setCustom(c => ({ ...c, dividendYield: v }))} min={2} max={8} step={0.5} suffix="%" />
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="text-center"><p className="text-xs text-text-muted">FIRE Number</p><p className="font-mono font-bold text-fire-400">{fc(customProj.fireNumber)}</p></div>
            <div className="text-center"><p className="text-xs text-text-muted">Projected Corpus</p><p className="font-mono font-bold">{fc(customProj.projectedCorpus)}</p></div>
            <div className="text-center"><p className="text-xs text-text-muted">Coverage</p><p className="font-mono font-bold">{formatPct(customProj.coverage)}</p></div>
            <div className="text-center"><p className="text-xs text-text-muted">Years to FIRE</p><p className="font-mono font-bold">{customProj.yearsToRetirement}</p></div>
          </div>
          <div className="mt-4 flex gap-2">
            <Button onClick={saveCustom} className="!py-2 !px-4 text-sm">Save Scenario</Button>
          </div>
        </Card>
      )}

      {/* Scenario Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {scenarioResults.map(s => (
          <Card
            key={s.id}
            interactive
            onClick={() => toggleSelect(s.id)}
            className={`!p-4 ${selected.includes(s.id) ? '!border-fire-500' : ''}`}
          >
            <div className="flex items-start justify-between mb-2">
              <h4 className="font-semibold text-sm">{s.name}</h4>
              <input
                type="checkbox"
                checked={selected.includes(s.id)}
                onChange={() => toggleSelect(s.id)}
                className="accent-fire-500 mt-0.5"
              />
            </div>
            <p className="text-xs text-text-muted mb-3">{s.description}</p>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between"><span className="text-text-muted">FIRE #</span><span className="font-mono text-fire-400">{fc(s.projections.fireNumber)}</span></div>
              <div className="flex justify-between"><span className="text-text-muted">Coverage</span><span className="font-mono">{formatPct(s.projections.coverage)}</span></div>
            </div>
          </Card>
        ))}
      </div>

      {/* Side-by-side Comparison */}
      {selectedResults.length >= 2 && (
        <>
          <Card>
            <h3 className="text-lg font-semibold mb-4">Side-by-Side Comparison</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {selectedResults.slice(0, 4).map(s => (
                <div key={s.id} className="text-center space-y-3">
                  <h4 className="font-semibold text-sm text-fire-400">{s.name}</h4>
                  <div><p className="text-xs text-text-muted">FIRE Number</p><p className="font-mono font-bold">{fc(s.projections.fireNumber)}</p></div>
                  <div><p className="text-xs text-text-muted">Retire Age</p><p className="font-mono font-bold">{s.overrides?.retirementAge || profile.retirementAge}</p></div>
                  <div><p className="text-xs text-text-muted">Monthly Income</p><p className="font-mono text-wealth-400">{fc(s.projections.monthlyPassiveIncome)}</p></div>
                  <div><p className="text-xs text-text-muted">Coverage</p><p className="font-mono">{formatPct(s.projections.coverage)}</p></div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="text-lg font-semibold mb-4">Comparison Chart</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis dataKey="name" stroke="#606060" tick={{ fontSize: 11 }} />
                <YAxis stroke="#606060" tick={{ fontSize: 11 }} tickFormatter={v => fc(v)} />
                <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 12, fontSize: 12 }} formatter={v => fc(v)} />
                <Legend />
                <Bar dataKey="fireNumber" name="FIRE Number" fill="#ea580c" radius={[4, 4, 0, 0]} />
                <Bar dataKey="corpus" name="Projected Corpus" fill="#4ade80" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </>
      )}
    </div>
  );
}
