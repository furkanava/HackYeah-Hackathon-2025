/**
 * SMRT NUDGE SYSTEM - SAVE MORE TOMORROW IMPLEMENTATION
 * Behavioral Economics: Dynamic Default Nudges
 * 
 * Based on Richard Thaler's "Save More Tomorrow" (SMRT) principle:
 * - Small, automatic contribution increases
 * - Opt-out rather than opt-in (default effect)
 * - Annual increments tied to salary growth
 * - Loss aversion framing
 * 
 * @version 1.0.0 - HackYeah 2025
 */

// ============================================================================
// I. SMRT NUDGE TYPES
// ============================================================================

export const NUDGE_TYPES = {
  IMMEDIATE_ACTION: {
    id: 'immediate_action',
    urgency: 'high',
    trigger: 'pension_gap',
    timeframe: 'now',
    icon: '🚨'
  },
  GENTLE_REMINDER: {
    id: 'gentle_reminder',
    urgency: 'low',
    trigger: 'time_based',
    timeframe: 'this_month',
    icon: '💡'
  },
  SOCIAL_PROOF: {
    id: 'social_proof',
    urgency: 'medium',
    trigger: 'peer_comparison',
    timeframe: 'consider',
    icon: '👥'
  },
  LOSS_AVERSION: {
    id: 'loss_aversion',
    urgency: 'high',
    trigger: 'opportunity_cost',
    timeframe: 'urgent',
    icon: '⚠️'
  },
  COMMITMENT_DEVICE: {
    id: 'commitment_device',
    urgency: 'medium',
    trigger: 'self_control',
    timeframe: 'schedule',
    icon: '📅'
  },
  POSITIVE_REINFORCEMENT: {
    id: 'positive_reinforcement',
    urgency: 'low',
    trigger: 'achievement',
    timeframe: 'celebrate',
    icon: '🎉'
  }
};

// ============================================================================
// II. SMRT CONTRIBUTION SCHEDULE GENERATOR
// ============================================================================

/**
 * Generate Save More Tomorrow automatic increase schedule
 * 
 * Key principle: Small increases (0.5-1% annually) feel painless
 * Tied to salary increases to avoid feeling like a loss
 * 
 * @param {Object} userProfile - User financial profile
 * @returns {Object} SMRT schedule with annual increases
 */
export const generateSMRTSchedule = (userProfile) => {
  const {
    age,
    retirementAge,
    grossSalary,
    currentSavingsRate = 0,  // Current % of salary saved
    targetSavingsRate = 15,  // Recommended 15% for retirement
    salaryGrowthRate = 3     // Expected 3% annual salary growth
  } = userProfile;

  const yearsToRetirement = retirementAge - age;
  const savingsGapPercent = targetSavingsRate - currentSavingsRate;
  
  // Calculate annual increase needed
  const annualIncrease = Math.min(
    1.0,  // Max 1% per year (SMRT principle: small is better)
    Math.max(0.5, savingsGapPercent / yearsToRetirement)  // Min 0.5%
  );

  const schedule = [];
  let currentRate = currentSavingsRate;
  let currentSalary = grossSalary;

  for (let year = 0; year < yearsToRetirement && currentRate < targetSavingsRate; year++) {
    const nextRate = Math.min(targetSavingsRate, currentRate + annualIncrease);
    const nextSalary = currentSalary * (1 + salaryGrowthRate / 100);
    
    const monthlySavingsOld = (currentSalary * currentRate) / 100;
    const monthlySavingsNew = (nextSalary * nextRate) / 100;
    const monthlyIncrease = monthlySavingsNew - monthlySavingsOld;

    schedule.push({
      year: year + 1,
      age: age + year + 1,
      savingsRate: nextRate.toFixed(2),
      expectedSalary: Math.round(nextSalary),
      monthlySavings: Math.round(monthlySavingsNew),
      monthlyIncrease: Math.round(monthlyIncrease),
      annualImpact: Math.round(monthlyIncrease * 12),
      cumulativeRate: nextRate.toFixed(2)
    });

    currentRate = nextRate;
    currentSalary = nextSalary;
  }

  const totalLifetimeIncrease = schedule.reduce((sum, s) => sum + s.annualImpact, 0);
  const finalPensionBoost = calculatePensionBoost(totalLifetimeIncrease, yearsToRetirement);

  return {
    currentSavingsRate,
    targetSavingsRate,
    annualIncrease,
    schedule,
    summary: {
      yearsToTarget: schedule.length,
      totalLifetimeIncrease,
      finalPensionBoost,
      effortLevel: annualIncrease < 0.75 ? 'low' : annualIncrease < 1.5 ? 'medium' : 'high',
      message: generateSMRTMessage(schedule, userProfile)
    }
  };
};

