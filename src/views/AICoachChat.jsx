import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Sparkles, 
  User, 
  Trash2, 
  Loader2, 
  Compass,
  ArrowRight,
  PlusCircle
} from 'lucide-react';
import { askCoach } from '../services/geminiService';

const SUGGESTIONS = [
  {
    title: "Answer 'Tell me about yourself'",
    prompt: "Can you help me build a strong 'Tell me about yourself' pitch using the Present-Past-Future framework? My role is Software Engineer."
  },
  {
    title: "Explain a resume gap",
    prompt: "How can I explain a 1-year gap in my resume positively to a recruiter? I spent the time doing self-study and building side projects."
  },
  {
    title: "Mock System Design question",
    prompt: "Give me a challenging System Design question for a Senior Full Stack role, and guide me on what key components I should cover."
  },
  {
    title: "Negotiation advice",
    prompt: "I received a job offer, but the base salary is 10% lower than my expectation. How should I write an email to negotiate for a higher base?"
  }
];

const AICoachChat = ({ apiKey, model, chatHistory = [], onUpdateChat }) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // Initialize with a welcome message if empty
  const messages = chatHistory.length > 0 ? chatHistory : [
    {
      id: 'welcome',
      sender: 'coach',
      text: "Hello! I am Coach Jordan, your AI Interview Coach. I'm here to help you prep for coding interviews, refine your behavioral stories, review resume bullets, or practice salary negotiations. Ask me anything!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ];

  // Scroll to bottom whenever messages change
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    if (!textToSend) setInput('');

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text, timestamp };
    
    // Add user message to history
    const updatedHistory = [...chatHistory, userMsg];
    onUpdateChat(updatedHistory);
    setLoading(true);

    try {
      const response = await askCoach(updatedHistory, text, apiKey, model);
      
      const coachMsg = {
        id: `c-${Date.now()}`,
        sender: 'coach',
        text: response,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      onUpdateChat([...updatedHistory, coachMsg]);
    } catch (e) {
      console.error(e);
      const errorMsg = {
        id: `err-${Date.now()}`,
        sender: 'coach',
        text: "I ran into an issue communicating with the AI. Please verify your Gemini API key in Settings.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true
      };
      onUpdateChat([...updatedHistory, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Clear conversation history?")) {
      onUpdateChat([]);
    }
  };

  return (
    <div className="view-container" style={{ flex: 1, height: '100%' }}>
      {/* Title */}
      <div style={styles.header}>
        <div>
          <h1 className="text-gradient">AI Coach Chat</h1>
          <p style={{ color: 'var(--text-muted)' }}>Get answers to your job prep queries, rewrite resume points, or practice scenarios.</p>
        </div>
        
        {chatHistory.length > 0 && (
          <button 
            className="btn btn-secondary" 
            onClick={handleClearHistory}
            style={styles.clearBtn}
          >
            <Trash2 size={16} /> Clear Chat
          </button>
        )}
      </div>

      <div style={styles.chatLayout}>
        {/* Chat Area */}
        <div className="glass-panel" style={styles.chatWindow}>
          <div style={styles.messagesContainer}>
            {messages.map((msg) => {
              const isCoach = msg.sender === 'coach';
              return (
                <div 
                  key={msg.id} 
                  style={{
                    ...styles.messageWrapper,
                    justifyContent: isCoach ? 'flex-start' : 'flex-end'
                  }}
                >
                  {isCoach && (
                    <div style={styles.avatarCoach}>
                      <Sparkles size={14} color="#ffffff" />
                    </div>
                  )}

                  <div 
                    style={{
                      ...styles.messageBubble,
                      ...(isCoach ? styles.bubbleCoach : styles.bubbleUser),
                      ...(msg.isError ? styles.bubbleError : {})
                    }}
                  >
                    <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{msg.text}</p>
                    <span style={styles.timestamp}>{msg.timestamp}</span>
                  </div>

                  {!isCoach && (
                    <div style={styles.avatarUser}>
                      <User size={14} color="#ffffff" />
                    </div>
                  )}
                </div>
              );
            })}
            
            {loading && (
              <div style={{ ...styles.messageWrapper, justifyContent: 'flex-start' }}>
                <div style={styles.avatarCoach}>
                  <Sparkles size={14} color="#ffffff" />
                </div>
                <div style={{ ...styles.messageBubble, ...styles.bubbleCoach, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Loader2 size={16} className="animate-spin" />
                  <span style={{ fontSize: '0.85rem' }}>Coach Jordan is thinking...</span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Form Input */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }} 
            style={styles.inputForm}
          >
            <input
              type="text"
              placeholder="Ask anything about interviews, resume reviews, salary negotiation..."
              className="form-input"
              style={styles.textInput}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button 
              type="submit" 
              className="btn btn-primary"
              style={styles.sendBtn}
              disabled={loading || !input.trim()}
            >
              <Send size={16} />
            </button>
          </form>
        </div>

        {/* Suggestions Panel (Right Sidebar on Wide Screen) */}
        <div style={styles.suggestionsBox}>
          <div style={styles.suggestionsHeader}>
            <Compass size={18} color="#6366f1" />
            <h3 style={{ fontSize: '1rem' }}>Prep Suggestions</h3>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1rem' }}>
            Click a preset below to instantly ask Coach Jordan for advice:
          </p>
          <div style={styles.suggestionsList}>
            {SUGGESTIONS.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(s.prompt)}
                className="glass-panel glass-panel-interactive"
                style={styles.suggestionItem}
                disabled={loading}
              >
                <span style={styles.suggestionTitle}>{s.title}</span>
                <ArrowRight size={12} style={styles.arrow} />
              </button>
            ))}
          </div>
        </div>
      </div>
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
  clearBtn: {
    padding: '6px 12px',
    fontSize: '0.8rem',
  },
  chatLayout: {
    display: 'grid',
    gridTemplateColumns: '1fr 300px',
    gap: '1.25rem',
    flex: 1,
    height: 'calc(100vh - 160px)',
  },
  chatWindow: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    padding: '0',
    overflow: 'hidden',
  },
  messagesContainer: {
    flex: 1,
    padding: '1.5rem',
    overflowY: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  messageWrapper: {
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start',
    maxWidth: '85%',
  },
  avatarCoach: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 10px rgba(99, 102, 241, 0.3)',
    flexShrink: 0,
  },
  avatarUser: {
    width: '28px',
    height: '28px',
    borderRadius: '50%',
    background: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  messageBubble: {
    padding: '10px 14px',
    borderRadius: '12px',
    fontSize: '0.9rem',
    lineHeight: '1.45',
    textAlign: 'left',
    position: 'relative',
    maxWidth: 'calc(100% - 38px)',
  },
  bubbleCoach: {
    background: 'rgba(255,255,255,0.03)',
    border: '1px solid var(--border-color)',
    color: '#cbd5e1',
    borderTopLeftRadius: '2px',
  },
  bubbleUser: {
    background: 'rgba(99, 102, 241, 0.1)',
    border: '1px solid rgba(99, 102, 241, 0.2)',
    color: '#f8fafc',
    borderTopRightRadius: '2px',
  },
  bubbleError: {
    background: 'rgba(239, 68, 68, 0.1)',
    border: '1px solid rgba(239, 68, 68, 0.25)',
    color: '#fca5a5',
  },
  timestamp: {
    display: 'block',
    fontSize: '0.7rem',
    color: '#64748b',
    textAlign: 'right',
    marginTop: '6px',
  },
  inputForm: {
    display: 'flex',
    padding: '1rem',
    background: 'rgba(15, 23, 42, 0.9)',
    borderTop: '1px solid var(--border-color)',
    gap: '10px',
  },
  textInput: {
    flex: 1,
    background: 'rgba(0, 0, 0, 0.3)',
  },
  sendBtn: {
    padding: '0 1.25rem',
  },
  suggestionsBox: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  suggestionsHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
  },
  suggestionsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  suggestionItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px',
    textAlign: 'left',
    background: 'rgba(255, 255, 255, 0.01)',
  },
  suggestionTitle: {
    fontSize: '0.8rem',
    fontWeight: '500',
    color: '#cbd5e1',
    lineHeight: '1.3',
  },
  arrow: {
    color: '#64748b',
    flexShrink: 0,
    marginLeft: '6px',
  }
};

export default AICoachChat;
