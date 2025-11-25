import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Mock users database based on Use Case Diagram actors
  const mockUsers = [
    {
      id: 1,
      email: 'admin@wsu.edu.et',
      password: 'password',
      role: 'admin',
      profile: {
        fullName: 'System Administrator',
        company: 'Wolaita Sodo University',
        department: 'IT Department'
      }
    },
    {
      id: 2,
      email: 'purchase@wsu.edu.et',
      password: 'password',
      role: 'purchasing_officer',
      profile: {
        fullName: 'Purchase Officer',
        company: 'Wolaita Sodo University',
        department: 'Procurement Office'
      }
    },
    {
      id: 3,
      email: 'finance@wsu.edu.et',
      password: 'password',
      role: 'finance_officer',
      profile: {
        fullName: 'Finance Officer',
        company: 'Wolaita Sodo University',
        department: 'Finance Department'
      }
    },
    {
      id: 4,
      email: 'committee@wsu.edu.et',
      password: 'password',
      role: 'tender_committee',
      profile: {
        fullName: 'Tender Committee Member',
        company: 'Wolaita Sodo University',
        department: 'Procurement Committee'
      }
    },
    {
      id: 5,
      email: 'bidder@company.com',
      password: 'password',
      role: 'bidder',
      profile: {
        fullName: 'Vendor Representative',
        company: 'ABC Supplies Ltd',
        department: 'Sales'
      }
    },
    {
      id: 6,
      email: 'technical@wsu.edu.et',
      password: 'password',
      role: 'technical_evaluator',
      profile: {
        fullName: 'Technical Evaluator',
        company: 'Wolaita Sodo University',
        department: 'Technical Department'
      }
    }
  ];

  useEffect(() => {
    // Check if user is logged in (from localStorage)
    const savedUser = localStorage.getItem('wsu_tendering_user');
    console.log('Loading user from localStorage:', savedUser);
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      console.log('Parsed user from localStorage:', parsedUser);
      setUser(parsedUser);
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    
    try {
      console.log('Login attempt:', { email, password });
      console.log('Available users:', mockUsers.map(u => ({ email: u.email, role: u.role })));
      
      const foundUser = mockUsers.find(u => u.email === email && u.password === password);
      
      console.log('Found user:', foundUser);
      
      if (foundUser) {
        const userData = { ...foundUser };
        delete userData.password; // Don't store password in state
        console.log('Setting user data:', userData);
        setUser(userData);
        localStorage.setItem('wsu_tendering_user', JSON.stringify(userData));
        // Store a mock token for API authentication that encodes the role
        localStorage.setItem('token', `mock-${userData.role}-token`);
        setLoading(false);
        return { success: true };
      } else {
        setLoading(false);
        return { success: false, error: 'Invalid email or password' };
      }
    } catch (error) {
      setLoading(false);
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    console.log('Logging out user');
    setUser(null);
    localStorage.removeItem('wsu_tendering_user');
    localStorage.removeItem('token');
    // Clear all localStorage to prevent conflicts
    localStorage.clear();
  };

  const value = {
    user,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};