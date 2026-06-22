/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Candle {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ema50?: number;
  ema150?: number;
  ema200?: number;
  ema20?: number;
  ema40?: number;
  stochK?: number;
  stochD?: number;
  macdLine?: number;
  signalLine?: number;
  macdHist?: number;
}

export interface Trade {
  id: string;
  type: 'LONG' | 'SHORT';
  entryTime: string;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  status: 'OPEN' | 'WIN' | 'LOSS' | 'CLOSED_BREAK_EVEN';
  exitPrice?: number;
  exitTime?: string;
  profitOrLoss?: number;
  shares: number;
  strategyName: string;
}

export interface SimulationConfig {
  initialCapital: number;
  riskPerTradePercent: number;
  strategyType: 'BOUNCE' | 'TREND_RIDER' | 'BREAKOUT';
  rrRatio: number;
}

export interface StrategyInfo {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  rules: string[];
  riskManagement: string[];
  indicatorsList: { name: string; param: string; info: string }[];
}
