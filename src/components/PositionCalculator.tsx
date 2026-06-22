/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { DollarSign, AlertCircle, ShieldCheck, Scale, Percent, TrendingUp, Info } from 'lucide-react';

export default function PositionCalculator() {
  const [balance, setBalance] = useState<number>(25000);
  const [riskPct, setRiskPct] = useState<number>(1.0);
  const [entryPrice, setEntryPrice] = useState<number>(180.0);
  const [stopLoss, setStopLoss] = useState<number>(172.5);

  // Derivations
  const allowedRisk = balance * (riskPct / 100);
  const riskPerShare = Math.abs(entryPrice - stopLoss);
  
  // Calculate shares (prevent division-by-zero or negative results)
  let shares = 0;
  let totalPositionValue = 0;
  let leverageRatio = 0;
  
  if (riskPerShare > 0.0001 && entryPrice > 0) {
    shares = Math.floor(allowedRisk / riskPerShare);
    totalPositionValue = shares * entryPrice;
    leverageRatio = totalPositionValue / (balance || 1);
  }

  // Potential targets based on standard reward multipliers
  const targets = [
    { multiplier: 1.5, name: "Conservative (1.5R)" },
    { multiplier: 2.0, name: "Standard (2.0R)" },
    { multiplier: 3.0, name: "Ambitious (3.0R)" },
  ].map((t) => {
    const unit = entryPrice > stopLoss ? 1 : -1;
    const distance = Math.abs(entryPrice - stopLoss);
    const targetPrice = entryPrice + (unit * distance * t.multiplier);
    const potentialProfit = shares * distance * t.multiplier;
    return {
      name: t.name,
      multiplier: t.multiplier,
      price: targetPrice,
      profit: potentialProfit
    };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="calc-container">
      {/* Input Side */}
      <div className="lg:col-span-5 bg-slate-900/60 p-6 rounded-xl border border-slate-800 shadow-sm" id="calc-inputs-card">
        <h3 className="text-base font-bold text-white font-mono mb-6 flex items-center gap-2 border-b border-slate-800 pb-3">
          <Scale className="h-4.5 w-4.5 text-emerald-400 animate-pulse" />
          Calculator Parameters
        </h3>

        <div className="space-y-6">
          {/* Account Balance */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2 flex justify-between">
              <span>Account Equity/Balance ($)</span>
              <span className="text-slate-500 font-normal">Starting Capital</span>
            </label>
            <div className="relative rounded-lg shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <DollarSign className="h-4 w-4 text-slate-500" />
              </div>
              <input
                type="number"
                id="input-balance"
                className="block w-full pl-9 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-white font-mono text-xs"
                value={balance}
                min={1}
                onChange={(e) => setBalance(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          {/* Risk Level */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-1 flex justify-between">
              <span>Risk Per Trade (%)</span>
              <span className="text-emerald-400 font-bold font-mono">{riskPct}%</span>
            </label>
            <p className="text-[11px] text-slate-500 mb-2 font-normal">Adam Khoo highly recommends risking between 1% to 2% max.</p>
            <div className="space-y-2">
              <input
                type="range"
                id="input-risk-range"
                className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                min="0.1"
                max="5.0"
                step="0.1"
                value={riskPct}
                onChange={(e) => setRiskPct(parseFloat(e.target.value) || 0.1)}
              />
              <div className="flex justify-between text-[10px] text-slate-500 px-1 font-mono">
                <span>0.1%</span>
                <span>1.0%</span>
                <span>2.0%</span>
                <span>5.0%</span>
              </div>
            </div>
          </div>

          {/* Capital Setup Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">Entry Price ($)</label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <DollarSign className="h-3.5 w-3.5 text-slate-500" />
                </div>
                <input
                  type="number"
                  id="input-entry"
                  step="0.01"
                  className="block w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-white font-mono text-xs"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">Stop Loss ($)</label>
              <div className="relative rounded-lg shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <DollarSign className="h-3.5 w-3.5 text-slate-500" />
                </div>
                <input
                  type="number"
                  id="input-stop"
                  step="0.01"
                  className="block w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-emerald-500 text-white font-mono text-xs"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>

          {/* Real-time Warnings & Safe-guards */}
          {stopLoss >= entryPrice && entryPrice > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex gap-3" id="warning-short">
              <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-amber-400 font-mono uppercase tracking-wider">Short Setup Detected</h4>
                <p className="text-xs text-amber-300 mt-1">
                  Your stop loss resides above the entry price. Calculations are auto-adjusted to handle this as a Short / Sell position.
                </p>
              </div>
            </div>
          )}

          {riskPerShare <= 0.001 && (
            <div className="bg-rose-500/15 border border-rose-500/20 rounded-xl p-4 flex gap-3" id="error-sl">
              <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-rose-400 font-mono uppercase tracking-wider">Invalid Price Boundaries</h4>
                <p className="text-xs text-rose-300 mt-1">
                  The gap between your entry and stop loss is too narrow. Please increase distance to safe-guard position calculations.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Outcome / Result Side */}
      <div className="lg:col-span-7 space-y-6" id="calc-results-panel">
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 text-slate-200 p-6 rounded-xl border border-slate-850 relative overflow-hidden shadow-sm">
          {/* Subtle background glow */}
          <div className="absolute -right-20 -top-20 w-48 h-48 bg-emerald-500 rounded-full blur-3xl opacity-5 pointer-events-none" />
          
          <h3 className="text-sm font-bold text-white mb-6 flex items-center justify-between font-mono">
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-emerald-400" />
              Adam Khoo Risk Analysis Summary
            </span>
            <span className="bg-slate-950 text-slate-500 border border-slate-850 text-[9px] px-2.5 py-1 rounded font-mono font-medium tracking-wider">
              REAL-TIME CPU RESOLUTION
            </span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Main size outcome */}
            <div className="bg-slate-950 border border-slate-850 p-5 rounded-lg">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold font-mono block mb-1">Recommended Purchase Size</span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-emerald-400 font-mono" id="val-shares">
                  {shares.toLocaleString()}
                </span>
                <span className="text-[10px] uppercase font-mono text-slate-400">Shares / Contracts</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-2 font-sans">
                This sizing allocates precisely a <span className="font-semibold text-slate-300">${allowedRisk.toFixed(2)}</span> loss buffer.
              </p>
            </div>

            {/* Cash risk summary */}
            <div className="bg-slate-950 border border-slate-850 p-5 rounded-lg">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold font-mono block mb-1">Actual Capital at Risk</span>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-bold text-rose-400 font-mono" id="val-risk">
                  ${(shares * riskPerShare).toFixed(2)}
                </span>
                <span className="text-[10px] font-mono text-slate-500">/ ${allowedRisk.toFixed(2)} max</span>
              </div>
              <div className="w-full bg-slate-900 h-1 rounded-full mt-3 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-300 ${
                    shares * riskPerShare > allowedRisk ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(100, ((shares * riskPerShare) / (allowedRisk || 1)) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-800">
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 block mb-0.5">Total Allocation Cost</span>
              <span className="text-xs font-semibold font-mono text-slate-200" id="val-capital-cost">
                ${totalPositionValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-805">
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 block mb-0.5">Risk Per Share</span>
              <span className="text-xs font-semibold font-mono text-slate-200" id="val-risk-per-share">
                ${riskPerShare.toFixed(2)}
              </span>
            </div>

            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-805 col-span-2 md:col-span-1">
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 block mb-0.5 flex justify-between items-center">
                Leverage Ratio
              </span>
              <span className="text-xs font-semibold font-mono text-slate-200" id="val-leverage">
                {leverageRatio.toFixed(2)}x
              </span>
            </div>
          </div>

          {/* Margin warn */}
          {leverageRatio > 1.0 && (
            <div className="mt-4 bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs rounded-xl p-3 flex gap-2" id="leverage-alert">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
              <p>
                <strong>Margin Overlay warning:</strong> Position value (${totalPositionValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}) exceeds your account balance. This trade requires broker leverage of <strong>{leverageRatio.toFixed(1)}x</strong>.
              </p>
            </div>
          )}
        </div>

        {/* Expected returns bento block */}
        <div className="bg-slate-900/60 p-6 rounded-xl border border-slate-800 shadow-sm" id="targets-card bg">
          <h4 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            Strategic Target Exits & Profit Potential
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {targets.map((t, index) => (
              <div 
                key={index} 
                className="p-4 rounded-lg bg-slate-950 border border-slate-850 relative overflow-hidden transition-all hover:bg-slate-900/40 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[9px] font-mono font-semibold text-slate-500 uppercase tracking-wider">{t.name.split(' (')[0]}</span>
                    <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-900/30 font-semibold font-mono px-2 py-0.5 rounded">
                      +{t.multiplier}R
                    </span>
                  </div>
                  <div className="text-lg font-bold font-mono text-slate-100 leading-tight">
                    ${t.price.toFixed(2)}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-850 flex justify-between items-center">
                  <span className="text-[10px] text-slate-500 font-mono uppercase">Net Return:</span>
                  <span className="text-xs font-bold font-mono text-emerald-400">
                    +${t.profit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 p-4 rounded-lg bg-slate-950 border border-slate-850 text-xs text-slate-400 flex gap-2.5 leading-relaxed font-sans">
            <ShieldCheck className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
            <p>
              By aligning your trade setups with Adam Khoo's positive expectancy framework, even a conservative <strong>40% Win Rate</strong> will generate healthy account equity growth, because your wins are larger than your losses.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
