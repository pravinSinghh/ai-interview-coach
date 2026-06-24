import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './views/Dashboard';
import InterviewSimulator from './views/InterviewSimulator';
import QuestionBank from './views/QuestionBank';
import AICoachChat from './views/AICoachChat';
import Settings from './views/Settings';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  // API Settings
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [model, setModel] = useState(() => localStorage.getItem('gemini_model') || 'gemini-2.5-flash');

  // TTS Settings
  const [ttsEnabled, setTtsEnabled] = useState(() => {
    const saved = localStorage.getItem('tts_enabled');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [ttsRate, setTtsRate] = useState(() => localStorage.getItem('tts_rate') || '1.0');
  const [ttsPitch, setTtsPitch] = useState(() => localStorage.getItem('tts_pitch') || '1.0');

  // Preparation Data History
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem('interview_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Chat History
  const [chatHistory, setChatHistory] = useState(() => {
    const saved = localStorage.getItem('coach_chat_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Sync state to local storage when changed
  const handleSetApiKey = (key) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
  };

  const handleSetModel = (selectedModel) => {
    setModel(selectedModel);
    localStorage.setItem('gemini_model', selectedModel);
  };

  const handleSetTtsEnabled = (enabled) => {
    setTtsEnabled(enabled);
    localStorage.setItem('tts_enabled', JSON.stringify(enabled));
  };

  const handleSetTtsRate = (rate) => {
    setTtsRate(rate);
    localStorage.setItem('tts_rate', rate);
  };

  const handleSetTtsPitch = (pitch) => {
    setTtsPitch(pitch);
    localStorage.setItem('tts_pitch', pitch);
  };

  const handleAddSession = (session) => {
    const newHistory = [session, ...history];
    setHistory(newHistory);
    localStorage.setItem('interview_history', JSON.stringify(newHistory));
  };

  const handleUpdateChat = (chatList) => {
    setChatHistory(chatList);
    localStorage.setItem('coach_chat_history', JSON.stringify(chatList));
  };

  const handleResetData = () => {
    setHistory([]);
    setChatHistory([]);
    setApiKey('');
    setModel('gemini-2.5-flash');
    setTtsEnabled(true);
    setTtsRate('1.0');
    setTtsPitch('1.0');
    localStorage.clear();
  };

  return (
    <div className="app-container">
      {/* Navigation Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        hasKey={!!apiKey}
        historyCount={history.length}
      />

      {/* Main Container */}
      <main className="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard 
            history={history} 
            setActiveTab={setActiveTab} 
          />
        )}
        
        {activeTab === 'simulator' && (
          <InterviewSimulator
            apiKey={apiKey}
            model={model}
            ttsEnabled={ttsEnabled}
            ttsRate={ttsRate}
            ttsPitch={ttsPitch}
            onAddSession={handleAddSession}
          />
        )}

        {activeTab === 'bank' && (
          <QuestionBank
            apiKey={apiKey}
            model={model}
            onAddSession={handleAddSession}
          />
        )}

        {activeTab === 'chat' && (
          <AICoachChat
            apiKey={apiKey}
            model={model}
            chatHistory={chatHistory}
            onUpdateChat={handleUpdateChat}
          />
        )}

        {activeTab === 'settings' && (
          <Settings
            apiKey={apiKey}
            setApiKey={handleSetApiKey}
            model={model}
            setModel={handleSetModel}
            ttsEnabled={ttsEnabled}
            setTtsEnabled={handleSetTtsEnabled}
            ttsRate={ttsRate}
            setTtsRate={handleSetTtsRate}
            ttsPitch={ttsPitch}
            setTtsPitch={handleSetTtsPitch}
            onResetData={handleResetData}
          />
        )}
      </main>
    </div>
  );
}

export default App;
