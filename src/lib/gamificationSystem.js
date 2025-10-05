/**
 * GAMIFICATION SYSTEM - MASTERY & PROGRESS TRACKING
 * Long-term engagement through game mechanics
 * 
 * Features:
 * - Financial Independence (FI) Score
 * - ZUS Max-Out Status
 * - 35-Year Milestone Tracking
 * - Achievement Badges
 * - Contribution Streaks
 * - Season Updates (annual ZUS statement)
 * 
 * @version 1.0.0 - HackYeah 2025
 */

// ============================================================================
// I. BADGE SYSTEM
// ============================================================================

export const BADGE_CATEGORIES = {
  MASTERY: 'mastery',
  COMMITMENT: 'commitment',
  MILESTONE: 'milestone',
  RISK_MANAGEMENT: 'risk_management',
  SOCIAL: 'social'
};

export const BADGES = {
  // ========== MASTERY BADGES ==========
  
  INITIAL_CAPITAL_MASTER: {
    id: 'initial_capital_master',
    category: BADGE_CATEGORIES.MASTERY,
    name: { pl: 'Mistrz Kapitału Początkowego', en: 'Initial Capital Master' },
    description: { 
      pl: 'Obliczyłeś swój Kapitał Początkowy (pre-1999)',
      en: 'Calculated your Initial Capital (pre-1999)'
    },
    icon: '🏛️',
    rarity: 'epic',
    condition: (userProfile) => userProfile.yearsBefore1999 > 0,
    points: 100
  },
  
  MONTE_CARLO_ANALYST: {
    id: 'monte_carlo_analyst',
    category: BADGE_CATEGORIES.MASTERY,
    name: { pl: 'Analityk Monte Carlo', en: 'Monte Carlo Analyst' },
    description: { 
      pl: 'Uruchomiłeś symulację Monte Carlo (5,000 scenariuszy)',
      en: 'Ran Monte Carlo simulation (5,000 scenarios)'
    },
    icon: '🎲',
    rarity: 'rare',
    condition: (userProfile) => userProfile.hasRunMonteCarlo === true,
    points: 50
  },
  
  CAREER_STRATEGIST: {
    id: 'career_strategist',
    category: BADGE_CATEGORIES.MASTERY,
    name: { pl: 'Strateg Kariery', en: 'Career Strategist' },
    description: { 
      pl: 'Przeanalizowałeś wpływ przerw w karierze',
      en: 'Analyzed career break impacts'
    },
    icon: '📊',
    rarity: 'rare',
    condition: (userProfile) => userProfile.hasAnalyzedCareerBreaks === true,
    points: 50
  },
  
  SHOCK_SURVIVOR: {
    id: 'shock_survivor',
    category: BADGE_CATEGORIES.RISK_MANAGEMENT,
    name: { pl: 'Przetrwał Szok', en: 'Shock Survivor' },
    description: { 
      pl: 'Przetestowałeś scenariusz szoków',
      en: 'Tested a shock scenario'
    },
    icon: '🛡️',
    rarity: 'uncommon',
    condition: (userProfile) => userProfile.shockTestsRun > 0,
    points: 30
  },
  
  STRESS_TEST_CHAMPION: {
    id: 'stress_test_champion',
    category: BADGE_CATEGORIES.RISK_MANAGEMENT,
    name: { pl: 'Mistrz Testów Warunków Skrajnych', en: 'Stress Test Champion' },
    description: { 
      pl: 'Uruchomiłeś pełny pakiet testów warunków skrajnych (10 scenariuszy)',
      en: 'Ran full stress test suite (10 scenarios)'
    },
    icon: '⛈️',
    rarity: 'legendary',
    condition: (userProfile) => userProfile.stressTestsCompleted >= 1,
    points: 200
  },
  
  // ========== MILESTONE BADGES ==========
  
  FIRST_MILLION: {
    id: 'first_million',
    category: BADGE_CATEGORIES.MILESTONE,
    name: { pl: 'Pierwszy Milion', en: 'First Million' },
    description: { 
      pl: 'Osiągnąłeś 1,000,000 PLN kapitału emerytalnego',
      en: 'Reached 1,000,000 PLN retirement capital'
    },
    icon: '💎',
    rarity: 'legendary',
    condition: (userProfile) => userProfile.totalCapital >= 1000000,
    points: 500
  },
  
  ZUS_MAXOUT: {
    id: 'zus_maxout',
    category: BADGE_CATEGORIES.MILESTONE,
    name: { pl: 'ZUS Max-Out', en: 'ZUS Max-Out' },
    description: { 
      pl: 'Osiągnąłeś limit składek ZUS (260,190 PLN/rok)',
      en: 'Hit ZUS contribution cap (260,190 PLN/year)'
    },
    icon: '🏆',
    rarity: 'epic',
    condition: (userProfile) => userProfile.grossSalary * 12 >= 260190,
    points: 150
  },
  
  THIRTYFIVE_YEARS: {
    id: 'thirtyfive_years',
    category: BADGE_CATEGORIES.MILESTONE,
    name: { pl: '35 Lat Składkowych', en: '35 Contribution Years' },
    description: { 
      pl: 'Ukończyłeś 35 lat składkowych',
      en: 'Completed 35 contribution years'
    },
    icon: '🎯',
    rarity: 'epic',
    condition: (userProfile) => userProfile.yearsWorked >= 35,
    points: 200
  },
  
  EARLY_STARTER: {
    id: 'early_starter',
    category: BADGE_CATEGORIES.MILESTONE,
    name: { pl: 'Wczesny Start', en: 'Early Starter' },
    description: { 
      pl: 'Rozpocząłeś planowanie przed 30 rokiem życia',
      en: 'Started planning before age 30'
    },
    icon: '🌱',
    rarity: 'rare',
    condition: (userProfile) => userProfile.age < 30,
    points: 50
  },
  
  // ========== COMMITMENT BADGES ==========
  
  STREAK_30: {
    id: 'streak_30',
    category: BADGE_CATEGORIES.COMMITMENT,
    name: { pl: '30-Dniowa Passa', en: '30-Day Streak' },
    description: { 
      pl: 'Logowałeś się przez 30 dni z rzędu',
      en: 'Logged in for 30 consecutive days'
    },
    icon: '🔥',
    rarity: 'uncommon',
    condition: (userProfile) => userProfile.loginStreak >= 30,
    points: 50
  },
  
  ANNUAL_UPDATE: {
    id: 'annual_update',
    category: BADGE_CATEGORIES.COMMITMENT,
    name: { pl: 'Aktualizacja Roczna', en: 'Annual Update' },
    description: { 
      pl: 'Zaktualizowałeś profil z rocznym zestawieniem ZUS',
      en: 'Updated profile with annual ZUS statement'
    },
    icon: '📈',
    rarity: 'uncommon',
    condition: (userProfile) => userProfile.annualUpdatesCount > 0,
    points: 30
  },
  
  SMRT_ENROLLED: {
    id: 'smrt_enrolled',
    category: BADGE_CATEGORIES.COMMITMENT,
    name: { pl: 'Zapisany na SMRT', en: 'SMRT Enrolled' },
    description: { 
      pl: 'Zobowiązałeś się do automatycznych wzrostów składek',
      en: 'Committed to automatic contribution increases'
    },
    icon: '🤝',
    rarity: 'rare',
    condition: (userProfile) => userProfile.smrtEnrolled === true,
    points: 100
  },
  
  // ========== SOCIAL BADGES ==========
  
  FIRST_SHARE: {
    id: 'first_share',
    category: BADGE_CATEGORIES.SOCIAL,
    name: { pl: 'Pierwsze Udostępnienie', en: 'First Share' },
    description: { 
      pl: 'Udostępniłeś swoje wyniki (anonimowo)',
      en: 'Shared your results (anonymously)'
    },
    icon: '📢',
    rarity: 'common',
    condition: (userProfile) => userProfile.hasShared === true,
    points: 10
  },
  
  PEER_COMPARISON: {
    id: 'peer_comparison',
    category: BADGE_CATEGORIES.SOCIAL,
    name: { pl: 'Porównanie z Rówieśnikami', en: 'Peer Comparison' },
    description: { 
      pl: 'Porównałeś swoje wyniki z innymi użytkownikami',
      en: 'Compared results with other users'
    },
    icon: '👥',
    rarity: 'common',
    condition: (userProfile) => userProfile.hasPeerComparison === true,
    points: 20
  }
};

