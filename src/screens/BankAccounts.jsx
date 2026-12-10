import { useState } from 'react';
import { WBRAND, WFONT, WMONO, WMETA } from '../lib/index.js';
import { WIcon } from '../components/icons.jsx';
import { WCard, WPrimary, WSecondary, WEyebrow, WPill, WCopyButton } from '../components/primitives.jsx';
import { SelectField, WOtpStep } from '../components/shared.jsx';
import { toast } from '../components/Toast.jsx';
import { getAuthChannel } from '../lib/authChannel.js';
import { t, tf } from '../lib/i18n.js';
import { useIsMobile, useElementWidth } from '../lib/useResponsive.js';
import { FIAT_CONFIG, enabledFiat } from '../lib/fiatConfig.js';
import {
  BANK_STATUS, getBankAccounts, addBankAccount, requestRemoval, clientLegalName,
  validateUaeIban, formatIban, compactIban, ibanAlreadyListed, isOwnVaIban,
} from '../lib/zandMock.js';

// ─── "My bank accounts": the client's whitelist ───────────────
// Client Money Account Policy 4.4(b) and 7.4. Only UAE IBANs in the client's
// own name. Status lifecycle: submitted → under_review → cooling_off → active
// (review_due every 180 days; rejected and removed are end states).

const coolingOffText = () => {
  const h = FIAT_CONFIG.bank_account_cooling_off_hours;
  return h ? tf('a cooling-off period of {h} hours', { h }) : t('a cooling-off period');
};

const STATUS_NOTE = {
  submitted:    () => t('Waiting for review.'),
  under_review: () => t('We are checking that this account is in your name.'),
  cooling_off:  () => tf('Approved. You can use it after {cooling}.', { cooling: coolingOffText() }),
  active:       () => t('Ready for deposits and withdrawals.'),
  rejected:     () => t('We could not approve this account. Contact support if you have questions.'),
  review_due:   () => t('Periodic review in progress. You can keep using this account.'),
  removed:      () => t('No longer used for deposits or withdrawals.'),
};

const IBAN_ERRORS = {
  empty:     'Enter the IBAN.',
  not_uae:   'Only UAE bank accounts are accepted. A UAE IBAN starts with AE.',
  format:    'A UAE IBAN has 23 characters: AE followed by 21 digits.',
  checksum:  'This IBAN is not valid. Check it for typing mistakes.',
  duplicate: 'This account is already on your list.',
  own_va:    'This is your Kanzasset deposit account. Enter your account at your own bank.',
};

const emptyCode = () => ['', '', '', '', '', ''];

function ModalShell({ onClose, children }) {
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} className="kz-pop" style={{ width: 480, maxWidth: '100%', maxHeight: '92vh', overflowY: 'auto', boxSizing: 'border-box', background: WBRAND.white, borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)' }}>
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

function Done({ title, body, onClose }) {
  return (
    <>
      <div style={{ padding: '36px 28px 8px', textAlign: 'center' }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, margin: '0 auto', background: 'rgba(183,121,31,0.12)', display: 'grid', placeItems: 'center' }}>{WIcon.shield(WBRAND.warn)}</div>
        <h2 style={{ margin: '20px 0 0', fontFamily: WFONT, fontSize: 20, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{title}</h2>
        <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, marginTop: 8, lineHeight: 1.55, padding: '0 12px' }}>{body}</div>
      </div>
      <div style={{ padding: '22px 24px' }}>
        <WPrimary size="lg" onClick={onClose} style={{ width: '100%', justifyContent: 'center' }}>{t('Done')}</WPrimary>
      </div>
    </>
  );
}