// ============================================================================
// III. DYNAMIC DEFAULT NUDGE GENERATOR
// ============================================================================

/**
 * Generate personalized nudges based on user behavior and context
 * Implements behavioral economics principles:
 * - Default effect (opt-out > opt-in)
 * - Loss aversion (frame as losses avoided)
 * - Social proof (peer comparisons)
 * - Commitment devices (pre-commit to actions)
 * 
 * @param {Object} userProfile - User profile
 * @param {Object} pensionResults - Current pension forecast
 * @returns {Array} Prioritized nudges
 */
export const generateDynamicNudges = (userProfile, pensionResults) => {
  const nudges = [];
  
  const {
    age,
    retirementAge,
    grossSalary,
    expectedPension,
    zusAccountFunds,
    lastVisit = null
  } = userProfile;

  const {
    actualPension = 0,
    healthScore = 50
  } = pensionResults;

  const pensionGap = expectedPension - actualPension;
  const gapPercent = (pensionGap / expectedPension) * 100;

  // ========== 1. PENSION GAP NUDGES (Loss Aversion) ==========
  
  if (gapPercent > 30) {
    // Critical gap - immediate action needed
    nudges.push({
      type: NUDGE_TYPES.IMMEDIATE_ACTION,
      title: {
        pl: 'Uwaga! Poważna luka emerytalna',
        en: 'Warning! Serious Pension Gap'
      },
      message: {
        pl: `Tracisz ${Math.round(pensionGap)} PLN miesięcznie! To ${Math.round(pensionGap * 12 * 20 / 1000)}K PLN w ciągu emerytury.`,
        en: `You're losing ${Math.round(pensionGap)} PLN monthly! That's ${Math.round(pensionGap * 12 * 20 / 1000)}K PLN over retirement.`
      },
      action: {
        pl: 'Rozpocznij automatyczne oszczędzanie już dziś',
        en: 'Start automatic savings today'
      },
      impact: 'critical',
      behavior: 'loss_aversion',
      defaultOption: {
        pl: 'Zapisz mnie na automatyczne zwiększenie składek o 1% rocznie',
        en: 'Enroll me in automatic 1% annual contribution increase'
      }
    });
  } else if (gapPercent > 15) {
    // Moderate gap - SMRT enrollment
    const smrt = generateSMRTSchedule({ ...userProfile, currentSavingsRate: 5, targetSavingsRate: 15 });
    nudges.push({
      type: NUDGE_TYPES.COMMITMENT_DEVICE,
      title: {
        pl: 'Zaoszczędź więcej jutro',
        en: 'Save More Tomorrow'
      },
      message: {
        pl: `Zwiększaj oszczędności o ${smrt.annualIncrease.toFixed(1)}% rocznie. Osiągniesz cel w ${smrt.summary.yearsToTarget} lat bez wysiłku.`,
        en: `Increase savings by ${smrt.annualIncrease.toFixed(1)}% annually. Reach your goal in ${smrt.summary.yearsToTarget} years effortlessly.`
      },
      action: {
        pl: 'Ustaw automatyczne zwiększenie',
        en: 'Set up automatic increases'
      },
      impact: 'high',
      behavior: 'commitment_device',
      defaultOption: {
        pl: `Tak, automatycznie zwiększaj moje składki o ${smrt.annualIncrease.toFixed(1)}% każdego roku`,
        en: `Yes, automatically increase my contributions by ${smrt.annualIncrease.toFixed(1)}% each year`
      },
      schedule: smrt.schedule.slice(0, 3) // Show first 3 years
    });
  }

  // ========== 2. SOCIAL PROOF NUDGES ==========
  
  const peerSavingsRate = calculatePeerSavingsRate(age, grossSalary);
  const userSavingsRate = ((zusAccountFunds / (grossSalary * 12 * (age - 25))) * 100) || 0;
  
  if (userSavingsRate < peerSavingsRate) {
    nudges.push({
      type: NUDGE_TYPES.SOCIAL_PROOF,
      title: {
        pl: 'Inni oszczędzają więcej',
        en: 'Others are saving more'
      },
      message: {
        pl: `Osoby w Twoim wieku i z podobnym dochodem oszczędzają średnio ${peerSavingsRate.toFixed(1)}% (Ty: ${userSavingsRate.toFixed(1)}%).`,
        en: `People your age with similar income save ${peerSavingsRate.toFixed(1)}% on average (You: ${userSavingsRate.toFixed(1)}%).`
      },
      action: {
        pl: 'Dostosuj swoje oszczędności',
        en: 'Adjust your savings'
      },
      impact: 'medium',
      behavior: 'social_proof',
      peerComparison: {
        userRate: userSavingsRate.toFixed(1),
        peerRate: peerSavingsRate.toFixed(1),
        gap: (peerSavingsRate - userSavingsRate).toFixed(1)
      }
    });
  }

  // ========== 3. TIME-BASED NUDGES (Gentle Reminders) ==========
  
  if (lastVisit && daysSinceLastVisit(lastVisit) > 30) {
    nudges.push({
      type: NUDGE_TYPES.GENTLE_REMINDER,
      title: {
        pl: 'Czas na przegląd!',
        en: 'Time for a review!'
      },
      message: {
        pl: `Nie byłeś tu ${daysSinceLastVisit(lastVisit)} dni. Twoja sytuacja mogła się zmienić. Sprawdź swój plan emerytalny.`,
        en: `You haven't been here for ${daysSinceLastVisit(lastVisit)} days. Your situation may have changed. Review your retirement plan.`
      },
      action: {
        pl: 'Zaktualizuj mój profil',
        en: 'Update my profile'
      },
      impact: 'low',
      behavior: 'reminder'
    });
  }

  // ========== 4. ACHIEVEMENT NUDGES (Positive Reinforcement) ==========
  
  if (healthScore > 75) {
    nudges.push({
      type: NUDGE_TYPES.POSITIVE_REINFORCEMENT,
      title: {
        pl: 'Świetna robota!',
        en: 'Great job!'
      },
      message: {
        pl: `Twój wskaźnik zdrowia emerytalnego wynosi ${healthScore}/100. Jesteś na dobrej drodze do bezpiecznej emerytury!`,
        en: `Your retirement health score is ${healthScore}/100. You're on track for a secure retirement!`
      },
      action: {
        pl: 'Udostępnij swój sukces',
        en: 'Share your success'
      },
      impact: 'positive',
      behavior: 'positive_reinforcement'
    });
  }

  // ========== 5. OPPORTUNITY COST NUDGES ==========
  
  const dailyCost = (pensionGap / 30).toFixed(0);
  const coffeeCost = 12; // PLN
  
  if (dailyCost > 0 && dailyCost < coffeeCost * 3) {
    nudges.push({
      type: NUDGE_TYPES.LOSS_AVERSION,
      title: {
        pl: 'Mniej niż kawa',
        en: 'Less than a coffee'
      },
      message: {
        pl: `Możesz zamknąć lukę emerytalną za tylko ${dailyCost} PLN dziennie - mniej niż kawa w kawiarni!`,
        en: `You can close your pension gap for just ${dailyCost} PLN per day - less than a coffee!`
      },
      action: {
        pl: 'Zapisz się na automatyczne oszczędzanie',
        en: 'Enroll in automatic savings'
      },
      impact: 'medium',
      behavior: 'mental_accounting',
      comparisonItems: [
        { name: { pl: 'Kawa', en: 'Coffee' }, cost: coffeeCost },
        { name: { pl: 'Obiad', en: 'Lunch' }, cost: 25 },
        { name: { pl: 'Netflix', en: 'Netflix' }, cost: 30 }
      ]
    });
  }

  // Sort by urgency and impact
  return nudges.sort((a, b) => {
    const urgencyOrder = { high: 3, medium: 2, low: 1 };
    return urgencyOrder[b.type.urgency] - urgencyOrder[a.type.urgency];
  });
};

