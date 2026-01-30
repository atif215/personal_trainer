/**
 * Landing Page Component
 * Professional home page for unauthenticated users
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';

export function LandingPage() {
  const navigate = useNavigate();

  const handleSignUp = (role) => {
    navigate('/login?signup=true&role=' + role);
  };

  const handleLogin = () => {
    navigate('/login');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f9fafb' }}>
      {/* Navigation Bar */}
      <nav style={styles.navbar}>
        <div style={styles.navContainer}>
          <h2 style={styles.logo}>🏋️ FitTrainer</h2>
          <div style={styles.navButtons}>
            <button
              onClick={handleLogin}
              style={styles.loginBtn}
              onMouseEnter={(e) => (e.target.style.opacity = '0.9')}
              onMouseLeave={(e) => (e.target.style.opacity = '1')}
            >
              Login
            </button>
            <button
              onClick={() => handleSignUp('client')}
              style={styles.signupBtn}
              onMouseEnter={(e) => (e.target.style.background = '#764ba2')}
              onMouseLeave={(e) => (e.target.style.background = '#667eea')}
            >
              Sign Up
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section style={styles.hero}>
        <div style={styles.heroContent}>
          <h1 style={styles.heroTitle}>
            Transform Your Fitness Journey
          </h1>
          <p style={styles.heroSubtitle}>
            Connect with certified personal trainers, track your progress, and achieve your fitness goals with our comprehensive training platform.
          </p>
          <div style={styles.heroButtons}>
            <button
              onClick={() => handleSignUp('client')}
              style={styles.primaryButton}
              onMouseEnter={(e) => (e.target.transform = 'scale(1.05)')}
            >
              Get Started as Client
            </button>
            <button
              onClick={() => handleSignUp('trainer')}
              style={styles.secondaryButton}
              onMouseEnter={(e) => (e.target.opacity = '0.9')}
              onMouseLeave={(e) => (e.target.opacity = '1')}
            >
              Join as Trainer
            </button>
          </div>
        </div>
        <div style={styles.heroImage}>
          <div style={styles.imagePlaceholder}>
            <span style={{ fontSize: '80px' }}>💪</span>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section style={styles.features}>
        <div style={styles.sectionContainer}>
          <h2 style={styles.sectionTitle}>Why Choose FitTrainer?</h2>
          <div style={styles.featuresGrid}>
            {[
              {
                icon: '📅',
                title: 'Easy Scheduling',
                description: 'Book and manage training sessions seamlessly with real-time availability'
              },
              {
                icon: '📊',
                title: 'Progress Tracking',
                description: 'Monitor your fitness goals with detailed analytics and performance metrics'
              },
              {
                icon: '👥',
                title: 'Expert Trainers',
                description: 'Connect with certified personal trainers tailored to your fitness level'
              },
              {
                icon: '💬',
                title: 'Live Chat Support',
                description: 'Get instant feedback and guidance from your trainer anytime'
              },
              {
                icon: '📱',
                title: 'Mobile Friendly',
                description: 'Access your training programs on any device, anywhere, anytime'
              },
              {
                icon: '🎯',
                title: 'Personalized Plans',
                description: 'Get customized workout programs based on your specific goals'
              }
            ].map((feature, idx) => (
              <div key={idx} style={styles.featureCard}>
                <div style={styles.featureIcon}>{feature.icon}</div>
                <h3 style={styles.featureTitle}>{feature.title}</h3>
                <p style={styles.featureDescription}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Client vs Trainer Section */}
      <section style={styles.rolesSection}>
        <div style={styles.sectionContainer}>
          <h2 style={styles.sectionTitle}>For Everyone</h2>
          <div style={styles.rolesGrid}>
            {/* Client Card */}
            <div style={styles.roleCard}>
              <div style={styles.roleIconLarge}>👤</div>
              <h3 style={styles.roleTitle}>For Clients</h3>
              <ul style={styles.roleList}>
                <li>✓ Find certified personal trainers</li>
                <li>✓ Book training sessions</li>
                <li>✓ Track your progress</li>
                <li>✓ Access training programs</li>
                <li>✓ Chat with your trainer</li>
                <li>✓ View analytics</li>
              </ul>
              <button
                onClick={() => handleSignUp('client')}
                style={styles.roleButton}
                onMouseEnter={(e) => (e.target.background = '#764ba2')}
                onMouseLeave={(e) => (e.target.background = '#667eea')}
              >
                Sign Up as Client
              </button>
            </div>

            {/* Trainer Card */}
            <div style={styles.roleCard}>
              <div style={styles.roleIconLarge}>🏆</div>
              <h3 style={styles.roleTitle}>For Trainers</h3>
              <ul style={styles.roleList}>
                <li>✓ Build your client base</li>
                <li>✓ Manage sessions efficiently</li>
                <li>✓ Create custom programs</li>
                <li>✓ Track client progress</li>
                <li>✓ Real-time communication</li>
                <li>✓ Performance analytics</li>
              </ul>
              <button
                onClick={() => handleSignUp('trainer')}
                style={styles.roleButton}
                onMouseEnter={(e) => (e.target.background = '#764ba2')}
                onMouseLeave={(e) => (e.target.background = '#667eea')}
              >
                Sign Up as Trainer
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section style={styles.stats}>
        <div style={styles.sectionContainer}>
          <div style={styles.statsGrid}>
            <div style={styles.statItem}>
              <h3 style={styles.statNumber}>500+</h3>
              <p style={styles.statLabel}>Active Trainers</p>
            </div>
            <div style={styles.statItem}>
              <h3 style={styles.statNumber}>2000+</h3>
              <p style={styles.statLabel}>Happy Clients</p>
            </div>
            <div style={styles.statItem}>
              <h3 style={styles.statNumber}>50K+</h3>
              <p style={styles.statLabel}>Sessions Completed</p>
            </div>
            <div style={styles.statItem}>
              <h3 style={styles.statNumber}>95%</h3>
              <p style={styles.statLabel}>Satisfaction Rate</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={styles.cta}>
        <div style={styles.ctaContent}>
          <h2 style={styles.ctaTitle}>Ready to Transform Your Fitness?</h2>
          <p style={styles.ctaSubtitle}>
            Join thousands of people achieving their fitness goals with FitTrainer
          </p>
          <div style={styles.ctaButtons}>
            <button
              onClick={() => handleSignUp('client')}
              style={styles.ctaPrimaryButton}
              onMouseEnter={(e) => (e.target.transform = 'scale(1.05)')}
              onMouseLeave={(e) => (e.target.transform = 'scale(1)')}
            >
              Get Started Today
            </button>
            <button
              onClick={handleLogin}
              style={styles.ctaSecondaryButton}
              onMouseEnter={(e) => (e.target.opacity = '0.9')}
              onMouseLeave={(e) => (e.target.opacity = '1')}
            >
              Already a Member? Login
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={styles.footer}>
        <div style={styles.sectionContainer}>
          <div style={styles.footerContent}>
            <div>
              <h4 style={styles.footerTitle}>FitTrainer</h4>
              <p style={styles.footerText}>
                Your personal fitness companion connecting clients with certified trainers.
              </p>
            </div>
            <div>
              <h4 style={styles.footerTitle}>Quick Links</h4>
              <ul style={styles.footerList}>
                <li><button onClick={() => {}} style={styles.footerLink}>About Us</button></li>
                <li><button onClick={() => {}} style={styles.footerLink}>Contact</button></li>
                <li><button onClick={() => {}} style={styles.footerLink}>Privacy Policy</button></li>
              </ul>
            </div>
            <div>
              <h4 style={styles.footerTitle}>Contact</h4>
              <p style={styles.footerText}>
                📧 support@fittrainer.com<br />
                📱 077000000
              </p>
            </div>
          </div>
          <div style={styles.footerBottom}>
            <p>&copy; 2026 FitTrainer. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Styles
const styles = {
  navbar: {
    background: 'white',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    padding: '20px 0',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
  },
  navContainer: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: '28px',
    margin: 0,
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    backgroundClip: 'text',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    fontWeight: 'bold',
  },
  navButtons: {
    display: 'flex',
    gap: '15px',
  },
  loginBtn: {
    background: 'transparent',
    border: '2px solid #667eea',
    color: '#667eea',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'all 0.3s',
  },
  signupBtn: {
    background: '#667eea',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'all 0.3s',
  },
  hero: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '100px 20px',
    minHeight: '600px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '50px',
  },
  heroContent: {
    flex: 1,
    maxWidth: '600px',
  },
  heroTitle: {
    fontSize: '56px',
    fontWeight: 'bold',
    margin: '0 0 20px 0',
    lineHeight: '1.2',
  },
  heroSubtitle: {
    fontSize: '20px',
    marginBottom: '40px',
    opacity: 0.95,
    lineHeight: '1.6',
  },
  heroButtons: {
    display: 'flex',
    gap: '20px',
    flexWrap: 'wrap',
  },
  primaryButton: {
    background: 'white',
    color: '#667eea',
    border: 'none',
    padding: '15px 40px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  secondaryButton: {
    background: 'transparent',
    color: 'white',
    border: '2px solid white',
    padding: '13px 38px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  heroImage: {
    flex: 1,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholder: {
    width: '300px',
    height: '300px',
    background: 'rgba(255,255,255,0.2)',
    borderRadius: '20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(10px)',
  },
  features: {
    padding: '80px 20px',
    background: '#f9fafb',
  },
  sectionContainer: {
    maxWidth: '1200px',
    margin: '0 auto',
  },
  sectionTitle: {
    fontSize: '42px',
    textAlign: 'center',
    marginBottom: '60px',
    color: '#1f2937',
    fontWeight: 'bold',
  },
  featuresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '30px',
  },
  featureCard: {
    background: 'white',
    padding: '40px 30px',
    borderRadius: '12px',
    textAlign: 'center',
    boxShadow: '0 5px 20px rgba(0,0,0,0.08)',
    transition: 'all 0.3s',
    cursor: 'pointer',
  },
  featureIcon: {
    fontSize: '50px',
    marginBottom: '20px',
  },
  featureTitle: {
    fontSize: '20px',
    fontWeight: '600',
    marginBottom: '15px',
    color: '#1f2937',
  },
  featureDescription: {
    color: '#6b7280',
    fontSize: '15px',
    lineHeight: '1.6',
  },
  rolesSection: {
    padding: '80px 20px',
    background: 'white',
  },
  rolesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
    gap: '40px',
  },
  roleCard: {
    background: '#f9fafb',
    padding: '50px 40px',
    borderRadius: '16px',
    border: '2px solid #e5e7eb',
    textAlign: 'center',
    transition: 'all 0.3s',
  },
  roleIconLarge: {
    fontSize: '80px',
    marginBottom: '20px',
  },
  roleTitle: {
    fontSize: '28px',
    fontWeight: 'bold',
    marginBottom: '30px',
    color: '#1f2937',
  },
  roleList: {
    listStyle: 'none',
    padding: 0,
    marginBottom: '30px',
    textAlign: 'left',
  },
  roleButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '15px 40px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    width: '100%',
    transition: 'all 0.3s',
  },
  stats: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '60px 20px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '40px',
    textAlign: 'center',
  },
  statItem: {
    padding: '20px',
  },
  statNumber: {
    fontSize: '48px',
    fontWeight: 'bold',
    margin: '0 0 10px 0',
  },
  statLabel: {
    fontSize: '18px',
    opacity: 0.9,
    margin: 0,
  },
  cta: {
    background: '#f9fafb',
    padding: '80px 20px',
    textAlign: 'center',
  },
  ctaContent: {
    maxWidth: '600px',
    margin: '0 auto',
  },
  ctaTitle: {
    fontSize: '42px',
    fontWeight: 'bold',
    marginBottom: '20px',
    color: '#1f2937',
  },
  ctaSubtitle: {
    fontSize: '18px',
    color: '#6b7280',
    marginBottom: '40px',
    lineHeight: '1.6',
  },
  ctaButtons: {
    display: 'flex',
    gap: '20px',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  ctaPrimaryButton: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    border: 'none',
    padding: '15px 40px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  ctaSecondaryButton: {
    background: 'white',
    color: '#667eea',
    border: '2px solid #667eea',
    padding: '13px 38px',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  footer: {
    background: '#1f2937',
    color: '#d1d5db',
    padding: '60px 20px 20px 20px',
  },
  footerContent: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '40px',
    marginBottom: '40px',
  },
  footerTitle: {
    color: 'white',
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '15px',
  },
  footerText: {
    lineHeight: '1.8',
    margin: 0,
  },
  footerList: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  footerLink: {
    color: '#d1d5db',
    textDecoration: 'none',
    transition: 'all 0.3s',
    display: 'block',
    marginBottom: '10px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    fontSize: 'inherit',
  },
  footerBottom: {
    borderTop: '1px solid #374151',
    paddingTop: '20px',
    textAlign: 'center',
    color: '#9ca3af',
  },
};
