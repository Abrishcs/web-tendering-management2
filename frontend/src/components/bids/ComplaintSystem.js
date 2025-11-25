import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

const ComplaintSystem = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [showComplaintForm, setShowComplaintForm] = useState(false);
  const [complaintData, setComplaintData] = useState({
    subject: '',
    description: '',
    tenderId: '',
    category: 'general'
  });

  useEffect(() => {
    // Fetch complaints for the current user
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/complaints');
      const result = await response.json();
      if (result.success) {
        // Filter complaints for current user
        const userComplaints = result.data.filter(
          complaint => complaint.bidderId === user?.id || complaint.bidderEmail === user?.email
        );
        setComplaints(userComplaints);
      }
    } catch (error) {
      console.error('Error fetching complaints:', error);
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    
    try {
      const response = await fetch('http://localhost:5000/api/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...complaintData,
          bidderId: user?.id,
          bidderEmail: user?.email,
          bidderName: user?.profile?.fullName,
          status: 'pending',
          submittedAt: new Date().toISOString()
        })
      });

      const result = await response.json();
      
      if (result.success) {
        alert('✅ Complaint submitted successfully!');
        setShowComplaintForm(false);
        setComplaintData({ subject: '', description: '', tenderId: '', category: 'general' });
        fetchComplaints();
      } else {
        alert(`❌ Failed to submit complaint: ${result.message}`);
      }
    } catch (error) {
      console.error('Error submitting complaint:', error);
      alert('❌ Failed to submit complaint. Please try again.');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f59e0b',
      under_review: '#3b82f6',
      resolved: '#10b981',
      rejected: '#ef4444'
    };
    return colors[status] || '#6b7280';
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#111827', margin: 0 }}>
          📋 Complaint System
        </h1>
        <button
          onClick={() => setShowComplaintForm(true)}
          style={{
            backgroundColor: '#2563eb',
            color: 'white',
            padding: '12px 24px',
            border: 'none',
            borderRadius: '8px',
            fontSize: '0.875rem',
            fontWeight: '500',
            cursor: 'pointer'
          }}
        >
          + Submit New Complaint
        </button>
      </div>

      {/* Complaint Form Modal */}
      {showComplaintForm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '32px',
            borderRadius: '12px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', margin: '0 0 24px 0' }}>
              Submit Complaint
            </h2>
            
            <form onSubmit={submitComplaint}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Category
                </label>
                <select
                  value={complaintData.category}
                  onChange={(e) => setComplaintData({ ...complaintData, category: e.target.value })}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                >
                  <option value="general">General Complaint</option>
                  <option value="tender_process">Tender Process</option>
                  <option value="evaluation">Evaluation Process</option>
                  <option value="payment">Payment Issues</option>
                  <option value="technical">Technical Issues</option>
                </select>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Subject *
                </label>
                <input
                  type="text"
                  value={complaintData.subject}
                  onChange={(e) => setComplaintData({ ...complaintData, subject: e.target.value })}
                  placeholder="Brief description of your complaint"
                  required
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Tender ID (if applicable)
                </label>
                <input
                  type="text"
                  value={complaintData.tenderId}
                  onChange={(e) => setComplaintData({ ...complaintData, tenderId: e.target.value })}
                  placeholder="Enter tender ID if complaint is related to specific tender"
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem' }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Detailed Description *
                </label>
                <textarea
                  value={complaintData.description}
                  onChange={(e) => setComplaintData({ ...complaintData, description: e.target.value })}
                  placeholder="Please provide detailed information about your complaint..."
                  rows="5"
                  required
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '0.875rem', resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setShowComplaintForm(false)}
                  style={{
                    backgroundColor: '#6b7280',
                    color: 'white',
                    padding: '12px 24px',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    backgroundColor: '#dc2626',
                    color: 'white',
                    padding: '12px 24px',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  Submit Complaint
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complaints List */}
      <div style={{ backgroundColor: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#374151', margin: '0 0 20px 0' }}>
          Your Complaints ({complaints.length})
        </h3>
        
        {complaints.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📝</div>
            <p>No complaints submitted yet.</p>
            <p>Click "Submit New Complaint" to get started.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '16px' }}>
            {complaints.map((complaint) => (
              <div key={complaint._id} style={{
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                padding: '20px',
                backgroundColor: '#f9fafb'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div>
                    <h4 style={{ fontSize: '1rem', fontWeight: '600', color: '#111827', margin: '0 0 4px 0' }}>
                      {complaint.subject}
                    </h4>
                    <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: 0 }}>
                      Category: {complaint.category.replace('_', ' ').toUpperCase()} • 
                      Submitted: {new Date(complaint.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span style={{
                    backgroundColor: getStatusColor(complaint.status),
                    color: 'white',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                    textTransform: 'uppercase'
                  }}>
                    {complaint.status.replace('_', ' ')}
                  </span>
                </div>
                
                <p style={{ color: '#374151', fontSize: '0.875rem', margin: '0 0 12px 0' }}>
                  {complaint.description}
                </p>
                
                {complaint.tenderId && (
                  <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 8px 0' }}>
                    Related Tender: {complaint.tenderId}
                  </p>
                )}
                
                {complaint.adminResponse && (
                  <div style={{
                    backgroundColor: '#f0f9ff',
                    border: '1px solid #0ea5e9',
                    borderRadius: '6px',
                    padding: '12px',
                    marginTop: '12px'
                  }}>
                    <h5 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#0c4a6e', margin: '0 0 8px 0' }}>
                      Admin Response:
                    </h5>
                    <p style={{ fontSize: '0.875rem', color: '#0369a1', margin: 0 }}>
                      {complaint.adminResponse}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: '#0369a1', margin: '8px 0 0 0' }}>
                      Responded: {new Date(complaint.respondedAt).toLocaleDateString()}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplaintSystem;
