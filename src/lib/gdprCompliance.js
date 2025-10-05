/**
 * GDPR Compliance Features
 * Ensures compliance with General Data Protection Regulation
 */

/**
 * Data categories and processing purposes
 */
export const DATA_CATEGORIES = {
  personal: {
    name: 'Personal Data',
    includes: ['age', 'gender', 'postalCode', 'birthYear'],
    purpose: 'Pension calculation and demographic analysis',
    legalBasis: 'Legitimate interest for pension planning'
  },
  financial: {
    name: 'Financial Data',
    includes: ['grossSalary', 'zusAccountFunds', 'zusSubAccountFunds'],
    purpose: 'Pension benefit calculation',
    legalBasis: 'Contract performance for pension services'
  },
  health: {
    name: 'Health Data',
    includes: ['lifeExpectancy', 'healthStatus', 'disabilityStatus'],
    purpose: 'Life expectancy and health impact calculations',
    legalBasis: 'Explicit consent for health data processing'
  },
  behavioral: {
    name: 'Behavioral Data',
    includes: ['retirementPersonality', 'riskProfile', 'preferences'],
    purpose: 'Personalized recommendations and risk assessment',
    legalBasis: 'Consent for behavioral analysis'
  }
};

/**
 * Data retention periods
 */
export const DATA_RETENTION = {
  calculationData: {
    period: '7 years',
    reason: 'Tax and social security compliance requirements',
    autoDelete: true
  },
  userPreferences: {
    period: '2 years',
    reason: 'Service improvement and personalization',
    autoDelete: true
  },
  analyticsData: {
    period: '1 year',
    reason: 'Statistical analysis and service optimization',
    autoDelete: true
  },
  consentRecords: {
    period: '5 years',
    reason: 'Legal compliance and audit requirements',
    autoDelete: false
  }
};

/**
 * User rights under GDPR
 */
export const USER_RIGHTS = {
  access: {
    name: 'Right of Access',
    description: 'Request a copy of all personal data we hold about you',
    implementation: 'generateDataExport'
  },
  rectification: {
    name: 'Right to Rectification',
    description: 'Correct inaccurate or incomplete personal data',
    implementation: 'updateUserData'
  },
  erasure: {
    name: 'Right to Erasure',
    description: 'Request deletion of personal data',
    implementation: 'deleteUserData'
  },
  portability: {
    name: 'Right to Data Portability',
    description: 'Receive data in a structured, machine-readable format',
    implementation: 'exportUserData'
  },
  restriction: {
    name: 'Right to Restriction of Processing',
    description: 'Limit how we process your data',
    implementation: 'restrictDataProcessing'
  },
  objection: {
    name: 'Right to Object',
    description: 'Object to processing based on legitimate interests',
    implementation: 'objectToProcessing'
  }
};

/**
 * Consent management
 */
export class ConsentManager {
  constructor() {
    this.consents = this.loadConsents();
  }

  loadConsents() {
    const stored = localStorage.getItem('gdpr_consents');
    return stored ? JSON.parse(stored) : {};
  }

  saveConsents() {
    localStorage.setItem('gdpr_consents', JSON.stringify(this.consents));
  }

  giveConsent(category, purpose, timestamp = new Date().toISOString()) {
    this.consents[category] = {
      given: true,
      purpose,
      timestamp,
      version: '1.0'
    };
    this.saveConsents();
  }

  withdrawConsent(category) {
    if (this.consents[category]) {
      this.consents[category].withdrawn = true;
      this.consents[category].withdrawalTimestamp = new Date().toISOString();
      this.saveConsents();
    }
  }

  hasConsent(category) {
    const consent = this.consents[category];
    return consent && consent.given && !consent.withdrawn;
  }

  getConsentHistory() {
    return Object.entries(this.consents).map(([category, data]) => ({
      category,
      ...data
    }));
  }
}

/**
 * Data anonymization utilities
 */
export const anonymizeData = {
  /**
   * Anonymize personal identifiers
   */
  anonymizePersonal: (data) => {
    const anonymized = { ...data };
    delete anonymized.name;
    delete anonymized.email;
    delete anonymized.phone;
    anonymized.userId = `user_${Math.random().toString(36).substr(2, 9)}`;
    return anonymized;
  },

  /**
   * Pseudonymize sensitive data
   */
  pseudonymize: (data, key) => {
    const hash = btoa(JSON.stringify(data)).substr(0, 8);
    return `${key}_${hash}`;
  },

  /**
   * Aggregate data for analytics
   */
  aggregate: (dataArray) => {
    return {
      count: dataArray.length,
      averageAge: dataArray.reduce((sum, d) => sum + d.age, 0) / dataArray.length,
      genderDistribution: dataArray.reduce((acc, d) => {
        acc[d.gender] = (acc[d.gender] || 0) + 1;
        return acc;
      }, {}),
      averageSalary: dataArray.reduce((sum, d) => sum + d.grossSalary, 0) / dataArray.length
    };
  }
};

