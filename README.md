# 🐉🔥 Dragon Fire AI — FIRE Calculator & Planner

**Calculated fire. Not just dreams.**

A comprehensive, AI-powered Financial Independence / Retire Early (FIRE) planning tool built for the Indian investor. Input your finances, get personalized projections, scenario modeling, portfolio recommendations, and AI-driven advice — all running locally in your browser.

🔗 **Live Demo**: [dragon-fire-ai.vercel.app](https://dragon-fire-ai.vercel.app)

---

## ✨ Features

### 📊 Interactive Dashboard
- **FIRE Number calculation** — personalized retirement target based on your expenses, lifestyle, and risk appetite
- **Net Worth Growth vs FIRE Goal chart** — multi-scenario projections (Expected/Bull/Bear) with configurable return rates, SIP amounts, and step-up percentages
- **Income vs Expense chart** — yearly projection with salary growth, passive income growth, and expense inflation all configurable via sliders
- **Gap analysis** — see exactly how much you're short at every age, not just retirement
- **Action Plan** — clear "increase SIP by ₹X" recommendations

### 📈 Interactive Projections
- Full year-by-year projection table with 15+ columns
- Editable scenario parameters (returns, SIP, inflation, retirement age, etc.)
- Multiple scenarios side-by-side comparison
- Blended return calculations (Stocks % + Bonds %)
- Export to Excel (.xlsx) with one click

### 💼 Portfolio Architect
- Current vs. recommended portfolio allocation
- Risk-appropriate asset mix suggestions
- Passive income projections per asset class
- INR + USD portfolio support

### 🔄 Scenario Simulator
- Create unlimited what-if scenarios
- Compare outcomes across different strategies
- Duplicate & modify existing scenarios

### 🤖 AI-Powered Insights (6 Specialist Agents)
| Agent | Role |
|-------|------|
| 🎯 FIRE Coach | Overall FIRE strategy & milestones |
| 💼 Portfolio Architect | Asset allocation & rebalancing |
| 💰 Passive Income Strategist | Dividend, rental & income streams |
| 🛡️ Risk Guardian | Risk exposure & insurance adequacy |
| 📊 Tax Optimizer | Tax-saving strategies (Indian tax laws) |
| 📚 FIRE Educator | Concepts explained simply |

### 💬 AI Chat
- Conversational interface with all 6 agents
- Quick prompts for common questions
- Context-aware (uses your actual financial data)
- Supports Gemini, OpenAI, Claude, Mistral, Grok

### ⚙️ Settings & Configuration
- Complete profile management (all onboarding fields editable)
- Multiple API key support with fallback chain
- Same-provider fallbacks (e.g., 2 Gemini keys)
- Dark mode / theme toggle
- Save/load profiles
- Export/import JSON data
- FIRE glossary

---

## 🏗️ Architecture

```
src/
├── components/
│   ├── dashboard/       # Main dashboard with charts & action plan
│   ├── projections/     # Year-by-year interactive projections
│   ├── portfolio/       # Portfolio allocation & recommendations
│   ├── scenarios/       # What-if scenario builder
│   ├── chat/            # AI chat interface
│   ├── onboarding/      # 6-step onboarding wizard
│   ├── settings/        # Full settings page
│   └── shared/          # Reusable UI components (AIInsight, Toast, etc.)
├── context/
│   └── AppContext.jsx   # Global state (React Context + Reducer)
├── hooks/
│   ├── useFireCalc.js   # FIRE calculations hook
│   ├── useAI.js         # AI chat hook
│   └── useExport.js     # Excel export hook
├── lib/
│   ├── calculations.js  # All FIRE math (projections, targets, gaps)
│   ├── aiProviders.js   # Multi-provider AI API layer with retry & fallback
│   ├── aiAgents.js      # Agent definitions & prompts
│   ├── exportXlsx.js    # Excel generation
│   ├── formatters.js    # Currency & number formatting
│   └── storage.js       # localStorage persistence
└── data/
    └── defaultProfile.js # Default values & portfolio template
```

### Key Design Decisions

1. **100% Client-Side** — No backend. All data stays on your device in localStorage.
2. **Bring Your Own Key** — AI features use YOUR API key (Gemini free tier works great).
3. **AbortController** — API calls cancelled on page navigation to avoid wasting quota.
4. **In-Memory Caching** — AI responses cached by data-hash, re-fetched only when inputs change.
5. **Exponential Backoff** — 5 retries with 2s→4s→8s→16s→32s delays for rate limits.
6. **Multi-Provider Fallback** — If primary fails, auto-tries fallback providers.
7. **Progressive Onboarding** — 6 quick steps, all skippable, AI setup included.

---

## 🤖 AI Provider Architecture

```
User Request
    ↓
callAgentInsight(prompt, profile, projections, portfolio, settings, signal)
    ↓
callAIWithFallback(messages, settings, signal)
    ↓
┌─ Primary (e.g., Gemini) → fetchWithRetry (5x exponential backoff)
│      ↓ (if fails after retries)
├─ Fallback 1 (e.g., Gemini key #2) → fetchWithRetry
│      ↓ (if fails)
└─ Fallback 2 (e.g., OpenAI) → fetchWithRetry
```

**Supported Providers:**
- Google Gemini (gemini-2.0-flash) — Free tier, 20 req/day
- OpenAI GPT-4o-mini
- Anthropic Claude 3.5 Haiku
- Mistral Large
- xAI Grok

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
git clone https://github.com/GourabMalaworker/dragon-fire-ai.git
cd dragon-fire-ai
npm install
```

### Configuration (Optional — for AI features)

Create a `.env.local` file:

```env
VITE_AI_PROVIDER=gemini
VITE_AI_KEY=your_gemini_api_key_here
```

Get a free Gemini key at [ai.google.dev](https://ai.google.dev)

### Run

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Build

```bash
npm run build
```

---

## 🌐 Deployment

Deployed on Vercel (free tier):

```bash
npm install -g vercel
vercel --prod
```

Or connect your GitHub repo to Vercel for auto-deploys on push.

---

## 📱 Tech Stack

| Technology | Purpose |
|-----------|---------|
| React 19 | UI framework |
| Vite 8 | Build tool |
| Tailwind CSS | Styling |
| Recharts | Interactive charts |
| Framer Motion | Animations |
| Lucide React | Icons |
| xlsx | Excel export |
| localStorage | Data persistence |

---

## 🇮🇳 India-Specific Features

- INR currency formatting (Lakhs, Crores)
- Indian tax instruments (PPF, ELSS, NPS)
- 6% default inflation rate
- USD/INR conversion for international investments
- India-specific portfolio allocation (REITs, Gold, Debt MFs)

---

## 🔒 Privacy & Security

- **Zero data leaves your browser** — everything stored in localStorage
- **API keys stored locally** — never transmitted to any third-party server
- **No signup, no tracking** — completely anonymous
- **Open source** — audit the code yourself

---

## 🛣️ Roadmap

- [ ] Goal-based planning (house, education, wedding)
- [ ] SWP (Systematic Withdrawal Plan) calculator
- [ ] Monte Carlo simulations
- [ ] PDF report export
- [ ] Multi-currency support (USD, GBP, SGD)
- [ ] Mobile app (React Native)

---

## 📄 License

MIT — free to use, modify, and distribute.

---

## 🙏 Contributing

PRs welcome! Open an issue first to discuss major changes.

---

Built with 🔥 by [Gourab Malakar](https://github.com/GourabMalakar)
