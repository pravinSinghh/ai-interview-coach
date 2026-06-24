import React, { useState, useEffect } from 'react';
import { 
  Key, 
  Settings as SettingsIcon, 
  Volume2, 
  Trash2, 
  ExternalLink, 
  Eye, 
  EyeOff, 
  Sparkles,
  Info,
  Check
} from 'lucide-react';

const Settings = ({ 
  apiKey, 
  setApiKey, 
  model, 
  setModel, 
  ttsEnabled, 
  setTtsEnabled, 
  ttsRate, 
  setTtsRate, 
  ttsPitch, 
  setTtsPitch,
  onResetData 
}) => {
  const [showKey, setShowKey] = useState(false);
  const [tempKey, setTempKey] = useState(apiKey || '');
  const [saveStatus, setSaveStatus] = useState(false);
  const [testSpeechStatus, setTestSpeechStatus] = useState(false);
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(localStorage.getItem('ttsVoice') || '');

  useEffect(() => {
    // Load available speech synthesis voices
    const loadVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices.filter(v => v.lang.startsWith('en')));
      }
    };
    
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const handleSaveKey = () => {
    setApiKey(tempKey);
    setSaveStatus(true);
    setTimeout(() => setSaveStatus(false), 2000);
  };

  const handleTestSpeech = () => {
    if (!('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel();
    setTestSpeechStatus(true);
    
    const utterance = new SpeechSynthesisUtterance(
      "Hello! I am your AI Interview Coach. I will help you practice and improve your responses."
    );
    utterance.rate = parseFloat(ttsRate);
    utterance.pitch = parseFloat(ttsPitch);
    
    if (selectedVoice) {
      const voiceObj = voices.find(v => v.name === selectedVoice);
      if (voiceObj) utterance.voice = voiceObj;
    }
    
    utterance.onend = () => setTestSpeechStatus(false);
    utterance.onerror = () => setTestSpeechStatus(false);
    
    window.speechSynthesis.speak(utterance);
  };

  const handleVoiceChange = (e) => {
    const voiceName = e.target.value;
    setSelectedVoice(voiceName);
    localStorage.setItem('ttsVoice', voiceName);
  };

  return (
    <div className="view-container">
      <div>
        <h1 className="text-gradient">Settings & Configuration</h1>
        <p style={{ color: 'var(--text-muted)' }}>Configure your AI credentials and speech assistant preferences.</p>
      </div>

      <div style={styles.grid}>
        {/* API Credentials */}
        <div className="glass-panel" style={styles.card}>
          <div style={styles.cardHeader}>
            <Key size={20} color="#a855f7" />
            <h2>Gemini API Credentials</h2>
          </div>
          
          <p style={styles.description}>
            To enable real-time AI responses, enter your Gemini API Key. If left empty, the application runs in a high-fidelity **Demo Mode** with mock feedback.
          </p>

          <div style={styles.infoAlert}>
            <Info size={16} color="#6366f1" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span style={{ fontSize: '0.85rem', color: '#cbd5e1', lineHeight: '1.4' }}>
              Your key is saved locally in your browser storage and is sent directly to Google's endpoints. No third-party backend is used.
            </span>
          </div>

          <div className="form-group" style={{ marginTop: '1.5rem' }}>
            <label className="form-label">Gemini API Key</label>
            <div style={styles.keyInputContainer}>
              <input
                type={showKey ? "text" : "password"}
                className="form-input"
                style={{ flex: 1, paddingRight: '2.5rem' }}
                placeholder="AIzaSy..."
                value={tempKey}
                onChange={(e) => setTempKey(e.target.value)}
              />
              <button 
                type="button" 
                onClick={() => setShowKey(!showKey)} 
                style={styles.eyeBtn}
              >
                {showKey ? <EyeOff size={16} color="#94a3b8" /> : <Eye size={16} color="#94a3b8" />}
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Active Gemini Model</label>
            <select 
              className="form-select"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            >
              <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recommended - Ultra Fast)</option>
              <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast & Lightweight)</option>
              <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep Reasoning)</option>
              <option value="gemini-2.5-pro">Gemini 2.5 Pro (Advanced Technical / Coding)</option>
            </select>
          </div>

          <div style={styles.actionRow}>
            <a 
              href="https://aistudio.google.com/app/apikey" 
              target="_blank" 
              rel="noopener noreferrer" 
              style={styles.keyLink}
            >
              Get Free API Key <ExternalLink size={12} style={{ marginLeft: '4px' }} />
            </a>
            <button 
              className="btn btn-primary" 
              onClick={handleSaveKey}
              style={{ padding: '0.6rem 1.25rem' }}
            >
              {saveStatus ? <Check size={16} /> : 'Save API Key'}
            </button>
          </div>
        </div>

        {/* Text To Speech Settings */}
        <div className="glass-panel" style={styles.card}>
          <div style={styles.cardHeader}>
            <Volume2 size={20} color="#6366f1" />
            <h2>Speech Assistant (Audio)</h2>
          </div>

          <p style={styles.description}>
            The coach can speak the interview questions out loud to simulate a real face-to-face or video call.
          </p>

          <div style={styles.toggleRow}>
            <div>
              <span style={{ fontWeight: '600', color: '#f8fafc', display: 'block', fontSize: '0.95rem' }}>Auto Speak Questions</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Read questions automatically when they appear</span>
            </div>
            <label style={styles.switch}>
              <input 
                type="checkbox" 
                checked={ttsEnabled} 
                onChange={(e) => setTtsEnabled(e.target.checked)} 
              />
              <span style={styles.slider} />
            </label>
          </div>

          <div className="form-group" style={{ marginTop: '1rem' }}>
            <label className="form-label">Voice Accent</label>
            <select 
              className="form-select" 
              value={selectedVoice} 
              onChange={handleVoiceChange}
              disabled={voices.length === 0}
            >
              {voices.length === 0 ? (
                <option>System Default (English)</option>
              ) : (
                voices.map(v => (
                  <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>
                ))
              )}
            </select>
          </div>

          <div style={styles.rangeRow}>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Speech Rate: {ttsRate}x</label>
              <input 
                type="range" 
                min="0.5" 
                max="1.5" 
                step="0.1" 
                value={ttsRate}
                onChange={(e) => setTtsRate(e.target.value)}
                style={styles.rangeInput}
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Speech Pitch: {ttsPitch}</label>
              <input 
                type="range" 
                min="0.5" 
                max="1.5" 
                step="0.1" 
                value={ttsPitch}
                onChange={(e) => setTtsPitch(e.target.value)}
                style={styles.rangeInput}
              />
            </div>
          </div>

          <button 
            className="btn btn-secondary" 
            onClick={handleTestSpeech}
            style={{ width: '100%', marginTop: '0.5rem' }}
            disabled={testSpeechStatus}
          >
            {testSpeechStatus ? 'Speaking Test...' : 'Test Speech Engine'}
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-panel" style={{ ...styles.card, border: '1px solid rgba(239, 68, 68, 0.2)' }}>
        <div style={styles.cardHeader}>
          <Trash2 size={20} color="#ef4444" />
          <h2 style={{ color: '#fee2e2' }}>System Maintenance</h2>
        </div>
        <p style={{ ...styles.description, marginBottom: '1.25rem' }}>
          This will wipe all locally stored mock interview history, average scores, and conversation logs. This action cannot be undone.
        </p>
        <button 
          className="btn btn-danger" 
          onClick={() => {
            if (window.confirm("Are you absolutely sure you want to clear all history and reset the app?")) {
              onResetData();
              alert("Application stats and logs have been cleared successfully.");
            }
          }}
        >
          Reset Application Data
        </button>
      </div>
    </div>
  );
};

