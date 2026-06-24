import React, { useState } from 'react';
import { 
  Search, 
  BookOpen, 
  HelpCircle, 
  CheckCircle, 
  Sparkles, 
  Mic, 
  MicOff,
  Send,
  Loader2,
  X,
  Award
} from 'lucide-react';
import { evaluateAnswer } from '../services/geminiService';

const PRESETS = [
  {
    id: 'b1',
    category: 'Behavioral',
    text: "Tell me about a time you had a conflict with a coworker and how you resolved it.",
    why: "Interviewers ask this to evaluate your emotional intelligence, communication skills, and ability to collaborate productively under friction.",
    structure: "STAR method: Situation (15%), Task (15%), Action (50%), Result (20%). Focus on constructive compromise rather than blame.",
    sample: "In my previous role, a senior developer and I disagreed on database schemas for a new module. He wanted a relational approach, while I proposed NoSQL. Instead of arguing, I scheduled a 30-minute sync where we mapped out the data access patterns together. We realized 80% of our queries required joins, making the relational approach better. I conceded, but suggested indexing strategies to address write-performance issues. The project launched on time, and our working relationship strengthened through open debate."
  },
  {
    id: 'b2',
    category: 'Behavioral',
    text: "Describe a project you worked on that failed. What did you learn?",
    why: "Evaluates accountability, resilience, and your ability to conduct post-mortems and convert failures into learning opportunities.",
    structure: "Acknowledge the failure directly without shifting blame. Detail the course correction and the long-term knowledge gained.",
    sample: "I led the migration of a legacy billing system that had to be rolled back due to edge-case rounding errors. The failure was not scheduling sufficient staging tests for multi-currency transactions. I took full responsibility, conducted a post-mortem with the team, and implemented a regression suite representing 100+ transaction types. In the subsequent attempt, the migration was flawless. I learned that test coverage must replicate raw production diversity, especially for critical financial nodes."
  },
  {
    id: 't1',
    category: 'Technical',
    text: "Explain the difference between SQL and NoSQL databases, and when you would use each.",
    why: "Checks architectural knowledge and database design maturity.",
    structure: "Define SQL (Relational, schema-enforced, ACID) vs NoSQL (Document/Key-Value, flexible schema, horizontal scale). Give concrete trade-offs.",
    sample: "SQL databases like PostgreSQL are table-based and enforce schemas, making them ideal for transaction-heavy apps (like banking or e-commerce) where ACID compliance and structural consistency are paramount. NoSQL databases like MongoDB store data as flexible documents and scale horizontally, making them excellent for real-time dashboards, content management, or rapid prototyping where data formats fluctuate and high throughput is required."
  },
  {
    id: 't2',
    category: 'Technical',
    text: "How does asynchronous programming work in JavaScript (Event Loop)?",
    why: "Tests core engine understanding of single-threaded runtime mechanics.",
    structure: "Explain Call Stack, Web APIs/Node APIs, Task Queue, Microtask Queue, and the Event Loop coordination mechanism.",
    sample: "JavaScript is single-threaded, meaning it executes one command at a time on its Call Stack. For async operations (like fetch or timers), the execution is offloaded to Web APIs. Once complete, their callbacks enter the Callback/Task Queue. The Event Loop continuously monitors: if the Call Stack is empty, it pushes the first task from the queue onto the stack. Microtasks (like Promise callbacks) have higher priority than macrotasks (like setTimeout)."
  },
  {
    id: 's1',
    category: 'System Design',
    text: "How would you design a URL shortener service like Bit.ly?",
    why: "Evaluates system architecture skills, scaling strategies, and API contract design.",
    structure: "Discuss functional requirements, API endpoints, database schema, hashing algorithms (Base62), caching (Redis), and scale adjustments.",
    sample: "I would design it with two main endpoints: POST /shorten and GET /{shortUrl}. We can hash the original URL using MD5, take the first 43 bits, and convert it to Base62 (generating a 7-character string). To scale, we'd cache the most active redirections in Redis (using an LRU eviction policy) to reduce DB load. The backend servers would be load-balanced, and database partitions could be sharded by the hash key's first character."
  },
  {
    id: 's2',
    category: 'System Design',
    text: "How would you design a rate limiter for a high-traffic web API?",
    why: "Tests system security, scalability, and algorithm selection knowledge.",
    structure: "Discuss placement (API Gateway), algorithms (Token Bucket, Leaky Bucket, Sliding Window), and distributed storage (Redis).",
    sample: "I would place a rate limiter at the API gateway layer. I'd use the Token Bucket algorithm stored in Redis for fast access. Each IP address or API key maps to a key in Redis holding the token count and the last updated timestamp. When a request arrives, we calculate how many tokens to replenish, check if tokens > 0, decrement, and allow. For distributed setups, I'd use Redis Cluster with pipeline executions to prevent race conditions."
  },
  {
    id: 'h1',
    category: 'HR / General',
    text: "Tell me about yourself and why you're interested in this role.",
    why: "Sets the tone. Evaluates your storytelling, alignment with the company, and communication clarity.",
    structure: "Present (current role, key focus) -> Past (major success, background) -> Future (why this company and role match your trajectory).",
    sample: "I am a Full-Stack Engineer with 3 years of experience specializing in React and Node.js microservices. In my current role, I led the redesign of our core user portal, boosting loading speed by 35%. I've followed your engineering team's blog posts about migrating to micro-frontends. I want to bring my frontend optimization experience to your team, where I can build highly performant, accessible features at a much larger scale."
  }
];

