// ─── Zand Bank mock (prototype only) ──────────────────────────
// Local sample data standing in for the backend. The real backend calls Zand
// server-side; the frontend never sees a Zand credential, token or signature.
// Nothing here makes a network call.
import { FIAT_CONFIG, enabledFiat } from './fiatConfig.js';

// ─── Client (sample) ──────────────────────────────────────────
export const CLIENT = {
  legalName: 'Ahmet Yılmaz',   // VA AccountName must be at least two words
  clientNo: 'KZ-100742',
};

// ─── Demo state (code only) ──────────────────────────────────
// Deposit-screen state and fiat rail override for testing. Not exposed in the
// client UI: change the defaults below in code to see another state.
// scenario: 'normal' | 'no_bank' | 'no_va' | 'va_blocked' | 'single_name'
// rail: null (use FIAT_CONFIG.fiat_rail) | 'zand_va' | 'legacy_reference'
export const DEMO_SCENARIOS = [
  { id: 'normal',      en: 'Normal',                tr: 'Normal' },
  { id: 'no_bank',     en: 'No approved bank account', tr: 'Onaylı banka hesabı yok' },
  { id: 'no_va',       en: 'Deposit account not ready', tr: 'Yatırma hesabı hazır değil' },
  { id: 'va_blocked',  en: 'Deposit account blocked',  tr: 'Yatırma hesabı bloke' },
  { id: 'single_name', en: 'Single-word legal name',   tr: 'Tek kelimelik yasal ad' },
];

const DEMO_KEY = 'kz-fiat-demo';
let _demo = { scenario: 'normal', rail: null };
// Drop any state saved by the earlier on-screen demo switch.
try { if (typeof localStorage !== 'undefined') localStorage.removeItem(DEMO_KEY); } catch { /* noop */ }

const _subs = new Set();
const _emit = () => _subs.forEach(fn => { try { fn(); } catch { /* noop */ } });
export const subscribeFiat = (fn) => { _subs.add(fn); return () => _subs.delete(fn); };
// Lets the other sample stores (crypto and delivery addresses) refresh the app.
export const notifyChange = () => _emit();

export const getDemoScenario = () => _demo.scenario;
export const setDemoScenario = (id) => { _demo = { ..._demo, scenario: id }; _emit(); };

// fiat_rail comes from config; the demo switch can override it for review.
export const getFiatRail = () => _demo.rail || FIAT_CONFIG.fiat_rail;
export const setFiatRailOverride = (rail) => { _demo = { ..._demo, rail }; _emit(); };

export const clientLegalName = () => _demo.scenario === 'single_name' ? 'Yılmaz' : CLIENT.legalName;
export const legalNameOk = () => clientLegalName().trim().split(/\s+/).length >= 2;

// ─── IBAN helpers ─────────────────────────────────────────────
export const compactIban = (s) => String(s || '').replace(/\s+/g, '').toUpperCase();
export const formatIban = (s) => compactIban(s).replace(/(.{4})/g, '$1 ').trim();
export const maskIban = (s) => { const c = compactIban(s); return c ? `${c.slice(0, 2)}•• •••• ${c.slice(-4)}` : '—'; };

// UAE IBAN: "AE" + 2 check digits + 3-digit bank code + 16-digit account
// = AE + 21 digits, 23 characters. Returns null when valid, else an error key.
export function validateUaeIban(input) {
  const s = compactIban(input);
  if (!s) return 'empty';
  if (!s.startsWith('AE')) return 'not_uae';
  if (!/^AE\d{21}$/.test(s)) return 'format';
  const rearranged = s.slice(4) + s.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, ch => String(ch.charCodeAt(0) - 55));
  let r = 0;
  for (const d of digits) r = (r * 10 + Number(d)) % 97;
  return r === 1 ? null : 'checksum';
}

// ─── Virtual accounts (one per client per currency) ──────────
// Mirrors POST /v2/accounts → { AccountId, IBAN }, statuses Active | Blocked | Closed.
const VAS = {
  AED: { accountId: 'VA-AED-100742', iban: 'AE950860000009876543210', currency: 'AED', status: 'Active' },
  USD: { accountId: 'VA-USD-100742', iban: 'AE120860000005501238842', currency: 'USD', status: 'Active' },
  EUR: { accountId: 'VA-EUR-100742', iban: 'AE920860000007744219036', currency: 'EUR', status: 'Active' },
};

// What the deposit screen should show for a currency:
// 'single_name' | 'no_va' | 'blocked' | 'no_bank' | 'ready'
export function getVirtualAccount(ccy) {
  if (_demo.scenario === 'no_va' || !legalNameOk()) return null;
  const va = VAS[ccy];
  if (!va) return null;
  return { ...va, accountName: clientLegalName(), status: _demo.scenario === 'va_blocked' ? 'Blocked' : va.status };
}

export function depositState(ccy) {
  if (!legalNameOk()) return 'single_name';
  const va = getVirtualAccount(ccy);
  if (!va) return 'no_va';
  if (va.status !== 'Active') return 'blocked';
  if (usableBankAccounts(ccy).length === 0) return 'no_bank';
  return 'ready';
}

// ─── Destination statuses (bank accounts and crypto addresses) ─
// One shared set. usable: can be selected for a withdrawal. pending: still in
// approval (listed dimmed in the flows). rejected and removed are end states.
export const DEST_STATUS = {
  submitted:    { en: 'Submitted',      tr: 'Gönderildi',      tone: 'warn',     usable: false, pending: true  },
  under_review: { en: 'Under review',   tr: 'İnceleniyor',     tone: 'warn',     usable: false, pending: true  },
  cooling_off:  { en: 'Waiting period', tr: 'Bekleme süresi',  tone: 'warn',     usable: false, pending: true  },
  active:       { en: 'Active',         tr: 'Aktif',           tone: 'positive', usable: true,  pending: false },
  review_due:   { en: 'Review due',     tr: 'İnceleme zamanı', tone: 'neutral',  usable: true,  pending: false },
  rejected:     { en: 'Not approved',   tr: 'Onaylanmadı',     tone: 'negative', usable: false, pending: false },
  removed:      { en: 'Removed',        tr: 'Kaldırıldı',      tone: 'neutral',  usable: false, pending: false },
};

