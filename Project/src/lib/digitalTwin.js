/**
 * DIGITAL TWIN (RETIREMENT TWIN) - SCENARIO SHOCK TESTING
 * Virtual replica of user's financial profile for risk management
 * 
 * Implements FinTech 2025 trends:
 * - Digital Twin concept for retirement planning
 * - Personalized shock scenarios
 * - Risk mitigation strategies
 * - Anxiety reduction through preparedness
 * 
 * @version 1.0.0 - HackYeah 2025
 */

import { calculatePensionForecast } from './pensionCalculator';
import { runMonteCarloSimulation } from './monteCarloEngine';

// ============================================================================
// I. SHOCK SCENARIO TYPES
// ============================================================================

export const SHOCK_SCENARIOS = {
  MARKET_CRASH: {
    id: 'market_crash',
    name: { pl: 'Krach finansowy', en: 'Market crash' },
    description: { 
      pl: 'Symulacja 30% spadku wartości inwestycji',
      en: 'Simulates 30% investment value drop'
    },
    icon: '📉',
    color: '#F44336',
    severity: 'critical',
    probability: 'low',
    parameters: {
      capitalReduction: 0.30,  // 30% loss
      recoveryYears: 5,
      volatilityIncrease: 2.0,  // Double volatility
    }
  },
  
  EXTENDED_UNEMPLOYMENT: {
    id: 'extended_unemployment',
    name: { pl: 'Długotrwałe bezrobocie', en: 'Extended unemployment' },
    description: { 
      pl: 'Utrata pracy na 18 miesięcy',
      en: 'Job loss for 18 months'
    },
    icon: '💼',
    color: '#FF9800',
    severity: 'high',
    probability: 'medium',
    parameters: {
      unemploymentMonths: 18,
      replacementIncome: 0.4,  // 40% of salary (unemployment benefits)
      contributionGap: 18,
    }
  },
  
  HEALTH_CRISIS: {
    id: 'health_crisis',
    name: { pl: 'Poważny kryzys zdrowotny', en: 'Major health crisis' },
    description: { 
      pl: 'Wysokie koszty medyczne + zmniejszona zdolność do pracy',
      en: 'High medical costs + reduced work capacity'
    },
    icon: '🏥',
    color: '#E91E63',
    severity: 'high',
    probability: 'medium',
    parameters: {
      medicalCosts: 50000,  // PLN one-time
      workCapacityReduction: 0.3,  // 30% less earnings
      durationYears: 3,
    }
  },
  
  INFLATION_SPIKE: {
    id: 'inflation_spike',
    name: { pl: 'Skok inflacji', en: 'Inflation spike' },
    description: { 
      pl: 'Inflacja 8% przez 5 lat',
      en: '8% inflation for 5 years'
    },
    icon: '📊',
    color: '#FF5722',
    severity: 'medium',
    probability: 'medium',
    parameters: {
      inflationRate: 8.0,  // 8% vs normal 2.5%
      durationYears: 5,
      wageGrowthLag: 0.6,  // Wages grow only 60% of inflation
    }
  },
  
  DIVORCE: {
    id: 'divorce',
    name: { pl: 'Rozwód', en: 'Divorce' },
    description: { 
      pl: 'Podział majątku + alimenty',
      en: 'Asset division + alimony payments'
    },
    icon: '💔',
    color: '#9C27B0',
    severity: 'high',
    probability: 'low',
    parameters: {
      assetSplit: 0.5,  // 50% asset division
      alimonyMonthly: 2000,  // PLN
      alimonyYears: 10,
    }
  },
  
  EARLY_RETIREMENT_FORCED: {
    id: 'early_retirement_forced',
    name: { pl: 'Wymuszona wcześniejsza emerytura', en: 'Forced early retirement' },
    description: { 
      pl: 'Emerytura 5 lat wcześniej niż planowano',
      en: 'Retirement 5 years earlier than planned'
    },
    icon: '⏰',
    color: '#3F51B5',
    severity: 'high',
    probability: 'medium',
    parameters: {
      yearsEarlier: 5,
      lastYearsSalary: 0.7,  // Lower salary before forced exit
    }
  },
  
  CURRENCY_CRISIS: {
    id: 'currency_crisis',
    name: { pl: 'Kryzys walutowy', en: 'Currency crisis' },
    description: { 
      pl: 'Gwałtowna dewaluacja PLN',
      en: 'Sudden PLN devaluation'
    },
    icon: '💱',
    color: '#607D8B',
    severity: 'medium',
    probability: 'low',
    parameters: {
      devaluationPercent: 25,  // 25% loss vs EUR
      importedGoodsShare: 0.4,  // 40% of expenses
      recoveryYears: 3,
    }
  },
  
  LONG_TERM_CARE: {
    id: 'long_term_care',
    name: { pl: 'Długoterminowa opieka', en: 'Long-term care' },
    description: { 
      pl: 'Koszty opieki długoterminowej w podeszłym wieku',
      en: 'Long-term care costs in old age'
    },
    icon: '🩺',
    color: '#795548',
    severity: 'medium',
    probability: 'high',
    parameters: {
      monthlyCost: 5000,  // PLN per month
      durationYears: 5,
      startAge: 80,
    }
  },
  
  HOUSING_MARKET_COLLAPSE: {
    id: 'housing_market_collapse',
    name: { pl: 'Krach na rynku nieruchomości', en: 'Housing market collapse' },
    description: { 
      pl: 'Spadek wartości nieruchomości o 40%',
      en: '40% property value decline'
    },
    icon: '🏠',
    color: '#8BC34A',
    severity: 'medium',
    probability: 'low',
    parameters: {
      propertyValueLoss: 0.40,
      recoveryYears: 8,
    }
  },
  
  PERFECT_STORM: {
    id: 'perfect_storm',
    name: { pl: 'Idealna burza', en: 'Perfect storm' },
    description: { 
      pl: 'Kombinacja wielu kryzysów jednocześnie',
      en: 'Multiple crises combined'
    },
    icon: '⛈️',
    color: '#000000',
    severity: 'catastrophic',
    probability: 'very_low',
    parameters: {
      marketCrash: 0.25,
      unemploymentMonths: 12,
      inflationSpike: 6.0,
      durationYears: 3,
    }
  }
};

