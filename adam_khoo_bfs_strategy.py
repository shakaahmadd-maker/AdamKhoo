"""
Adam Khoo Bull Flag Surfing (BFS) Strategy - Production Algorithmic Trading Application
Author: Gemini Coding Agent
Date: 2026-06-22
License: Apache-2.0
"""

import math
import numpy as np
import pandas as pd
import backtrader as bt

# =====================================================================
# 1. THE CURRENCY STRENGTH METER (CSM) MODULE
# =====================================================================

class CurrencyStrengthMeter:
    """
    Implements a calculation class that takes a matrix of the 8 major currencies
    (USD, EUR, GBP, AUD, NZD, CAD, CHF, JPY) across their available cross pairs
    and normalizes relative strength momentum into scores strictly from 0 to 100.
    """
    def __init__(self):
        self.currencies = ["USD", "EUR", "GBP", "AUD", "NZD", "CAD", "CHF", "JPY"]
        
    def calculate_strength(self, cross_rates_dataframe: pd.DataFrame) -> dict:
        """
        Calculates normalized currency strength scores ranging from 0 to 100.
        Expects a DataFrame containing current pricing and reference moving averages
        for the major cross pairs.
        
        Using a pairwise scoring grid where we compare each currency against the other 7.
        For each pair (e.g. EURUSD), we measure how far the price is relative to its
        moving average (or momentum) to determine who is stronger.
        """
        # Initialization grid
        grid = {c: [] for c in self.currencies}
        
        # We fill peer comparisons. E.g. base currency vs quote currency
        # If the cross rate is above its SMA, base currency is stronger (+1) and quote is weaker (0), etc.
        # To make it momentum-focused, we look at the percentage distance of current rate to its 20 EMA.
        for base in self.currencies:
            for quote in self.currencies:
                if base == quote:
                    continue
                
                # Check for pair in dataframe (either base/quote or quote/base)
                pair1 = f"{base}{quote}"
                pair2 = f"{quote}{base}"
                
                if pair1 in cross_rates_dataframe.columns:
                    series = cross_rates_dataframe[pair1]
                    rate = series.iloc[-1]
                    ema = series.ewm(span=20, adjust=False).mean().iloc[-1] if len(series) >= 20 else series.mean()
                    distance = (rate - ema) / ema if ema > 0 else 0
                    grid[base].append(distance)
                    grid[quote].append(-distance)
                elif pair2 in cross_rates_dataframe.columns:
                    series = cross_rates_dataframe[pair2]
                    rate = series.iloc[-1]
                    ema = series.ewm(span=20, adjust=False).mean().iloc[-1] if len(series) >= 20 else series.mean()
                    distance = (rate - ema) / ema if ema > 0 else 0
                    grid[quote].append(distance)
                    grid[base].append(-distance)
                else:
                    # No active pair cross found, neutral default
                    grid[base].append(0.0)
                    grid[quote].append(0.0)

        # Aggregate and normalize scores strictly between 0 and 100
        raw_scores = {}
        for c in self.currencies:
            # Average relative distance
            raw_scores[c] = np.mean(grid[c]) if grid[c] else 0.0
            
        # Min-max normalize raw average scores strictly to 0-100 range
        min_raw = min(raw_scores.values())
        max_raw = max(raw_scores.values())
        range_raw = max_raw - min_raw
        
        strength_scores = {}
        for c, raw in raw_scores.items():
            if range_raw > 0:
                strength_scores[c] = round(((raw - min_raw) / range_raw) * 100.0, 2)
            else:
                strength_scores[c] = 50.0  # Default neutral
                
        return strength_scores

    def generate_tradable_pairs(self, strength_scores: dict) -> list[dict]:
        """
        Applies absolute trend filters:
        - Strong currency: Strength Score >= 60.0 (Green indicators)
        - Weak currency: Strength Score <= 40.0 (Red indicators)
        
        Returns a collection of eligible tradable currency pairs of matching Strong
        against Weak currencies, while explicitly skipping any neutral pairs.
        """
        strong_currencies = [c for c, score in strength_scores.items() if score >= 60.0]
        weak_currencies = [c for c, score in strength_scores.items() if score <= 40.0]
        
        tradable_pairs = []
        for strong in strong_currencies:
            for weak in weak_currencies:
                pair_name = f"{strong}{weak}"
                tradable_pairs.append({
                    "pair": pair_name,
                    "direction": "LONG",
                    "base": strong,
                    "quote": weak,
                    "base_strength": strength_scores[strong],
                    "quote_strength": strength_scores[weak]
                })
                
                # Inverse combination
                inverse_pair = f"{weak}{strong}"
                tradable_pairs.append({
                    "pair": inverse_pair,
                    "direction": "SHORT",
                    "base": weak,
                    "quote": strong,
                    "base_strength": strength_scores[weak],
                    "quote_strength": strength_scores[strong]
                })
                
        return tradable_pairs


