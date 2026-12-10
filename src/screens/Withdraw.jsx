import { useState, useEffect, useRef } from 'react';
import { WBRAND, WFONT, WMONO, wfmt, wparse, wdecimals, wregroup, wfloor, wamount, WBALANCES, WMETA, WTXS } from '../lib/index.js';
import { TxHistoryCard } from '../components/shared.jsx';
import { getAuthChannel } from '../lib/authChannel.js';
import { t, tf } from '../lib/i18n.js';
import { WIcon } from '../components/icons.jsx';
import { WCard, WPrimary, WSecondary, WEyebrow, WMonoNum, WPill } from '../components/primitives.jsx';
import { WAssetSelector, WCountdown } from '../components/shared.jsx';
import { useIsMobile, useElementWidth } from '../lib/useResponsive.js';
import { FIAT_CONFIG, enabledFiat, approvalThreshold, dailyLimit } from '../lib/fiatConfig.js';
import { CLIENT, usableBankAccounts, maskIban, LOCKED_FIAT, WITHDRAWN_TODAY, BANK_STATUS } from '../lib/zandMock.js';

function WithdrawVerifyModal({ step, setStep, code, setCode, channel, codeFull, amount, asset, kind, destination, needsApproval, onClose, onTrack }) {
  const mobile = useIsMobile();
  const refs = useRef([]);
  const masked = channel === 'email' ? 'a••••t@kanzasset.com' : '+90 532 ••• 7890';

  const setDigit = (i, v) => {
    const d = v.replace(/\D/g, '').slice(-1);
    const next = [...code];
    next[i] = d;
    setCode(next);
    if (d && i < 5 && refs.current[i + 1]) refs.current[i + 1].focus();
  };
  const onKey = (i, e) => {
    if (e.key === 'Backspace' && !code[i] && i > 0 && refs.current[i - 1]) refs.current[i - 1].focus();
  };

  return (
    <div onClick={step === 'submitted' ? onClose : undefined} style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: mobile ? 12 : 24,
    }}>
      <div onClick={e => e.stopPropagation()} className="kz-pop" style={{
        width: mobile ? '100%' : 440, maxWidth: '100%', background: WBRAND.white,
        borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)',
        overflow: 'hidden',
      }}>
        {step === 'code' ? (
          <>
            <div style={{ padding: mobile ? '18px 16px 14px' : '22px 24px 18px', borderBottom: `1px solid ${WBRAND.line}` }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: WBRAND.redSoft, display: 'grid', placeItems: 'center' }}>{WIcon.shield(WBRAND.red)}</div>
                <button onClick={onClose} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', background: WBRAND.surface, cursor: 'pointer', color: WBRAND.ink, display: 'grid', placeItems: 'center' }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                </button>
              </div>
              <h2 style={{ margin: '16px 0 0', fontFamily: WFONT, fontSize: 19, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{t("Verify it's you")}</h2>
              <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, marginTop: 6, lineHeight: 1.5 }}>
                {t('Enter the 6-digit code we sent to')} <strong style={{ color: WBRAND.ink }}>{masked}</strong> {t('to authorise this withdrawal.')}
              </div>
            </div>

            {/* Selected channel (fixed from Security settings) */}
            <div style={{ padding: mobile ? '16px 16px 0' : '16px 24px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, display: 'grid', placeItems: 'center', color: WBRAND.ink, flexShrink: 0 }}>
                  {channel === 'email'
                    ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7"/><path d="M4 7l8 6 8-6" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>
                    : <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="6" y="2.5" width="12" height="19" rx="2.5" stroke="currentColor" strokeWidth="1.7"/><path d="M10.5 18.5h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.ink }}>{t('Code sent via')} {channel === 'email' ? t('email') : t('SMS')}</div>
                  <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 1 }}>{masked}</div>
                </div>
                <WPill tone="neutral">2FA</WPill>
              </div>
            </div>

            <div style={{ padding: mobile ? '18px 16px 6px' : '18px 24px 6px', display: 'flex', gap: mobile ? 7 : 8, justifyContent: 'space-between' }}>
              {code.map((d, i) => (
                <input
                  key={i}
                  ref={el => refs.current[i] = el}
                  value={d}
                  inputMode="numeric"
                  maxLength={1}
                  onChange={e => setDigit(i, e.target.value)}
                  onKeyDown={e => onKey(i, e)}
                  autoFocus={i === 0}
                  style={{ ...(mobile ? { flex: 1, minWidth: 0, width: 'auto' } : { width: 56 }), height: 60, borderRadius: 10, textAlign: 'center', border: `1.5px solid ${d ? WBRAND.ink : WBRAND.line2}`, background: WBRAND.white, outline: 'none', fontFamily: WMONO, fontSize: mobile ? 20 : 24, fontWeight: 600, color: WBRAND.ink, boxSizing: 'border-box' }}
                />
              ))}
            </div>

            <div style={{ padding: mobile ? '8px 16px 0' : '6px 24px 0', display: 'flex', alignItems: 'center', gap: 6, flexWrap: mobile ? 'wrap' : 'nowrap' }}>
              <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted }}>{t("Didn't get it?")}</span>
              <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.red }}>{t('Resend code')}</button>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: WBRAND.muted2 }}><WCountdown seconds={299} prefix={t('expires in ')}/></span>
            </div>

            <div style={{ padding: mobile ? '16px 16px 18px' : '18px 24px 22px' }}>
              <WPrimary
                size="lg"
                onClick={() => codeFull && setStep('submitted')}
                style={{ width: '100%', justifyContent: 'center', opacity: codeFull ? 1 : 0.45, pointerEvents: codeFull ? 'auto' : 'none' }}
              >
                {t('Authorise withdrawal')}
              </WPrimary>
            </div>
          </>
        ) : (
          <>
            <div style={{ padding: '36px 28px 8px', textAlign: 'center' }}>
              <div style={{ width: 64, height: 64, borderRadius: 32, margin: '0 auto', background: 'rgba(15,122,71,0.10)', display: 'grid', placeItems: 'center' }}>
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke={WBRAND.positive} strokeWidth="1.8"/>
                  <path d="M7.5 12.5l3 3 6-6.5" stroke={WBRAND.positive} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <h2 style={{ margin: '20px 0 0', fontFamily: WFONT, fontSize: 20, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{t('Withdrawal submitted')}</h2>
              <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, marginTop: 8, lineHeight: 1.55, padding: '0 8px' }}>
                {t('Your request to send')} <strong style={{ color: WBRAND.ink }}>{amount > 0 ? wfmt(amount, wdecimals(asset.symbol)) : '0.00'} {asset.symbol}</strong> {t('to')} <strong style={{ color: WBRAND.ink }}>{destination?.title}</strong> {kind === 'crypto'
                  ? t('has been verified and is now processing.')
                  : needsApproval ? t('has been verified. It waits for approval by our team before it is sent.') : t('has been verified. We send it after our checks.')}
              </div>
            </div>

            <div style={{ padding: '18px 24px 0' }}>
              <div style={{ background: WBRAND.surface2, border: `1px solid ${WBRAND.line}`, borderRadius: 12, padding: '4px 16px' }}>
                {[
                  { l: 'Request ID',        v: 'WD-' + Math.floor(100000 + Math.random() * 899999) },
                  { l: 'Status',            v: kind === 'crypto' ? t('Processing') : t('Pending', 'Beklemede'), pill: true },
                  { l: 'Estimated arrival', v: kind === 'crypto' ? t('≈ 3 minutes') : t('Usually same day') },
                ].map((r, i, arr) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
                    <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500 }}>{t(r.l)}</span>
                    {r.pill ? <WPill tone="warn">{r.v}</WPill> : <WMonoNum size={12}>{r.v}</WMonoNum>}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ padding: '18px 24px 22px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <WPrimary size="lg" onClick={onTrack} style={{ width: '100%', justifyContent: 'center' }}>{t('Track in Activity')}</WPrimary>
              <WSecondary size="lg" onClick={onClose} style={{ width: '100%', justifyContent: 'center', height: 52 }}>{t('Done')}</WSecondary>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function WebWithdraw({ navigate, initialAsset, onOpenTx }) {
  const mobile = useIsMobile();
  const [gridRef, gw] = useElementWidth();
  const twoCol = !mobile && (gw === 0 || gw >= 900);
  const cryptoAssets = ['AGOLD', 'USDT', 'USDC'].map(s => ({ symbol: s, name: WMETA[s].name, balance: WBALANCES[s] }));
  const fiatAssets   = enabledFiat().map(s => ({ symbol: s, name: WMETA[s].name, balance: WBALANCES[s] }));
  const initialKind  = initialAsset && WMETA[initialAsset]?.kind === 'fiat' ? 'fiat' : 'crypto';

  const [kind, setKind] = useState(initialKind);
  const [cryptoAsset, setCryptoAsset] = useState(cryptoAssets.find(a => a.symbol === initialAsset) ?? cryptoAssets[0]);
  const [fiatAsset, setFiatAsset] = useState(fiatAssets.find(a => a.symbol === initialAsset) ?? fiatAssets[0]);
  const asset = kind === 'crypto' ? cryptoAsset : fiatAsset;
  const [amount, setAmount] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyStep, setVerifyStep] = useState('code');
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const channel = getAuthChannel();

  const cryptoWhitelist = [
    { id: 'cw-usdt', title: 'Cold wallet · USDT', sub: 'Ethereum · 0xC4e1A3…8fB9hPq', net: 'ERC-20', verified: true },
    { id: 'cw-usdc', title: 'Cold wallet · USDC', sub: 'Ethereum · 0xA1b2C3…4D5e6F7', net: 'ERC-20', verified: true },
    { id: 'hw-usdt', title: 'Ledger · USDT',       sub: 'Ethereum · 0x88aF12…e8WzX2k', net: 'ERC-20', verified: true },
  ];
  // Fiat: only the client's active (or review-due) bank accounts in the same
  // currency as the withdrawal. No free-text IBAN.
  const fiatWhitelist = usableBankAccounts(fiatAsset.symbol).map(a => ({
    id: a.id, title: a.bank, sub: `${a.currency} · IBAN ${maskIban(a.iban)}`, net: a.currency, status: a.status,
  }));
  const whitelist = kind === 'crypto' ? cryptoWhitelist : fiatWhitelist;
  const [destId, setDestId] = useState(whitelist[0]?.id);
  useEffect(() => { setDestId(whitelist[0]?.id); }, [kind, fiatAsset.symbol, whitelist.length]);

  const isFiat = kind === 'fiat';
  const ccy = asset.symbol;
  const fee = isFiat ? (FIAT_CONFIG.fiat_withdrawal_fee || 0) : 0;
  const available = isFiat ? Math.max(0, asset.balance - (LOCKED_FIAT[ccy] || 0)) : asset.balance;
  const remainingDaily = isFiat ? Math.max(0, dailyLimit(CLIENT.tier, ccy) - (WITHDRAWN_TODAY[ccy] || 0)) : Infinity;
  const threshold = isFiat ? approvalThreshold(ccy) : null;

  // Switching the asset re-applies its precision to what was typed.
  useEffect(() => { setAmount(a => wregroup(a, ccy)); }, [ccy]);
  const amt = wparse(amount);
  const receive = wfloor(Math.max(0, amt - fee), ccy);
  const codeFull = code.every(d => d !== '');
  const destination = whitelist.find(w => w.id === destId);
  const needsApproval = isFiat && threshold != null && amt > threshold;
  const amountErr = !isFiat || amt <= 0 ? null
    : amt > available ? t('Amount is more than your available balance.')
    : amt > remainingDaily ? t('Amount is more than your remaining daily limit.')
    : null;
  const canConfirm = amt > 0 && !amountErr && !!destination;

  return (
    <div style={{ padding: mobile ? '18px 16px 40px' : '28px 32px 48px', overflowY: 'auto', overflowX: 'hidden', height: '100%', boxSizing: 'border-box' }}>

      <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: twoCol ? '560px 1fr' : '1fr', gap: mobile ? 14 : 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, width: '100%', maxWidth: (!twoCol && !mobile) ? 620 : 'none' }}>
          {/* Kind toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, padding: 4, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 12 }}>
            {[
              { id: 'crypto', label: 'Crypto', sub: 'USDT / USDC · Ethereum' },
              { id: 'fiat',   label: 'Fiat',   sub: 'Bank transfer · Usually same day' },
            ].map(tk => {
              const on = kind === tk.id;
              return (
                <button key={tk.id} onClick={() => setKind(tk.id)} style={{ padding: '10px 16px', border: 'none', cursor: 'pointer', background: on ? WBRAND.selBg : 'transparent', color: WBRAND.ink, borderRadius: 8, textAlign: 'left' }}>
                  <div style={{ fontFamily: WFONT, fontWeight: 700, fontSize: 13, letterSpacing: '-0.005em' }}>{t(tk.label)}</div>
                  <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2, fontWeight: 500 }}>{t(tk.sub)}</div>
                </button>
              );
            })}
          </div>

          {/* Amount */}
          <WCard padding={0}>
            <div style={{ padding: '20px 22px' }}>
              <WEyebrow>{t('From')}</WEyebrow>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
                <input value={amount} onChange={e => setAmount(wregroup(e.target.value, ccy))} inputMode="decimal" placeholder="0.00" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', padding: 0, margin: 0, fontFamily: WFONT, fontWeight: 800, fontSize: 30, color: WBRAND.ink, letterSpacing: '-0.03em', width: 0, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}/>
                <WAssetSelector
                  value={asset.symbol}
                  options={kind === 'crypto' ? cryptoAssets : fiatAssets}
                  onChange={s => {
                    const found = (kind === 'crypto' ? cryptoAssets : fiatAssets).find(x => x.symbol === s);
                    if (kind === 'crypto') setCryptoAsset(found); else setFiatAsset(found);
                  }}
                />
              </div>
              {/* Balance + quick-percent chips on separate rows so long
                  balances never collide with the chips (matches Buy/Sell) */}
              {isFiat ? (
                <div style={{ display: 'grid', gridTemplateColumns: mobile ? '1fr' : 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: 12 }}>
                  {[
                    { l: t('Balance'),                v: asset.balance },
                    { l: t('Available to withdraw'),  v: available, hint: t('Balance minus amounts locked for pending orders, redemptions or deliveries') },
                    { l: t('Remaining daily limit'),  v: remainingDaily },
                  ].map(k => (
                    <div key={k.l} title={k.hint} style={{ padding: '8px 10px', background: WBRAND.surface, borderRadius: 8, minWidth: 0 }}>
                      <div style={{ fontFamily: WFONT, fontSize: 10, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{k.l}</div>
                      <WMonoNum size={12} style={{ display: 'block', marginTop: 3 }}>{wfmt(k.v, wdecimals(ccy))} {ccy}</WMonoNum>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 12 }}>
                  {t('Balance:')} <WMonoNum size={12}>{wfmt(asset.balance, wdecimals(asset.symbol))}</WMonoNum> {asset.symbol}
                </div>
              )}
              {amountErr && <div role="alert" style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.red, fontWeight: 600, marginTop: 8 }}>{amountErr}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {[25, 50, 75].map(p => (
                  <button key={p} onClick={() => setAmount(wamount(Math.min(available, remainingDaily) * p / 100, ccy))} style={{ background: WBRAND.surface, border: 'none', cursor: 'pointer', padding: '6px 12px', borderRadius: 7, fontFamily: WFONT, fontSize: 11, fontWeight: 600, color: WBRAND.ink }}>{p}%</button>
                ))}
                <button onClick={() => setAmount(wamount(Math.min(available, remainingDaily), ccy))} style={{ background: WBRAND.redSoft, border: 'none', cursor: 'pointer', padding: '6px 12px', borderRadius: 7, fontFamily: WFONT, fontSize: 11, fontWeight: 700, color: WBRAND.red }}>{t('MAX')}</button>
              </div>
            </div>
          </WCard>

          {/* Destination */}
          <WCard padding={0}>
            <div style={{ padding: '14px 22px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{kind === 'crypto' ? t('Whitelisted addresses') : t('Bank accounts')}</div>
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{isFiat ? tf('{n} active · {ccy} only', { n: whitelist.length, ccy }) : `${whitelist.length} ${t('verified')}`}</div>
              </div>
              <WSecondary size="sm" icon={WIcon.plus(WBRAND.ink)} onClick={isFiat ? () => navigate('bank-accounts') : undefined}>{isFiat ? t('Manage') : t('Add new')}</WSecondary>
            </div>
            <div style={{ padding: '4px 0' }}>
              {isFiat && whitelist.length === 0 && (
                <div style={{ padding: '18px 22px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.ink, lineHeight: 1.5 }}>{tf('You have no active {ccy} bank account. Add one to withdraw.', { ccy })}</div>
                  <WPrimary icon={WIcon.plus(WBRAND.onBrand)} onClick={() => navigate('bank-accounts')}>{t('Add a bank account')}</WPrimary>
                </div>
              )}
              {whitelist.map((it, i) => {
                const on = destId === it.id;
                return (
                  <button key={it.id} onClick={() => setDestId(it.id)} style={{ width: '100%', background: 'transparent', border: 'none', padding: '12px 22px', cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 12, borderTop: i === 0 ? 'none' : `1px solid ${WBRAND.line}` }}>
                    <div style={{ width: 18, height: 18, borderRadius: 9, border: `1.5px solid ${on ? WBRAND.red : WBRAND.line2}`, background: on ? WBRAND.red : 'transparent', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      {on && <div style={{ width: 6, height: 6, borderRadius: 3, background: WBRAND.onBrand }}/>}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{it.title}</span>
                        {it.verified && <WPill tone="positive">{WIcon.check(WBRAND.positive)} {t('Verified')}</WPill>}
                        {it.status && <WPill tone={BANK_STATUS[it.status].tone}>{it.status === 'active' && WIcon.check(WBRAND.positive)} {t(BANK_STATUS[it.status].en, BANK_STATUS[it.status].tr)}</WPill>}
                      </div>
                      <div style={{ fontFamily: it.sub.includes('0x') ? 'monospace' : WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{it.sub}</div>
                    </div>
                    <WPill tone="neutral">{it.net}</WPill>
                  </button>
                );
              })}
            </div>
          </WCard>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          <WCard padding={0}>
            <div style={{ padding: '16px 22px 12px', borderBottom: `1px solid ${WBRAND.line}` }}>
              <div style={{ fontFamily: WFONT, fontSize: 15, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{t('Review withdrawal')}</div>
              <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 2 }}>{t('Confirm details before submitting')}</div>
            </div>
            <div style={{ padding: '4px 22px 8px' }}>
              {(isFiat ? [
                { l: 'Send',              v: `${amt > 0 ? wfmt(amt, wdecimals(ccy)) : '—'} ${ccy}`, accent: true },
                { l: 'Network / Rail',    v: t('Bank transfer · UAE') },
                { l: 'Destination',       v: destination ? `${destination.title} · ${destination.sub.split(' · ').pop()}` : '—' },
                { l: 'Fee',               v: fee > 0 ? `${wfmt(fee, wdecimals(ccy))} ${ccy}` : t('No fee') },
                { l: 'Receive',           v: `${wfmt(receive, wdecimals(ccy))} ${ccy}` },
                { l: 'Approval',          v: needsApproval ? t('Waits for approval') : t('Not needed') },
                { l: 'Estimated arrival', v: t('Usually same day') },
              ] : [
                { l: 'Send',             v: `${amt > 0 ? wfmt(amt, wdecimals(asset.symbol)) : '—'} ${asset.symbol}`, accent: true },
                { l: 'Network / Rail',   v: 'Ethereum · ERC-20' },
                { l: 'Destination',      v: whitelist.find(w => w.id === destId)?.title ?? '—' },
                { l: 'Network fee',      v: t('Covered by Kanzasset') },
                { l: 'Receive',          v: `${wfmt(receive, wdecimals(asset.symbol))} ${asset.symbol}` },
                { l: 'Estimated arrival', v: t('≈ 3 minutes') },
              ]).map((r, i, arr) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '13px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
                  <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500 }}>{t(r.l)}</span>
                  <span style={{ fontFamily: WFONT, fontSize: r.accent ? 15 : 13, fontWeight: r.accent ? 800 : 600, color: WBRAND.ink, fontVariantNumeric: 'tabular-nums', letterSpacing: r.accent ? '-0.015em' : 0 }}>{r.v}</span>
                </div>
              ))}
            </div>
          </WCard>

          {needsApproval && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 14px', background: 'rgba(183,121,31,0.10)', borderRadius: 10 }}>
              {WIcon.shield(WBRAND.warn)}
              <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.5 }}>
                {tf('Withdrawals above {amount} wait for approval by our team before they are sent.', { amount: `${wfmt(threshold, wdecimals(ccy))} ${ccy}` })}
              </div>
            </div>
          )}

          <WPrimary size="lg" onClick={() => canConfirm && setVerifying(true)} disabled={!canConfirm} style={{ width: '100%', justifyContent: 'center' }} icon={WIcon.shield(WBRAND.onBrand)}>
            {t('Confirm withdrawal')}
          </WPrimary>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 14px', background: WBRAND.redSoft, borderRadius: 10 }}>
            <div style={{ width: 18, height: 18, borderRadius: 9, background: WBRAND.red, color: WBRAND.onBrand, display: 'grid', placeItems: 'center', flexShrink: 0, fontFamily: WFONT, fontSize: 11, fontWeight: 800 }}>!</div>
            <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.ink, lineHeight: 1.5 }}>
              {kind === 'crypto'
                ? <>{t("You'll be asked to approve this withdrawal with your hardware key.")} {t('Crypto withdrawals are irreversible — double-check the destination address.')}</>
                : <>
                    {t('You confirm this withdrawal with a two-factor code.')} {t('Usually same day. Larger transfers and transfers outside UAE banking hours may take longer.')}
                    <div style={{ marginTop: 6, color: WBRAND.muted }}>
                      {t('Statuses: Pending (our checks and approval) → Processing (sent to the bank) → Completed. If the bank returns the payment: Returned, and the amount is credited back to your balance.')}
                    </div>
                  </>}
            </div>
          </div>
        </div>

        <div style={{ gridColumn: '1 / -1', minWidth: 0 }}>
          <TxHistoryCard title={t('My withdrawal requests', 'Çekme taleplerim')} subtitle={t('Last 30 days')} types={['Withdraw']} navigate={navigate} onOpenTx={onOpenTx}/>
        </div>
      </div>

      {verifying && (
        <WithdrawVerifyModal
          step={verifyStep}
          setStep={setVerifyStep}
          code={code}
          setCode={setCode}
          channel={channel}
          codeFull={codeFull}
          amount={amt}
          asset={asset}
          kind={kind}
          destination={destination}
          needsApproval={needsApproval}
          onClose={() => { setVerifying(false); setVerifyStep('code'); setCode(['', '', '', '', '', '']); }}
          onTrack={() => { setVerifying(false); setVerifyStep('code'); setCode(['', '', '', '', '', '']); navigate('activity'); }}
        />
      )}
    </div>
  );
}