// ============================================================================
// II. FINANCIAL INDEPENDENCE (FI) SCORE
// ============================================================================

/**
 * Calculate Financial Independence Score (0-100)
 * Measures progress toward complete financial independence
 * 
 * Components:
 * - Savings adequacy (40%)
 * - Contribution consistency (20%)
 * - Risk management (20%)
 * - Planning engagement (20%)
 * 
 * @param {Object} userProfile - User profile
 * @param {Object} pensionResults - Pension calculation results
 * @returns {Object} FI Score breakdown
 */
export const calculateFIScore = (userProfile, pensionResults) => {
  const {
    age,
    retirementAge,
    grossSalary,
    expectedPension,
    zusAccountFunds,
    zusSubAccountFunds
  } = userProfile;

  const {
    actualPension = 0,
    totalCapital = 0
  } = pensionResults;

  const yearsToRetirement = retirementAge - age;
  const targetCapital = expectedPension * 250; // 250 months

  // Component 1: Savings Adequacy (40 points)
  const savingsAdequacy = Math.min(40, (totalCapital / targetCapital) * 40);

  // Component 2: Contribution Consistency (20 points)
  const currentCapital = zusAccountFunds + zusSubAccountFunds;
  const yearsContributed = age - 25; // Assuming work starts at 25
  const averageAnnualContribution = currentCapital / yearsContributed;
  const expectedAnnualContribution = grossSalary * 0.1952 * 12;
  const contributionConsistency = Math.min(20, (averageAnnualContribution / expectedAnnualContribution) * 20);

  // Component 3: Risk Management (20 points)
  let riskManagement = 0;
  if (userProfile.hasRunMonteCarlo) riskManagement += 10;
  if (userProfile.shockTestsRun > 0) riskManagement += 5;
  if (userProfile.stressTestsCompleted > 0) riskManagement += 5;

  // Component 4: Planning Engagement (20 points)
  let planningEngagement = 0;
  if (userProfile.loginCount > 5) planningEngagement += 5;
  if (userProfile.annualUpdatesCount > 0) planningEngagement += 5;
  if (userProfile.hasAnalyzedCareerBreaks) planningEngagement += 5;
  if (userProfile.smrtEnrolled) planningEngagement += 5;

  const totalScore = Math.round(savingsAdequacy + contributionConsistency + riskManagement + planningEngagement);

  return {
    totalScore,
    maxScore: 100,
    level: getFILevel(totalScore),
    breakdown: {
      savingsAdequacy: Math.round(savingsAdequacy),
      contributionConsistency: Math.round(contributionConsistency),
      riskManagement,
      planningEngagement
    },
    interpretation: {
      pl: interpretFIScore(totalScore, 'pl'),
      en: interpretFIScore(totalScore, 'en')
    },
    nextMilestone: getNextFIMilestone(totalScore)
  };
};