// ============================================================================
// II. DIGITAL TWIN CREATOR
// ============================================================================

/**
 * Create a Digital Twin of user's retirement profile
 * Virtual replica for scenario testing
 * 
 * @param {Object} userProfile - User's financial profile
 * @returns {Object} Digital Twin instance
 */
export const createRetirementTwin = (userProfile) => {
  const {
    age,
    gender,
    grossSalary,
    startYear,
    endYear,
    retirementAge,
    zusAccountFunds,
    zusSubAccountFunds,
    expectedPension,
    careerBreaks = []
  } = userProfile;

  // Calculate baseline scenario
  const baselineSimulation = calculatePensionForecast({
    age,
    gender,
    grossSalary,
    startYear,
    endYear,
    retirementAge,
    zusAccountFunds,
    zusSubAccountFunds,
    birthYear: 2025 - age
  });

  // Run Monte Carlo for baseline
  const baselineMonteCarlo = runMonteCarloSimulation({
    currentAge: age,
    retirementAge,
    monthlyContribution: baselineSimulation.monthlyContribution,
    currentCapital: zusAccountFunds + zusSubAccountFunds,
    expectedReturn: 5.5,
    inflationRate: 2.5,
    volatility: 15,
    simulations: 5000
  });

  return {
    id: `twin_${Date.now()}`,
    created: new Date().toISOString(),
    userProfile,
    baseline: {
      simulation: baselineSimulation,
      monteCarlo: baselineMonteCarlo,
      expectedPension,
      healthScore: calculateHealthScore(baselineSimulation.actualPension, expectedPension)
    },
    shockTests: [],
    riskScore: calculateOverallRiskScore(baselineMonteCarlo),
    vulnerabilities: identifyVulnerabilities(userProfile, baselineSimulation)
  };
};

