export const defaultProfile = {
  name: '',
  currentAge: 33,
  retirementAge: 43,
  lifeExpectancy: 85,
  country: 'India',
  city: 'Bengaluru',
  currency: 'INR',
  usdInr: 84,
  dependents: 'me+partner',
  familySize: 2,
  children: 0,
  agingParents: 0,

  monthlySalary: 250000,

  monthlyExpense: 150000,
  lifestyleMultiplier: 1.25,
  expenseBreakdown: {
    housing: 0, food: 0, transport: 0, utilities: 0,
    entertainment: 0, health: 0, emis: 0, kids: 0, other: 0,
  },
  otherIncome: {
    rental: 0, business: 0, freelance: 0, spouse: 0,
  },

  // Current passive income (already earning)
  currentPassiveIncome: 0,
  currentDividendIncome: 0,
  currentRentalIncome: 0,
  currentInterestIncome: 0,

  indiaInflation: 0.06,
  usInflation: 0.03,

  currentNW: 5000000,
  indiaStocks: 3000000,
  indiaBonds: 1500000,
  indiaOther: 500000,
  cashSavings: 0,
  monthlySIP: 80000,
  stepupRate: 0.10,
  usPortfolioUSD: 20000,
  usStocks: 15000,
  usBonds: 5000,
  usMonthlyDividendUSD: 0,

  portfolioReturn: 0.11,
  dividendYield: 0.035,

  riskTolerance: 'balanced',
  incomeStrategy: 'dividend',
  markets: ['india', 'us'],
  preferredAssets: ['equity_mf', 'dividend_stocks', 'reits', 'bonds'],
  fireStyle: 'regular',

  emergencyMonths: 6,
  healthInsurance: 2500000,

  onboardingComplete: false,
  createdAt: null,
  lastUpdated: null,
};
