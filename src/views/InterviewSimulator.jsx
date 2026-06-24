import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings as SettingsIcon,
  Play, 
  Volume2, 
  VolumeX, 
  Mic, 
  MicOff, 
  ChevronRight, 
  ChevronLeft,
  Loader2, 
  Sparkles, 
  Clock, 
  CheckCircle2, 
  Award,
  BookOpen,
  ArrowRight,
  TrendingUp,
  XCircle,
  HelpCircle
} from 'lucide-react';
import { evaluateAnswer, generateCustomQuestions } from '../services/geminiService';

const STATIC_SIMULATOR_QUESTIONS = {
  Behavioral: [
    "Tell me about a time you had to deliver a project under a tight deadline. How did you prioritize tasks?",
    "Describe a situation where you had to persuade a stakeholder or team member about a technical decision. How did you approach it?",
    "Give an example of a mistake you made in a past project. What was the impact, and how did you resolve it?",
    "Tell me about a time you had to work with a very difficult teammate. How did you handle the collaboration?",
    "Describe a time when you had to learn a completely new technology or business domain in a very short period."
  ],
  Technical: [
    "What is the difference between client-side rendering (CSR) and server-side rendering (SSR)? In what scenarios would you choose one over the other?",
    "What is dependency injection, and why is it useful in object-oriented software design?",
    "Explain the difference between a process and a thread, and how they share resources in memory.",
    "What are WebSockets, and how do they differ from standard HTTP polling for real-time client-server communication?",
    "Explain the concept of RESTful API design. What are the key constraints and HTTP methods used?"
  ],
  "System Design": [
    "How would you design a real-time notification service that scales to 100 million active users sending SMS, email, and push alerts?",
    "How would you design a globally distributed cache system? Discuss cache eviction policies and cache-database write synchronization.",
    "How would you design a scalable news feed service like Twitter or LinkedIn, addressing the trade-offs between push and pull architectures.",
    "How would you design a file-sharing system like Dropbox or Google Drive? Focus on sync conflict resolution and chunked uploads.",
    "How would you design a global ride-hailing backend like Uber, specifically the matching algorithm and location coordinate ingestion."
  ],
  HR: [
    "Tell me about yourself and why you're interested in joining our company.",
    "Why are you leaving your current role, and what are you looking for in your next team environment?",
    "How do you handle work-related stress and prevent burnout in demanding projects?",
    "Where do you see yourself professionally in the next five years, and how does this role align with that vision?",
    "What are your salary expectations, and what factors do you consider when evaluating a total compensation package?"
  ]
};

