/**
 * Parent Leave Impact Calculator
 * Calculates how parental leave affects pension benefits
 * Based on ZUS 2025 regulations and Polish labor law
 */

/**
 * Calculate pension impact of parental leave
 * @param {Object} params - Calculation parameters
 * @param {number} params.age - Current age
 * @param {number} params.gender - Gender (male/female)
 * @param {number} params.grossSalary - Monthly gross salary
 * @param {number} params.retirementAge - Planned retirement age
 * @param {Object} params.leavePeriods - Leave periods taken
 * @returns {Object} Impact analysis
 */
export const calculateParentLeaveImpact = ({
  age,
  gender,
  grossSalary,
  retirementAge,
  leavePeriods = {
    sickLeave: 0, // months
    maternityLeave: 0, // months
    parentalLeave: 0, // months
    childcareLeave: 0 // months
  }
}) => {
  const yearsToRetirement = retirementAge - age;
  const totalMonthsToRetirement = yearsToRetirement * 12;
  
  // Calculate total leave months
  const totalLeaveMonths = 
    leavePeriods.sickLeave + 
    leavePeriods.maternityLeave + 
    leavePeriods.parentalLeave + 
    leavePeriods.childcareLeave;
  
  // Calculate working months
  const workingMonths = totalMonthsToRetirement - totalLeaveMonths;
  
  // Calculate contribution months (working months)
  const contributionMonths = workingMonths;
  
  // Calculate total contributions
  const monthlyContribution = grossSalary * 0.1958; // ZUS contribution rate
  const totalContributions = contributionMonths * monthlyContribution;
  
  // Calculate pension without leave (baseline)
  const baselineContributions = totalMonthsToRetirement * monthlyContribution;
  const baselinePension = baselineContributions / 216; // 18 years life expectancy
  
  // Calculate pension with leave
  const actualPension = totalContributions / 216;
  
  // Calculate impact
  const pensionReduction = baselinePension - actualPension;
  const percentageReduction = (pensionReduction / baselinePension) * 100;
  
  // Calculate monthly impact
  const monthlyImpact = pensionReduction;
  
  // Calculate lifetime impact
  const lifetimeImpact = monthlyImpact * 216; // 18 years
  
  // Detailed breakdown by leave type
  const breakdown = {
    sickLeave: {
      months: leavePeriods.sickLeave,
      monthlyImpact: (leavePeriods.sickLeave * monthlyContribution) / 216,
      percentageImpact: (leavePeriods.sickLeave / totalMonthsToRetirement) * 100
    },
    maternityLeave: {
      months: leavePeriods.maternityLeave,
      monthlyImpact: (leavePeriods.maternityLeave * monthlyContribution) / 216,
      percentageImpact: (leavePeriods.maternityLeave / totalMonthsToRetirement) * 100
    },
    parentalLeave: {
      months: leavePeriods.parentalLeave,
      monthlyImpact: (leavePeriods.parentalLeave * monthlyContribution) / 216,
      percentageImpact: (leavePeriods.parentalLeave / totalMonthsToRetirement) * 100
    },
    childcareLeave: {
      months: leavePeriods.childcareLeave,
      monthlyImpact: (leavePeriods.childcareLeave * monthlyContribution) / 216,
      percentageImpact: (leavePeriods.childcareLeave / totalMonthsToRetirement) * 100
    }
  };
  
  // Generate recommendations
  const recommendations = generateRecommendations(percentageReduction, totalLeaveMonths, gender);
  
  return {
    totalLeaveMonths,
    workingMonths,
    contributionMonths,
    baselinePension: Math.round(baselinePension),
    actualPension: Math.round(actualPension),
    monthlyImpact: Math.round(monthlyImpact),
    percentageReduction: Math.round(percentageReduction * 10) / 10,
    lifetimeImpact: Math.round(lifetimeImpact),
    breakdown,
    recommendations
  };
};

/**
 * Generate personalized recommendations
 */
const generateRecommendations = (percentageReduction, totalLeaveMonths, gender) => {
  const recommendations = [];
  
  if (percentageReduction > 5) {
    recommendations.push({
      type: 'warning',
      title: 'Znaczący wpływ na emeryturę',
      message: `Przerwy w pracy spowodują obniżenie emerytury o ${percentageReduction.toFixed(1)}%. Rozważ dodatkowe oszczędności.`,
      action: 'Rozpocznij program oszczędnościowy'
    });
  } else if (percentageReduction > 2) {
    recommendations.push({
      type: 'info',
      title: 'Umiarkowany wpływ',
      message: `Przerwy w pracy obniżą emeryturę o ${percentageReduction.toFixed(1)}%. To normalne w przypadku rodzicielstwa.`,
      action: 'Monitoruj sytuację finansową'
    });
  } else {
    recommendations.push({
      type: 'success',
      title: 'Minimalny wpływ',
      message: 'Przerwy w pracy mają niewielki wpływ na przyszłą emeryturę.',
      action: 'Kontynuuj obecną strategię'
    });
  }
  
  if (totalLeaveMonths > 24) {
    recommendations.push({
      type: 'tip',
      title: 'Długie przerwy',
      message: 'Rozważ powrót do pracy w niepełnym wymiarze lub pracę zdalną.',
      action: 'Zbadaj opcje elastycznej pracy'
    });
  }
  
  if (gender === 'female' && totalLeaveMonths > 12) {
    recommendations.push({
      type: 'tip',
      title: 'Specjalne wsparcie',
      message: 'Jako matka możesz skorzystać z dodatkowych programów wsparcia emerytalnego.',
      action: 'Sprawdź programy wsparcia dla matek'
    });
  }
  
  return recommendations;
};

/**
 * Calculate optimal leave strategy
 */
export const calculateOptimalLeaveStrategy = (age, gender, grossSalary, retirementAge) => {
  const strategies = [
    {
      name: 'Minimalne przerwy',
      description: 'Tylko obowiązkowe urlopy macierzyńskie',
      leavePeriods: {
        sickLeave: 0,
        maternityLeave: 20, // 20 weeks
        parentalLeave: 0,
        childcareLeave: 0
      }
    },
    {
      name: 'Standardowe rodzicielstwo',
      description: 'Urlop macierzyński + rodzicielski',
      leavePeriods: {
        sickLeave: 0,
        maternityLeave: 20,
        parentalLeave: 32, // 32 weeks
        childcareLeave: 0
      }
    },
    {
      name: 'Rozszerzone rodzicielstwo',
      description: 'Pełny pakiet urlopów rodzicielskich',
      leavePeriods: {
        sickLeave: 0,
        maternityLeave: 20,
        parentalLeave: 32,
        childcareLeave: 36 // 3 years
      }
    }
  ];
  
  return strategies.map(strategy => {
    const impact = calculateParentLeaveImpact({
      age,
      gender,
      grossSalary,
      retirementAge,
      leavePeriods: strategy.leavePeriods
    });
    
    return {
      ...strategy,
      impact,
      monthlyPension: impact.actualPension,
      percentageReduction: impact.percentageReduction
    };
  });
};
