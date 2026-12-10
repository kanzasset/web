import { useState } from 'react';
import { WBRAND, WFONT, WMONO, WMETA } from '../lib/index.js';
import { WIcon } from './icons.jsx';
import { WPrimary, WSecondary, WPill, WCopyButton, WCard } from './primitives.jsx';
import { SelectField, WOtpStep } from './shared.jsx';
import { toast } from './Toast.jsx';
import { getAuthChannel } from '../lib/authChannel.js';
import { t, tf } from '../lib/i18n.js';
import { useIsMobile } from '../lib/useResponsive.js';
import { FIAT_CONFIG, enabledFiat } from '../lib/fiatConfig.js';
import {
  DEST_STATUS, addBankAccount, requestRemoval, clientLegalName, usableBankAccounts, pendingBankAccounts,
  validateUaeIban, formatIban, compactIban, maskIban, ibanAlreadyListed, isOwnVaIban,
} from '../lib/zandMock.js';
import {
  addCryptoAddress, requestCryptoRemoval, isEthAddress, cryptoAddressListed, shortAddress,
  usableCryptoAddresses, pendingCryptoAddresses, saveDeliveryAddress,
} from '../lib/destinations.js';

// ─── Accounts & addresses: shared pieces ──────────────────────
// Bank accounts: Client Money Account Policy 4.4(b), 7.1(c), 7.4.
// Crypto addresses: OMS 12.3, 12.4. Delivery addresses: no approval step.

const bankWaitText = () => {
  const h = FIAT_CONFIG.bank_account_cooling_off_hours;
  return h ? tf('a waiting period of {h} hours', { h }) : t('a waiting period');
};
const cryptoWaitHours = () => FIAT_CONFIG.crypto_address_cooling_off_hours;

const BANK_NOTE = {
  submitted:    () => t('Waiting for review.'),
  under_review: () => t('We are checking that this account is in your name.'),
  cooling_off:  () => tf('Approved. You can use it after {wait}.', { wait: bankWaitText() }),
  active:       () => t('Ready for deposits and withdrawals.'),
  rejected:     () => t('We could not approve this account. Contact support if you have questions.'),
  review_due:   () => t('Periodic review in progress. You can keep using this account.'),
  removed:      () => t('No longer used for deposits or withdrawals.'),
};

const cryptoNote = (a) => a.pendingRemoval && DEST_STATUS[a.status]?.usable
  ? t('Usable until our team approves the removal.', 'Ekibimiz kaldırmayı onaylayana kadar kullanılabilir.')
  : ({
  cooling_off: () => (a.hoursLeft ? tf('Usable in {h} hours.', { h: a.hoursLeft }) : t('Usable after the waiting period.')),
  active:      () => t('Ready for withdrawals.'),
  removed:     () => t('No longer used for withdrawals.'),
}[a.status] ?? (() => ''))();

const cryptoWaitText = () => tf('a waiting period of {h} hours', { h: FIAT_CONFIG.crypto_address_cooling_off_hours });

// "Mine · Own wallet (self-custody)", "Someone else's · Elif Yılmaz · Example Custody"
export const cryptoOwnerLine = (a) => [
  a.owner === 'mine' ? t('Mine', 'Benim') : t("Someone else's", 'Başka birinin'),
  a.owner === 'other' ? a.recipient : null,
  a.held === 'self' ? t('Own wallet (self-custody)', 'Kendi cüzdanı (saklama kendisinde)') : a.custodian,
].filter(Boolean).join(' · ');

export function StatusPill({ status }) {
  const st = DEST_STATUS[status];
  if (!st) return null;
  return <WPill tone={st.tone} style={{ flexShrink: 0 }}>{status === 'active' && WIcon.check(WBRAND.positive)}{t(st.en, st.tr)}</WPill>;
}

const emptyCode = () => ['', '', '', '', '', ''];

export function ModalShell({ onClose, children, width = 480 }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} className="kz-pop" style={{ width, maxWidth: '100%', maxHeight: '92vh', overflowY: 'auto', boxSizing: 'border-box', background: WBRAND.white, borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)' }}>
        {children}
      </div>
    </div>
  );
}

