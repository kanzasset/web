import { useState, useEffect, useMemo } from 'react';
import { WBRAND, WFONT, WMONO, wfmt, wparse, wdecimals, wregroup, wamount, WRATES, WBALANCES, WMETA, WTXS, wMakePriceData, wCounterparts } from '../lib/index.js';
import { WIcon } from '../components/icons.jsx';
import { AGOLDMark } from '../components/coinicons.jsx';
import { WCard, WPrimary, WSecondary, WEyebrow, WNum, WMonoNum, WPill } from '../components/primitives.jsx';
import { WPriceChart, WRangeTabs, WQuoteCountdown } from '../components/charts.jsx';
import { WAssetSelector, WTimeline } from '../components/shared.jsx';
import { useIsMobile, useElementWidth } from '../lib/useResponsive.js';
import { t, tf, getLang } from '../lib/i18n.js';
import { FEES_CONFIG, tradeQuote, pctLabel } from '../lib/feesConfig.js';

// Fixed AGOLD chip (mirrors the rounded asset chip used in the pay/receive boxes)
function AGOLDChip() {
  return (
    <div style={{ background: WBRAND.white, color: WBRAND.ink, border: `1px solid ${WBRAND.line2}`, borderRadius: 999, padding: '6px 14px 6px 6px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
      <AGOLDMark size={28}/>
      <span style={{ fontFamily: WFONT, fontWeight: 700, fontSize: 14 }}>AGOLD</span>
    </div>
  );
}

export function WebTrade({ navigate, onOpenTx, initialSide = 'buy' }) {
  const mobile = useIsMobile();
  // Measure the real available width so we keep the form + chart side-by-side as
  // long as they physically fit (grows when the sidebar is collapsed), and only
  // stack when the right pane can no longer shrink to fit.
  const [gridRef, gw] = useElementWidth();
  const twoCol = !mobile && (gw === 0 || gw >= 840);
  const paneW = twoCol ? Math.max(0, gw - 500) : gw;
  // Right-pane adaptive density.
  const ohlc2      = paneW > 0 && paneW < 430;
  const showType   = paneW === 0 || paneW >= 380;
  const showValue  = paneW === 0 || paneW >= 470;
  const compactSt  = paneW > 0 && paneW < 430;
  const recentColDefs = [
    { w: '1.1fr', h: 'Date',  show: true },
    { w: '0.8fr', h: 'Type',  show: showType },
    { w: '1.1fr', h: 'AGOLD', show: true },
    { w: '1fr',   h: 'Value', show: showValue },
    { w: compactSt ? '34px' : '110px', h: compactSt ? '' : 'Status', show: true },
  ].filter(c => c.show);
  const recentCols = recentColDefs.map(c => c.w).join(' ');
  const [side, setSide] = useState(initialSide === 'sell' ? 'sell' : 'buy');
  const [amount, setAmount] = useState('');
  const [range, setRange] = useState('3M');
  const [confirming, setConfirming] = useState(false);

  // Buy: spend a non-AGOLD asset to receive AGOLD. Sell: spend AGOLD to receive a non-AGOLD asset.
  // Only AGOLD's allowed counterparts (fiat + USDT/USDC) can appear here.
  const agoldCounterparts = wCounterparts('AGOLD');
  const buySources  = agoldCounterparts.filter(s => WBALANCES[s] > 0)
    .map(s => ({ symbol: s, name: WMETA[s].name, balance: WBALANCES[s], rate: WRATES[s] / WRATES.AGOLD }));
  const sellTargets = agoldCounterparts
    .map(s => ({ symbol: s, name: WMETA[s].name, balance: WBALANCES[s], rate: WRATES.AGOLD / WRATES[s] }));

  const [from, setFrom] = useState(buySources[0]);   // buy: asset you pay with
  const [to, setTo]     = useState(sellTargets[0]);  // sell: asset you receive

  const switchTo = (s) => { if (s === side) return; setSide(s); setAmount(''); };
  const flip = () => switchTo(side === 'buy' ? 'sell' : 'buy');

  const paySymbol  = side === 'sell' ? 'AGOLD' : from.symbol;
  const recvSymbol = side === 'buy' ? 'AGOLD' : to.symbol;
  // Switching the pay asset re-applies its precision to what was typed.
  useEffect(() => { setAmount(a => wregroup(a, paySymbol)); }, [paySymbol]);
  const amt = wparse(amount);
  // Commission and any conversion fee are deducted from what is received (feesConfig.js).
  const fees = tradeQuote(paySymbol, recvSymbol, amt);
  const out = fees.out;
  const lang = getLang();

  // The non-AGOLD asset drives the chart quote + fee panel
  const counter   = side === 'buy' ? from : to;
  const quote     = counter.symbol;
  const quoteRate = WRATES[quote] || 1;
  const priceData = wMakePriceData(90);
  const quotedData = priceData.map(d => ({ t: d.t, v: d.v / quoteRate }));
  const spot = WRATES.AGOLD / quoteRate;
  const first = quotedData[0].v;
  const diff = spot - first;
  const pct = (diff / first) * 100;
  const vals = quotedData.map(d => d.v);
  const openV = vals[0], high = Math.max(...vals), low = Math.min(...vals);
  const isFiat = ['USDT', 'USDC', 'USD'].includes(quote);
  const px = (v, d = 2) => `${isFiat ? '$' : ''}${wfmt(v, d)}${isFiat ? '' : ' ' + quote}`;

  // Pay / receive box config
  const payBalance = side === 'sell' ? WBALANCES.AGOLD : from.balance;
  const outDecimals = wdecimals(recvSymbol);
  const insufficient = amt > payBalance + 1e-9;
  const canSubmit = out > 0 && !insufficient;

  // Recent trades = both buys (Mint) and sells (Redeem), regardless of the current side.
  const recent = WTXS.filter(x => x.type === 'Mint' || x.type === 'Redeem').slice(0, 5);

  return (
    <div style={{ padding: mobile ? '18px 16px 40px' : '28px 32px 48px', overflowY: 'auto', overflowX: 'hidden', height: '100%', boxSizing: 'border-box', position: 'relative' }}>

      <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: twoCol ? '480px 1fr' : '1fr', gap: mobile ? 16 : 20, alignItems: 'start' }}>

        {/* Left: form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, width: '100%', maxWidth: (!twoCol && !mobile) ? 600 : 'none' }}>

          {/* Buy / Sell toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, padding: 4, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 12 }}>
            {[
              { id: 'buy',  label: t('Buy'),  bg: 'linear-gradient(180deg, #18A765, #0F7A47)' },
              { id: 'sell', label: t('Sell'), bg: 'linear-gradient(180deg, #D4202B, #A8161F)' },
            ].map(opt => {
              const on = side === opt.id;
              return (
                <button key={opt.id} onClick={() => switchTo(opt.id)} style={{ padding: '13px 16px', border: 'none', cursor: 'pointer', background: on ? opt.bg : 'transparent', color: on ? '#fff' : WBRAND.ink, borderRadius: 8, textAlign: 'center', boxShadow: on ? '0 1px 0 rgba(255,255,255,0.14) inset' : 'none' }}>
                  <div style={{ fontFamily: WFONT, fontWeight: 800, fontSize: 15, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{opt.label}</div>
                </button>
              );
            })}
          </div>

          {/* Swap card — remounts (and flips in) whenever the side changes */}
          <div key={side} className="kz-flip">
          <WCard padding={0}>
            <div style={{ padding: mobile ? '18px 16px 22px' : '22px 24px 26px' }}>
              <WEyebrow>{t('You pay')}</WEyebrow>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
                <input value={amount} onChange={e => setAmount(wregroup(e.target.value, paySymbol))} inputMode="decimal" placeholder="0" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', padding: 0, margin: 0, fontFamily: WFONT, fontWeight: 800, fontSize: 36, color: WBRAND.ink, letterSpacing: '-0.035em', width: 0, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}/>
                {side === 'buy'
                  ? <WAssetSelector value={from.symbol} options={buySources} onChange={s => setFrom(buySources.find(x => x.symbol === s))}/>
                  : <AGOLDChip/>}
              </div>
              {/* Balance + quick-percent chips on their own rows so long
                  balances never collide with the chips */}
              <div style={{ fontFamily: WFONT, fontSize: 12, color: insufficient ? WBRAND.red : WBRAND.muted, marginTop: 12 }}>
                {t('Balance')}: <WMonoNum size={12} color={insufficient ? WBRAND.red : WBRAND.ink}>{wfmt(payBalance, wdecimals(paySymbol))}</WMonoNum> {paySymbol}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {[25, 50, 75].map(p => (
                  <button key={p} onClick={() => setAmount(wamount(payBalance * p / 100, paySymbol))} style={{ background: WBRAND.surface, border: 'none', cursor: 'pointer', padding: '6px 12px', borderRadius: 7, fontFamily: WFONT, fontSize: 11, fontWeight: 600, color: WBRAND.ink }}>{p}%</button>
                ))}
                <button onClick={() => setAmount(wamount(payBalance, paySymbol))} style={{ background: WBRAND.redSoft, border: 'none', cursor: 'pointer', padding: '6px 12px', borderRadius: 7, fontFamily: WFONT, fontSize: 11, fontWeight: 700, color: WBRAND.red }}>{t('MAX')}</button>
              </div>
            </div>

            {/* Two-way swap button */}
            <div style={{ borderTop: `1px solid ${WBRAND.line}`, position: 'relative' }}>
              <button onClick={flip} title={t('Switch direction')} style={{ position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)', width: 32, height: 32, borderRadius: 16, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, display: 'grid', placeItems: 'center', zIndex: 1, cursor: 'pointer', padding: 0, color: WBRAND.ink }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M7 4v13m0 0l-3-3m3 3l3-3M17 20V7m0 0l-3 3m3-3l3 3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>

            <div style={{ padding: mobile ? '24px 16px 18px' : '28px 24px 22px', background: WBRAND.surface2, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }}>
              <WEyebrow>{t('You receive')}</WEyebrow>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
                <div style={{ flex: 1, fontFamily: WFONT, fontWeight: 800, fontSize: 36, color: WBRAND.ink, letterSpacing: '-0.035em', fontVariantNumeric: 'tabular-nums', minWidth: 0, overflow: 'hidden' }}>{wfmt(out, outDecimals)}</div>
                {side === 'buy'
                  ? <AGOLDChip/>
                  : <WAssetSelector value={to.symbol} options={sellTargets} onChange={s => setTo(sellTargets.find(x => x.symbol === s))}/>}
              </div>
              <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 8 }}>
                {side === 'buy'
                  ? <>{t('Equivalent to')} <WMonoNum size={12}>{wfmt(out, wdecimals('AGOLD'))} g</WMonoNum> {t('of physical gold')}</>
                  : t('Settles to your Kanzasset {sym} balance instantly').replace('{sym}', to.symbol)}
              </div>
            </div>
          </WCard>
          </div>

          {/* Quote details */}
          <WCard padding={0}>
            <div style={{ padding: '16px 22px 8px', borderBottom: `1px solid ${WBRAND.line}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{t('Quote details')}</div>
                  <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{t('Refreshes every 10 seconds')}</div>
                </div>
                <WQuoteCountdown seconds={10}/>
              </div>
            </div>
            <div style={{ padding: '4px 22px 8px' }}>
              {[
                { l: t('Spot rate'), sub: t('The price includes our dealing margin.', 'Fiyata işlem marjımız dahildir.'), v: side === 'buy' ? `1 AGOLD = ${wfmt(WRATES.AGOLD)} USDT` : `1 AGOLD = ${wfmt(to.rate, wdecimals(to.symbol))} ${to.symbol}` },
                { l: tf('Commission ({pct})', { pct: pctLabel(FEES_CONFIG.trade_commission_pct, lang) }, 'Komisyon ({pct})'), v: `${wfmt(fees.commission, wdecimals(paySymbol))} ${paySymbol}` },
                ...(fees.hasConversion ? [{ l: tf('Conversion fee ({pct})', { pct: pctLabel(FEES_CONFIG.conversion_fee_pct, lang) }, 'Çevrim ücreti ({pct})'), v: `${wfmt(fees.conversion, wdecimals(paySymbol))} ${paySymbol}` }] : []),
                { l: t('Estimated total', 'Tahmini toplam'), v: `${wfmt(fees.total, wdecimals(paySymbol))} ${paySymbol}` },
                { l: t('Settlement'), v: side === 'buy' ? t('Instant on-chain') : t('Instant to balance') },
              ].map((r, i, arr) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500 }}>{r.l}</span>
                    {r.sub && <span style={{ display: 'block', fontFamily: WFONT, fontSize: 10.5, color: WBRAND.muted2, marginTop: 1 }}>{r.sub}</span>}
                  </span>
                  <span style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 600, color: WBRAND.ink, fontVariantNumeric: 'tabular-nums' }}>{r.v}</span>
                </div>
              ))}
            </div>
          </WCard>

          <WPrimary size="lg" tone={side === 'buy' ? 'green' : 'red'} onClick={() => canSubmit && setConfirming(true)} disabled={!canSubmit} style={{ width: '100%', justifyContent: 'center' }}>
            {side === 'buy'
              ? `${t('Buy')} ${wfmt(out, wdecimals('AGOLD'))} AGOLD`
              : `${t('Sell')} ${wfmt(amt, wdecimals('AGOLD'))} AGOLD`}
          </WPrimary>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.redSoft, borderRadius: 10 }}>
            <div style={{ width: 18, height: 18, borderRadius: 9, background: WBRAND.red, color: WBRAND.onBrand, display: 'grid', placeItems: 'center', flexShrink: 0, fontFamily: WFONT, fontSize: 11, fontWeight: 800 }}>!</div>
            <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.ink, lineHeight: 1.5 }}>
              {t('AGOLD is backed 1:1 by physical gold custodied at the Ahlatcı Metal Refinery FZCO vault.')} <span style={{ color: WBRAND.red, fontWeight: 700, cursor: 'pointer' }}>{t('Read full terms')}</span>
            </div>
          </div>
        </div>

        {/* Right: chart + recent */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <WCard padding={0}>
            <div style={{ padding: mobile ? '14px 16px 12px' : '18px 24px 14px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>AGOLD / {quote}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
                  <WNum size={26} weight={800} style={{ letterSpacing: '-0.025em' }}>{px(spot)}</WNum>
                  <span style={{ fontFamily: WFONT, fontSize: 13, color: pct >= 0 ? WBRAND.positive : WBRAND.red, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {pct >= 0 ? '+' : ''}{wfmt(diff, 2)} ({pct >= 0 ? '+' : ''}{wfmt(pct, 2)}%)
                  </span>
                </div>
              </div>
              <WRangeTabs value={range} onChange={setRange}/>
            </div>
            <div style={{ padding: '12px 16px 18px' }}>
              <WPriceChart data={quotedData} height={280}/>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: ohlc2 ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', borderTop: `1px solid ${WBRAND.line}` }}>
              {[
                { l: t('Open', 'Açılış'),       v: px(openV) },
                { l: t('High'),       v: px(high) },
                { l: t('Low'),        v: px(low) },
                { l: t('Volume 24h'), v: '$8.41M' },
              ].map((k, i) => (
                <div key={i} style={{ padding: '12px 20px', borderRight: (ohlc2 ? i % 2 === 0 : i < 3) ? `1px solid ${WBRAND.line}` : 'none', borderTop: ohlc2 && i >= 2 ? `1px solid ${WBRAND.line}` : 'none' }}>
                  <div style={{ fontFamily: WFONT, fontSize: 10, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{k.l}</div>
                  <WMonoNum size={14} style={{ marginTop: 4, display: 'block' }}>{k.v}</WMonoNum>
                </div>
              ))}
            </div>
          </WCard>

          <WCard padding={0}>
            <div style={{ padding: '16px 22px 12px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{t('Your recent trades')}</div>
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{t('Last 30 days')}</div>
              </div>
              <button onClick={() => navigate('activity')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: WFONT, fontSize: 11, fontWeight: 700, color: WBRAND.red, display: 'flex', alignItems: 'center', gap: 4 }}>
                {t('View all')} {WIcon.arrowRight(WBRAND.red)}
              </button>
            </div>
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <div style={{ display: 'grid', gridTemplateColumns: recentCols, gap: 12, padding: '10px 22px', borderBottom: `1px solid ${WBRAND.line}`, background: WBRAND.surface2 }}>
              {recentColDefs.map((c, i) => (
                <div key={i} style={{ fontFamily: WFONT, fontSize: 10, fontWeight: 700, color: WBRAND.muted, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{c.h ? t(c.h) : ''}</div>
              ))}
            </div>
            {recent.map((tx, i, arr) => {
              const isBuy = tx.type === 'Mint';
              const done = tx.status === 'completed';
              return (
              <div key={tx.id}
                onClick={() => onOpenTx && onOpenTx(tx)}
                onMouseEnter={onOpenTx ? (e => e.currentTarget.style.background = WBRAND.surface2) : undefined}
                onMouseLeave={onOpenTx ? (e => e.currentTarget.style.background = 'transparent') : undefined}
                style={{ display: 'grid', gridTemplateColumns: recentCols, gap: 12, padding: '12px 22px', alignItems: 'center', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}`, cursor: onOpenTx ? 'pointer' : 'default', transition: 'background .12s' }}>
                <div>
                  <WMonoNum size={12}>{tx.ts.slice(0, 10)}</WMonoNum>
                  <div style={{ fontFamily: WMONO, fontSize: 10, color: WBRAND.muted, marginTop: 2 }}>{tx.ts.slice(11, 16)}</div>
                </div>
                {showType && <span style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: isBuy ? WBRAND.positive : WBRAND.ink }}>{isBuy ? t('Buy') : t('Sell')}</span>}
                <WMonoNum size={12} color={isBuy ? WBRAND.positive : WBRAND.ink} weight={500}>{isBuy ? '+' : '−'}{wfmt(Math.abs(tx.amount), wdecimals('AGOLD'))} AGOLD</WMonoNum>
                {showValue && <WMonoNum size={12} color={WBRAND.muted}>{tx.paid}</WMonoNum>}
                {compactSt
                  ? <span title={t(done ? 'Completed' : 'Pending')} style={{ justifySelf: 'start', width: 9, height: 9, borderRadius: 5, background: done ? WBRAND.positive : WBRAND.warn }}/>
                  : <WPill tone={done ? 'positive' : 'warn'} style={{ justifySelf: 'start' }}>{t(tx.status[0].toUpperCase() + tx.status.slice(1))}</WPill>}
              </div>
              );
            })}
            </div>
          </WCard>
        </div>
      </div>

      {confirming && (
        <TradeProgressModal
          side={side}
          amt={amt}
          out={out}
          asset={side === 'buy' ? from : to}
          onClose={() => setConfirming(false)}
          onTrack={() => { setConfirming(false); navigate('activity'); }}
        />
      )}
    </div>
  );
}

