import { WBRAND, WFONT, WMONO, WMETA } from '../lib/index.js';
import { WIcon } from '../components/icons.jsx';
import { WCard, WSecondary, WCopyButton } from '../components/primitives.jsx';
import { t } from '../lib/i18n.js';
import { CLIENT, clientLegalName } from '../lib/zandMock.js';
import { ZAND_BANK_NAME } from '../lib/fiatConfig.js';

// ─── LEGACY fiat deposit (fiat_rail = "legacy_reference") ─────
// The model still described in OMS 13.5: the client pays into the company's
// client money account and quotes a reference code. Kept switchable until the
// AGOLD team decides on the change request; delete this file once
// "zand_va" is approved. Sample data only.
const LEGACY_COMPANY_ACCOUNT = {
  beneficiary: 'Kanzasset FZCO',
  address: 'Unit UT-12-CO-56, DMCC Business Centre, Level 12, Uptown Tower, Dubai, UAE',
  bank: ZAND_BANK_NAME,
  iban: 'AE12 0860 0000 0000 1234 567',
};

export function LegacyFiatDeposit({ currency }) {
  const acct = LEGACY_COMPANY_ACCOUNT;
  const ref = `${CLIENT.clientNo}-${currency}`;
  return (
    <>
      <WCard padding={0}>
        <div style={{ padding: '16px 22px 14px', borderBottom: `1px solid ${WBRAND.line}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: WFONT, fontSize: 15, fontWeight: 800, color: WBRAND.ink, letterSpacing: '-0.015em' }}>{t(WMETA[currency]?.name ?? currency)} · {t('bank transfer details')}</div>
            <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.muted, marginTop: 2 }}>{t('Send from any account registered under')} <strong>{clientLegalName()}</strong></div>
          </div>
          <WSecondary size="sm" icon={WIcon.download(WBRAND.ink)} style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>{t('Download PDF')}</WSecondary>
        </div>
        <div style={{ padding: '4px 22px 8px' }}>
          {[
            { l: t('Beneficiary name'),    v: acct.beneficiary },
            { l: t('Beneficiary address'), v: acct.address },
            { l: t('Bank'),                v: acct.bank },
            { l: t('IBAN'),                v: acct.iban, mono: true },
            { l: t('Reference (MUST include)'), v: ref, mono: true, accent: true },
          ].map((r, i, arr) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0', borderBottom: i === arr.length - 1 ? 'none' : `1px solid ${WBRAND.line}` }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: WFONT, fontSize: 11, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{r.l}</div>
                <div style={{ fontFamily: r.mono ? WMONO : WFONT, fontSize: 14, fontWeight: 700, color: r.accent ? WBRAND.red : WBRAND.ink, marginTop: 4, letterSpacing: r.mono ? 0 : '-0.005em', wordBreak: 'break-all' }}>{r.v}</div>
              </div>
              <WCopyButton text={r.v}/>
            </div>
          ))}
        </div>
      </WCard>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 16px', background: WBRAND.redSoft, borderRadius: 10 }}>
        <div style={{ width: 20, height: 20, borderRadius: 10, background: WBRAND.red, color: WBRAND.onBrand, display: 'grid', placeItems: 'center', flexShrink: 0, fontFamily: WFONT, fontSize: 12, fontWeight: 800 }}>!</div>
        <div style={{ fontFamily: WFONT, fontSize: 12, color: WBRAND.ink, lineHeight: 1.5 }}>
          {t('You must include the reference code')} <strong>{ref}</strong> {t('exactly in your bank transfer, and send only from an account registered under your verified legal name.')}
        </div>
      </div>
    </>
  );
}