/**
 * Privacy by design features
 */
export const privacyByDesign = {
  /**
   * Data minimization - only collect necessary data
   */
  minimizeData: (formData) => {
    const essential = {
      age: formData.age,
      gender: formData.gender,
      grossSalary: formData.grossSalary,
      retirementAge: formData.retirementAge
    };
    return essential;
  },

  /**
   * Purpose limitation - use data only for stated purposes
   */
  limitPurpose: (data, allowedPurposes) => {
    return {
      ...data,
      processingPurposes: allowedPurposes,
      lastUsed: new Date().toISOString()
    };
  },

  /**
   * Storage limitation - implement automatic deletion
   */
  scheduleDeletion: (data, retentionPeriod) => {
    const deletionDate = new Date();
    deletionDate.setFullYear(deletionDate.getFullYear() + retentionPeriod);
    
    return {
      ...data,
      deletionDate: deletionDate.toISOString(),
      autoDelete: true
    };
  }
};

/**
 * Data breach notification
 */
export const breachNotification = {
  /**
   * Simulate data breach detection
   */
  detectBreach: (systemLogs) => {
    const suspiciousActivities = systemLogs.filter(log => 
      log.type === 'unauthorized_access' || 
      log.type === 'data_export' ||
      log.type === 'bulk_download'
    );
    
    return suspiciousActivities.length > 0;
  },

  /**
   * Generate breach notification
   */
  generateNotification: (breachDetails) => {
    return {
      incidentId: `BR-${Date.now()}`,
      timestamp: new Date().toISOString(),
      severity: breachDetails.severity || 'medium',
      affectedData: breachDetails.affectedData || [],
      mitigation: breachDetails.mitigation || 'Immediate access revocation',
      notificationRequired: breachDetails.affectedUsers > 100,
      dpaNotification: breachDetails.affectedUsers > 1000
    };
  }
};

/**
 * Data processing records
 */
export class ProcessingRecord {
  constructor() {
    this.records = this.loadRecords();
  }

  loadRecords() {
    const stored = localStorage.getItem('processing_records');
    return stored ? JSON.parse(stored) : [];
  }

  saveRecords() {
    localStorage.setItem('processing_records', JSON.stringify(this.records));
  }

  addRecord(processing) {
    const record = {
      id: `PR-${Date.now()}`,
      timestamp: new Date().toISOString(),
      purpose: processing.purpose,
      legalBasis: processing.legalBasis,
      dataCategories: processing.dataCategories,
      retentionPeriod: processing.retentionPeriod,
      recipients: processing.recipients || [],
      transfers: processing.transfers || []
    };
    
    this.records.push(record);
    this.saveRecords();
    return record;
  }

  getRecords() {
    return this.records;
  }

  deleteRecord(recordId) {
    this.records = this.records.filter(r => r.id !== recordId);
    this.saveRecords();
  }
}

/**
 * Cookie consent management
 */
export const cookieConsent = {
  categories: {
    necessary: {
      name: 'Necessary Cookies',
      description: 'Essential for the website to function properly',
      required: true
    },
    analytics: {
      name: 'Analytics Cookies',
      description: 'Help us understand how visitors interact with our website',
      required: false
    },
    marketing: {
      name: 'Marketing Cookies',
      description: 'Used to track visitors across websites for advertising',
      required: false
    },
    preferences: {
      name: 'Preference Cookies',
      description: 'Remember your choices and preferences',
      required: false
    }
  },

  getConsent: () => {
    return JSON.parse(localStorage.getItem('cookie_consent') || '{}');
  },

  setConsent: (consents) => {
    localStorage.setItem('cookie_consent', JSON.stringify({
      ...consents,
      timestamp: new Date().toISOString(),
      version: '1.0'
    }));
  },

  hasConsent: (category) => {
    const consent = cookieConsent.getConsent();
    return consent[category] === true;
  }
};

/**
 * Export all GDPR utilities
 */
export const gdprUtils = {
  ConsentManager,
  ProcessingRecord,
  DATA_CATEGORIES,
  DATA_RETENTION,
  USER_RIGHTS,
  anonymizeData,
  privacyByDesign,
  breachNotification,
  cookieConsent
};
