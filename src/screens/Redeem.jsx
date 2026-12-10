import { useState, useEffect } from 'react';
import { WBRAND, WFONT, WMONO, wfmt, wparse, wdecimals, wregroup, wfloor, wamount, WRATES, WBALANCES, WMETA, WTXS, wMakePriceData, DELIVERY_STAGES, wCounterparts } from '../lib/index.js';
import { WIcon } from '../components/icons.jsx';
import { AGOLDMark } from '../components/coinicons.jsx';
import { WCard, WPrimary, WSecondary, WEyebrow, WNum, WMonoNum, WPill } from '../components/primitives.jsx';
import { WPriceChart, WRangeTabs, WQuoteCountdown } from '../components/charts.jsx';
import { WAssetSelector, WTimeline, SelectField } from '../components/shared.jsx';
import { DeliveryAddressModal } from '../components/destinations.jsx';
import { getDeliveryAddresses, getDefaultDeliveryId } from '../lib/destinations.js';
import { t } from '../lib/i18n.js';
import { useIsMobile, useMediaQuery, useElementWidth } from '../lib/useResponsive.js';

function RedeemDigital({ targets, to, setTo, navigate }) {
  const mobile = useIsMobile();
  const [amount, setAmount] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const out = wfloor(wparse(amount) * to.rate, to.symbol);

  return (
    <>
      <WCard padding={0}>
        <div style={{ padding: '22px 24px 20px', minHeight: 140, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <WEyebrow>{t('You redeem')}</WEyebrow>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, fontWeight: 600 }}>{t('Minimum redeem')} · <WMonoNum size={11} color={WBRAND.ink}>1</WMonoNum> AGOLD</span>
              <button onClick={() => setInfoOpen(true)} title={t('Redeem rules')} style={{ width: 20, height: 20, borderRadius: 10, border: `1px solid ${WBRAND.line2}`, background: WBRAND.white, cursor: 'pointer', display: 'grid', placeItems: 'center', color: WBRAND.muted, padding: 0, flexShrink: 0 }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M12 11v6M12 7.5v.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.5"/></svg>
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
            <input value={amount} onChange={e => setAmount(wregroup(e.target.value, 'AGOLD'))} inputMode="decimal" placeholder="0" style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', padding: 0, margin: 0, fontFamily: WFONT, fontWeight: 800, fontSize: 36, color: WBRAND.ink, letterSpacing: '-0.035em', width: 0, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}/>
            <div style={{ background: WBRAND.white, color: WBRAND.ink, border: `1px solid ${WBRAND.line2}`, borderRadius: 999, padding: '6px 14px 6px 6px', display: 'flex', alignItems: 'center', gap: 10 }}>
              <AGOLDMark size={28}/>
              <span style={{ fontFamily: WFONT, fontWeight: 700, fontSize: 14 }}>AGOLD</span>
            </div>
          </div>
          <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
            <span>{t('Balance')}: <WMonoNum size={12}>{wfmt(WBALANCES.AGOLD, wdecimals('AGOLD'))}</WMonoNum> AGOLD</span>
            <span style={{ display: 'flex', gap: 6 }}>
              {[25, 50, 75].map(p => (
                <button key={p} onClick={() => setAmount(wamount(WBALANCES.AGOLD * p / 100, 'AGOLD'))} style={{ background: WBRAND.surface, border: 'none', cursor: 'pointer', padding: '2px 8px', borderRadius: 6, fontFamily: WFONT, fontSize: 11, fontWeight: 600, color: WBRAND.ink }}>{p}%</button>
              ))}
              <button onClick={() => setAmount(wamount(WBALANCES.AGOLD, 'AGOLD'))} style={{ background: WBRAND.redSoft, border: 'none', cursor: 'pointer', padding: '2px 8px', borderRadius: 6, fontFamily: WFONT, fontSize: 11, fontWeight: 700, color: WBRAND.red }}>{t('MAX')}</button>
            </span>
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${WBRAND.line}`, position: 'relative' }}>
          <div style={{ position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)', width: 32, height: 32, borderRadius: 16, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, display: 'grid', placeItems: 'center', zIndex: 1 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 5v14m0 0l-5-5m5 5l5-5" stroke={WBRAND.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
        </div>

        <div style={{ padding: '22px 24px 22px', background: WBRAND.surface2, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }}>
          <WEyebrow>{t('You receive')}</WEyebrow>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
            <div style={{ flex: 1, fontFamily: WFONT, fontWeight: 800, fontSize: 36, color: WBRAND.ink, letterSpacing: '-0.035em', fontVariantNumeric: 'tabular-nums' }}>{wfmt(out, wdecimals(to.symbol))}</div>
            <WAssetSelector value={to.symbol} options={targets} onChange={s => setTo(targets.find(x => x.symbol === s))}/>
          </div>
          <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 8 }}>
            {t('Settles to your Kanzasset {sym} balance instantly').replace('{sym}', to.symbol)}
          </div>
        </div>
      </WCard>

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
            { l: 'Spot rate',  v: `1 AGOLD = ${wfmt(to.rate, wdecimals(to.symbol))} ${to.symbol}` },
            { l: 'Redeem fee', v: t('0.00% — promotional') },
            { l: 'Settlement', v: t('Instant to balance') },
          ].map((r, i, arr) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
              <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500 }}>{t(r.l)}</span>
              <span style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 600, color: WBRAND.ink, fontVariantNumeric: 'tabular-nums' }}>{r.v}</span>
            </div>
          ))}
        </div>
      </WCard>

      <WPrimary size="lg" onClick={() => out > 0 && setRedeeming(true)} disabled={out <= 0} style={{ width: '100%', justifyContent: 'center' }}>
        {t('Redeem')} {wfmt(out, wdecimals(to.symbol))} {to.symbol}
      </WPrimary>

      {redeeming && (
        <RedeemDigitalModal
          burn={wparse(amount)}
          out={out}
          to={to}
          onClose={() => setRedeeming(false)}
          onTrack={() => { setRedeeming(false); navigate && navigate('activity'); }}
        />
      )}
      {infoOpen && (
        <div onClick={() => setInfoOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: mobile ? 12 : 24 }}>
          <div onClick={e => e.stopPropagation()} className="kz-pop" style={{ width: mobile ? '100%' : 420, maxWidth: '100%', background: WBRAND.white, borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)' }}>
            <div style={{ padding: '22px 24px 16px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: WBRAND.surface, display: 'grid', placeItems: 'center' }}>
                  <AGOLDMark size={24}/>
                </div>
                <h2 style={{ margin: 0, fontFamily: WFONT, fontSize: 18, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{t('Digital redeem rules')}</h2>
              </div>
              <button onClick={() => setInfoOpen(false)} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', flexShrink: 0, background: WBRAND.surface, cursor: 'pointer', color: WBRAND.ink, display: 'grid', placeItems: 'center' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div style={{ padding: '18px 24px 8px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { t: t('Minimum 1 AGOLD'), d: t('Digital redemption starts at 1 AGOLD — equal to 1 gram of vaulted gold.') },
                { t: t('Fractional amounts allowed'), d: t('Unlike physical delivery, you can redeem any amount from 1 AGOLD upward, including fractions (e.g. 1.5, 12.25).') },
                { t: t('Instant settlement'), d: t('Funds are credited to your Kanzasset {sym} balance immediately at the live rate.').replace('{sym}', to.symbol) },
              ].map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 12 }}>
                  <div style={{ width: 22, height: 22, borderRadius: 11, background: WBRAND.redSoft, color: WBRAND.red, display: 'grid', placeItems: 'center', flexShrink: 0, fontFamily: WFONT, fontSize: 11, fontWeight: 800 }}>{i + 1}</div>
                  <div>
                    <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{r.t}</div>
                    <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 3, lineHeight: 1.5 }}>{r.d}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ padding: '16px 24px 20px' }}>
              <WPrimary size="lg" onClick={() => setInfoOpen(false)} style={{ width: '100%', justifyContent: 'center' }}>{t('Got it')}</WPrimary>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function RedeemDigitalModal({ burn, out, to, onClose, onTrack }) {
  const mobile = useIsMobile();
  const STEPS = [
    { id: 'submitted', title: t('Redeem request received'), sub: t('Order accepted and queued') },
    { id: 'settling',  title: t('Settling to balance'),     sub: () => `${t('Converting at')} 1 AGOLD = ${wfmt(to.rate, wdecimals(to.symbol))} ${to.symbol}` },
    { id: 'credited',  title: t('Funds credited'),          sub: () => `${wfmt(out, wdecimals(to.symbol))} ${to.symbol} ${t('added to your wallet')}` },
    { id: 'burning',   title: t('Burning AGOLD'),            sub: () => `${wfmt(burn, wdecimals('AGOLD'))} ${t('AGOLD removed from circulation')}` },
  ];
  const [active, setActive] = useState(0);
  const [stamps, setStamps] = useState({});
  const ref = 'RD-' + Math.floor(100000 + Math.random() * 899999);

  useEffect(() => {
    const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setStamps(s => ({ ...s, 0: now() }));
    const delays = [900, 1900, 3000];
    const timers = delays.map((d, i) =>
      setTimeout(() => { setActive(i + 1); setStamps(s => ({ ...s, [i + 1]: now() })); }, d)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const done = active >= STEPS.length - 1;

  return (
    <div onClick={done ? onClose : undefined} style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: mobile ? 12 : 24,
    }}>
      <div onClick={e => e.stopPropagation()} className="kz-pop" style={{
        width: mobile ? '100%' : 440, maxWidth: '100%', background: WBRAND.white,
        borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', overflow: 'hidden',
      }}>
        <div style={{ padding: '22px 24px 18px', borderBottom: `1px solid ${WBRAND.line}` }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AGOLDMark size={40}/>
              <div>
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{done ? t('Redeem complete') : t('Redeeming')}</div>
                <div style={{ fontFamily: WFONT, fontSize: 18, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em', marginTop: 2 }}>{wfmt(out, wdecimals(to.symbol))} {to.symbol}</div>
              </div>
            </div>
            <WMonoNum size={11} color={WBRAND.muted2}>{ref}</WMonoNum>
          </div>
        </div>

        <div style={{ padding: '20px 24px 8px' }}>
          <WTimeline steps={STEPS} active={active} stamps={stamps} done={done}/>
        </div>

        <div style={{ padding: '8px 24px 22px', display: 'flex', flexDirection: 'column', gap: 8 }}>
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

// CSS-drawn 1kg gold ingot — trapezoid body, glint sweep, stamped label
function GoldBar({ delay = 0 }) {
  const clip = 'polygon(12% 0, 88% 0, 100% 100%, 0 100%)';
  return (
    <div className="kz-bar" style={{ animationDelay: `${delay}s`, width: 46, height: 26, position: 'relative', flexShrink: 0 }}>
      <div style={{
        position: 'absolute', inset: 0, clipPath: clip,
        background: 'linear-gradient(160deg, #F6D77B 0%, #E3B74E 40%, #C9962F 75%, #E8C766 100%)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55)',
      }}/>
      <div style={{ position: 'absolute', inset: 0, clipPath: clip, overflow: 'hidden' }}>
        <div className="kz-sheen" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.5) 50%, transparent 65%)' }}/>
      </div>
      <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontFamily: WFONT, fontSize: 7, fontWeight: 800, letterSpacing: '0.08em', color: 'rgba(120, 84, 10, 0.75)' }}>1 KG</span>
    </div>
  );
}

function RedeemPhysicalWeb({ navigate }) {
  const mobile = useIsMobile();
  // Delivery addresses are managed in Profile → Accounts & addresses.
  const addresses = getDeliveryAddresses();
  const maxKg = Math.max(1, Math.floor(WBALANCES.AGOLD / 1000));
  const [kgPicked, setKgPicked] = useState(1);
  const [addrId, setAddrId] = useState(getDefaultDeliveryId());
  const [shipping, setShipping] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [shipAddOpen, setShipAddOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const addr = addresses.find(a => a.id === addrId) || addresses[0];

  return (
    <>
      <WCard padding={0}>
        {/* You redeem */}
        <div style={{ padding: '22px 24px 20px', minHeight: 140, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <WEyebrow>{t('You redeem')}</WEyebrow>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, fontWeight: 600 }}>{t('Min 1 kg')} · {t('Max')} <WMonoNum size={11} color={WBRAND.ink}>{maxKg}</WMonoNum> kg</span>
              <button onClick={() => setInfoOpen(true)} title={t('Delivery rules')} style={{ width: 20, height: 20, borderRadius: 10, border: `1px solid ${WBRAND.line2}`, background: WBRAND.white, cursor: 'pointer', display: 'grid', placeItems: 'center', color: WBRAND.muted, padding: 0, flexShrink: 0 }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M12 11v6M12 7.5v.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/><circle cx="12" cy="12" r="9.2" stroke="currentColor" strokeWidth="1.5"/></svg>
              </button>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 10 }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontFamily: WFONT, fontWeight: 800, fontSize: 36, color: WBRAND.ink, letterSpacing: '-0.035em', fontVariantNumeric: 'tabular-nums' }}>{kgPicked}</span>
              <span style={{ fontFamily: WFONT, fontWeight: 700, fontSize: 18, color: WBRAND.muted }}>kg</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button onClick={() => setKgPicked(Math.max(1, kgPicked - 1))} disabled={kgPicked <= 1} style={{ width: 38, height: 38, borderRadius: 19, background: WBRAND.white, border: `1px solid ${kgPicked <= 1 ? WBRAND.line : WBRAND.line2}`, cursor: kgPicked <= 1 ? 'not-allowed' : 'pointer', color: kgPicked <= 1 ? WBRAND.muted2 : WBRAND.ink, display: 'grid', placeItems: 'center', opacity: kgPicked <= 1 ? 0.5 : 1 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
              </button>
              <button onClick={() => setKgPicked(Math.min(maxKg, kgPicked + 1))} disabled={kgPicked >= maxKg} style={{ width: 38, height: 38, borderRadius: 19, background: WBRAND.white, border: `1px solid ${kgPicked >= maxKg ? WBRAND.line : WBRAND.line2}`, cursor: kgPicked >= maxKg ? 'not-allowed' : 'pointer', color: kgPicked >= maxKg ? WBRAND.muted2 : WBRAND.ink, display: 'grid', placeItems: 'center', opacity: kgPicked >= maxKg ? 0.5 : 1 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M12 5v14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg>
              </button>
            </div>
          </div>
          <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 8, fontVariantNumeric: 'tabular-nums', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span>{t('Balance')}: <WMonoNum size={12}>{wfmt(WBALANCES.AGOLD, wdecimals('AGOLD'))}</WMonoNum> AGOLD</span>
            <button onClick={() => setKgPicked(maxKg)} style={{ background: WBRAND.redSoft, border: 'none', cursor: 'pointer', padding: '2px 8px', borderRadius: 6, fontFamily: WFONT, fontSize: 11, fontWeight: 700, color: WBRAND.red, flexShrink: 0 }}>{t('MAX')}</button>
          </div>
        </div>

        {/* Divider with down arrow */}
        <div style={{ borderTop: `1px solid ${WBRAND.line}`, position: 'relative' }}>
          <div style={{ position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)', width: 32, height: 32, borderRadius: 16, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, display: 'grid', placeItems: 'center', zIndex: 1, color: WBRAND.ink }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path d="M12 5v14m0 0l-5-5m5 5l5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>

        {/* Ship to */}
        <div style={{ padding: '22px 24px 22px', background: WBRAND.surface2, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <WEyebrow>{t('Your delivery addresses', 'Teslimat adresleriniz')}</WEyebrow>
            <button onClick={() => navigate && navigate('profile', 'destinations', 'delivery')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.red }}>{t('Manage', 'Yönet')}</button>
          </div>
          <div style={{ marginTop: 10 }}>
            <SelectField
              value={(() => { const a = addresses.find(x => x.id === addrId) || addresses[0]; return `${a.label} · ${a.city} — ${a.line}, ${a.country}`; })()}
              options={addresses.map(a => `${a.label} · ${a.city} — ${a.line}, ${a.country}`)}
              onChange={(v) => { const a = addresses.find(x => `${x.label} · ${x.city} — ${x.line}, ${x.country}` === v); if (a) setAddrId(a.id); }}
            />
            <button onClick={() => setShipAddOpen(true)} style={{ width: '100%', marginTop: 8, padding: '10px 12px', border: `1px dashed ${WBRAND.line2}`, borderRadius: 10, background: 'transparent', cursor: 'pointer', fontFamily: WFONT, fontSize: 12, fontWeight: 600, color: WBRAND.ink, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              {WIcon.plus()} {t('Add new address')}
            </button>
          </div>
        </div>
      </WCard>

      <WCard padding={0}>
        <div style={{ padding: '16px 22px 8px', borderBottom: `1px solid ${WBRAND.line}` }}>
          <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{t('Order summary')}</div>
        </div>
        <div style={{ padding: '4px 22px 8px' }}>
          {[
            { l: 'Bar',               v: `${kgPicked} × 1 kg · 999.5 ${t('fine')} · Ahlatci Gold Refinery` },
            { l: 'Amount',            v: `${wfmt(kgPicked * 1000, wdecimals('AGOLD'))} AGOLD · ≈ $${wfmt(kgPicked * 1000 * WRATES.AGOLD, 0)}` },
            { l: 'Shipping',          v: `${t('Courier', 'Kurye')} · AED 120` },
            { l: 'Estimated arrival', v: t('3–5 business days') },
          ].map((r, i, arr) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '11px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
              <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500 }}>{t(r.l)}</span>
              <span style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 600, color: WBRAND.ink, fontVariantNumeric: 'tabular-nums' }}>{r.v}</span>
            </div>
          ))}
        </div>
      </WCard>

      <WPrimary size="lg" onClick={() => setConfirmOpen(true)} style={{ width: '100%', justifyContent: 'center' }}>
        {t('Request')} {kgPicked} {t('kg delivery')}
      </WPrimary>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
        {WIcon.shield(WBRAND.ink)}
        <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.ink, lineHeight: 1.5 }}>
          {t('Bars are cast by Ahlatci Gold Refinery and sealed with tamper-evident packaging. Delivery requires ID verification at the door.')}
        </div>
      </div>

      {confirmOpen && (
        <div onClick={() => setConfirmOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: mobile ? 12 : 24 }}>
          <div onClick={e => e.stopPropagation()} className="kz-pop" style={{ width: mobile ? '100%' : 440, maxWidth: '100%', background: WBRAND.white, borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', overflow: 'hidden' }}>
            <div style={{ padding: '22px 24px 16px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: WBRAND.surface, display: 'grid', placeItems: 'center' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="8" width="18" height="4" rx="1" stroke={WBRAND.ink} strokeWidth="1.7" strokeLinejoin="round"/>
                    <path d="M5 12v8a1 1 0 001 1h12a1 1 0 001-1v-8" stroke={WBRAND.ink} strokeWidth="1.7" strokeLinejoin="round"/>
                    <path d="M12 8v13" stroke={WBRAND.ink} strokeWidth="1.7"/>
                  </svg>
                </div>
                <div>
                  <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t('Confirm delivery')}</div>
                  <div style={{ fontFamily: WFONT, fontSize: 18, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em', marginTop: 2 }}>{kgPicked} {t('kg physical gold')}</div>
                </div>
              </div>
              <button onClick={() => setConfirmOpen(false)} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', flexShrink: 0, background: WBRAND.surface, cursor: 'pointer', color: WBRAND.ink, display: 'grid', placeItems: 'center' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
              </button>
            </div>

            <div style={{ padding: '6px 24px 4px' }}>
              {[
                { l: 'Bar',               v: `${kgPicked} × 1 kg · 999.5 ${t('fine')} · Ahlatci Gold Refinery` },
                { l: 'Amount',            v: `${wfmt(kgPicked * 1000, wdecimals('AGOLD'))} AGOLD · ≈ $${wfmt(kgPicked * 1000 * WRATES.AGOLD, 0)}` },
                { l: 'Ship to',           v: addr ? `${addr.label} · ${addr.city} — ${addr.line}, ${addr.country}` : '—' },
                { l: 'Shipping',          v: `${t('Courier', 'Kurye')} · AED 120` },
                { l: 'Estimated arrival', v: t('3–5 business days') },
              ].map((r, i, arr) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, padding: '13px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
                  <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500, flexShrink: 0 }}>{t(r.l)}</span>
                  <span style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 600, color: WBRAND.ink, textAlign: 'right' }}>{r.v}</span>
                </div>
              ))}
            </div>

            <div style={{ padding: '12px 24px 0' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10 }}>
                {WIcon.shield(WBRAND.ink)}
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.ink, lineHeight: 1.5 }}>
                  {t('Burning AGOLD for physical delivery is irreversible. Please confirm the bar count and shipping address are correct.')}
                </div>
              </div>
            </div>

            <div style={{ padding: '16px 24px 20px', display: 'flex', gap: 8 }}>
              <WSecondary size="lg" onClick={() => setConfirmOpen(false)} style={{ flex: 1, justifyContent: 'center', height: 52 }}>{t('Cancel')}</WSecondary>
              <WPrimary size="lg" onClick={() => { setConfirmOpen(false); setShipping(true); }} style={{ flex: 1, justifyContent: 'center' }}>
                {t('Confirm & request')}
              </WPrimary>
            </div>
          </div>
        </div>
      )}

      {shipping && (
        <RedeemPhysicalModal
          kg={kgPicked}
          addr={addr}
          onClose={() => setShipping(false)}
          onTrack={() => { setShipping(false); navigate && navigate('physical'); }}
        />
      )}

      {shipAddOpen && <DeliveryAddressModal onSaved={setAddrId} onClose={() => setShipAddOpen(false)}/>}

      {infoOpen && (
        <div onClick={() => setInfoOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: mobile ? 12 : 24 }}>
          <div onClick={e => e.stopPropagation()} className="kz-pop" style={{ width: mobile ? '100%' : 420, maxWidth: '100%', background: WBRAND.white, borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)' }}>
            <div style={{ padding: '22px 24px 16px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: WBRAND.surface, display: 'grid', placeItems: 'center' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    <rect x="3" y="8" width="18" height="4" rx="1" stroke={WBRAND.ink} strokeWidth="1.7" strokeLinejoin="round"/>
                    <path d="M5 12v8a1 1 0 001 1h12a1 1 0 001-1v-8" stroke={WBRAND.ink} strokeWidth="1.7" strokeLinejoin="round"/>
                    <path d="M12 8v13" stroke={WBRAND.ink} strokeWidth="1.7"/>
                  </svg>
                </div>
                <h2 style={{ margin: 0, fontFamily: WFONT, fontSize: 18, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{t('Physical delivery rules')}</h2>
              </div>
              <button onClick={() => setInfoOpen(false)} style={{ width: 30, height: 30, borderRadius: 8, border: 'none', flexShrink: 0, background: WBRAND.surface, cursor: 'pointer', color: WBRAND.ink, display: 'grid', placeItems: 'center' }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div style={{ padding: '18px 24px 8px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { t: t('Minimum 1 kg'), d: t('Physical redemption starts at one 1 kg bar — equal to 1,000 AGOLD.') },
                { t: t('Whole-kilogram multiples'), d: t('Bars are cast in 1 kg units, so you can only redeem whole kilograms (1, 2, 3 …). Fractional amounts stay in your digital balance.') },
                { t: t('Up to your balance'), d: t('With {bal} AGOLD you can take delivery of up to {kg} kg right now.').replace('{bal}', wfmt(WBALANCES.AGOLD, wdecimals('AGOLD'))).replace('{kg}', maxKg) },
              ].map((r, i) => (
                <div key={i} style={{ display: 'flex', gap: 12 }}>
                  <div style={{ width: 22, height: 22, borderRadius: 11, background: WBRAND.redSoft, color: WBRAND.red, display: 'grid', placeItems: 'center', flexShrink: 0, fontFamily: WFONT, fontSize: 11, fontWeight: 800 }}>{i + 1}</div>
                  <div>
                    <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{r.t}</div>
                    <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 3, lineHeight: 1.5 }}>{r.d}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ padding: '16px 24px 20px' }}>
              <WPrimary size="lg" onClick={() => setInfoOpen(false)} style={{ width: '100%', justifyContent: 'center' }}>{t('Got it')}</WPrimary>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function RedeemPhysicalModal({ kg, addr, onClose, onTrack }) {
  const mobile = useIsMobile();
  const orderRef = 'PD-' + Math.floor(100000 + Math.random() * 899999);
  const rows = [
    { l: t('Request no', 'Talep no'),         v: orderRef, mono: true },
    { l: t('Amount', 'Miktar'),               v: `${kg} × 1 kg ${t('bar', 'külçe')}` },
    { l: t('Gold', 'Altın'),                  v: `${wfmt(kg * 1000, wdecimals('AGOLD'))} AGOLD` },
    { l: t('Ship to', 'Teslimat adresi'),     v: addr ? `${addr.label} · ${addr.city}` : '—' },
    { l: t('Carrier', 'Taşıyıcı'),            v: t('Courier', 'Kurye') },
    { l: t('Status', 'Durum'),                v: t('Processing', 'İşleniyor'), pill: true },
  ];
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: mobile ? 12 : 24,
    }}>
      <div onClick={e => e.stopPropagation()} className="kz-pop" style={{
        width: mobile ? '100%' : 460, maxWidth: '100%', background: WBRAND.white,
        borderRadius: 16, boxShadow: '0 24px 64px rgba(0,0,0,0.22)', overflow: 'hidden',
        maxHeight: '88vh', display: 'flex', flexDirection: 'column',
      }}>
        <div style={{ padding: '36px 28px 8px', textAlign: 'center', flexShrink: 0 }}>
          <div style={{ width: 64, height: 64, borderRadius: 32, margin: '0 auto', background: 'rgba(15,122,71,0.10)', display: 'grid', placeItems: 'center' }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke={WBRAND.positive} strokeWidth="1.8"/>
              <path d="M7.5 12.5l3 3 6-6.5" stroke={WBRAND.positive} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h2 style={{ margin: '20px 0 0', fontFamily: WFONT, fontSize: 20, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.02em' }}>{t('Delivery request received', 'Teslimat talebiniz alındı')}</h2>
          <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, marginTop: 8, lineHeight: 1.55, padding: '0 8px' }}>
            {t('Your request for', 'Talebiniz')} <strong style={{ color: WBRAND.ink }}>{kg} kg</strong> {t('physical gold has been received. We will update the status here and add a tracking number once it ships.', 'fiziksel altın için alındı. Durumu buradan güncelleyeceğiz; kargoya verildiğinde takip numarası eklenecek.')}
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <div style={{ padding: '18px 24px 4px' }}>
            <div style={{ background: WBRAND.surface2, border: `1px solid ${WBRAND.line}`, borderRadius: 12, padding: '4px 16px' }}>
              {rows.map((r, i, arr) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
                  <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, fontWeight: 500, flexShrink: 0 }}>{r.l}</span>
                  {r.pill
                    ? <WPill tone="warn">{r.v}</WPill>
                    : <span style={{ fontFamily: r.mono ? WMONO : WFONT, fontSize: r.mono ? 12 : 13, fontWeight: 600, color: WBRAND.ink, textAlign: 'right' }}>{r.v}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding: '16px 24px 22px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <WPrimary size="lg" onClick={onTrack} style={{ width: '100%', justifyContent: 'center' }}>{t('View my deliveries', 'Teslimatlarımı gör')}</WPrimary>
          <WSecondary size="lg" onClick={onClose} style={{ width: '100%', justifyContent: 'center', height: 52 }}>{t('Done', 'Kapat')}</WSecondary>
        </div>
      </div>
    </div>
  );
}

export function WebRedeem({ navigate, onOpenTx }) {
  const mobile = useIsMobile();
  const narrow = useMediaQuery('(max-width: 1300px)');
  const [mode, setMode] = useState('digital');
  const [range, setRange] = useState('3M');
  const priceData = wMakePriceData(90);

  const targets = wCounterparts('AGOLD')
    .map(s => ({ symbol: s, name: WMETA[s].name, balance: WBALANCES[s], rate: WRATES.AGOLD / WRATES[s] }));
  const [to, setTo] = useState(targets[0]);

  const quote = mode === 'digital' ? to.symbol : 'USDT';
  const quoteRate = WRATES[quote] || 1;
  const quotedData = priceData.map(d => ({ t: d.t, v: d.v / quoteRate }));
  const spot = WRATES.AGOLD / quoteRate;
  const first = quotedData[0].v;
  const diff = spot - first;
  const pct = (diff / first) * 100;
  const isFiat = ['USDT', 'USDC', 'USD'].includes(quote);
  const px = (v, d = 2) => `${isFiat ? '$' : ''}${wfmt(v, d)}${isFiat ? '' : ' ' + quote}`;

  return (
    <div style={{ padding: mobile ? '18px 16px 40px' : '28px 32px 48px', overflowY: 'auto', overflowX: 'hidden', height: '100%', boxSizing: 'border-box' }}>
      <div style={{ marginBottom: 20, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 24 }}>
        <div style={{ flex: 1 }}>
          <WEyebrow>{t('Redeem AGOLD')}</WEyebrow>
          <h1 style={{ margin: '6px 0 0', fontFamily: WFONT, fontSize: 28, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.025em' }}>{t('Convert gold back to cash or claim physical bars')}</h1>
          <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, marginTop: 6 }}>
            {t('Burn AGOLD tokens to receive instant settlement in your Kanzasset balance, or request physical delivery to your address.')}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: (mobile || narrow) ? '1fr' : '480px 1fr', gap: mobile ? 14 : 20, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, width: '100%', maxWidth: (narrow && !mobile) ? 600 : 'none' }}>
          {/* Mode toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, padding: 4, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 12 }}>
            {[
              { id: 'digital',  label: t('Digital'),  sub: t('Crypto or fiat · instant') },
              { id: 'physical', label: t('Physical'), sub: t('Gold bars · 3–5 days') },
            ].map(opt => {
              const on = mode === opt.id;
              return (
                <button key={opt.id} onClick={() => setMode(opt.id)} style={{ padding: '10px 16px', border: 'none', cursor: 'pointer', background: on ? WBRAND.selBg : 'transparent', color: WBRAND.ink, borderRadius: 8, textAlign: 'left' }}>
                  <div style={{ fontFamily: WFONT, fontWeight: 700, fontSize: 13, letterSpacing: '-0.005em' }}>{opt.label}</div>
                  <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2, fontWeight: 500 }}>{opt.sub}</div>
                </button>
              );
            })}
          </div>

          {mode === 'digital'
            ? <RedeemDigital targets={targets} to={to} setTo={setTo} navigate={navigate}/>
            : <RedeemPhysicalWeb navigate={navigate}/>
          }
        </div>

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
          </WCard>

          <WCard padding={0}>
            <div style={{ padding: '16px 22px 12px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{t('Your recent redeems')}</div>
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{t('Last 30 days')}</div>
              </div>
              <button onClick={() => navigate('activity')} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontFamily: WFONT, fontSize: 11, fontWeight: 700, color: WBRAND.red, display: 'flex', alignItems: 'center', gap: 4 }}>{t('View all')} {WIcon.arrowRight(WBRAND.red)}</button>
            </div>
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <div style={{ minWidth: mobile ? 520 : 500 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 110px', gap: 12, padding: '10px 22px', borderBottom: `1px solid ${WBRAND.line}`, background: WBRAND.surface2 }}>
              {['Date', 'Burned', 'Received', 'Rate', 'Status'].map((h, i) => (
                <div key={i} style={{ fontFamily: WFONT, fontSize: 10, fontWeight: 700, color: WBRAND.muted, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t(h)}</div>
              ))}
            </div>
            {WTXS.filter(t => t.type === 'Redeem').slice(0, 4).map((tx, i, arr) => (
              <div key={tx.id}
                onClick={() => onOpenTx && onOpenTx(tx)}
                onMouseEnter={onOpenTx ? (e => e.currentTarget.style.background = WBRAND.surface2) : undefined}
                onMouseLeave={onOpenTx ? (e => e.currentTarget.style.background = 'transparent') : undefined}
                style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr 110px', gap: 12, padding: '12px 22px', alignItems: 'center', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}`, cursor: onOpenTx ? 'pointer' : 'default', transition: 'background .12s' }}>
                <div>
                  <WMonoNum size={12}>{tx.ts.slice(0, 10)}</WMonoNum>
                  <div style={{ fontFamily: WMONO, fontSize: 10, color: WBRAND.muted, marginTop: 2 }}>{tx.ts.slice(11, 16)}</div>
                </div>
                <WMonoNum size={12} color={WBRAND.ink}>{wfmt(Math.abs(tx.amount), wdecimals('AGOLD'))} AGOLD</WMonoNum>
                <WMonoNum size={12} color={WBRAND.ink}>{t(tx.paid)}</WMonoNum>
                <WMonoNum size={11} color={WBRAND.muted}>{wfmt(WRATES.AGOLD)} USDT</WMonoNum>
                <WPill tone={tx.status === 'completed' ? 'positive' : 'warn'} style={{ justifySelf: 'start' }}>{t(tx.status[0].toUpperCase() + tx.status.slice(1))}</WPill>
              </div>
            ))}
            </div>
            </div>
          </WCard>
        </div>
      </div>
    </div>
  );
}

