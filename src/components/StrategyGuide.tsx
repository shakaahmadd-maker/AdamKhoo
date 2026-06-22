/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BookOpen, Award, Layers, TrendingUp, Compass, CheckCircle, Flame, ShieldAlert, ArrowRight } from 'lucide-react';

interface StrategyDetail {
  id: string;
  name: string;
  concept: string;
  setup_conditions: string[];
  trigger_conditions: string[];
  exit_rules: string[];
  metrics: { name: string; value: string }[];
}

export default function StrategyGuide() {
  const [activeTab, setActiveTab] = useState<string>('bounce');

  const strategies: Record<string, StrategyDetail> = {
    bounce: {
      id: 'bounce',
      name: 'Moving Average Retracement (MAR) Bounce Strategy',
      concept: 'A highly robust swing trading strategy developed to capitalise on pullbacks during strong macro trends. It uses multiple exponential moving averages to identify high-value entry zones.',
      setup_conditions: [
        'Trend Alignment: EMA 50 > EMA 150 > EMA 200 (for long setup), all sloping upwards.',
        'Price Overlay: Current candlesticks must trade cleanly above the EMA 200.',
        'The Value Zone: Price pulls back (retraces) to touch or trade within the zone between the EMA 50 and EMA 150.'
      ],
      trigger_conditions: [
        'Oversold Oscillator: Stochastic Oscillator (14, 3, 3) must show both %K and %D entering the oversold zone (< 20).',
        'Crossover Trigger: Stochastic %K crosses back above %D within or just coming out of the oversold zone.',
        'Candlestick Confirmation: A strong bullish rejection bar close (e.g., Pin Bar, Bullish Engulfing or Piercing line) verifying that the value zone is holding.'
      ],
      exit_rules: [
        'Stop Loss Placement: Positioned immediately below the swing low of the pullback, or placed just below the EMA 150 + a minor spread buffer.',
        'Profit Target Setup: Fixed risk-to-reward ratio of 1:1.5 minimum (ideally 1:2.0). Reaching 1:1.5R allows moving the Stop Loss to Break-even.'
      ],
      metrics: [
        { name: "Ideal Timeframes", value: "Daily (Stock grids), 4H / 1H (currencies)" },
        { name: "Historical Win Rate", value: "Approx. 48% - 55%" },
        { name: "Risk-to-Reward Ratio", value: "1:1.5 to 1:2.0" }
      ]
    },
    trend_rider: {
      id: 'trend_rider',
      name: 'Momentum Trend Rider Strategy',
      concept: 'Designed for strong, fast-moving markets where retracements are shallow. This strategy leverages the 20 and 40 EMAs to ride momentum bursts while using conservative sizing.',
      setup_conditions: [
        'Fast Trend Context: EMA 20 > EMA 40, indicating a highly bullish short-term momentum cycle.',
        'Price Position: Price trades above the EMA 40 level continuously for at least 15 bars.',
        'Pullback: Price retraces gently to touch the EMA 20 line (not touching EMA 40).'
      ],
      trigger_conditions: [
        'MACD Confirmation: MACD Histogram (12, 26, 9) is positive (greater than 0) and expanding upwards.',
        'High Breakout: Entry triggered on a buy-stop order placed 1 tick above the high of the confirmation bar that touched the EMA 20.'
      ],
      exit_rules: [
        'Stop Loss Placement: Placed 1 ATR below the EMA 40, or below the low of the pullback candle.',
        'Profit Target: Trailing stop-loss based on the EMA 40 crossover, or preset 1:2.0 Take Profit levels.'
      ],
      metrics: [
        { name: "Ideal Timeframes", value: "15-minute / 1 Hour (Intraday & Indices)" },
        { name: "Historical Win Rate", value: "Approx. 40% - 46%" },
        { name: "Risk-to-Reward Ratio", value: "1:2.0 to 1:3.0" }
      ]
    },
    breakout: {
      id: 'breakout',
      name: 'Support/Resistance Range Breakthrough',
      concept: 'An active breakouts strategy identifying horizontal channel consolidations. Triggers entering trades only when price breaks through resistance with accompanying volume expansion.',
      setup_conditions: [
        'Market Consolidation: Price forms a clear sideways range for at least 20-30 bars, bounded by strong horizontal support and resistance lines.',
        'Macro Trend Align: EMA 200 is positioned below the consolidation zone, indicating primary upward bias.'
      ],
      trigger_conditions: [
        'Resistance Breakout: A candlestick closes cleanly above the resistance line.',
        'Volume Expansion: Breakout candle has trading volume at least 1.5x higher than the previous 20-candle average.'
      ],
      exit_rules: [
        'Stop Loss: Positioned inside the channel middle (usually 50% of the channel depth or below the breakout bar).',
        'Profit Target: Take Profit is placed at 1:1.5 or 1:2.0 reward distance, or matching full channel depth target.'
      ],
      metrics: [
        { name: "Ideal Timeframes", value: "Daily, Weekly (Equities and Commodities)" },
        { name: "Historical Win Rate", value: "Approx. 42% - 50%" },
        { name: "Risk-to-Reward Ratio", value: "1:1.5 to 1:2.0" }
      ]
    }
  };

  const activeStrategy = strategies[activeTab];

  return (
    <div className="space-y-8" id="strategy-guide-wrapper">
      {/* Intro Header Card with Golden Rules */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-emerald-950/45 text-slate-200 rounded-2xl p-6 md:p-8 border border-slate-800 shadow-xl relative overflow-hidden flex flex-col md:flex-row gap-6 justify-between items-center">
        <div className="space-y-3 max-w-2xl">
          <span className="bg-emerald-950/60 border border-emerald-800/40 text-emerald-400 font-mono text-[10px] px-3 py-1 rounded uppercase tracking-wider font-semibold inline-block">
            MANDATORY MECHANICS
          </span>
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white font-mono">Adam Khoo's Core Strategic Principles</h2>
          <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
            Adam Khoo's profitable trading career is built not on predicting the future, but on executing mathematically sound, high-probability repeating patterns. Every strategy strictly implements precise technical parameters paired with mandatory capital preservation mechanisms.
          </p>
        </div>
        
        {/* Golden rule quick indicators */}
        <div className="w-full md:w-auto shrink-0 bg-slate-900/80 border border-slate-850 p-5 rounded-xl space-y-2.5 min-w-[260px] shadow-sm">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5 font-mono">
            <ShieldAlert className="h-4.5 w-4.5 text-amber-400" />
            The 1% Golden Sizing Rule
          </h4>
          <p className="text-xs text-slate-300 leading-normal font-sans">
            "Never risk more than 1% to 2% of your capital on a single setup." Your entry, stop loss, and account balance dictate your position sizing. Always trade with a positive mathematical expectancy.
          </p>
        </div>
      </div>

      {/* Selector Tabs */}
      <div className="flex border-b border-slate-800 gap-1 overflow-x-auto pb-px" id="strategy-tabs">
        {Object.values(strategies).map((strat) => (
          <button
            key={strat.id}
            onClick={() => setActiveTab(strat.id)}
            className={`px-5 py-3 font-mono text-xs uppercase tracking-wider border-b-2 transition-all shrink-0 flex items-center gap-2 ${
              activeTab === strat.id
                ? 'border-emerald-500 text-emerald-400 bg-slate-900/40 font-bold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/20'
            }`}
          >
            {strat.id === 'bounce' && <Layers className="h-4 w-4" />}
            {strat.id === 'trend_rider' && <Flame className="h-4 w-4" />}
            {strat.id === 'breakout' && <TrendingUp className="h-4 w-4" />}
            {strat.name.split(' (')[0]}
          </button>
        ))}
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="strategy-details-grid">
        {/* Left Side: Setup & Rules */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-slate-900/60 p-6 rounded-xl border border-slate-800 shadow-sm" id="strat-concept-card">
            <h3 className="text-base font-bold text-white font-mono border-b border-slate-805 pb-3 mb-3 flex items-center gap-2">
              <BookOpen className="w-4.5 h-4.5 text-emerald-400" />
              {activeStrategy.name}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-sans">{activeStrategy.concept}</p>
          </div>

          {/* Setup Conditions */}
          <div className="bg-slate-900/60 p-6 rounded-xl border border-slate-800 shadow-sm space-y-4" id="strat-setup-card">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_6px_rgba(99,102,241,0.5)] animate-pulse" />
              Phase 1: Trend Filter & Setup Configuration
            </h4>
            <div className="space-y-3">
              {activeStrategy.setup_conditions.map((item, index) => (
                <div key={index} className="flex gap-3 items-start text-xs text-slate-300 leading-relaxed font-sans">
                  <CheckCircle className="h-4.5 w-4.5 text-indigo-500 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Trigger Conditions */}
          <div className="bg-slate-900/60 p-6 rounded-xl border border-slate-800 shadow-sm space-y-4" id="strat-trigger-card">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)] animate-pulse" />
              Phase 2: Technical Confirmation & Entry Triggers
            </h4>
            <div className="space-y-3">
              {activeStrategy.trigger_conditions.map((item, index) => (
                <div key={index} className="flex gap-3 items-start text-xs text-slate-300 leading-relaxed font-sans">
                  <span className="h-4.5 w-4.5 rounded bg-emerald-950/60 border border-emerald-800/40 text-emerald-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 font-mono">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Exit Rules */}
          <div className="bg-slate-900/60 p-6 rounded-xl border border-slate-800 shadow-sm space-y-4" id="strat-exit-card">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-rose-400 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.5)] animate-pulse" />
              Phase 3: Exit Boundaries (Risk Control)
            </h4>
            <div className="space-y-3">
              {activeStrategy.exit_rules.map((item, index) => (
                <div key={index} className="flex gap-3 items-start text-xs text-slate-300 leading-relaxed font-sans">
                  <ArrowRight className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side: Key KPIs and visual stats */}
        <div className="lg:col-span-4 space-y-6">
          {/* Key strategy performance specs */}
          <div className="bg-slate-900/40 border border-slate-800/80 p-6 rounded-xl space-y-5" id="strat-specs-card">
            <h4 className="text-[11px] uppercase tracking-wider font-mono font-bold text-slate-400 flex items-center gap-1.5">
              <Compass className="h-4 w-4 text-emerald-400" />
              Strategy Profile & Metrics
            </h4>

            <div className="space-y-3">
              {activeStrategy.metrics.map((m, index) => (
                <div key={index} className="bg-slate-950 p-4 rounded-lg border border-slate-850 shadow-inner">
                  <span className="text-[10px] text-slate-500 block font-normal mb-1 font-mono uppercase">{m.name}</span>
                  <span className="text-xs font-semibold text-emerald-400 font-mono block">{m.value}</span>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-lg bg-emerald-955/20 border border-emerald-900/30 text-[11.5px] text-slate-300 leading-relaxed font-sans">
              <strong className="block mb-1 text-emerald-400 font-mono text-[10px] uppercase">Expectancy Insight:</strong>
              Adam Khoo designs these parameters to succeed in both equity swing portfolios and futures markets by selecting highest-liquidity baskets to prevent slippage.
            </div>
          </div>

          {/* Strategy Graphic illustration */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 text-center space-y-4 relative overflow-hidden shadow-xs">
            <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">Trigger Visual Diagram</h4>
            
            {/* Render a custom abstract SVG graphic to represent the strategy's trigger zone! */}
            <div className="w-full h-36 bg-slate-950 rounded-lg relative overflow-hidden border border-slate-85 border-slate-800/80 flex items-center justify-center">
              {activeTab === 'bounce' && (
                <svg className="w-full h-full px-2" viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* EMAs */}
                  <path d="M 10 75 Q 70 65, 130 50 T 190 35" stroke="#4f46e5" strokeWidth="2" strokeDasharray="3,3" />
                  <path d="M 10 82 Q 70 75, 130 64 T 190 50" stroke="#f43f5e" strokeWidth="1.5" />
                  <path d="M 10 90 Q 70 85, 130 76 T 190 65" stroke="#94a3b8" strokeWidth="1.2" />
                  
                  {/* Price */}
                  <path d="M 10 30 L 40 45 L 70 35 L 105 70 L 130 54 L 160 25 L 190 15" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  
                  {/* Pullback Zone Circle highlight */}
                  <circle cx="105" cy="70" r="8" stroke="#f59e0b" strokeWidth="2" fill="#f59e0b" fillOpacity="0.15" />
                  <text x="117" y="74" fill="#f59e0b" fontSize="6" fontWeight="bold" fontFamily="monospace">Value Zone Bounce</text>

                  {/* Reference indicator labels */}
                  <text x="12" y="18" fill="#10b981" fontSize="5" fontFamily="monospace">Price Bullish Trend</text>
                  <text x="150" y="32" fill="#4f46e5" fontSize="4.5" fontFamily="monospace">EMA50</text>
                  <text x="150" y="46" fill="#f43f5e" fontSize="4.5" fontFamily="monospace">EMA150</text>
                </svg>
              )}

              {activeTab === 'trend_rider' && (
                <svg className="w-full h-full px-2" viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* EMAs */}
                  <path d="M 10 70 Q 60 45, 110 32 T 190 18" stroke="#a855f7" strokeWidth="2" />
                  <path d="M 10 80 Q 60 58, 110 45 T 190 30" stroke="#f43f5e" strokeWidth="1.5" />
                  
                  {/* Price */}
                  <path d="M 10 50 L 40 40 L 70 24 L 92 38 L 120 20 L 150 15 L 190 5" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  
                  {/* Retracement highlight circle */}
                  <circle cx="92" cy="38" r="7" stroke="#fbbf24" strokeWidth="1.5" fill="#fbbf24" fillOpacity="0.1" />
                  <text x="103" y="42" fill="#fbbf24" fontSize="6" fontWeight="bold" fontFamily="monospace">EMA 20 Touchpoint</text>
                  
                  <text x="135" y="42" fill="#a855f7" fontSize="5" fontFamily="monospace">EMA 20</text>
                  <text x="135" y="52" fill="#f43f5e" fontSize="5" fontFamily="monospace">EMA 40</text>
                </svg>
              )}

              {activeTab === 'breakout' && (
                <svg className="w-full h-full px-2" viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Channel Lines */}
                  <line x1="10" y1="35" x2="150" y2="35" stroke="#f43f5e" strokeWidth="1.5" strokeDasharray="3,2" />
                  <line x1="10" y1="70" x2="150" y2="70" stroke="#10b981" strokeWidth="1.5" strokeDasharray="3,2" />
                  
                  {/* Support/Resistance Labels */}
                  <text x="15" y="30" fill="#f43f5e" fontSize="5.5" fontFamily="monospace">Resistance</text>
                  <text x="15" y="78" fill="#10b981" fontSize="5.5" fontFamily="monospace">Support Channel</text>

                  {/* Sideways Price action transitioning into breakout */}
                  <path d="M 10 65 L 30 40 L 50 68 L 70 38 L 90 67 L 110 37 L 125 50 L 140 33 L 155 18 L 185 10" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  
                  {/* Green Arrow breakout */}
                  <path d="M 149 20 L 151 14 L 157 16" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="140" cy="33" r="6" stroke="#10b981" strokeWidth="2" fill="#10b981" fillOpacity="0.15" />
                  <text x="148" y="30" fill="#10b981" fontSize="6" fontWeight="bold" fontFamily="monospace">Breakout Confirmed</text>
                </svg>
              )}
            </div>

            <p className="text-[10px] text-slate-500 leading-normal px-2">
              Visual mockup of ideal price movement triggering structural rules. Pullbacks represent market breathing events providing low-risk entry buffers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
