// ─── Crypto withdrawal addresses and delivery addresses (sample) ─
// Local sample data standing in for the backend. Nothing here makes a network
// call. Bank accounts live in zandMock.js; all three share one change signal.
import { FIAT_CONFIG } from './fiatConfig.js';
import { notifyChange, DEST_STATUS } from './zandMock.js';

// ─── Crypto withdrawal addresses (OMS 12.3, 12.4) ─────────────
// One Ethereum address can receive AGOLD, USDT and USDC, so addresses are not
// tied to one asset. owner: 'mine' | 'other'. held: 'custodian' | 'self'.
// Another person's address must be at a regulated exchange or custodian.
let _crypto = [
  { id: 'ca-1', label: 'Cold wallet',      address: '0xC4e1A3b97f02De5a4c1F8b3E6d9A0c7B2e48fB91', owner: 'mine',  held: 'self',      status: 'active',      added: '2026-03-20' },
  { id: 'ca-2', label: 'Ledger',           address: '0x88aF12c4D0e9b7A3f56E21cB04d8A9e3F7c2e85a', owner: 'mine',  held: 'self',      status: 'active',      added: '2026-04-11' },
  { id: 'ca-3', label: 'Exchange account', address: '0xA1b2C3d4E5f60718293a4B5c6D7e8F9012a4D5e6', owner: 'mine',  held: 'custodian', custodian: 'Example Exchange', status: 'active', added: '2026-05-02' },
  { id: 'ca-4', label: 'Exchange account', address: '0xDeF4567890aBcDeF1234567890AbCdEf789aBcD0', owner: 'other', held: 'custodian', custodian: 'Example Custody', recipient: 'Elif Yılmaz', status: 'cooling_off', added: '2026-12-09', hoursLeft: 8 },
];

export const isEthAddress = (s) => /^0x[0-9a-fA-F]{40}$/.test(String(s || '').trim());
export const shortAddress = (s) => { const a = String(s || ''); return a.length > 14 ? `${a.slice(0, 8)}…${a.slice(-6)}` : a; };

export const getCryptoAddresses = () => _crypto;
export const usableCryptoAddresses = () => _crypto.filter(a => DEST_STATUS[a.status].usable);
export const pendingCryptoAddresses = () => _crypto.filter(a => DEST_STATUS[a.status].pending);
export const cryptoAddressListed = (address) => _crypto.some(a => a.status !== 'removed' && a.status !== 'rejected' && a.address.toLowerCase() === String(address).trim().toLowerCase());

let _cseq = 5;
// A new address goes straight into the waiting period (OMS 12.3(b)).
export function addCryptoAddress({ label, address, owner, held, custodian, recipient }) {
  const a = {
    id: `ca-${_cseq++}`, label: label.trim(), address: address.trim(), owner, held,
    custodian: held === 'custodian' ? custodian.trim() : undefined,
    recipient: owner === 'other' ? recipient.trim() : undefined,
    status: 'cooling_off', added: '2026-12-10',
    hoursLeft: FIAT_CONFIG.crypto_address_cooling_off_hours,
  };
  _crypto = [a, ..._crypto];
  notifyChange();
  return a;
}

// Removal needs a verification code (done in the UI), approval by our team and
// a waiting period, like bank accounts. The address stays usable until then.
export function requestCryptoRemoval(id) {
  _crypto = _crypto.map(a => a.id === id ? { ...a, pendingRemoval: true } : a);
  notifyChange();
}

// ─── Delivery addresses (physical delivery) ───────────────────
// No approval step: an added address can be used straight away.
let _delivery = [
  { id: 'h', label: 'Home',     city: 'Dubai',    line: 'Marina Plaza, Tower 1, Apt 2208',   country: 'UAE' },
  { id: 'o', label: 'Office',   city: 'Dubai',    line: 'JLT Cluster Y, Floor 38',           country: 'UAE' },
  { id: 'i', label: 'Istanbul', city: 'Istanbul', line: 'Levent Mah. Büyükdere Cad. No:185', country: 'Türkiye' },
];
let _defaultDelivery = 'h';

export const getDeliveryAddresses = () => _delivery;
export const getDefaultDeliveryId = () => (_delivery.some(a => a.id === _defaultDelivery) ? _defaultDelivery : _delivery[0]?.id);
export const setDefaultDelivery = (id) => { _defaultDelivery = id; notifyChange(); };

let _dseq = 1;
export function saveDeliveryAddress({ id, label, line, city, country }) {
  const clean = { label: label.trim(), line: line.trim(), city: city.trim(), country };
  if (id) _delivery = _delivery.map(a => a.id === id ? { ...a, ...clean } : a);
  else { id = `d-${_dseq++}`; _delivery = [..._delivery, { id, ...clean }]; }
  notifyChange();
  return id;
}

export function removeDeliveryAddress(id) {
  _delivery = _delivery.filter(a => a.id !== id);
  notifyChange();
}
