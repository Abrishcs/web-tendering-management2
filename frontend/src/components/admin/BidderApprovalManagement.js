import React, { useState, useEffect } from 'react';

const BidderApprovalManagement = () => {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const fetchPendingUsers = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('http://localhost:5000/api/users/pending', { headers });
      const result = await response.json();
      if (result.success) {
        setPendingUsers(result.data);
      } else {
        console.error('Error fetching pending users:', result.message);
        setPendingUsers([]);
      }
    } catch (error) {
      console.error('Error fetching pending users:', error);
      setPendingUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (userId, status) => {
    setProcessing(userId);
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`http://localhost:5000/api/users/${userId}/approve`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status }),
      });

      const result = await response.json();

      if (result.success) {
        // Remove the user from pending list
        setPendingUsers(prev => prev.filter(user => user._id !== userId));
        alert(`✅ Bidder ${status === 'approved' ? 'approved' : 'rejected'} successfully!`);
        // Refresh the list to update counts
        await fetchPendingUsers();
      } else {
        alert(`❌ Failed to ${status === 'approved' ? 'approve' : 'reject'} bidder: ${result.message || result.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error(`Error ${status === 'approved' ? 'approving' : 'rejecting'} bidder:`, error);
      alert(`❌ Failed to ${status === 'approved' ? 'approve' : 'reject'} bidder. Please try again.`);
    } finally {
      setProcessing(null);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      approved: '#10b981',
      rejected: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      approved: '✅',
      rejected: '❌'
    };
    return icons[status] || '⚪';
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#F5F7FA',
      padding: '0'
    }}>
      {/* Professional Header */}
      <header style={{
        background: 'linear-gradient(135deg, #003366 0%, #1A1A2E 100%)',
        color: 'white',
        padding: '20px 0',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '50px',
              height: '50px',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              backdropFilter: 'blur(10px)'
            }}>
              👑
            </div>
            <div>
              <h1 style={{ fontSize: '2rem', fontWeight: '700', margin: '0 0 4px 0' }}>
                Bidder Approval Management
              </h1>
              <p style={{ fontSize: '1rem', margin: 0, opacity: 0.9 }}>
                Review and approve bidder registrations
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
        {/* Statistics */}
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
          gap: '24px', 
          marginBottom: '40px' 
        }}>
          <div style={{ 
            backgroundColor: 'white', 
            padding: '24px', 
            borderRadius: '16px', 
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
            border: '1px solid #F5F7FA'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '60px',
                height: '60px',
                backgroundColor: '#00B8A9',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem'
              }}>
                ⏳
              </div>
              <div>
                <div style={{ fontSize: '2rem', fontWeight: '700', color: '#00B8A9', marginBottom: '4px' }}>
                  {pendingUsers.length}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#666666', fontWeight: '500' }}>
                  Pending Approvals
                </div>
              </div>
            </div>
          </div>

          <div style={{ 
            backgroundColor: 'white', 
            padding: '24px', 
            borderRadius: '16px', 
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
            border: '1px solid #F5F7FA'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '60px',
                height: '60px',
                backgroundColor: '#00B8A9',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.5rem'
              }}>
                👥
              </div>
              <div>
                <div style={{ fontSize: '2rem', fontWeight: '700', color: '#00B8A9', marginBottom: '4px' }}>
                  {pendingUsers.length}
                </div>
                <div style={{ fontSize: '0.875rem', color: '#666666', fontWeight: '500' }}>
                  Total Bidders
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pending Registrations */}
        <div style={{ 
          backgroundColor: '#FFFFFF', 
          borderRadius: '16px', 
          padding: '32px', 
          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
          border: '1px solid #F5F7FA'
        }}>
          <h2 style={{ 
            fontSize: '1.5rem', 
            fontWeight: '700', 
            color: '#333333', 
            margin: '0 0 24px 0',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}>
            ⏳ Pending Bidder Registrations ({pendingUsers.length})
          </h2>
          
          {loading ? (
            <div style={{ textAlign: 'center', padding: '60px', color: '#666666' }}>
              <div style={{
                width: '50px',
                height: '50px',
                border: '4px solid #F5F7FA',
                borderTop: '4px solid #00B8A9',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                margin: '0 auto 20px'
              }}></div>
              <p style={{ fontSize: '1rem', fontWeight: '500' }}>Loading pending registrations...</p>
            </div>
          ) : pendingUsers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px', color: '#666666' }}>
              <div style={{ fontSize: '4rem', marginBottom: '20px' }}>✅</div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#333333', margin: '0 0 8px 0' }}>
                No pending registrations
              </h3>
              <p>All bidder registrations have been processed.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '20px' }}>
              {pendingUsers.map((user) => (
                <div key={user._id} style={{
                  border: '1px solid #F5F7FA',
                  borderRadius: '12px',
                  padding: '24px',
                  backgroundColor: '#FFFFFF',
                  transition: 'all 0.3s ease'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                    <div style={{ flex: '1' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                        <h3 style={{ 
                          fontSize: '1.25rem', 
                          fontWeight: '600', 
                          color: '#333333', 
                          margin: 0
                        }}>
                          {user.profile?.company || 'Unknown Company'}
                        </h3>
                        <span style={{
                          backgroundColor: getStatusColor(user.status),
                          color: 'white',
                          padding: '4px 12px',
                          borderRadius: '12px',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          textTransform: 'uppercase',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          {getStatusIcon(user.status)} {user.status}
                        </span>
                      </div>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Contact Person
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {user.profile?.fullName || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Email
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {user.email}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Phone
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {user.profile?.phone || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Location
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {user.profile?.city}, {user.profile?.region}
                          </p>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Business License
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {user.profile?.businessLicense || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Tax ID
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {user.profile?.taxId || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Website
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {user.profile?.website || 'N/A'}
                          </p>
                        </div>
                        <div>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Registered
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                            {new Date(user.registeredAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {user.profile?.description && (
                        <div style={{ marginBottom: '16px' }}>
                          <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                            Company Description
                          </p>
                          <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0, lineHeight: '1.5' }}>
                            {user.profile.description}
                          </p>
                        </div>
                      )}

                      <div>
                        <p style={{ fontSize: '0.875rem', fontWeight: '600', color: '#333333', margin: '0 0 4px 0' }}>
                          Address
                        </p>
                        <p style={{ fontSize: '0.875rem', color: '#666666', margin: 0 }}>
                          {user.profile?.address || 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Action Buttons */}
                  <div style={{ 
                    display: 'flex', 
                    gap: '12px', 
                    justifyContent: 'flex-end',
                    paddingTop: '20px',
                    borderTop: '1px solid #F5F7FA'
                  }}>
                    <button
                      onClick={() => handleApproval(user._id, 'rejected')}
                      disabled={processing === user._id}
                      style={{
                        backgroundColor: processing === user._id ? '#666666' : '#ef4444',
                        color: 'white',
                        padding: '12px 24px',
                        borderRadius: '8px',
                        border: 'none',
                        fontSize: '0.875rem',
                        fontWeight: '600',
                        cursor: processing === user._id ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                      onMouseEnter={(e) => {
                        if (processing !== user._id) {
                          e.target.style.backgroundColor = '#dc2626';
                          e.target.style.transform = 'translateY(-1px)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (processing !== user._id) {
                          e.target.style.backgroundColor = '#ef4444';
                          e.target.style.transform = 'translateY(0)';
                        }
                      }}
                    >
                      {processing === user._id ? (
                        <>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            border: '2px solid rgba(255, 255, 255, 0.3)',
                            borderTop: '2px solid white',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite'
                          }}></div>
                          Processing...
                        </>
                      ) : (
                        <>
                          ❌ Reject
                        </>
                      )}
                    </button>
                    
                    <button
                      onClick={() => handleApproval(user._id, 'approved')}
                      disabled={processing === user._id}
                      style={{
                        backgroundColor: processing === user._id ? '#666666' : '#00B8A9',
                        color: 'white',
                        padding: '12px 24px',
                        borderRadius: '8px',
                        border: 'none',
                        fontSize: '0.875rem',
                        fontWeight: '600',
                        cursor: processing === user._id ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                      onMouseEnter={(e) => {
                        if (processing !== user._id) {
                          e.target.style.backgroundColor = '#00A896';
                          e.target.style.transform = 'translateY(-1px)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (processing !== user._id) {
                          e.target.style.backgroundColor = '#00B8A9';
                          e.target.style.transform = 'translateY(0)';
                        }
                      }}
                    >
                      {processing === user._id ? (
                        <>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            border: '2px solid rgba(255, 255, 255, 0.3)',
                            borderTop: '2px solid white',
                            borderRadius: '50%',
                            animation: 'spin 1s linear infinite'
                          }}></div>
                          Processing...
                        </>
                      ) : (
                        <>
                          ✅ Approve
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default BidderApprovalManagement;
