/**
 * Behavioral Economics Nudges for ZUS Pension Pro
 * Implements evidence-based behavioral interventions
 */

/**
 * Generates Future Self Avatar attributes based on current decisions
 * @param {Object} userData - User profile data
 * @param {Object} pensionData - Projected pension data
 * @returns {Object} Avatar attributes
 */
export function generateFutureSelfAvatar(userData, pensionData) {
  const { age, retirementAge } = userData;
  const { forecast, expectedPension } = pensionData;
  
  // Calculate quality of life score (0-100)
  const qualityOfLife = Math.min(100, Math.max(0, (forecast / expectedPension) * 80));
  
  // Determine avatar characteristics
  let avatarMood, avatarHealth, avatarLifestyle, avatarMessage;
  
  if (qualityOfLife >= 80) {
    avatarMood = 'happy';
    avatarHealth = 'excellent';
    avatarLifestyle = 'comfortable';
    avatarMessage = 'Your future self is thriving! Keep up the great savings habits.';
  } else if (qualityOfLife >= 60) {
    avatarMood = 'content';
    avatarHealth = 'good';
    avatarLifestyle = 'modest';
    avatarMessage = 'Your future self is doing okay, but could use a boost.';
  } else if (qualityOfLife >= 40) {
    avatarMood = 'worried';
    avatarHealth = 'fair';
    avatarLifestyle = 'struggling';
    avatarMessage = 'Your future self is concerned. Consider increasing your savings.';
  } else {
    avatarMood = 'stressed';
    avatarHealth = 'poor';
    avatarLifestyle = 'difficult';
    avatarMessage = 'Your future self needs your help now. Every złoty counts!';
  }
  
  return {
    qualityOfLife,
    mood: avatarMood,
    health: avatarHealth,
    lifestyle: avatarLifestyle,
    message: avatarMessage,
    age: retirementAge,
    yearsUntilRetirement: retirementAge - age
  };
}

/**
 * Calculates optimal default savings rate based on behavioral economics
 * Uses "Save More Tomorrow" approach
 * @param {number} currentSalary - Current gross salary
 * @param {number} age - Current age
 * @param {number} retirementAge - Target retirement age
 * @returns {Object} Recommended savings rates
 */
export function calculateDefaultSavingsRate(currentSalary, age, retirementAge) {
  const yearsToRetirement = retirementAge - age;
  
  // Base recommendation: younger people can save more aggressively
  let baseRate;
  if (yearsToRetirement > 30) {
    baseRate = 0.15; // 15%
  } else if (yearsToRetirement > 20) {
    baseRate = 0.18; // 18%
  } else if (yearsToRetirement > 10) {
    baseRate = 0.22; // 22%
  } else {
    baseRate = 0.30; // 30%
  }
  
  // Adjust for income level
  if (currentSalary < 3000) {
    baseRate *= 0.8; // Lower earners save less
  } else if (currentSalary > 10000) {
    baseRate *= 1.2; // Higher earners save more
  }
  
  // Calculate actual amounts
  const monthlyAmount = currentSalary * baseRate;
  const annualAmount = monthlyAmount * 12;
  
  return {
    percentage: Math.round(baseRate * 100),
    monthlyAmount: Math.round(monthlyAmount),
    annualAmount: Math.round(annualAmount),
    rationale: `Based on ${yearsToRetirement} years to retirement and salary level`
  };
}

/**
 * Generates personalized nudge messages based on user behavior
 * @param {Object} userState - Current user state
 * @returns {Object} Nudge message
 */