# =====================================================================
# 2. THE STRUCTURAL TREND MODULE (BACKTRADER COMPATIBLE)
# =====================================================================

class AdamKhooBFS(bt.Strategy):
    """
    Enforces Adam Khoo's rigid Bull Flag Surfing (BFS) Strategy guidelines:
    - EMA Trend Filter validation: Price must be in a major structural uptrend,
      defined exactly as Close > EMA(6) > EMA(18) > EMA(50).
    - Checks for pullback: at least 3 consecutive candlesticks with lower highs.
    - Precise entry: buys on breaking high of the first higher high candle.
    - Risk allocation: exactly 1.0% cash risk per order with a local low SL
      and strict 1:2 R:R bracket target.
    """
    params = (
        ('risk_pct', 1.0),            # Restricts trade size to exactly 1% account cash
        ('ema_fast', 6),              # Fast EMA period
        ('ema_med', 18),              # Medium EMA period
        ('ema_slow', 50),             # Slow Trend filter EMA
    )

    def log(self, txt, dt=None):
        """Standardized strategy output log framework."""
        dt = dt or self.datas[0].datetime.date(0)
        print(f"[{dt.isoformat()}] {txt}")

    def __init__(self):
        # 1. THREE EXPONENTIAL MOVING AVERAGES (EMAs) DEFINITION
        self.ema6 = bt.indicators.EMA(self.data.close, period=self.p.ema_fast)
        self.ema18 = bt.indicators.EMA(self.data.close, period=self.p.ema_med)
        self.ema50 = bt.indicators.EMA(self.data.close, period=self.p.ema_slow)
        
        # State Tracking Variables for Bull Flag pattern validation
        self.pullback_active = False
        self.pullback_candle_highs = []
        self.pullback_candle_lows = []
        self.reversal_candle_idx = -1
        self.trigger_high = None
        self.active_order = None
        self.bracket_orders = []

    def notify_order(self, order):
        """Safe status auditing and tracking of bracket states."""
        if order.status in [order.Submitted, order.Accepted]:
            return

        if order.status in [order.Completed]:
            if order.isbuy():
                self.log(f"LONG ENTRY COMPLETED: Executed at ${order.executed.price:.2f}, Size: {order.executed.size}")
            else:
                self.log(f"EXIT COMPLETED: Executed at ${order.executed.price:.2f}")
            self.active_order = None
        elif order.status in [order.Canceled, order.Margin, order.Rejected]:
            self.log(f"ORDER REJECTED/CANCELLED: status status_code={order.status}")
            self.active_order = None

    def next(self):
        # Do not allow new entry evaluations if we already have an open position or active order
        if self.position or self.active_order:
            return

        # =====================================================================
        # 2. ENFORCING STRUCTURAL TREND VALIDATION
        # =====================================================================
        # Only allow entries if Current Bar Close > EMA(6) > EMA(18) > EMA(50)
        trend_is_bullish = (
            self.data.close[0] > self.ema6[0] and
            self.ema6[0] > self.ema18[0] and
            self.ema18[0] > self.ema50[0]
        )

        # =====================================================================
        # 3. THE BULL FLAG PATTERN TRIGGER
        # =====================================================================
        # A pullback ("breathing in") requires at least 3 consecutive bars making lower highs
        # high[0] < high[-1] < high[-2] < high[-3] represents three lower highs in a row.
        is_pulling_back = (
            self.data.high[0] < self.data.high[-1] and
            self.data.high[-1] < self.data.high[-2] and
            self.data.high[-2] < self.data.high[-3]
        )

        if trend_is_bullish and is_pulling_back:
            if not self.pullback_active:
                self.pullback_active = True
                self.pullback_candle_highs = [self.data.high[-3], self.data.high[-2], self.data.high[-1], self.data.high[0]]
                self.pullback_candle_lows = [self.data.low[-3], self.data.low[-2], self.data.low[-1], self.data.low[0]]
            else:
                self.pullback_candle_highs.append(self.data.high[0])
                self.pullback_candle_lows.append(self.data.low[0])
            
            # Reset reversal marker
            self.trigger_high = None
            return

        # Once a pullback is active, we look for the first bar to print a higher high
        if self.pullback_active:
            # Check for subsequent higher high than previous bar (first counter-trend break)
            if self.data.high[0] > self.data.high[-1]:
                # We save the high of this first reversal candle as the trigger point
                self.trigger_high = self.data.high[0]
                
                # Automatically place the Stop Loss at local structural low of flag pullback
                # which is the absolute minimum low during the active pullback phase
                local_pullback_low = min(self.pullback_candle_lows)
                
                # Safety margin below the local structural low
                stop_loss_price = local_pullback_low - 0.02
                entry_price_target = self.trigger_high + 0.01  # Buy Stop slightly above trigger high
                
                # =====================================================================
                # 4. THE RISK ENGINE & BRACKET ORDER ORCHESTRATION
                # =====================================================================
                # Cash allocation strictly limited to exactly 1.0% of the cash portfolio value
                portfolio_cash = self.broker.get_cash()
                risk_cash_limit = portfolio_cash * (self.p.risk_pct / 100.0)
                
                # Position Sizing Calculation
                risk_per_share = entry_price_target - stop_loss_price
                if risk_per_share <= 0:
                    # Reset pullback pattern if numeric invalid state occurs to prevent division by zero
                    self.pullback_active = False
                    return
                
                exact_shares = int(risk_cash_limit / risk_per_share)
                
                if exact_shares > 0:
                    # Strict unbendable 1:2 Risk-to-Reward Ratio Take Profit
                    take_profit_price = entry_price_target + (risk_per_share * 2.0)
                    
                    self.log("BULL FLAG SURFING ALERT: Bull Flag Pullback Confirmed.")
                    self.log(f"  --> Consec Pullback Bars: {len(self.pullback_candle_highs)}")
                    self.log(f"  --> Local SL Low: ${local_pullback_low:.2f} | Entry Stop Target: ${entry_price_target:.2f}")
                    self.log(f"  --> Sizing: Buying {exact_shares} units (Risk: ${risk_cash_limit:.2f})")
                    self.log(f"  --> Bracket Limits: Stop Loss at ${stop_loss_price:.2f} | Take Profit at ${take_profit_price:.2f}")
                    
                    # Deploys entries as unified bracket orders (Entry Buy Stop + SL + TP exit)
                    self.bracket_orders = self.buy_bracket(
                        price=entry_price_target,          # Buy Stop Trigger Level
                        limitprice=take_profit_price,      # Take Profit Level (2R)
                        stopprice=stop_loss_price,         # Stop Loss Level (1R below)
                        size=exact_shares
                    )
                    self.active_order = self.bracket_orders[0]
                
                # Reset pullback tracker for subsequent patterns
                self.pullback_active = False
                self.pullback_candle_highs = []
                self.pullback_candle_lows = []


