import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './components/auth/AuthContext';

// Import Components
import Layout from './components/common/Layout';
import Login from './pages/Login';
import BidderRegistration from './components/auth/BidderRegistration';
import Dashboard from './components/dashboard/Dashboard';

// Import Tender Components
import Tenders from './components/tenders/Tenders';
import CreateTender from './components/tenders/CreateTender';
import UploadTenderDocuments from './components/tenders/UploadTenderDocuments';
import ManageTenders from './components/tenders/ManageTenders';
import CommitteeTenders from './components/tenders/CommitteeTenders';
import TenderLifecycleManagement from './components/tenders/TenderLifecycleManagement';
import FinancialReportGeneration from './components/tenders/FinancialReportGeneration';

// Import Bid Components
import MyBids from './components/bids/MyBids';
import PlaceBid from './components/bids/PlaceBid';
import BidComparison from './components/bids/BidComparison';
import EvaluationDashboard from './components/bids/EvaluationDashboard';
import ComplaintSystem from './components/bids/ComplaintSystem';
import PaymentSystem from './components/bids/PaymentSystem';
import DocumentDownload from './components/bids/DocumentDownload';

// Import Technical Evaluator Components
import TechnicalDashboard from './components/technical/TechnicalDashboard';
import TechnicalEvaluation from './components/technical/TechnicalEvaluation';
import PhysicalInspection from './components/technical/PhysicalInspection';
// Import Admin Components
import AdminDashboard from './components/admin/AdminDashboard';
import UserManagement from './components/admin/UserManagement';
import ComplaintManagement from './components/admin/ComplaintManagement';
import EmployeeRegistration from './components/admin/EmployeeRegistration';
import BidderApprovalManagement from './components/admin/BidderApprovalManagement';
import PublicTenderBrowsing from './components/public/PublicTenderBrowsing';

// Import Finance Components
import FinancialReview from './components/finance/FinancialReview';

import './App.css';

// Protected Route component
const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #2563eb',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}></div>
          <p style={{ color: '#6b7280' }}>Loading...</p>
        </div>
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
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        backgroundColor: '#f9fafb'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: '#dc2626', margin: '0 0 16px 0' }}>Access Denied</h1>
          <p style={{ color: '#6b7280' }}>You don't have permission to access this page.</p>
          <p style={{ color: '#6b7280', fontSize: '0.875rem', marginTop: '8px' }}>
            Your role: <strong>{user?.role}</strong> | Required roles: <strong>{allowedRoles.join(', ')}</strong>
          </p>
        </div>
      </div>
    );
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<PublicTenderBrowsing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<BidderRegistration />} />
            
            {/* Protected routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute allowedRoles={['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator', 'bidder']}>
                <Layout />
              </ProtectedRoute>
            }>
              {/* Dashboard */}
              <Route index element={<Dashboard />} />
              
              {/* Tender Routes */}
              <Route path="tenders" element={<Tenders />} />
              <Route path="create-tender" element={
                <ProtectedRoute allowedRoles={['purchasing_officer']}>
                  <CreateTender />
                </ProtectedRoute>
              } />
              <Route path="manage-tenders" element={
                <ProtectedRoute allowedRoles={['purchasing_officer']}>
                  <ManageTenders />
                </ProtectedRoute>
              } />
              <Route path="upload-tender-documents/:tenderId" element={
                <ProtectedRoute allowedRoles={['purchasing_officer']}>
                  <UploadTenderDocuments />
                </ProtectedRoute>
              } />
              <Route path="tender-lifecycle" element={
                <ProtectedRoute allowedRoles={['purchasing_officer']}>
                  <TenderLifecycleManagement />
                </ProtectedRoute>
              } />
              
              {/* Bid Routes */}
              <Route path="my-bids" element={
                <ProtectedRoute allowedRoles={['bidder']}>
                  <MyBids />
                </ProtectedRoute>
              } />
              <Route path="place-bid/:tenderId" element={
                <ProtectedRoute allowedRoles={['bidder']}>
                  <PlaceBid />
                </ProtectedRoute>
              } />
              <Route path="complaints" element={
                <ProtectedRoute allowedRoles={['bidder']}>
                  <ComplaintSystem />
                </ProtectedRoute>
              } />
              <Route path="payments" element={
                <ProtectedRoute allowedRoles={['bidder']}>
                  <PaymentSystem />
                </ProtectedRoute>
              } />
              <Route path="download-documents" element={
                <ProtectedRoute allowedRoles={['bidder']}>
                  <DocumentDownload />
                </ProtectedRoute>
              } />
              
              {/* Tender Committee Routes */}
              <Route path="committee-dashboard" element={
                <ProtectedRoute allowedRoles={['tender_committee']}>
                  <CommitteeTenders />
                </ProtectedRoute>
              } />
              <Route path="evaluations" element={
                <ProtectedRoute allowedRoles={['tender_committee']}>
                  <EvaluationDashboard />
                </ProtectedRoute>
              } />
              <Route path="bid-comparison" element={
                <ProtectedRoute allowedRoles={['tender_committee']}>
                  <BidComparison />
                </ProtectedRoute>
              } />
              <Route path="financial-reports" element={
                <ProtectedRoute allowedRoles={['tender_committee']}>
                  <FinancialReportGeneration />
                </ProtectedRoute>
              } />
              
              {/* Technical Evaluator Routes */}
              <Route path="technical-dashboard" element={
                <ProtectedRoute allowedRoles={['technical_evaluator']}>
                  <TechnicalDashboard />
                </ProtectedRoute>
              } />
              <Route path="technical-evaluation" element={
                <ProtectedRoute allowedRoles={['technical_evaluator']}>
                  <TechnicalEvaluation />
                </ProtectedRoute>
              } />
              <Route path="physical-inspection" element={
                <ProtectedRoute allowedRoles={['technical_evaluator']}>
                  <PhysicalInspection />
                </ProtectedRoute>
              } />
              {/* Finance Routes */}
              <Route path="financial-review" element={
                <ProtectedRoute allowedRoles={['finance_officer']}>
                  <FinancialReview />
                </ProtectedRoute>
              } />
              
              {/* Admin Routes */}
              <Route path="admin">
                <Route index element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } />
                <Route path="users" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UserManagement />
                  </ProtectedRoute>
                } />
                <Route path="complaints" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ComplaintManagement />
                  </ProtectedRoute>
                } />
                <Route path="employees" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <EmployeeRegistration />
                  </ProtectedRoute>
                } />
                <Route path="bidder-approvals" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <BidderApprovalManagement />
                  </ProtectedRoute>
                } />
              </Route>
            </Route>
            
            {/* Redirect unknown routes to login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;