// ============================================================================
// III. SHOCK TESTING ENGINE
// ============================================================================

/**
 * Apply a shock scenario to Digital Twin
 * Test resilience and calculate impact
 * 
 * @param {Object} digitalTwin - Digital Twin instance
 * @param {string} shockId - Shock scenario ID
 * @returns {Object} Shock test results
 */
export const runShockTest = (digitalTwin, shockId) => {
  const shock = SHOCK_SCENARIOS[shockId];
  if (!shock) {
    throw new Error(`Unknown shock scenario: ${shockId}`);
  }

  const { userProfile, baseline } = digitalTwin;
  
  // Apply shock-specific modifications
  let modifiedProfile = { ...userProfile };
  let modifiedCapital = userProfile.zusAccountFunds + userProfile.zusSubAccountFunds;
  let modifiedSalary = userProfile.grossSalary;
  let modifiedRetirementAge = userProfile.retirementAge;

  switch (shock.id) {
    case 'MARKET_CRASH':
      modifiedCapital *= (1 - shock.parameters.capitalReduction);
      break;
      
    case 'EXTENDED_UNEMPLOYMENT':
      // Simulate gap in contributions
      modifiedCapital -= userProfile.grossSalary * 0.1952 * shock.parameters.unemploymentMonths;
      modifiedSalary *= shock.parameters.replacementIncome;
      break;
      
    case 'HEALTH_CRISIS':
      modifiedCapital -= shock.parameters.medicalCosts;
      modifiedSalary *= (1 - shock.parameters.workCapacityReduction);
      break;
      
    case 'INFLATION_SPIKE':
      // Real value erosion
      const inflationMultiplier = Math.pow(1 + shock.parameters.inflationRate / 100, shock.parameters.durationYears);
      modifiedCapital /= inflationMultiplier;
      break;
      
    case 'DIVORCE':
      modifiedCapital *= (1 - shock.parameters.assetSplit);
      modifiedSalary -= shock.parameters.alimonyMonthly;
      break;
      
    case 'EARLY_RETIREMENT_FORCED':
      modifiedRetirementAge -= shock.parameters.yearsEarlier;
      modifiedSalary *= shock.parameters.lastYearsSalary;
      break;
      
    case 'PERFECT_STORM':
      modifiedCapital *= (1 - shock.parameters.marketCrash);
      modifiedCapital -= userProfile.grossSalary * 0.1952 * shock.parameters.unemploymentMonths;
      const stormInflation = Math.pow(1 + shock.parameters.inflationSpike / 100, shock.parameters.durationYears);
      modifiedCapital /= stormInflation;
      break;
  }

  // Recalculate with shocked parameters
  const shockedSimulation = calculatePensionForecast({
    age: userProfile.age,
    gender: userProfile.gender,
    grossSalary: modifiedSalary,
    startYear: userProfile.startYear,
    endYear: userProfile.endYear,
    retirementAge: modifiedRetirementAge,
    zusAccountFunds: modifiedCapital * 0.6,
    zusSubAccountFunds: modifiedCapital * 0.4,
    birthYear: 2025 - userProfile.age
  });

  // Calculate impact
  const pensionLoss = baseline.simulation.actualPension - shockedSimulation.actualPension;
  const percentageLoss = (pensionLoss / baseline.simulation.actualPension) * 100;
  const lifetimeLoss = pensionLoss * 12 * 20; // 20 years retirement

  // Generate recovery strategies
  const recoveryStrategies = generateRecoveryStrategies(shock, pensionLoss, userProfile);

  return {
    shockId: shock.id,
    shockName: shock.name,
    shockDescription: shock.description,
    severity: shock.severity,
    timestamp: new Date().toISOString(),
    
    // Impact analysis
    impact: {
      monthlyPensionLoss: pensionLoss,
      percentageLoss,
      lifetimeLoss,
      newMonthlyPension: shockedSimulation.actualPension,
      baselineMonthlyPension: baseline.simulation.actualPension,
      
      // Risk metrics
      survivability: calculateSurvivability(shockedSimulation.actualPension, userProfile.expectedPension),
      resilience: 100 - percentageLoss,
      recoveryDifficulty: calculateRecoveryDifficulty(pensionLoss, userProfile)
    },
    
    // Detailed results
    shockedSimulation,
    modifiedParameters: {
      capital: modifiedCapital,
      salary: modifiedSalary,
      retirementAge: modifiedRetirementAge
    },
    
    // Mitigation
    recoveryStrategies,
    emergencyFundNeeded: calculateEmergencyFund(shock, userProfile),
    insuranceGaps: identifyInsuranceGaps(shock, userProfile)
  };
};