const styles = {
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))',
    gap: '1.5rem',
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    textAlign: 'left',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '1rem',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '0.75rem',
  },
  description: {
    fontSize: '0.9rem',
    color: '#cbd5e1',
    lineHeight: '1.5',
    marginBottom: '1rem',
  },
  infoAlert: {
    background: 'rgba(99, 102, 241, 0.08)',
    border: '1px solid rgba(99, 102, 241, 0.25)',
    borderRadius: '10px',
    padding: '10px 14px',
    display: 'flex',
    gap: '10px',
    alignItems: 'flex-start',
    marginBottom: '1rem',
  },
  keyInputContainer: {
    display: 'flex',
    position: 'relative',
    alignItems: 'center',
  },
  eyeBtn: {
    position: 'absolute',
    right: '10px',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '1.25rem',
  },
  keyLink: {
    fontSize: '0.85rem',
    color: '#818cf8',
    display: 'inline-flex',
    alignItems: 'center',
    fontWeight: '500',
  },
  toggleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid var(--border-color)',
    padding: '12px 14px',
    borderRadius: '10px',
    marginBottom: '1rem',
  },
  rangeRow: {
    display: 'flex',
    gap: '1rem',
    marginTop: '0.5rem',
  },
  rangeInput: {
    accentColor: '#6366f1',
    width: '100%',
    cursor: 'pointer',
    height: '6px',
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: '3px',
  },
  switch: {
    position: 'relative',
    display: 'inline-block',
    width: '46px',
    height: '24px',
  },
  slider: {
    position: 'absolute',
    cursor: 'pointer',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    transition: '.3s',
    borderRadius: '34px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    '&:before': {
      position: 'absolute',
      content: '""',
      height: '16px',
      width: '16px',
      left: '3px',
      bottom: '3px',
      backgroundColor: 'white',
      transition: '.3s',
      borderRadius: '50%',
    }
  }
};

// Add standard slider styling dynamically since standard CSS is preferred
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.innerHTML = `
    input:checked + span {
      background-color: var(--color-primary) !important;
    }
    input:focus + span {
      box-shadow: 0 0 1px var(--color-primary);
    }
    input:checked + span:before {
      transform: translateX(22px);
    }
    .switch input {
      opacity: 0;
      width: 0;
      height: 0;
    }
    .switch span:before {
      position: absolute;
      content: "";
      height: 16px;
      width: 16px;
      left: 3px;
      bottom: 3px;
      background-color: white;
      transition: .3s;
      border-radius: 50%;
    }
  `;
  document.head.appendChild(style);
}

export default Settings;
