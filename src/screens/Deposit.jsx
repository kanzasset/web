import { useState } from 'react';
import { WBRAND, WFONT, WMONO, wfmt, wdecimals, WBALANCES, WMETA } from '../lib/index.js';
import { WIcon } from '../components/icons.jsx';
import { WCoinDot } from '../components/coinicons.jsx';
import { WCard, WPrimary, WSecondary, WEyebrow, WMonoNum, WPill, WCopyButton } from '../components/primitives.jsx';
import { WebQR, TxHistoryCard } from '../components/shared.jsx';
import { t, tf } from '../lib/i18n.js';
import { useIsMobile, useElementWidth } from '../lib/useResponsive.js';
import { enabledFiat, showSwift, ZAND_BANK_NAME, ZAND_SWIFT_BIC } from '../lib/fiatConfig.js';
import { getFiatRail, depositState, getVirtualAccount, usableBankAccounts, formatIban, maskIban, BANK_STATUS, clientLegalName } from '../lib/zandMock.js';
import { FiatDemoSwitch } from '../components/FiatDemoSwitch.jsx';
import { LegacyFiatDeposit } from './DepositLegacy.jsx';

export function WebDeposit({ navigate, initialAsset, onOpenTx }) {
  const mobile = useIsMobile();
  const [gridRef, gw] = useElementWidth();
  const twoCol = !mobile && (gw === 0 || gw >= 900);
  const paneW = twoCol ? Math.max(0, gw - 580) : gw;
  const dense = paneW > 0 && paneW < 380;
  const cryptoAssets = ['AGOLD', 'USDT', 'USDC'].map(s => ({ symbol: s, name: WMETA[s].name }));
  const fiatAssets   = enabledFiat().map(s => ({ symbol: s, name: WMETA[s].name }));
  const initialKind  = initialAsset && WMETA[initialAsset]?.kind === 'fiat' ? 'fiat' : 'crypto';

  const [kind, setKind] = useState(initialKind);
  const [cryptoAsset, setCryptoAsset] = useState(cryptoAssets.find(a => a.symbol === initialAsset) ?? cryptoAssets[0]);
  const [fiatAsset, setFiatAsset] = useState(fiatAssets.find(a => a.symbol === initialAsset) ?? fiatAssets[0]);

  const depositAddress = '0x7A4f3B9c2De04A8FbE9eC1A2eE9c2A1d3b7E5C09';

  return (
    <div style={{ padding: mobile ? '18px 16px 40px' : '28px 32px 48px', overflowY: 'auto', overflowX: 'hidden', height: '100%', boxSizing: 'border-box' }}>

      <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: twoCol ? 'minmax(0, 1.25fr) minmax(0, 1fr)' : '1fr', gap: mobile ? 14 : 20, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', minWidth: 0, maxWidth: (!twoCol && !mobile) ? 620 : 'none' }}>
          {/* Kind toggle */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, padding: 4, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 12 }}>
            {[
              { id: 'crypto', label: t('Crypto'), sub: t('USDT / USDC · Ethereum') },
              { id: 'fiat',   label: t('Fiat'),   sub: `${t('Bank transfer')} · ${enabledFiat().join(' / ')}` },
            ].map(tab => {
              const on = kind === tab.id;
              return (
                <button key={tab.id} onClick={() => setKind(tab.id)} style={{ padding: '10px 16px', border: 'none', cursor: 'pointer', background: on ? WBRAND.selBg : 'transparent', color: WBRAND.ink, borderRadius: 8, textAlign: 'left' }}>
                  <div style={{ fontFamily: WFONT, fontWeight: 700, fontSize: 13, letterSpacing: '-0.005em' }}>{tab.label}</div>
                  <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2, fontWeight: 500 }}>{tab.sub}</div>
                </button>
              );
            })}
          </div>

          {/* Asset selector */}
          <WCard padding={0}>
            <div style={{ padding: '16px 22px 10px', borderBottom: `1px solid ${WBRAND.line}` }}><WEyebrow>{t('Select asset')}</WEyebrow></div>
            <div style={{ padding: '8px 12px' }}>
              {(kind === 'crypto' ? cryptoAssets : fiatAssets).map(a => {
                const on = (kind === 'crypto' ? cryptoAsset.symbol : fiatAsset.symbol) === a.symbol;
                return (
                  <button key={a.symbol} onClick={() => kind === 'crypto' ? setCryptoAsset(a) : setFiatAsset(a)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 8, border: 'none', background: on ? WBRAND.surface : 'transparent', cursor: 'pointer', textAlign: 'left' }}>
                    <WCoinDot symbol={a.symbol} size={32}/>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{t(a.name)}</div>
                      <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{a.symbol} · {t('balance')} <WMonoNum size={11} color={WBRAND.muted}>{wfmt(WBALANCES[a.symbol] ?? 0, wdecimals(a.symbol))}</WMonoNum></div>
                    </div>
                    <div style={{ width: 18, height: 18, borderRadius: 9, border: `1.5px solid ${on ? WBRAND.red : WBRAND.line2}`, background: on ? WBRAND.red : 'transparent', display: 'grid', placeItems: 'center' }}>
                      {on && <div style={{ width: 6, height: 6, borderRadius: 3, background: WBRAND.onBrand }}/>}
                    </div>
                  </button>
                );
              })}
            </div>
          </WCard>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {kind === 'crypto' ? (
            <>
              <WCard padding={0}>
                <div style={{ padding: '16px 22px 14px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: WFONT, fontSize: 15, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{t('Your')} {cryptoAsset.symbol} {t('deposit address')}</div>
                    <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 2 }}>{t('Ethereum mainnet · ERC-20')}</div>
                  </div>
                  <WPill tone="positive" style={{ flexShrink: 0 }}>{WIcon.check(WBRAND.positive)} {t('Verified')}</WPill>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: (mobile || dense) ? '1fr' : '180px 1fr', gap: (mobile || dense) ? 16 : 24, padding: mobile ? '16px' : (dense ? 18 : 24) }}>
                  <div style={{ background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 12, padding: 12, aspectRatio: '1', width: '100%', maxWidth: (mobile || dense) ? 200 : '100%', justifySelf: (mobile || dense) ? 'center' : 'stretch' }}>
                    <WebQR value={depositAddress}/>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
                    <div>
                      <WEyebrow>{t('Address')}</WEyebrow>
                      <div style={{ marginTop: 8, padding: '12px 14px', background: WBRAND.surface, borderRadius: 10, fontFamily: WMONO, fontSize: 13, color: WBRAND.ink, wordBreak: 'break-all', lineHeight: 1.5 }}>{depositAddress}</div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12 }}>
                        <WCopyButton size="md" label={t('Copy address')} text={depositAddress} style={{ width: '100%', justifyContent: 'center' }}/>
                        <WSecondary size="md" icon={WIcon.share(WBRAND.ink)} style={{ width: '100%', justifyContent: 'center' }}>{t('Share')}</WSecondary>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', background: WBRAND.redSoft, borderRadius: 10, marginTop: 16 }}>
                      <div style={{ width: 18, height: 18, borderRadius: 9, background: WBRAND.red, color: WBRAND.onBrand, display: 'grid', placeItems: 'center', fontFamily: WFONT, fontSize: 11, fontWeight: 800, flexShrink: 0 }}>!</div>
                      <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.ink, lineHeight: 1.5 }}>
                        {t('Send only')} <strong>{cryptoAsset.symbol}</strong> {t('on the')} <strong>{t('Ethereum (ERC-20)')}</strong> {t('network. Other tokens or networks will result in permanent loss of funds.')}
                      </div>
                    </div>
                  </div>
                </div>
              </WCard>

              <WCard padding={0}>
                <div style={{ display: 'grid', gridTemplateColumns: (mobile || dense) ? '1fr' : 'repeat(3, 1fr)' }}>
                  {[
                    { l: t('Minimum deposit'), v: `10.00 ${cryptoAsset.symbol}` },
                    { l: t('Confirmations'),   v: '12 blocks · ≈ 3 min' },
                    { l: t('Network fee'),     v: t('Paid by sender') },
                  ].map((k, i) => (
                    <div key={i} style={{ padding: '16px 20px', borderRight: (!mobile && !dense && i < 2) ? `1px solid ${WBRAND.line}` : 'none', borderBottom: ((mobile || dense) && i < 2) ? `1px solid ${WBRAND.line}` : 'none' }}>
                      <div style={{ fontFamily: WFONT, fontSize: 10, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{k.l}</div>
                      <WMonoNum size={14} style={{ marginTop: 4, display: 'block' }}>{k.v}</WMonoNum>
                    </div>
                  ))}
                </div>
              </WCard>
            </>
          ) : (
            <>
              {getFiatRail() === 'legacy_reference'
                ? <LegacyFiatDeposit currency={fiatAsset.symbol}/>
                : <ZandFiatDeposit currency={fiatAsset.symbol} navigate={navigate}/>}
              <FiatDemoSwitch/>
            </>
          )}
        </div>

        <div style={{ gridColumn: '1 / -1', minWidth: 0 }}>
          <TxHistoryCard title={t('My deposit requests', 'Yatırma taleplerim')} subtitle={t('Last 30 days')} types={['Deposit']} navigate={navigate} onOpenTx={onOpenTx}/>
        </div>
      </div>
    </div>
  );
}

