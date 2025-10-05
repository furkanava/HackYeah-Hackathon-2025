// Real Database Manager using localStorage
class RealDatabase {
  constructor() {
    this.storageKeys = {
      users: 'zus_admin_users',
      calculations: 'zus_admin_calculations',
      stats: 'zus_admin_stats'
    };
  }

  // User Management
  async getUsers() {
    try {
      const users = JSON.parse(localStorage.getItem(this.storageKeys.users) || '[]');
      return users;
    } catch (error) {
      console.error('Error getting users:', error);
      return [];
    }
  }

  async createUser(userData) {
    try {
      const users = await this.getUsers();
      const newUser = {
        id: Date.now().toString(),
        ...userData,
        createdAt: new Date().toISOString(),
        status: 'active',
        calculations: 0
      };
      users.push(newUser);
      localStorage.setItem(this.storageKeys.users, JSON.stringify(users));
      return newUser;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  async updateUser(userId, userData) {
    try {
      const users = await this.getUsers();
      const userIndex = users.findIndex(user => user.id === userId);
      if (userIndex !== -1) {
        users[userIndex] = { ...users[userIndex], ...userData, updatedAt: new Date().toISOString() };
        localStorage.setItem(this.storageKeys.users, JSON.stringify(users));
        return users[userIndex];
      }
      throw new Error('User not found');
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  async deleteUser(userId) {
    try {
      const users = await this.getUsers();
      const filteredUsers = users.filter(user => user.id !== userId);
      localStorage.setItem(this.storageKeys.users, JSON.stringify(filteredUsers));
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }

  // Calculation Management
  async getCalculations() {
    try {
      const calculations = JSON.parse(localStorage.getItem(this.storageKeys.calculations) || '[]');
      return calculations;
    } catch (error) {
      console.error('Error getting calculations:', error);
      return [];
    }
  }

  async saveCalculation(calculationData) {
    try {
      const calculations = await this.getCalculations();
      const newCalculation = {
        id: Date.now().toString(),
        ...calculationData,
        timestamp: new Date().toISOString(),
        date: new Date().toLocaleDateString('pl-PL'),
        time: new Date().toLocaleTimeString('pl-PL')
      };
      calculations.unshift(newCalculation); // Add to beginning
      
      // Keep only last 1000 calculations
      if (calculations.length > 1000) {
        calculations.splice(1000);
      }
      
      localStorage.setItem(this.storageKeys.calculations, JSON.stringify(calculations));
      
      // Update user calculation count
      if (calculationData.userId) {
        await this.incrementUserCalculations(calculationData.userId);
      }
      
      return newCalculation;
    } catch (error) {
      console.error('Error saving calculation:', error);
      throw error;
    }
  }

  async incrementUserCalculations(userId) {
    try {
      const users = await this.getUsers();
      const userIndex = users.findIndex(user => user.id === userId);
      if (userIndex !== -1) {
        users[userIndex].calculations = (users[userIndex].calculations || 0) + 1;
        users[userIndex].lastActivity = new Date().toISOString();
        localStorage.setItem(this.storageKeys.users, JSON.stringify(users));
      }
    } catch (error) {
      console.error('Error incrementing user calculations:', error);
    }
  }

  // Statistics
  async getSystemStats() {
    try {
      const users = await this.getUsers();
      const calculations = await this.getCalculations();
      
      const stats = {
        totalUsers: users.length,
        activeUsers: users.filter(user => user.status === 'active').length,
        totalCalculations: calculations.length,
        todayCalculations: calculations.filter(calc => {
          const today = new Date().toDateString();
          return new Date(calc.timestamp).toDateString() === today;
        }).length,
        thisWeekCalculations: calculations.filter(calc => {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return new Date(calc.timestamp) > weekAgo;
        }).length,
        averageCalculationsPerUser: users.length > 0 ? (calculations.length / users.length).toFixed(2) : 0,
        uptime: '99.9%',
        lastUpdate: new Date().toISOString()
      };
      
      localStorage.setItem(this.storageKeys.stats, JSON.stringify(stats));
      return stats;
    } catch (error) {
      console.error('Error getting system stats:', error);
      return {
        totalUsers: 0,
        activeUsers: 0,
        totalCalculations: 0,
        todayCalculations: 0,
        thisWeekCalculations: 0,
        averageCalculationsPerUser: 0,
        uptime: '99.9%',
        lastUpdate: new Date().toISOString()
      };
    }
  }

  // Search and Filter
  async searchUsers(query, status = 'all') {
    try {
      const users = await this.getUsers();
      return users.filter(user => {
        const matchesSearch = user.name?.toLowerCase().includes(query.toLowerCase()) ||
                             user.email?.toLowerCase().includes(query.toLowerCase());
        const matchesStatus = status === 'all' || user.status === status;
        return matchesSearch && matchesStatus;
      });
    } catch (error) {
      console.error('Error searching users:', error);
      return [];
    }
  }

  async getCalculationsByUser(userId) {
    try {
      const calculations = await this.getCalculations();
      return calculations.filter(calc => calc.userId === userId);
    } catch (error) {
      console.error('Error getting calculations by user:', error);
      return [];
    }
  }

  // Export Data
  async exportUsers() {
    try {
      const users = await this.getUsers();
      return users.map(user => ({
        'Name': user.name || 'N/A',
        'Email': user.email || 'N/A',
        'Age': user.age || 0,
        'Salary': user.salary || 0,
        'Pension Forecast': user.pensionForecast || 0,
        'Status': user.status || 'Active',
        'Calculations': user.calculations || 0,
        'Created At': user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A',
        'Last Activity': user.lastActivity ? new Date(user.lastActivity).toLocaleDateString() : 'N/A'
      }));
    } catch (error) {
      console.error('Error exporting users:', error);
      return [];
    }
  }

  async exportCalculations() {
    try {
      const calculations = await this.getCalculations();
      return calculations.map(calc => ({
        'Date': calc.date || 'N/A',
        'Time': calc.time || 'N/A',
        'User ID': calc.userId || 'Anonymous',
        'Expected Pension': calc.input?.expectedPension || 0,
        'Age': calc.input?.age || 0,
        'Gender': calc.input?.gender === 'male' ? 'Male' : 'Female',
        'Salary': calc.input?.grossSalary || 0,
        'Sick Leave Included': calc.input?.includeSickLeave ? 'Yes' : 'No',
        'ZUS Account Funds': calc.input?.zusAccountFunds || 0,
        'ZUS Sub Account Funds': calc.input?.zusSubAccountFunds || 0,
        'Actual Pension': calc.result?.forecast?.toFixed(2) || 0,
        'Real Pension': calc.result?.realPension?.toFixed(2) || 0,
        'Postal Code': calc.postalCode || 'Not provided'
      }));
    } catch (error) {
      console.error('Error exporting calculations:', error);
      return [];
    }
  }

  // Initialize with sample data if empty
  async initializeSampleData() {
    try {
      const users = await this.getUsers();
      if (users.length === 0) {
        // Add sample users
        const sampleUsers = [
          {
            id: '1',
            name: 'Jan Kowalski',
            email: 'jan.kowalski@email.com',
            age: 35,
            salary: 8000,
            pensionForecast: 4200,
            status: 'active',
            calculations: 5,
            createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
            lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
          },
          {
            id: '2',
            name: 'Anna Nowak',
            email: 'anna.nowak@email.com',
            age: 28,
            salary: 6500,
            pensionForecast: 3800,
            status: 'active',
            calculations: 3,
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            lastActivity: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
          },
          {
            id: '3',
            name: 'Piotr Wiśniewski',
            email: 'piotr.wisniewski@email.com',
            age: 42,
            salary: 12000,
            pensionForecast: 6800,
            status: 'active',
            calculations: 8,
            createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            lastActivity: new Date(Date.now() - 30 * 60 * 1000).toISOString()
          }
        ];
        
        localStorage.setItem(this.storageKeys.users, JSON.stringify(sampleUsers));
        
        // Add sample calculations
        const sampleCalculations = [
          {
            id: '1',
            userId: '1',
            input: { age: 35, gender: 'male', grossSalary: 8000, expectedPension: 5000 },
            result: { forecast: 4200, realPension: 4000 },
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
            date: new Date(Date.now() - 2 * 60 * 60 * 1000).toLocaleDateString('pl-PL'),
            time: new Date(Date.now() - 2 * 60 * 60 * 1000).toLocaleTimeString('pl-PL')
          },
          {
            id: '2',
            userId: '2',
            input: { age: 28, gender: 'female', grossSalary: 6500, expectedPension: 4000 },
            result: { forecast: 3800, realPension: 3600 },
            timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
            date: new Date(Date.now() - 1 * 60 * 60 * 1000).toLocaleDateString('pl-PL'),
            time: new Date(Date.now() - 1 * 60 * 60 * 1000).toLocaleTimeString('pl-PL')
          }
        ];
        
        localStorage.setItem(this.storageKeys.calculations, JSON.stringify(sampleCalculations));
      }
    } catch (error) {
      console.error('Error initializing sample data:', error);
    }
  }
}

// Create singleton instance
const realDatabase = new RealDatabase();

// Initialize sample data on first load
realDatabase.initializeSampleData();

export default realDatabase;

