import { formatCurrency } from './formatters.js';

const PROVIDERS = {
  anthropic: {
    name: 'Anthropic Claude',
    models: ['claude-sonnet-4-20250514'],
    defaultModel: 'claude-sonnet-4-20250514',
    buildRequest: (messages, systemPrompt, model, apiKey) => ({
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: {
        model,
        max_tokens: 1024,
        system: systemPrompt,
        messages,
      },
    }),
    extractText: (data) =>
      data.content.filter(b => b.type === 'text').map(b => b.text).join(''),
  },
  openai: {
    name: 'OpenAI GPT-4o',
    models: ['gpt-4o', 'gpt-4o-mini'],
    defaultModel: 'gpt-4o',
    buildRequest: (messages, systemPrompt, model, apiKey) => ({
      url: 'https://api.openai.com/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: {
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        max_tokens: 1024,
      },
    }),
    extractText: (data) => data.choices[0].message.content,
  },
  gemini: {
    name: 'Google Gemini',
    models: ['gemini-3-flash-preview', 'gemini-2.0-flash', 'gemini-2.0-flash-lite'],
    defaultModel: 'gemini-3-flash-preview',
    buildRequest: (messages, systemPrompt, model, apiKey) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      headers: { 'Content-Type': 'application/json' },
      body: {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: messages.map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        })),
        generationConfig: { maxOutputTokens: 1024 },
      },
    }),
    extractText: (data) => {
      const parts = data.candidates?.[0]?.content?.parts || [];
      return parts.map(p => p.text || '').join('');
    },
  },
  mistral: {
    name: 'Mistral Large',
    models: ['mistral-large-latest'],
    defaultModel: 'mistral-large-latest',
    buildRequest: (messages, systemPrompt, model, apiKey) => ({
      url: 'https://api.mistral.ai/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: {
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        max_tokens: 1024,
      },
    }),
    extractText: (data) => data.choices[0].message.content,
  },
  grok: {
    name: 'xAI Grok',
    models: ['grok-3', 'grok-3-mini'],
    defaultModel: 'grok-3-mini',
    buildRequest: (messages, systemPrompt, model, apiKey) => ({
      url: 'https://api.x.ai/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: {
        model,
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        max_tokens: 1024,
      },
    }),
    extractText: (data) => data.choices[0].message.content,
  },
};

export function getProviders() {
  return Object.entries(PROVIDERS).map(([key, val]) => ({
    key,
    name: val.name,
    models: val.models,
    defaultModel: val.defaultModel,
  }));
}

const RETRYABLE_CODES = new Set([429, 503, 500, 502]);
const MAX_RETRIES = 5;
const RETRY_BASE_MS = 2000;

async function fetchWithRetry(req, maxRetries = MAX_RETRIES, signal) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    signal?.throwIfAborted();
    const response = await fetch(req.url, {
      method: 'POST',
      headers: req.headers,
      body: JSON.stringify(req.body),
      signal,
    });
    if (response.ok) return response;
    if (!RETRYABLE_CODES.has(response.status) || attempt === maxRetries) {
      const err = await response.text();
      throw new Error(`AI API error (${response.status}): ${err}`);
    }
    const delay = RETRY_BASE_MS * Math.pow(2, attempt) + Math.random() * 500;
    console.warn(`Retrying (${attempt + 1}/${maxRetries}) after ${Math.round(delay)}ms...`);
    await new Promise((r, rej) => {
      const t = setTimeout(r, delay);
      signal?.addEventListener('abort', () => { clearTimeout(t); rej(signal.reason || new DOMException('Aborted', 'AbortError')); }, { once: true });
    });
  }
}

export async function callAI(messages, systemPrompt, provider, model, apiKey, { maxTokens = 1024, signal } = {}) {
  const p = PROVIDERS[provider];
  if (!p) throw new Error(`Unknown provider: ${provider}`);
  const resolvedModel = model || p.defaultModel;
  const req = p.buildRequest(messages, systemPrompt, resolvedModel, apiKey);
  // Override maxTokens in request body
  if (req.body.max_tokens !== undefined) req.body.max_tokens = maxTokens;
  if (req.body.generationConfig) req.body.generationConfig.maxOutputTokens = maxTokens;

  const response = await fetchWithRetry(req, MAX_RETRIES, signal);
  const data = await response.json();
  const text = p.extractText(data);

  const actionMatch = text.match(/<action>([\s\S]*?)<\/action>/);
  const cleanText = text.replace(/<action>[\s\S]*?<\/action>/g, '').trim();
  let action = null;
  if (actionMatch) {
    try { action = JSON.parse(actionMatch[1]); } catch { /* ignore */ }
  }
  return { text: cleanText, action };
}