// ============================================================================
// IV. PROGRESS SIMPLIFICATION (Keep It Simple, Easy)
// ============================================================================

/**
 * Simplify complex ZUS metrics into visual progress indicators
 * Transforms regulatory complexity into user-friendly metrics
 * 
 * @param {Object} pensionResults - Detailed pension calculation
 * @returns {Object} Simplified visual metrics
 */
export const simplifyZUSComplexity = (pensionResults) => {
  const {
    totalCapital = 0,
    kapitalPoczatkowy = 0,
    yearsWorked = 0,
    lifeExpectancyMonths = 250,
    actualPension = 0,
    minimumPension = 1780.96
  } = pensionResults;

  // Progress bars (0-100%)
  const metrics = {
    capitalProgress: {
      label: { pl: 'Kapitał emerytalny', en: 'Retirement capital' },
      value: totalCapital,
      target: actualPension * lifeExpectancyMonths,
      percent: Math.min(100, (totalCapital / (actualPension * lifeExpectancyMonths)) * 100),
      icon: '💰',
      color: 'blue'
    },
    
    yearsProgress: {
      label: { pl: 'Lata składkowe', en: 'Contribution years' },
      value: yearsWorked,
      target: 35,
      percent: Math.min(100, (yearsWorked / 35) * 100),
      icon: '📅',
      color: 'green'
    },
    
    pensionAdequacy: {
      label: { pl: 'Adekwatność emerytury', en: 'Pension adequacy' },
      value: actualPension,
      target: Math.max(minimumPension * 2, 5000),
      percent: Math.min(100, (actualPension / Math.max(minimumPension * 2, 5000)) * 100),
      icon: '🎯',
      color: actualPension > 5000 ? 'green' : actualPension > 3500 ? 'yellow' : 'red'
    },
    
    initialCapitalStatus: {
      label: { pl: 'Kapitał Początkowy (1999)', en: 'Initial Capital (1999)' },
      value: kapitalPoczatkowy,
      status: kapitalPoczatkowy > 0 ? 'completed' : 'not_applicable',
      icon: kapitalPoczatkowy > 0 ? '✅' : 'ℹ️',
      message: {
        pl: kapitalPoczatkowy > 0 ? 'Uwzględniono' : 'Nie dotyczy (praca po 1999)',
        en: kapitalPoczatkowy > 0 ? 'Included' : 'Not applicable (work after 1999)'
      }
    }
  };

  return {
    metrics,
    overallScore: Object.values(metrics)
      .filter(m => m.percent !== undefined)
      .reduce((sum, m) => sum + m.percent, 0) / 3,
    visualComplexity: 'simplified'
  };
};

