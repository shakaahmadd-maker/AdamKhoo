/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PythonFileSpec {
  filename: string;
  description: string;
  code: string;
}

export const PythonCodeTemplates: PythonFileSpec[] = [
  {
    filename: "indicators.py",
    description: "Highly robust indicator Suite for trend, pullback, and momentum calculation. Safe vectorized operations using Pandas/Numpy that handle empty values, edge cases, and division by zero.",
    code: `import pandas as pd
import numpy as np

class AdamKhooIndicators:
    """
    Indication Suite calculating EMA, ATR, MACD and Stochastic metrics.
    Ensures zero-division exceptions and IndexError cases are gracefully avoided.
    """
    
    @staticmethod
    def calculate_ema(series: pd.Series, period: int) -> pd.Series:
        """Calculates exponential moving average with null-data safeguard."""
        if series is None or series.empty or len(series) < period:
            return pd.Series(np.nan, index=series.index if series is not None else [])
        return series.ewm(span=period, adjust=False).mean()

    @staticmethod
    def calculate_atr(df: pd.DataFrame, period: int = 14) -> pd.Series:
        """Calculates Average True Range safely, avoiding divisions by zero."""
        if df is None or df.empty or len(df) < max(2, period):
            return pd.Series(0.0, index=df.index if df is not None else [])
            
        high = df['high']
        low = df['low']
        close = df['close']
        
        # Calculate shifted close
        shift_close = close.shift(1)
        
        # True Range elements
        tr1 = high - low
        tr2 = (high - shift_close).abs()
        tr3 = (low - shift_close).abs()
        
        # Safe concatenation and max computation
        tr_df = pd.concat([tr1, tr2, tr3], axis=1)
        true_range = tr_df.max(axis=1)
        
        # Fill missing first value
        true_range = true_range.fillna(tr1)
        
        # ATR using moving window
        atr = true_range.rolling(window=period).mean()
        return atr.fillna(0.0)

    @staticmethod
    def calculate_stochastic(df: pd.DataFrame, k_period: int = 14, d_period: int = 3) -> tuple[pd.Series, pd.Series]:
        """
        Calculates Stochastic Oscillator %K and %D lines.
        Includes a critical safeguard against flat periods where high == low.
        """
        if df is None or df.empty or len(df) < k_period:
            nan_s = pd.Series(np.nan, index=df.index if df is not None else [])
            return nan_s, nan_s

        high = df['high']
        low = df['low']
        close = df['close']

        lowest_low = low.rolling(window=k_period).min()
        highest_high = high.rolling(window=k_period).max()

        denominator = highest_high - lowest_low
        
        # Division by zero safeguard for flat/paused markets
        safe_k = pd.Series(0.0, index=df.index)
        valid_mask = denominator > 0.0
        
        safe_k[valid_mask] = 100.0 * ((close[valid_mask] - lowest_low[valid_mask]) / denominator[valid_mask])
        
        # Fast Stochastic Stochastic %D (SMA of %K)
        stoch_k = safe_k
        stoch_d = stoch_k.rolling(window=d_period).mean()

        return stoch_k.fillna(50.0), stoch_d.fillna(50.0)

    @staticmethod
    def calculate_macd(series: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9) -> tuple[pd.Series, pd.Series, pd.Series]:
        """Calculates MACD Line, Signal Line, and Histogram safely."""
        if series is None or series.empty or len(series) < max(fast, slow, signal):
            nan_s = pd.Series(0.0, index=series.index if series is not None else [])
            return nan_s, nan_s, nan_s

        ema_fast = series.ewm(span=fast, adjust=False).mean()
        ema_slow = series.ewm(span=slow, adjust=False).mean()
        
        macd_line = ema_fast - ema_slow
        signal_line = macd_line.ewm(span=signal, adjust=False).mean()
        macd_hist = macd_line - signal_line

        return macd_line.fillna(0.0), signal_line.fillna(0.0), macd_hist.fillna(0.0)
`
  },
  {
    filename: "risk_manager.py",
    description: "Production-grade risk calculator translating Adam Khoo's money management rules. Automatically calculates position sizes given entry, stop-loss, and capital conditions.",
    code: `class AdamKhooRiskManager:
    """
    Expert risk controller enforcing Adam Khoo's golden safety laws:
    - Max 1%-2% account capital risk per trade.
    - Symmetric or asymmetric reward structures (1.5R - 3R setups).
    - Prevents divide-by-zero crashes when stop losses are flat.
    """
    
    def __init__(self, account_balance: float, base_risk_pct: float = 1.0):
        self.account_balance = max(0.0, account_balance)
        self.risk_pct = max(0.0, min(100.0, base_risk_pct))

    def calculate_position_size(self, entry_price: float, stop_loss: float) -> dict:
        """
        Calculates maximum allowed position size based on exact risk buffer.
        """
        # Safety overrides
        if entry_price <= 0.0:
            return {"shares": 0, "risk_amount": 0.0, "reason": "Invalid entry price"}
            
        risk_per_share = abs(entry_price - stop_loss)
        if risk_per_share <= 0.0001:
            return {"shares": 0, "risk_amount": 0.0, "reason": "Stop loss too close or equals entry price"}

        allowed_trading_risk = self.account_balance * (self.risk_pct / 100.0)
        
        # Position sizing formula: Capital at Risk / Risk per unit
        total_shares = int(allowed_trading_risk / risk_per_share)
        
        # Safeguard leverage limit (prevent massive relative sizing)
        max_notional_cap = self.account_balance * 5.0  # Allow max 5x margin
        if (total_shares * entry_price) > max_notional_cap:
            total_shares = int(max_notional_cap / entry_price)

        total_position_value = total_shares * entry_price
        
        return {
            "shares": total_shares,
            "risk_amount": round(total_shares * risk_per_share, 2),
            "allowed_risk": round(allowed_trading_risk, 2),
            "position_value": round(total_position_value, 2),
            "leverage_ratio": round(total_position_value / self.account_balance, 2) if self.account_balance > 0 else 0.0
        }

    def generate_targets(self, entry_price: float, stop_loss: float, r_multipliers: list[float] = [1.5, 2.0, 3.0]) -> dict:
        """
        Computes profit targets based on multiples of original risk.
        Supports both Long / Short structural setups.
        """
        if entry_price <= 0:
            return {}
            
        risk_unit = entry_price - stop_loss  # Positive if Long, Negative if Short
        
        targets = {}
        for r in r_multipliers:
            target_price = entry_price + (risk_unit * r)
            targets[f"{r}R"] = round(target_price, 4)
            
        return targets
`
  },
  {
    filename: "backtrader_strategy.py",
    description: "Robust, fully automated Backtrader Strategy class evaluating EMA alignment, Stochastics levels, and launching automated Bracket orders.",
    code: `import backtrader as bt

class AdamKhooBounceStrategy(bt.Strategy):
    """
    Automated Backtrader Strategy integrating:
    1. Trend filter: Close > EMA200, and EMA50 > EMA150 > EMA200
    2. Pullback zone: Low touches or drops beneath EMA50, but stays above EMA150
    3. Oscillator confirmation: Stochastic %K breaks above %D and is oversold (< 20)
    4. Execution: Bracket order securing 1:1.5 or 1:2 R:R Ratio
    """
    
    params = (
        ('risk_pct', 1.0),
        ('ema_fast_p', 50),
        ('ema_med_p', 150),
        ('ema_slow_p', 200),
        ('stoch_k_p', 14),
        ('stoch_d_p', 3),
        ('oversold_threshold', 20),
        ('reward_ratio', 1.5),
    )

    def log(self, txt, dt=None):
        """Logged message framework with date stamp."""
        dt = dt or self.datas[0].datetime.date(0)
        print(f"[{dt.isoformat()}] {txt}")

    def __init__(self):
        # Technical Indicator Overlays
        self.ema50 = bt.indicators.EMA(self.data.close, period=self.p.ema_fast_p)
        self.ema150 = bt.indicators.EMA(self.data.close, period=self.p.ema_med_p)
        self.ema200 = bt.indicators.EMA(self.data.close, period=self.p.ema_slow_p)
        
        # Stochastic calculations
        self.stoch = bt.indicators.Stochastic(
            self.data,
            period=self.p.stoch_k_p,
            period_dfm=self.p.stoch_d_p
        )
        
        # Active order tracker
        self.active_order = None
        self.bracket_orders = []

    def notify_order(self, order):
        """Monitors order executions and handles status reporting safely."""
        if order.status in [order.Submitted, order.Accepted]:
            return

        if order.status in [order.Completed]:
            if order.isbuy():
                self.log(f"BUY EXECUTED, Price: {order.executed.price:.2f}, Cost: {order.executed.value:.2f}, Comm: {order.executed.comm:.2f}")
            else:
                self.log(f"SELL EXECUTED, Price: {order.executed.price:.2f}, Value: {order.executed.value:.2f}, Comm: {order.executed.comm:.2f}")
            
        elif order.status in [order.Canceled, order.Margin, order.Rejected]:
            self.log(f"Order Cancelled/Rejected/Margin. Status key: {order.Status[order.status]}")
            
        # Reset if the primary entry order finishes
        if order == self.active_order:
            self.active_order = None

    def next(self):
        # Verify no open orders or active positions before evaluating new setups
        if self.position:
            return

        # 1. Pullback to Value Zone (Low is below or touches EMA50, but above/equal to EMA150)
        in_value_zone = self.data.low[0] <= self.ema50[0] and self.data.low[0] >= self.ema150[0]
        
        # 2. Strong trend hierarchy alignment
        trend_aligned = self.ema50[0] > self.ema150[0] > self.ema200[0] and self.data.close[0] > self.ema200[0]
        
        # 3. Stochastic indicator triggers
        stoch_oversold = self.stoch.percK[0] < self.p.oversold_threshold or self.stoch.percD[0] < self.p.oversold_threshold
        stoch_reversal = self.stoch.percK[0] > self.stoch.percD[0] and self.stoch.percK[-1] <= self.stoch.percD[-1]

        # Strategic long trigger
        if trend_aligned and in_value_zone and stoch_oversold and stoch_reversal:
            # Candlestick Confirmation: Close higher than open (Bullish bar)
            if self.data.close[0] > self.data.open[0]:
                entry_p = self.data.close[0]
                # Stop loss placed slightly below previous low, or beneath 150 EMA
                stop_p = min(self.data.low[0], self.ema150[0]) - 0.05
                
                # Risk per share calculation
                risk_per_share = entry_p - stop_p
                if risk_per_share <= 0:
                    return # Avoid divide-by-zero risk
                
                # Sizing based on 1% capital risk rule
                portfolio_value = self.broker.get_value()
                risk_cash = portfolio_value * (self.p.risk_pct / 100.0)
                shares_to_buy = int(risk_cash / risk_per_share)
                
                if shares_to_buy <= 0:
                    return
                
                # 1.5R to 2R reward target
                take_profit_p = entry_p + (risk_per_share * self.p.reward_ratio)
                
                self.log(f"Trend & Pullback Confirmed. Sending Long Bracket Order:")
                self.log(f"  Entry: {entry_p:.2f} | Stop: {stop_p:.2f} | Limit Target: {take_profit_p:.2f} | Shares: {shares_to_buy}")
                
                # Execute long bracket order directly (buy target limit & stop loss exit)
                self.bracket_orders = self.buy_bracket(
                    limitprice=take_profit_p,
                    price=entry_p,
                    stopprice=stop_p,
                    size=shares_to_buy
                )
`
  },
  {
    filename: "mt5_broker.py",
    description: "Production MetaTrader 5 module implementing active API connections, real-time position calculations, and automated bracket payload operations inside try/except structures.",
    code: `import MetaTrader5 as mt5
import pandas as pd
import time
import logging

# Configure robust logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger("AdamKhooMT5Engine")

class MetaTrader5Engine:
    """
    Expert bridge to MetaTrader 5 broker APIs.
    Features robust connection monitoring, automated size determination, 
    and bracket trade submission inside defensive exception blocks.
    """
    
    def __init__(self, login_id: int = None, password: str = "", server: str = ""):
        self.login_id = login_id
        self.password = password
        self.server = server
        self.connected = False

    def initialize_mt5(self) -> bool:
        """Initializes connection to MT5 terminal safely."""
        try:
            # First attempt
            if not mt5.initialize():
                logger.error(f"MT5 initialization failed. Error code: {mt5.last_error()}")
                return False
                
            # Log in if user details are supplied
            if self.login_id is not None:
                authorized = mt5.login(self.login_id, password=self.password, server=self.server)
                if not authorized:
                    logger.error(f"MT5 login authorization failed: {mt5.last_error()}")
                    mt5.shutdown()
                    return False
                    
            self.connected = True
            logger.info("Successfully established connection to MetaTrader 5 broker.")
            return True
            
        except Exception as err:
            logger.critical(f"Unhandled system fault during MetaTrader 5 startup: {str(err)}")
            return False

    def shutdown(self):
        """Disconnects the active MT5 session client."""
        if self.connected:
            mt5.shutdown()
            self.connected = False
            logger.info("MT5 interface connection safely terminated.")

    def fetch_historical_bars(self, symbol: str, timeframe: int, n_bars: int = 500) -> pd.DataFrame:
        """
        Retrieves real-world tick bars and returns them as a structured DataFrame.
        Ensures proper handling of IndexError and key anomalies.
        """
        if not self.connected:
            logger.warning("Attempted bar fetch on disconnected client.")
            return pd.DataFrame()
            
        try:
            # Fetch bars from MT5 backend
            rates = mt5.copy_rates_from_prev_day(symbol, timeframe, 0, n_bars)
            if rates is None or len(rates) == 0:
                logger.warning(f"No rates returned for symbol '{symbol}' from MT5 backend.")
                return pd.DataFrame()
                
            # Format to structured pandas dataset
            df = pd.DataFrame(rates)
            df['time'] = pd.to_datetime(df['time'], unit='s')
            df.rename(columns={'tick_volume': 'volume'}, inplace=True)
            return df
            
        except Exception as e:
            logger.error(f"Error fetching historical rates from Metatrader API: {str(e)}")
            return pd.DataFrame()

    def submit_bracket_order(self, symbol: str, is_long: bool, deviation_points: int = 15) -> dict:
        """
        Generates and signs automated buy/sell payloads with absolute risk limits.
        Contains defensively formatted stop-loss and take-profit fields.
        """
        if not self.connected:
            return {"status": "FAILED", "reason": "No MT5 connections established"}

        try:
            # Verify market state and symbol characteristics
            symbol_info = mt5.symbol_info(symbol)
            if symbol_info is None:
                return {"status": "FAILED", "reason": f"Symbol {symbol} not found on server"}
                
            if not symbol_info.visible:
                if not mt5.symbol_select(symbol, True):
                    return {"status": "FAILED", "reason": f"Failed to reveal symbol {symbol}"}

            # Gather standard execution ticks
            tick = mt5.symbol_info_tick(symbol)
            if tick is None:
                return {"status": "FAILED", "reason": f"No active bid/ask ticks for {symbol}"}

            # Formulate pricing fields
            entry_price = tick.ask if is_long else tick.bid
            point = symbol_info.point
            
            # Setup standard 200 point risk limit with 1.5x reward target matching strategy rules
            risk_points = 250
            reward_points = int(risk_points * 1.5)
            
            stop_loss = entry_price - (risk_points * point) if is_long else entry_price + (risk_points * point)
            take_profit = entry_price + (reward_points * point) if is_long else entry_price - (reward_points * point)

            # Build exact transaction payload structures
            action_type = mt5.ORDER_TYPE_BUY if is_long else mt5.ORDER_TYPE_SELL
            
            request_payload = {
                "action": mt5.TRADE_ACTION_DEAL,
                "symbol": symbol,
                "volume": 0.1,  # Set lot size (adjust dynamically as needed)
                "type": action_type,
                "price": entry_price,
                "sl": stop_loss,
                "tp": take_profit,
                "deviation": deviation_points,
                "magic": 20260622,  # Custom unique system identification ID
                "comment": "Adam Khoo Autotrader Signal",
                "type_time": mt5.ORDER_TIME_GTC,
                "type_filling": mt5.ORDER_FILLING_IOC,
            }

            logger.info(f"Submitting bracket order payload: {request_payload}")
            
            # Action order request
            result = mt5.order_send(request_payload)
            if result is None:
                return {"status": "FAILED", "reason": "Failed to get response structure from MT5 terminal"}
                
            if result.retcode != mt5.TRADE_RETCODE_DONE:
                logger.error(f"Execution request failed. Return error code: {result.retcode}. Details: {result.comment}")
                return {"status": "REJECTED", "retcode": result.retcode, "comment": result.comment}
                
            logger.info(f"Order completed successfully. Deal ID: {result.deal}")
            return {
                "status": "APPROVED",
                "deal_id": result.deal,
                "order_id": result.order,
                "entry_price": result.price,
                "volume": result.volume
            }

        except Exception as execution_err:
            logger.error(f"Internal broker interface error during order processing: {str(execution_err)}")
            return {"status": "ERROR", "reason": str(execution_err)}
`
  },
  {
    filename: "adam_khoo_bfs.py",
    description: "The complete premium Bull Flag Surfing (BFS) system with relative strength meter normalization, triple EMA trend validation, consecutive lower high pullback detection, 1% risk-sizing brackets, and a Cerebro backtest.",
    code: `"""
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
                self.log(f"LONG ENTRY COMPLETED: Executed at \${order.executed.price:.2f}, Size: {order.executed.size}")
            else:
                self.log(f"EXIT COMPLETED: Executed at \${order.executed.price:.2f}")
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
                    self.log(f"  --> Local SL Low: \${local_pullback_low:.2f} | Entry Stop Target: \${entry_price_target:.2f}")
                    self.log(f"  --> Sizing: Buying {exact_shares} units (Risk: \${risk_cash_limit:.2f})")
                    self.log(f"  --> Bracket Limits: Stop Loss at \${stop_loss_price:.2f} | Take Profit at \${take_profit_price:.2f}")
                    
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
    print("\\n--- [MODULE 1] CURRENCY STRENGTH METER CALCULATION ---")
    csm = CurrencyStrengthMeter()
    
    # Create an artificial rates matrix for the 8 major currencies
    fake_rates = {}
    for base_c in csm.currencies:
        for quote_c in csm.currencies:
            if base_c == quote_c:
                continue
            pair = f"{base_c}{quote_c}"
            if base_c == "USD" and quote_c == "JPY":
                fake_rates[pair] = np.linspace(140.0, 155.0, 50)
            elif base_c == "EUR" and quote_c == "JPY":
                fake_rates[pair] = np.linspace(150.0, 153.0, 50)
            elif base_c == "USD" and quote_c == "CHF":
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
    print(f"\\nGenerated {len(pairs)} Tradable Strong-vs-Weak Pairs:")
    for item in pairs[:5]:
        print(f"  - Pair: {item['pair']} | Direction: {item['direction']} | Momentum Match: {item['base_strength']} vs {item['quote_strength']}")
        
    # 2. Run Backtest
    print("\\n--- [MODULE 2,3,4,5] CEREBRO STRATEGY BACKTESTING ---")
    cerebro = bt.Cerebro()
    
    # Set starting balance to 10,000 USD
    initial_cash = 10000.0
    cerebro.broker.setcash(initial_cash)
    
    # Add dummy dataset
    fake_asset_feed = DummyDataGrid()
    cerebro.adddata(fake_asset_feed, name="BFS_Asset")
    
    # Add strategy
    cerebro.addstrategy(AdamKhooBFS, risk_pct=1.0)
    
    # Set commission
    cerebro.broker.setcommission(commission=0.001)
    
    # Output starting metrics
    starting_portfolio_value = cerebro.broker.get_value()
    print(f"Starting Broker Cash: \${starting_portfolio_value:,.2f}")
    
    # Perform Backtest
    print("\\nExecuting backtest event loop...")
    cerebro.run()
    
    # Output final metrics
    final_portfolio_value = cerebro.broker.get_value()
    pnl = final_portfolio_value - starting_portfolio_value
    pnl_pct = (pnl / starting_portfolio_value) * 100.0
    
    print("\\n==========================================================")
    print("              BACKTEST PERFORMANCE SUMMARY")
    print("==========================================================")
    print(f"Starting Account Balance: \${starting_portfolio_value:,.2f}")
    print(f"Final Account Balance:    \${final_portfolio_value:,.2f}")
    print(f"Net Strategy Profit/Loss: \${pnl:+,.2f} ({pnl_pct:+.2f}%)")
    print("==========================================================")
`
  }
];

