/**
 * Monte Carlo Simulation Engine for Retirement Forecasting
 * Implements probabilistic risk visualization for ZUS Pension Pro
 */

/**
 * Generates random value based on normal distribution
 * @param {number} mean - Mean value
 * @param {number} stdDev - Standard deviation
 * @returns {number} Random value
 */
function randomNormal(mean, stdDev) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return num * stdDev + mean;
}

/**
 * Runs Monte Carlo simulation for pension forecasting
 * @param {Object} params - Simulation parameters
 * @param {number} params.currentAge - Current age
 * @param {number} params.retirementAge - Planned retirement age
 * @param {number} params.monthlyContribution - Monthly pension contribution
 * @param {number} params.currentCapital - Current pension capital
 * @param {number} params.expectedReturn - Expected annual return (%)
 * @param {number} params.inflationRate - Expected inflation rate (%)
 * @param {number} params.volatility - Market volatility (%)
 * @param {number} params.simulations - Number of simulations to run
 * @returns {Object} Simulation results with percentiles
 */
export function runMonteCarloSimulation(params) {
  const {
    currentAge = 30,
    retirementAge = 65,
    monthlyContribution = 1000,
    currentCapital = 0,
    expectedReturn = 5.5, // Based on NBP forecasts
    inflationRate = 2.5, // Based on NBP target
    volatility = 15, // Historical Polish pension fund volatility
    simulations = 10000
  } = params;

  const yearsToRetirement = retirementAge - currentAge;
  const monthsToRetirement = yearsToRetirement * 12;
  const results = [];

  // Run simulations
  for (let sim = 0; sim < simulations; sim++) {
    let capital = currentCapital;
    
    for (let month = 0; month < monthsToRetirement; month++) {
      // Generate random return for this month
      const monthlyReturn = randomNormal(
        expectedReturn / 12 / 100,
        volatility / Math.sqrt(12) / 100
      );
      
      // Apply return and add contribution
      capital = capital * (1 + monthlyReturn) + monthlyContribution;
    }
    
    // Adjust for inflation to get real terms value
    const realCapital = capital / Math.pow(1 + inflationRate / 100, yearsToRetirement);
    results.push(realCapital);
  }

  // Sort results for percentile calculations
  results.sort((a, b) => a - b);

  // Calculate percentiles
  const percentiles = {
    p10: results[Math.floor(simulations * 0.10)],
    p25: results[Math.floor(simulations * 0.25)],
    p50: results[Math.floor(simulations * 0.50)], // Median
    p75: results[Math.floor(simulations * 0.75)],
    p90: results[Math.floor(simulations * 0.90)]
  };

  // Calculate monthly pension based on Polish life expectancy
  const lifeExpectancyYears = 20; // Conservative estimate for Poland
  const monthsInRetirement = lifeExpectancyYears * 12;

  return {
    capitalPercentiles: percentiles,
    monthlyPensionPercentiles: {
      p10: percentiles.p10 / monthsInRetirement,
      p25: percentiles.p25 / monthsInRetirement,
      p50: percentiles.p50 / monthsInRetirement,
      p75: percentiles.p75 / monthsInRetirement,
      p90: percentiles.p90 / monthsInRetirement
    },
    mean: results.reduce((a, b) => a + b, 0) / results.length,
    median: percentiles.p50,
    worstCase: results[0],
    bestCase: results[results.length - 1],
    riskScore: calculateRiskScore(percentiles, monthlyContribution * 12)
  };
}

/**
 * Calculates risk score based on simulation results
 * @param {Object} percentiles - Percentile results
 * @param {number} annualContribution - Annual contribution amount
 * @returns {number} Risk score from 0-100
 */
function calculateRiskScore(percentiles, annualContribution) {
  // Calculate variability
  const range = percentiles.p90 - percentiles.p10;
  const median = percentiles.p50;
  const coefficientOfVariation = range / median;
  
  // Lower score = higher risk (more variability)
  const score = Math.max(0, Math.min(100, 100 - (coefficientOfVariation * 50)));
  
  return Math.round(score);
}

/**
 * Generates distribution data for visualization
 * @param {Object} simulationResults - Results from Monte Carlo simulation
 * @returns {Array} Distribution data for charts
 */
export function generateDistributionData(simulationResults) {
  const { monthlyPensionPercentiles } = simulationResults;
  
  return [
    { percentile: '10%', value: monthlyPensionPercentiles.p10, label: 'Pessimistic' },
    { percentile: '25%', value: monthlyPensionPercentiles.p25, label: 'Below Average' },
    { percentile: '50%', value: monthlyPensionPercentiles.p50, label: 'Expected' },
    { percentile: '75%', value: monthlyPensionPercentiles.p75, label: 'Above Average' },
    { percentile: '90%', value: monthlyPensionPercentiles.p90, label: 'Optimistic' }
  ];
}

/**
 * Calculates scenario impact based on different life events
 * @param {Object} baseResults - Base simulation results
 * @param {string} scenario - Scenario type
 * @returns {Object} Adjusted results
 */
export function calculateScenarioImpact(baseResults, scenario) {
  const scenarios = {
    'career-break': { contributionMultiplier: 0, duration: 24 }, // 2 years no contribution
    'salary-increase': { contributionMultiplier: 1.5, duration: 60 }, // 5 years higher salary
    'economic-crisis': { returnAdjustment: -3, duration: 36 }, // 3 years poor returns
    'delayed-retirement': { retirementAgeAdd: 5, duration: null }
  };

  const scenarioData = scenarios[scenario];
  if (!scenarioData) return baseResults;

  // Apply scenario adjustments
  // This is a simplified version - in production would rerun simulation
  let adjustedMedian = baseResults.median;
  
  if (scenario === 'career-break') {
    adjustedMedian *= 0.92; // Approximate impact
  } else if (scenario === 'salary-increase') {
    adjustedMedian *= 1.15;
  } else if (scenario === 'economic-crisis') {
    adjustedMedian *= 0.85;
  } else if (scenario === 'delayed-retirement') {
    adjustedMedian *= 1.35;
  }

  return {
    ...baseResults,
    median: adjustedMedian,
    scenarioApplied: scenario
  };
}