// ============================================================================
// V. HELPER FUNCTIONS
// ============================================================================

const calculatePensionBoost = (totalIncrease, yearsToRetirement) => {
  // Simplified: each PLN saved → ~0.8 PLN monthly pension (assuming 250 months)
  return (totalIncrease / 250).toFixed(0);
};

const generateSMRTMessage = (schedule, userProfile) => {
  const firstYear = schedule[0];
  const lastYear = schedule[schedule.length - 1];
  
  return {
    pl: `Rozpocznij od ${Math.round(firstYear.monthlyIncrease)} PLN/miesiąc w pierwszym roku. W ${schedule.length} lat osiągniesz ${lastYear.savingsRate}% oszczędności bez wysiłku.`,
    en: `Start with ${Math.round(firstYear.monthlyIncrease)} PLN/month in the first year. In ${schedule.length} years, reach ${lastYear.savingsRate}% savings effortlessly.`
  };
};

const calculatePeerSavingsRate = (age, grossSalary) => {
  // Simplified peer comparison based on age and income
  let baseRate = 10; // 10% baseline
  
  // Older people save more
  if (age > 40) baseRate += 3;
  if (age > 50) baseRate += 3;
  
  // Higher earners save more
  if (grossSalary > 10000) baseRate += 2;
  if (grossSalary > 20000) baseRate += 3;
  
  return Math.min(25, baseRate); // Cap at 25%
};

const daysSinceLastVisit = (lastVisit) => {
  const now = new Date();
  const last = new Date(lastVisit);
  return Math.floor((now - last) / (1000 * 60 * 60 * 24));
};

// ============================================================================
// VI. EXPORTS
// ============================================================================

export default {
  NUDGE_TYPES,
  generateSMRTSchedule,
  generateDynamicNudges,
  simplifyZUSComplexity
};