// ─── Bank accounts (the whitelist) ────────────────────────────

let _accounts = [
  { id: 'ba-1', bank: 'Mashreq Bank',                iban: 'AE040350000004471236590', currency: 'AED', status: 'active',       added: '2026-03-20', whitelistId: 'WL-55120' },
  { id: 'ba-2', bank: 'Abu Dhabi Commercial Bank',   iban: 'AE500330000001234598765', currency: 'AED', status: 'review_due',   added: '2026-06-02', whitelistId: 'WL-55121' },
  { id: 'ba-3', bank: 'First Abu Dhabi Bank',        iban: 'AE090230000007712004431', currency: 'AED', status: 'cooling_off',  added: '2026-12-08' },
  { id: 'ba-4', bank: 'Dubai Islamic Bank',          iban: 'AE230440000001122334455', currency: 'AED', status: 'under_review', added: '2026-12-09' },
  { id: 'ba-5', bank: 'Commercial Bank of Dubai',    iban: 'AE280350000003141592653', currency: 'AED', status: 'rejected',     added: '2026-11-14' },
  { id: 'ba-7', bank: 'Mashreq Bank',                iban: 'AE450350000007788123401', currency: 'USD', status: 'active',       added: '2026-04-15', whitelistId: 'WL-55130' },
  { id: 'ba-8', bank: 'Abu Dhabi Commercial Bank',   iban: 'AE540330000004455667702', currency: 'EUR', status: 'active',       added: '2026-05-21', whitelistId: 'WL-55131' },
  { id: 'ba-6', bank: 'RAKBANK',                     iban: 'AE450400000006677889900', currency: 'AED', status: 'removed',      added: '2026-04-02' },
];

export const getBankAccounts = () => _demo.scenario === 'no_bank'
  ? _accounts.filter(a => !DEST_STATUS[a.status].usable)
  : _accounts;

export const usableBankAccounts = (ccy) =>
  getBankAccounts().filter(a => DEST_STATUS[a.status].usable && (!ccy || a.currency === ccy));
export const pendingBankAccounts = (ccy) =>
  getBankAccounts().filter(a => DEST_STATUS[a.status].pending && (!ccy || a.currency === ccy));

export function ibanAlreadyListed(iban) {
  const c = compactIban(iban);
  return _accounts.some(a => a.status !== 'removed' && a.status !== 'rejected' && a.iban === c);
}
export const isOwnVaIban = (iban) => Object.values(VAS).some(v => v.iban === compactIban(iban));

let _seq = 9;
export function addBankAccount({ bank, iban, currency, proofName, proofType, replaces }) {
  const acc = {
    id: `ba-${_seq++}`, bank: bank.trim(), iban: compactIban(iban), currency,
    status: 'submitted', added: '2026-12-10', proofName, proofType, replaces: replaces || null,
  };
  _accounts = [acc, ..._accounts];
  _emit();
  return acc;
}

// Removal needs MFA (done in the UI), Authorised Person approval and the
// cooling-off period, so it is recorded as a pending request; the account
// stays usable until the removal completes.
export function requestRemoval(id) {
  _accounts = _accounts.map(a => a.id === id ? { ...a, pendingRemoval: true } : a);
  _emit();
}

// ─── Balances used by the withdrawal screen ──────────────────
// Our ledger is the source of truth; amounts locked for pending orders,
// redemptions or deliveries are not available to withdraw (OMS 12.2).
export const LOCKED = { AED: 15000, USD: 5000, EUR: 2500, AGOLD: 1000, USDT: 0, USDC: 500 };
// Already withdrawn today, in AED, across all crypto ('va') or all fiat withdrawals.
export const WITHDRAWN_TODAY_AED = { va: 36000, fiat: 23000 };

// ─── Fiat transaction status labels ──────────────────────────
// tx.fiat.state for deposits: credited | held | reversed
// tx.fiat.state for withdrawals: pending | processing | completed | returned
const FIAT_TX_STATUS = {
  credited:   { en: 'Deposit received',               short: ['Received', 'Alındı'],          tr: 'Para yatırma alındı',              tone: 'positive' },
  held:       { en: 'Deposit received, under review', short: ['Under review', 'İnceleniyor'], tr: 'Para yatırma alındı, inceleniyor', tone: 'warn' },
  reversed:   { en: 'Returned to sender',             short: ['Returned', 'İade edildi'],     tr: 'Gönderene iade edildi',            tone: 'neutral' },
  pending:    { en: 'Pending',    short: ['Pending', 'Beklemede'],     tr: 'Beklemede',   tone: 'warn' },
  processing: { en: 'Processing', short: ['Processing', 'İşleniyor'], tr: 'İşleniyor',   tone: 'warn' },
  completed:  { en: 'Completed',  short: ['Completed', 'Tamamlandı'], tr: 'Tamamlandı',  tone: 'positive' },
  returned:   { en: 'Returned',   short: ['Returned', 'İade edildi'], tr: 'İade edildi', tone: 'negative' },
};
export const fiatTxStatus = (tx) => (tx && tx.fiat && FIAT_TX_STATUS[tx.fiat.state]) || null;

export const isFiatCurrency = (s) => ['AED', 'USD', 'EUR'].includes(s);
export { enabledFiat };