const InterviewSimulator = ({ apiKey, model, ttsEnabled, ttsRate, ttsPitch, onAddSession }) => {
  // Navigation: setup, practice, evaluating, report
  const [stage, setStage] = useState('setup');
  
  // Setup Options
  const [role, setRole] = useState('Fullstack Engineer');
  const [level, setLevel] = useState('Mid');
  const [type, setType] = useState('Behavioral');
  const [count, setCount] = useState(3);

  // Active session details
  const [questions, setQuestions] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [activeAnswer, setActiveAnswer] = useState('');
  
  // Timer state
  const [timer, setTimer] = useState(0);
  const timerIntervalRef = useRef(null);

  // Voice States
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recognition, setRecognition] = useState(null);

  // Grading states
  const [evalProgress, setEvalProgress] = useState(0);
  const [sessionReport, setSessionReport] = useState(null);

  // Manage timer
  useEffect(() => {
    if (stage === 'practice') {
      setTimer(0);
      timerIntervalRef.current = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }

    return () => clearInterval(timerIntervalRef.current);
  }, [stage, activeIdx]);

  // Handle Question TTS Speech
  const speakQuestion = (text) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = parseFloat(ttsRate);
    utterance.pitch = parseFloat(ttsPitch);
    
    // Attempt to load chosen voice
    const storedVoiceName = localStorage.getItem('ttsVoice');
    if (storedVoiceName) {
      const voices = window.speechSynthesis.getVoices();
      const voiceObj = voices.find(v => v.name === storedVoiceName);
      if (voiceObj) utterance.voice = voiceObj;
    }
    
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  };

  // Stop speaking when view changes
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Speak automatically on question load if enabled
  useEffect(() => {
    if (stage === 'practice' && questions[activeIdx] && ttsEnabled) {
      speakQuestion(questions[activeIdx]);
    }
  }, [stage, activeIdx, questions, ttsEnabled]);

  // Voice recognition setup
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
        setActiveAnswer(prev => prev + finalTranscript);
      }
    };

    rec.onerror = (e) => {
      console.error("STT Error:", e);
      setIsRecording(false);
    };

    rec.onend = () => {
      setIsRecording(false);
    };

    setRecognition(rec);
    rec.start();
    setIsRecording(true);
  };

  const handleStartSession = async () => {
    setStage('initializing');
    let chosenQuestions = [];

    // Attempt to call Gemini to generate dynamic questions first if key exists
    if (apiKey) {
      try {
        const generated = await generateCustomQuestions(role, level, type, count, apiKey, model);
        if (generated && generated.length > 0) {
          chosenQuestions = generated.map(q => q.text);
        }
      } catch (e) {
        console.warn("Failed to generate dynamic questions, falling back to local questions:", e);
      }
    }

    // Fallback/Local static questions selection
    if (chosenQuestions.length === 0) {
      const bank = STATIC_SIMULATOR_QUESTIONS[type] || STATIC_SIMULATOR_QUESTIONS.Behavioral;
      // Shuffle bank and slice count
      chosenQuestions = [...bank]
        .sort(() => 0.5 - Math.random())
        .slice(0, count);
    }

    setQuestions(chosenQuestions);
    setAnswers(new Array(chosenQuestions.length).fill(''));
    setActiveIdx(0);
    setActiveAnswer('');
    setStage('practice');
  };

  const handleNextQuestion = () => {
    if (recognition) recognition.stop();
    setIsRecording(false);

    // Save answer
    const newAnswers = [...answers];
    newAnswers[activeIdx] = activeAnswer;
    setAnswers(newAnswers);

    if (activeIdx < questions.length - 1) {
      setActiveIdx(prev => prev + 1);
      setActiveAnswer(newAnswers[activeIdx + 1] || '');
    } else {
      // Last question submitted, start grading
      handleGradeSession(newAnswers);
    }
  };

  const handlePrevQuestion = () => {
    if (recognition) recognition.stop();
    setIsRecording(false);

    const newAnswers = [...answers];
    newAnswers[activeIdx] = activeAnswer;
    setAnswers(newAnswers);

    if (activeIdx > 0) {
      setActiveIdx(prev => prev - 1);
      setActiveAnswer(newAnswers[activeIdx - 1]);
    }
  };

  const handleGradeSession = async (finalAnswers) => {
    setStage('evaluating');
    setEvalProgress(0);

    const evaluations = [];

    for (let i = 0; i < questions.length; i++) {
      setEvalProgress(Math.round(((i) / questions.length) * 100));
      
      const q = questions[i];
      const ans = finalAnswers[i] || "Candidate skipped this question.";

      try {
        const result = await evaluateAnswer(q, ans, role, level, apiKey, model);
        evaluations.push({
          question: q,
          answer: ans,
          evaluation: result
        });
      } catch (e) {
        console.error(`Evaluation failed for question ${i}:`, e);
        evaluations.push({
          question: q,
          answer: ans,
          evaluation: {
            score: 50,
            scores: { communication: 50, content: 50, structure: 50 },
            strengths: ["Attempted to answer."],
            weaknesses: ["AI was unable to generate feedback for this item."],
            polished: "Review standard questions online."
          }
        });
      }
    }

    setEvalProgress(100);

    // Calculate aggregated scores
    const totalScore = evaluations.reduce((acc, curr) => acc + curr.evaluation.score, 0);
    const avgScore = Math.round(totalScore / questions.length);

    const avgComm = Math.round(evaluations.reduce((acc, curr) => acc + (curr.evaluation.scores?.communication || 0), 0) / questions.length);
    const avgCont = Math.round(evaluations.reduce((acc, curr) => acc + (curr.evaluation.scores?.content || 0), 0) / questions.length);
    const avgStruct = Math.round(evaluations.reduce((acc, curr) => acc + (curr.evaluation.scores?.structure || 0), 0) / questions.length);

    const report = {
      role,
      level,
      type,
      date: new Date().toLocaleDateString(),
      score: avgScore,
      scores: {
        communication: avgComm,
        content: avgCont,
        structure: avgStruct
      },
      details: evaluations
    };

    setSessionReport(report);
    onAddSession(report);
    setStage('report');
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="view-container">
      {/* 1. SETUP STAGE */}
      {stage === 'setup' && (
        <div className="glass-panel" style={styles.cardCenter}>
          <h1 className="text-gradient">Mock Interview Simulator</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
            Set up your mock role, select question types, and challenge yourself.
          </p>

          <div style={styles.formGrid}>
            <div className="form-group">
              <label className="form-label">Target Role</label>
              <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="Frontend Engineer">Frontend Engineer</option>
                <option value="Backend Engineer">Backend Engineer</option>
                <option value="Fullstack Engineer">Fullstack Engineer</option>
                <option value="Product Manager">Product Manager</option>
                <option value="Data Scientist">Data Scientist</option>
                <option value="DevOps Specialist">DevOps Specialist</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Experience Level</label>
              <select className="form-select" value={level} onChange={(e) => setLevel(e.target.value)}>
                <option value="Junior">Junior (0-2 years)</option>
                <option value="Mid">Mid-Level (2-5 years)</option>
                <option value="Senior">Senior (5+ years)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Interview Category</label>
              <select className="form-select" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="Behavioral">Behavioral (STAR method focus)</option>
                <option value="Technical">Technical (Concepts / CS fundamentals)</option>
                <option value="System Design">System Design (Architectural scalability)</option>
                <option value="HR">HR & General Situational</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Number of Questions</label>
              <select className="form-select" value={count} onChange={(e) => setCount(parseInt(e.target.value))}>
                <option value={3}>3 Questions (Quick Prep)</option>
                <option value={5}>5 Questions (Standard Practice)</option>
                <option value={10}>10 Questions (Complete Evaluation)</option>
              </select>
            </div>
          </div>

          <button 
            className="btn btn-primary" 
            onClick={handleStartSession}
            style={{ width: '100%', marginTop: '1.5rem', padding: '0.9rem' }}
          >
            <Play size={16} fill="white" /> Initialize Mock Session
          </button>
        </div>
      )}

      {/* 2. INITIALIZING SCREEN */}
      {stage === 'initializing' && (
        <div className="glass-panel" style={styles.loaderBox}>
          <Loader2 size={48} className="animate-spin" color="#6366f1" style={{ marginBottom: '1.5rem' }} />
          <h2>Setting Up Simulator</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            {apiKey ? 'Querying Gemini for custom role-specific questions...' : 'Assembling library templates...'}
          </p>
        </div>
      )}

      {/* 3. SIMULATOR SESSION */}
      {stage === 'practice' && (
        <div style={styles.practiceLayout}>
          {/* Header Progress and Timer */}
          <div style={styles.practiceHeader}>
            <span style={{ fontSize: '0.9rem', color: '#cbd5e1', fontWeight: '500' }}>
              QUESTION {activeIdx + 1} OF {questions.length}
            </span>
            <div style={styles.timerBox}>
              <Clock size={14} color="#6366f1" />
              <span style={styles.timerText}>{formatTime(timer)}</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div style={styles.progressBarBg}>
            <div 
              style={{ 
                ...styles.progressBarFill, 
                width: `${((activeIdx + 1) / questions.length) * 100}%` 
              }} 
            />
          </div>

          {/* Question Text Area */}
          <div className="glass-panel" style={styles.questionPanel}>
            <div style={styles.speakHeader}>
              <span className="badge badge-primary">{type} Question</span>
              <button 
                onClick={() => speakQuestion(questions[activeIdx])}
                style={styles.speakBtn}
                title="Speak Question"
              >
                {isSpeaking ? <Volume2 size={16} color="#a855f7" /> : <VolumeX size={16} color="#64748b" />}
              </button>
            </div>
            
            <h2 style={styles.questionContent}>{questions[activeIdx]}</h2>
          </div>

          {/* User Answer Panel */}
          <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ position: 'relative' }}>
              <textarea
                placeholder="Formulate your response... Practice explaining details, micro-actions, and specific results."
                className="form-textarea"
                value={activeAnswer}
                onChange={(e) => setActiveAnswer(e.target.value)}
                style={styles.answerTextarea}
              />
              {isRecording && (
                <div style={styles.voiceOverlay}>
                  <div className="pulse-glow" style={styles.redDot} />
                  <span style={{ color: '#fca5a5', fontSize: '0.85rem', fontWeight: '500' }}>Dictating answer... Speak clearly.</span>
                </div>
              )}
            </div>

            {/* Controls */}
            <div style={styles.controlRow}>
              <button 
                onClick={toggleRecording}
                className={`btn ${isRecording ? 'btn-danger' : 'btn-secondary'}`}
              >
                {isRecording ? <MicOff size={16} /> : <Mic size={16} />}
                {isRecording ? 'Stop Recording' : 'Answer with Voice'}
              </button>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={handlePrevQuestion}
                  disabled={activeIdx === 0}
                >
                  <ChevronLeft size={16} /> Back
                </button>

                <button 
                  className="btn btn-primary" 
                  onClick={handleNextQuestion}
                >
                  {activeIdx === questions.length - 1 ? 'Finish & Grade' : 'Next Question'} 
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. EVALUATING STAGE */}
      {stage === 'evaluating' && (
        <div className="glass-panel" style={styles.loaderBox}>
          <Loader2 size={48} className="animate-spin" color="#a855f7" style={{ marginBottom: '1.5rem' }} />
          <h2>AI Coach Grading in Progress...</h2>
          <p style={{ color: 'var(--text-muted)', margin: '4px 0 1.25rem' }}>
            Assessing structure, communication speed, and technical vocabulary details.
          </p>
          <div style={{ ...styles.progressBarBg, width: '280px' }}>
            <div style={{ ...styles.progressBarFill, width: `${evalProgress}%` }} />
          </div>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '6px' }}>{evalProgress}% completed</span>
        </div>
      )}

      {/* 5. SESSION REPORT */}
      {stage === 'report' && sessionReport && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Top Score Banner */}
          <div className="glass-panel" style={styles.reportScoreBanner}>
            <div>
              <span style={{ fontSize: '0.85rem', color: '#d8b4fe', fontWeight: '600', letterSpacing: '0.05em' }}>
                MOCK EVALUATION REPORT
              </span>
              <h1 style={{ fontSize: '2rem', marginTop: '2px' }}>{sessionReport.role} ({sessionReport.level})</h1>
              <p style={{ color: '#cbd5e1', fontSize: '0.9rem', marginTop: '4px' }}>
                Completed {sessionReport.details.length} questions on {sessionReport.date}. Category: **{sessionReport.type}**
              </p>
            </div>
            
            <div style={styles.reportScoreCircle}>
              <span style={styles.reportScoreNum}>{sessionReport.score}</span>
              <span style={styles.reportScoreMax}>/100</span>
            </div>
          </div>

          {/* Sub Scores Grid */}
          <div style={styles.subScoresGrid}>
            <div className="glass-panel" style={styles.subScoreCard}>
              <span style={{ ...styles.subScoreVal, color: '#38bdf8' }}>{sessionReport.scores.communication}%</span>
              <span style={styles.subScoreLabel}>Communication & Tone</span>
              <p style={styles.subScoreDesc}>Pacing, expression, vocabulary, and grammar confidence.</p>
            </div>
            
            <div className="glass-panel" style={styles.subScoreCard}>
              <span style={{ ...styles.subScoreVal, color: '#818cf8' }}>{sessionReport.scores.content}%</span>
              <span style={styles.subScoreLabel}>Content & Accuracy</span>
              <p style={styles.subScoreDesc}>Technical explanations, depth, tools, and domain correctness.</p>
            </div>

            <div className="glass-panel" style={styles.subScoreCard}>
              <span style={{ ...styles.subScoreVal, color: '#d8b4fe' }}>{sessionReport.scores.structure}%</span>
              <span style={styles.subScoreLabel}>STAR Structure Matrix</span>
              <p style={styles.subScoreDesc}>Clear mapping of Situation, Task, Action, and Quantitative Result.</p>
            </div>
          </div>

          {/* Details list of questions answers */}
          <div style={{ textAlign: 'left' }}>
            <h2 style={{ marginBottom: '1rem' }}>Detailed Breakdown</h2>
            <div style={styles.reportList}>
              {sessionReport.details.map((item, idx) => (
                <div key={idx} className="glass-panel" style={styles.reportItem}>
                  <div style={styles.reportItemHeader}>
                    <span style={styles.reportItemNum}>Q{idx + 1}</span>
                    <h3 style={{ fontSize: '1.1rem', flex: 1 }}>{item.question}</h3>
                    <div style={styles.reportItemScoreBadge}>{item.evaluation.score}/100</div>
                  </div>

                  <div style={styles.itemAnswerBox}>
                    <span style={styles.reportLabel}>Your Response:</span>
                    <p style={{ fontSize: '0.85rem', color: '#cbd5e1', fontStyle: 'italic' }}>
                      "{item.answer || 'Skipped.'}"
                    </p>
                  </div>

                  <div style={styles.feedbackGrid}>
                    <div style={styles.feedbackCol}>
                      <span style={{ ...styles.reportLabel, color: '#6ee7b7' }}>✓ Key Strengths</span>
                      <ul style={styles.reportListStyle}>
                        {item.evaluation.strengths?.map((s, i) => (
                          <li key={i} style={styles.reportLi}>{s}</li>
                        ))}
                      </ul>
                    </div>

                    <div style={styles.feedbackCol}>
                      <span style={{ ...styles.reportLabel, color: '#fcd34d' }}>⚠ Areas for Improvement</span>
                      <ul style={styles.reportListStyle}>
                        {item.evaluation.weaknesses?.map((w, i) => (
                          <li key={i} style={styles.reportLi}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {item.evaluation.polished && (
                    <div style={styles.polishedBox}>
                      <span style={{ ...styles.reportLabel, color: '#c084fc', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Sparkles size={12} /> Suggested High-Scoring Answer
                      </span>
                      <p style={{ fontSize: '0.825rem', color: '#e2e8f0', marginTop: '4px', fontStyle: 'italic' }}>
                        "{item.evaluation.polished}"
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button 
            className="btn btn-primary" 
            onClick={() => setStage('setup')}
            style={{ width: '100%', padding: '0.8rem' }}
          >
            Start Another Mock Session
          </button>
        </div>
      )}
    </div>
  );
};

const styles = {
  cardCenter: {
    maxWidth: '600px',
    width: '100%',
    margin: '3rem auto 0',
    textAlign: 'center',
    padding: '2.5rem 2rem',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem',
    textAlign: 'left',
    marginTop: '1rem',
  },
  loaderBox: {
    maxWidth: '500px',
    width: '100%',
    margin: '6rem auto 0',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '3rem 2rem',
    textAlign: 'center',
  },
  practiceLayout: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
    maxWidth: '850px',
    width: '100%',
    margin: '0 auto',
    textAlign: 'left',
  },
  practiceHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timerBox: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.2)',
    padding: '4px 10px',
    borderRadius: '20px',
  },
  timerText: {
    fontFamily: 'var(--font-sans)',
    fontSize: '0.85rem',
    fontWeight: '600',
    color: '#a5b4fc',
  },
  progressBarBg: {
    width: '100%',
    height: '6px',
    background: 'rgba(255, 255, 255, 0.08)',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #6366f1, #a855f7)',
    borderRadius: '3px',
    transition: 'width 0.3s ease',
  },
  questionPanel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  speakHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  speakBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: '4px',
  },
  questionContent: {
    fontSize: '1.35rem',
    fontWeight: '600',
    lineHeight: '1.4',
    color: '#f8fafc',
  },
  answerTextarea: {
    width: '100%',
    minHeight: '220px',
    background: 'rgba(5, 7, 12, 0.4)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    color: '#f8fafc',
    padding: '1rem',
    fontSize: '1rem',
    outline: 'none',
    resize: 'vertical',
  },
  voiceOverlay: {
    position: 'absolute',
    bottom: '16px',
    left: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  redDot: {
    width: '8px',
    height: '8px',
    background: '#ef4444',
    borderRadius: '50%',
  },
  controlRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportScoreBanner: {
    background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
    border: '1px solid rgba(168, 85, 247, 0.25)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '2rem',
    textAlign: 'left',
  },
  reportScoreCircle: {
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 20px rgba(168, 85, 247, 0.4)',
    flexDirection: 'row',
  },
  reportScoreNum: {
    fontSize: '1.8rem',
    fontWeight: '800',
    color: '#ffffff',
  },
  reportScoreMax: {
    fontSize: '0.9rem',
    color: 'rgba(255,255,255,0.7)',
  },
  subScoresGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1.25rem',
  },
  subScoreCard: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
    padding: '1.25rem',
  },
  subScoreVal: {
    fontSize: '1.8rem',
    fontWeight: '800',
    fontFamily: 'var(--font-heading)',
    marginBottom: '2px',
  },
  subScoreLabel: {
    fontWeight: '600',
    fontSize: '0.85rem',
    color: '#f8fafc',
    marginBottom: '4px',
  },
  subScoreDesc: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    lineHeight: '1.4',
  },
  reportList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  reportItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    textAlign: 'left',
  },
  reportItemHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '8px',
  },
  reportItemNum: {
    fontSize: '0.85rem',
    fontWeight: '800',
    color: '#6366f1',
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.2)',
    padding: '2px 8px',
    borderRadius: '4px',
  },
  reportItemScoreBadge: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: '#d8b4fe',
    background: 'rgba(168, 85, 247, 0.15)',
    padding: '4px 10px',
    borderRadius: '20px',
    border: '1px solid rgba(168, 85, 247, 0.3)',
  },
  itemAnswerBox: {
    background: 'rgba(0, 0, 0, 0.15)',
    padding: '10px 14px',
    borderRadius: '8px',
    border: '1px solid rgba(255,255,255,0.03)',
  },
  reportLabel: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    display: 'block',
    marginBottom: '4px',
  },
  feedbackGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem',
  },
  feedbackCol: {
    background: 'rgba(255, 255, 255, 0.01)',
    border: '1px solid var(--border-color)',
    borderRadius: '8px',
    padding: '10px 12px',
  },
  reportListStyle: {
    paddingLeft: '1.2rem',
    marginTop: '6px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  reportLi: {
    fontSize: '0.8rem',
    color: '#cbd5e1',
    lineHeight: '1.35',
  },
  polishedBox: {
    background: 'rgba(168, 85, 247, 0.05)',
    border: '1px solid rgba(168, 85, 247, 0.2)',
    padding: '10px 12px',
    borderRadius: '8px',
  }
};

export default InterviewSimulator;
