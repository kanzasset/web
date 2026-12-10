import { useState, useEffect, useRef } from 'react';
import qrcode from 'qrcode-generator';
import { WBRAND, WFONT, WMONO, wfmt, wdecimals, WTXS } from '../lib/index.js';
import { t } from '../lib/i18n.js';
import { useIsMobile } from '../lib/useResponsive.js';
import { fiatTxStatus } from '../lib/zandMock.js';

export function WSpinner({ size = 14, color }) {
  const arc = color || WBRAND.red;
  const track = color ? `${color}33` : WBRAND.redSoft;
  return (
    <>
      <style>{`@keyframes wspin{to{transform:rotate(360deg)}}`}</style>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ animation: 'wspin .8s linear infinite', flexShrink: 0 }}>
        <circle cx="12" cy="12" r="9" stroke={track} strokeWidth="3"/>
        <path d="M12 3a9 9 0 0 1 9 9" stroke={arc} strokeWidth="3" strokeLinecap="round"/>
      </svg>
    </>
  );
}

export function WCountdown({ seconds = 299, prefix = '' }) {
  const [n, setN] = useState(seconds);
  useEffect(() => {
    const t = setInterval(() => setN(x => (x <= 0 ? 0 : x - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  const mm = String(Math.floor(n / 60)).padStart(2, '0');
  const ss = String(n % 60).padStart(2, '0');
  return <span style={{ fontFamily: WMONO, fontVariantNumeric: 'tabular-nums' }}>{prefix}{mm}:{ss}</span>;
}

export function WTimeline({ steps, active, stamps, done }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {steps.map((s, i) => {
        const isStepDone = i < active || (i === steps.length - 1 && done);
        const isCurrent = i === active && !isStepDone;
        const isPending = !isStepDone && !isCurrent;
        const isLast = i === steps.length - 1;
        const sub = typeof s.sub === 'function' ? s.sub() : s.sub;
        return (
          <div key={s.id} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', alignSelf: 'stretch' }}>
              <div style={{
                width: 26, height: 26, borderRadius: 13, flexShrink: 0,
                display: 'grid', placeItems: 'center',
                background: isStepDone ? WBRAND.positive : isCurrent ? WBRAND.redSoft : WBRAND.surface,
                border: isCurrent ? `1.5px solid ${WBRAND.red}` : 'none',
              }}>
                {isStepDone ? (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                    <path d="M5 12l5 5 9-9" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ) : isCurrent ? (
                  <WSpinner size={13}/>
                ) : (
                  <div style={{ width: 7, height: 7, borderRadius: 4, background: WBRAND.line2 }}/>
                )}
              </div>
              {!isLast && (
                <div style={{ flex: 1, width: 2, background: isStepDone ? WBRAND.positive : WBRAND.line, minHeight: 20, marginTop: 3 }}/>
              )}
            </div>
            <div style={{ flex: 1, paddingBottom: isLast ? 4 : 22, paddingTop: 2 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontFamily: WFONT, fontSize: 14, fontWeight: 700, color: isPending ? WBRAND.muted : WBRAND.ink, letterSpacing: '-0.01em' }}>{s.title}</span>
                {stamps[i] && <span style={{ fontFamily: WMONO, fontSize: 11, color: WBRAND.muted2 }}>{stamps[i]}</span>}
              </div>
              <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 3, lineHeight: 1.45 }}>{sub}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
import { WIcon } from './icons.jsx';
import { WCoinDot } from './coinicons.jsx';
import { WPill, WMonoNum, WCard } from './primitives.jsx';

// ─── Select field (form-style dropdown, used by Profile + Support) ─
export function SelectField({ value, options, groups, onChange }) {
  const [open, setOpen] = useState(false);
  const renderGroups = groups ?? [{ label: null, options: options ?? [] }];
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', height: 40, padding: '0 14px', borderRadius: 8, background: WBRAND.white, border: `1px solid ${open ? WBRAND.ink : WBRAND.line2}`, cursor: 'pointer', textAlign: 'left' }}>
        <span style={{ flex: 1, fontFamily: WFONT, fontSize: 13, color: WBRAND.ink, fontWeight: 500, letterSpacing: '-0.005em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</span>
        <span style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform .15s ease', display: 'inline-grid', placeItems: 'center' }}>{WIcon.arrowDown(WBRAND.muted)}</span>
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }}/>
          <div style={{ position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 10, padding: 6, zIndex: 50, boxShadow: '0 8px 24px rgba(0,0,0,0.08)', maxHeight: 280, overflowY: 'auto' }}>
            {renderGroups.map((grp, gi) => (
              <div key={gi} style={{ marginTop: gi > 0 ? 4 : 0, paddingTop: gi > 0 ? 4 : 0, borderTop: gi > 0 ? `1px solid ${WBRAND.line}` : 'none' }}>
                {grp.label && <div style={{ fontFamily: WFONT, fontSize: 10, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '6px 10px 4px' }}>{grp.label}</div>}
                {grp.options.map(o => {
                  const on = o === value;
                  return (
                    <button key={o} onClick={() => { onChange(o); setOpen(false); }} style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: 'none', background: on ? WBRAND.surface : 'transparent', cursor: 'pointer', textAlign: 'left', fontFamily: WFONT, fontSize: 12, fontWeight: on ? 700 : 500, color: WBRAND.ink, display: 'flex', alignItems: 'center', justifyContent: 'space-between', letterSpacing: '-0.005em' }}>
                      {o}
                      {on && WIcon.check(WBRAND.ink)}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Transaction row (used in Dashboard + Activity) ───────────
export function WTxRow({ tx, last, onOpen }) {
  const typeIcon = {
    Mint:     <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" stroke={WBRAND.ink} strokeWidth="1.6" /><path d="M12 8v8M8 12h8" stroke={WBRAND.ink} strokeWidth="1.6" strokeLinecap="round" /></svg>,
    Redeem:   <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 4v12m0 0l-4-4m4 4l4-4M4 19h16" stroke={WBRAND.ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
    Deposit:  WIcon.download(WBRAND.ink),
    Withdraw: WIcon.upload(WBRAND.ink),
    Transfer: WIcon.swap(WBRAND.ink),
    Delivery: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M3 7l9-4 9 4v10l-9 4-9-4V7z" stroke={WBRAND.ink} strokeWidth="1.6" strokeLinejoin="round"/><path d="M3 7l9 4 9-4M12 11v10" stroke={WBRAND.ink} strokeWidth="1.6" strokeLinejoin="round"/></svg>,
  };
  const pos = tx.amount > 0;
  const fst = fiatTxStatus(tx);
  const date = tx.ts.slice(0, 10).split('-').reverse().join('/');
  const time = tx.ts.slice(11, 16);

  return (
    <div
      className={onOpen ? 'kz-row' : undefined}
      onClick={() => onOpen && onOpen(tx)}
      onMouseEnter={onOpen ? (e => e.currentTarget.style.background = WBRAND.surface2) : undefined}
      onMouseLeave={onOpen ? (e => e.currentTarget.style.background = 'transparent') : undefined}
      style={{
        display: 'grid',
        gridTemplateColumns: '40px 1.2fr 1fr 1.2fr 1.2fr 1fr 110px',
        gap: 12, padding: '14px 22px', alignItems: 'center',
        borderBottom: last ? 'none' : `1px solid ${WBRAND.line}`,
        cursor: onOpen ? 'pointer' : 'default',
        transition: 'background .12s, transform .15s ease',
      }}>
      <div style={{
        width: 32, height: 32, borderRadius: 8, background: WBRAND.surface,
        display: 'grid', placeItems: 'center',
      }}>{typeIcon[tx.type]}</div>
      <div>
        <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{t(tx.type)}</div>
        <div style={{ fontFamily: WMONO, fontSize: 10, color: WBRAND.muted, marginTop: 2 }}>{tx.id}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <WCoinDot symbol={tx.asset} size={22} />
        <span style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 600, color: WBRAND.ink }}>{tx.asset}</span>
      </div>
      <WMonoNum size={13} weight={500} color={pos ? WBRAND.positive : WBRAND.ink}>
        {pos ? '+' : ''}{wfmt(tx.amount, wdecimals(tx.asset))}
      </WMonoNum>
      <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500 }}>{tx.paid}</span>
      <div>
        <WMonoNum size={12}>{date}</WMonoNum>
        <div style={{ fontFamily: WMONO, fontSize: 10, color: WBRAND.muted, marginTop: 2 }}>{time}</div>
      </div>
      <div>
        {fst ? (
          <WPill tone={fst.tone}>
            {fst.tone === 'positive' && WIcon.check(WBRAND.positive)}
            {t(fst.short[0], fst.short[1])}
          </WPill>
        ) : (
          <WPill tone={tx.status === 'completed' ? 'positive' : tx.status === 'pending' ? 'warn' : 'negative'}>
            {tx.status === 'completed' && WIcon.check(WBRAND.positive)}
            {t(tx.status[0].toUpperCase() + tx.status.slice(1))}
          </WPill>
        )}
      </div>
    </div>
  );
}

// ─── Per-asset action button ──────────────────────────────────
export function AssetActionBtn({ label, onClick, icon, accent = false, disabled = false, compact = false }) {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      title={label}
      style={{
        height: 28, minWidth: compact ? 30 : 76, padding: compact ? '0 7px' : (icon ? '0 10px' : '0 12px'),
        border: `1px solid ${accent ? WBRAND.red : WBRAND.line2}`,
        background: accent ? WBRAND.red : WBRAND.white,
        color: accent ? '#fff' : WBRAND.ink,
        borderRadius: 6,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        fontFamily: WFONT, fontWeight: 600, fontSize: 11,
        letterSpacing: '-0.005em',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4,
        flexShrink: 0,
      }}>
      {icon}
      {!compact && label}
    </button>
  );
}

// ─── Asset selector pill (Mint + Redeem + Withdraw inputs) ────
export function WAssetSelector({ value, options, onChange }) {
  const [open, setOpen] = useState(false);
  const sel = options.find(o => o.symbol === value) ?? options[0];

  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{
        background: WBRAND.white, border: `1px solid ${WBRAND.line2}`,
        borderRadius: 999, padding: '6px 14px 6px 6px',
        display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
      }}>
        <WCoinDot symbol={sel.symbol} size={28}/>
        <span style={{ fontFamily: WFONT, fontWeight: 700, fontSize: 14, color: WBRAND.ink }}>{sel.symbol}</span>
        {WIcon.arrowDown(WBRAND.muted)}
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 40 }}/>
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0,
            background: WBRAND.white, border: `1px solid ${WBRAND.line}`,
            borderRadius: 12, padding: 6, minWidth: 240,
            boxShadow: '0 8px 24px rgba(0,0,0,0.08)', zIndex: 50,
          }}>
            {options.map(o => (
              <button key={o.symbol} onClick={() => { onChange(o.symbol); setOpen(false); }} style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                padding: '8px 10px', borderRadius: 8, border: 'none',
                background: o.symbol === value ? WBRAND.surface : 'transparent',
                cursor: 'pointer', textAlign: 'left',
              }}>
                <WCoinDot symbol={o.symbol} size={26}/>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink }}>{o.symbol}</div>
                  <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 1 }}>{t(o.name)}</div>
                </div>
                <WMonoNum size={12} color={WBRAND.muted}>{wfmt(o.balance ?? 0, wdecimals(o.symbol))}</WMonoNum>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Decorative QR (legacy placeholder) ───────────────────────
export function FauxWebQR() {
  const cells = [];
  const r = 21;
  for (let y = 0; y < r; y++) {
    for (let x = 0; x < r; x++) {
      const on = ((x * 53 + y * 71 + x * y * 3) % 7) > 3
        || (x < 3 && y < 3) || (x > r - 4 && y < 3) || (x < 3 && y > r - 4);
      if (on) cells.push(<rect key={x + ',' + y} x={x * 4} y={y * 4} width={3.5} height={3.5} fill={WBRAND.ink} rx="0.4"/>);
    }
  }
  return <svg viewBox={`0 0 ${r * 4} ${r * 4}`} width="100%" height="100%">{cells}</svg>;
}

// ─── Real, scannable QR for a wallet address (or any string) ───
export function WebQR({ value, color = WBRAND.ink }) {
  const qr = qrcode(0, 'M');           // type 0 = auto-size, error-correction 'M'
  qr.addData(value || '');
  qr.make();
  const count = qr.getModuleCount();
  const cells = [];
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (qr.isDark(row, col)) {
        // 1.04 overlap removes hairline seams between modules when scaled
        cells.push(<rect key={row + '-' + col} x={col} y={row} width={1.04} height={1.04} fill={color}/>);
      }
    }
  }
  return (
    <svg viewBox={`0 0 ${count} ${count}`} width="100%" height="100%" shapeRendering="crispEdges" style={{ display: 'block' }}>
      {cells}
    </svg>
  );
}

