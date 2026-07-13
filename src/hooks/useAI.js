import { useState, useCallback } from 'react';
import { callAIWithFallback, buildSystemPrompt } from '../lib/aiProviders.js';
import { routeToAgent, AI_AGENTS } from '../lib/aiAgents.js';
import { useApp } from '../context/AppContext.jsx';
import { useFireCalc } from './useFireCalc.js';

export function useAI() {
  const { state, dispatch, addToast } = useApp();
  const { profile, projections } = useFireCalc();
  const [loading, setLoading] = useState(false);

  const sendMessage = useCallback(async (userMessage) => {
    if (!state.settings.apiKey || !state.settings.provider) {
      addToast('Please set up your AI provider in Settings first.', 'error');
      return;
    }
    if (!profile || !projections) return;

    // Route to the best agent
    const agentKey = routeToAgent(userMessage);
    const agent = AI_AGENTS[agentKey];

    dispatch({
      type: 'ADD_CHAT_MESSAGE',
      payload: { role: 'user', content: userMessage, timestamp: Date.now(), agent: agentKey },
    });

    setLoading(true);
    try {
      const basePrompt = buildSystemPrompt(profile, projections, state.portfolio);
      const systemPrompt = agent
        ? `${basePrompt}\n\n## AGENT: ${agent.name}\n${agent.systemPromptAddition}`
        : basePrompt;

      const messages = [
        ...state.chat.map(m => ({ role: m.role, content: m.content })),
        { role: 'user', content: userMessage },
      ];

      const settings = {
        provider: state.settings.provider,
        model: state.settings.model,
        apiKey: state.settings.apiKey,
        fallbackProviders: [
          state.settings.fallbackProvider1 && { provider: state.settings.fallbackProvider1, apiKey: state.settings.fallbackKey1 },
          state.settings.fallbackProvider2 && { provider: state.settings.fallbackProvider2, apiKey: state.settings.fallbackKey2 },
        ].filter(Boolean),
      };

      const result = await callAIWithFallback(messages, systemPrompt, settings, { maxTokens: 4096 });

      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: {
          role: 'assistant',
          content: result.text,
          timestamp: Date.now(),
          agent: agentKey,
          agentName: agent?.name,
        },
      });

      if (result.action && result.action.type === 'UPDATE_PROFILE') {
        dispatch({
          type: 'UPDATE_PROFILE',
          field: result.action.field,
          value: result.action.value,
        });
        addToast(`Updated ${result.action.field} to ${result.action.value}`, 'success');
      }
    } catch (e) {
      dispatch({
        type: 'ADD_CHAT_MESSAGE',
        payload: { role: 'assistant', content: `Error: ${e.message}`, timestamp: Date.now() },
      });
      addToast('AI request failed. Check your API key and try again.', 'error');
    } finally {
      setLoading(false);
    }
  }, [state, profile, projections, dispatch, addToast]);

  return { sendMessage, loading, messages: state.chat };
}