export function generatePersonalizedNudge(userState) {
  const {
    lastVisit,
    contributionRate,
    targetRate,
    pensionGap,
    age
  } = userState;
  
  const daysSinceVisit = lastVisit ? Math.floor((Date.now() - lastVisit) / (1000 * 60 * 60 * 24)) : 0;
  
  // Loss aversion: frame in terms of what they're losing
  if (pensionGap > 1000) {
    return {
      type: 'loss-aversion',
      urgency: 'high',
      message: `You're on track to lose ${Math.round(pensionGap)} PLN per month in retirement. Increase your savings by just ${Math.round(pensionGap * 0.05)} PLN/month now to close this gap.`,
      action: 'Increase savings',
      icon: '⚠️'
    };
  }
  
  // Social proof: compare to peers
  if (contributionRate < targetRate * 0.7) {
    return {
      type: 'social-proof',
      urgency: 'medium',
      message: `People your age typically save ${targetRate}% of their income. You're currently at ${contributionRate}%. Join them in securing your future!`,
      action: 'Match your peers',
      icon: '👥'
    };
  }
  
  // Commitment device: encourage consistency
  if (daysSinceVisit > 30) {
    return {
      type: 'commitment',
      urgency: 'low',
      message: `Welcome back! Your future self will thank you for checking in. Set a monthly reminder to stay on track.`,
      action: 'Set reminder',
      icon: '📅'
    };
  }
  
  // Positive reinforcement
  return {
    type: 'reinforcement',
    urgency: 'low',
    message: `Great job! You're building a solid foundation for your retirement. Keep it up!`,
    action: 'View progress',
    icon: '🎉'
  };
}

/**
 * Implements gamification elements
 * @param {Object} userData - User data
 * @returns {Object} Gamification elements
 */
export function calculateGamificationElements(userData) {
  const {
    totalContributions,
    yearsActive,
    consistencyScore,
    targetReached
  } = userData;
  
  // Calculate level (1-10)
  const level = Math.min(10, Math.floor(yearsActive / 3) + 1);
  
  // Calculate badges
  const badges = [];
  if (totalContributions > 10000) badges.push({ name: 'First 10K', icon: '🏆', rarity: 'common' });
  if (totalContributions > 50000) badges.push({ name: 'Halfway Hero', icon: '💎', rarity: 'rare' });
  if (totalContributions > 100000) badges.push({ name: 'Six Figure Saver', icon: '👑', rarity: 'legendary' });
  if (consistencyScore > 90) badges.push({ name: 'Consistent Contributor', icon: '⭐', rarity: 'rare' });
  if (targetReached) badges.push({ name: 'Goal Crusher', icon: '🎯', rarity: 'epic' });
  
  // Calculate progress to next milestone
  const nextMilestone = Math.ceil(totalContributions / 10000) * 10000;
  const progressToNext = ((totalContributions % 10000) / 10000) * 100;
  
  return {
    level,
    badges,
    nextMilestone,
    progressToNext: Math.round(progressToNext),
    totalPoints: Math.floor(totalContributions / 100),
    rank: calculateRank(level, badges.length)
  };
}

/**
 * Calculates user rank based on achievements
 * @param {number} level - User level
 * @param {number} badgeCount - Number of badges
 * @returns {string} Rank title
 */
function calculateRank(level, badgeCount) {
  const score = level * 10 + badgeCount * 5;
  
  if (score >= 100) return 'Pension Master';
  if (score >= 75) return 'Retirement Expert';
  if (score >= 50) return 'Future Planner';
  if (score >= 25) return 'Savings Enthusiast';
  return 'Pension Beginner';
}

/**
 * Implements mental accounting for pension contributions
 * @param {number} amount - Contribution amount
 * @param {number} salary - Monthly salary
 * @returns {Object} Mental accounting frames
 */
export function mentalAccountingFrames(amount, salary) {
  const dailyAmount = amount / 30;
  const weeklyAmount = amount / 4;
  const percentOfSalary = (amount / salary) * 100;
  
  return {
    daily: {
      amount: Math.round(dailyAmount * 100) / 100,
      comparison: dailyAmount < 10 ? 'Less than a coffee' : dailyAmount < 30 ? 'Less than lunch' : 'Less than dinner for two'
    },
    weekly: {
      amount: Math.round(weeklyAmount * 100) / 100,
      comparison: weeklyAmount < 50 ? 'A nice meal' : weeklyAmount < 150 ? 'Weekend entertainment' : 'A short trip'
    },
    percentage: {
      amount: Math.round(percentOfSalary * 10) / 10,
      message: `Just ${Math.round(percentOfSalary)}% of your salary for peace of mind`
    },
    futureValue: {
      in10years: Math.round(amount * 12 * 10 * 1.055 ** 10), // 5.5% return
      in20years: Math.round(amount * 12 * 20 * 1.055 ** 20),
      in30years: Math.round(amount * 12 * 30 * 1.055 ** 30)
    }
  };
}

