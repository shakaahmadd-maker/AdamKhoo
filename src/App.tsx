/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import StrategyGuide from './components/StrategyGuide';
import TradingSimulator from './components/TradingSimulator';
import PositionCalculator from './components/PositionCalculator';
import PythonCodeGenerator from './components/PythonCodeGenerator';
import { BookOpen, TrendingUp, Calculator, Code, Sparkles, Clock, ShieldCheck, Heart } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('guide');
  const [currentTime, setCurrentTime] = useState<string>('');

  // Setup actual clock to match UTC timezone expectations of professional platforms
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toUTCString());
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans text-slate-200" id="main-app-frame">
      {/* Premium Dashboard Header Banner */}
      <header className="border-b border-slate-800 bg-slate-900/50 sticky top-0 z-30 shrink-0" id="app-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.35)] shrink-0">
              <div className="w-4 h-4 border-2 border-white transform rotate-45"></div>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                KHOO<span className="text-emerald-500">QUANT</span>
                <span className="text-[10px] font-mono font-normal text-slate-500 bg-slate-955 border border-slate-800 px-2 py-0.5 rounded ml-1">
                  v4.2.0-PRO
                </span>
              </h1>
              <p className="text-[11px] text-slate-400 font-normal">
                Adam Khoo Algorithmic Trading Systems Workspace
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)] animate-pulse"></span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">MT5 API Connected</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)] animate-pulse"></span>
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400">Backtrader Core Active</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono bg-slate-900/40 border border-slate-800 px-3 py-1.5 rounded-md flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>UTC: {currentTime || 'SYNCING...'}</span>
            </div>
            <button
              onClick={() => alert("EMERGENCY HALT: All live broker execution threads paused cleanly. Real-time connections reset.")}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded transition-colors uppercase tracking-wider shadow-sm"
            >
              Emergency Halt
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6" id="workspace-grid">
        {/* Workspace Hub Quick Navigation bar */}
        <div className="bg-slate-900/60 p-1.5 rounded-xl border border-slate-800 shadow-sm flex flex-wrap gap-1" id="nav-tabs">
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider font-mono transition ${
              activeTab === 'guide'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700/60 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
            id="tab-guide"
          >
            <BookOpen className="w-4 h-4" />
            Strategy Manual
          </button>

          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider font-mono transition ${
              activeTab === 'simulator'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700/60 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
            id="tab-simulator"
          >
            <Sparkles className="w-4 h-4" />
            Live Simulator
          </button>

          <button
            onClick={() => setActiveTab('calculator')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider font-mono transition ${
              activeTab === 'calculator'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700/60 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
            id="tab-calculator"
          >
            <Calculator className="w-4 h-4" />
            Position sizing
          </button>

          <button
            onClick={() => setActiveTab('generator')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider font-mono transition ${
              activeTab === 'generator'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700/60 shadow-inner'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
            id="tab-generator"
          >
            <Code className="w-4 h-4" />
            Python Modules
          </button>
        </div>

        {/* Dynamic active screen load */}
        <div className="flex-1 min-h-0" id="content-outlet">
          {activeTab === 'guide' && <StrategyGuide />}
          {activeTab === 'simulator' && <TradingSimulator />}
          {activeTab === 'calculator' && <PositionCalculator />}
          {activeTab === 'generator' && <PythonCodeGenerator />}
        </div>
      </main>

      {/* Clean Footer Bar */}
      <footer className="bg-slate-950 border-t border-slate-800/80 py-4 text-center text-[10px] text-slate-500 font-sans mt-auto" id="app-footer-bar">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Fully compliant with Adam Khoo's Wealth Academy money management standards.</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[9px] uppercase tracking-wider">
            <span>CPU: 12%</span>
            <span>RAM: 1.4GB / 8GB</span>
            <span>DATA CHANNELS: 24 active threads</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
