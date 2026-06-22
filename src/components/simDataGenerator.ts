/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Candle } from '../types';

export function generateUptrendData(): Candle[] {
  const candles: Candle[] = [];
  let currentPrice = 145.0;
  
  // EMA values trackers
  let ema20 = 145.0;
  let ema40 = 145.0;
  let ema50 = 145.0;
  let ema150 = 145.0;
  let ema200 = 145.0;

  for (let i = 0; i < 110; i++) {
    // Generate price motion. Introduce waves to create pullbacks
    const trend = 0.55; // General bullish drift
    const wave = Math.sin(i / 6) * 4.5; // Cyclic pullbacks
    const randomNoise = (Math.random() - 0.45) * 2.8;
    
    const change = trend + wave - (i % 25 === 0 ? 5.5 : 0) + randomNoise;
    const prevClose = currentPrice;
    currentPrice = Math.max(90, currentPrice + change);
    
    const open = prevClose + (Math.random() - 0.5) * 0.8;
    const high = Math.max(open, currentPrice) + Math.random() * 1.5;
    const low = Math.min(open, currentPrice) - Math.random() * 1.5;
    const close = currentPrice;
    const volume = Math.floor(1000 + Math.random() * 3000);

    // Calculate EMAs using simple smoothing multiplier formula
    const calcEma = (val: number, prev: number, p: number) => {
      const k = 2 / (p + 1);
      return val * k + prev * (1 - k);
    };

    ema20 = calcEma(close, ema20, 20);
    ema40 = calcEma(close, ema40, 40);
    ema50 = calcEma(close, ema50, 50);
    ema150 = calcEma(close, ema150, 150);
    ema200 = calcEma(close, ema200, 200);

    // Generate Stochastic Oscillator matching pullback patterns
    // Pullbacks at indices: 15-20, 38-44, 75-81 will lead to Oversold Stochastic
    let stochK = 65;
    let stochD = 60;
    
    // Wave-based stochastic mock for stable visual matching
    const waveStoch = 50 + Math.sin(i / 4) * 35 - (i % 23 === 0 ? 30 : 0);
    stochK = Math.max(5, Math.min(95, waveStoch + (Math.random() - 0.5) * 8));
    stochD = calcEma(stochK, stochD, 3);

    // MACD mock
    const macdLine = (ema50 - ema150) * 0.45 + Math.sin(i / 5) * 0.5;
    const signalLine = calcEma(macdLine, 0, 9);
    const macdHist = macdLine - signalLine;

    candles.push({
      time: `Bar ${i + 1}`,
      open,
      high,
      low,
      close,
      volume,
      ema20,
      ema40,
      ema50,
      ema150,
      ema200,
      stochK,
      stochD,
      macdLine,
      signalLine,
      macdHist
    });
  }

  return candles;
}

export function generateBreakoutData(): Candle[] {
  const candles: Candle[] = [];
  let currentPrice = 110.0;
  
  let ema50 = 110.0;
  let ema150 = 110.0;
  let ema200 = 105.0;

  for (let i = 0; i < 110; i++) {
    let change = 0;
    let volMult = 1.0;

    if (i < 45) {
      // Phase 1: Slow upward drift
      change = 0.2 + (Math.random() - 0.5) * 1.5;
    } else if (i >= 45 && i < 75) {
      // Phase 2: Horizontal consolidation channel between 118 and 125
      const targetMid = 121.5;
      const pull = (targetMid - currentPrice) * 0.15;
      change = pull + (Math.random() - 0.5) * 1.2;
    } else if (i === 75) {
      // Phase 3: The breakout bar!
      change = 6.5;
      volMult = 3.5; // huge volume spike!
    } else {
      // Phase 4: Strong markup extension
      change = 0.8 + (Math.random() - 0.5) * 1.6;
    }

    const prevClose = currentPrice;
    currentPrice = Math.max(90, currentPrice + change);
    
    const open = prevClose;
    let high = Math.max(open, currentPrice) + Math.random() * 0.8;
    let low = Math.min(open, currentPrice) - Math.random() * 0.8;
    const close = currentPrice;
    const volume = Math.floor((1200 + Math.random() * 2000) * volMult);

    if (i === 75) {
      // Make breakout bar look super strong
      high = Math.max(open, close) + 0.3;
      low = Math.min(open, close) - 0.1;
    }

    const calcEma = (val: number, prev: number, p: number) => {
      const k = 2 / (p + 1);
      return val * k + prev * (1 - k);
    };

    ema50 = calcEma(close, ema50, 50);
    ema150 = calcEma(close, ema150, 150);
    ema200 = calcEma(close, ema200, 200);

    // Stochastic
    const waveStoch = i >= 45 && i < 75 ? (50 + Math.sin(i / 2) * 20) : 55 + Math.sin(i / 6) * 30;
    const stochK = Math.max(5, Math.min(95, waveStoch));
    const stochD = calcEma(stochK, 50, 3);

    candles.push({
      time: `Bar ${i + 1}`,
      open,
      high,
      low,
      close,
      volume,
      ema50,
      ema150,
      ema200,
      stochK,
      stochD,
      macdLine: 0,
      signalLine: 0,
      macdHist: 0
    });
  }
  return candles;
}