function ModalHeader({ title, sub, onClose }) {
  return (
    <div style={{ padding: '20px 24px 16px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
      <div>
        <h2 style={{ margin: 0, fontFamily: WFONT, fontSize: 18, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{title}</h2>
        {sub && <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 5, lineHeight: 1.5 }}>{sub}</div>}
      </div>
      <button onClick={onClose} aria-label={t('Close')} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', flexShrink: 0, background: WBRAND.surface, cursor: 'pointer', color: WBRAND.ink, display: 'grid', placeItems: 'center' }}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
      </button>
    </div>
  );
}

function Done({ title, body, onClose, positive }) {
  return (
    <>
      <div style={{ padding: '36px 28px 8px', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, margin: '0 auto', background: positive ? 'rgba(15,122,71,0.10)' : 'rgba(183,121,31,0.12)', display: 'grid', placeItems: 'center' }}>
          {positive
            ? <svg width="30" height="30" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke={WBRAND.positive} strokeWidth="1.8"/><path d="M7.5 12.5l3 3 6-6.5" stroke={WBRAND.positive} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            : WIcon.shield(WBRAND.warn)}
        </div>
        <h2 style={{ margin: '20px 0 0', fontFamily: WFONT, fontSize: 20, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{title}</h2>
        <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, marginTop: 8, lineHeight: 1.55, padding: '0 12px' }}>{body}</div>
      </div>
      <div style={{ padding: '22px 24px' }}>
        <WPrimary size="lg" onClick={onClose} style={{ width: '100%', justifyContent: 'center' }}>{t('Done')}</WPrimary>
      </div>
    </>
  );
}

function OtpBody({ title, purpose, code, setCode, onBack, onConfirm, confirmLabel, onClose }) {
  const codeFull = code.every(d => d !== '');
  return (
    <>
      <ModalHeader title={title ?? t("Verify it's you")} onClose={onClose}/>
      <div style={{ padding: '18px 24px 4px' }}>
        <WOtpStep channel={getAuthChannel()} code={code} setCode={setCode} purpose={purpose}/>
      </div>
      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onBack} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Back')}</WSecondary>
        <WPrimary size="lg" onClick={() => codeFull && onConfirm()} disabled={!codeFull} style={{ flex: 1, justifyContent: 'center', opacity: codeFull ? 1 : 0.45 }}>{confirmLabel}</WPrimary>
      </div>
    </>
  );
}

const fieldLabel = { fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.ink, marginBottom: 7, letterSpacing: '-0.005em' };
const fieldBox = (err, ro) => ({ display: 'flex', alignItems: 'center', gap: 8, height: 44, padding: '0 14px', borderRadius: 10, border: `1px solid ${err ? WBRAND.red : WBRAND.line2}`, background: ro ? WBRAND.surface : WBRAND.white, boxSizing: 'border-box' });
const inputStyle = (mono, ro) => ({ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontFamily: mono ? WMONO : WFONT, fontSize: 13, color: ro ? WBRAND.muted : WBRAND.ink, fontWeight: 500 });
const errText = { fontFamily: WFONT, fontSize: 11.5, color: WBRAND.red, marginTop: 5, fontWeight: 600, lineHeight: 1.45 };
const hintText = { fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 5, lineHeight: 1.45 };
const lockIcon = <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><rect x="5" y="11" width="14" height="9" rx="2" stroke={WBRAND.muted2} strokeWidth="1.7"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke={WBRAND.muted2} strokeWidth="1.7"/></svg>;

function Field({ label, error, hint, children }) {
  return (
    <div>
      <div style={fieldLabel}>{label}</div>
      {children}
      {error ? <div role="alert" style={errText}>{error}</div> : hint ? <div style={hintText}>{hint}</div> : null}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, error, mono, onBlur }) {
  return (
    <div style={fieldBox(error)}>
      <input value={value} onChange={e => onChange(e.target.value)} onBlur={onBlur} placeholder={placeholder} aria-invalid={!!error} style={inputStyle(mono)}/>
    </div>
  );
}

// Two-option chooser (radio cards).
function Choice({ value, options, onChange, error }) {
  return (
    <div role="radiogroup" style={{ display: 'grid', gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, gap: 8 }}>
      {options.map(o => {
        const on = value === o.id;
        return (
          <button key={o.id} role="radio" aria-checked={on} onClick={() => onChange(o.id)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', borderRadius: 10, cursor: 'pointer', textAlign: 'left', border: `1.5px solid ${on ? WBRAND.red : error ? WBRAND.red : WBRAND.line2}`, background: on ? WBRAND.redSoft : WBRAND.white, minWidth: 0 }}>
            <span style={{ width: 16, height: 16, borderRadius: 8, border: `2px solid ${on ? WBRAND.red : WBRAND.muted2}`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              {on && <span style={{ width: 8, height: 8, borderRadius: 4, background: WBRAND.red }}/>}
            </span>
            <span style={{ fontFamily: WFONT, fontSize: 12.5, fontWeight: 700, color: WBRAND.ink, lineHeight: 1.3 }}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── Add (or replace) a bank account ─────────────────────────
const IBAN_ERRORS = {
  empty:     'Enter the IBAN.',
  not_uae:   'Only UAE bank accounts are accepted. A UAE IBAN starts with AE.',
  format:    'A UAE IBAN has 23 characters: AE followed by 21 digits.',
  checksum:  'This IBAN is not valid. Check it for typing mistakes.',
  duplicate: 'This account is already on your list.',
  own_va:    'This is your Kanzasset deposit account. Enter your account at your own bank.',
};

export function AddBankAccountModal({ onClose, replacing, defaultCurrency }) {
  const currencies = enabledFiat();
  const [step, setStep] = useState('form');      // form | otp | done
  const [bank, setBank] = useState('');
  const [iban, setIban] = useState('');
  const [ibanTouched, setIbanTouched] = useState(false);
  const [ccy, setCcy] = useState(replacing?.currency ?? (currencies.includes(defaultCurrency) ? defaultCurrency : currencies[0]));
  const [proofType, setProofType] = useState('Bank statement');
  const [proof, setProof] = useState(null);
  const [tried, setTried] = useState(false);
  const [code, setCode] = useState(emptyCode());

  const ibanErrKey = validateUaeIban(iban) || (ibanAlreadyListed(iban) ? 'duplicate' : null) || (isOwnVaIban(iban) ? 'own_va' : null);
  const showIbanErr = (ibanTouched || tried) && ibanErrKey;
  const bankErr = tried && !bank.trim();
  const proofErr = tried && !proof;
  const formOk = !ibanErrKey && bank.trim() && proof;

  const confirm = () => {
    addBankAccount({ bank, iban, currency: ccy, proofName: proof.name, proofType, replaces: replacing?.id });
    toast(`${bank.trim()} · ${formatIban(iban)}`, { title: t('Bank account submitted for review') });
    setStep('done');
  };

  const proofLabels = { 'Bank statement': t('Bank statement'), 'Bank letter': t('Bank letter') };

  if (step === 'done') {
    return (
      <ModalShell onClose={onClose}>
        <Done
          title={t('Submitted for review')}
          body={`${tf('We will check that the account is in your name. After approval there is {wait} before you can use it.', { wait: bankWaitText() })}${replacing ? ' ' + t('Your current account stays usable until the new one is active.') : ''}`}
          onClose={onClose}
        />
      </ModalShell>
    );
  }
  if (step === 'otp') {
    return (
      <ModalShell onClose={onClose}>
        <OtpBody purpose={t('to add this bank account.')} code={code} setCode={setCode} onClose={onClose}
          onBack={() => { setStep('form'); setCode(emptyCode()); }} onConfirm={confirm} confirmLabel={t('Submit for review')}/>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={onClose}>
      <ModalHeader
        title={replacing ? t('Replace bank account') : t('Add bank account')}
        sub={t('Only UAE bank accounts (IBAN starting with AE) held in your own name.')}
        onClose={onClose}
      />
      <div style={{ padding: '18px 24px 4px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {replacing && (
          <div style={{ padding: '10px 12px', background: WBRAND.surface, borderRadius: 10, fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.5 }}>
            {t('Replacing')} <strong>{replacing.bank}</strong> · <span style={{ fontFamily: WMONO }}>{formatIban(replacing.iban)}</span>
          </div>
        )}

        <Field label={t('Account holder name')} hint={t('Your verified legal name. We accept only accounts in your own name.')}>
          <div style={fieldBox(false, true)}>
            <input value={clientLegalName()} readOnly aria-readonly="true" style={inputStyle(false, true)}/>
            {lockIcon}
          </div>
        </Field>

        <Field label={t('Bank name')} error={bankErr && t('Enter the bank name.')}>
          <TextInput value={bank} onChange={setBank} placeholder={t('e.g. Mashreq Bank')} error={bankErr}/>
        </Field>

        <Field label="IBAN" error={showIbanErr && t(IBAN_ERRORS[ibanErrKey])} hint={t('AE followed by 21 digits, 23 characters in total.')}>
          <div style={fieldBox(showIbanErr)}>
            <input
              value={iban}
              onChange={e => setIban(formatIban(e.target.value.replace(/[^A-Za-z0-9 ]/g, '')).slice(0, 29))}
              onBlur={() => setIbanTouched(true)}
              placeholder="AE00 0000 0000 0000 0000 000"
              aria-invalid={!!showIbanErr}
              style={inputStyle(true)}
            />
            {!ibanErrKey && <span style={{ display: 'inline-grid' }}>{WIcon.check(WBRAND.positive)}</span>}
          </div>
        </Field>

        <Field label={t('Account currency')} hint={t('This account is paired only with your deposit account in the same currency.')}>
          {replacing || currencies.length === 1
            ? <div style={fieldBox(false, true)}><span style={inputStyle(false, true)}>{ccy} · {t(WMETA[ccy]?.name ?? ccy)}</span></div>
            : <SelectField value={ccy} options={currencies} onChange={setCcy}/>}
        </Field>

        <Field label={t('Proof of ownership')} error={proofErr && t('Upload a bank statement or bank letter.')} hint={t('It must show your name, the IBAN and the account currency.')}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            {Object.keys(proofLabels).map(k => (
              <button key={k} onClick={() => setProofType(k)} style={{ padding: '6px 12px', borderRadius: 999, cursor: 'pointer', border: `1px solid ${proofType === k ? WBRAND.ink : WBRAND.line2}`, background: proofType === k ? WBRAND.ink : WBRAND.white, color: proofType === k ? WBRAND.white : WBRAND.muted, fontFamily: WFONT, fontSize: 12, fontWeight: 700 }}>{proofLabels[k]}</button>
            ))}
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 10, border: `1px dashed ${proofErr ? WBRAND.red : WBRAND.line2}`, cursor: 'pointer', background: WBRAND.surface2 }}>
            {WIcon.upload(WBRAND.ink)}
            <span style={{ flex: 1, minWidth: 0, fontFamily: WFONT, fontSize: 12.5, color: proof ? WBRAND.ink : WBRAND.muted, fontWeight: proof ? 700 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {proof ? proof.name : t('Upload PDF, JPG or PNG')}
            </span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setProof(e.target.files?.[0] ?? null)} style={{ display: 'none' }}/>
          </label>
        </Field>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
          {WIcon.shield(WBRAND.ink)}
          <div style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.ink, lineHeight: 1.5 }}>
            {tf('You will confirm with a verification code. We then review the account, and after approval there is {wait} before you can use it.', { wait: bankWaitText() })}
          </div>
        </div>
      </div>

      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onClose} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
        <WPrimary size="lg" onClick={() => { setTried(true); if (formOk) setStep('otp'); }} style={{ flex: 1, justifyContent: 'center' }}>{t('Continue')}</WPrimary>
      </div>
    </ModalShell>
  );
}

// ─── Remove a bank account (code, then approval + waiting period) ─
export function RemoveBankAccountModal({ account, onClose }) {
  const [step, setStep] = useState('confirm');   // confirm | otp | done
  const [code, setCode] = useState(emptyCode());

  if (step === 'done') {
    return <ModalShell onClose={onClose}><Done title={t('Removal requested')} body={tf('Our team will approve the removal, followed by {wait}. You can keep using this account until then.', { wait: bankWaitText() })} onClose={onClose}/></ModalShell>;
  }
  if (step === 'otp') {
    return (
      <ModalShell onClose={onClose}>
        <OtpBody purpose={t('to remove this bank account.')} code={code} setCode={setCode} onClose={onClose}
          onBack={() => { setStep('confirm'); setCode(emptyCode()); }}
          onConfirm={() => { requestRemoval(account.id); toast(account.bank, { title: t('Removal requested') }); setStep('done'); }}
          confirmLabel={t('Request removal')}/>
      </ModalShell>
    );
  }
  return (
    <ModalShell onClose={onClose}>
      <ModalHeader title={t('Remove bank account')} onClose={onClose}/>
      <div style={{ padding: '18px 24px 4px' }}>
        <div style={{ padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
          <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink }}>{account.bank}</div>
          <div style={{ fontFamily: WMONO, fontSize: 12, color: WBRAND.muted, marginTop: 3 }}>{formatIban(account.iban)} · {account.currency}</div>
        </div>
        <div style={{ fontFamily: WFONT, fontSize: 12.5, color: WBRAND.ink, lineHeight: 1.55, marginTop: 14 }}>
          {tf('Removing an account needs your verification code and approval by our team, followed by {wait}.', { wait: bankWaitText() })}
        </div>
      </div>
      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onClose} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
        <WPrimary size="lg" onClick={() => setStep('otp')} style={{ flex: 1, justifyContent: 'center' }}>{t('Continue')}</WPrimary>
      </div>
    </ModalShell>
  );
}

// ─── Add a crypto withdrawal address (OMS 12.3, 12.4) ─────────
export function AddCryptoAddressModal({ onClose }) {
  const [step, setStep] = useState('form');      // form | otp | done
  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const [addrTouched, setAddrTouched] = useState(false);
  const [owner, setOwner] = useState(null);      // mine | other
  const [held, setHeld] = useState(null);        // custodian | self
  const [custodian, setCustodian] = useState('');
  const [recipient, setRecipient] = useState('');
  const [confirmMine, setConfirmMine] = useState(false);
  const [tried, setTried] = useState(false);
  const [code, setCode] = useState(emptyCode());
  const hours = cryptoWaitHours();

  const addrErr = !address.trim() ? 'empty' : !isEthAddress(address) ? 'format' : cryptoAddressListed(address) ? 'duplicate' : null;
  const showAddrErr = (addrTouched || tried) && addrErr && (addrErr !== 'empty' || tried);
  const blocked = owner === 'other' && held === 'self';
  const errs = {
    label:     !label.trim(),
    owner:     !owner,
    held:      !held,
    custodian: held === 'custodian' && !custodian.trim(),
    recipient: owner === 'other' && !recipient.trim(),
    confirm:   owner === 'mine' && !confirmMine,
  };
  const formOk = !addrErr && !blocked && !Object.values(errs).some(Boolean);

  const addrMsg = {
    empty:     t('Enter the wallet address.', 'Cüzdan adresini girin.'),
    format:    t('This is not a valid Ethereum address. It must be 0x followed by 40 characters (0–9, a–f).', 'Bu geçerli bir Ethereum adresi değil. Adres 0x ile başlamalı ve ardından 40 karakter (0–9, a–f) gelmelidir.'),
    duplicate: t('This address is already on your list.', 'Bu adres zaten listenizde.'),
  };

  const confirm = () => {
    const a = addCryptoAddress({ label, address, owner, held, custodian, recipient });
    toast(`${a.label} · ${shortAddress(a.address)}`, { title: t('Address added. Usable after the waiting period.', 'Adres eklendi. Bekleme süresinden sonra kullanılabilir.') });
    setStep('done');
  };

  if (step === 'done') {
    return (
      <ModalShell onClose={onClose}>
        <Done
          title={t('Address added', 'Adres eklendi')}
          body={tf('You can use it for withdrawals after {h} hours. Until then it is listed with the status Waiting period.', { h: hours }, 'Bu adresi {h} saat sonra çekimlerde kullanabilirsiniz. O zamana kadar "Bekleme süresi" durumuyla listelenir.')}
          onClose={onClose}
        />
      </ModalShell>
    );
  }
  if (step === 'otp') {
    return (
      <ModalShell onClose={onClose}>
        <OtpBody purpose={t('to add this address.', 'bu adresi eklemek için.')} code={code} setCode={setCode} onClose={onClose}
          onBack={() => { setStep('form'); setCode(emptyCode()); }} onConfirm={confirm} confirmLabel={t('Add address')}/>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={onClose}>
      <ModalHeader title={t('Add crypto address')} sub={t('An Ethereum address can receive AGOLD, USDT and USDC.', 'Bir Ethereum adresi AGOLD, USDT ve USDC alabilir.')} onClose={onClose}/>
      <div style={{ padding: '18px 24px 4px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label={t('Label')} error={tried && errs.label && t('Enter a label.', 'Bir etiket girin.')}>
          <TextInput value={label} onChange={setLabel} placeholder={t('e.g. Cold wallet', 'ör. Soğuk cüzdan')} error={tried && errs.label}/>
        </Field>

        <Field label={t('Network')}>
          <div style={fieldBox(false, true)}><span style={inputStyle(false, true)}>Ethereum · ERC-20</span>{lockIcon}</div>
        </Field>

        <Field label={t('Wallet address')} error={showAddrErr && addrMsg[addrErr]}>
          <div style={fieldBox(showAddrErr)}>
            <input value={address} onChange={e => setAddress(e.target.value.replace(/\s/g, ''))} onBlur={() => setAddrTouched(true)} placeholder="0x…" aria-invalid={!!showAddrErr} style={inputStyle(true)}/>
            {!addrErr && <span style={{ display: 'inline-grid' }}>{WIcon.check(WBRAND.positive)}</span>}
          </div>
        </Field>

        <Field label={t('Whose wallet is this?', 'Bu cüzdan kimin?')} error={tried && errs.owner && t('Choose an option.', 'Bir seçenek belirleyin.')}>
          <Choice value={owner} onChange={setOwner} error={tried && errs.owner} options={[
            { id: 'mine',  label: t('Mine', 'Benim') },
            { id: 'other', label: t("Someone else's", 'Başka birinin') },
          ]}/>
        </Field>

        {owner === 'other' && (
          <Field label={t("Recipient's full name", 'Alıcının adı soyadı')} error={tried && errs.recipient && t("Enter the recipient's full name.", 'Alıcının adını soyadını girin.')}>
            <TextInput value={recipient} onChange={setRecipient} error={tried && errs.recipient}/>
          </Field>
        )}

        <Field label={t('Where is it held?', 'Nerede tutuluyor?')}
          error={tried && errs.held && t('Choose an option.', 'Bir seçenek belirleyin.')}
          hint={t('Addresses at unregulated providers cannot be approved.', 'Düzenlemeye tabi olmayan kuruluşlardaki adresler onaylanamaz.')}>
          <Choice value={held} onChange={setHeld} error={tried && errs.held} options={[
            { id: 'custodian', label: t('At an exchange or custodian', 'Borsa ya da saklama kuruluşunda') },
            { id: 'self',      label: t('Own wallet (self-custody)', 'Kendi cüzdanı (saklama kendisinde)') },
          ]}/>
        </Field>

        {held === 'custodian' && (
          <Field label={t('Name of the exchange or custodian', 'Borsa ya da saklama kuruluşunun adı')} error={tried && errs.custodian && t('Enter the name of the exchange or custodian.', 'Borsa ya da saklama kuruluşunun adını girin.')}>
            <TextInput value={custodian} onChange={setCustodian} error={tried && errs.custodian}/>
          </Field>
        )}

        {blocked && (
          <div role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.redSoft, borderRadius: 10 }}>
            <div style={{ width: 18, height: 18, borderRadius: 9, background: WBRAND.red, color: WBRAND.onBrand, display: 'grid', placeItems: 'center', fontFamily: WFONT, fontSize: 11, fontWeight: 800, flexShrink: 0 }}>!</div>
            <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.5, fontWeight: 600 }}>
              {t("We cannot add another person's self-custody wallet. Another person's address must be at a regulated exchange or custodian.", 'Başka birine ait kişisel cüzdan eklenemez. Başka birine ait adres, düzenlemeye tabi bir borsa ya da saklama kuruluşunda olmalıdır.')}
            </div>
          </div>
        )}

        {owner === 'mine' && (
          <div>
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
              <input type="checkbox" checked={confirmMine} onChange={e => setConfirmMine(e.target.checked)} style={{ marginTop: 2, width: 16, height: 16, accentColor: WBRAND.red, flexShrink: 0 }}/>
              <span style={{ fontFamily: WFONT, fontSize: 12.5, color: WBRAND.ink, lineHeight: 1.45 }}>{t('I confirm that this wallet belongs to me.', 'Bu cüzdanın bana ait olduğunu beyan ederim.')}</span>
            </label>
            {tried && errs.confirm && <div role="alert" style={errText}>{t('Confirm that this wallet belongs to you.', 'Bu cüzdanın size ait olduğunu onaylayın.')}</div>}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
          {WIcon.shield(WBRAND.ink)}
          <div style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.ink, lineHeight: 1.5 }}>
            {tf('New addresses can be used {h} hours after they are added.', { h: hours }, 'Yeni adresler eklendikten {h} saat sonra kullanılabilir.')}
          </div>
        </div>
      </div>

      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onClose} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
        <WPrimary size="lg" disabled={blocked} onClick={() => { setTried(true); setAddrTouched(true); if (formOk) setStep('otp'); }} style={{ flex: 1, justifyContent: 'center', opacity: blocked ? 0.45 : 1 }}>{t('Continue')}</WPrimary>
      </div>
    </ModalShell>
  );
}

// ─── Remove a crypto address (code, then approval + waiting period) ─
export function RemoveCryptoAddressModal({ address, onClose }) {
  const [step, setStep] = useState('confirm');   // confirm | otp | done
  const [code, setCode] = useState(emptyCode());
  if (step === 'done') {
    return <ModalShell onClose={onClose}><Done title={t('Removal requested')} body={tf('Our team will approve the removal, followed by {wait}. You can keep using this address until then.', { wait: cryptoWaitText() }, 'Kaldırma işlemini ekibimiz onaylayacak, ardından {wait} uygulanacak. O zamana kadar bu adresi kullanmaya devam edebilirsiniz.')} onClose={onClose}/></ModalShell>;
  }
  if (step === 'otp') {
    return (
      <ModalShell onClose={onClose}>
        <OtpBody purpose={t('to remove this address.', 'bu adresi kaldırmak için.')} code={code} setCode={setCode} onClose={onClose}
          onBack={() => { setStep('confirm'); setCode(emptyCode()); }}
          onConfirm={() => { requestCryptoRemoval(address.id); toast(`${address.label} · ${shortAddress(address.address)}`, { title: t('Removal requested') }); setStep('done'); }}
          confirmLabel={t('Request removal')}/>
      </ModalShell>
    );
  }
  return (
    <ModalShell onClose={onClose}>
      <ModalHeader title={t('Remove crypto address', 'Kripto adresini kaldır')} onClose={onClose}/>
      <div style={{ padding: '18px 24px 4px' }}>
        <div style={{ padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
          <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink }}>{address.label}</div>
          <div style={{ fontFamily: WMONO, fontSize: 12, color: WBRAND.muted, marginTop: 3, wordBreak: 'break-all' }}>{address.address}</div>
        </div>
        <div style={{ fontFamily: WFONT, fontSize: 12.5, color: WBRAND.ink, lineHeight: 1.55, marginTop: 14 }}>
          {tf('Removing an address needs your verification code and approval by our team, followed by {wait}. You can keep using it until then.', { wait: cryptoWaitText() }, 'Bir adresi kaldırmak için doğrulama kodunuz ve ekibimizin onayı gerekir; ardından {wait} uygulanır. O zamana kadar adresi kullanmaya devam edebilirsiniz.')}
        </div>
      </div>
      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onClose} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
        <WPrimary size="lg" onClick={() => setStep('otp')} style={{ flex: 1, justifyContent: 'center' }}>{t('Continue')}</WPrimary>
      </div>
    </ModalShell>
  );
}

// ─── Add or edit a delivery address (no approval step) ────────
const DELIVERY_COUNTRIES = ['United Arab Emirates', 'Türkiye', 'Saudi Arabia', 'Kuwait'];
const COUNTRY_SHORT = { 'United Arab Emirates': 'UAE' };
const countryLong = (c) => Object.keys(COUNTRY_SHORT).find(k => COUNTRY_SHORT[k] === c) || c;

export function DeliveryAddressModal({ editing, onClose, onSaved }) {
  const [label, setLabel] = useState(editing?.label ?? '');
  const [line, setLine] = useState(editing?.line ?? '');
  const [city, setCity] = useState(editing?.city ?? '');
  const [country, setCountry] = useState(editing ? countryLong(editing.country) : DELIVERY_COUNTRIES[0]);
  const [tried, setTried] = useState(false);
  const errs = { label: !label.trim(), line: !line.trim(), city: !city.trim() };

  const save = () => {
    setTried(true);
    if (Object.values(errs).some(Boolean)) return;
    const id = saveDeliveryAddress({ id: editing?.id, label, line, city, country: COUNTRY_SHORT[country] || country });
    toast(`${label.trim()} · ${city.trim()}`, { title: editing ? t('Delivery address updated', 'Teslimat adresi güncellendi') : t('Delivery address added', 'Teslimat adresi eklendi') });
    onSaved && onSaved(id);
    onClose();
  };

  return (
    <ModalShell onClose={onClose} width={440}>
      <ModalHeader title={editing ? t('Edit delivery address', 'Teslimat adresini düzenle') : t('Add delivery address', 'Teslimat adresi ekle')} sub={t('We ship to UAE, Türkiye, Saudi Arabia and Kuwait.')} onClose={onClose}/>
      <div style={{ padding: '18px 24px 4px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Field label={t('Label')} error={tried && errs.label && t('Enter a label.', 'Bir etiket girin.')}>
          <TextInput value={label} onChange={setLabel} placeholder={t('e.g. Home, Office')} error={tried && errs.label}/>
        </Field>
        <Field label={t('Street address')} error={tried && errs.line && t('Enter the street address.', 'Açık adresi girin.')}>
          <TextInput value={line} onChange={setLine} placeholder={t('Building, street, apt')} error={tried && errs.line}/>
        </Field>
        <Field label={t('City')} error={tried && errs.city && t('Enter the city.', 'Şehri girin.')}>
          <TextInput value={city} onChange={setCity} placeholder="Dubai" error={tried && errs.city}/>
        </Field>
        <Field label={t('Country')}>
          <SelectField value={country} options={DELIVERY_COUNTRIES} onChange={setCountry}/>
        </Field>
      </div>
      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onClose} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
        <WPrimary size="lg" onClick={save} style={{ flex: 1, justifyContent: 'center' }}>{editing ? t('Save', 'Kaydet') : t('Add address')}</WPrimary>
      </div>
    </ModalShell>
  );
}

// ─── Management rows (Accounts & addresses) ───────────────────
const rowWrap = (mobile, last, dim) => ({ display: 'flex', flexDirection: mobile ? 'column' : 'row', alignItems: mobile ? 'stretch' : 'center', gap: mobile ? 10 : 14, padding: '16px 0', borderBottom: last ? 'none' : `1px solid ${WBRAND.line}`, opacity: dim ? 0.6 : 1 });
const rowIcon = (content, small) => <div style={{ width: 44, height: 44, borderRadius: 8, background: WBRAND.surface, display: 'grid', placeItems: 'center', fontFamily: WFONT, fontWeight: 800, fontSize: small ? 11 : 12, color: WBRAND.ink, letterSpacing: '0.02em', flexShrink: 0 }}>{content}</div>;
const rowTitle = { fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.005em' };
const rowMono = { fontFamily: WMONO, fontSize: 11.5, color: WBRAND.muted, marginTop: 4, wordBreak: 'break-all' };
const rowNote = { fontFamily: WFONT, fontSize: 11.5, color: WBRAND.muted, marginTop: 4, lineHeight: 1.45 };
const removeBtn = { background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.red, padding: '6px 4px' };
export const pinIcon = (c = WBRAND.ink) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 21s-6-5.5-6-11a6 6 0 1 1 12 0c0 5.5-6 11-6 11z" stroke={c} strokeWidth="1.7" strokeLinejoin="round"/><circle cx="12" cy="10" r="2.2" stroke={c} strokeWidth="1.7"/></svg>;
const walletIcon = <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="3" y="6" width="18" height="14" rx="2" stroke={WBRAND.ink} strokeWidth="1.7"/><path d="M3 10h18" stroke={WBRAND.ink} strokeWidth="1.7"/><circle cx="17" cy="15" r="1.3" fill={WBRAND.ink}/></svg>;

export function BankRow({ a, last, onRemove, onReplace }) {
  const mobile = useIsMobile();
  const canChange = (a.status === 'active' || a.status === 'review_due') && !a.pendingRemoval;
  return (
    <div style={rowWrap(mobile, last, a.status === 'removed')}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flex: 1, minWidth: 0 }}>
        {rowIcon(a.currency, true)}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', rowGap: 4 }}>
            <span style={rowTitle}>{a.bank}</span>
            <StatusPill status={a.status}/>
            {a.pendingRemoval && <WPill tone="warn">{t('Removal pending approval')}</WPill>}
          </div>
          <div style={rowMono}>{formatIban(a.iban)}</div>
          <div style={rowNote}>{BANK_NOTE[a.status]()}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, justifyContent: mobile ? 'flex-end' : 'flex-start' }}>
        <WCopyButton text={compactIban(a.iban)}/>
        {canChange && <WSecondary size="sm" onClick={() => onReplace(a)}>{t('Replace')}</WSecondary>}
        {canChange && <button onClick={() => onRemove(a)} style={removeBtn}>{t('Remove')}</button>}
      </div>
    </div>
  );
}

export function CryptoRow({ a, last, onRemove }) {
  const mobile = useIsMobile();
  return (
    <div style={rowWrap(mobile, last, a.status === 'removed')}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flex: 1, minWidth: 0 }}>
        {rowIcon(walletIcon)}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', rowGap: 4 }}>
            <span style={rowTitle}>{t(a.label)}</span>
            <StatusPill status={a.status}/>
            {a.pendingRemoval && <WPill tone="warn">{t('Removal pending approval')}</WPill>}
          </div>
          <div style={rowMono}>{a.address}</div>
          <div style={rowNote}>Ethereum · ERC-20 · {cryptoOwnerLine(a)}</div>
          {cryptoNote(a) && <div style={rowNote}>{cryptoNote(a)}</div>}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, justifyContent: mobile ? 'flex-end' : 'flex-start' }}>
        <WCopyButton text={a.address}/>
        {a.status !== 'removed' && !a.pendingRemoval && <button onClick={() => onRemove(a)} style={removeBtn}>{t('Remove')}</button>}
      </div>
    </div>
  );
}

