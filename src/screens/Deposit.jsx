import { useState } from 'react';
import { WBRAND, WFONT, WMONO, wfmt, wdecimals, WBALANCES, WMETA } from '../lib/index.js';
import { WIcon } from '../components/icons.jsx';
import { WCoinDot } from '../components/coinicons.jsx';
import { WCard, WPrimary, WSecondary, WEyebrow, WMonoNum, WCopyButton } from '../components/primitives.jsx';
import { WebQR, TxHistoryCard } from '../components/shared.jsx';
import { DestinationCard, AddBankAccountModal } from '../components/destinations.jsx';
import { t, tf } from '../lib/i18n.js';
import { useIsMobile, useElementWidth } from '../lib/useResponsive.js';
import { enabledFiat, showSwift, ZAND_BANK_NAME, ZAND_SWIFT_BIC } from '../lib/fiatConfig.js';
import { getFiatRail, depositState, getVirtualAccount, formatIban } from '../lib/zandMock.js';
import { LegacyFiatDeposit } from './DepositLegacy.jsx';

// Same skeleton on both tabs.
// Left: kind toggle, asset selector, (fiat) approved bank accounts.
// Right: (1) where to send, (2) one warning, (3) three fact tiles.

export function WebDeposit({ navigate, initialAsset, onOpenTx }) {
  const mobile = useIsMobile();
  const [gridRef, gw] = useElementWidth();
  const twoCol = !mobile && (gw === 0 || gw >= 900);
  const cryptoAssets = ['AGOLD', 'USDT', 'USDC'].map(s => ({ symbol: s, name: WMETA[s].name }));
  const fiatAssets   = enabledFiat().map(s => ({ symbol: s, name: WMETA[s].name }));
  const initialKind  = initialAsset && WMETA[initialAsset]?.kind === 'fiat' ? 'fiat' : 'crypto';

  const [kind, setKind] = useState(initialKind);
  const [cryptoAsset, setCryptoAsset] = useState(cryptoAssets.find(a => a.symbol === initialAsset) ?? cryptoAssets[0]);
  const [fiatAsset, setFiatAsset] = useState(fiatAssets.find(a => a.symbol === initialAsset) ?? fiatAssets[0]);

  const legacy = getFiatRail() === 'legacy_reference';
  const fiatState = depositState(fiatAsset.symbol);
  const showBankCard = kind === 'fiat' && !legacy && fiatState !== 'no_bank';
  // Right column cap: a little narrower on fiat so the two columns end close together.
  const cap = kind === 'fiat' ? 600 : 640;
  const paneW = twoCol ? Math.min(cap, Math.max(0, (gw - 20) / 2)) : gw;
  const dense = paneW > 0 && paneW < 420;

  return (
    <div style={{ padding: mobile ? '18px 16px 40px' : '28px 32px 48px', overflowY: 'auto', overflowX: 'hidden', height: '100%', boxSizing: 'border-box' }}>

      <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: twoCol ? `minmax(0, 1fr) minmax(0, min(${cap}px, calc((100% - 20px) / 2)))` : '1fr', gap: mobile ? 14 : 20, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', minWidth: 0, maxWidth: (!twoCol && !mobile) ? 620 : 'none' }}>
          <KindToggle kind={kind} setKind={setKind}/>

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

          {showBankCard && <DestinationCard kind="bank" mode="deposit" ccy={fiatAsset.symbol} navigate={navigate}/>}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {kind === 'crypto'
            ? <CryptoDeposit asset={cryptoAsset.symbol} mobile={mobile} dense={dense}/>
            : legacy
              ? <LegacyFiatDeposit currency={fiatAsset.symbol}/>
              : <ZandFiatDeposit currency={fiatAsset.symbol} navigate={navigate} dense={dense}/>}
        </div>

        <div style={{ gridColumn: '1 / -1', minWidth: 0 }}>
          <TxHistoryCard title={t('My deposit requests', 'Yatırma taleplerim')} subtitle={t('Last 30 days')} types={['Deposit']} navigate={navigate} onOpenTx={onOpenTx}/>
        </div>
      </div>
    </div>
  );
}

// Crypto / Fiat toggle, shared wording with Withdraw.
export function KindToggle({ kind, setKind, fiatSub }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, padding: 4, background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 12 }}>
      {[
        { id: 'crypto', label: t('Crypto'), sub: 'AGOLD / USDT / USDC · Ethereum' },
        { id: 'fiat',   label: t('Fiat'),   sub: fiatSub ?? `${t('Bank transfer')} · ${enabledFiat().join(' / ')}` },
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
  );
}

