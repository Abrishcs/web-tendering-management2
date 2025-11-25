import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const BidderRegistration = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    region: '',
    website: '',
    description: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.companyName.trim()) newErrors.companyName = 'Company name is required';
    if (!formData.contactPerson.trim()) newErrors.contactPerson = 'Contact person is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Email is invalid';
    if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
    if (!formData.address.trim()) newErrors.address = 'Address is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (!formData.region.trim()) newErrors.region = 'Region is required';
    if (!formData.password) newErrors.password = 'Password is required';
    else if (formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/users/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          role: 'bidder',
          status: 'pending' // Awaiting admin approval
        }),
      });

      const result = await response.json();

      if (result.success) {
        alert('✅ Registration submitted successfully! Your account is pending admin approval. You will receive an email notification once approved.');
        navigate('/login');
      } else {
        alert(`❌ Registration failed: ${result.message}`);
      }
    } catch (error) {
      console.error('Registration error:', error);
      alert('❌ Registration failed. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '0',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Animated background decoration */}
      <div style={{
        position: 'absolute',
        top: '-100px',
        right: '-100px',
        width: '400px',
        height: '400px',
        background: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '50%',
        filter: 'blur(80px)',
        animation: 'float 20s ease-in-out infinite'
      }}></div>
      <div style={{
        position: 'absolute',
        bottom: '-150px',
        left: '-150px',
        width: '500px',
        height: '500px',
        background: 'rgba(255, 255, 255, 0.08)',
        borderRadius: '50%',
        filter: 'blur(100px)',
        animation: 'float 25s ease-in-out infinite'
      }}></div>
      {/* Professional Header */}
      <header style={{
        background: 'rgba(255, 255, 255, 0.1)',
        backdropFilter: 'blur(20px)',
        color: 'white',
        padding: '24px 0',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
        position: 'relative',
        zIndex: 10
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '56px',
                height: '56px',
                background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0%, rgba(255, 255, 255, 0.1) 100%)',
                borderRadius: '14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.75rem',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.1)'
              }}>
                🏛️
              </div>
              <div>
                <h1 style={{ fontSize: '1.75rem', fontWeight: '800', margin: '0 0 4px 0', letterSpacing: '-0.5px' }}>
                  WSU Tendering System
                </h1>
                <p style={{ fontSize: '0.875rem', margin: 0, opacity: 0.95, fontWeight: '500' }}>
                  Bidder Registration Portal
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <Link
                to="/"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  color: 'white',
                  padding: '10px 20px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  fontWeight: '600',
                  fontSize: '0.875rem',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.25)';
                  e.target.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                  e.target.style.transform = 'translateY(0)';
                }}
              >
                🏠 Home
              </Link>
              <Link
                to="/login"
                style={{
                  backgroundColor: 'white',
                  color: '#667eea',
                  padding: '10px 20px',
                  borderRadius: '10px',
                  textDecoration: 'none',
                  fontWeight: '700',
                  fontSize: '0.875rem',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#f8fafc';
                  e.target.style.transform = 'translateY(-2px)';
                  e.target.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'white';
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
                }}
              >
                🔐 Sign In
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '48px 20px', position: 'relative', zIndex: 5 }}>
        {/* Registration Form */}
        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '24px', 
          padding: '48px', 
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3), 0 0 0 1px rgba(0, 0, 0, 0.05)',
          border: 'none',
          position: 'relative'
        }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <div style={{
              width: '100px',
              height: '100px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.5rem',
              margin: '0 auto 24px',
              boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)',
              animation: 'pulse 2s ease-in-out infinite'
            }}>
              ✍️
            </div>
            <h2 style={{ 
              fontSize: '2.25rem', 
              fontWeight: '800', 
              color: '#111827', 
              margin: '0 0 12px 0',
              letterSpacing: '-0.5px'
            }}>
              Register as Bidder
            </h2>
            <p style={{ fontSize: '1.0625rem', color: '#64748b', margin: 0, fontWeight: '500', lineHeight: '1.6' }}>
              Join our transparent tendering process. Your registration will be reviewed by our admin team.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Company Information */}
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                color: '#111827', 
                margin: '0 0 20px 0',
                paddingBottom: '8px',
                borderBottom: '2px solid #e5e7eb'
              }}>
                🏢 Company Information
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Company Name *
                  </label>
                  <input
                    type="text"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.companyName ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.companyName) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.companyName ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                    placeholder="Enter company name"
                  />
                  {errors.companyName && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.companyName}
                    </p>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    value={formData.contactPerson}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.contactPerson ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.contactPerson) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.contactPerson ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                    placeholder="Full name of contact person"
                  />
                  {errors.contactPerson && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.contactPerson}
                    </p>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Email Address *
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.email ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.email) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.email ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                    placeholder="company@example.com"
                  />
                  {errors.email && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.phone ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.phone) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.phone ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                    placeholder="+251 9X XXX XXXX"
                  />
                  {errors.phone && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Address *
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.address ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.address) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.address ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                  placeholder="Street address"
                />
                {errors.address && (
                  <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                    {errors.address}
                  </p>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    City *
                  </label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.city ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.city) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.city ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                    placeholder="City"
                  />
                  {errors.city && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Region *
                  </label>
                  <select
                    name="region"
                    value={formData.region}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.region ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box',
                      cursor: 'pointer'
                    }}
                    onFocus={(e) => {
                      if (!errors.region) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.region ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                  >
                    <option value="">Select Region</option>
                    <option value="Addis Ababa">Addis Ababa</option>
                    <option value="Afar">Afar</option>
                    <option value="Amhara">Amhara</option>
                    <option value="Benishangul-Gumuz">Benishangul-Gumuz</option>
                    <option value="Dire Dawa">Dire Dawa</option>
                    <option value="Gambela">Gambela</option>
                    <option value="Harari">Harari</option>
                    <option value="Oromia">Oromia</option>
                    <option value="Sidama">Sidama</option>
                    <option value="SNNPR">SNNPR</option>
                    <option value="Somali">Somali</option>
                    <option value="South West Ethiopia">South West Ethiopia</option>
                    <option value="Tigray">Tigray</option>
                  </select>
                  {errors.region && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.region}
                    </p>
                  )}
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Company Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '12px',
                    fontSize: '0.9375rem',
                    backgroundColor: '#ffffff',
                    resize: 'vertical',
                    transition: 'all 0.2s ease',
                    outline: 'none',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#667eea';
                    e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e2e8f0';
                    e.target.style.boxShadow = 'none';
                  }}
                  placeholder="Brief description of your company and services"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                  Website <span style={{ color: '#94a3b8', fontWeight: '400' }}>(Optional)</span>
                </label>
                <input
                  type="url"
                  name="website"
                  value={formData.website}
                  onChange={handleChange}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    border: '2px solid #e2e8f0',
                    borderRadius: '12px',
                    fontSize: '0.9375rem',
                    backgroundColor: '#ffffff',
                    transition: 'all 0.2s ease',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                  placeholder="https://www.company.com"
                  onFocus={(e) => {
                    e.target.style.borderColor = '#667eea';
                    e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = '#e2e8f0';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            {/* Account Security */}
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ 
                fontSize: '1.25rem', 
                fontWeight: '600', 
                color: '#111827', 
                margin: '0 0 20px 0',
                paddingBottom: '8px',
                borderBottom: '2px solid #e5e7eb'
              }}>
                🔐 Account Security
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Password *
                  </label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.password ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.password) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.password ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                    placeholder="Minimum 6 characters"
                  />
                  {errors.password && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                    Confirm Password *
                  </label>
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    style={{
                      width: '100%',
                      padding: '14px 16px',
                      border: `2px solid ${errors.confirmPassword ? '#ef4444' : '#e2e8f0'}`,
                      borderRadius: '12px',
                      fontSize: '0.9375rem',
                      backgroundColor: '#ffffff',
                      transition: 'all 0.2s ease',
                      outline: 'none',
                      boxSizing: 'border-box'
                    }}
                    onFocus={(e) => {
                      if (!errors.confirmPassword) {
                        e.target.style.borderColor = '#667eea';
                        e.target.style.boxShadow = '0 0 0 3px rgba(102, 126, 234, 0.1)';
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = errors.confirmPassword ? '#ef4444' : '#e2e8f0';
                      e.target.style.boxShadow = 'none';
                    }}
                    placeholder="Confirm your password"
                  />
                  {errors.confirmPassword && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', margin: '4px 0 0 0' }}>
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div style={{ textAlign: 'center', marginTop: '32px' }}>
              <button
                type="submit"
                disabled={loading}
                style={{
                  background: loading ? '#94a3b8' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  padding: '16px 48px',
                  borderRadius: '12px',
                  border: 'none',
                  fontSize: '1.0625rem',
                  fontWeight: '700',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease',
                  minWidth: '240px',
                  boxShadow: loading ? 'none' : '0 8px 20px rgba(102, 126, 234, 0.4)',
                  letterSpacing: '0.3px'
                }}
                onMouseEnter={(e) => {
                  if (!loading) {
                    e.target.style.transform = 'translateY(-3px)';
                    e.target.style.boxShadow = '0 12px 28px rgba(102, 126, 234, 0.5)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!loading) {
                    e.target.style.transform = 'translateY(0)';
                    e.target.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.4)';
                  }
                }}
              >
                {loading ? (
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
                    <span style={{
                      width: '18px',
                      height: '18px',
                      border: '2px solid rgba(255, 255, 255, 0.3)',
                      borderTop: '2px solid white',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite'
                    }}></span>
                    Processing...
                  </span>
                ) : (
                  '✨ Submit Registration'
                )}
              </button>
              <p style={{ 
                margin: '16px 0 0 0', 
                fontSize: '0.8125rem', 
                color: '#94a3b8',
                fontWeight: '500'
              }}>
                Already have an account?{' '}
                <Link 
                  to="/login" 
                  style={{ 
                    color: '#667eea',
                    fontWeight: '600',
                    textDecoration: 'none',
                    borderBottom: '1px solid transparent',
                    transition: 'border-color 0.2s'
                  }}
                  onMouseEnter={(e) => e.target.style.borderBottomColor = '#667eea'}
                  onMouseLeave={(e) => e.target.style.borderBottomColor = 'transparent'}
                >
                  Sign in here
                </Link>
              </p>
            </div>
          </form>
        </div>

        {/* Information Card */}
        <div style={{ 
          background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)',
          borderRadius: '16px', 
          padding: '28px', 
          marginTop: '32px',
          border: '1px solid rgba(102, 126, 234, 0.2)',
          backdropFilter: 'blur(10px)'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '18px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)'
            }}>
              💡
            </div>
            <div style={{ flex: 1 }}>
              <h4 style={{ 
                fontSize: '1.125rem', 
                fontWeight: '700', 
                color: '#1e293b', 
                margin: '0 0 12px 0'
              }}>
                Registration Process
              </h4>
              <ul style={{ 
                fontSize: '0.9375rem', 
                color: '#475569', 
                margin: 0, 
                paddingLeft: '24px',
                lineHeight: '1.8',
                listStyle: 'none'
              }}>
                <li style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#667eea', fontWeight: '600' }}>✓</span>
                  Your registration will be reviewed by our admin team
                </li>
                <li style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#667eea', fontWeight: '600' }}>✓</span>
                  You will receive an email notification once approved
                </li>
                <li style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#667eea', fontWeight: '600' }}>✓</span>
                  After approval, you can login and start bidding on tenders
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#667eea', fontWeight: '600' }}>✓</span>
                  All information provided will be kept confidential
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes float {
            0%, 100% { transform: translate(0, 0) scale(1); }
            50% { transform: translate(30px, -30px) scale(1.1); }
          }
          @keyframes pulse {
            0%, 100% { transform: scale(1); box-shadow: 0 10px 30px rgba(102, 126, 234, 0.4); }
            50% { transform: scale(1.05); box-shadow: 0 15px 40px rgba(102, 126, 234, 0.6); }
          }
        `}
      </style>
    </div>
  );
};

export default BidderRegistration;

