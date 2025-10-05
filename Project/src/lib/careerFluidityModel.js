/**
 * CAREER FLUIDITY MICROSIMULATION MODEL
 * Implements principles from SSA's MINT model for Polish ZUS context
 * 
 * Models the exact financial cost of career breaks:
 * - Parental leave
 * - Unemployment periods
 * - Sabbaticals
 * - Education breaks
 * - Sick leave
 * 
 * @version 1.0.0 - HackYeah 2025
 */

// ============================================================================
// I. CAREER BREAK TYPES & IMPACT FACTORS
// ============================================================================

export const CAREER_BREAK_TYPES = {
  PARENTAL_LEAVE: {
    id: 'parental_leave',
    name: { pl: 'Urlop rodzicielski', en: 'Parental leave' },
    typicalDuration: 24, // months
    contributionRate: 0.0,  // No ZUS contributions during unpaid leave
    wageIndexation: 0.0,    // Zero earnings
    eligibleForNonContributory: true,  // Can count toward Kapitał Początkowy
    icon: '👶',
    color: '#FF6B9D'
  },
  UNEMPLOYMENT: {
    id: 'unemployment',
    name: { pl: 'Bezrobocie', en: 'Unemployment' },
    typicalDuration: 12, // months
    contributionRate: 0.0,  // No contributions from unemployment benefits
    wageIndexation: 0.3,    // 30% of previous wage (unemployment benefit)
    eligibleForNonContributory: false,
    icon: '💼',
    color: '#FF9800'
  },
  SABBATICAL: {
    id: 'sabbatical',
    name: { pl: 'Przerwa zawodowa', en: 'Sabbatical' },
    typicalDuration: 12, // months
    contributionRate: 0.0,  // No contributions
    wageIndexation: 0.0,    // Zero earnings
    eligibleForNonContributory: false,
    icon: '🌴',
    color: '#4CAF50'
  },
  EDUCATION: {
    id: 'education',
    name: { pl: 'Kształcenie', en: 'Education' },
    typicalDuration: 24, // months
    contributionRate: 0.0,  // No contributions
    wageIndexation: 0.0,    // Zero earnings
    eligibleForNonContributory: true,  // Can count (limited)
    icon: '🎓',
    color: '#2196F3'
  },
  SICK_LEAVE: {
    id: 'sick_leave',
    name: { pl: 'Długotrwałe zwolnienie', en: 'Extended sick leave' },
    typicalDuration: 6, // months
    contributionRate: 0.8,  // 80% contributions (from sick pay)
    wageIndexation: 0.8,    // 80% of wage
    eligibleForNonContributory: false,
    icon: '🏥',
    color: '#F44336'
  },
  SELF_EMPLOYMENT_GAP: {
    id: 'self_employment_gap',
    name: { pl: 'Działalność gospodarcza (niskie składki)', en: 'Self-employment (low contributions)' },
    typicalDuration: 36, // months
    contributionRate: 0.5,  // Often pay minimum (50% of employee rate)
    wageIndexation: 0.4,    // Lower declared income
    eligibleForNonContributory: false,
    icon: '🚀',
    color: '#9C27B0'
  }
};

// ============================================================================
// II. MICROSIMULATION: CAREER-AVERAGE EARNINGS CALCULATION
// ============================================================================

/**
 * Calculate 35-year career average earnings with breaks
 * Adapts SSA MINT model principles to Polish ZUS context
 * 
 * @param {Object} careerData - Full career history
 * @returns {Object} Career average analysis
 */
