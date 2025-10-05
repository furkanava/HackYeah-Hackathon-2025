/**
 * MOCK DATABASE FOR ADMIN PANEL
 * Simulates real database functionality for user management
 */

// Mock user data
let users = [
  {
    id: 1,
    name: "Jan Kowalski",
    email: "jan.kowalski@email.com",
    age: 35,
    gender: "male",
    salary: 8500,
    pensionForecast: 4200,
    lastLogin: "2025-01-15T10:30:00Z",
    status: "active",
    calculations: 12,
    joinDate: "2024-03-15T00:00:00Z"
  },
  {
    id: 2,
    name: "Anna Nowak",
    email: "anna.nowak@email.com",
    age: 28,
    gender: "female",
    salary: 7200,
    pensionForecast: 3800,
    lastLogin: "2025-01-14T16:45:00Z",
    status: "active",
    calculations: 8,
    joinDate: "2024-05-20T00:00:00Z"
  },
  {
    id: 3,
    name: "Piotr Wiśniewski",
    email: "piotr.wisniewski@email.com",
    age: 42,
    gender: "male",
    salary: 12000,
    pensionForecast: 6800,
    lastLogin: "2025-01-13T09:15:00Z",
    status: "active",
    calculations: 25,
    joinDate: "2024-01-10T00:00:00Z"
  },
  {
    id: 4,
    name: "Maria Zielińska",
    email: "maria.zielinska@email.com",
    age: 31,
    gender: "female",
    salary: 6500,
    pensionForecast: 3200,
    lastLogin: "2025-01-12T14:20:00Z",
    status: "inactive",
    calculations: 5,
    joinDate: "2024-07-08T00:00:00Z"
  },
  {
    id: 5,
    name: "Tomasz Kaczmarek",
    email: "tomasz.kaczmarek@email.com",
    age: 38,
    gender: "male",
    salary: 9500,
    pensionForecast: 4800,
    lastLogin: "2025-01-15T11:30:00Z",
    status: "active",
    calculations: 18,
    joinDate: "2024-02-28T00:00:00Z"
  }
];

// Mock calculation history
let calculations = [
  {
    id: 1,
    userId: 1,
    timestamp: "2025-01-15T10:30:00Z",
    inputData: {
      age: 35,
      salary: 8500,
      retirementAge: 65,
      expectedPension: 5000
    },
    results: {
      forecast: 4200,
      realPension: 3800,
      riskScore: 0.15
    }
  },
  {
    id: 2,
    userId: 2,
    timestamp: "2025-01-14T16:45:00Z",
    inputData: {
      age: 28,
      salary: 7200,
      retirementAge: 60,
      expectedPension: 4000
    },
    results: {
      forecast: 3800,
      realPension: 3500,
      riskScore: 0.08
    }
  }
];

// Mock system statistics
let systemStats = {
  totalUsers: 0,
  activeUsers: 0,
  totalCalculations: 0,
  averagePension: 0,
  systemUptime: "99.9%",
  lastBackup: "2025-01-15T02:00:00Z"
};

// Database functions
export const mockDatabase = {
  // User management
  getUsers: () => {
    systemStats.totalUsers = users.length;
    systemStats.activeUsers = users.filter(u => u.status === 'active').length;
    return Promise.resolve(users);
  },

  getUserById: (id) => {
    const user = users.find(u => u.id === parseInt(id));
    return Promise.resolve(user || null);
  },

  createUser: (userData) => {
    const newUser = {
      id: Math.max(...users.map(u => u.id)) + 1,
      ...userData,
      status: "active",
      calculations: 0,
      joinDate: new Date().toISOString()
    };
    users.push(newUser);
    return Promise.resolve(newUser);
  },

  updateUser: (id, userData) => {
    const index = users.findIndex(u => u.id === parseInt(id));
    if (index !== -1) {
      users[index] = { ...users[index], ...userData };
      return Promise.resolve(users[index]);
    }
    return Promise.reject(new Error('User not found'));
  },

  deleteUser: (id) => {
    const index = users.findIndex(u => u.id === parseInt(id));
    if (index !== -1) {
      const deletedUser = users.splice(index, 1)[0];
      return Promise.resolve(deletedUser);
    }
    return Promise.reject(new Error('User not found'));
  },

  // Calculations
  getCalculations: () => {
    systemStats.totalCalculations = calculations.length;
    return Promise.resolve(calculations);
  },

  getCalculationsByUser: (userId) => {
    const userCalculations = calculations.filter(c => c.userId === parseInt(userId));
    return Promise.resolve(userCalculations);
  },

  addCalculation: (calculationData) => {
    const newCalculation = {
      id: Math.max(...calculations.map(c => c.id)) + 1,
      ...calculationData,
      timestamp: new Date().toISOString()
    };
    calculations.push(newCalculation);
    
    // Update user's calculation count
    const user = users.find(u => u.id === calculationData.userId);
    if (user) {
      user.calculations += 1;
    }
    
    return Promise.resolve(newCalculation);
  },

  // Statistics
  getSystemStats: () => {
    const totalPension = users.reduce((sum, user) => sum + user.pensionForecast, 0);
    systemStats.averagePension = totalPension / users.length;
    return Promise.resolve(systemStats);
  },

  // Search and filter
  searchUsers: (query) => {
    const filteredUsers = users.filter(user => 
      user.name.toLowerCase().includes(query.toLowerCase()) ||
      user.email.toLowerCase().includes(query.toLowerCase())
    );
    return Promise.resolve(filteredUsers);
  },

  filterUsersByStatus: (status) => {
    const filteredUsers = users.filter(user => user.status === status);
    return Promise.resolve(filteredUsers);
  },

  // Analytics
  getAnalytics: () => {
    const ageGroups = {
      '18-25': users.filter(u => u.age >= 18 && u.age <= 25).length,
      '26-35': users.filter(u => u.age >= 26 && u.age <= 35).length,
      '36-45': users.filter(u => u.age >= 36 && u.age <= 45).length,
      '46-55': users.filter(u => u.age >= 46 && u.age <= 55).length,
      '55+': users.filter(u => u.age > 55).length
    };

    const salaryRanges = {
      'below_5000': users.filter(u => u.salary < 5000).length,
      '5000_8000': users.filter(u => u.salary >= 5000 && u.salary < 8000).length,
      '8000_12000': users.filter(u => u.salary >= 8000 && u.salary < 12000).length,
      'above_12000': users.filter(u => u.salary >= 12000).length
    };

    return Promise.resolve({
      ageGroups,
      salaryRanges,
      genderDistribution: {
        male: users.filter(u => u.gender === 'male').length,
        female: users.filter(u => u.gender === 'female').length
      },
      averageAge: users.reduce((sum, u) => sum + u.age, 0) / users.length,
      averageSalary: users.reduce((sum, u) => sum + u.salary, 0) / users.length,
      averagePension: users.reduce((sum, u) => sum + u.pensionForecast, 0) / users.length
    });
  }
};

export default mockDatabase;

