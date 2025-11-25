import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaUserCheck, FaClock, FaDatabase, FaTicketAlt, FaChartBar, FaRunning, FaTools, FaHeartbeat } from 'react-icons/fa';

const AnimatedHeader = () => (
  <motion.div
    initial={{ opacity: 0, y: -40 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.8, type: 'spring' }}
    style={{
      background: 'linear-gradient(90deg, #667eea 10%, #01b574 100%)',
      borderRadius: '16px',
      padding: '32px',
      color: 'white',
      marginBottom: '32px',
      boxShadow: '0 6px 32px 0 rgba(100, 126, 234, 0.12)',
      display: 'flex',
      alignItems: 'center', gap: '24px'
    }}
  >
    <FaTools size={48} style={{ filter: 'drop-shadow(0 2px 8px #1C3FAA80)' }} />
    <div>
      <h1 style={{ fontSize: '2.5rem', fontWeight: '700', margin: 0, letterSpacing: '-1px' }}>Technical Evaluator Dashboard</h1>
      <p style={{ fontSize: '1.15rem', margin: '10px 0 0 0', fontWeight: 500, color: 'rgba(255,255,255,0.90)' }}>
        Safety inspections and technical compliance management
      </p>
    </div>
  </motion.div>
);

const StatCard = ({ title, value, icon, color, description, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4, delay }}
    style={{
      background: 'white',
      borderRadius: '12px',
      padding: '24px',
      border: `1px solid ${color}20`,
      boxShadow: '0 1px 8px rgba(100, 126, 234, 0.06)' // soft blue shadow
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div>
        <p style={{ fontSize: '0.875rem', color: '#64748b', margin: '0 0 8px 0', fontWeight: '500' }}>{title}</p>
        <h3 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e293b', margin: 0 }}>{value}</h3>
        {description && <p style={{ fontSize: '0.75rem', color: '#64748b', margin: '8px 0 0 0' }}>{description}</p>}
      </div>
      <div style={{ width: '48px', height: '48px', backgroundColor: `${color}15`, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.9rem', color }}>
        {icon}
      </div>
    </div>
  </motion.div>
);

const TechnicalDashboard = () => {
  const [systemStats, setSystemStats] = useState({});
  const [recentInspections, setRecentInspections] = useState([]);
  const [pendingTasks, setPendingTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch bids and tenders from backend
        const [bidsRes, tendersRes] = await Promise.all([
          fetch('http://localhost:5000/api/bids'),
          fetch('http://localhost:5000/api/tenders')
        ]);

        const bidsJson = await bidsRes.json();
        const tendersJson = await tendersRes.json();

        if (bidsJson.success && tendersJson.success) {
          const bids = bidsJson.data || [];
          const tenders = tendersJson.data || [];

          // Calculate statistics
          const pendingEvaluations = bids.filter(bid => 
            bid.status === 'submitted' || bid.status === 'under_review'
          ).length;

          const completedEvaluations = bids.filter(bid => 
            bid.status === 'evaluated' && bid.technicalScore > 0
          ).length;

          const totalBids = bids.length;
          const averageTechnicalScore = completedEvaluations > 0
            ? Math.round(
                bids
                  .filter(bid => bid.technicalScore > 0)
                  .reduce((sum, bid) => sum + (bid.technicalScore || 0), 0) / completedEvaluations
              )
            : 0;

          setSystemStats({
            pendingEvaluations,
            completedEvaluations,
            totalBids,
            averageTechnicalScore
          });

          // Recent inspections (completed evaluations with technical scores)
          const recentBids = bids
            .filter(bid => bid.technicalScore > 0 && bid.status === 'evaluated')
            .sort((a, b) => new Date(b.evaluatedAt || b.submittedAt || 0) - new Date(a.evaluatedAt || a.submittedAt || 0))
            .slice(0, 5)
            .map(bid => {
              const tender = tenders.find(t => t._id === (bid.tender?._id || bid.tender));
              const technicalScore = bid.technicalScore || 0;
              return {
                id: bid._id,
                tenderTitle: tender?.title || 'Unknown Tender',
                bidderName: bid.bidderName || 'Unknown Bidder',
                inspectionDate: bid.evaluatedAt 
                  ? new Date(bid.evaluatedAt).toLocaleDateString() 
                  : new Date(bid.submittedAt || Date.now()).toLocaleDateString(),
                complianceRate: technicalScore,
                status: "completed",
                overallCompliance: technicalScore >= 70 ? "compliant" : technicalScore >= 50 ? "conditional" : "non_compliant"
              };
            });

          setRecentInspections(recentBids);

          // Pending tasks (bids that need technical evaluation)
          const pendingBids = bids
            .filter(bid => bid.status === 'submitted' || bid.status === 'under_review')
            .map(bid => {
              const tender = tenders.find(t => t._id === (bid.tender?._id || bid.tender));
              return {
                id: bid._id,
                tenderTitle: tender?.title || 'Unknown Tender',
                tenderId: tender?._id || bid.tender,
                bidderName: bid.bidderName || 'Unknown Bidder',
                proposedAmount: bid.proposedAmount || 0,
                currency: bid.currency || 'ETB',
                submittedDate: bid.submittedAt 
                  ? new Date(bid.submittedAt).toLocaleDateString() 
                  : 'N/A',
                status: bid.status
              };
            })
            .sort((a, b) => {
              const dateA = new Date(a.submittedDate === 'N/A' ? 0 : a.submittedDate);
              const dateB = new Date(b.submittedDate === 'N/A' ? 0 : b.submittedDate);
              return dateB - dateA;
            })
            .slice(0, 10);

          setPendingTasks(pendingBids);
        } else {
          setSystemStats({
            pendingEvaluations: 0,
            completedEvaluations: 0,
            totalBids: 0,
            averageTechnicalScore: 0
          });
          setRecentInspections([]);
          setPendingTasks([]);
        }
      } catch (error) {
        console.error('Error fetching technical evaluation data:', error);
        setSystemStats({
          pendingEvaluations: 0,
          completedEvaluations: 0,
          totalBids: 0,
          averageTechnicalScore: 0
        });
        setRecentInspections([]);
        setPendingTasks([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);


  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <AnimatedHeader />
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
          <div style={{ fontSize: '1.5rem', marginBottom: '12px' }}>⏳</div>
          <div>Loading technical evaluation data...</div>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '24px', marginBottom: '32px' }}>
            <StatCard
              title="Pending Evaluations"
              value={systemStats.pendingEvaluations || 0}
              icon={<FaTicketAlt />}
              color="#dc2626"
              description="Bids awaiting technical review"
              delay={0.1}
            />
            <StatCard
              title="Completed Evaluations"
              value={systemStats.completedEvaluations || 0}
              icon={<FaUserCheck />}
              color="#10b981"
              description="Technical evaluations finished"
              delay={0.2}
            />
            <StatCard
              title="Average Score"
              value={systemStats.averageTechnicalScore || 0}
              icon={<FaChartBar />}
              color="#8b5cf6"
              description="Average technical score"
              delay={0.3}
            />
            <StatCard
              title="Total Bids"
              value={systemStats.totalBids || 0}
              icon={<FaDatabase />}
              color="#3b82f6"
              description="All bids in system"
              delay={0.4}
            />
          </div>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        {/* Existing Section Grid*/}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '32px', alignItems: 'flex-start' }}>
          {/* Main Content */}
          <div>
            {/* Pending Tasks */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '12px', 
              padding: '24px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
              border: '1px solid #e2e8f0',
              marginBottom: '24px'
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
                📋 Pending Technical Evaluations
              </h2>
              
              {pendingTasks.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '40px',
                  color: '#64748b'
                }}>
                  No pending technical evaluations
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {pendingTasks.map(task => (
                    <div key={task.id} style={{
                      padding: '16px',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      backgroundColor: '#fef2f2'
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
                            {task.tenderTitle}
                          </h3>
                          <p style={{ 
                            fontSize: '0.75rem', 
                            color: '#64748b',
                            margin: 0
                          }}>
                            Bidder: {task.bidderName} • Amount: {task.proposedAmount?.toLocaleString()} {task.currency}
                          </p>
                        </div>
                        <span style={{
                          backgroundColor: '#fee2e2',
                          color: '#dc2626',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          textTransform: 'capitalize'
                        }}>
                          {task.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div style={{ 
                        display: 'flex', 
                        gap: '16px',
                        fontSize: '0.75rem',
                        color: '#64748b'
                      }}>
                        <span>📅 Submitted: {task.submittedDate}</span>
                        <Link 
                          to={`/dashboard/technical-evaluation?bidId=${task.id}&tenderId=${task.tenderId}`}
                          style={{ 
                            color: '#3b82f6', 
                            textDecoration: 'none',
                            fontWeight: '500'
                          }}
                        >
                          → Evaluate Now
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Technical Evaluations */}
            <div style={{ 
              backgroundColor: 'white', 
              borderRadius: '12px', 
              padding: '24px',
              boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
              border: '1px solid #e2e8f0',
              marginBottom: '24px'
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
                ✅ Recent Technical Evaluations
              </h2>
              
              {recentInspections.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '40px',
                  color: '#64748b'
                }}>
                  No recent technical evaluations
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {recentInspections.map(inspection => (
                    <div key={inspection.id} style={{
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
                            {inspection.tenderTitle}
                          </h3>
                          <p style={{ 
                            fontSize: '0.75rem', 
                            color: '#64748b',
                            margin: 0
                          }}>
                            {inspection.bidderName}
                          </p>
                        </div>
                        <span style={{
                          backgroundColor: inspection.overallCompliance === 'compliant' ? '#dcfce7' : 
                                         inspection.overallCompliance === 'conditional' ? '#fffbeb' : '#fef2f2',
                          color: inspection.overallCompliance === 'compliant' ? '#166534' : 
                                inspection.overallCompliance === 'conditional' ? '#d97706' : '#dc2626',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: '500',
                          textTransform: 'capitalize'
                        }}>
                          {inspection.overallCompliance.replace('_', ' ')}
                        </span>
                      </div>
                      <div style={{ 
                        display: 'flex', 
                        gap: '16px',
                        fontSize: '0.75rem',
                        color: '#64748b'
                      }}>
                        <span>📅 {inspection.inspectionDate}</span>
                        <span style={{ 
                          color: inspection.complianceRate >= 70 ? '#059669' : 
                                inspection.complianceRate >= 50 ? '#d97706' : '#dc2626',
                          fontWeight: '600'
                        }}>
                          Technical Score: {inspection.complianceRate}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* Quick Actions Sidebar */}
          <div>

            {/* Quick Actions */}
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
                ⚡ Quick Actions
              </h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <Link to="/dashboard/physical-inspection">
                  <button style={{
                    width: '100%',
                    backgroundColor: '#dc2626',
                    color: 'white',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    🏥 Physical Inspection
                  </button>
                </Link>
                
                <Link to="/dashboard/technical-evaluation">
                  <button style={{
                    width: '100%',
                    backgroundColor: '#0369a1',
                    color: 'white',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    🔧 Technical Evaluation
                  </button>
                </Link>
                
                <Link to="/dashboard/manage-tenders">
                  <button style={{
                    width: '100%',
                    backgroundColor: '#059669',
                    color: 'white',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    📋 View All Tenders
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
        </>
      )}
    </div>
  );
};

export default TechnicalDashboard;