const QuestionBank = ({ apiKey, model, onAddSession }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Practice Modal State
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [practiceAnswer, setPracticeAnswer] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState(null);
  const [recognition, setRecognition] = useState(null);

  // Initialize Web Speech API for voice practice
  const toggleRecording = () => {
    if (isRecording) {
      if (recognition) recognition.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser. Please try Chrome or Edge.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onresult = (event) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript + ' ';
        }
      }
      if (finalTranscript) {
        setPracticeAnswer(prev => prev + finalTranscript);
      }
    };

    rec.onerror = (e) => {
      console.error(e);
      setIsRecording(false);
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    setRecognition(rec);
    rec.start();
    setIsRecording(true);
  };

  const handleOpenPractice = (q) => {
    setActiveQuestion(q);
    setPracticeAnswer('');
    setEvaluationResult(null);
    setIsRecording(false);
  };

  const handleClosePractice = () => {
    if (recognition) recognition.stop();
    setActiveQuestion(null);
    setPracticeAnswer('');
    setEvaluationResult(null);
  };

  const handleSubmitPractice = async () => {
    if (!practiceAnswer.trim()) {
      alert("Please provide an answer first.");
      return;
    }

    setLoadingEval(true);
    try {
      const evaluation = await evaluateAnswer(
        activeQuestion.text,
        practiceAnswer,
        "Software Engineer", // Default context
        "Mid-level",
        apiKey,
        model
      );
      
      setEvaluationResult(evaluation);

      // Save this quick practice as a mini-session on the dashboard
      onAddSession({
        role: "Software Engineer",
        level: "Mid",
        type: activeQuestion.category,
        date: new Date().toLocaleDateString(),
        score: evaluation.score,
        scores: evaluation.scores,
        question: activeQuestion.text,
        answer: practiceAnswer,
        evaluation: evaluation
      });

    } catch (e) {
      console.error(e);
      alert("Evaluation failed. Please verify API configuration.");
    } finally {
      setLoadingEval(false);
    }
  };

  // Filter Questions
  const filteredQuestions = PRESETS.filter(q => {
    const matchesSearch = q.text.toLowerCase().includes(search.toLowerCase()) || 
                          q.why.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || q.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="view-container">
      {/* Title */}
      <div style={styles.header}>
        <div>
          <h1 className="text-gradient">Question Library</h1>
          <p style={{ color: 'var(--text-muted)' }}>Browse common interview questions, read sample answers, and practice them live.</p>
        </div>
      </div>

      {/* Filters Bar */}
      <div style={styles.filtersBar}>
        <div style={styles.searchContainer}>
          <Search size={18} color="#64748b" style={{ position: 'absolute', left: '12px' }} />
          <input 
            type="text" 
            placeholder="Search questions or keywords..."
            className="form-input" 
            style={styles.searchInput}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={styles.categoryFilters}>
          {['All', 'Behavioral', 'Technical', 'System Design', 'HR / General'].map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                ...styles.filterBtn,
                ...(selectedCategory === cat ? styles.filterBtnActive : {})
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Questions */}
      <div style={styles.questionsGrid}>
        {filteredQuestions.map(q => (
          <div key={q.id} className="glass-panel" style={styles.questionCard}>
            <div style={styles.cardHeader}>
              <span className="badge badge-primary">{q.category}</span>
            </div>

            <h3 style={styles.questionText}>{q.text}</h3>

            <div style={styles.sectionDetails}>
              <div style={styles.subDetail}>
                <span style={styles.detailLabel}>Why It's Asked:</span>
                <p style={styles.detailText}>{q.why}</p>
              </div>
              
              <div style={styles.subDetail}>
                <span style={styles.detailLabel}>Ideal Structure:</span>
                <p style={styles.detailText}>{q.structure}</p>
              </div>

              <details style={styles.sampleDetails}>
                <summary style={styles.sampleSummary}>Show Sample High-Scoring Answer</summary>
                <div style={styles.sampleContent}>
                  <p style={{ fontStyle: 'italic', fontSize: '0.85rem' }}>"{q.sample}"</p>
                </div>
              </details>
            </div>

            <button 
              className="btn btn-primary" 
              onClick={() => handleOpenPractice(q)}
              style={styles.practiceBtn}
            >
              <Sparkles size={14} /> Practice Answer
            </button>
          </div>
        ))}

        {filteredQuestions.length === 0 && (
          <div style={styles.noResults}>
            <BookOpen size={48} color="#475569" style={{ marginBottom: '10px' }} />
            <h3>No questions found</h3>
            <p style={{ color: 'var(--text-muted)' }}>Try resetting filters or changing search keywords.</p>
          </div>
        )}
      </div>

      {/* Practice Modal */}
      {activeQuestion && (
        <div style={styles.modalOverlay}>
          <div className="glass-panel" style={styles.modal}>
            <button onClick={handleClosePractice} style={styles.modalCloseBtn}>
              <X size={18} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
              <span className="badge badge-primary">{activeQuestion.category} Practice</span>
            </div>

            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.25rem', textAlign: 'left', lineHeight: '1.4' }}>
              {activeQuestion.text}
            </h2>

            {!evaluationResult ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ position: 'relative' }}>
                  <textarea
                    placeholder="Type your response here or click the microphone to speak your answer..."
                    className="form-textarea"
                    value={practiceAnswer}
                    onChange={(e) => setPracticeAnswer(e.target.value)}
                    style={styles.modalTextarea}
                  />
                  {isRecording && (
                    <div style={styles.recordingIndicator}>
                      <div className="pulse-glow" style={styles.recordingPulse} />
                      <span style={{ fontSize: '0.8rem', color: '#fca5a5', fontWeight: '500' }}>Recording...</span>
                    </div>
                  )}
                </div>

                <div style={styles.modalActionRow}>
                  <button 
                    onClick={toggleRecording}
                    className={`btn ${isRecording ? 'btn-danger' : 'btn-secondary'}`}
                  >
                    {isRecording ? <MicOff size={16} /> : <Mic size={16} />}
                    {isRecording ? 'Stop Dictating' : 'Voice Dictate'}
                  </button>

                  <button 
                    onClick={handleSubmitPractice}
                    className="btn btn-primary"
                    disabled={loadingEval || !practiceAnswer.trim()}
                  >
                    {loadingEval ? (
                      <>
                        <Loader2 size={16} className="animate-spin" /> Evaluating...
                      </>
                    ) : (
                      <>
                        <Send size={14} /> Evaluate My Answer
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              // Evaluation Results
              <div style={styles.resultsContainer}>
                {/* Score */}
                <div style={styles.scoreRow}>
                  <div style={styles.scoreCircle}>
                    <span style={styles.scoreNumber}>{evaluationResult.score}</span>
                    <span style={styles.scoreMax}>/100</span>
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <h3>AI Feedback Report</h3>
                    <div style={styles.subScoresList}>
                      <span style={styles.subScore}>Comm: <strong style={{ color: '#38bdf8' }}>{evaluationResult.scores?.communication}%</strong></span>
                      <span style={styles.subScore}>Content: <strong style={{ color: '#818cf8' }}>{evaluationResult.scores?.content}%</strong></span>
                      <span style={styles.subScore}>Structure: <strong style={{ color: '#d8b4fe' }}>{evaluationResult.scores?.structure}%</strong></span>
                    </div>
                  </div>
                </div>

                {/* Feedback lists */}
                <div style={styles.feedbackSplit}>
                  <div style={styles.feedbackCol}>
                    <h4 style={{ color: '#6ee7b7', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem' }}>
                      <CheckCircle size={14} /> Strengths
                    </h4>
                    <ul style={styles.list}>
                      {evaluationResult.strengths?.map((s, i) => (
                        <li key={i} style={styles.listItem}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div style={styles.feedbackCol}>
                    <h4 style={{ color: '#fcd34d', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem' }}>
                      <HelpCircle size={14} /> Improvement Areas
                    </h4>
                    <ul style={styles.list}>
                      {evaluationResult.weaknesses?.map((w, i) => (
                        <li key={i} style={styles.listItem}>{w}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Polished suggestion */}
                <div style={styles.polishedBox}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f8fafc', marginBottom: '8px' }}>
                    <Sparkles size={14} color="#a855f7" /> Polished Response Suggestion
                  </h4>
                  <p style={styles.polishedText}>"{evaluationResult.polished}"</p>
                </div>

                <button className="btn btn-secondary" onClick={handleClosePractice} style={{ width: '100%' }}>
                  Back to Library
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    textAlign: 'left',
  },
  filtersBar: {
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '1rem',
    background: 'rgba(15, 23, 42, 0.4)',
    border: '1px solid var(--border-color)',
    padding: '0.75rem 1.25rem',
    borderRadius: '12px',
    flexWrap: 'wrap',
  },
  searchContainer: {
    display: 'flex',
    alignItems: 'center',
    position: 'relative',
    flex: 1,
    minWidth: '250px',
  },
  searchInput: {
    width: '100%',
    paddingLeft: '2.5rem',
    background: 'rgba(0, 0, 0, 0.2)',
  },
  categoryFilters: {
    display: 'flex',
    gap: '6px',
    overflowX: 'auto',
  },
  filterBtn: {
    background: 'transparent',
    border: '1px solid var(--border-color)',
    color: '#94a3b8',
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '0.85rem',
    fontWeight: '500',
    cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
    transition: 'all var(--transition-fast)',
    whiteSpace: 'nowrap',
  },
  filterBtnActive: {
    background: 'rgba(99, 102, 241, 0.15)',
    borderColor: 'rgba(99, 102, 241, 0.4)',
    color: '#a5b4fc',
  },
  questionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
    gap: '1.25rem',
  },
  questionCard: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
    justifyContent: 'space-between',
  },
  cardHeader: {
    marginBottom: '8px',
  },
  questionText: {
    fontSize: '1.1rem',
    lineHeight: '1.4',
    marginBottom: '1rem',
    fontWeight: '600',
  },
  sectionDetails: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    marginBottom: '1.25rem',
    flex: 1,
  },
  subDetail: {
    fontSize: '0.8rem',
  },
  detailLabel: {
    fontWeight: '600',
    color: '#94a3b8',
    display: 'block',
    marginBottom: '2px',
  },
  detailText: {
    color: '#cbd5e1',
    lineHeight: '1.4',
  },
  sampleDetails: {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255,255,255,0.04)',
    borderRadius: '8px',
    padding: '8px',
  },
  sampleSummary: {
    fontSize: '0.8rem',
    color: '#a855f7',
    fontWeight: '600',
    cursor: 'pointer',
    outline: 'none',
    userSelect: 'none',
  },
  sampleContent: {
    marginTop: '8px',
    color: '#94a3b8',
    lineHeight: '1.4',
    borderTop: '1px solid rgba(255,255,255,0.04)',
    paddingTop: '8px',
  },
  practiceBtn: {
    width: '100%',
    padding: '0.6rem',
    fontSize: '0.85rem',
  },
  noResults: {
    gridColumn: '1 / -1',
    padding: '4rem 2rem',
    textAlign: 'center',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(5, 7, 12, 0.8)',
    backdropFilter: 'blur(8px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  modal: {
    width: '90%',
    maxWidth: '650px',
    background: 'var(--bg-secondary)',
    position: 'relative',
    maxHeight: '90vh',
    overflowY: 'auto',
    border: '1px solid rgba(255,255,255,0.1)',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: '12px',
    right: '12px',
    background: 'none',
    border: 'none',
    color: '#64748b',
    cursor: 'pointer',
    padding: '4px',
  },
  modalTextarea: {
    width: '100%',
    minHeight: '150px',
    fontSize: '0.95rem',
  },
  recordingIndicator: {
    position: 'absolute',
    bottom: '12px',
    left: '12px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  recordingPulse: {
    width: '8px',
    height: '8px',
    background: '#ef4444',
    borderRadius: '50%',
  },
  modalActionRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  scoreRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    background: 'rgba(99, 102, 241, 0.08)',
    border: '1px solid rgba(99, 102, 241, 0.25)',
    padding: '12px 16px',
    borderRadius: '12px',
  },
  scoreCircle: {
    width: '56px',
    height: '56px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  scoreNumber: {
    fontSize: '1.35rem',
    fontWeight: '700',
    color: '#ffffff',
  },
  scoreMax: {
    fontSize: '0.75rem',
    color: 'rgba(255,255,255,0.7)',
  },
  subScoresList: {
    display: 'flex',
    gap: '12px',
    marginTop: '4px',
    fontSize: '0.75rem',
  },
  subScore: {
    color: '#cbd5e1',
  },
  feedbackSplit: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem',
  },
  feedbackCol: {
    background: 'rgba(255,255,255,0.02)',
    border: '1px solid var(--border-color)',
    borderRadius: '10px',
    padding: '10px 14px',
    textAlign: 'left',
  },
  list: {
    paddingLeft: '1.1rem',
    marginTop: '6px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  listItem: {
    fontSize: '0.8rem',
    lineHeight: '1.35',
    color: '#cbd5e1',
  },
  polishedBox: {
    background: 'rgba(168, 85, 247, 0.06)',
    border: '1px solid rgba(168, 85, 247, 0.2)',
    padding: '12px 14px',
    borderRadius: '10px',
    textAlign: 'left',
  },
  polishedText: {
    fontSize: '0.825rem',
    lineHeight: '1.45',
    fontStyle: 'italic',
    color: '#e2e8f0',
  }
};

export default QuestionBank;
