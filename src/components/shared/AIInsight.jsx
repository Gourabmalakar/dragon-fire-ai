import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Sparkles, RefreshCw, ChevronDown, ChevronUp, Settings } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { useFireCalc } from '../../hooks/useFireCalc.js';
import { callAgentInsight } from '../../lib/aiProviders.js';
import { AI_AGENTS } from '../../lib/aiAgents.js';
import { Card } from './UI.jsx';

export { AI_AGENTS };

const LOADING_TIPS = [
  '🔍 Analyzing your income and expenses...',
  '📊 Crunching your investment numbers...',
  '🧮 Calculating compound growth scenarios...',
  '🎯 Comparing against FIRE benchmarks...',
  '💡 Finding optimization opportunities...',
  '📈 Modeling inflation-adjusted projections...',
  '🛡️ Checking risk exposure levels...',
  '🏦 Evaluating your asset allocation...',
  '💰 Computing passive income potential...',
  '🐉 Dragon Fire is thinking deeply...',
];

// Simple in-memory cache for AI insight responses
const insightCache = new Map();

function buildCacheKey(agentId, profile, projections, portfolio) {
  // Hash key fields that would change the AI response
  const data = JSON.stringify({
    agentId,
    age: profile.currentAge,
    retireAge: profile.retirementAge,
    nw: profile.currentNW,
    sip: profile.monthlySIP,
    expense: profile.monthlyExpense,
    stepup: profile.stepupRate,
    ret: profile.portfolioReturn,
    yield: profile.dividendYield,
    lifestyle: profile.lifestyleMultiplier,
    fire: projections.fireNumber,
    corpus: projections.projectedCorpus,
    coverage: Math.round(projections.coverage * 100),
    portfolioAlloc: portfolio?.map(a => `${a.id}:${a.alloc}`).join(','),
  });
  // Simple string hash
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) - hash + data.charCodeAt(i)) | 0;
  }
  return `${agentId}_${hash}`;
}