// ============================================================================
// III. ZUS MAX-OUT STATUS
// ============================================================================

/**
 * Calculate ZUS Max-Out status and proximity
 * Gamifies reaching the contribution cap (260,190 PLN/year)
 * 
 * @param {Object} userProfile - User profile
 * @returns {Object} Max-Out status
 */
export const calculateZUSMaxOut = (userProfile) => {
  const { grossSalary } = userProfile;
  const annualSalary = grossSalary * 12;
  const maxOutThreshold = 260190;
  
  const percentage = (annualSalary / maxOutThreshold) * 100;
  const isMaxedOut = annualSalary >= maxOutThreshold;
  const shortfall = Math.max(0, maxOutThreshold - annualSalary);

  return {
    isMaxedOut,
    percentage: Math.min(100, percentage).toFixed(1),
    annualSalary,
    maxOutThreshold,
    shortfall,
    monthlyShortfall: Math.round(shortfall / 12),
    status: getMaxOutStatus(percentage),
    motivation: {
      pl: getMaxOutMotivation(percentage, 'pl'),
      en: getMaxOutMotivation(percentage, 'en')
    }
  };
};

// ============================================================================
// IV. SEASON UPDATE SYSTEM (Annual ZUS Statement)
// ============================================================================

/**
 * Process annual ZUS statement update as "Season Update"
 * Gamifies mandatory yearly data refresh
 * 
 * @param {Object} previousProfile - Last year's profile
 * @param {Object} newZUSData - New annual ZUS statement data
 * @returns {Object} Season update results
 */