// ─── Fiat deposit: the client's own virtual account (Zand VA) ─
function StateCard({ icon, title, body, action }) {
  return (
    <WCard padding={0}>
      <div style={{ padding: '28px 24px', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: WBRAND.surface, display: 'grid', placeItems: 'center' }}>{icon}</div>
        <div style={{ fontFamily: WFONT, fontSize: 16, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{title}</div>
        {body && <div style={{ fontFamily: WFONT, fontSize: 13, color: WBRAND.muted, lineHeight: 1.55 }}>{body}</div>}
        {action}
      </div>
    </WCard>
  );
}

function ZandFiatDeposit({ currency, navigate }) {
  const state = depositState(currency);
  const va = getVirtualAccount(currency);
  const approved = usableBankAccounts(currency);

  if (state === 'single_name') {
    return <StateCard
      icon={WIcon.shield(WBRAND.ink)}
      title={t('We cannot open your deposit account yet')}
      body={t('Your deposit account needs your full legal name with at least two words. Please contact support so we can help.')}
      action={<WPrimary onClick={() => navigate('support')}>{t('Contact support')}</WPrimary>}
    />;
  }
  if (state === 'no_va') {
    return <StateCard
      icon={WIcon.shield(WBRAND.ink)}
      title={t('Your deposit account is being prepared')}
      body={t('We will let you know when your account details are ready.')}
    />;
  }
  if (state === 'blocked') {
    return <StateCard
      icon={WIcon.shield(WBRAND.ink)}
      title={t('Deposits are unavailable. Contact support.')}
      action={<WPrimary onClick={() => navigate('support')}>{t('Contact support')}</WPrimary>}
    />;
  }
  if (state === 'no_bank') {
    return <StateCard
      icon={WIcon.plus(WBRAND.ink)}
      title={t('Add a bank account to start depositing')}
      body={t('You can deposit only from a UAE bank account in your own name that we have approved.')}
      action={<WPrimary icon={WIcon.plus(WBRAND.onBrand)} onClick={() => navigate('bank-accounts')}>{t('Add a bank account')}</WPrimary>}
    />;
  }

  const rows = [
    { l: t('Account name'), v: va.accountName },
    { l: t('IBAN'),         v: formatIban(va.iban), copy: va.iban, mono: true },
    { l: t('Bank'),         v: ZAND_BANK_NAME },
    ...(showSwift() ? [{ l: t('SWIFT / BIC'), v: ZAND_SWIFT_BIC, mono: true }] : []),
    { l: t('Currency'),     v: currency, mono: true },
  ];

  return (
    <>
      <WCard padding={0}>
        <div style={{ padding: '16px 22px 14px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: WFONT, fontSize: 15, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{tf('Your {ccy} deposit account', { ccy: currency })}</div>
            <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 2 }}>{t('An account in your name, only for your deposits.')}</div>
          </div>
          <WPill tone="neutral" style={{ flexShrink: 0 }}>{currency}</WPill>
        </div>
        <div style={{ padding: '4px 22px 8px' }}>
          {rows.map((r, i, arr) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{r.l}</div>
                <div style={{ fontFamily: r.mono ? WMONO : WFONT, fontSize: 14, fontWeight: 700, color: WBRAND.ink, marginTop: 4, letterSpacing: r.mono ? 0 : '-0.005em', wordBreak: 'break-all' }}>{r.v}</div>
              </div>
              <WCopyButton text={r.copy ?? r.v}/>
            </div>
          ))}
        </div>
      </WCard>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 16px', background: WBRAND.redSoft, borderRadius: 10 }}>
        <div style={{ width: 20, height: 20, borderRadius: 10, background: WBRAND.red, color: WBRAND.onBrand, display: 'grid', placeItems: 'center', flexShrink: 0, fontFamily: WFONT, fontSize: 12, fontWeight: 800 }}>!</div>
        <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.55 }}>
          <strong>{t('Send only from your approved bank account in your own name. Payments from any other account are returned to the sender by the bank.')}</strong>
          <div style={{ marginTop: 6 }}>{tf('Send {ccy} only. This account accepts {ccy} transfers.', { ccy: currency })}</div>
        </div>
      </div>

      <WCard padding={0}>
        <div style={{ padding: '14px 22px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.005em' }}>{tf('Your approved {ccy} accounts', { ccy: currency })}</div>
            <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{t('Send from one of these accounts')}</div>
          </div>
          <WSecondary size="sm" onClick={() => navigate('bank-accounts')} style={{ flexShrink: 0 }}>{t('Manage')}</WSecondary>
        </div>
        <div style={{ padding: '4px 22px 8px' }}>
          {approved.map((a, i, arr) => (
            <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink }}>{a.bank}</div>
                <div style={{ fontFamily: WMONO, fontSize: 11, color: WBRAND.muted, marginTop: 2 }}>{maskIban(a.iban)} · {clientLegalName()}</div>
              </div>
              <WPill tone={BANK_STATUS[a.status].tone}>{t(BANK_STATUS[a.status].en, BANK_STATUS[a.status].tr)}</WPill>
            </div>
          ))}
        </div>
      </WCard>

      <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, lineHeight: 1.55, padding: '0 4px' }}>
        {t('We credit your balance after the bank confirms the payment and our checks are complete. We notify you on the same business day.')}
      </div>
    </>
  );
}