const fieldLabel = { fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.ink, marginBottom: 7, letterSpacing: '-0.005em' };
const fieldBox = (err, ro) => ({ display: 'flex', alignItems: 'center', gap: 8, height: 44, padding: '0 14px', borderRadius: 10, border: `1px solid ${err ? WBRAND.red : WBRAND.line2}`, background: ro ? WBRAND.surface : WBRAND.white, boxSizing: 'border-box' });
const inputStyle = (mono, ro) => ({ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', fontFamily: mono ? WMONO : WFONT, fontSize: 13, color: ro ? WBRAND.muted : WBRAND.ink, fontWeight: 500 });

// ─── Add (or replace) a bank account ─────────────────────────
export function AddBankAccountModal({ onClose, replacing }) {
  const currencies = enabledFiat();
  const [step, setStep] = useState('form');      // form | otp | done
  const [bank, setBank] = useState('');
  const [iban, setIban] = useState('');
  const [ibanTouched, setIbanTouched] = useState(false);
  const [ccy, setCcy] = useState(replacing?.currency ?? currencies[0]);
  const [proofType, setProofType] = useState('Bank statement');
  const [proof, setProof] = useState(null);
  const [tried, setTried] = useState(false);
  const [code, setCode] = useState(emptyCode());
  const channel = getAuthChannel();

  const ibanErrKey = validateUaeIban(iban) || (ibanAlreadyListed(iban) ? 'duplicate' : null) || (isOwnVaIban(iban) ? 'own_va' : null);
  const showIbanErr = (ibanTouched || tried) && ibanErrKey;
  const bankErr = tried && !bank.trim();
  const proofErr = tried && !proof;
  const formOk = !ibanErrKey && bank.trim() && proof;
  const codeFull = code.every(d => d !== '');

  const submitForm = () => {
    setTried(true);
    if (formOk) setStep('otp');
  };
  const confirm = () => {
    if (!codeFull) return;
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
          body={`${tf('We will check that the account is in your name. After approval there is {cooling} before you can use it.', { cooling: coolingOffText() })}${replacing ? ' ' + t('Your current account stays usable until the new one is active.') : ''}`}
          onClose={onClose}
        />
      </ModalShell>
    );
  }

  if (step === 'otp') {
    return (
      <ModalShell onClose={onClose}>
        <ModalHeader title={t("Verify it's you")} onClose={onClose}/>
        <div style={{ padding: '18px 24px 4px' }}>
          <WOtpStep channel={channel} code={code} setCode={setCode} purpose={t('to add this bank account.')}/>
        </div>
        <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
          <WSecondary size="lg" onClick={() => { setStep('form'); setCode(emptyCode()); }} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Back')}</WSecondary>
          <WPrimary size="lg" onClick={confirm} disabled={!codeFull} style={{ flex: 1, justifyContent: 'center', opacity: codeFull ? 1 : 0.45 }}>{t('Submit for review')}</WPrimary>
        </div>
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

        <div>
          <div style={fieldLabel}>{t('Account holder name')}</div>
          <div style={fieldBox(false, true)}>
            <input value={clientLegalName()} readOnly aria-readonly="true" style={inputStyle(false, true)}/>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}><rect x="5" y="11" width="14" height="9" rx="2" stroke={WBRAND.muted2} strokeWidth="1.7"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke={WBRAND.muted2} strokeWidth="1.7"/></svg>
          </div>
          <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 5 }}>{t('Your verified legal name. We accept only accounts in your own name.')}</div>
        </div>

        <div>
          <div style={fieldLabel}>{t('Bank name')}</div>
          <div style={fieldBox(bankErr)}>
            <input value={bank} onChange={e => setBank(e.target.value)} placeholder={t('e.g. Mashreq Bank')} style={inputStyle(false)}/>
          </div>
          {bankErr && <div role="alert" style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.red, marginTop: 5, fontWeight: 600 }}>{t('Enter the bank name.')}</div>}
        </div>

        <div>
          <div style={fieldLabel}>IBAN</div>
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
          {showIbanErr
            ? <div role="alert" style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.red, marginTop: 5, fontWeight: 600 }}>{t(IBAN_ERRORS[ibanErrKey])}</div>
            : <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 5 }}>{t('AE followed by 21 digits, 23 characters in total.')}</div>}
        </div>

        <div>
          <div style={fieldLabel}>{t('Account currency')}</div>
          {replacing || currencies.length === 1
            ? <div style={fieldBox(false, true)}><span style={inputStyle(false, true)}>{ccy} · {t(WMETA[ccy]?.name ?? ccy)}</span></div>
            : <SelectField value={ccy} options={currencies} onChange={setCcy}/>}
          <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 5 }}>{t('This account is paired only with your deposit account in the same currency.')}</div>
        </div>

        <div>
          <div style={fieldLabel}>{t('Proof of ownership')}</div>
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
          {proofErr
            ? <div role="alert" style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.red, marginTop: 5, fontWeight: 600 }}>{t('Upload a bank statement or bank letter.')}</div>
            : <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 5 }}>{t('It must show your name, the IBAN and the account currency.')}</div>}
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
          {WIcon.shield(WBRAND.ink)}
          <div style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.ink, lineHeight: 1.5 }}>
            {tf('You will confirm with a verification code. We then review the account, and after approval there is {cooling} before you can use it.', { cooling: coolingOffText() })}
          </div>
        </div>
      </div>

      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onClose} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
        <WPrimary size="lg" onClick={submitForm} style={{ flex: 1, justifyContent: 'center' }}>{t('Continue')}</WPrimary>
      </div>
    </ModalShell>
  );
}