// ─── One destination card for the flows ───────────────────────
// kind: 'bank' | 'crypto'. mode: 'deposit' (list only) | 'withdraw' (select).
// Usable entries (active, review due) can be chosen; entries still in approval
// are listed dimmed (withdraw) or summarised in one row (deposit). Not approved
// and removed entries are not listed.
export function DestinationCard({ kind, mode, ccy, selectedId, onSelect, navigate }) {
  const mobile = useIsMobile();
  const [adding, setAdding] = useState(false);
  const isBank = kind === 'bank';
  const usable  = isBank ? usableBankAccounts(ccy) : usableCryptoAddresses();
  const pending = isBank ? pendingBankAccounts(ccy) : pendingCryptoAddresses();
  const selectable = mode === 'withdraw';

  const title = isBank
    ? tf('Your approved {ccy} bank accounts', { ccy }, 'Onaylı {ccy} banka hesaplarınız')
    : t('Your approved crypto addresses', 'Onaylı kripto adresleriniz');
  const sub = mode === 'deposit'
    ? t('Send only from these accounts', 'Yalnızca bu hesaplardan gönderin')
    : isBank
      ? tf('{n} usable · {ccy} only', { n: usable.length, ccy }, '{n} kullanılabilir · yalnızca {ccy}')
      : tf('{n} usable · Ethereum', { n: usable.length }, '{n} kullanılabilir · Ethereum');

  const itemTitle = (it) => (isBank ? it.bank : t(it.label));
  const itemSub = (it) => (isBank
    ? `${maskIban(it.iban)} · ${isBank && mode === 'deposit' ? clientLegalName() : it.currency}`
    : `${shortAddress(it.address)} · ${cryptoOwnerLine(it)}`);
  const pendingNote = (it) => (!isBank && it.status === 'cooling_off' && it.hoursLeft ? tf('Usable in {h} hours.', { h: it.hoursLeft }) : null);

  const renderRow = (it, i, dim) => {
    const on = selectable && !dim && selectedId === it.id;
    const inner = (
      <>
        {selectable && (
          <div aria-hidden="true" style={{ width: 18, height: 18, borderRadius: 9, border: `1.5px solid ${on ? WBRAND.red : WBRAND.line2}`, background: on ? WBRAND.red : 'transparent', display: 'grid', placeItems: 'center', flexShrink: 0, visibility: dim ? 'hidden' : 'visible' }}>
            {on && <div style={{ width: 6, height: 6, borderRadius: 3, background: WBRAND.onBrand }}/>}
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{itemTitle(it)}</div>
          <div style={{ fontFamily: WMONO, fontSize: 11, color: WBRAND.muted, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{itemSub(it)}</div>
          {dim && pendingNote(it) && <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{pendingNote(it)}</div>}
        </div>
        {it.pendingRemoval && <WPill tone="warn">{t('Removal pending approval')}</WPill>}
        <StatusPill status={it.status}/>
      </>
    );
    const base = { width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: selectable ? '12px 22px' : '10px 22px', borderTop: i === 0 ? 'none' : `1px solid ${WBRAND.line}`, boxSizing: 'border-box', textAlign: 'left' };
    if (selectable && !dim) {
      return <button key={it.id} role="radio" aria-checked={on} onClick={() => onSelect(it.id)} style={{ ...base, background: 'transparent', border: 'none', borderTop: base.borderTop, cursor: 'pointer' }}>{inner}</button>;
    }
    return <div key={it.id} aria-disabled={dim || undefined} style={{ ...base, opacity: dim ? 0.5 : 1 }}>{inner}</div>;
  };

  const emptyMsg = isBank
    ? (mode === 'deposit'
        ? tf('You have no approved {ccy} bank account yet.', { ccy }, 'Henüz onaylı {ccy} banka hesabınız yok.')
        : tf('You have no active {ccy} bank account. Add one to withdraw.', { ccy }))
    : t('You have no usable crypto address. Add one to withdraw.', 'Kullanılabilir kripto adresiniz yok. Çekim yapmak için bir adres ekleyin.');

  return (
    <WCard padding={0}>
      <div style={{ padding: '14px 22px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0, flex: '1 1 180px' }}>
          <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{title}</div>
          <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{sub}</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <WSecondary size="sm" icon={WIcon.plus(WBRAND.ink)} onClick={() => setAdding(true)}>{t('Add new', 'Yeni ekle')}</WSecondary>
          <WSecondary size="sm" onClick={() => navigate('profile', 'destinations', isBank ? 'bank' : 'crypto')}>{t('Manage', 'Yönet')}</WSecondary>
        </div>
      </div>
      <div style={{ padding: selectable ? '4px 0' : '2px 0' }}>
        {usable.length === 0 && (
          <div style={{ padding: '16px 22px', display: 'flex', flexDirection: mobile ? 'column' : 'row', alignItems: mobile ? 'flex-start' : 'center', gap: 12, borderBottom: pending.length ? `1px solid ${WBRAND.line}` : 'none' }}>
            <div style={{ flex: 1, fontFamily: WFONT, fontSize: 13, color: WBRAND.ink, lineHeight: 1.5 }}>{emptyMsg}</div>
            <WPrimary size="sm" icon={WIcon.plus(WBRAND.onBrand)} onClick={() => setAdding(true)} style={{ height: 34 }}>{t('Add', 'Ekle')}</WPrimary>
          </div>
        )}
        {usable.map((it, i) => renderRow(it, i, false))}
        {selectable
          ? pending.map((it, i) => renderRow(it, usable.length + i, true))
          : pending.length > 0 && (
            <div style={{ padding: '9px 22px', borderTop: usable.length ? `1px solid ${WBRAND.line}` : 'none', fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 6, height: 6, borderRadius: 3, background: WBRAND.warn, flexShrink: 0 }}/>
              {tf('{n} awaiting approval', { n: pending.length }, '{n} hesap onay bekliyor')}
            </div>
          )}
      </div>
      {adding && (isBank
        ? <AddBankAccountModal defaultCurrency={ccy} onClose={() => setAdding(false)}/>
        : <AddCryptoAddressModal onClose={() => setAdding(false)}/>)}
    </WCard>
  );
}
