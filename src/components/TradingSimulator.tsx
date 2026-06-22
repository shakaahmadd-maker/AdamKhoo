/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { generateUptrendData, generateBreakoutData } from './simDataGenerator';
import { Candle, Trade, SimulationConfig } from '../types';
import { Play, Pause, Square, SkipForward, RefreshCw, DollarSign, Award, Percent, TrendingUp, BookOpen, AlertCircle } from 'lucide-react';

export default function TradingSimulator() {
  // Profiles: 'BOUNCE' uses generateUptrendData, 'BREAKOUT' uses generateBreakoutData
  const [profile, setProfile] = useState<'BOUNCE' | 'BREAKOUT'>('BOUNCE');
  const [historyCandles, setHistoryCandles] = useState<Candle[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(40); // Start showing the first 40 candles
  
  // Backtest core metrics
  const [balance, setBalance] = useState<number>(10000);
  const [capitalRiskPct] = useState<number>(1.0); // 1% capital per trade
  const [trades, setTrades] = useState<Trade[]>([]);
  const [activeTrade, setActiveTrade] = useState<Trade | null>(null);
  
  // Play state parameters
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<number>(600); // ms per step
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize data on component mount or profile change
  useEffect(() => {
    initializeSimulation();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [profile]);

  // Main step-forward handler for simulation tick animation
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        handleStepForward();
      }, playSpeed);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, currentIdx, historyCandles, activeTrade, playSpeed]);

  const initializeSimulation = () => {
    setIsPlaying(false);
    const data = profile === 'BOUNCE' ? generateUptrendData() : generateBreakoutData();
    setHistoryCandles(data);
    setCurrentIdx(35); // Reset visible bar window index
    setBalance(10000); // Reset capital balance
    setTrades([]); // Flush log of prior trades
    setActiveTrade(null); // Flush active orders
  };

  // Safe manual tick stepper
  const handleStepForward = () => {
    if (currentIdx >= historyCandles.length - 1) {
      setIsPlaying(false);
      return;
    }

    const nextIdx = currentIdx + 1;
    const nextCandle = historyCandles[nextIdx];

    // Evaluate active trade exits beforehand
    if (activeTrade) {
      let exitPrice: number | null = null;
      let status: 'WIN' | 'LOSS' | null = null;

      // Checking high/low of current candle to simulate trigger executions
      if (activeTrade.type === 'LONG') {
        if (nextCandle.low <= activeTrade.stopLoss) {
          exitPrice = activeTrade.stopLoss;
          status = 'LOSS';
        } else if (nextCandle.high >= activeTrade.takeProfit) {
          exitPrice = activeTrade.takeProfit;
          status = 'WIN';
        }
      }

      if (status && exitPrice) {
        // Calculate PnL multiplier details
        const riskRewardSpread = Math.abs(activeTrade.entryPrice - activeTrade.stopLoss);
        const exitSpread = Math.abs(exitPrice - activeTrade.entryPrice);
        const multiplier = status === 'WIN' ? (exitSpread / riskRewardSpread) : -1.0;
        
        // Exact cash calculation
        const tradePnL = activeTrade.shares * (exitPrice - activeTrade.entryPrice);
        
        const finalizedTrade: Trade = {
          ...activeTrade,
          status,
          exitPrice,
          exitTime: `Bar ${nextIdx + 1}`,
          profitOrLoss: tradePnL
        };

        setBalance((prev) => prev + tradePnL);
        setTrades((prev) => [finalizedTrade, ...prev]);
        setActiveTrade(null);
      }
    }

    // Evaluate strategy entries (only for Long setups matching Adam Khoo strategies)
    if (!activeTrade) {
      if (profile === 'BOUNCE') {
        // STRATEGY: Moving Average Retracement Bounce
        const c = nextCandle;
        const trendAligned = c.ema50 && c.ema150 && c.ema200 && (c.ema50 > c.ema150) && (c.ema150 > c.ema200) && (c.close > c.ema200);
        const pullbackToZone = c.low <= (c.ema50 || 0) && c.low >= (c.ema150 || 0);
        const stochasticOversold = c.stochK && c.stochD && (c.stochK < 25 && c.stochK > c.stochD);

        if (trendAligned && pullbackToZone && stochasticOversold) {
          // Candlestick Confirmation: Bullish reversal check (close > open)
          if (c.close > c.open) {
            const entryPrice = c.close;
            // Stop loss immediate pullback swing low or slightly below EMA 150
            const stopLoss = Math.min(c.low, c.ema150 || c.low) - 0.25;
            const riskPerShare = entryPrice - stopLoss;

            if (riskPerShare > 0.05) {
              const totalCapitalRisk = balance * (capitalRiskPct / 100);
              const shares = Math.floor(totalCapitalRisk / riskPerShare);

              if (shares > 0) {
                const targetRewardRatio = 1.5; // Conservative 1.5R target
                const takeProfit = entryPrice + (riskPerShare * targetRewardRatio);

                const newTrade: Trade = {
                  id: `T-${nextIdx + 1}`,
                  type: 'LONG',
                  entryTime: `Bar ${nextIdx + 1}`,
                  entryPrice,
                  stopLoss,
                  takeProfit,
                  status: 'OPEN',
                  shares,
                  strategyName: 'MA Retracement Bounce'
                };
                setActiveTrade(newTrade);
              }
            }
          }
        }
      } else {
        // STRATEGY: Breakthrough Range Breakout
        const c = nextCandle;
        // Breakout trigger bar is hardcoded on Bar 76 in dataset (generator index 75)
        if (nextIdx === 75) {
          const entryPrice = c.close;
          const stopLoss = entryPrice - 6.0; // Place below middle of breakout bar
          const riskPerShare = entryPrice - stopLoss;

          const totalCapitalRisk = balance * (capitalRiskPct / 100);
          const shares = Math.floor(totalCapitalRisk / riskPerShare);

          if (shares > 0) {
            const takeProfit = entryPrice + (riskPerShare * 1.5);
            const newTrade: Trade = {
              id: `T-${nextIdx + 1}`,
              type: 'LONG',
              entryTime: `Bar ${nextIdx + 1}`,
              entryPrice,
              stopLoss,
              takeProfit,
              status: 'OPEN',
              shares,
              strategyName: 'Horizontal Range Breakout'
            };
            setActiveTrade(newTrade);
          }
        }
      }
    }

    setCurrentIdx(nextIdx);
  };

  // Computations for visible candle window (keeps spacing and scaling optimized)
  const visibleCount = 35;
  const startIndex = Math.max(0, currentIdx - visibleCount + 1);
  const visibleCandles = historyCandles.slice(startIndex, currentIdx + 1);

  // Math dimensions for viewport scaling
  const chartHeight = 220;
  const chartWidth = 520;
  
  let minPrice = 100.0;
  let maxPrice = 200.0;

  if (visibleCandles.length > 0) {
    const closes = visibleCandles.map((c) => c.close);
    const highs = visibleCandles.map((c) => c.high);
    const lows = visibleCandles.map((c) => c.low);
    const indicators = visibleCandles.flatMap((c) => [c.ema50 || 150, c.ema150 || 150, c.ema200 || 150]);
    
    minPrice = Math.min(...lows, ...indicators) - 1.5;
    maxPrice = Math.max(...highs, ...indicators) + 1.5;
  }

  // Price coordinate mapper
  const getY = (val: number) => {
    const range = maxPrice - minPrice || 1.0;
    return chartHeight - ((val - minPrice) / range) * chartHeight;
  };

  const getX = (idx: number) => {
    return (idx / (visibleCount - 1)) * (chartWidth - 50) + 15;
  };

  // Real-world metric summary
  const completedHistory = trades;
  const totalCompleted = completedHistory.length;
  const winsCount = completedHistory.filter((t) => t.status === 'WIN').length;
  const winRate = totalCompleted > 0 ? (winsCount / totalCompleted) * 100 : 0.0;
  const profitOrLossTotal = completedHistory.reduce((sum, t) => sum + (t.profitOrLoss || 0), 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="simulator-grid-system">
      {/* Left side: Interactive SVG Candlestick Chart */}
      <div className="lg:col-span-8 space-y-6" id="sim-chart-container">
        <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800 shadow-sm">
          {/* Header Controls inside card */}
          <div className="flex flex-wrap justify-between items-center gap-4 mb-5 pb-4 border-b border-slate-805">
            <div className="space-y-1">
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest font-mono">SIMULATED FEED</span>
              <h3 className="text-base font-bold text-white font-mono">Real-time Trading Terminal Chart</h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setProfile('BOUNCE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border uppercase tracking-wider transition ${
                  profile === 'BOUNCE'
                    ? 'bg-emerald-950/60 border-emerald-800 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.25)]'
                    : 'bg-slate-950 text-slate-400 hover:bg-slate-900 hover:text-slate-200 border-slate-805'
                }`}
                id="btn-prof-bounce"
              >
                MA Bounce Setup
              </button>
              <button
                onClick={() => setProfile('BREAKOUT')}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border uppercase tracking-wider transition ${
                  profile === 'BREAKOUT'
                    ? 'bg-emerald-950/60 border-emerald-800 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.25)]'
                    : 'bg-slate-950 text-slate-400 hover:bg-slate-900 hover:text-slate-200 border-slate-805'
                }`}
                id="btn-prof-breakout"
              >
                Range Breakout Setup
              </button>
            </div>
          </div>

          {/* SVG Canvas Chart frame */}
          <div className="relative bg-slate-950 border border-slate-850 rounded-lg overflow-hidden pt-4 px-2" id="svg-panel">
            <svg className="w-full h-[280px]" viewBox={`0 0 ${chartWidth} ${chartHeight}`} fill="none" xmlns="http://www.w3.org/2000/svg">
              {/* Background horizontal coordinates */}
              {[4, 3, 2, 1, 0].map((step) => {
                const priceVal = minPrice + ((maxPrice - minPrice) / 4) * step;
                return (
                  <g key={step} className="font-mono text-[8px] fill-slate-500">
                    <line x1="15" y1={getY(priceVal)} x2={chartWidth - 45} y2={getY(priceVal)} stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3,3" />
                    <text x={chartWidth - 40} y={getY(priceVal) + 3}>${priceVal.toFixed(1)}</text>
                  </g>
                );
              })}

              {/* Draw Indicator lines (EMA 50, EMA 150, EMA 200) */}
              {visibleCandles.length > 1 && (
                <>
                  {/* EMA 50 Line */}
                  <path
                    d={visibleCandles.reduce((acc, c, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(c.ema50 || c.close)}`, '')}
                    stroke="#4f46e5"
                    strokeWidth="1.2"
                    fill="none"
                  />
                  {/* EMA 150 Line */}
                  <path
                    d={visibleCandles.reduce((acc, c, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(c.ema150 || c.close)}`, '')}
                    stroke="#f43f5e"
                    strokeWidth="1.2"
                    fill="none"
                  />
                  {/* EMA 200 Line */}
                  <path
                    d={visibleCandles.reduce((acc, c, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${getX(i)} ${getY(c.ema200 || c.close)}`, '')}
                    stroke="#475569"
                    strokeWidth="1.0"
                    strokeDasharray="4,2"
                    fill="none"
                  />
                </>
              )}

              {/* Active Trade overlays */}
              {activeTrade && (
                <g className="opacity-80">
                  {/* Entry Price Line */}
                  <line x1="15" y1={getY(activeTrade.entryPrice)} x2={chartWidth - 45} y2={getY(activeTrade.entryPrice)} stroke="#64748b" strokeWidth="1" strokeDasharray="5,2" />
                  
                  {/* Target Bracket (semi-transparent green box) */}
                  <rect
                    x="15"
                    y={getY(activeTrade.takeProfit)}
                    width={chartWidth - 60}
                    height={Math.max(2, Math.abs(getY(activeTrade.takeProfit) - getY(activeTrade.entryPrice)))}
                    fill="#10b981"
                    fillOpacity="0.05"
                  />
                  <line x1="15" y1={getY(activeTrade.takeProfit)} x2={chartWidth - 45} y2={getY(activeTrade.takeProfit)} stroke="#10b981" strokeWidth="1.2" />
                  <text x="20" y={getY(activeTrade.takeProfit) - 4} fill="#10b981" fontSize="7" fontWeight="bold" fontFamily="monospace">
                    TAKE PROFIT LIMIT (${activeTrade.takeProfit.toFixed(2)})
                  </text>

                  {/* Stop Loss Bracket (semi-transparent red box) */}
                  <rect
                    x="15"
                    y={getY(activeTrade.entryPrice)}
                    width={chartWidth - 60}
                    height={Math.max(2, Math.abs(getY(activeTrade.stopLoss) - getY(activeTrade.entryPrice)))}
                    fill="#ef4444"
                    fillOpacity="0.05"
                  />
                  <line x1="15" y1={getY(activeTrade.stopLoss)} x2={chartWidth - 45} y2={getY(activeTrade.stopLoss)} stroke="#ef4444" strokeWidth="1.2" />
                  <text x="20" y={getY(activeTrade.stopLoss) + 9} fill="#ef4444" fontSize="7" fontWeight="bold" fontFamily="monospace">
                    STOP LOSS SAFE (${activeTrade.stopLoss.toFixed(2)})
                  </text>
                </g>
              )}

              {/* Draw Candlesticks */}
              {visibleCandles.map((candle, i) => {
                const cx = getX(i);
                const isBull = candle.close >= candle.open;
                const candleColor = isBull ? '#10b981' : '#f43f5e';
                
                return (
                  <g key={i}>
                    {/* Shadow / Wick */}
                    <line x1={cx} y1={getY(candle.high)} x2={cx} y2={getY(candle.low)} stroke={candleColor} strokeWidth="1.2" />
                    {/* Body */}
                    <rect
                      x={cx - 3.5}
                      y={getY(Math.max(candle.open, candle.close))}
                      width="7"
                      height={Math.max(2, Math.abs(getY(candle.open) - getY(candle.close)))}
                      fill={candleColor}
                      stroke={candleColor}
                      strokeWidth="0.5"
                    />

                    {/* Active trade marker on exact entry bar index */}
                    {activeTrade && activeTrade.entryTime === `Bar ${startIndex + i + 1}` && (
                      <g>
                        <circle cx={cx} cy={getY(activeTrade.entryPrice)} r="5" fill="#f59e0b" />
                        <text x={cx + 7} y={getY(activeTrade.entryPrice) + 3} fill="#f59e0b" fontSize="8" fontWeight="bold" fontFamily="monospace">BUY</text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Sub-Panel: Stochastic Oscillator */}
            <div className="bg-slate-950 border-t border-slate-900 px-3 py-2 flex items-center h-[55px]">
              <div className="text-[9px] font-mono text-slate-500 w-16 shrink-0 leading-tight">
                Stoch (14,3,3)
                <div className="text-indigo-400 font-bold block">%K: {visibleCandles[visibleCandles.length - 1]?.stochK?.toFixed(1) || '0'}</div>
                <div className="text-amber-500 block">%D: {visibleCandles[visibleCandles.length - 1]?.stochD?.toFixed(1) || '0'}</div>
              </div>
              
              <div className="flex-1 h-10 relative">
                <svg className="w-full h-full" viewBox="0 0 450 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  {/* Oversold threshold 20 */}
                  <line x1="0" y1="28" x2="450" y2="28" stroke="#ef4444" strokeWidth="0.5" strokeDasharray="3,3" />
                  <text x="3" y="27" fill="#ef4444" fontSize="6" fontFamily="monospace">20 Oversold</text>

                  {/* Overbought threshold 80 */}
                  <line x1="0" y1="10" x2="450" y2="10" stroke="#f59e0b" strokeWidth="0.5" strokeDasharray="3,3" />
                  <text x="3" y="9" fill="#f59e0b" fontSize="6" fontFamily="monospace">80 Overbought</text>

                  {/* Stochastic %K and %D Lines */}
                  {visibleCandles.length > 1 && (
                    <>
                      <path
                        d={visibleCandles.reduce((acc, c, i) => {
                          const cx = (i / (visibleCount - 1)) * 430 + 10;
                          const cy = 40 - ((c.stochK || 50) / 100) * 40;
                          return `${acc} ${i === 0 ? 'M' : 'L'} ${cx} ${cy}`;
                        }, '')}
                        stroke="#6366f1"
                        strokeWidth="1.2"
                        fill="none"
                      />
                      <path
                        d={visibleCandles.reduce((acc, c, i) => {
                          const cx = (i / (visibleCount - 1)) * 430 + 10;
                          const cy = 40 - ((c.stochD || 50) / 100) * 40;
                          return `${acc} ${i === 0 ? 'M' : 'L'} ${cx} ${cy}`;
                        }, '')}
                        stroke="#f59e0b"
                        strokeWidth="1"
                        fill="none"
                      />
                    </>
                  )}
                </svg>
              </div>
            </div>
          </div>

          {/* Player Navigation controls */}
          <div className="flex items-center justify-between mt-5 gap-4 flex-wrap" id="player-buttons">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`p-2.5 rounded-lg text-white font-semibold transition flex items-center justify-center ${
                  isPlaying ? 'bg-amber-600 hover:bg-amber-700' : 'bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-950/50'
                }`}
                title={isPlaying ? 'Pause simulation' : 'Play automation'}
                id="btn-play-pause"
              >
                {isPlaying ? <Pause className="h-4.5 w-4.5" /> : <Play className="h-4.5 w-4.5 fill-white" />}
              </button>

              <button
                onClick={handleStepForward}
                disabled={isPlaying || currentIdx >= historyCandles.length - 1}
                className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:bg-slate-900 disabled:opacity-40 select-none transition flex items-center justify-center"
                title="Advance 1 candle bar manually"
                id="btn-step-forward"
              >
                <SkipForward className="h-4.5 w-4.5" />
              </button>

              <button
                onClick={initializeSimulation}
                className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition flex items-center justify-center"
                title="Reset active simulation"
                id="btn-reset"
              >
                <RefreshCw className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="text-[11px] text-slate-400 font-mono">
              BAR POSITION: <span className="text-emerald-400 font-bold">{currentIdx + 1}</span> / {historyCandles.length}
            </div>
          </div>
        </div>
      </div>

      {/* Right side: Real-time Stats ledger & Active trade status */}
      <div className="lg:col-span-4 space-y-6" id="sim-stats-rail">
        {/* Ledger Balance Card */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-slate-250 p-6 rounded-xl border border-slate-850 relative overflow-hidden shadow-sm" id="balance-board">
          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#10b981] font-mono mb-4 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
            Capital Metrics Ledger
          </h4>
          
          <div className="space-y-4">
            <div>
              <span className="text-slate-400 text-[11px] block mb-1">Total Account Balance</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-white font-mono" id="stat-account-balance">
                  ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">USD</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-805">
              <div>
                <span className="text-[9px] text-slate-500 block uppercase font-mono mb-0.5">Win Rate</span>
                <span className="text-sm font-bold font-mono text-slate-200" id="stat-win-rate">
                  {winRate.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[9px] text-slate-500 block uppercase font-mono mb-0.5">Trades Logged</span>
                <span className="text-sm font-bold font-mono text-slate-200" id="stat-trade-count">
                  {totalCompleted}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-805 flex justify-between items-center text-xs text-slate-400 font-mono">
              <span>Simulation Profit/Loss:</span>
              <span className={`font-bold ${profitOrLossTotal >= 0 ? 'text-emerald-400' : 'text-rose-400 font-semibold'}`} id="stat-net-pnl">
                {profitOrLossTotal >= 0 ? '+' : ''}${profitOrLossTotal.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Current Active Trade status */}
        <div className="bg-slate-900/60 p-6 rounded-xl border border-slate-800 shadow-sm" id="active-panel">
          <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 mb-4 flex items-center gap-1.5">
            <span className="w-2 h-2 bg-emerald-500 rounded-full inline-block animate-ping" />
            Live Market Position
          </h4>

          {activeTrade ? (
            <div className="space-y-4 text-xs" id="active-trade-details">
              <div className="flex justify-between items-baseline border-b border-slate-805 pb-2">
                <span className="font-semibold text-white font-mono">{activeTrade.strategyName}</span>
                <span className="text-[9px] font-mono font-bold uppercase bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-900/40">
                  {activeTrade.type}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs font-mono bg-slate-950 p-3 rounded-lg border border-slate-850">
                <div>
                  <span className="text-slate-500 block text-[9px] uppercase">Entry price</span>
                  <span className="text-slate-250 font-semibold text-slate-200">${activeTrade.entryPrice.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[9px] uppercase">Shares qty</span>
                  <span className="text-slate-250 font-semibold text-slate-200">{activeTrade.shares}</span>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-900">
                  <span className="text-slate-500 block text-[9px] uppercase mb-1">Bracket boundaries</span>
                  <div className="flex justify-between mt-0.5">
                    <span className="text-rose-400 font-medium">SL: ${activeTrade.stopLoss.toFixed(2)}</span>
                    <span className="text-emerald-400 font-medium">TP: ${activeTrade.takeProfit.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-slate-500 text-xs font-normal font-sans" id="no-position-label">
              No active orders triggered. Set profile & play or step manually to watch.
            </div>
          )}
        </div>

        {/* Historic trades list */}
        <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-800 shadow-sm" id="trades-logged-card">
          <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 mb-3 block">Trade Ledger</h4>
          
          <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1" id="trades-scroll">
            {trades.map((t, index) => (
              <div key={index} className="p-3 bg-slate-950 rounded-lg border border-slate-850 flex justify-between items-center text-xs font-sans hover:bg-slate-900 transition-colors">
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-200 font-mono text-[11px]">{t.strategyName}</div>
                  <div className="text-[9px] text-slate-400 font-mono font-normal">Entry: ${t.entryPrice.toFixed(2)} | Qty: {t.shares}</div>
                </div>
                <div className="text-right space-y-0.5 font-mono">
                  <span className={`font-semibold text-xs ${t.status === 'WIN' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {t.status === 'WIN' ? '+' : ''}${t.profitOrLoss?.toFixed(2)}
                  </span>
                  <div className="text-[8px] uppercase font-bold text-slate-500">{t.status}</div>
                </div>
              </div>
            ))}

            {trades.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-[10px] font-mono font-normal">
                Closed trades ledger will populate immediately after targets or stop limits trigger.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