// Reusable AI Insight card — embed on any page
export function AIInsightCard({ agentId, prompt, title, autoLoad = true, className = '', onNavigate }) {
  const { state } = useApp();
  const { profile, projections } = useFireCalc();
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [showFull, setShowFull] = useState(false);
  const [error, setError] = useState(null);
  const [tipIdx, setTipIdx] = useState(0);
  const tipInterval = useRef(null);
  const abortRef = useRef(null);

  const agent = AI_AGENTS[agentId];
  const hasAI = state.settings.apiKey && state.settings.provider;

  // Cache key based on current data — changes when profile/portfolio changes
  const cacheKey = useMemo(() => {
    if (!profile || !projections) return null;
    return buildCacheKey(agentId, profile, projections, state.portfolio);
  }, [agentId, profile, projections, state.portfolio]);

  // Load from cache when key changes (data changed)
  useEffect(() => {
    if (!cacheKey) return;
    const cached = insightCache.get(cacheKey);
    if (cached) {
      setInsight(cached);
      setError(null);
    } else {
      // Data changed — clear stale insight so autoLoad triggers
      setInsight(null);
      setError(null);
    }
  }, [cacheKey]);

  // Abort in-flight requests on unmount (page change)
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Rotate loading tips
  useEffect(() => {
    if (loading) {
      setTipIdx(0);
      tipInterval.current = setInterval(() => setTipIdx(i => (i + 1) % LOADING_TIPS.length), 2200);
    } else {
      clearInterval(tipInterval.current);
    }
    return () => clearInterval(tipInterval.current);
  }, [loading]);

  const buildFallbackSettings = useCallback(() => {
    // Build fallback chain from all configured keys
    const fallbackProviders = [];
    // Check if user has multiple keys configured (stored as comma-separated or in settings)
    const settings = state.settings;
    if (settings.fallbackProvider1 && settings.fallbackKey1) {
      fallbackProviders.push({ provider: settings.fallbackProvider1, apiKey: settings.fallbackKey1 });
    }
    if (settings.fallbackProvider2 && settings.fallbackKey2) {
      fallbackProviders.push({ provider: settings.fallbackProvider2, apiKey: settings.fallbackKey2 });
    }
    return {
      provider: settings.provider,
      model: settings.model,
      apiKey: settings.apiKey,
      fallbackProviders,
    };
  }, [state.settings]);

  const fetchInsight = useCallback(async (forceRefresh = false) => {
    if (!hasAI || !profile || !projections || !agent) return;

    // Check cache first (unless force refresh)
    if (!forceRefresh && cacheKey) {
      const cached = insightCache.get(cacheKey);
      if (cached) { setInsight(cached); setError(null); return; }
    }

    // Abort any in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const settings = buildFallbackSettings();
      const result = await callAgentInsight(
        agent.systemPromptAddition,
        prompt,
        profile, projections, state.portfolio,
        settings,
        controller.signal
      );
      // Don't update state if aborted
      if (controller.signal.aborted) return;
      setInsight(result.text);
      setShowFull(false);
      // Cache the result
      if (cacheKey) insightCache.set(cacheKey, result.text);
    } catch (e) {
      if (e.name === 'AbortError') return; // silently ignore aborted requests
      setError(e.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [hasAI, profile, projections, agent, prompt, state.portfolio, buildFallbackSettings, cacheKey]);

  useEffect(() => {
    if (autoLoad && hasAI && !insight && !loading) {
      fetchInsight();
    }
  }, [autoLoad, hasAI]);

  if (!hasAI) {
    return (
      <Card className={`!p-4 !border-fire-500/20 ${className}`}>
        <div className="text-center py-5">
          <Sparkles size={28} className="text-fire-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-text-primary mb-1">Unlock AI-Powered FIRE Guidance</p>
          <p className="text-xs text-text-muted mb-4">Get personalized advice from 6 specialist AI agents — portfolio design, tax optimization, risk analysis & more.</p>
          <button
            onClick={() => onNavigate?.('settings')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-fire-500 hover:bg-fire-600 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            <Settings size={14} />
            Set Up AI in Settings
          </button>
          <p className="text-[10px] text-text-muted mt-2">Free with Google Gemini API key</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className={`!p-0 overflow-hidden !border-info-500/20 ${className}`}>
      <div
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-5 py-3 hover:bg-bg-elevated/50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Sparkles size={16} className={agent?.color || 'text-info-500'} />
          <span className="text-sm font-semibold">{title || agent?.name || 'AI Insight'}</span>
          {agent && <span className="text-[10px] text-text-muted bg-bg-elevated px-2 py-0.5 rounded-full">{agent.name}</span>}
        </div>
        <div className="flex items-center gap-2">
          <span
            onClick={(e) => { e.stopPropagation(); fetchInsight(true); }}
            className={`text-text-muted hover:text-info-500 p-1 cursor-pointer ${loading ? 'animate-spin' : ''}`}
          >
            <RefreshCw size={13} />
          </span>
          {expanded ? <ChevronUp size={14} className="text-text-muted" /> : <ChevronDown size={14} className="text-text-muted" />}
        </div>
      </div>

      {expanded && (
        <div className="px-5 pb-4">
          {loading && (
            <div className="py-6">
              <div className="flex flex-col items-center gap-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full border-2 border-fire-500/30 border-t-fire-500 animate-spin" />
                  <Sparkles size={16} className="absolute inset-0 m-auto text-fire-400 animate-pulse" />
                </div>
                <p className="text-sm text-text-secondary font-medium animate-pulse">{LOADING_TIPS[tipIdx]}</p>
                <div className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full bg-fire-500/60 animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
          {error && !loading && (
            <div className="text-sm text-danger-500 bg-danger-500/10 rounded-xl px-4 py-3">
              <p className="font-semibold mb-1">Failed to get AI insight</p>
              <p className="text-xs opacity-80">{error.includes('429') || error.includes('503') ? 'API rate limit hit — tap refresh to retry.' : error.includes('403') ? 'API key issue — check Settings.' : error}</p>
              <button onClick={() => fetchInsight(true)} className="mt-2 text-xs text-fire-400 hover:underline">Retry →</button>
            </div>
          )}
          {insight && !loading && (
            <div className="text-sm text-text-secondary leading-relaxed prose-sm">
              {(() => {
                const lines = insight.split('\n').filter(l => l.trim() !== '');
                const PREVIEW_LINES = 4;
                const hasMore = lines.length > PREVIEW_LINES;
                const visibleLines = showFull ? lines : lines.slice(0, PREVIEW_LINES);
                return (
                  <>
                    <div className={!showFull && hasMore ? 'relative' : ''}>
                      {formatInsight(visibleLines.join('\n'))}
                      {!showFull && hasMore && (
                        <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-bg-surface to-transparent pointer-events-none" />
                      )}
                    </div>
                    {hasMore && (
                      <button
                        onClick={() => setShowFull(!showFull)}
                        className="mt-2 text-xs font-semibold text-fire-400 hover:text-fire-300 transition-colors"
                      >
                        {showFull ? '▲ Show less' : `▼ Show more (${lines.length - PREVIEW_LINES} more points)`}
                      </button>
                    )}
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

// Simple markdown-like formatting for AI responses
function formatInsight(text) {
  return text.split('\n').map((line, i) => {
    if (line.startsWith('**') && line.endsWith('**')) {
      return <p key={i} className="font-semibold text-text-primary mt-3 mb-1">{line.replace(/\*\*/g, '')}</p>;
    }
    if (line.match(/^\d+\.\s*\*\*/)) {
      const clean = line.replace(/\*\*/g, '');
      return <p key={i} className="mt-2"><span className="font-semibold text-text-primary">{clean}</span></p>;
    }
    if (line.startsWith('- ') || line.startsWith('• ')) {
      return <p key={i} className="ml-4 before:content-['•'] before:mr-2 before:text-fire-400">{line.slice(2)}</p>;
    }
    if (line.trim() === '') return <br key={i} />;
    return <p key={i}>{line}</p>;
  });
}

// Quick action cards generated from AI
export function AIActionCards({ actions }) {
  if (!actions || actions.length === 0) return null;
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {actions.map((action, i) => (
        <Card key={i} className="!p-4 !border-fire-500/20 hover:!border-fire-500/40 cursor-pointer transition-all">
          <p className="text-lg mb-1">{action.emoji}</p>
          <p className="font-semibold text-sm text-text-primary">{action.title}</p>
          <p className="text-xs text-text-muted mt-1">{action.description}</p>
        </Card>
      ))}
    </div>
  );
}
