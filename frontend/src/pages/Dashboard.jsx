import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();

  // Mock data for demonstration
  const stats = {
    activeTenders: 12,
    myBids: 5,
    awardedTenders: 2,
    pendingActions: 3
  };

  const recentTenders = [
    { id: 1, title: 'Construction of Library Building', deadline: '2024-03-15', status: 'Active' },
    { id: 2, title: 'Supply of Lab Equipment', deadline: '2024-03-20', status: 'Active' },
    { id: 3, title: 'Campus Network Installation', deadline: '2024-02-28', status: 'Closed' }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.profile?.fullName || user?.username}!
        </h1>
        <p className="text-gray-600 mt-2">
          {user?.role === 'bidder' 
            ? 'Check out the latest tenders and manage your bids.'
            : 'Manage tenders and oversee the procurement process.'
          }
        </p>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card bg-blue-50 border-blue-200">
          <h3 className="text-lg font-semibold text-blue-800">Active Tenders</h3>
          <p className="text-3xl font-bold text-blue-600 mt-2">{stats.activeTenders}</p>
          <p className="text-sm text-blue-600 mt-1">Open for bidding</p>
        </div>

        <div className="card bg-green-50 border-green-200">
          <h3 className="text-lg font-semibold text-green-800">My Bids</h3>
          <p className="text-3xl font-bold text-green-600 mt-2">{stats.myBids}</p>
          <p className="text-sm text-green-600 mt-1">Submitted proposals</p>
        </div>

        <div className="card bg-purple-50 border-purple-200">
          <h3 className="text-lg font-semibold text-purple-800">Awarded</h3>
          <p className="text-3xl font-bold text-purple-600 mt-2">{stats.awardedTenders}</p>
          <p className="text-sm text-purple-600 mt-1">Successful tenders</p>
        </div>

        <div className="card bg-orange-50 border-orange-200">
          <h3 className="text-lg font-semibold text-orange-800">Pending</h3>
          <p className="text-3xl font-bold text-orange-600 mt-2">{stats.pendingActions}</p>
          <p className="text-sm text-orange-600 mt-1">Actions required</p>
        </div>
      </div>

      {/* Quick Actions & Recent Tenders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <Link to="/tenders" className="block btn-primary text-center">
              Browse Tenders
            </Link>
            {user?.role === 'bidder' && (
              <Link to="/my-bids" className="block btn-secondary text-center">
                View My Bids
              </Link>
            )}
            {(user?.role === 'admin' || user?.role === 'purchasing_officer') && (
              <Link to="/create-tender" className="block bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors text-center">
                Create New Tender
              </Link>
            )}
          </div>
        </div>

        {/* Recent Tenders */}
        <div className="card">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Tenders</h2>
          <div className="space-y-4">
            {recentTenders.map((tender) => (
              <div key={tender.id} className="border-b border-gray-200 pb-3 last:border-0">
                <h3 className="font-medium text-gray-900">{tender.title}</h3>
                <div className="flex justify-between items-center mt-1">
                  <span className="text-sm text-gray-600">
                    Deadline: {new Date(tender.deadline).toLocaleDateString()}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    tender.status === 'Active' 
                      ? 'bg-green-100 text-green-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {tender.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <Link to="/tenders" className="block text-center text-blue-600 hover:text-blue-700 mt-4 font-medium">
            View All Tenders →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;