// ─── Remove a bank account (MFA, then approval + cooling-off) ─
function RemoveBankAccountModal({ account, onClose }) {
  const [step, setStep] = useState('confirm');   // confirm | otp | done
  const [code, setCode] = useState(emptyCode());
  const codeFull = code.every(d => d !== '');
  const channel = getAuthChannel();

  if (step === 'done') {
    return <ModalShell onClose={onClose}><Done title={t('Removal requested')} body={tf('Our team will approve the removal, followed by {cooling}. You can keep using this account until then.', { cooling: coolingOffText() })} onClose={onClose}/></ModalShell>;
  }
  return (
    <ModalShell onClose={onClose}>
      <ModalHeader title={step === 'otp' ? t("Verify it's you") : t('Remove bank account')} onClose={onClose}/>
      <div style={{ padding: '18px 24px 4px' }}>
        {step === 'confirm' ? (
          <>
            <div style={{ padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
              <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink }}>{account.bank}</div>
              <div style={{ fontFamily: WMONO, fontSize: 12, color: WBRAND.muted, marginTop: 3 }}>{formatIban(account.iban)} · {account.currency}</div>
            </div>
            <div style={{ fontFamily: WFONT, fontSize: 12.5, color: WBRAND.ink, lineHeight: 1.55, marginTop: 14 }}>
              {tf('Removing an account needs your verification code and approval by our team, followed by {cooling}.', { cooling: coolingOffText() })}
            </div>
          </>
        ) : (
          <WOtpStep channel={channel} code={code} setCode={setCode} purpose={t('to remove this bank account.')}/>
        )}
      </div>
      <div style={{ padding: '18px 24px 22px', display: 'flex', gap: 8 }}>
        <WSecondary size="lg" onClick={onClose} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
        {step === 'confirm'
          ? <WPrimary size="lg" onClick={() => setStep('otp')} style={{ flex: 1, justifyContent: 'center' }}>{t('Continue')}</WPrimary>
          : <WPrimary size="lg" disabled={!codeFull} onClick={() => { if (!codeFull) return; requestRemoval(account.id); toast(account.bank, { title: t('Removal requested') }); setStep('done'); }} style={{ flex: 1, justifyContent: 'center', opacity: codeFull ? 1 : 0.45 }}>{t('Request removal')}</WPrimary>}
      </div>
    </ModalShell>
  );
}

function BankRow({ a, last, onRemove, onReplace }) {
  const mobile = useIsMobile();
  const st = BANK_STATUS[a.status];
  const canChange = (a.status === 'active' || a.status === 'review_due') && !a.pendingRemoval;
  return (
    <div style={{ display: 'flex', flexDirection: mobile ? 'column' : 'row', alignItems: mobile ? 'stretch' : 'center', gap: mobile ? 10 : 14, padding: '16px 0', borderBottom: last ? 'none' : `1px solid ${WBRAND.line}`, opacity: a.status === 'removed' ? 0.6 : 1 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, flex: 1, minWidth: 0 }}>
        <div style={{ width: 44, height: 44, borderRadius: 8, background: WBRAND.surface, display: 'grid', placeItems: 'center', fontFamily: WFONT, fontWeight: 800, fontSize: 11, color: WBRAND.ink, letterSpacing: '0.02em', flexShrink: 0 }}>{a.currency}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', rowGap: 4 }}>
            <span style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{a.bank}</span>
            <WPill tone={st.tone}>{st.tone === 'positive' && WIcon.check(WBRAND.positive)}{t(st.en, st.tr)}</WPill>
            {a.pendingRemoval && <WPill tone="warn">{t('Removal pending approval')}</WPill>}
          </div>
          <div style={{ fontFamily: WMONO, fontSize: 11.5, color: WBRAND.muted, marginTop: 4, wordBreak: 'break-all' }}>{formatIban(a.iban)}</div>
          <div style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.muted, marginTop: 4, lineHeight: 1.45 }}>{STATUS_NOTE[a.status]()}</div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, justifyContent: mobile ? 'flex-end' : 'flex-start' }}>
        <WCopyButton text={compactIban(a.iban)}/>
        {canChange && <WSecondary size="sm" onClick={() => onReplace(a)}>{t('Replace')}</WSecondary>}
        {canChange && <button onClick={() => onRemove(a)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.red, padding: '6px 4px' }}>{t('Remove')}</button>}
      </div>
    </div>
  );
}

