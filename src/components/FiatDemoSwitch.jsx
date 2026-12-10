import { WBRAND, WFONT } from '../lib/index.js';
import { t } from '../lib/i18n.js';
import { FIAT_CONFIG } from '../lib/fiatConfig.js';
import { DEMO_SCENARIOS, getDemoScenario, setDemoScenario, getFiatRail, setFiatRailOverride } from '../lib/zandMock.js';

// Prototype-only control: shows each fiat deposit state and flips fiat_rail.
// Not part of the client product.
function Chip({ on, onClick, children }) {
  return (
    <button onClick={onClick} style={{
      padding: '6px 11px', borderRadius: 999, cursor: 'pointer',
      border: `1px solid ${on ? WBRAND.ink : WBRAND.line2}`,
      background: on ? WBRAND.ink : WBRAND.white, color: on ? WBRAND.white : WBRAND.muted,
      fontFamily: WFONT, fontSize: 11.5, fontWeight: 700, whiteSpace: 'nowrap',
    }}>{children}</button>
  );
}

export function FiatDemoSwitch() {
  const scenario = getDemoScenario();
  const rail = getFiatRail();
  return (
    <div style={{ border: `1px dashed ${WBRAND.line2}`, borderRadius: 12, padding: '12px 14px', background: WBRAND.surface2 }}>
      <div style={{ fontFamily: WFONT, fontSize: 10, color: WBRAND.muted, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t('Prototype demo · not shown to clients')}</div>
      <div style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.ink, marginTop: 10 }}>{t('Fiat rail')} <span style={{ color: WBRAND.muted, fontWeight: 500 }}>({t('config default')}: {FIAT_CONFIG.fiat_rail})</span></div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
        <Chip on={rail === 'zand_va'} onClick={() => setFiatRailOverride('zand_va')}>{t('Own deposit account (Zand)')}</Chip>
        <Chip on={rail === 'legacy_reference'} onClick={() => setFiatRailOverride('legacy_reference')}>{t('Legacy: company account + reference')}</Chip>
      </div>
      {rail === 'zand_va' && (
        <>
          <div style={{ fontFamily: WFONT, fontSize: 12, fontWeight: 700, color: WBRAND.ink, marginTop: 12 }}>{t('Deposit screen state')}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {DEMO_SCENARIOS.map(s => (
              <Chip key={s.id} on={scenario === s.id} onClick={() => setDemoScenario(s.id)}>{t(s.en, s.tr)}</Chip>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
