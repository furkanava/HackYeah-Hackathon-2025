/**
 * Real ZUS Pension Data 2024
 * Based on official ZUS statistics for pensions granted in 2024
 */

/**
 * Average pension amounts by insurance group and gender (2024)
 * Source: ZUS official statistics
 */
export const averagePensionData2024 = {
  employees: {
    women: 4136.41,
    men: 5748.66,
    contributionBase: 6511.98
  },
  outwork: {
    women: 2903.61,
    men: 2864.60,
    contributionBase: 2821.37
  },
  agriculturalCooperatives: {
    women: 3527.81,
    men: 6317.78,
    contributionBase: 6326.02
  },
  contractWork: {
    women: 2451.38,
    men: 4298.90,
    contributionBase: 2696.65
  },
  selfEmployed: {
    women: 2955.72,
    men: 4207.11,
    contributionBase: 2045.92
  },
  parliamentMembers: {
    women: 6025.58,
    men: 8799.92,
    contributionBase: 9561.47
  },
  prisoners: {
    women: 1303.80,
    men: 1909.21,
    contributionBase: 1929.44
  },
  unemployed: {
    women: 2365.46,
    men: 3983.20,
    contributionBase: 1343.11
  },
  clergy: {
    women: 2345.36,
    men: 2782.97,
    contributionBase: 1545.27
  },
  socialBenefits: {
    women: 5106.49,
    men: 7308.27,
    contributionBase: 4894.23
  },
  socialWelfare: {
    women: 1458.03,
    men: 2032.46,
    contributionBase: 1618.64
  },
  careGivers: {
    women: 2057.08,
    men: 3495.07,
    contributionBase: 1689.76
  },
  doctoralStudents: {
    women: null, // No data available
    men: 2897.91,
    contributionBase: 3788.86
  },
  voluntaryInsurance: {
    women: 2479.55,
    men: 4318.03,
    contributionBase: 3549.15
  },
  supervisoryBoard: {
    women: 5336.61,
    men: 6764.78,
    contributionBase: 2382.04
  },
  other: {
    women: 3946.32,
    men: 5819.98,
    contributionBase: 3927.82
  }
};

/**
 * Average initial capital data from 1998
 * Source: ZUS Department of Statistics and Actuarial Forecasts
 */
export const initialCapitalData1998 = {
  women: {
    20: 99937, // 20 years of service
    15: 69682, // 15 years of service
    10: 43734, // 10 years of service
    5: 23219,  // 5 years of service
    1: 7402    // 1 year of service
  },
  men: {
    20: 111358,
    15: 76052,
    10: 45535,
    5: 21832,
    1: 6578
  }
};

/**
 * Get average pension for insurance group and gender
 * @param {string} group - Insurance group
 * @param {string} gender - 'male' or 'female'
 * @returns {number} Average pension amount
 */
export const getAveragePension = (group, gender) => {
  const groupData = averagePensionData2024[group];
  if (!groupData) return null;
  
  return gender === 'female' ? groupData.women : groupData.men;
};

/**
 * Get average contribution base for insurance group
 * @param {string} group - Insurance group
 * @returns {number} Average contribution base
 */
export const getAverageContributionBase = (group) => {
  const groupData = averagePensionData2024[group];
  return groupData ? groupData.contributionBase : null;
};

/**
 * Get initial capital for 1998 based on service years and gender
 * @param {number} serviceYears - Years of service by 1998
 * @param {string} gender - 'male' or 'female'
 * @returns {number} Initial capital amount
 */
export const getInitialCapital1998 = (serviceYears, gender) => {
  const genderData = initialCapitalData1998[gender === 'female' ? 'women' : 'men'];
  
  // Find closest service years
  const availableYears = Object.keys(genderData).map(Number).sort((a, b) => a - b);
  const closestYears = availableYears.reduce((prev, curr) => 
    Math.abs(curr - serviceYears) < Math.abs(prev - serviceYears) ? curr : prev
  );
  
  return genderData[closestYears];
};

/**
 * Calculate pension adequacy ratio
 * @param {number} calculatedPension - Calculated pension amount
 * @param {string} group - Insurance group
 * @param {string} gender - 'male' or 'female'
 * @returns {Object} Adequacy analysis
 */
export const calculatePensionAdequacy = (calculatedPension, group, gender) => {
  const averagePension = getAveragePension(group, gender);
  if (!averagePension) {
    return {
      ratio: null,
      status: 'unknown',
      message: 'No reference data available for this group'
    };
  }
  
  const ratio = (calculatedPension / averagePension) * 100;
  
  let status, message;
  if (ratio >= 120) {
    status = 'excellent';
    message = 'Your pension is significantly above average for this group';
  } else if (ratio >= 100) {
    status = 'good';
    message = 'Your pension is above average for this group';
  } else if (ratio >= 80) {
    status = 'average';
    message = 'Your pension is close to average for this group';
  } else if (ratio >= 60) {
    status = 'below_average';
    message = 'Your pension is below average for this group';
  } else {
    status = 'low';
    message = 'Your pension is significantly below average for this group';
  }
  
  return {
    ratio: Math.round(ratio),
    status,
    message,
    averagePension: Math.round(averagePension),
    difference: Math.round(calculatedPension - averagePension)
  };
};

/**
 * Get insurance group from user data
 * @param {Object} userData - User input data
 * @returns {string} Insurance group
 */
export const determineInsuranceGroup = (userData) => {
  const { employmentType, isSelfEmployed, isParliamentMember, isClergy } = userData;
  
  if (isParliamentMember) return 'parliamentMembers';
  if (isClergy) return 'clergy';
  if (isSelfEmployed) return 'selfEmployed';
  if (employmentType === 'contract') return 'contractWork';
  if (employmentType === 'outwork') return 'outwork';
  if (employmentType === 'agricultural') return 'agriculturalCooperatives';
  if (employmentType === 'unemployed') return 'unemployed';
  if (employmentType === 'voluntary') return 'voluntaryInsurance';
  
  return 'employees'; // Default to employees
};

/**
 * Get comprehensive pension comparison
 * @param {Object} calculatedData - Calculated pension data
 * @param {Object} userData - User input data
 * @returns {Object} Comprehensive comparison
 */
export const getPensionComparison = (calculatedData, userData) => {
  const group = determineInsuranceGroup(userData);
  const gender = userData.gender || 'male';
  
  const adequacy = calculatePensionAdequacy(
    calculatedData.monthlyPension,
    group,
    gender
  );
  
  const contributionBase = getAverageContributionBase(group);
  
  return {
    group,
    gender,
    adequacy,
    contributionBase,
    calculatedPension: Math.round(calculatedData.monthlyPension),
    averagePension: adequacy.averagePension,
    difference: adequacy.difference,
    percentile: calculatePercentile(calculatedData.monthlyPension, group, gender)
  };
};

/**
 * Calculate pension percentile
 * @param {number} pension - Pension amount
 * @param {string} group - Insurance group
 * @param {string} gender - 'male' or 'female'
 * @returns {number} Percentile (0-100)
 */
const calculatePercentile = (pension, group, gender) => {
  // Simplified percentile calculation based on average data
  const averagePension = getAveragePension(group, gender);
  if (!averagePension) return 50;
  
  const ratio = pension / averagePension;
  
  // Rough percentile estimation
  if (ratio >= 1.5) return 95;
  if (ratio >= 1.3) return 90;
  if (ratio >= 1.1) return 75;
  if (ratio >= 0.9) return 50;
  if (ratio >= 0.7) return 25;
  if (ratio >= 0.5) return 10;
  return 5;
};