export const processSeasonUpdate = (previousProfile, newZUSData) => {
  const {
    newCapital,
    newContributionMonths,
    newSalaryAverage
  } = newZUSData;

  const previousCapital = previousProfile.zusAccountFunds + previousProfile.zusSubAccountFunds;
  const capitalGrowth = newCapital - previousCapital;
  const capitalGrowthPercent = (capitalGrowth / previousCapital) * 100;

  // Award badges
  const earnedBadges = [];
  
  // Annual update badge
  earnedBadges.push(BADGES.ANNUAL_UPDATE);
  
  // Check for milestones
  if (newCapital >= 1000000 && previousCapital < 1000000) {
    earnedBadges.push(BADGES.FIRST_MILLION);
  }

  // Generate new goals
  const newGoals = generateSeasonGoals({
    ...previousProfile,
    zusAccountFunds: newCapital * 0.6,
    zusSubAccountFunds: newCapital * 0.4
  });

  return {
    season: new Date().getFullYear(),
    previousSeason: new Date().getFullYear() - 1,
    capitalGrowth,
    capitalGrowthPercent: capitalGrowthPercent.toFixed(1),
    newCapital,
    earnedBadges,
    newGoals,
    seasonSummary: {
      pl: `Sezon ${new Date().getFullYear()}: Twój kapitał wzrósł o ${Math.round(capitalGrowth).toLocaleString()} PLN (+${capitalGrowthPercent.toFixed(1)}%)!`,
      en: `Season ${new Date().getFullYear()}: Your capital grew by ${Math.round(capitalGrowth).toLocaleString()} PLN (+${capitalGrowthPercent.toFixed(1)}%)!`
    },
    nextSeasonDate: `${new Date().getFullYear() + 1}-01-31`
  };
};

// ============================================================================
// V. ACHIEVEMENT TRACKING
// ============================================================================

/**
 * Check which badges user has earned
 * 
 * @param {Object} userProfile - User profile
 * @returns {Object} Earned and available badges
 */
export const checkAchievements = (userProfile) => {
  const earnedBadges = [];
  const availableBadges = [];
  const lockedBadges = [];

  Object.values(BADGES).forEach(badge => {
    if (badge.condition(userProfile)) {
      earnedBadges.push({
        ...badge,
        earnedDate: userProfile.badgeEarnedDates?.[badge.id] || new Date().toISOString()
      });
    } else {
      // Check if user is close to earning
      const progress = calculateBadgeProgress(badge, userProfile);
      if (progress > 50) {
        availableBadges.push({ ...badge, progress });
      } else {
        lockedBadges.push({ ...badge, progress });
      }
    }
  });

  const totalPoints = earnedBadges.reduce((sum, badge) => sum + badge.points, 0);
  const totalPossiblePoints = Object.values(BADGES).reduce((sum, badge) => sum + badge.points, 0);

  return {
    earnedBadges,
    availableBadges: availableBadges.sort((a, b) => b.progress - a.progress),
    lockedBadges,
    totalPoints,
    totalPossiblePoints,
    completionPercent: (earnedBadges.length / Object.keys(BADGES).length) * 100,
    nextBadge: availableBadges[0] || null
  };
};

// ============================================================================
// VI. HELPER FUNCTIONS
// ============================================================================

const getFILevel = (score) => {
  if (score >= 90) return { name: 'FI Master', icon: '👑', color: 'gold' };
  if (score >= 75) return { name: 'FI Advanced', icon: '💎', color: 'purple' };
  if (score >= 60) return { name: 'FI Intermediate', icon: '⭐', color: 'blue' };
  if (score >= 40) return { name: 'FI Beginner', icon: '🌱', color: 'green' };
  return { name: 'FI Starter', icon: '🚀', color: 'gray' };
};

const interpretFIScore = (score, lang) => {
  const interpretations = {
    pl: {
      high: 'Świetna robota! Jesteś na dobrej drodze do pełnej niezależności finansowej.',
      medium: 'Dobry postęp. Kontynuuj oszczędzanie i planowanie.',
      low: 'Czas zacząć działać! Zwiększ składki i zaangażuj się w planowanie.'
    },
    en: {
      high: 'Excellent work! You're on track to full financial independence.',
      medium: 'Good progress. Keep saving and planning.',
      low: 'Time to take action! Increase contributions and engage in planning.'
    }
  };

  if (score >= 70) return interpretations[lang].high;
  if (score >= 40) return interpretations[lang].medium;
  return interpretations[lang].low;
};

