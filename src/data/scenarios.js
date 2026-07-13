export const prebuiltScenarios = [
  { id: 'base', name: 'Base Case', description: 'Your current inputs', overrides: {} },
  { id: 'lean', name: 'Lean FIRE', description: 'Monthly expense: ₹1L, lifestyle 0.8x', overrides: { monthlyExpense: 100000, lifestyleMultiplier: 0.8 } },
  { id: 'fat', name: 'Fat FIRE', description: 'Monthly expense: ₹3L, lifestyle 1.5x', overrides: { monthlyExpense: 300000, lifestyleMultiplier: 1.5 } },
  { id: 'retire40', name: 'Retire at 40', description: 'Retirement age: 40', overrides: { retirementAge: 40 } },
  { id: 'retire50', name: 'Retire at 50', description: 'Retirement age: 50', overrides: { retirementAge: 50 } },
  { id: 'bull', name: 'Bull Market', description: 'Portfolio return: 13%, yield: 4%', overrides: { portfolioReturn: 0.13, dividendYield: 0.04 } },
  { id: 'bear', name: 'Bear Market', description: 'Portfolio return: 8%, yield: 3%', overrides: { portfolioReturn: 0.08, dividendYield: 0.03 } },
  { id: 'highsip', name: 'Save ₹1.5L/mo', description: 'Monthly SIP: ₹1,50,000', overrides: { monthlySIP: 150000 } },
];