// ─── Right column pieces ──────────────────────────────────────
function Warning({ children }) {
  return (
    <div role="note" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 16px', background: WBRAND.redSoft, borderRadius: 10 }}>
      <div style={{ width: 20, height: 20, borderRadius: 10, background: WBRAND.red, color: WBRAND.onBrand, display: 'grid', placeItems: 'center', flexShrink: 0, fontFamily: WFONT, fontSize: 12, fontWeight: 800 }}>!</div>
      <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.55 }}>{children}</div>
    </div>
  );
}

function FactTiles({ items, stack }) {
  return (
    <WCard padding={0}>
      <div style={{ display: 'grid', gridTemplateColumns: stack ? '1fr' : 'repeat(3, minmax(0, 1fr))' }}>
        {items.map((k, i) => (
          <div key={i} style={{ padding: '14px 18px', borderRight: (!stack && i < 2) ? `1px solid ${WBRAND.line}` : 'none', borderBottom: (stack && i < 2) ? `1px solid ${WBRAND.line}` : 'none', minWidth: 0 }}>
            <div style={{ fontFamily: WFONT, fontSize: 10, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{k.l}</div>
            <div style={{ fontFamily: WFONT, fontSize: 12.5, color: WBRAND.ink, fontWeight: 500, marginTop: 5, lineHeight: 1.45 }}>{k.v}</div>
          </div>
        ))}
      </div>
    </WCard>
  );
}

const TILE_LABELS = () => [t('Who can send', 'Kimden'), t('When it is credited', 'Hesaba geçiş'), t('Fees', 'Ücret')];

function CryptoDeposit({ asset, mobile, dense }) {
  const depositAddress = '0x7A4f3B9c2De04A8FbE9eC1A2eE9c2A1d3b7E5C09';
  const [l1, l2, l3] = TILE_LABELS();
  const narrow = mobile || dense;
  return (
    <>
      <WCard padding={0}>
        <div style={{ padding: '14px 22px 12px', borderBottom: `1px solid ${WBRAND.line}` }}>
          <div style={{ fontFamily: WFONT, fontSize: 15, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{t('Your')} {asset} {t('deposit address')}</div>
          <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 2 }}>{t('Ethereum mainnet · ERC-20')}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '104px 1fr', gap: narrow ? 16 : 18, padding: mobile ? 16 : '14px 20px', alignItems: 'start' }}>
          <div style={{ background: WBRAND.white, border: `1px solid ${WBRAND.line}`, borderRadius: 10, padding: 8, aspectRatio: '1', width: '100%', maxWidth: narrow ? 160 : '100%', boxSizing: 'border-box', justifySelf: narrow ? 'center' : 'stretch' }}>
            <WebQR value={depositAddress}/>
          </div>
          <div style={{ minWidth: 0 }}>
            <WEyebrow>{t('Address')}</WEyebrow>
            <div style={{ marginTop: 6, padding: '8px 12px', background: WBRAND.surface, borderRadius: 10, fontFamily: WMONO, fontSize: 13, color: WBRAND.ink, wordBreak: 'break-all', lineHeight: 1.5 }}>{depositAddress}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
              <WCopyButton size="md" label={t('Copy address')} text={depositAddress} style={{ width: '100%', justifyContent: 'center' }}/>
              <WSecondary size="md" icon={WIcon.share(WBRAND.ink)} style={{ width: '100%', justifyContent: 'center' }}>{t('Share')}</WSecondary>
            </div>
          </div>
        </div>
      </WCard>

      <Warning>
        {tf('Send only {asset} on the Ethereum (ERC-20) network. Funds sent as another token or on another network may be unrecoverable.', { asset },
          'Yalnızca Ethereum (ERC-20) ağı üzerinden {asset} gönderin. Başka bir token ya da ağla gönderilen fonlar geri alınamayabilir.')}
      </Warning>

      <FactTiles stack={narrow} items={[
        { l: l1, v: t('From an Ethereum address. Every deposit is screened and may be held for review.', 'Ethereum adresinden. Her yatırma taranır ve incelemeye alınabilir.') },
        { l: l2, v: t('When it arrives on Ethereum and our checks are complete.', 'Ethereum ağına ulaşıp kontrollerimiz tamamlanınca.') },
        { l: l3, v: t('The sender pays the network fee.', 'Ağ ücretini gönderen öder.') },
      ]}/>
    </>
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

// Icon-only copy button for the detail grid.
const MiniCopy = ({ text }) => <WCopyButton text={text} label="" copiedLabel="" style={{ height: 28, padding: '0 8px', gap: 0, flexShrink: 0 }}/>;

function ZandFiatDeposit({ currency, navigate, dense }) {
  const mobile = useIsMobile();
  const [adding, setAdding] = useState(false);
  const state = depositState(currency);
  const va = getVirtualAccount(currency);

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
    return (
      <>
        <StateCard
          icon={WIcon.plus(WBRAND.ink)}
          title={t('Add a bank account to start depositing')}
          body={t('You can deposit only from a UAE bank account in your own name that we have approved.')}
          action={<WPrimary icon={WIcon.plus(WBRAND.onBrand)} onClick={() => setAdding(true)}>{t('Add a bank account')}</WPrimary>}
        />
        {adding && <AddBankAccountModal defaultCurrency={currency} onClose={() => setAdding(false)}/>}
      </>
    );
  }

  const details = [
    { l: t('Account name'), v: va.accountName },
    { l: t('Bank'),         v: ZAND_BANK_NAME },
    ...(showSwift() ? [{ l: t('SWIFT / BIC'), v: ZAND_SWIFT_BIC, mono: true }] : []),
    { l: t('Currency'),     v: currency, mono: true },
  ];
  const copyAll = [
    `${t('Account name')}: ${va.accountName}`,
    `IBAN: ${formatIban(va.iban)}`,
    `${t('Bank')}: ${ZAND_BANK_NAME}`,
    ...(showSwift() ? [`${t('SWIFT / BIC')}: ${ZAND_SWIFT_BIC}`] : []),
    `${t('Currency')}: ${currency}`,
  ].join('\n');
  const [l1, l2, l3] = TILE_LABELS();
  const labelStyle = { fontFamily: WFONT, fontSize: 10.5, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' };

  return (
    <>
      <WCard padding={0}>
        <div style={{ padding: '16px 22px 14px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: WFONT, fontSize: 15, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{tf('Your {ccy} deposit account', { ccy: currency })}</div>
            <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 2 }}>{t('An account in your name, only for your deposits.')}</div>
          </div>
          <WCopyButton text={copyAll} label={t('Copy all', 'Tümünü kopyala')} style={{ flexShrink: 0 }}/>
        </div>

        {/* IBAN: the main row */}
        <div style={{ padding: '18px 22px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={labelStyle}>IBAN</div>
            <div style={{ fontFamily: WMONO, fontSize: mobile ? 15 : 18, fontWeight: 700, color: WBRAND.ink, marginTop: 6, wordBreak: 'break-all', letterSpacing: '0.01em' }}>{formatIban(va.iban)}</div>
          </div>
          <WCopyButton text={va.iban} style={{ flexShrink: 0 }}/>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: (mobile || dense) ? '1fr' : 'repeat(2, minmax(0, 1fr))', columnGap: 18, rowGap: 14, padding: '14px 22px 16px' }}>
          {details.map(r => (
            <div key={r.l} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={labelStyle}>{r.l}</div>
                <div style={{ fontFamily: r.mono ? WMONO : WFONT, fontSize: 13, fontWeight: 700, color: WBRAND.ink, marginTop: 3, wordBreak: 'break-word' }}>{r.v}</div>
              </div>
              <MiniCopy text={r.v}/>
            </div>
          ))}
        </div>
      </WCard>

      <Warning>
        <strong>{t('Send only from your approved bank account in your own name. Payments from any other account are returned to the sender by the bank.')}</strong>{' '}
        {tf('Send {ccy} only. This account accepts {ccy} transfers.', { ccy: currency })}
      </Warning>

      <FactTiles stack={mobile || dense} items={[
        { l: l1, v: t('Only your approved bank account in your own name.', 'Yalnızca kendi adınıza onaylı banka hesabınız.') },
        { l: l2, v: t('After the bank confirms the payment and our checks are complete.', 'Banka ödemeyi onaylayıp kontrollerimiz tamamlanınca.') },
        { l: l3, v: t('Your bank may charge a transfer fee.', 'Bankanız havale masrafı alabilir.') },
      ]}/>
    </>
  );
}
