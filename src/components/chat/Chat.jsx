import { useState, useRef, useEffect } from 'react';
import { Send, Settings } from 'lucide-react';
import { useAI } from '../../hooks/useAI.js';
import { useApp } from '../../context/AppContext.jsx';
import { Card, Button } from '../shared/UI.jsx';
import { AI_AGENTS } from '../../lib/aiAgents.js';

const QUICK_PROMPTS = [
  { text: 'Am I on track to FIRE?', agent: 'fireCoach' },
  { text: 'How should I split my portfolio?', agent: 'portfolioArchitect' },
  { text: 'How to build passive income?', agent: 'passiveIncomeStrategist' },
  { text: "What's my biggest financial risk?", agent: 'riskGuardian' },
  { text: 'How to save on taxes?', agent: 'taxOptimizer' },
  { text: 'Explain the 4% rule simply', agent: 'fireEducator' },
  { text: 'Suggest portfolio rebalance', agent: 'portfolioArchitect' },
  { text: 'What if markets crash 40%?', agent: 'riskGuardian' },
  { text: 'Best dividend stocks in India?', agent: 'passiveIncomeStrategist' },
  { text: 'Should I increase my SIP?', agent: 'fireCoach' },
  { text: 'How much health insurance?', agent: 'riskGuardian' },
  { text: 'What are REITs and InvITs?', agent: 'fireEducator' },
];

export default function Chat({ onNavigate }) {
  const { sendMessage, loading, messages } = useAI();
  const { state, dispatch } = useApp();
  const [input, setInput] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    sendMessage(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasAI = state.settings.apiKey && state.settings.provider;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-display font-bold">🐉 Dragon Fire AI Advisor</h2>
          <p className="text-xs text-text-muted">Your personal financial independence coach</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={() => dispatch({ type: 'CLEAR_CHAT' })}
            className="text-xs text-text-muted hover:text-danger-500"
          >
            Clear Chat
          </button>
        )}
      </div>

      {!hasAI ? (
        <Card className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-3">
            <p className="text-4xl">🤖</p>
            <p className="text-sm font-semibold text-text-primary">Unlock AI Chat</p>
            <p className="text-xs text-text-muted max-w-xs mx-auto">Add your API key to chat with 6 specialist AI agents — portfolio design, tax optimization, risk analysis & more.</p>
            <button
              onClick={() => onNavigate?.('settings')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-fire-500 hover:bg-fire-600 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <Settings size={14} />
              Set Up AI in Settings
            </button>
            <p className="text-[10px] text-text-muted">Free with Google Gemini API key</p>
          </div>
        </Card>
      ) : (
        <>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-4 mb-4 min-h-0">
            {messages.length === 0 && (
              <div className="text-center py-12 text-text-muted">
                <p className="text-4xl mb-3">🐉</p>
                <p>Ask me anything about your FIRE plan</p>
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-fire-600/20 border border-fire-600/30 text-text-primary'
                    : 'bg-bg-surface border border-bg-border text-text-primary'
                }`}>
                  {msg.role === 'assistant' && (
                    <span className="text-xs text-text-muted block mb-1">
                      {msg.agentName || '🐉 Dragon Fire'}
                      {msg.agent && AI_AGENTS[msg.agent] && (
                        <span className={`ml-1 ${AI_AGENTS[msg.agent].color}`}>• {AI_AGENTS[msg.agent].description.split('—')[0]}</span>
                      )}
                    </span>
                  )}
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-bg-surface border border-bg-border rounded-2xl px-4 py-3 text-sm">
                  <span className="text-text-muted">🐉 Thinking...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Prompts */}
          <div className="flex gap-2 overflow-x-auto pb-3 mb-2 scrollbar-hide">
            {QUICK_PROMPTS.map((p, i) => {
              const agent = AI_AGENTS[p.agent];
              return (
                <button
                  key={i}
                  onClick={() => sendMessage(p.text)}
                  disabled={loading}
                  className="whitespace-nowrap px-3 py-1.5 rounded-full text-xs border border-bg-border text-text-secondary hover:border-fire-600/40 hover:text-fire-400 transition-colors shrink-0 disabled:opacity-50"
                  title={agent?.name}
                >
                  {p.text}
                </button>
              );
            })}
          </div>

          {/* Input */}
          <div className="flex gap-2">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your finances..."
              className="flex-1 bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-text-primary focus:border-fire-500 focus:ring-1 focus:ring-fire-500 outline-none"
              disabled={loading}
            />
            <Button onClick={handleSend} disabled={loading || !input.trim()} className="!px-4">
              <Send size={18} />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