export const calculateCareerAverageWithBreaks = (careerData) => {
  const {
    startYear,
    endYear,
    baseGrossSalary,
    careerBreaks = [], // Array of break objects
    salaryGrowth = 1.03, // 3% annual growth
    inflationRate = 1.025 // 2.5% annual inflation
  } = careerData;

  const totalYears = endYear - startYear;
  const yearlyEarnings = [];
  
  // Generate year-by-year earnings profile
  for (let year = 0; year < totalYears; year++) {
    const currentYear = startYear + year;
    
    // Base salary with growth
    let yearSalary = baseGrossSalary * Math.pow(salaryGrowth, year);
    
    // Check if this year has a career break
    const activeBreak = careerBreaks.find(brk => 
      currentYear >= brk.startYear && currentYear < brk.startYear + Math.ceil(brk.durationMonths / 12)
    );
    
    if (activeBreak) {
      const breakType = CAREER_BREAK_TYPES[activeBreak.type] || CAREER_BREAK_TYPES.UNEMPLOYMENT;
      yearSalary *= breakType.wageIndexation; // Apply wage reduction
    }
    
    yearlyEarnings.push({
      year: currentYear,
      nominalEarnings: yearSalary,
      realEarnings: yearSalary / Math.pow(inflationRate, year),
      hasBreak: !!activeBreak,
      breakType: activeBreak?.type || null
    });
  }
  
  // Sort by earnings and take top 35 years (ZUS computation years)
  const top35Years = yearlyEarnings
    .sort((a, b) => b.realEarnings - a.realEarnings)
    .slice(0, Math.min(35, yearlyEarnings.length));
  
  const careerAverage = top35Years.reduce((sum, y) => sum + y.realEarnings, 0) / top35Years.length;
  
  // Calculate without breaks for comparison
  const yearlyEarningsNoBreaks = yearlyEarnings.map(y => ({
    ...y,
    realEarnings: y.hasBreak 
      ? baseGrossSalary * Math.pow(salaryGrowth, y.year - startYear) / Math.pow(inflationRate, y.year - startYear)
      : y.realEarnings
  }));
  
  const top35YearsNoBreaks = yearlyEarningsNoBreaks
    .sort((a, b) => b.realEarnings - a.realEarnings)
    .slice(0, Math.min(35, yearlyEarningsNoBreaks.length));
  
  const careerAverageNoBreaks = top35YearsNoBreaks.reduce((sum, y) => sum + y.realEarnings, 0) / top35YearsNoBreaks.length;
  
  const lifetimeLoss = (careerAverageNoBreaks - careerAverage) * 12 * 20; // 20 years of retirement
  const percentageLoss = ((careerAverageNoBreaks - careerAverage) / careerAverageNoBreaks) * 100;
  
  return {
    careerAverage,
    careerAverageNoBreaks,
    top35Years,
    totalYears: yearlyEarnings.length,
    yearsWithBreaks: yearlyEarnings.filter(y => y.hasBreak).length,
    lifetimeLoss,
    percentageLoss,
    monthlyCostPerBreakYear: lifetimeLoss / (yearlyEarnings.filter(y => y.hasBreak).length || 1) / 12,
    yearlyEarnings
  };
};

// ============================================================================
// III. CAREER BREAK IMPACT QUANTIFIER
// ============================================================================

/**
 * Calculate exact financial cost of a specific career break
 * 
 * @param {Object} breakScenario - Career break details
 * @param {Object} baselineCareer - Career without break
 * @returns {Object} Detailed impact analysis
 */
export const quantifyCareerBreakImpact = (breakScenario, baselineCareer) => {
  const { breakType, durationMonths, startYear } = breakScenario;
  const breakTypeData = CAREER_BREAK_TYPES[breakType];
  
  // Career with break
  const careerWithBreak = calculateCareerAverageWithBreaks({
    ...baselineCareer,
    careerBreaks: [{
      type: breakType,
      startYear,
      durationMonths
    }]
  });
  
  // Career without break
  const careerWithoutBreak = calculateCareerAverageWithBreaks({
    ...baselineCareer,
    careerBreaks: []
  });
  
  const monthlyPensionLoss = (careerWithoutBreak.careerAverage - careerWithBreak.careerAverage) * 0.01; // Simplified
  const lifetimePensionLoss = monthlyPensionLoss * 12 * 20; // 20 years retirement
  
  return {
    breakType: breakTypeData,
    durationMonths,
    durationYears: (durationMonths / 12).toFixed(1),
    
    // Financial impact
    monthlyPensionLoss,
    annualPensionLoss: monthlyPensionLoss * 12,
    lifetimePensionLoss,
    
    // Career average impact
    careerAverageBefore: careerWithoutBreak.careerAverage,
    careerAverageAfter: careerWithBreak.careerAverage,
    careerAverageReduction: careerWithoutBreak.careerAverage - careerWithBreak.careerAverage,
    percentageReduction: ((careerWithoutBreak.careerAverage - careerWithBreak.careerAverage) / careerWithoutBreak.careerAverage) * 100,
    
    // Context
    equivalentFullYearsLost: (lifetimePensionLoss / (baselineCareer.baseGrossSalary * 12)).toFixed(1),
    recoveryYears: Math.ceil(lifetimePensionLoss / (baselineCareer.baseGrossSalary * 12 * 0.2)), // 20% extra savings needed
    
    // Mitigation strategies
    mitigationOptions: generateMitigationStrategies(monthlyPensionLoss, durationMonths, breakTypeData)
  };
};

// ============================================================================
// IV. MITIGATION STRATEGY GENERATOR
// ============================================================================

/**
 * Generate personalized strategies to offset career break impact
 */
