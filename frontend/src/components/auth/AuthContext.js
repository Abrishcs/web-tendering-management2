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

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const savedToken = localStorage.getItem('token');
    
    console.log('AuthContext - Checking saved auth:', { savedUser: !!savedUser, savedToken: !!savedToken });
    
    if (savedUser && savedToken) {
      try {
        const userData = JSON.parse(savedUser);
        console.log('AuthContext - Restored user:', userData);
        setUser(userData);
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 1000));

      // 1) Check locally stored employees created by admin (for mock/demo auth)
      const createdUsersRaw = localStorage.getItem('wsu_created_users');
      if (createdUsersRaw) {
        try {
          const createdUsers = JSON.parse(createdUsersRaw);
          const matched = Array.isArray(createdUsers)
            ? createdUsers.find(u => u.email === email && u.password === password)
            : null;
          if (matched) {
            const userFromStore = {
              id: matched.id || 1,
              email: matched.email,
              username: matched.email.split('@')[0],
              role: matched.role,
              profile: matched.profile || { fullName: matched.fullName || matched.email.split('@')[0], company: matched.company || 'Wolaita Sodo University' }
            };
            localStorage.setItem('user', JSON.stringify(userFromStore));
            localStorage.setItem('token', `mock-${userFromStore.role}-token`);
            setUser(userFromStore);
            return { success: true, user: userFromStore };
          }
        } catch (e) {
          console.warn('Failed to parse wsu_created_users:', e);
        }
      }

      // 2) Check built-in demo users (for quick testing)
      const demoUsers = [
        { email: 'admin@wsu.edu.et', password: 'password', role: 'admin', profile: { fullName: 'System Administrator', company: 'Wolaita Sodo University' } },
        { email: 'purchase@wsu.edu.et', password: 'password', role: 'purchasing_officer', profile: { fullName: 'Purchase Officer', company: 'Wolaita Sodo University' } },
        { email: 'finance@wsu.edu.et', password: 'password', role: 'finance_officer', profile: { fullName: 'Finance Officer', company: 'Wolaita Sodo University' } },
        { email: 'committee@wsu.edu.et', password: 'password', role: 'tender_committee', profile: { fullName: 'Tender Committee Member', company: 'Wolaita Sodo University' } },
        { email: 'technical@wsu.edu.et', password: 'password', role: 'technical_evaluator', profile: { fullName: 'Technical Evaluator', company: 'Wolaita Sodo University' } },
        { email: 'bidder@company.com', password: 'password', role: 'bidder', profile: { fullName: 'Vendor Representative', company: 'ABC Supplies Ltd' } }
      ];

      const demoMatch = demoUsers.find(u => u.email === email && u.password === password);
      if (demoMatch) {
        const userFromDemo = {
          id: 1,
          email: demoMatch.email,
          username: demoMatch.email.split('@')[0],
          role: demoMatch.role,
          profile: demoMatch.profile
        };
        localStorage.setItem('user', JSON.stringify(userFromDemo));
        localStorage.setItem('token', `mock-${userFromDemo.role}-token`);
        setUser(userFromDemo);
        return { success: true, user: userFromDemo };
      }

      // 3) No match found: reject login
      return { success: false, error: 'Invalid email or password' };
    } catch (error) {
      console.error('AuthContext - Login error:', error);
      return { success: false, error: 'Login failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    loading,
    // Add a method to refresh user from localStorage
    refreshUser: () => {
      const savedUser = localStorage.getItem('user');
      const savedToken = localStorage.getItem('token');
      if (savedUser && savedToken) {
        try {
          const userData = JSON.parse(savedUser);
          setUser(userData);
          return userData;
        } catch (error) {
          console.error('Error refreshing user:', error);
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          setUser(null);
          return null;
        }
      }
      return null;
    }
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
