import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    pendingApprovals: 0,
    activeTenders: 0,
    totalRevenue: 'ETB 0',
    systemUptime: '99.8%'
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Get token from localStorage
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Fetch all data in parallel
      const [usersRes, pendingRes, tendersRes, paymentsRes] = await Promise.all([
        fetch('http://localhost:5000/api/users', { headers }),
        fetch('http://localhost:5000/api/users/pending', { headers }),
        fetch('http://localhost:5000/api/tenders', { headers }),
        fetch('http://localhost:5000/api/payments', { headers })
      ]);

      const usersData = await usersRes.json();
      const pendingData = await pendingRes.json();
      const tendersData = await tendersRes.json();
      const paymentsData = await paymentsRes.json();

      // Calculate statistics
      const totalUsers = usersData.success ? usersData.data.length : 0;
      const pendingApprovals = pendingData.success ? pendingData.data.length : 0;
      const activeTenders = tendersData.success 
        ? tendersData.data.filter(t => t.status === 'open' || t.status === 'published').length 
        : 0;
      
      // Calculate total revenue from completed payments
      let totalRevenueAmount = 0;
      if (paymentsData.success) {
        totalRevenueAmount = paymentsData.data
          .filter(p => p.status === 'completed' || p.status === 'approved')
          .reduce((sum, p) => sum + (p.amount || 0), 0);
      }
      
      // Format revenue
      const formatRevenue = (amount) => {
        if (amount >= 1000000) {
          return `ETB ${(amount / 1000000).toFixed(1)}M`;
        } else if (amount >= 1000) {
          return `ETB ${(amount / 1000).toFixed(1)}K`;
        }
        return `ETB ${amount.toFixed(0)}`;
      };

      setAdminStats({
        totalUsers,
        pendingApprovals,
        activeTenders,
        totalRevenue: formatRevenue(totalRevenueAmount),
        systemUptime: '99.8%'
      });

      // Generate recent activities from real data
      const activities = [];
      
      // Add recent user registrations
      if (usersData.success && usersData.data.length > 0) {
        usersData.data.forEach(u => {
          const date = new Date(u.registeredAt || u.createdAt);
          const timeAgo = getTimeAgo(date);
          activities.push({
            id: `user-${u._id}`,
            action: 'New user registration',
            user: u.profile?.fullName || u.profile?.company || u.email,
            time: timeAgo,
            timestamp: date.getTime(),
            type: 'user'
          });
        });
      }

      // Add recent tenders
      if (tendersData.success && tendersData.data.length > 0) {
        tendersData.data.forEach(t => {
          const date = new Date(t.createdAt || t.publishedAt);
          const timeAgo = getTimeAgo(date);
          activities.push({
            id: `tender-${t._id}`,
            action: 'Tender published',
            user: t.createdBy || 'System',
            time: timeAgo,
            timestamp: date.getTime(),
            type: 'tender'
          });
        });
      }

      // Add recent payments
      if (paymentsData.success && paymentsData.data.length > 0) {
        paymentsData.data
          .filter(p => p.status === 'completed' || p.status === 'approved')
          .forEach(p => {
            const date = new Date(p.processedAt || p.submittedAt);
            const timeAgo = getTimeAgo(date);
            activities.push({
              id: `payment-${p._id}`,
              action: 'Payment processed',
              user: p.bidderName || 'Finance Department',
              time: timeAgo,
              timestamp: date.getTime(),
              type: 'payment'
            });
          });
      }

      // Sort by timestamp (most recent first) and take most recent 4
      const sortedActivities = activities
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 4);
      setRecentActivities(sortedActivities);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Keep default/empty values on error
    } finally {
      setLoading(false);
    }
  };

  const getTimeAgo = (date) => {
    if (!date) return 'Recently';
    try {
      const dateObj = date instanceof Date ? date : new Date(date);
      if (isNaN(dateObj.getTime())) return 'Recently';
      
      const now = new Date();
      const diffMs = now - dateObj;
      
      if (diffMs < 0) return 'Recently'; // Future dates
      
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) {
        return 'Just now';
      } else if (diffMins < 60) {
        return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
      } else if (diffHours < 24) {
        return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
      } else {
        return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
      }
    } catch (error) {
      return 'Recently';
    }
  };

  const quickActions = [
    { title: 'User Management', description: 'Manage all system users', icon: '👥', link: '/dashboard/admin/users', color: '#00B8A9' },
    { title: 'Complaint Management', description: 'Handle user complaints', icon: '📝', link: '/dashboard/admin/complaints', color: '#00B8A9' },
    { title: 'Employee Registration', description: 'Register new employees', icon: '👤', link: '/dashboard/admin/employees', color: '#00B8A9' },
    { title: 'Bidder Approvals', description: 'Approve bidder registrations', icon: '✅', link: '/dashboard/admin/bidder-approvals', color: '#00B8A9' }
  ];

  const StatCard = ({ title, value, color, icon, description }) => (
    <div style={{
      backgroundColor: '#FFFFFF',
      padding: '24px',
      borderRadius: '12px',
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
      borderLeft: `4px solid ${color}`,
      height: '100%',
      border: '1px solid #F5F7FA'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ fontSize: '0.875rem', fontWeight: '500', color: '#666666', margin: '0 0 8px 0' }}>
            {title}
          </h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: color, margin: '0 0 4px 0' }}>
            {value}
          </p>
          <p style={{ fontSize: '0.75rem', color: '#666666', margin: 0 }}>
            {description}
          </p>
        </div>
        <div style={{ fontSize: '2.5rem' }}>
          {icon}
        </div>
      </div>
    </div>
  );

  const QuickActionCard = ({ title, description, icon, link, color }) => (
    <Link to={link} style={{ textDecoration: 'none' }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        padding: '24px',
        borderRadius: '12px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
        border: `1px solid #F5F7FA`,
        height: '100%',
        transition: 'all 0.3s ease',
        cursor: 'pointer'
      }}
      onMouseEnter={(e) => {
        e.target.style.transform = 'translateY(-2px)';
        e.target.style.boxShadow = '0 8px 25px rgba(0, 184, 169, 0.15)';
        e.target.style.borderColor = '#00B8A9';
      }}
      onMouseLeave={(e) => {
        e.target.style.transform = 'translateY(0)';
        e.target.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)';
        e.target.style.borderColor = '#F5F7FA';
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            backgroundColor: '#00B8A9',
            color: 'white',
            width: '60px',
            height: '60px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem'
          }}>
            {icon}
          </div>
          <div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
              {title}
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
              {description}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );

  if (loading) {
    return (
      <div style={{ 
        maxWidth: '1200px', 
        margin: '0 auto',
        backgroundColor: '#F5F7FA',
        minHeight: '100vh',
        padding: '24px',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
          <p style={{ color: '#666666', fontSize: '1.125rem' }}>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      maxWidth: '1200px', 
      margin: '0 auto',
      backgroundColor: '#F5F7FA',
      minHeight: '100vh',
      padding: '24px'
    }}>
      {/* Welcome Section */}
      <div style={{
        backgroundColor: '#FFFFFF',
        padding: '32px',
        borderRadius: '12px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
        marginBottom: '32px',
        border: '1px solid #F5F7FA'
      }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 'bold', color: '#333333', margin: '0 0 8px 0' }}>
          Welcome back, {user?.profile?.fullName}! 👋
        </h1>
        <p style={{ color: '#666666', margin: 0, fontSize: '1.125rem' }}>
          System Administrator Dashboard - Monitor and manage the complete tendering system
        </p>
      </div>

      {/* Statistics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '24px',
        marginBottom: '32px'
      }}>
        <StatCard 
          title="Total Users" 
          value={adminStats.totalUsers} 
          color="#00B8A9"
          icon="👥"
          description="Registered users"
        />
        <StatCard 
          title="Pending Approvals" 
          value={adminStats.pendingApprovals} 
          color="#00B8A9"
          icon="⏳"
          description="Awaiting action"
        />
        <StatCard 
          title="Active Tenders" 
          value={adminStats.activeTenders} 
          color="#00B8A9"
          icon="📋"
          description="Open for bidding"
        />
        <StatCard 
          title="System Revenue" 
          value={adminStats.totalRevenue} 
          color="#00B8A9"
          icon="💰"
          description="Total collected"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px' }}>
        {/* Quick Actions */}
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#333333', margin: '0 0 20px 0' }}>
            Quick Actions
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '20px'
          }}>
            {quickActions.map((action, index) => (
              <QuickActionCard key={index} {...action} />
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#333333', margin: '0 0 20px 0' }}>
            Recent Activities
          </h2>
          <div style={{
            backgroundColor: '#FFFFFF',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
            border: '1px solid #F5F7FA'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {recentActivities.length > 0 ? (
                recentActivities.map((activity) => (
                  <div key={activity.id} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    padding: '12px',
                    backgroundColor: '#F5F7FA',
                    borderRadius: '8px'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '500', color: '#333333', fontSize: '0.875rem' }}>
                        {activity.action}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#666666', marginTop: '4px' }}>
                        {activity.user}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#666666', textAlign: 'right' }}>
                      {activity.time}
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '24px',
                  color: '#666666',
                  fontSize: '0.875rem'
                }}>
                  No recent activities to display
                </div>
              )}
            </div>
            
            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <Link to="/dashboard/admin/users" style={{
                color: '#00B8A9',
                fontSize: '0.875rem',
                fontWeight: '500',
                textDecoration: 'none'
              }}>
                View All Activities →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* System Status */}
      <div style={{ marginTop: '32px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '600', color: '#333333', margin: '0 0 20px 0' }}>
          System Status
        </h2>
        <div style={{
          backgroundColor: '#FFFFFF',
          padding: '24px',
          borderRadius: '12px',
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '20px',
          border: '1px solid #F5F7FA'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', color: '#00B8A9', marginBottom: '8px' }}>✅</div>
            <div style={{ fontWeight: '500', color: '#333333' }}>Web Server</div>
            <div style={{ fontSize: '0.875rem', color: '#666666' }}>Operational</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', color: '#00B8A9', marginBottom: '8px' }}>✅</div>
            <div style={{ fontWeight: '500', color: '#333333' }}>Database</div>
            <div style={{ fontSize: '0.875rem', color: '#666666' }}>Connected</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', color: '#00B8A9', marginBottom: '8px' }}>✅</div>
            <div style={{ fontWeight: '500', color: '#333333' }}>API Services</div>
            <div style={{ fontSize: '0.875rem', color: '#666666' }}>Running</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', color: '#00B8A9', marginBottom: '8px' }}>✅</div>
            <div style={{ fontWeight: '500', color: '#333333' }}>Security</div>
            <div style={{ fontSize: '0.875rem', color: '#666666' }}>Active</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;