const generateMitigationStrategies = (monthlyLoss, durationMonths, breakType) => {
  const strategies = [];
  
  // Strategy 1: Delayed retirement
  const delayYears = Math.ceil(monthlyLoss / 100); // Rough estimate
  strategies.push({
    id: 'delay_retirement',
    name: { pl: 'Opóźnij emeryturę', en: 'Delay retirement' },
    description: { 
      pl: `Pracuj ${delayYears} dodatkowych lat, aby odzyskać straty`,
      en: `Work ${delayYears} additional years to recover losses`
    },
    effort: delayYears > 2 ? 'high' : 'medium',
    effectiveness: 'high',
    icon: '⏰'
  });
  
  // Strategy 2: Increased savings
  const monthlySavings = monthlyLoss * 1.5; // Need to save 50% more to compensate
  strategies.push({
    id: 'increase_savings',
    name: { pl: 'Zwiększ oszczędności', en: 'Increase savings' },
    description: { 
      pl: `Oszczędzaj dodatkowe ${monthlySavings.toFixed(0)} PLN miesięcznie`,
      en: `Save an additional ${monthlySavings.toFixed(0)} PLN monthly`
    },
    effort: 'medium',
    effectiveness: 'high',
    icon: '💰'
  });
  
  // Strategy 3: Part-time work during break
  if (breakType.wageIndexation === 0) {
    strategies.push({
      id: 'part_time_work',
      name: { pl: 'Praca w niepełnym wymiarze', en: 'Part-time work' },
      description: { 
        pl: `Pracuj w niepełnym wymiarze podczas przerwy, aby utrzymać składki`,
        en: `Work part-time during break to maintain contributions`
      },
      effort: 'high',
      effectiveness: 'medium',
      icon: '⏱️'
    });
  }
  
  // Strategy 4: Voluntary contributions
  strategies.push({
    id: 'voluntary_contributions',
    name: { pl: 'Dobrowolne składki ZUS', en: 'Voluntary ZUS contributions' },
    description: { 
      pl: `Opłacaj dobrowolne składki ZUS podczas przerwy`,
      en: `Pay voluntary ZUS contributions during break`
    },
    effort: 'medium',
    effectiveness: 'high',
    icon: '📝'
  });
  
  return strategies;
};

// ============================================================================
// V. COMMON CAREER BREAK SCENARIOS (PRESETS)
// ============================================================================

export const COMMON_SCENARIOS = {
  TWO_CHILD_FAMILY: {
    id: 'two_child_family',
    name: { pl: 'Rodzina z dwójką dzieci', en: 'Two-child family' },
    description: { pl: '2 urlopy rodzicielskie (po 2 lata)', en: '2 parental leaves (2 years each)' },
    breaks: [
      { type: 'PARENTAL_LEAVE', durationMonths: 24, startYearOffset: 5 },
      { type: 'PARENTAL_LEAVE', durationMonths: 24, startYearOffset: 8 }
    ],
    icon: '👨‍👩‍👧‍👦'
  },
  MID_CAREER_SABBATICAL: {
    id: 'mid_career_sabbatical',
    name: { pl: 'Przerwa w połowie kariery', en: 'Mid-career sabbatical' },
    description: { pl: 'Rok przerwy na rozwój osobisty', en: '1-year break for personal development' },
    breaks: [
      { type: 'SABBATICAL', durationMonths: 12, startYearOffset: 15 }
    ],
    icon: '🧘'
  },
  EXTENDED_UNEMPLOYMENT: {
    id: 'extended_unemployment',
    name: { pl: 'Długotrwałe bezrobocie', en: 'Extended unemployment' },
    description: { pl: 'Rok bezrobocia podczas kryzysu', en: '1 year unemployment during crisis' },
    breaks: [
      { type: 'UNEMPLOYMENT', durationMonths: 12, startYearOffset: 10 }
    ],
    icon: '📉'
  },
  GRADUATE_SCHOOL: {
    id: 'graduate_school',
    name: { pl: 'Studia podyplomowe', en: 'Graduate school' },
    description: { pl: '2 lata studiów podyplomowych', en: '2 years of graduate education' },
    breaks: [
      { type: 'EDUCATION', durationMonths: 24, startYearOffset: 3 }
    ],
    icon: '🎓'
  },
  HEALTH_CRISIS: {
    id: 'health_crisis',
    name: { pl: 'Kryzys zdrowotny', en: 'Health crisis' },
    description: { pl: '6 miesięcy długotrwałego zwolnienia', en: '6 months extended sick leave' },
    breaks: [
      { type: 'SICK_LEAVE', durationMonths: 6, startYearOffset: 20 }
    ],
    icon: '🏥'
  },
  ENTREPRENEUR_JOURNEY: {
    id: 'entrepreneur_journey',
    name: { pl: 'Droga przedsiębiorcy', en: 'Entrepreneur journey' },
    description: { pl: '3 lata działalności z niskimi składkami', en: '3 years self-employment with low contributions' },
    breaks: [
      { type: 'SELF_EMPLOYMENT_GAP', durationMonths: 36, startYearOffset: 12 }
    ],
    icon: '🚀'
  }
};

// ============================================================================
// VI. EXPORTS
// ============================================================================

export default {
  CAREER_BREAK_TYPES,
  calculateCareerAverageWithBreaks,
  quantifyCareerBreakImpact,
  COMMON_SCENARIOS
};

