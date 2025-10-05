/**
 * ZUS Valorization Data 2023
 * Based on official ZUS tables for Q4 2024
 */

/**
 * Annual valorization indices (WALORYZACJA ROCZNA)
 * Year 2023 index: 114.87%
 */
export const annualValorizationIndices = {
  2000: 112.72,
  2001: 108.50,
  2002: 101.90,
  2003: 100.80,
  2004: 102.70,
  2005: 106.90,
  2006: 101.00,
  2007: 102.50,
  2008: 116.26,
  2009: 103.10,
  2010: 105.18,
  2011: 103.50,
  2012: 102.80,
  2013: 101.60,
  2014: 101.00,
  2015: 106.37,
  2016: 100.00,
  2017: 101.90,
  2018: 102.60,
  2019: 110.40,
  2020: 109.33,
  2021: 105.00,
  2022: 111.80,
  2023: 114.87, // Latest official index
  2024: 105.08, // 2024 official index
  2025: 105.08  // 2025 official index (from ZUS table)
};

/**
 * Quarterly valorization indices for 2023
 * Based on SKŁADKI KWARTALNE WALORYZOWANE KWARTALNIE table
 */
export const quarterlyValorizationIndices2023 = {
  'Q2_2023': 104.01,
  'Q3_2023': 100.00,
  'Q4_2023': 100.50
};

/**
 * Quarterly valorization indices for 2024
 */
export const quarterlyValorizationIndices2024 = {
  'Q1_2024': 112.48,
  'Q2_2024': 105.85
};

/**
 * Sub-account valorization indices (2025)
 * Based on official ZUS parameters table
 */
export const subAccountValorizationIndices = {
  2025: 103.50 // Sub-account valorization index for 2025
};

/**
 * Get valorization index for a specific year
 * @param {number} year - Year to get index for
 * @returns {number} Valorization index as percentage
 */
export const getValorizationIndex = (year) => {
  return annualValorizationIndices[year] || 100.00;
};

/**
 * Get quarterly valorization index
 * @param {string} quarter - Quarter in format 'Q1_2023', 'Q2_2023', etc.
 * @returns {number} Quarterly valorization index as percentage
 */
export const getQuarterlyValorizationIndex = (quarter) => {
  if (quarter.startsWith('2023')) {
    return quarterlyValorizationIndices2023[quarter] || 100.00;
  }
  if (quarter.startsWith('2024')) {
    return quarterlyValorizationIndices2024[quarter] || 100.00;
  }
  return 100.00;
};

/**
 * Calculate valorized contribution amount
 * @param {number} baseAmount - Base contribution amount
 * @param {number} year - Year of contribution
 * @param {string} quarter - Optional quarter for quarterly contributions
 * @returns {number} Valorized amount
 */
export const calculateValorizedAmount = (baseAmount, year, quarter = null) => {
  if (quarter) {
    const quarterlyIndex = getQuarterlyValorizationIndex(quarter);
    return baseAmount * (quarterlyIndex / 100);
  }
  
  const annualIndex = getValorizationIndex(year);
  return baseAmount * (annualIndex / 100);
};

/**
 * Calculate cumulative valorization for multiple years
 * @param {Array} contributions - Array of {year, amount, quarter?} objects
 * @returns {number} Total valorized amount
 */
export const calculateCumulativeValorization = (contributions) => {
  return contributions.reduce((total, contribution) => {
    const valorizedAmount = calculateValorizedAmount(
      contribution.amount,
      contribution.year,
      contribution.quarter
    );
    return total + valorizedAmount;
  }, 0);
};

/**
 * Get latest valorization data summary
 * @returns {Object} Summary of latest valorization data
 */
export const getLatestValorizationData = () => {
  return {
    latestAnnualIndex: annualValorizationIndices[2023],
    latestQuarterlyIndex: quarterlyValorizationIndices2024['Q2_2024'],
    dataSource: 'ZUS Q4 2024 Official Tables',
    lastUpdated: '2024-12-01',
    yearsCovered: Object.keys(annualValorizationIndices).length,
    averageAnnualIndex: Object.values(annualValorizationIndices).reduce((a, b) => a + b, 0) / Object.values(annualValorizationIndices).length
  };
};

/**
 * Validate contribution data against valorization rules
 * @param {Object} contribution - Contribution data
 * @returns {Object} Validation result
 */
export const validateContributionData = (contribution) => {
  const errors = [];
  const warnings = [];
  
  // Check if year is within valid range
  if (contribution.year < 1999 || contribution.year > 2024) {
    errors.push('Year must be between 1999 and 2024');
  }
  
  // Check if amount is positive
  if (contribution.amount <= 0) {
    errors.push('Contribution amount must be positive');
  }
  
  // Check if quarterly data is valid
  if (contribution.quarter && !contribution.quarter.match(/^Q[1-4]_\d{4}$/)) {
    errors.push('Quarter must be in format Q1_2023, Q2_2023, etc.');
  }
  
  // Warning for very old contributions
  if (contribution.year < 2005) {
    warnings.push('Very old contributions may have limited valorization data');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
};
