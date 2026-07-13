export function calcSIPWithStepup(monthlySIP, stepupRate, annualReturn, years) {
  let corpus = 0;
  let sip = monthlySIP;
  for (let y = 0; y < years; y++) {
    if (y > 0) sip = sip * (1 + stepupRate); // step-up at start of each year
    const annualSIP = sip * 12;
    const growthOnExisting = corpus * annualReturn;
    const growthOnNewSIP = annualSIP * (annualReturn / 2);
    corpus = corpus + annualSIP + growthOnExisting + growthOnNewSIP;
  }
  return corpus;
}

export function calcAdditionalSIPNeeded(gap, annualReturn, years) {
  const r = annualReturn / 12;
  const n = years * 12;
  const denom = (Math.pow(1 + r, n) - 1) / r * (1 + r);
  return denom > 0 ? gap / denom : 0;
}

export function deriveProjections(profile) {
  const {
    currentAge, retirementAge, lifeExpectancy, monthlyExpense,
    lifestyleMultiplier, indiaInflation,
    currentNW, monthlySIP, stepupRate, usPortfolioUSD, usdInr,
    portfolioReturn, dividendYield, usInflation = 0.03,
  } = profile;

  const yearsToRetirement = retirementAge - currentAge;

  const monthlyExpAtRetirement =
    monthlyExpense * lifestyleMultiplier * Math.pow(1 + indiaInflation, yearsToRetirement);
  const annualExpAtRetirement = monthlyExpAtRetirement * 12;

  const fireNumber4Pct = annualExpAtRetirement / 0.04;
  const fireNumberYield = annualExpAtRetirement / dividendYield;
  const fireNumber = Math.max(fireNumber4Pct, fireNumberYield);

  const nwGrowth = currentNW * Math.pow(1 + portfolioReturn, yearsToRetirement);
  const sipGrowth = calcSIPWithStepup(monthlySIP, stepupRate, portfolioReturn, yearsToRetirement);
  const usPortfolioINR = usPortfolioUSD * usdInr;
  const usGrowth = usPortfolioINR * Math.pow(1 + portfolioReturn - usInflation, yearsToRetirement);
  const projectedCorpus = nwGrowth + sipGrowth + usGrowth;

  const gap = Math.max(0, fireNumber - projectedCorpus);
  const coverage = fireNumber > 0 ? projectedCorpus / fireNumber : 0;
  const monthlyPassiveIncome = projectedCorpus * dividendYield / 12;
  const additionalSIPNeeded = gap > 0
    ? calcAdditionalSIPNeeded(gap, portfolioReturn, yearsToRetirement)
    : 0;

  const yearsToDouble = 72 / (portfolioReturn * 100);
  const inflationHalves = 72 / (indiaInflation * 100);
  const realReturn = portfolioReturn - indiaInflation;

  const yearlyProjection = generateYearlyProjection(profile);

  const emergencyFund = monthlyExpense * (profile.emergencyMonths || 6);
  const coastFIRECorpus = fireNumber / Math.pow(1 + portfolioReturn, yearsToRetirement);

  return {
    yearsToRetirement, monthlyExpAtRetirement, annualExpAtRetirement,
    fireNumber4Pct, fireNumberYield, fireNumber,
    nwGrowth, sipGrowth, usGrowth, projectedCorpus,
    gap, coverage, monthlyPassiveIncome, additionalSIPNeeded,
    yearsToDouble, inflationHalves, realReturn,
    yearlyProjection, emergencyFund, coastFIRECorpus,
  };
}

export function generateYearlyProjection(profile) {
  const rows = [];
  let corpus = profile.currentNW + (profile.usPortfolioUSD * profile.usdInr);
  let sip = profile.monthlySIP;
  const r = profile.portfolioReturn;
  const stepup = profile.stepupRate;
  const inflation = profile.indiaInflation;

  for (let i = 0; i <= profile.lifeExpectancy - profile.currentAge; i++) {
    const year = profile.currentAge + 1 + i; // year = age at end of year
    const age = profile.currentAge + 1 + i;
    const isRetired = age > profile.retirementAge;

    // Step-up SIP at the start of each year (matching Excel)
    if (i > 0 && !isRetired) {
      sip = sip * (1 + stepup);
    }

    const corpusBOY = corpus;
    const annualSIP = isRetired ? 0 : sip * 12;
    const growthOnCorpus = corpusBOY * r;
    const growthOnSIPs = isRetired ? 0 : annualSIP * (r / 2);
    const totalEOY = corpusBOY + annualSIP + growthOnCorpus + growthOnSIPs;

    const monthlyExpense = profile.monthlyExpense
      * profile.lifestyleMultiplier
      * Math.pow(1 + inflation, i);
    const monthlyPassiveIncome = (totalEOY * profile.dividendYield) / 12;
    const coverage = monthlyExpense > 0 ? monthlyPassiveIncome / monthlyExpense : 0;

    rows.push({
      year: new Date().getFullYear() + i,
      age,
      sip: isRetired ? 0 : sip,
      annualSIP, corpusBOY, growthOnCorpus, growthOnSIPs,
      totalEOY, monthlyPassiveIncome, monthlyExpense, coverage,
      status: isRetired ? (coverage >= 1 ? '✅ FIRE' : '🔴 Retired') : '🔵 Building',
      isRetired,
    });

    corpus = totalEOY;
  }
  return rows;
}

export function deriveScenarioProjections(profile, overrides) {
  return deriveProjections({ ...profile, ...overrides });
}