// Unified transactions card used on the Dashboard, Deposit and Withdraw.
// `types` limits which transaction types are shown; with more than one type it
// renders Buy/Sell/Deposit/Withdraw filter tabs, and with a single type it acts
// as a locked "my requests" list. Rows open the detail modal when `onOpenTx` is
// given, otherwise they jump to the full transactions list.
const TX_TYPE_LABEL = { Mint: ['Buy', 'Al'], Redeem: ['Sell', 'Sat'], Deposit: ['Deposit', 'Yatır'], Withdraw: ['Withdraw', 'Çek'] };
export function TxHistoryCard({ title, subtitle, types, navigate, onOpenTx, limit = 6 }) {
  const mobile = useIsMobile();
  const allow = (types && types.length) ? types : ['Mint', 'Redeem', 'Deposit', 'Withdraw'];
  const showTabs = allow.length > 1;
  const [sel, setSel] = useState('All');
  const base = WTXS.filter(tx => allow.includes(tx.type));
  const list = (sel === 'All' ? base : base.filter(tx => tx.type === sel)).slice(0, limit);
  const openFn = onOpenTx || (navigate ? (() => navigate('activity')) : undefined);
  const cols = '40px 1.2fr 1fr 1.2fr 1.2fr 1fr 110px';
  return (
    <WCard padding={0}>
      <div style={{ padding: '16px 20px 12px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: WFONT, fontSize: 14, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{title}</div>
          {subtitle && <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{subtitle}</div>}
        </div>
        <button onClick={() => navigate && navigate('activity')} style={{ background: WBRAND.white, border: `1px solid ${WBRAND.line}`, cursor: 'pointer', fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.ink, display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 9, flexShrink: 0 }}>
          {t('All transactions', 'Tüm işlemler')} {WIcon.arrowRight(WBRAND.ink)}
        </button>
      </div>

      {showTabs && (
        <div style={{ display: 'flex', gap: 6, padding: '12px 20px', borderBottom: `1px solid ${WBRAND.line}`, overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {[['All', 'All', 'Tümü'], ...allow.map(ty => [ty, TX_TYPE_LABEL[ty][0], TX_TYPE_LABEL[ty][1]])].map(([id, en, tr2]) => {
            const on = sel === id;
            return (
              <button key={id} onClick={() => setSel(id)} style={{
                padding: '6px 14px', borderRadius: 999, cursor: 'pointer', flexShrink: 0,
                border: `1px solid ${on ? WBRAND.ink : WBRAND.line2}`,
                background: on ? WBRAND.ink : WBRAND.white, color: on ? '#fff' : WBRAND.muted,
                fontFamily: WFONT, fontSize: 12.5, fontWeight: 700, whiteSpace: 'nowrap',
              }}>{t(en, tr2)}</button>
            );
          })}
        </div>
      )}

      <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        <div style={{ minWidth: mobile ? 720 : 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: cols, gap: 12, padding: '10px 22px', borderBottom: `1px solid ${WBRAND.line}`, background: WBRAND.surface2 }}>
            {['', 'Type', 'Asset', 'Amount', 'Counterparty', 'Date', 'Status'].map((h, i) => (
              <div key={i} style={{ fontFamily: WFONT, fontSize: 10, fontWeight: 700, color: WBRAND.muted, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{h ? t(h) : h}</div>
            ))}
          </div>
          {list.length === 0
            ? <div style={{ padding: '32px 22px', textAlign: 'center', fontFamily: WFONT, fontSize: 12.5, color: WBRAND.muted }}>{t('No transactions yet', 'Henüz işlem yok')}</div>
            : list.map((tx, i, arr) => <WTxRow key={tx.id} tx={tx} last={i === arr.length - 1} onOpen={openFn}/>)}
        </div>
      </div>
    </WCard>
  );
}

// Proof of Reserve strip — moved off the dashboard; shown under Support so it
// lives with the platform's trust/verification material.
export function ProofOfReserveCard() {
  const rows = [
    { k: t('Tokens in circulation'), v: '142,718.4203 AGOLD' },
    { k: t('Physical gold reserve'), v: '142.72 kg' },
    { k: t('Last audit'), v: t('May 28, 2026', '28 May 2026') },
    { k: t('Reserve ratio'), v: '100.00%' },
  ];
  return (
    <WCard padding={0}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, padding: '18px 22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 260px', minWidth: 0 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: WBRAND.surface, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{WIcon.vault()}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontFamily: WFONT, fontSize: 14, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{t('Proof of Reserve')}</span>
              <WPill tone="positive">{WIcon.check(WBRAND.positive)} {t('Verified')}</WPill>
            </div>
            <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>Ahlatcı Metal Refinery FZCO · {t('audited by Bureau Veritas')}</div>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28 }}>
          {rows.map((r, i) => (
            <div key={i}>
              <div style={{ fontFamily: WFONT, fontSize: 10, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{r.k}</div>
              <WMonoNum size={13} style={{ marginTop: 3, display: 'block' }}>{r.v}</WMonoNum>
            </div>
          ))}
        </div>
        <button style={{ marginLeft: 'auto', padding: '11px 14px', borderRadius: 8, background: WBRAND.surface, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontFamily: WFONT, fontSize: 12, fontWeight: 600, color: WBRAND.ink, flexShrink: 0 }}>
          <span>{t('View proof-of-reserves report')}</span>
          {WIcon.external(WBRAND.muted)}
        </button>
      </div>
    </WCard>
  );
}

// ─── One-time code step (2FA) ─────────────────────────────────
// Same look as the withdrawal verification: channel card, six digit boxes,
// resend link and expiry countdown. Used for bank-account add/remove.
export function WOtpStep({ channel, code, setCode, purpose }) {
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
    <div>
      <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, lineHeight: 1.5 }}>
        {t('Enter the 6-digit code we sent to')} <strong style={{ color: WBRAND.ink }}>{masked}</strong> {purpose}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10, marginTop: 14 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.ink }}>{t('Code sent via')} {channel === 'email' ? t('email') : t('SMS')}</div>
          <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 1 }}>{masked}</div>
        </div>
        <WPill tone="neutral">2FA</WPill>
      </div>
      <div style={{ display: 'flex', gap: mobile ? 7 : 8, justifyContent: 'space-between', marginTop: 16 }}>
        {code.map((d, i) => (
          <input
            key={i}
            ref={el => refs.current[i] = el}
            value={d}
            inputMode="numeric"
            maxLength={1}
            aria-label={`${t('Digit')} ${i + 1}`}
            onChange={e => setDigit(i, e.target.value)}
            onKeyDown={e => onKey(i, e)}
            autoFocus={i === 0}
            style={{ flex: 1, minWidth: 0, width: 'auto', height: 56, borderRadius: 10, textAlign: 'center', border: `1.5px solid ${d ? WBRAND.ink : WBRAND.line2}`, background: WBRAND.white, outline: 'none', fontFamily: WMONO, fontSize: mobile ? 20 : 22, fontWeight: 600, color: WBRAND.ink, boxSizing: 'border-box' }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10 }}>
        <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted }}>{t("Didn't get it?")}</span>
        <button style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.red }}>{t('Resend code')}</button>
        <span style={{ marginLeft: 'auto', fontSize: 11, color: WBRAND.muted2 }}><WCountdown seconds={299} prefix={t('expires in ')}/></span>
      </div>
    </div>
  );
}