// Lightweight CSS confetti burst — celebrates a completed trade.
function KzConfetti() {
  const pieces = useMemo(() => {
    const colors = ['#D4202B', '#E8C97B', '#0F7A47', '#D9A441', '#24252C', '#F6D77B'];
    return Array.from({ length: 28 }, (_, i) => ({
      left: Math.random() * 100,
      delay: Math.random() * 0.3,
      dur: 1.1 + Math.random() * 0.9,
      w: 5 + Math.random() * 5,
      c: colors[i % colors.length],
      drift: (Math.random() - 0.5) * 140,
      rot: 140 + Math.random() * 360,
    }));
  }, []);
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', borderRadius: 16 }}>
      {pieces.map((p, i) => (
        <span key={i} style={{
          position: 'absolute', top: -12, left: `${p.left}%`,
          width: p.w, height: p.w * 0.62, background: p.c, borderRadius: 1.5,
          '--kz-drift': `${p.drift}px`, '--kz-rot': `${p.rot}deg`,
          animation: `kzConfetti ${p.dur}s ease-in ${p.delay}s forwards`,
        }}/>
      ))}
    </div>
  );
}

function TradeProgressModal({ side, amt, out, asset, onClose, onTrack }) {
  const mobile = useIsMobile();
  const STEPS = side === 'buy'
    ? [
        { id: 'submitted',  title: t('Order received'),       sub: t('Order accepted and queued') },
        { id: 'locked',     title: t('Payment locked'),       sub: () => `${wfmt(amt, wdecimals(asset.symbol))} ${asset.symbol} ${t('reserved from balance')}` },
        { id: 'processing', title: t('Processing on-chain'),  sub: t('Issuing your gold tokens') },
        { id: 'done',       title: t('AGOLD credited'),        sub: () => `${wfmt(out, wdecimals('AGOLD'))} AGOLD ${t('credited to your wallet')}` },
      ]
    : [
        { id: 'submitted', title: t('Order received'),     sub: t('Order accepted and queued') },
        { id: 'settling',  title: t('Settling to balance'), sub: () => `${t('Converting at')} 1 AGOLD = ${wfmt(asset.rate, wdecimals(asset.symbol))} ${asset.symbol}` },
        { id: 'credited',  title: t('Funds credited'),      sub: () => `${wfmt(out, wdecimals(asset.symbol))} ${asset.symbol} ${t('added to your wallet')}` },
        { id: 'done',      title: t('Finalising sale'),     sub: () => `${wfmt(amt, wdecimals('AGOLD'))} ${t('AGOLD removed from circulation')}` },
      ];
  const [active, setActive] = useState(0);
  const [stamps, setStamps] = useState({});
  const ref = (side === 'buy' ? 'BY-' : 'SL-') + Math.floor(100000 + Math.random() * 899999);

  useEffect(() => {
    const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setStamps(s => ({ ...s, 0: now() }));
    const delays = side === 'buy' ? [900, 1700, 6700] : [900, 1900, 3000];
    const timers = delays.map((d, i) => setTimeout(() => { setActive(i + 1); setStamps(s => ({ ...s, [i + 1]: now() })); }, d));
    return () => timers.forEach(clearTimeout);
  }, []);

  const done = active >= STEPS.length - 1;
  const headAmount = side === 'buy' ? `${wfmt(out, wdecimals('AGOLD'))} AGOLD` : `${wfmt(out, wdecimals(asset.symbol))} ${asset.symbol}`;
  const headLabel = done
    ? (side === 'buy' ? t('Buy complete') : t('Sell complete'))
    : (side === 'buy' ? t('Buying') : t('Selling'));

  return (
    <div onClick={done ? onClose : undefined} style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: mobile ? 12 : 24,
    }}>
      <div onClick={e => e.stopPropagation()} className="kz-pop" style={{
        width: mobile ? '100%' : 440, maxWidth: '100%', background: WBRAND.white,
        borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', overflow: 'hidden',
        position: 'relative',
      }}>
        {done && <KzConfetti/>}
        <div style={{ padding: mobile ? '16px 16px 14px' : '22px 24px 18px', borderBottom: `1px solid ${WBRAND.line}` }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AGOLDMark size={40}/>
              <div>
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{headLabel}</div>
                <div style={{ fontFamily: WFONT, fontSize: 18, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em', marginTop: 2 }}>{headAmount}</div>
              </div>
            </div>
            <WMonoNum size={11} color={WBRAND.muted2}>{ref}</WMonoNum>
          </div>
        </div>

        <div style={{ padding: mobile ? '16px 16px 8px' : '20px 24px 8px' }}>
          <WTimeline steps={STEPS} active={active} stamps={stamps} done={done}/>
        </div>

        <div style={{ padding: mobile ? '8px 16px 16px' : '8px 24px 22px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {done ? (
            <>
              <WPrimary size="lg" onClick={onTrack} style={{ width: '100%', justifyContent: 'center' }}>{t('Track in Activity')}</WPrimary>
              <WSecondary size="lg" onClick={onClose} style={{ width: '100%', justifyContent: 'center', height: 52 }}>{t('Done')}</WSecondary>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '14px 0', fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 600 }}>
              {t('You can safely close this — settlement continues in the background.')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
