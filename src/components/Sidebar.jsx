import React from 'react';
import { 
  LayoutDashboard, 
  PlayCircle, 
  BookOpen, 
  MessageSquare, 
  Settings, 
  Sparkles,
  Award,
  BookMarked
} from 'lucide-react';

const Sidebar = ({ activeTab, setActiveTab, hasKey, historyCount = 0 }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'simulator', label: 'Mock Interview', icon: PlayCircle },
    { id: 'bank', label: 'Question Bank', icon: BookOpen },
    { id: 'chat', label: 'AI Coach Chat', icon: MessageSquare },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside style={styles.sidebar}>
      {/* Brand Header */}
      <div style={styles.brand}>
        <div style={styles.logoContainer}>
          <Sparkles size={22} color="#818cf8" />
        </div>
        <span style={styles.brandText}>Interview<span style={{ color: '#a855f7' }}>AI</span></span>
      </div>

      {/* Mode Status Badge */}
      <div style={styles.statusBox}>
        {hasKey ? (
          <div style={{ ...styles.badge, ...styles.badgePremium }}>
            <Sparkles size={12} style={{ marginRight: '4px' }} />
            AI Enabled
          </div>
        ) : (
          <div style={{ ...styles.badge, ...styles.badgeDemo }}>
            Demo Mode
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav style={styles.nav}>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                ...styles.navItem,
                ...(isActive ? styles.navItemActive : {}),
              }}
            >
              <Icon 
                size={18} 
                style={{ 
                  marginRight: '12px',
                  color: isActive ? '#a855f7' : '#94a3b8',
                  transition: 'color var(--transition-fast)'
                }} 
              />
              <span style={isActive ? styles.navTextActive : styles.navText}>{item.label}</span>
              {item.id === 'simulator' && historyCount > 0 && (
                <span style={styles.countBadge}>{historyCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Mini Progress Card */}
      <div style={styles.progressCard}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Award size={16} color="#fbbf24" />
          <span style={styles.progressTitle}>Your Prep Level</span>
        </div>
        <div style={styles.progressBarBg}>
          <div 
            style={{ 
              ...styles.progressBarFill, 
              width: `${Math.min(100, Math.max(10, historyCount * 20))}%` 
            }} 
          />
        </div>
        <div style={styles.progressSub}>
          {historyCount === 0 ? 'Start your first mock!' : `${historyCount} session${historyCount > 1 ? 's' : ''} completed`}
        </div>
      </div>
    </aside>
  );
};

const styles = {
  sidebar: {
    width: '260px',
    background: 'rgba(15, 23, 42, 0.85)',
    backdropFilter: 'blur(20px)',
    borderRight: '1px solid rgba(255, 255, 255, 0.08)',
    display: 'flex',
    flexDirection: 'column',
    padding: '1.5rem 1rem',
    height: '100vh',
    flexShrink: 0,
    zIndex: 10,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '0.5rem 0.75rem',
    marginBottom: '1rem',
  },
  logoContainer: {
    background: 'rgba(99, 102, 241, 0.15)',
    border: '1px solid rgba(99, 102, 241, 0.3)',
    borderRadius: '10px',
    padding: '6px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 15px rgba(99, 102, 241, 0.2)',
  },
  brandText: {
    fontFamily: 'var(--font-heading)',
    fontSize: '1.35rem',
    fontWeight: '700',
    color: '#f8fafc',
    letterSpacing: '-0.02em',
  },
  statusBox: {
    padding: '0 0.75rem',
    marginBottom: '1.5rem',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '4px 10px',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: '600',
    letterSpacing: '0.02em',
    width: '100%',
  },
  badgePremium: {
    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(168, 85, 247, 0.15) 100%)',
    border: '1px solid rgba(168, 85, 247, 0.3)',
    color: '#d8b4fe',
  },
  badgeDemo: {
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: '#94a3b8',
  },
  nav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flexGrow: 1,
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    padding: '10px 14px',
    borderRadius: '10px',
    border: 'none',
    background: 'transparent',
    color: '#94a3b8',
    cursor: 'pointer',
    textAlign: 'left',
    fontSize: '0.925rem',
    fontFamily: 'var(--font-sans)',
    fontWeight: '500',
    transition: 'all var(--transition-fast)',
    width: '100%',
  },
  navItemActive: {
    background: 'rgba(255, 255, 255, 0.04)',
    borderLeft: '3px solid #a855f7',
    color: '#f8fafc',
    paddingLeft: '11px', // Keep spacing identical
  },
  navText: {
    transition: 'color var(--transition-fast)',
  },
  navTextActive: {
    color: '#f8fafc',
    fontWeight: '600',
  },
  countBadge: {
    marginLeft: 'auto',
    background: 'rgba(168, 85, 247, 0.15)',
    border: '1px solid rgba(168, 85, 247, 0.3)',
    color: '#d8b4fe',
    fontSize: '0.7rem',
    fontWeight: '700',
    padding: '2px 6px',
    borderRadius: '9999px',
  },
  progressCard: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-color)',
    borderRadius: '12px',
    padding: '12px 14px',
    marginTop: 'auto',
  },
  progressTitle: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#cbd5e1',
    fontFamily: 'var(--font-heading)',
  },
  progressBarBg: {
    width: '100%',
    height: '6px',
    background: 'rgba(255, 255, 255, 0.08)',
    borderRadius: '3px',
    overflow: 'hidden',
    marginBottom: '6px',
  },
  progressBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #6366f1, #a855f7)',
    borderRadius: '3px',
    transition: 'width 0.5s ease',
  },
  progressSub: {
    fontSize: '0.7rem',
    color: '#64748b',
    fontWeight: '500',
  }
};

export default Sidebar;