# =====================================================================
# 5. ENGINE ORCHESTRATOR EXECUTION
# =====================================================================

class DummyDataGrid(bt.DataBase):
    """Generates synthetic trend/pullback price movements to execute the backtest."""
    def __init__(self, **kwargs):
        super(DummyDataGrid, self).__init__()
        self.p.timeframe = bt.TimeFrame.Minutes
        
        # Generate 150 bars representing a beautiful structural uptrend,
        # a neat 4-bar pullback (lower highs), and subsequent breakouts.
        np.random.seed(42)
        base = 100.0
        self.data_history = []
        
        for idx in range(150):
            # Normal structural trend: drift upwards gently
            if idx < 40:
                base += np.random.uniform(0.1, 0.5)
            # Pullback flag phase: 4 bars of clear consecutive lower highs!
            elif idx >= 40 and idx <= 43:
                base -= np.random.uniform(0.2, 0.4)
            # Breakout and continuing trend
            else:
                base += np.random.uniform(0.1, 0.6)
                
            noise = np.random.uniform(-0.1, 0.1)
            high = base + np.random.uniform(0.1, 0.3)
            low = base - np.random.uniform(0.1, 0.3)
            open_p = base + np.random.uniform(-0.15, 0.15)
            close_p = base + noise
            
            # Explicitly force the lower highs for flag index 40 to 43
            if idx == 40:
                high = 115.0; low = 113.8; open_p = 114.8; close_p = 114.2
            elif idx == 41:
                high = 114.5; low = 113.2; open_p = 114.1; close_p = 113.6  # lower high, lower low
            elif idx == 42:
                high = 114.0; low = 112.5; open_p = 113.5; close_p = 112.9  # lower high, lower low
            elif idx == 43:
                high = 113.4; low = 112.0; open_p = 112.8; close_p = 112.2  # lower high, lower low
            # Trigger breakout bar at 44
            elif idx == 44:
                high = 114.8; low = 112.6; open_p = 112.3; close_p = 114.5  # higher high, breaks above bar 43 high
                
            self.data_history.append((idx, open_p, high, low, close_p))
            
        self.idx_pos = 0

    def start(self):
        self.idx_pos = 0

    def stop(self):
        pass

    def _load(self):
        if self.idx_pos >= len(self.data_history):
            return False
            
        idx, o, h, l, c = self.data_history[self.idx_pos]
        self.lines.datetime[0] = bt.date2num(pd.Timestamp("2026-06-22") + pd.Timedelta(minutes=idx))
        self.lines.open[0] = o
        self.lines.high[0] = h
        self.lines.low[0] = l
        self.lines.close[0] = c
        self.lines.volume[0] = 50000.0
        self.lines.openinterest[0] = 0.0
        
        self.idx_pos += 1
        return True


