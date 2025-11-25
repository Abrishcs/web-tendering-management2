import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const EvaluationDashboard = () => {
  const [stats, setStats] = useState({});
  const [recentEvaluations, setRecentEvaluations] = useState([]);
  const [pendingTasks, setPendingTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch real data from backend
        const [tendersRes, bidsRes] = await Promise.all([
          fetch('http://localhost:5000/api/tenders'),
          fetch('http://localhost:5000/api/bids'),
        ]);
        
        const tendersJson = await tendersRes.json();
        const bidsJson = await bidsRes.json();
        
        if (tendersJson.success && bidsJson.success) {
          const tenders = tendersJson.data;
          const bids = bidsJson.data;
          
          // Calculate stats
          const totalTenders = tenders.length;
          const evaluatedBids = bids.filter(bid => bid.status === 'evaluated').length;
          const pendingBids = bids.filter(bid => bid.status === 'submitted' || !bid.status).length;
          const averageScore = evaluatedBids > 0 ? 
            Math.round(bids.filter(bid => bid.overallScore).reduce((sum, bid) => sum + (bid.overallScore || 0), 0) / evaluatedBids) : 0;
          
    setStats({
            totalTenders,
            pendingEvaluations: pendingBids,
            completedEvaluations: evaluatedBids,
            averageScore
          });

          // Recent evaluations (last 5 evaluated bids)
          const recentBids = bids
            .filter(bid => bid.status === 'evaluated' && bid.overallScore)
            .sort((a, b) => new Date(b.evaluatedAt || b.createdAt) - new Date(a.evaluatedAt || a.createdAt))
            .slice(0, 5)
            .map(bid => {
              const tender = tenders.find(t => t._id === (bid.tender?._id || bid.tender));
              return {
                id: bid._id,
                tenderTitle: tender?.title || 'Unknown Tender',
                bidderName: bid.bidderName,
                evaluationDate: bid.evaluatedAt ? new Date(bid.evaluatedAt).toLocaleDateString() : 'N/A',
                technicalScore: bid.technicalScore || 0,
                financialScore: bid.financialScore || 0,
                overallScore: bid.overallScore || 0,
        status: "completed"
              };
            });
          
          setRecentEvaluations(recentBids);

          // Pending tasks (tenders with unevaluated bids)
          const pendingTenders = tenders
            .filter(tender => {
              const tenderBids = bids.filter(bid => (bid.tender?._id || bid.tender) === tender._id);
              return tenderBids.some(bid => bid.status === 'submitted' || !bid.status);
            })
            .map(tender => {
              const tenderBids = bids.filter(bid => (bid.tender?._id || bid.tender) === tender._id);
              const unevaluatedBids = tenderBids.filter(bid => bid.status === 'submitted' || !bid.status);
              const isUrgent = new Date(tender.closingDate) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // Due within 7 days
              
              return {
                id: tender._id,
                tenderTitle: tender.title,
                deadline: tender.closingDate ? new Date(tender.closingDate).toLocaleDateString() : 'N/A',
                bidsCount: unevaluatedBids.length,
                priority: isUrgent ? 'high' : 'medium'
              };
            });
          
          setPendingTasks(pendingTenders);
        }
      } catch (error) {
        console.error('Error fetching evaluation data:', error);
        // Fallback to empty data
        setStats({
          totalTenders: 0,
          pendingEvaluations: 0,
          completedEvaluations: 0,
          averageScore: 0
        });
        setRecentEvaluations([]);
        setPendingTasks([]);
      }
      setLoading(false);
    };

    fetchData();
  }, []);

  const StatCard = ({ title, value, icon, color, description }) => (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '12px',
      padding: '24px',
      border: `1px solid ${color}20`,
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ 
            fontSize: '0.875rem', 
            color: '#64748b',
            margin: '0 0 8px 0',
            fontWeight: '500'
          }}>
            {title}
          </p>
          <h3 style={{ 
            fontSize: '2rem', 
            fontWeight: 'bold', 
            color: '#1e293b',
            margin: 0
          }}>
            {value}
          </h3>
          {description && (
            <p style={{ 
              fontSize: '0.75rem', 
              color: '#64748b',
              margin: '8px 0 0 0'
            }}>
              {description}
            </p>
          )}
        </div>
        <div style={{
          width: '48px',
          height: '48px',
          backgroundColor: `${color}15`,
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.5rem',
          color: color
        }}>
          {icon}
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
        <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
        <p>Loading evaluation dashboard...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        marginBottom: '32px'
      }}>
        <div>
          <h1 style={{ 
            fontSize: '2rem', 
            fontWeight: 'bold', 
            color: '#1e293b',
            margin: 0
          }}>
            Evaluation Dashboard
          </h1>
          <p style={{ 
            fontSize: '1rem', 
            color: '#64748b',
            margin: '8px 0 0 0'
          }}>
            Welcome to the Tender Committee evaluation portal
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/dashboard/committee-dashboard">
            <button style={{
              backgroundColor: '#7c3aed',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: '500',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              📊 Committee Dashboard
            </button>
          </Link>
          <Link to="/dashboard/bid-comparison">
            <button style={{
              backgroundColor: 'white',
              color: '#374151',
              border: '1px solid #d1d5db',
              padding: '12px 24px',
              borderRadius: '8px',
              fontSize: '0.875rem',
              fontWeight: '500',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              📈 Compare Bids
            </button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: '24px',
        marginBottom: '32px'
      }}>
        <StatCard
          title="Total Tenders"
          value={stats.totalTenders}
          icon="📋"
          color="#3b82f6"
          description="Assigned for evaluation"
        />
        <StatCard
          title="Pending Evaluations"
          value={stats.pendingEvaluations}
          icon="⏳"
          color="#f59e0b"
          description="Require immediate attention"
        />
        <StatCard
          title="Completed Evaluations"
          value={stats.completedEvaluations}
          icon="✅"
          color="#10b981"
          description="Successfully evaluated"
        />
        <StatCard
          title="Average Score"
          value={stats.averageScore}
          icon="📈"
          color="#8b5cf6"
          description="Across all evaluations"
        />
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '32px',
        alignItems: 'flex-start'
      }}>
        {/* Pending Tasks */}
        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '12px', 
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
          border: '1px solid #e2e8f0'
        }}>
          <h2 style={{ 
            fontSize: '1.25rem', 
            fontWeight: '600', 
            color: '#1e293b',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            🚨 Pending Evaluation Tasks
          </h2>
          
          {pendingTasks.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px',
              color: '#64748b'
            }}>
              No pending evaluation tasks
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {pendingTasks.map(task => (
                <div key={task.id} style={{
                  padding: '16px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  backgroundColor: task.priority === 'high' ? '#fef2f2' : '#fff7ed'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '8px'
                  }}>
                    <h3 style={{ 
                      fontSize: '0.875rem', 
                      fontWeight: '600', 
                      color: '#1e293b',
                      margin: 0
                    }}>
                      {task.tenderTitle}
                    </h3>
                    <span style={{
                      backgroundColor: task.priority === 'high' ? '#ef4444' : '#f59e0b',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '500'
                    }}>
                      {task.priority}
                    </span>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    color: '#64748b'
                  }}>
                    <span>📅 Deadline: {task.deadline}</span>
                    <span>📋 {task.bidsCount} bids</span>
                  </div>
                  <Link to="/dashboard/committee-dashboard">
                    <button style={{
                      width: '100%',
                      backgroundColor: '#7c3aed',
                      color: 'white',
                      border: 'none',
                      padding: '8px',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      cursor: 'pointer',
                      marginTop: '12px'
                    }}>
                      Go to Committee Dashboard
                    </button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Evaluations */}
        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '12px', 
          padding: '24px',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
          border: '1px solid #e2e8f0'
        }}>
          <h2 style={{ 
            fontSize: '1.25rem', 
            fontWeight: '600', 
            color: '#1e293b',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            📝 Recent Evaluations
          </h2>
          
          {recentEvaluations.length === 0 ? (
            <div style={{ 
              textAlign: 'center', 
              padding: '40px',
              color: '#64748b'
            }}>
              No recent evaluations
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {recentEvaluations.map(evaluation => (
                <div key={evaluation.id} style={{
                  padding: '16px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px'
                }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: '8px'
                  }}>
                    <div>
                      <h3 style={{ 
                        fontSize: '0.875rem', 
                        fontWeight: '600', 
                        color: '#1e293b',
                        margin: '0 0 4px 0'
                      }}>
                        {evaluation.tenderTitle}
                      </h3>
                      <p style={{ 
                        fontSize: '0.75rem', 
                        color: '#64748b',
                        margin: 0
                      }}>
                        {evaluation.bidderName}
                      </p>
                    </div>
                    <span style={{
                      backgroundColor: '#dcfce7',
                      color: '#166534',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '500'
                    }}>
                      Completed
                    </span>
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    gap: '16px',
                    fontSize: '0.75rem',
                    color: '#64748b'
                  }}>
                    <span>📅 {evaluation.evaluationDate}</span>
                    <span>🔧 Tech: {evaluation.technicalScore}/100</span>
                    <span>💰 Finance: {evaluation.financialScore}/100</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EvaluationDashboard;