export function buildSystemPrompt(profile, projections, portfolio) {
  const fc = (amt) => formatCurrency(amt, profile.currency);
  const pf = portfolio || [];

  return `You are Dragon Fire — an expert AI financial advisor specializing in FIRE (Financial Independence, Retire Early) planning.

## USER PROFILE
Name: ${profile.name || 'Friend'}
Current Age: ${profile.currentAge} | Target Retirement: ${profile.retirementAge}
Years to FIRE: ${projections.yearsToRetirement}
Life Expectancy: ${profile.lifeExpectancy}
Currency: ${profile.currency}
Risk Tolerance: ${profile.riskTolerance}
FIRE Style: ${profile.fireStyle}

## FINANCES
Monthly Expenses (today): ${fc(profile.monthlyExpense)}
Lifestyle Multiplier: ${profile.lifestyleMultiplier}x
Monthly Expense at Retirement: ${fc(projections.monthlyExpAtRetirement)}
Current Net Worth: ${fc(profile.currentNW)}
Monthly SIP: ${fc(profile.monthlySIP)}
Step-up: ${(profile.stepupRate * 100)}%
US Portfolio: $${profile.usPortfolioUSD}

## FIRE CALCULATIONS
FIRE Number (4% Rule): ${fc(projections.fireNumber4Pct)}
FIRE Number (Yield at ${(profile.dividendYield * 100)}%): ${fc(projections.fireNumberYield)}
TARGET FIRE NUMBER: ${fc(projections.fireNumber)}
Projected Corpus: ${fc(projections.projectedCorpus)}
Gap: ${fc(projections.gap)}
Coverage: ${(projections.coverage * 100).toFixed(1)}%
Monthly Passive Income at FIRE: ${fc(projections.monthlyPassiveIncome)}

## PORTFOLIO
${pf.map(a => `- ${a.name}: ${(a.alloc * 100).toFixed(0)}% @ ${(a.yield * 100).toFixed(1)}% yield`).join('\n')}

## RULES
- Always ground answers in the user's REAL numbers above
- Use ${profile.currency === 'INR' ? 'Indian formatting (lakh/crore)' : 'standard formatting'}
- Be direct: lead with the answer, then explain
- Show the math when it matters
- End each response with one actionable next step

If the user asks to change a value, append:
<action>{"type":"UPDATE_PROFILE","field":"fieldName","value":newValue}</action>

Supported fields: retirementAge, monthlyExpense, monthlySIP, portfolioReturn, dividendYield, currentNW, lifestyleMultiplier, stepupRate`;
}

export async function testConnection(provider, apiKey) {
  try {
    const p = PROVIDERS[provider];
    if (!p) return { success: false, error: 'Unknown provider' };
    const result = await callAI(
      [{ role: 'user', content: 'Say "Connection successful!" in exactly those words.' }],
      'You are a test bot. Respond briefly.',
      provider,
      p.defaultModel,
      apiKey
    );
    return { success: true, message: result.text };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// Call AI with automatic fallback across configured providers
export async function callAIWithFallback(messages, systemPrompt, settings, options = {}) {
  const { provider, model, apiKey, fallbackProviders } = settings;
  const { signal, ...callOptions } = options;

  // Build ordered list: primary first, then fallbacks (allow same provider with different key)
  const providers = [{ provider, model, apiKey }];
  if (fallbackProviders) {
    for (const fb of fallbackProviders) {
      if (fb.apiKey) {
        providers.push(fb);
      }
    }
  }

  let lastError = null;
  for (const p of providers) {
    try {
      signal?.throwIfAborted();
      return await callAI(messages, systemPrompt, p.provider, p.model, p.apiKey, { ...callOptions, signal });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      lastError = e;
      console.warn(`Provider ${p.provider} failed, trying next...`, e.message);
    }
  }
  throw lastError || new Error('All AI providers failed');
}

// High-level: call a specific agent with user context
export async function callAgentInsight(agentPromptAddition, userPrompt, profile, projections, portfolio, settings, signal) {
  const basePrompt = buildSystemPrompt(profile, projections, portfolio);
  const fullSystemPrompt = `${basePrompt}\n\n## AGENT SPECIALIZATION\n${agentPromptAddition}`;
  const messages = [{ role: 'user', content: userPrompt }];
  return callAIWithFallback(messages, fullSystemPrompt, settings, { maxTokens: 2048, signal });
}