if __name__ == '__main__':
    print("==========================================================")
    print("      Adam Khoo Bull Flag Surfing (BFS) Backtester")
    print("==========================================================")
    
    # 1. Execute Strength Meter check first
    print("\n--- [MODULE 1] CURRENCY STRENGTH METER CALCULATION ---")
    csm = CurrencyStrengthMeter()
    
    # Create an artificial rates matrix for the 8 major currencies (USD, EUR, GBP, AUD, NZD, CAD, CHF, JPY)
    # We will pretend that USD is extremely strong and JPY is weak.
    columns_list = []
    fake_rates = {}
    for base_c in csm.currencies:
        for quote_c in csm.currencies:
            if base_c == quote_c:
                continue
            pair = f"{base_c}{quote_c}"
            # USD is bulling, JPY is selling off
            if base_c == "USD" and quote_c == "JPY":
                # Upwards trend
                fake_rates[pair] = np.linspace(140.0, 155.0, 50)
            elif base_c == "EUR" and quote_c == "JPY":
                # Gaining but not as fast
                fake_rates[pair] = np.linspace(150.0, 153.0, 50)
            elif base_c == "USD" and quote_c == "CHF":
                # USD strength
                fake_rates[pair] = np.linspace(0.85, 0.92, 50)
            else:
                fake_rates[pair] = np.linspace(1.0, 1.0, 50)
                
    rates_df = pd.DataFrame(fake_rates)
    scores = csm.calculate_strength(rates_df)
    
    print("Relative strength scores:")
    for currency, score in scores.items():
        color = "GREEN (Strong)" if score >= 60.0 else ("RED (Weak)" if score <= 40.0 else "GRAY (Neutral)")
        print(f"  {currency}: {score} - Status: {color}")
        
    pairs = csm.generate_tradable_pairs(scores)
    print(f"\nGenerated {len(pairs)} Tradable Strong-vs-Weak Pairs:")
    for item in pairs[:5]:
        print(f"  - Pair: {item['pair']} | Direction: {item['direction']} | Momentum Match: {item['base_strength']} vs {item['quote_strength']}")
        
    # 2. Run Backtest
    print("\n--- [MODULE 2,3,4,5] CEREBRO STRATEGY BACKTESTING ---")
    cerebro = bt.Cerebro()
    
    # Set starting balance to 10,000 USD
    initial_cash = 10000.0
    cerebro.broker.setcash(initial_cash)
    
    # Add dummy dataset
    fake_asset_feed = DummyDataGrid()
    cerebro.adddata(fake_asset_feed, name="BFS_Asset")
    
    # Add strategy
    cerebro.addstrategy(AdamKhooBFS, risk_pct=1.0)
    
    # Set commission to standard retail format
    cerebro.broker.setcommission(commission=0.001)
    
    # Output starting metrics
    starting_portfolio_value = cerebro.broker.get_value()
    print(f"Starting Broker Cash: ${starting_portfolio_value:,.2f}")
    
    # Perform Backtest
    print("\nExecuting backtest event loop...")
    cerebro.run()
    
    # Output final metrics
    final_portfolio_value = cerebro.broker.get_value()
    pnl = final_portfolio_value - starting_portfolio_value
    pnl_pct = (pnl / starting_portfolio_value) * 100.0
    
    print("\n==========================================================")
    print("              BACKTEST PERFORMANCE SUMMARY")
    print("==========================================================")
    print(f"Starting Account Balance: ${starting_portfolio_value:,.2f}")
    print(f"Final Account Balance:    ${final_portfolio_value:,.2f}")
    print(f"Net Strategy Profit/Loss: ${pnl:+,.2f} ({pnl_pct:+.2f}%)")
    print("==========================================================")
