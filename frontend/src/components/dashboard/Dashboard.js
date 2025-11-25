import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  FaFileAlt, FaUsers, FaCheckCircle, FaClock, FaDollarSign, 
  FaTrophy, FaChartLine, FaBell, FaArrowRight, FaPlus, FaSyncAlt
} from 'react-icons/fa';
import { HiTrendingUp, HiTrendingDown } from 'react-icons/hi';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tenders, setTenders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:5000/api/tenders')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTenders(data.data);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const getStats = () => {
    const activeTenders = tenders.filter(t => t.status === 'open' || t.status === 'published').length;
    const closedTenders = tenders.filter(t => t.status === 'closed').length;
    const draftTenders = tenders.filter(t => t.status === 'draft').length;
    const totalBudget = tenders.reduce((sum, t) => sum + (t.budget || 0), 0);

    const baseStats = {
      activeTenders,
      totalBids: 0,
      completedTenders: closedTenders,
      budgetUtilization: '65%'
    };

    if (user?.role === 'bidder') {
      return {
        ...baseStats,
        myBids: 5,
        awardedTenders: 2,
        pendingEvaluation: 3
      };
    }

    if (user?.role === 'admin') {
      return {
        ...baseStats,
        totalUsers: 24,
        pendingApprovals: 8,
        systemRevenue: 'ETB 15.2M'
      };
    }

    if (user?.role === 'purchasing_officer') {
      return {
        ...baseStats,
        draftedTenders: draftTenders,
        underEvaluation: 6,
        budgetUtilization: '78%',
        totalTenders: tenders.length
      };
    }

    return baseStats;
  };

  const stats = getStats();

  const chartData = [
    { name: 'Mon', value: 4 },
    { name: 'Tue', value: 8 },
    { name: 'Wed', value: 6 },
    { name: 'Thu', value: 12 },
    { name: 'Fri', value: 10 },
    { name: 'Sat', value: 7 },
    { name: 'Sun', value: 9 }
  ];

  const pieData = [
    { name: 'Open', value: stats.activeTenders, color: '#10b981' },
    { name: 'Closed', value: stats.completedTenders, color: '#6b7280' },
    { name: 'Draft', value: stats.draftedTenders || 0, color: '#f59e0b' }
  ];

  const StatCard = ({ title, value, color, icon, trend, description }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02, y: -5 }}
      transition={{ duration: 0.3 }}
      style={{
        background: 'white',
        padding: '28px',
        borderRadius: '16px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        border: `2px solid ${color}20`,
        height: '100%'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '24px'
        }}>
          {icon}
        </div>
        {trend && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: trend > 0 ? '#10b981' : '#ef4444' }}>
            {trend > 0 ? <HiTrendingUp /> : <HiTrendingDown />}
            <span style={{ fontSize: '14px', fontWeight: '600' }}>{Math.abs(trend)}%</span>
          </div>
        )}
      </div>
      <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#6b7280', margin: '0 0 8px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {title}
      </h3>
      <p style={{ fontSize: '32px', fontWeight: 'bold', color: color, margin: '0 0 4px 0' }}>
        {value}
      </p>
      {description && (
        <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>
          {description}
        </p>
      )}
    </motion.div>
  );

  const QuickActionButton = ({ icon, title, description, color, onClick, to }) => (
    <motion.div
      whileHover={{ scale: 1.02, y: -5 }}
      whileTap={{ scale: 0.98 }}
    >
      {to ? (
        <Link to={to} style={{ textDecoration: 'none', display: 'block' }}>
          <div style={{
            background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
            color: 'white',
            padding: '24px',
            borderRadius: '16px',
            cursor: 'pointer',
            boxShadow: `0 10px 30px ${color}40`,
            transition: 'all 0.3s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>{icon}</div>
            <h4 style={{ fontSize: '16px', fontWeight: '700', margin: '0 0 8px 0' }}>{title}</h4>
            <p style={{ fontSize: '12px', opacity: 0.9, margin: 0 }}>{description}</p>
          </div>
        </Link>
      ) : (
        <div 
          onClick={onClick}
          style={{
            background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
            color: 'white',
            padding: '24px',
            borderRadius: '16px',
            cursor: 'pointer',
            boxShadow: `0 10px 30px ${color}40`,
            transition: 'all 0.3s'
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>{icon}</div>
          <h4 style={{ fontSize: '16px', fontWeight: '700', margin: '0 0 8px 0' }}>{title}</h4>
          <p style={{ fontSize: '12px', opacity: 0.9, margin: 0 }}>{description}</p>
        </div>
      )}
    </motion.div>
  );

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '40px',
          borderRadius: '20px',
          boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)',
          color: 'white',
          marginBottom: '32px'
        }}
      >
        <h1 style={{ fontSize: '36px', fontWeight: 'bold', margin: '0 0 12px 0' }}>
          Welcome back, {user?.profile?.fullName || user?.email}! 👋
        </h1>
        <p style={{ fontSize: '18px', opacity: 0.95, margin: 0 }}>
          {user?.role === 'bidder' 
            ? 'Discover opportunities and track your progress'
            : user?.role === 'admin'
            ? 'System overview and comprehensive management'
            : 'Manage tenders and oversee procurement activities'
          }
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: '24px',
        marginBottom: '32px'
      }}>
        <StatCard 
          title="Active Tenders" 
          value={stats.activeTenders} 
          color="#2563eb"
          icon={<FaFileAlt />}
          trend={12}
          description="Open for bidding"
        />
        <StatCard 
          title="Total Bids" 
          value={stats.totalBids || '0'} 
          color="#059669"
          icon={<FaCheckCircle />}
          trend={8}
          description="Submitted proposals"
        />
        <StatCard 
          title="Completed" 
          value={stats.completedTenders} 
          color="#7c3aed"
          icon={<FaTrophy />}
          trend={-5}
          description="Finished tenders"
        />
        
        {user?.role === 'bidder' && (
          <StatCard 
            title="My Bids" 
            value={stats.myBids} 
            color="#dc2626"
            icon={<FaFileAlt />}
            description="Your submissions"
          />
        )}

        {user?.role === 'admin' && (
          <StatCard 
            title="Total Users" 
            value={stats.totalUsers} 
            color="#d97706"
            icon={<FaUsers />}
            trend={15}
            description="Registered users"
          />
        )}

        {user?.role === 'purchasing_officer' && (
          <>
            <StatCard 
              title="Total Tenders" 
              value={stats.totalTenders} 
              color="#06b6d4"
              icon={<FaFileAlt />}
              description="All tenders"
            />
            <StatCard 
              title="Draft Tenders" 
              value={stats.draftedTenders} 
              color="#f59e0b"
              icon={<FaClock />}
              description="In preparation"
            />
          </>
        )}
      </div>

      {/* Charts Section */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '32px' }}>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          style={{
            background: 'white',
            padding: '32px',
            borderRadius: '20px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            height: '400px'
          }}
        >
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
            Tender Activity Over Time
          </h3>
          <ResponsiveContainer width="100%" height="90%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip 
                contentStyle={{ 
                  background: '#fff', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px'
                }}
              />
              <Line type="monotone" dataKey="value" stroke="#667eea" strokeWidth={3} dot={{ fill: '#667eea' }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          style={{
            background: 'white',
            padding: '32px',
            borderRadius: '20px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
            height: '400px'
          }}
        >
          <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
            Status Distribution
          </h3>
          <ResponsiveContainer width="100%" height="90%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: ${entry.value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2 style={{ fontSize: '24px', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
          Quick Actions
        </h2>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '20px' 
        }}>
          {user?.role === 'purchasing_officer' && (
            <>
              <QuickActionButton
                icon={<FaPlus />}
                title="Create Tender"
                description="Publish a new tender opportunity"
                color="#dc2626"
                to="/dashboard/create-tender"
              />
              <QuickActionButton
                icon={<FaFileAlt />}
                title="Manage Tenders"
                description="Manage existing tenders"
                color="#059669"
                to="/dashboard/manage-tenders"
              />
              <QuickActionButton
                icon={<FaSyncAlt />}
                title="Lifecycle Management"
                description="Extend, close or cancel tenders"
                color="#f59e0b"
                to="/dashboard/tender-lifecycle"
              />
            </>
          )}

          {user?.role === 'bidder' && (
            <>
              <QuickActionButton
                icon={<FaFileAlt />}
                title="View My Bids"
                description="Track your bid submissions"
                color="#059669"
                to="/dashboard/my-bids"
              />
              <QuickActionButton
                icon={<FaCheckCircle />}
                title="Download Documents"
                description="Download tender documents"
                color="#2563eb"
                to="/dashboard/download-documents"
              />
              <QuickActionButton
                icon={<FaBell />}
                title="Notifications"
                description="View recent updates"
                color="#7c3aed"
                to="#"
              />
            </>
          )}

          {user?.role !== 'bidder' && (
            <>
              <QuickActionButton
                icon={<FaCheckCircle />}
                title="Download Documents"
                description="View and download tender documents"
                color="#2563eb"
                to="/dashboard/download-documents"
              />
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <QuickActionButton
                icon={<FaUsers />}
                title="User Management"
                description="Manage system users"
                color="#2563eb"
                to="/dashboard/user-management"
              />
              <QuickActionButton
                icon={<FaPlus />}
                title="Create Tender"
                description="Publish a new tender"
                color="#dc2626"
                to="/dashboard/create-tender"
              />
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;
