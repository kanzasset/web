// ─── Fiat and withdrawal configuration ────────────────────────
// Source: Zand Bank integration brief (10 Dec 2026), section 6.
// Values marked PLACEHOLDER are open decisions. They are here only so the
// prototype can show the behaviour; replace them once the owner decides.
// Nothing in this file is confirmed by Zand Bank.

export const FIAT_CONFIG = {
  // "zand_va": each client pays into their own virtual account (VA) IBAN.
  // "legacy_reference": client pays into the company account quoting a
  // reference code (OMS 13.5, still the approved model).
  // Brief default is "legacy_reference" until the AGOLD team approves the
  // change; the prototype defaults to "zand_va" so the new screens can be
  // reviewed. Decided by: AGOLD team.
  fiat_rail: 'zand_va',

  // Fiat currencies offered on deposit, withdrawal and bank-account screens.
  // USD and EUR appear only when added here. UNVERIFIED: whether USD/EUR
  // client money accounts can be opened at Zand and whether they pay out by
  // SWIFT. Decided by: AGOLD team, CFO, Zand confirmation.
  enabled_fiat_currencies: ['AED', 'USD', 'EUR'],

  // Waiting period after an approved bank account (or a change) before it
  // can be used. PLACEHOLDER (TBD, Back-Office open decision 36).
  // Set to null to show "a waiting period" with no number.
  // Decided by: CO/MLRO, CFO.
  bank_account_cooling_off_hours: 24,

  // Fiat withdrawals above this amount (per withdrawal, in the withdrawal
  // currency) wait for Authorised Person approval. PLACEHOLDER (TBD).
  // Set to null to switch the approval notice off. Decided by: CFO, CO/MLRO.
  fiat_withdrawal_approval_threshold: { AED: 50000, USD: 15000, EUR: 15000 },

  // Daily withdrawal limits in AED per client limit tier (OMS 14B.1 working
  // values). PROVISIONAL: to be confirmed by the CFO and CO/MLRO. One limit
  // covers all crypto (virtual asset) withdrawals of the day, the other all
  // fiat withdrawals of the day. Shown in the asset being withdrawn, converted
  // with the app's sample rates.
  withdrawal_daily_limit_aed_by_tier: {
    retail_standard:  { va: 500000,  fiat: 1000000 },
    retail_high_risk: { va: 100000,  fiat: 200000 },
    qualified:        { va: 5000000, fiat: 10000000 },
  },

  // Limit tier of the sample client (not the verification tier shown in the app).
  client_limit_tier: 'retail_standard',

  // Waiting period before a newly added crypto withdrawal address can be used
  // (OMS 12.3(b)).
  crypto_address_cooling_off_hours: 24,

  // Fee per crypto withdrawal, in the asset withdrawn. null = not set: the app
  // shows "As per the fee schedule" and deducts nothing. Decided by: CFO.
  va_withdrawal_fee: { AGOLD: null, USDT: null, USDC: null },

  // Flat fee per fiat withdrawal, in the withdrawal currency. AED paid out on
  // a redemption carries no fee (OMS 12.8). Decided by: CFO.
  fiat_withdrawal_fee: 0,

  // Whether deposits returned by the bank (sender not whitelisted) are shown
  // to the client. Default: show nothing until decided. Decided by: CO/MLRO.
  show_reversed_deposits_to_client: false,
};

// SWIFT/BIC of Zand Bank. Shown on the deposit screen only when a currency
// other than AED is enabled (international transfers).
export const ZAND_BANK_NAME = 'Zand Bank PJSC';
export const ZAND_SWIFT_BIC = 'ZANDAEAA';

export const enabledFiat = () => FIAT_CONFIG.enabled_fiat_currencies;
export const showSwift = () => enabledFiat().some(c => c === 'USD' || c === 'EUR');
export const approvalThreshold = (ccy) => FIAT_CONFIG.fiat_withdrawal_approval_threshold?.[ccy] ?? null;
// Daily limit in AED for 'va' (crypto) or 'fiat' withdrawals of the sample client.
export const dailyLimitAed = (kind) => FIAT_CONFIG.withdrawal_daily_limit_aed_by_tier?.[FIAT_CONFIG.client_limit_tier]?.[kind] ?? 0;
export const vaWithdrawalFee = (asset) => FIAT_CONFIG.va_withdrawal_fee?.[asset] ?? null;