// ============================================================================
// IV. RECOVERY STRATEGY GENERATOR
// ============================================================================

/**
 * Generate personalized recovery strategies for shock scenarios
 */
const generateRecoveryStrategies = (shock, pensionLoss, userProfile) => {
  const strategies = [];
  
  // Strategy 1: Increase savings rate
  const monthlySavingsNeeded = (pensionLoss * 240) / ((userProfile.retirementAge - userProfile.age) * 12); // 240 months retirement
  strategies.push({
    id: 'increase_savings',
    name: { pl: 'Zwiększ oszczędności', en: 'Increase savings' },
    description: { 
      pl: `Oszczędzaj dodatkowe ${monthlySavingsNeeded.toFixed(0)} PLN miesięcznie`,
      en: `Save an additional ${monthlySavingsNeeded.toFixed(0)} PLN monthly`
    },
    effort: monthlySavingsNeeded > userProfile.grossSalary * 0.1 ? 'high' : 'medium',
    effectiveness: 'high',
    timeHorizon: 'long-term',
    icon: '💰'
  });
  
  // Strategy 2: Delay retirement
  const yearsToDelay = Math.ceil(pensionLoss / (userProfile.grossSalary * 0.1952 * 12));
  if (yearsToDelay <= 5) {
    strategies.push({
      id: 'delay_retirement',
      name: { pl: 'Opóźnij emeryturę', en: 'Delay retirement' },
      description: { 
        pl: `Pracuj ${yearsToDelay} dodatkowych lat`,
        en: `Work ${yearsToDelay} additional years`
      },
      effort: 'medium',
      effectiveness: 'very_high',
      timeHorizon: 'long-term',
      icon: '⏰'
    });
  }
  
  // Strategy 3: Diversify income sources
  strategies.push({
    id: 'diversify_income',
    name: { pl: 'Zdywersyfikuj źródła dochodu', en: 'Diversify income sources' },
    description: { 
      pl: 'Rozważ dodatkowe źródła dochodu (wynajem, inwestycje, praca dodatkowa)',
      en: 'Consider additional income sources (rental, investments, side job)'
    },
    effort: 'high',
    effectiveness: 'medium',
    timeHorizon: 'medium-term',
    icon: '💼'
  });
  
  // Strategy 4: Reduce expenses
  const expenseReduction = pensionLoss * 0.5; // Need to reduce by half of loss
  strategies.push({
    id: 'reduce_expenses',
    name: { pl: 'Zredukuj wydatki', en: 'Reduce expenses' },
    description: { 
      pl: `Obniż miesięczne wydatki o ${expenseReduction.toFixed(0)} PLN`,
      en: `Reduce monthly expenses by ${expenseReduction.toFixed(0)} PLN`
    },
    effort: 'medium',
    effectiveness: 'medium',
    timeHorizon: 'immediate',
    icon: '📉'
  });
  
  // Strategy 5: Insurance protection (if applicable)
  if (['HEALTH_CRISIS', 'LONG_TERM_CARE', 'DIVORCE'].includes(shock.id)) {
    strategies.push({
      id: 'insurance_protection',
      name: { pl: 'Ubezpieczenie ochronne', en: 'Protective insurance' },
      description: { 
        pl: 'Wykup odpowiednie ubezpieczenie, aby zabezpieczyć się przed przyszłymi szokam',
        en: 'Purchase appropriate insurance to protect against future shocks'
      },
      effort: 'low',
      effectiveness: 'high',
      timeHorizon: 'immediate',
      icon: '🛡️'
    });
  }
  
  return strategies.sort((a, b) => {
    const effectivenessScore = { 'very_high': 4, 'high': 3, 'medium': 2, 'low': 1 };
    return effectivenessScore[b.effectiveness] - effectivenessScore[a.effectiveness];
  });
};