export function WebBankAccounts({ navigate }) {
  const mobile = useIsMobile();
  const [gridRef, gw] = useElementWidth();
  const twoCol = !mobile && (gw === 0 || gw >= 900);
  const [adding, setAdding] = useState(false);
  const [replacing, setReplacing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const accounts = getBankAccounts();
  const usable = accounts.filter(a => BANK_STATUS[a.status].usable);

  const steps = [
    { k: 'submitted',    d: t('You add the account and confirm with a code.') },
    { k: 'under_review', d: t('We check the account is in your name.') },
    { k: 'cooling_off',  d: tf('Approved, then {cooling}.', { cooling: coolingOffText() }) },
    { k: 'active',       d: t('Use it for deposits and withdrawals.') },
  ];

  return (
    <div style={{ padding: mobile ? '18px 16px 40px' : '28px 32px 48px', overflowY: 'auto', overflowX: 'hidden', height: '100%', boxSizing: 'border-box' }}>
      <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: twoCol ? 'minmax(0, 1.6fr) minmax(0, 1fr)' : '1fr', gap: mobile ? 14 : 20, alignItems: 'start' }}>
        <WCard padding={0} style={{ minWidth: 0 }}>
          <div style={{ padding: mobile ? '14px 16px 12px' : '18px 22px 14px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontFamily: WFONT, fontSize: 15, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{t('My bank accounts')}</div>
              <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 4, lineHeight: 1.5 }}>
                {t('Fiat deposits and withdrawals move only between your Kanzasset deposit account and these accounts.')}
              </div>
            </div>
            <WPrimary icon={WIcon.plus(WBRAND.onBrand)} onClick={() => setAdding(true)}>{t('Add bank account')}</WPrimary>
          </div>
          <div style={{ padding: mobile ? '0 16px 8px' : '0 22px 8px' }}>
            {accounts.length === 0
              ? <div style={{ padding: '32px 0', textAlign: 'center', fontFamily: WFONT, fontSize: 13, color: WBRAND.muted }}>{t('No bank accounts yet.')}</div>
              : accounts.map((a, i, arr) => <BankRow key={a.id} a={a} last={i === arr.length - 1} onRemove={setRemoving} onReplace={setReplacing}/>)}
          </div>
          {usable.length === 0 && (
            <div style={{ margin: mobile ? '0 16px 16px' : '0 22px 18px', padding: '12px 14px', background: WBRAND.redSoft, borderRadius: 10, fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.5 }}>
              {t('You need at least one active bank account to deposit or withdraw fiat.')}
            </div>
          )}
        </WCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <WCard padding={22}>
            <WEyebrow>{t('How approval works')}</WEyebrow>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {steps.map((s, i) => (
                <div key={s.k} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 22, height: 22, borderRadius: 11, background: WBRAND.surface, display: 'grid', placeItems: 'center', fontFamily: WFONT, fontSize: 11, fontWeight: 800, color: WBRAND.ink, flexShrink: 0 }}>{i + 1}</div>
                  <div>
                    <div style={{ fontFamily: WFONT, fontSize: 12.5, fontWeight: 700, color: WBRAND.ink }}>{t(BANK_STATUS[s.k].en, BANK_STATUS[s.k].tr)}</div>
                    <div style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.muted, marginTop: 2, lineHeight: 1.45 }}>{s.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </WCard>
          <WCard padding={22}>
            <WEyebrow>{t('Rules')}</WEyebrow>
            <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.6 }}>
              <li>{t('Only UAE bank accounts (IBAN starting with AE) in your own name.')}</li>
              <li>{t('Payments from an account that is not on this list are returned to the sender by the bank.')}</li>
              <li>{t('Withdrawals go only to an active account in the same currency.')}</li>
              <li>{t('We review each account every 180 days. You can keep using it during the review.')}</li>
            </ul>
            <div style={{ marginTop: 14 }}>
              <WSecondary size="sm" onClick={() => navigate('deposit', enabledFiat()[0])}>{t('Go to deposit')}</WSecondary>
            </div>
          </WCard>
        </div>
      </div>

      {adding && <AddBankAccountModal onClose={() => setAdding(false)}/>}
      {replacing && <AddBankAccountModal replacing={replacing} onClose={() => setReplacing(null)}/>}
      {removing && <RemoveBankAccountModal account={removing} onClose={() => setRemoving(null)}/>}
    </div>
  );
}
