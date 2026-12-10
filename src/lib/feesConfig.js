// ─────────────────────────────────────────────────────────────
// Buy / sell fees
//
// Source: Terms of Service (fees). Values to be confirmed by the CFO.
// • Commission: a percentage of the trade value, on every buy and sell.
// • Conversion fee: a percentage of the amount converted, on conversions and
//   stablecoin legs (a trade with USDT or USDC on either side).
// • The dealing margin is already included in the client price, so it is
//   not shown as a separate fee.
// ─────────────────────────────────────────────────────────────
import { wround, wfloor, WRATES } from './index.js';

export const FEES_CONFIG = {
  trade_commission_pct: 0.15,
  conversion_fee_pct: 0.15,
};

const STABLECOINS = ['USDT', 'USDC'];
export const hasConversionLeg = (from, to) => STABLECOINS.includes(from) || STABLECOINS.includes(to);

// Fees in the pay asset, and what is received after they are deducted
// (rounded down to the receive asset's precision).
export function tradeQuote(from, to, amt) {
  const commission = wround(amt * FEES_CONFIG.trade_commission_pct / 100, from);
  const conversion = hasConversionLeg(from, to) ? wround(amt * FEES_CONFIG.conversion_fee_pct / 100, from) : 0;
  const net = Math.max(0, amt - commission - conversion);
  const out = (WRATES[from] && WRATES[to]) ? wfloor(net * WRATES[from] / WRATES[to], to) : 0;
  return { commission, conversion, hasConversion: hasConversionLeg(from, to), total: amt, out };
}

// "0.15" → "0.15%" (EN) / "%0,15" (TR)
export const pctLabel = (v, lang) => lang === 'tr' ? `%${String(v).replace('.', ',')}` : `${v}%`;