// ============================================================================
// V. RISK SCORING & ANALYSIS
// ============================================================================

const calculateHealthScore = (actualPension, expectedPension) => {
  const ratio = actualPension / expectedPension;
  if (ratio >= 1.2) return 100;
  if (ratio >= 1.0) return 85;
  if (ratio >= 0.8) return 70;
  if (ratio >= 0.6) return 50;
  if (ratio >= 0.4) return 30;
  return 10;
};

const calculateOverallRiskScore = (monteCarlo) => {
  if (!monteCarlo || !monteCarlo.riskScore) return 50;
  return 100 - monteCarlo.riskScore; // Invert so lower risk = higher score
};

const identifyVulnerabilities = (userProfile, baselineSimulation) => {
  const vulnerabilities = [];
  
  // Age vulnerability
  if (userProfile.age > 50) {
    vulnerabilities.push({
      type: 'age',
      severity: 'medium',
      description: { 
        pl: 'Ograniczony czas na korektę strategii',
        en: 'Limited time to adjust strategy'
      }
    });
  }
  
  // Capital vulnerability
  const totalCapital = userProfile.zusAccountFunds + userProfile.zusSubAccountFunds;
  const yearsToRetirement = userProfile.retirementAge - userProfile.age;
  const requiredCapital = userProfile.expectedPension * 250; // 250 months
  if (totalCapital < requiredCapital * 0.3) {
    vulnerabilities.push({
      type: 'capital',
      severity: 'high',
      description: { 
        pl: 'Niski stan kapitału emerytalnego',
        en: 'Low retirement capital'
      }
    });
  }
  
  // Salary vulnerability
  if (userProfile.grossSalary < 5000) {
    vulnerabilities.push({
      type: 'income',
      severity: 'medium',
      description: { 
        pl: 'Niskie dochody ograniczają zdolność oszczędzania',
        en: 'Low income limits savings capacity'
      }
    });
  }
  
  return vulnerabilities;
};

const calculateSurvivability = (actualPension, expectedPension) => {
  const ratio = actualPension / expectedPension;
  return Math.min(100, Math.max(0, ratio * 100));
};

const calculateRecoveryDifficulty = (pensionLoss, userProfile) => {
  const yearsToRetirement = userProfile.retirementAge - userProfile.age;
  const monthlySavingsNeeded = (pensionLoss * 240) / (yearsToRetirement * 12);
  const savingsRatio = monthlySavingsNeeded / userProfile.grossSalary;
  
  if (savingsRatio > 0.3) return 'very_difficult';
  if (savingsRatio > 0.2) return 'difficult';
  if (savingsRatio > 0.1) return 'challenging';
  return 'manageable';
};

const calculateEmergencyFund = (shock, userProfile) => {
  const monthlyExpenses = userProfile.grossSalary * 0.7; // Estimate 70% of salary
  
  switch (shock.id) {
    case 'EXTENDED_UNEMPLOYMENT':
      return monthlyExpenses * shock.parameters.unemploymentMonths;
    case 'HEALTH_CRISIS':
      return shock.parameters.medicalCosts + (monthlyExpenses * 6);
    case 'MARKET_CRASH':
      return monthlyExpenses * 12; // 1 year buffer
    default:
      return monthlyExpenses * 6; // Standard 6-month emergency fund
  }
};

