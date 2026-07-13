import * as XLSX from 'xlsx';
import { formatCurrency } from './formatters.js';
import { deriveProjections } from './calculations.js';
import { glossary } from '../data/glossary.js';

export async function exportToExcel(profile, projections, portfolio) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Dashboard
  const dashRows = [
    ['🐉 DRAGON FIRE AI — FIRE Dashboard', '', '', '', 'CALCULATED OUTPUTS', ''],
    [],
    ['INPUT PARAMETERS', 'VALUE', 'NOTES', '', 'OUTPUT', 'VALUE'],
    ['Current Age', profile.currentAge, '', '', 'Years to FIRE', { t: 'n', f: '=B8-B4' }],
    ['Retirement Age', profile.retirementAge, '', '', 'Years in Retirement', { t: 'n', f: '=B6-B5' }],
    ['Life Expectancy', profile.lifeExpectancy, '', '', '', ''],
    [],
    ['Monthly Expenses (today)', profile.monthlyExpense, profile.currency, '', 'Monthly Expense at Retirement', { t: 'n', f: '=B8*B9*POWER(1+B12,F4)' }],
    ['Lifestyle Multiplier', profile.lifestyleMultiplier, '', '', 'FIRE Number (4% Rule)', { t: 'n', f: '=F8*12/0.04' }],
    ['Dividend Yield (%)', profile.dividendYield, '', '', 'FIRE Number (Yield Method)', { t: 'n', f: '=F8*12/B10' }],
    ['Portfolio Return (%)', profile.portfolioReturn, '', '', 'FIRE TARGET (Conservative)', { t: 'n', f: '=MAX(F9,F10)' }],
    ['India Inflation (%)', profile.indiaInflation, '', '', '', ''],
    [],
    ['Current Net Worth', profile.currentNW, '', '', 'Future Value of NW', { t: 'n', f: '=B14*POWER(1+B11,F4)' }],
    ['Monthly SIP', profile.monthlySIP, '', '', 'Projected Corpus', projections.projectedCorpus],
    ['SIP Step-up (%)', profile.stepupRate, '', '', 'Gap to Close', { t: 'n', f: '=MAX(0,F11-F15)' }],
    ['US Portfolio (USD)', profile.usPortfolioUSD, '', '', 'Coverage %', { t: 'n', f: '=F15/F11' }],
    ['USD/INR Rate', profile.usdInr, '', '', 'Monthly Passive Income', { t: 'n', f: '=F15*B10/12' }],
    [],
    ['QUICK STATS', '', '', '', '', ''],
    ['Rule of 72 — Years to double', { t: 'n', f: '=72/(B11*100)' }, '', '', '', ''],
    ['Inflation halves money every', { t: 'n', f: '=72/(B12*100)' }, 'years', '', '', ''],
    ['Real Return (after inflation)', { t: 'n', f: '=B11-B12' }, '', '', '', ''],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(dashRows);
  ws1['!cols'] = [{ wch: 35 }, { wch: 18 }, { wch: 20 }, { wch: 5 }, { wch: 35 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'Dashboard');

  // Sheet 2: Growth Projection
  const projHeaders = ['Year', 'Age', 'Monthly SIP', 'Annual SIP', 'Start of Year', 'Growth on Investments', 'Growth on Savings', 'Total (Year End)', 'Monthly Income', 'Monthly Expense', 'Coverage %', 'Status'];
  const projData = [projHeaders];
  for (const row of projections.yearlyProjection) {
    projData.push([
      row.year, row.age,
      Math.round(row.sip), Math.round(row.annualSIP),
      Math.round(row.corpusBOY), Math.round(row.growthOnCorpus),
      Math.round(row.growthOnSIPs), Math.round(row.totalEOY),
      Math.round(row.monthlyPassiveIncome), Math.round(row.monthlyExpense),
      +(row.coverage * 100).toFixed(1),
      row.status,
    ]);
  }
  const ws2 = XLSX.utils.aoa_to_sheet(projData);
  ws2['!cols'] = Array(12).fill({ wch: 16 });
  XLSX.utils.book_append_sheet(wb, ws2, 'Growth Projection');

  // Sheet 3: Portfolio Planner
  const portHeaders = ['Asset Class', 'Market', 'Alloc %', 'Amount', 'Yield %', 'Monthly Income', 'Risk', 'Notes'];
  const portData = [portHeaders];
  const fireNum = projections.fireNumber;
  for (const a of portfolio) {
    const amount = a.alloc * fireNum;
    portData.push([
      a.name, a.market === 'IN' ? '🇮🇳 India' : '🇺🇸 US',
      +(a.alloc * 100).toFixed(1), Math.round(amount),
      +(a.yield * 100).toFixed(1), Math.round(amount * a.yield / 12),
      a.risk, a.notes,
    ]);
  }
  const totalAlloc = portfolio.reduce((s, a) => s + a.alloc, 0);
  const totalAmt = totalAlloc * fireNum;
  const totalIncome = portfolio.reduce((s, a) => s + (a.alloc * fireNum * a.yield / 12), 0);
  portData.push(['TOTAL', '', +(totalAlloc * 100).toFixed(1), Math.round(totalAmt), '', Math.round(totalIncome), '', '']);
  const ws3 = XLSX.utils.aoa_to_sheet(portData);
  ws3['!cols'] = [{ wch: 30 }, { wch: 12 }, { wch: 10 }, { wch: 16 }, { wch: 10 }, { wch: 16 }, { wch: 10 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, ws3, 'Portfolio Planner');

  // Sheet 4: Scenario Planner
  const scenHeaders = ['Scenario', 'Retirement Age', 'Monthly Expense', 'Monthly SIP', 'Return %', 'Yield %', 'FIRE Number', 'Projected Corpus', 'Coverage %'];
  const scenData = [scenHeaders];
  const scenarios = [
    { name: 'Base Case', overrides: {} },
    { name: 'Lean FIRE', overrides: { monthlyExpense: 100000, lifestyleMultiplier: 0.8 } },
    { name: 'Fat FIRE', overrides: { monthlyExpense: 300000, lifestyleMultiplier: 1.5 } },
    { name: 'Retire at 40', overrides: { retirementAge: 40 } },
    { name: 'Retire at 50', overrides: { retirementAge: 50 } },
    { name: 'Bull Market', overrides: { portfolioReturn: 0.13, dividendYield: 0.04 } },
    { name: 'Bear Market', overrides: { portfolioReturn: 0.08, dividendYield: 0.03 } },
    { name: 'Save 1.5L/mo', overrides: { monthlySIP: 150000 } },
  ];
  for (const s of scenarios) {
    const p = { ...profile, ...s.overrides };
    const proj = deriveProjections(p);
    scenData.push([
      s.name, p.retirementAge, p.monthlyExpense, p.monthlySIP,
      +(p.portfolioReturn * 100).toFixed(1), +(p.dividendYield * 100).toFixed(1),
      Math.round(proj.fireNumber), Math.round(proj.projectedCorpus),
      +(proj.coverage * 100).toFixed(1),
    ]);
  }
  const ws4 = XLSX.utils.aoa_to_sheet(scenData);
  ws4['!cols'] = Array(9).fill({ wch: 18 });
  XLSX.utils.book_append_sheet(wb, ws4, 'Scenario Planner');

  // Sheet 5: FIRE Guide
  const guideData = [['🐉 FIRE Concepts Guide'], []];
  for (const cat of glossary) {
    guideData.push([cat.category]);
    for (const item of cat.items) {
      guideData.push([item.term, item.definition]);
    }
    guideData.push([]);
  }
  const ws5 = XLSX.utils.aoa_to_sheet(guideData);
  ws5['!cols'] = [{ wch: 30 }, { wch: 80 }];
  XLSX.utils.book_append_sheet(wb, ws5, 'FIRE Guide');

  XLSX.writeFile(wb, `DragonFire_FIRE_Plan_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
