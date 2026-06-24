import React from 'react';
import { 
  Play, 
  TrendingUp, 
  Award, 
  Calendar, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  MessageSquare,
  BookOpen
} from 'lucide-react';

const Dashboard = ({ history = [], setActiveTab }) => {
  // Compute Stats from history
  const totalSessions = history.length;
  
  const avgScore = totalSessions > 0 
    ? Math.round(history.reduce((acc, curr) => acc + curr.score, 0) / totalSessions)
    : 0;

  const highestScore = totalSessions > 0
    ? Math.max(...history.map(h => h.score))
    : 0;

  // Compute average sub-scores
  const avgCommunication = totalSessions > 0
    ? Math.round(history.reduce((acc, curr) => acc + (curr.scores?.communication || 0), 0) / totalSessions)
    : 0;

  const avgContent = totalSessions > 0
    ? Math.round(history.reduce((acc, curr) => acc + (curr.scores?.content || 0), 0) / totalSessions)
    : 0;

  const avgStructure = totalSessions > 0
    ? Math.round(history.reduce((acc, curr) => acc + (curr.scores?.structure || 0), 0) / totalSessions)
    : 0;

  // Extract strengths/weaknesses from history or use defaults
  let dynamicStrengths = [];
  let dynamicWeaknesses = [];

  if (totalSessions > 0) {
    history.forEach(session => {
      if (session.evaluation?.strengths) {
        dynamicStrengths.push(...session.evaluation.strengths);
      }
      if (session.evaluation?.weaknesses) {
        dynamicWeaknesses.push(...session.evaluation.weaknesses);
      }
    });
    // Remove duplicates and limit to 4
    dynamicStrengths = [...new Set(dynamicStrengths)].slice(0, 4);
    dynamicWeaknesses = [...new Set(dynamicWeaknesses)].slice(0, 4);
  }

  const defaultStrengths = [
    "Ready to articulate coding concepts clearly.",
    "Responsive to feedback and structured answers.",
    "Knows how to set up general background context."
  ];

  const defaultWeaknesses = [
    "Structuring behavioral responses using the STAR method.",
    "Quantifying achievements and results with data.",
    "Keeping answers concise and avoiding filler words."
  ];

  const displayStrengths = dynamicStrengths.length > 0 ? dynamicStrengths : defaultStrengths;
  const displayWeaknesses = dynamicWeaknesses.length > 0 ? dynamicWeaknesses : defaultWeaknesses;

  // Generate SVG chart coordinates for scores
  const renderChart = () => {
    if (totalSessions < 2) {
      // Return a placeholder illustration or gradient if insufficient data
      return (
        <div style={styles.emptyChart}>
          <TrendingUp size={36} color="#64748b" style={{ marginBottom: '10px' }} />
          <p style={{ color: '#cbd5e1', fontWeight: '500' }}>Progress Chart</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', maxWidth: '300px' }}>
            Complete at least 2 mock interviews to generate your historical score trend.
          </p>
        </div>
      );
    }

    const padding = 40;
    const width = 600;
    const height = 180;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;

    const points = history.map((session, index) => {
      const x = padding + (index / (totalSessions - 1)) * chartWidth;
      // Invert Y coordinate because SVG (0,0) is top-left
      const y = padding + chartHeight - (session.score / 100) * chartHeight;
      return { x, y, score: session.score, role: session.role };
    });

    const pathD = points.reduce((acc, curr, index) => {
      return index === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`;
    }, "");

    const areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

    return (
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%' }}>
        <defs>
          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        
        {/* Grid lines */}
        <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" />
        <line x1={padding} y1={padding + chartHeight / 2} x2={width - padding} y2={padding + chartHeight / 2} stroke="rgba(255,255,255,0.05)" />
        <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.1)" />

        {/* X Axis Labels */}
        {points.map((p, idx) => (
          <text 
            key={idx} 
            x={p.x} 
            y={height - 15} 
            fill="#64748b" 
            fontSize="10" 
            textAnchor="middle"
          >
            Session {idx + 1}
          </text>
        ))}

        {/* Y Axis Labels */}
        <text x={15} y={padding + 5} fill="#64748b" fontSize="10">100</text>
        <text x={15} y={padding + chartHeight / 2 + 5} fill="#64748b" fontSize="10">50</text>
        <text x={15} y={height - padding + 5} fill="#64748b" fontSize="10">0</text>

        {/* Area fill */}
        <path d={areaD} fill="url(#chartGradient)" />

        {/* Line plot */}
        <path d={pathD} fill="none" stroke="url(#lineGradient)" strokeWidth="3" strokeLinecap="round" />
        <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>

        {/* Data points */}
        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="5" fill="#0f172a" stroke="#a855f7" strokeWidth="2.5" />
            <rect 
              x={p.x - 15} 
              y={p.y - 25} 
              width="30" 
              height="16" 
              rx="4" 
              fill="rgba(15, 23, 42, 0.9)" 
              stroke="rgba(255,255,255,0.1)" 
              strokeWidth="0.5" 
            />
            <text 
              x={p.x} 
              y={p.y - 14} 
              fill="#f8fafc" 
              fontSize="9" 
              fontWeight="bold" 
              textAnchor="middle"
            >
              {p.score}
            </text>
          </g>
        ))}
      </svg>
    );
  };

  return (
    <div className="view-container">
      {/* Welcome Banner */}
      <div style={styles.welcomeBanner}>
        <div style={{ zIndex: 2 }}>
          <h1 className="text-gradient">Prepare to Ace Your Interviews</h1>
          <p style={{ color: '#cbd5e1', fontSize: '1.05rem', maxWidth: '600px', marginTop: '0.25rem' }}>
            Simulate realistic mock interviews, receive comprehensive feedback, and polish your answers with our AI-powered assistant.
          </p>
          <button 
            className="btn btn-primary" 
            onClick={() => setActiveTab('simulator')} 
            style={{ marginTop: '1.25rem' }}
          >
            <Play size={16} fill="white" /> Start Free Mock Session
          </button>
        </div>
        <div style={styles.glowingOrb} />
      </div>

      {/* Stats Cards Row */}
      <div style={styles.statsGrid}>
        <div className="glass-panel" style={styles.statCard}>
          <div style={styles.statIconContainer}>
            <Award size={20} color="#fbbf24" />
          </div>
          <div>
            <div style={styles.statLabel}>Completed Mocks</div>
            <div style={styles.statVal}>{totalSessions}</div>
          </div>
        </div>

        <div className="glass-panel" style={styles.statCard}>
          <div style={{ ...styles.statIconContainer, background: 'rgba(99, 102, 241, 0.15)' }}>
            <TrendingUp size={20} color="#6366f1" />
          </div>
          <div>
            <div style={styles.statLabel}>Average AI Score</div>
            <div style={styles.statVal}>{avgScore > 0 ? `${avgScore}%` : 'N/A'}</div>
          </div>
        </div>

        <div className="glass-panel" style={styles.statCard}>
          <div style={{ ...styles.statIconContainer, background: 'rgba(16, 185, 129, 0.15)' }}>
            <CheckCircle2 size={20} color="#10b981" />
          </div>
          <div>
            <div style={styles.statLabel}>Best Performance</div>
            <div style={styles.statVal}>{highestScore > 0 ? `${highestScore}%` : 'N/A'}</div>
          </div>
        </div>

        <div className="glass-panel" style={styles.statCard}>
          <div style={{ ...styles.statIconContainer, background: 'rgba(245, 158, 11, 0.15)' }}>
            <Calendar size={20} color="#f59e0b" />
          </div>
          <div>
            <div style={styles.statLabel}>Preparation Rating</div>
            <div style={styles.statVal}>
              {avgScore === 0 ? 'Not Rated' : avgScore >= 85 ? 'Excellent' : avgScore >= 70 ? 'Intermediate' : 'Needs Practice'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Panel Grid */}
      <div style={styles.mainGrid}>
        {/* Left Column: Analytics Chart */}
        <div className="glass-panel" style={styles.chartPanel}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem' }}>
            <TrendingUp size={18} color="#6366f1" /> Score Progression
          </h3>
          <div style={styles.chartContainer}>
            {renderChart()}
          </div>
          {totalSessions > 0 && (
            <div style={styles.subScoresContainer}>
              <div style={styles.subScoreItem}>
                <span style={styles.subScoreLabel}>Communication</span>
                <span style={{ ...styles.subScoreVal, color: '#38bdf8' }}>{avgCommunication}%</span>
              </div>
              <div style={styles.subScoreItem}>
                <span style={styles.subScoreLabel}>Content Depth</span>
                <span style={{ ...styles.subScoreVal, color: '#818cf8' }}>{avgContent}%</span>
              </div>
              <div style={styles.subScoreItem}>
                <span style={styles.subScoreLabel}>STAR Structure</span>
                <span style={{ ...styles.subScoreVal, color: '#d8b4fe' }}>{avgStructure}%</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: AI Feedback Insights */}
        <div className="glass-panel" style={styles.feedbackPanel}>
          <h3>AI Coach Insights</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Aggregated advice based on your practice responses.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
            {/* Strengths */}
            <div>
              <div style={styles.feedbackTitle}>
                <CheckCircle2 size={16} color="#10b981" />
                <span style={{ color: '#6ee7b7' }}>Key Strengths</span>
              </div>
              <ul style={styles.feedbackList}>
                {displayStrengths.map((str, idx) => (
                  <li key={idx} style={styles.feedbackListItem}>{str}</li>
                ))}
              </ul>
            </div>

            {/* Weaknesses */}
            <div>
              <div style={styles.feedbackTitle}>
                <AlertCircle size={16} color="#f59e0b" />
                <span style={{ color: '#fcd34d' }}>Areas to Focus On</span>
              </div>
              <ul style={styles.feedbackList}>
                {displayWeaknesses.map((weak, idx) => (
                  <li key={idx} style={styles.feedbackListItem}>{weak}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Access Menu */}
      <div>
        <h3 style={{ marginBottom: '1rem', textAlign: 'left' }}>Prepare Faster</h3>
        <div style={styles.quickAccessGrid}>
          <div 
            className="glass-panel glass-panel-interactive" 
            onClick={() => setActiveTab('simulator')}
            style={styles.quickAccessCard}
          >
            <div style={styles.quickAccessIconBg}>
              <Play size={20} color="#a855f7" fill="#a855f7" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <h4 style={{ fontSize: '1.05rem', marginBottom: '2px' }}>Start Mock Simulator</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Configure questions and practice under pressure.</p>
            </div>
            <ChevronRight size={16} style={styles.arrowIcon} />
          </div>

          <div 
            className="glass-panel glass-panel-interactive" 
            onClick={() => setActiveTab('bank')}
            style={styles.quickAccessCard}
          >
            <div style={{ ...styles.quickAccessIconBg, background: 'rgba(99, 102, 241, 0.15)' }}>
              <BookOpen size={20} color="#6366f1" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <h4 style={{ fontSize: '1.05rem', marginBottom: '2px' }}>Question Library</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Review templates and guidelines for standard questions.</p>
            </div>
            <ChevronRight size={16} style={styles.arrowIcon} />
          </div>

          <div 
            className="glass-panel glass-panel-interactive" 
            onClick={() => setActiveTab('chat')}
            style={styles.quickAccessCard}
          >
            <div style={{ ...styles.quickAccessIconBg, background: 'rgba(6, 182, 212, 0.15)' }}>
              <MessageSquare size={20} color="#06b6d4" />
            </div>
            <div style={{ textAlign: 'left' }}>
              <h4 style={{ fontSize: '1.05rem', marginBottom: '2px' }}>Chat Coach</h4>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Ask specific questions, get resume review, and negotiate.</p>
            </div>
            <ChevronRight size={16} style={styles.arrowIcon} />
          </div>
        </div>
      </div>
    </div>
  );
};

const styles = {
  welcomeBanner: {
    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12) 0%, rgba(168, 85, 247, 0.12) 100%)',
    border: '1px solid rgba(168, 85, 247, 0.2)',
    borderRadius: '16px',
    padding: '2.5rem 2rem',
    position: 'relative',
    overflow: 'hidden',
    textAlign: 'left',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  glowingOrb: {
    position: 'absolute',
    right: '-100px',
    top: '-50px',
    width: '350px',
    height: '350px',
    background: 'radial-gradient(circle, rgba(168, 85, 247, 0.15) 0%, rgba(0, 0, 0, 0) 70%)',
    filter: 'blur(40px)',
    zIndex: 1,
    pointerEvents: 'none',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '1.25rem',
  },
  statCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '1.25rem 1.5rem',
    textAlign: 'left',
  },
  statIconContainer: {
    background: 'rgba(251, 191, 36, 0.15)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    padding: '10px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: '0.8rem',
    fontWeight: '500',
    color: '#94a3b8',
    marginBottom: '2px',
  },
  statVal: {
    fontSize: '1.35rem',
    fontWeight: '700',
    color: '#f8fafc',
    fontFamily: 'var(--font-heading)',
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '1.6fr 1fr',
    gap: '1.5rem',
  },
  chartPanel: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  chartContainer: {
    flex: 1,
    minHeight: '200px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(0, 0, 0, 0.15)',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.03)',
    padding: '10px',
  },
  emptyChart: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '2rem',
    textAlign: 'center',
  },
  subScoresContainer: {
    display: 'flex',
    justifyContent: 'space-around',
    marginTop: '1.25rem',
    borderTop: '1px solid var(--border-color)',
    paddingTop: '1rem',
  },
  subScoreItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '2px',
  },
  subScoreLabel: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    fontWeight: '500',
  },
  subScoreVal: {
    fontSize: '1.1rem',
    fontWeight: '700',
    fontFamily: 'var(--font-heading)',
  },
  feedbackPanel: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  feedbackTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '0.85rem',
    fontWeight: '600',
    marginBottom: '8px',
  },
  feedbackList: {
    paddingLeft: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  feedbackListItem: {
    fontSize: '0.8rem',
    lineHeight: '1.4',
    color: '#cbd5e1',
    textAlign: 'left',
  },
  quickAccessGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: '1.25rem',
  },
  quickAccessCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '1.25rem',
    position: 'relative',
  },
  quickAccessIconBg: {
    background: 'rgba(168, 85, 247, 0.15)',
    border: '1px solid rgba(255, 255, 255, 0.05)',
    padding: '10px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowIcon: {
    marginLeft: 'auto',
    color: '#475569',
    transition: 'color var(--transition-fast), transform var(--transition-fast)',
  },
  // We can hook a simple CSS rule for arrow hover
};

if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.innerHTML = `
    .glass-panel-interactive:hover svg {
      color: #94a3b8 !important;
    }
  `;
  document.head.appendChild(style);
}

export default Dashboard;