const identifyInsuranceGaps = (shock, userProfile) => {
  const gaps = [];
  
  if (shock.id === 'HEALTH_CRISIS') {
    gaps.push({
      type: 'health',
      description: { 
        pl: 'Ubezpieczenie zdrowotne z wysokimi limitami',
        en: 'Health insurance with high coverage limits'
      }
    });
  }
  
  if (shock.id === 'EXTENDED_UNEMPLOYMENT') {
    gaps.push({
      type: 'income_protection',
      description: { 
        pl: 'Ubezpieczenie ochrony dochodów',
        en: 'Income protection insurance'
      }
    });
  }
  
  if (shock.id === 'LONG_TERM_CARE') {
    gaps.push({
      type: 'long_term_care',
      description: { 
        pl: 'Ubezpieczenie opieki długoterminowej',
        en: 'Long-term care insurance'
      }
    });
  }
  
  return gaps;
};

// ============================================================================
// VI. BATCH SHOCK TESTING (STRESS TEST SUITE)
// ============================================================================

/**
 * Run multiple shock scenarios simultaneously
 * Comprehensive stress test
 */
export const runStressTestSuite = (digitalTwin, shockIds = null) => {
  const selectedShocks = shockIds || Object.keys(SHOCK_SCENARIOS);
  const results = [];
  
  for (const shockId of selectedShocks) {
    try {
      const shockResult = runShockTest(digitalTwin, shockId);
      results.push(shockResult);
    } catch (error) {
      console.error(`Failed to run shock test ${shockId}:`, error);
    }
  }
  
  // Sort by impact severity
  results.sort((a, b) => b.impact.percentageLoss - a.impact.percentageLoss);
  
  // Calculate aggregate metrics
  const worstCase = results[0];
  const averageImpact = results.reduce((sum, r) => sum + r.impact.percentageLoss, 0) / results.length;
  const highRiskScenarios = results.filter(r => r.impact.percentageLoss > 20);
  
  return {
    timestamp: new Date().toISOString(),
    scenariosTested: results.length,
    results,
    summary: {
      worstCase: {
        scenario: worstCase.shockName,
        impact: worstCase.impact.percentageLoss
      },
      averageImpact,
      highRiskCount: highRiskScenarios.length,
      overallResilience: 100 - averageImpact,
      recommendation: generateOverallRecommendation(results)
    }
  };
};

const generateOverallRecommendation = (results) => {
  const averageImpact = results.reduce((sum, r) => sum + r.impact.percentageLoss, 0) / results.length;
  
  if (averageImpact > 30) {
    return {
      severity: 'critical',
      message: {
        pl: 'Twój plan emerytalny jest wysoce narażony na szoki. Pilnie konieczne działania.',
        en: 'Your retirement plan is highly vulnerable to shocks. Urgent action required.'
      }
    };
  } else if (averageImpact > 20) {
    return {
      severity: 'high',
      message: {
        pl: 'Istotne ryzyko. Zalecamy zwiększenie oszczędności i dywersyfikację.',
        en: 'Significant risk. Recommend increasing savings and diversification.'
      }
    };
  } else if (averageImpact > 10) {
    return {
      severity: 'medium',
      message: {
        pl: 'Umiarkowane ryzyko. Rozważ dodatkowe zabezpieczenia.',
        en: 'Moderate risk. Consider additional safeguards.'
      }
    };
  } else {
    return {
      severity: 'low',
      message: {
        pl: 'Twój plan jest dobrze zabezpieczony przed większością szok',
        en: 'Your plan is well-protected against most shocks.'
      }
    };
  }
};

// ============================================================================
// VII. EXPORTS
// ============================================================================

export default {
  SHOCK_SCENARIOS,
  createRetirementTwin,
  runShockTest,
  runStressTestSuite
};