const getNextFIMilestone = (score) => {
  if (score < 40) return { level: 'FI Beginner', requiredScore: 40, icon: '🌱' };
  if (score < 60) return { level: 'FI Intermediate', requiredScore: 60, icon: '⭐' };
  if (score < 75) return { level: 'FI Advanced', requiredScore: 75, icon: '💎' };
  if (score < 90) return { level: 'FI Master', requiredScore: 90, icon: '👑' };
  return { level: 'Max Level', requiredScore: 100, icon: '🏆' };
};

const getMaxOutStatus = (percentage) => {
  if (percentage >= 100) return { name: 'MAXED OUT', color: 'gold', icon: '🏆' };
  if (percentage >= 90) return { name: 'Almost There', color: 'orange', icon: '🔥' };
  if (percentage >= 75) return { name: 'High Earner', color: 'purple', icon: '💎' };
  if (percentage >= 50) return { name: 'Mid-Range', color: 'blue', icon: '⭐' };
  return { name: 'Getting Started', color: 'green', icon: '🌱' };
};

const getMaxOutMotivation = (percentage, lang) => {
  const messages = {
    pl: {
      maxed: 'Gratulacje! Osiągnąłeś maksymalny limit składek ZUS!',
      close: `Tylko ${(100 - percentage).toFixed(1)}% do max-out! Jesteś blisko!`,
      far: `${percentage.toFixed(1)}% drogi do max-out. Każda podwyżka Cię przybliża!`
    },
    en: {
      maxed: 'Congratulations! You\'ve hit the ZUS contribution cap!',
      close: `Only ${(100 - percentage).toFixed(1)}% to max-out! You're close!`,
      far: `${percentage.toFixed(1)}% of the way to max-out. Every raise gets you closer!`
    }
  };

  if (percentage >= 100) return messages[lang].maxed;
  if (percentage >= 90) return messages[lang].close;
  return messages[lang].far;
};

const generateSeasonGoals = (userProfile) => {
  const goals = [];
  
  // Goal 1: Increase capital by 10%
  goals.push({
    id: 'capital_growth',
    name: { pl: 'Wzrost kapitału o 10%', en: 'Grow capital by 10%' },
    target: (userProfile.zusAccountFunds + userProfile.zusSubAccountFunds) * 1.1,
    reward: { badge: 'Season Champion', points: 50 }
  });
  
  // Goal 2: Complete a shock test
  if (!userProfile.stressTestsCompleted) {
    goals.push({
      id: 'stress_test',
      name: { pl: 'Ukończ test warunków skrajnych', en: 'Complete a stress test' },
      reward: { badge: BADGES.STRESS_TEST_CHAMPION, points: 200 }
    });
  }
  
  // Goal 3: Maintain login streak
  goals.push({
    id: 'login_streak',
    name: { pl: 'Loguj się przez 30 dni', en: 'Login for 30 days' },
    target: 30,
    reward: { badge: BADGES.STREAK_30, points: 50 }
  });
  
  return goals;
};

const calculateBadgeProgress = (badge, userProfile) => {
  // Simplified progress calculation
  switch (badge.id) {
    case 'initial_capital_master':
      return userProfile.yearsBefore1999 > 0 ? 100 : 0;
    case 'first_million':
      return Math.min(100, (userProfile.totalCapital / 1000000) * 100);
    case 'zus_maxout':
      return Math.min(100, (userProfile.grossSalary * 12 / 260190) * 100);
    case 'thirtyfive_years':
      return Math.min(100, (userProfile.yearsWorked / 35) * 100);
    case 'streak_30':
      return Math.min(100, (userProfile.loginStreak / 30) * 100);
    default:
      return 0;
  }
};

// ============================================================================
// VII. EXPORTS
// ============================================================================

export default {
  BADGES,
  BADGE_CATEGORIES,
  calculateFIScore,
  calculateZUSMaxOut,
  processSeasonUpdate,
  checkAchievements
};