// ─── Physical-only redeem screen (no digital/physical toggle) ──
// Reuses the existing physical flow; digital redeem now lives in Buy/Sell.
export function WebPhysicalRedeem({ navigate, onOpenTx }) {
  const mobile = useIsMobile();
  const [gridRef, gw] = useElementWidth();
  const twoCol = !mobile && (gw === 0 || gw >= 840);
  const deliveries = WTXS.filter(tx => tx.type === 'Delivery');
  const perPage = 6;
  const [page, setPage] = useState(0);
  const pageCount = Math.max(1, Math.ceil(deliveries.length / perPage));
  const cur = Math.min(page, pageCount - 1);
  const pageItems = deliveries.slice(cur * perPage, cur * perPage + perPage);

  return (
    <div style={{ padding: mobile ? '18px 16px 40px' : '28px 32px 48px', overflowY: 'auto', overflowX: 'hidden', height: '100%', boxSizing: 'border-box' }}>

      <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: twoCol ? '480px 1fr' : '1fr', gap: mobile ? 14 : 20, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0, width: '100%', maxWidth: (!twoCol && !mobile) ? 600 : 'none' }}>
          <RedeemPhysicalWeb navigate={navigate}/>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <WCard padding={0} style={{ minWidth: 0 }}>
            <div style={{ padding: '16px 22px 12px', borderBottom: `1px solid ${WBRAND.line}` }}>
              <div style={{ fontFamily: WFONT, fontSize: 14, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{t('Your delivery requests', 'Teslimat talepleriniz')}</div>
              <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{deliveries.length} {t('requests', 'talep')}</div>
            </div>
            <div style={{ padding: mobile ? '12px 14px 16px' : '14px 16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pageItems.map((tx) => {
                const st = DELIVERY_STAGES[tx.stage] || DELIVERY_STAGES.processing;
                const kg = Math.abs(tx.amount) / 1000;
                return (
                  <div key={tx.id}
                    onClick={() => onOpenTx && onOpenTx(tx)}
                    style={{ border: `1px solid ${WBRAND.line}`, borderRadius: 12, padding: 14, cursor: onOpenTx ? 'pointer' : 'default', background: WBRAND.white, transition: 'border-color .12s', flexShrink: 0 }}
                    onMouseEnter={onOpenTx ? (e => e.currentTarget.style.borderColor = WBRAND.line2) : undefined}
                    onMouseLeave={onOpenTx ? (e => e.currentTarget.style.borderColor = WBRAND.line) : undefined}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 38, height: 38, borderRadius: 10, background: WBRAND.surface, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                          <path d="M3 7l9-4 9 4v10l-9 4-9-4V7z" stroke={WBRAND.ink} strokeWidth="1.6" strokeLinejoin="round"/>
                          <path d="M3 7l9 4 9-4M12 11v10" stroke={WBRAND.ink} strokeWidth="1.6" strokeLinejoin="round"/>
                        </svg>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontFamily: WFONT, fontSize: 14, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.01em' }}>{wfmt(kg, 0)} kg {t('gold', 'altın')}</div>
                        <div style={{ fontFamily: WFONT, fontSize: 11.5, color: WBRAND.muted, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tx.ts.slice(0, 10)} · {t(tx.paid)}</div>
                      </div>
                      <WPill tone={st.tone} style={{ flexShrink: 0 }}>{t(st.en, st.tr)}</WPill>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ padding: '14px 20px', borderTop: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: mobile ? 'wrap' : 'nowrap' }}>
              <span style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted }}>{t('Page', 'Sayfa')} {cur + 1} {t('of', '/')} {pageCount}</span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: mobile ? 'center' : 'flex-end', width: mobile ? '100%' : 'auto' }}>
                <WSecondary size="sm" onClick={() => setPage(Math.max(0, cur - 1))} disabled={cur === 0}>← {t('Previous', 'Önceki')}</WSecondary>
                {Array.from({ length: pageCount }).map((_, p) => (
                  <button key={p} onClick={() => setPage(p)} style={{ width: 32, height: 32, borderRadius: 8, background: p === cur ? WBRAND.panel : WBRAND.white, color: p === cur ? '#fff' : WBRAND.ink, border: `1px solid ${p === cur ? WBRAND.panel : WBRAND.line}`, cursor: 'pointer', fontFamily: WFONT, fontSize: 12, fontWeight: 700 }}>{p + 1}</button>
                ))}
                <WSecondary size="sm" onClick={() => setPage(Math.min(pageCount - 1, cur + 1))} disabled={cur === pageCount - 1}>{t('Next', 'Sonraki')} →</WSecondary>
              </div>
            </div>
          </WCard>
        </div>
      </div>
    </div>
  );
}
