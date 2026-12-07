// "Pricing" section (`#pricing`) - extracted verbatim from PublicSite.tsx.
//
// i18n note: domain copy (tagline/scope/bring/we/receive/cta/badge/delivery)
// comes from the current locale's t.pricing.domains array
// (frontend/src/content/en.ts + de.ts).
//
// REBUILT 2026-10-14 (initial-review/pricing redesign): the sticky
// five-card domain stack was the whole hero. It's now a secondary
// "Need something else?" row below the real hero: a standalone Free
// card, a 4-tier subscription stack (Starter/Growth/Pro/Business) and an
// Enterprise band. The five domains (Intelligence/Security/Data/
// Business & Market/Engineering) still exist and still route into the
// contact form via onSelectTier - they're the second commercial motion
// (custom intelligence/engineering work) sitting alongside the new
// productized-appsec subscription product, not replaced by it.
//
// REVISED same day (live direction, second pass): the first cut of this
// rebuild rendered the four tiers as a static 4-column grid - flagged as
// unclear and "can't go live" because nothing on the page said what you
// were looking at.
//
// REVISED again same day (live direction, third pass): tried reusing the
// five-domain DomainCard stack's sticky-overlap effect (each tier sticks a
// little lower than the one before it, next price slides over the last) -
// flagged as "absolute crap" once live, because a compact pricing card has
// no natural tall header the way a domain card does: the peeking strip
// compressed down to just name+price with the "Most popular" badge cutting
// through the seam, reading as broken cards rather than a deck of files.
// Settled on a plain vertical stack instead - every tier card fully
// visible, full price, full checkmark list, no overlap at any scroll
// position.
//
// REVISED again same day (live direction, fourth pass): rebuilt as a
// side-by-side 4-column comparison grid with a Monthly/Annual toggle, so
// the four tiers can be read against each other directly instead of
// scrolled through one at a time. Annual prices are computed client-side
// (10x monthly - backend only has monthly Stripe price IDs, see
// backend/src/stripe.rs's tier_info()). Since 2026-11-01 (Simeon) the annual
// plans go straight to Stripe too (<key>_annual, billed yearly); only Managed
// SOC still routes to the contact form.
import { Reveal, useMobile } from './shared'
import { FaqItem } from '../FaqItem'
import { useLocale, type Locale } from '../../hooks/useLocale'
import { InitialReviewFlow } from './InitialReviewFlow'
import { useRef, useState } from 'react'
import { IconRadar, IconBolt, IconCode, IconUsers, IconStack2, IconCertificate, IconListCheck, IconLayoutDashboard } from '@tabler/icons-react'
import { IconLogin, IconHeartRateMonitor } from '@tabler/icons-react'
import { AnimatePresence, motion } from 'framer-motion'
import { IconBulb, IconShieldLock, IconDatabase, IconTrendingUp, IconTerminal2 } from '@tabler/icons-react'

// One icon per "Need something else?" domain, same neutral-colour convention
// as Squad.tsx's NEED_TO_KNOW_ICONS (--icon-neutral, 2026-09-12: a calm
// shared highlight reads better here than a different colour per item).
const DOMAIN_ICONS: Record<string, typeof IconBulb> = {
  Intelligence: IconBulb, Security: IconShieldLock, Data: IconDatabase,
  'Business & Market': IconTrendingUp, Engineering: IconTerminal2,
}

type PricingDomain = {
  name: string; badge: string; scope: string
  bring?: string; we?: string; receive?: string; cta: string; delivery: string
}

type PricingTier = {
  name: string; price: string; tagline: string; features: string[]; cta: string
  stripeKey: string; popular?: boolean
}

function annualPrice(monthlyPrice: string, locale: Locale): string {
  const n = Number(monthlyPrice.replace(/[^0-9]/g, ''))
  const annual = n * 10
  return `€${new Intl.NumberFormat(locale === 'de' ? 'de-AT' : 'en-US').format(annual)}`
}

// Every tier button reads as a choice: an orange outline on the others, the filled one stays Growth (Simeon 07.12.2026).
const outlineButton = { background: 'rgba(242,80,31,0.08)', color: 'var(--text)', border: '1.5px solid rgba(242,80,31,0.9)' }

// Unified comparison panel (live direction, fifth pass): the four tiers
// used to be separate floating cards with gaps between them - flagged as
// "too disjointed". Rebuilt as one bordered panel with thin internal
// column dividers (TierCard renders no border/background of its own, the
// panel wrapper owns those), the Enterprise band attached directly below
// with no gap, and a square-cornered tab toggle instead of a pill.
function TierCard({
  tier, billing, onCheckout,
}: {
  tier: PricingTier; billing: 'monthly' | 'annual'
  onCheckout: (stripeKey: string) => void
}) {
  const { t, locale } = useLocale()
  const b = t.pricing.billing
  return (
    <div style={{ padding: '36px 28px', display: 'flex', flexDirection: 'column', gap: 13, height: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <p style={{ fontSize: 'var(--fs-small)', fontWeight: 700, color: 'var(--text)', margin: 0 }}>{tier.name}</p>
        {tier.popular && (
          <span style={{ fontSize: 'var(--fs-label)', fontWeight: 700, color: 'var(--brand-orange)', whiteSpace: 'nowrap' }}>{t.pricing.mostPopular}</span>
        )}
      </div>
      <div style={{ overflow: 'hidden' }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={billing}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <span style={{ fontSize: 'var(--fs-h2)', fontWeight: 700, color: 'var(--text)' }}>{billing === 'monthly' ? tier.price : annualPrice(tier.price, locale)}</span>
            <span style={{ fontSize: 'var(--fs-body)', color: 'var(--text2)' }}> {billing === 'monthly' ? b.perMonth : `/${b.annual.toLowerCase()}`}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      <p style={{ fontSize: 'var(--fs-body)', color: 'var(--text2)', margin: 0, lineHeight: 'var(--lh-body)', minHeight: 44 }}>{tier.tagline}</p>
      <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0 6px' }} />
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 11, flex: 1 }}>
        {tier.features.map(f => (
          <li key={f} style={{ fontSize: 'var(--fs-body)', lineHeight: 'var(--lh-body)', color: 'var(--text)', display: 'flex', gap: 9 }}>
            <span style={{ color: 'var(--accent-text)', fontWeight: 700 }}>✓</span>{f}
          </li>
        ))}
      </ul>
      <AnimatePresence initial={false}>
        {billing === 'annual' && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ fontSize: 'var(--fs-label)', color: 'var(--text2)', margin: 0, overflow: 'hidden' }}
          >{b.annualNote}</motion.p>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => onCheckout(billing === 'monthly' ? tier.stripeKey : `${tier.stripeKey}_annual`)}
        style={{
          // The filled button gets the same border width, so all five stay equally tall.
          ...(tier.popular ? { background: 'var(--brand-orange)', color: '#fff', border: '1.5px solid var(--brand-orange)' } : outlineButton),
          padding: '14px 18px', borderRadius: 8, fontWeight: 700, fontSize: 'var(--fs-body)', cursor: 'pointer', marginTop: 6,
        }}>{tier.cta}</button>
    </div>
  )
}

function FreeTierCard({ onOpen }: { onOpen: () => void }) {
  const { t } = useLocale()
  const f = t.pricing.freeCard
  return (
    <div style={{ padding: '36px 28px', display: 'flex', flexDirection: 'column', gap: 13, height: '100%', boxSizing: 'border-box' }}>
      <p style={{ fontSize: 'var(--fs-small)', fontWeight: 700, color: 'var(--text)', margin: 0 }}>{f.label}</p>
      <div>
        <span style={{ fontSize: 'var(--fs-h2)', fontWeight: 700, color: 'var(--text)' }}>{f.price}</span>
      </div>
      <p style={{ fontSize: 'var(--fs-body)', color: 'var(--text2)', margin: 0, lineHeight: 'var(--lh-body)', minHeight: 44 }}>{f.tagline}</p>
      <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0 6px' }} />
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 11, flex: 1 }}>
        {f.features.map(feat => (
          <li key={feat} style={{ fontSize: 'var(--fs-body)', lineHeight: 'var(--lh-body)', color: 'var(--text)', display: 'flex', gap: 9 }}>
            <span style={{ color: 'var(--accent-text)', fontWeight: 700 }}>✓</span>{feat}
          </li>
        ))}
      </ul>
      <button type="button" onClick={onOpen} style={{
        ...outlineButton,
        padding: '14px 18px', borderRadius: 8, fontWeight: 700, fontSize: 'var(--fs-body)', cursor: 'pointer', marginTop: 6,
      }}>{f.cta}</button>
    </div>
  )
}

function BillingToggle({ billing, onChange }: { billing: 'monthly' | 'annual'; onChange: (b: 'monthly' | 'annual') => void }) {
  const { t } = useLocale()
  const b = t.pricing.billing
  const opt = (value: 'monthly' | 'annual', label: string, borderLeft: boolean) => (
    <button type="button" onClick={() => onChange(value)} style={{
      position: 'relative', zIndex: 1,
      background: 'transparent',
      color: billing === value ? '#fff' : 'var(--text2)',
      border: 'none', borderLeft: borderLeft ? '1px solid var(--border)' : 'none',
      // Follow the tab's rounded corner (14px minus its 1px border), otherwise the corner clips the outline.
      borderRadius: value === 'monthly' ? '13px 0 0 0' : '0 13px 0 0',
      padding: '16px 38px', fontWeight: 700, fontSize: 'var(--fs-body)', cursor: 'pointer',
      // Annual carries a soft orange outline while it is not selected, so the second option is easy to see (Simeon 17.11.2026).
      boxShadow: value === 'annual' && billing !== 'annual' ? 'inset 0 0 0 1.5px rgba(242,80,31,0.9)' : 'inset 0 0 0 1px rgba(242,80,31,0)',
      transition: 'color 0.2s ease, box-shadow 0.2s ease',
    }}>{label}</button>
  )
  return (
    // Sits on the price panel like a tab: rounded on top, the bottom edge almost touching the panel below (Simeon 17.11.2026).
    <div style={{ position: 'relative', display: 'inline-flex', border: '1px solid var(--border)', borderBottom: 'none', borderRadius: '14px 14px 0 0', overflow: 'hidden' }}>
      <motion.div
        animate={{ left: billing === 'monthly' ? '0%' : '50%' }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        style={{ position: 'absolute', top: 0, bottom: 0, width: '50%', background: 'var(--brand-orange)' }}
      />
      {opt('monthly', b.monthly, false)}
      {opt('annual', b.annual, true)}
    </div>
  )
}

function NeedSomethingElseRow({ domains, onSelectTier }: { domains: PricingDomain[]; onSelectTier: (t: string) => void }) {
  const { t } = useLocale()
  return (
    <div className="pricing-need-row" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '8px 18px' }}>
      <span style={{ fontSize: 'var(--fs-small)', fontWeight: 700, color: 'var(--text)' }}>{t.pricing.needSomethingElse}</span>
      {domains.map((d, i) => {
        const Icon = DOMAIN_ICONS[d.name]
        return (
          <span key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <button type="button" onClick={() => onSelectTier(d.name)} style={{ background: 'none', border: 'none', color: 'var(--accent-text)', fontWeight: 700, fontSize: 'var(--fs-small)', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
              {Icon && <Icon size={15} stroke={1.8} color="var(--icon-neutral)" />}
              {d.name}
            </button>
            {i < domains.length - 1 && <span style={{ color: 'var(--border)' }}>·</span>}
          </span>
        )
      })}
    </div>
  )
}

export function PricingSection({
  onSelectTier, onCheckout, onOpenLogin,
}: {
  onSelectTier: (tier: string) => void
  onOpenLogin: () => void
  onCheckout: (stripeKey: string) => void
}) {
  const { t } = useLocale()
  const tablet = useMobile(980)
  const [freeModalOpen, setFreeModalOpen] = useState(false)
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly')
  // Small screens swipe through the plans instead of scrolling a six-card column (Simeon 2026-11-18):
  // one scroll-snap track, exactly one plan per screen (Simeon 18.11., no peeking neighbour), dots show the position.
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const cellCount = 1 + t.pricing.tiers.length
  const syncActive = () => {
    const track = trackRef.current
    if (!track) return
    const left = track.getBoundingClientRect().left
    let best = 0, bestGap = Infinity
    Array.from(track.children).forEach((cell, i) => {
      const gap = Math.abs(cell.getBoundingClientRect().left - left)
      if (gap < bestGap) { best = i; bestGap = gap }
    })
    setActive(best)
  }
  const goTo = (i: number) => {
    const cell = trackRef.current?.children[i] as HTMLElement | undefined
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    cell?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', inline: 'start', block: 'nearest' })
  }

  return (
    <section id="pricing" style={{ padding: '56px var(--sec-pad-x) 120px' }}>
      <div style={{ maxWidth: 1440, margin: '0 auto' }}>
        {/* from="top" on all three Reveals in this section (not the shared
            default "bottom"): live bug report 2026-10-24, these three blocks
            sit immediately below the fixed nav once scrolled, exactly where
            Reveal's top exit boundary (shared.tsx, rootMargin -8% from top)
            lives. "bottom" hides by translateY(+dist) - away from the top
            edge, i.e. back INTO the still-visible zone - so the hide
            transition's own motion could re-cross the same exit line it had
            just crossed, flip back to visible, animate back out, and repeat:
            a self-driven feedback loop (not scroll jitter - an 80ms debounce
            added earlier the same day did not fix it, because the loop keeps
            re-arming itself). "top" hides by translateY(-dist) - further AWAY
            from the exit line, in the same direction as the exit itself - so
            the hide motion reinforces the crossing instead of undoing it. */}
        <Reveal>
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h1 className="rfi-page-h1" style={{ marginBottom: 12 }}>{t.pricing.heading}</h1>
            {/* White at --fs-lead like the Evidence ledger intro (Simeon 2026-10-26). */}
            <p style={{ color: 'var(--text)', marginTop: 16, marginBottom: 40, maxWidth: 720, fontSize: 'var(--fs-lead)', lineHeight: 'var(--lh-body)' }}>{t.pricing.subheading}</p>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 3 }}>
              <BillingToggle billing={billing} onChange={setBilling} />
            </div>
          </Reveal>

          {/* Unified panel (see git history for the floating-card layouts
              tried before this): one bordered container, thin internal
              column dividers instead of gaps, Free folded in as the first
              of five columns instead of a separate banner, Enterprise band
              attached directly below with its own tinted background so it
              reads as the premium tier rather than a sixth plain card. */}
          <Reveal>
            {/* fx-tiers (index.css, Simeon 2026-11-01): same depth as the Managed SOC card below,
                solid lit edges instead of a border that faded into the dark. */}
            <div className="fx-tiers" style={{ borderRadius: 16, overflow: 'hidden' }}>
              <div
                ref={trackRef}
                className={tablet ? 'rfi-tier-track' : undefined}
                onScroll={tablet ? syncActive : undefined}
                tabIndex={tablet ? 0 : undefined}
                role={tablet ? 'group' : undefined}
                aria-roledescription={tablet ? 'carousel' : undefined}
                aria-label={tablet ? t.pricing.heading : undefined}
                style={tablet
                  ? { display: 'flex', overflowX: 'auto', scrollSnapType: 'x mandatory', overscrollBehaviorX: 'contain', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }
                  : { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)' }}
              >
                <div style={{
                  scrollMarginTop: 84,
                  borderRight: '1px solid var(--tiers-line)',
                  ...(tablet ? { flex: '0 0 100%', scrollSnapAlign: 'start', scrollSnapStop: 'always', borderRight: 'none' } : {}),
                }}>
                  <FreeTierCard onOpen={() => setFreeModalOpen(true)} />
                </div>
                {t.pricing.tiers.map((tier, i) => {
                  const slug = tier.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
                  const last = i === t.pricing.tiers.length - 1
                  return (
                    <div key={tier.name} id={`pricing-${slug}`} style={{
                      scrollMarginTop: 84,
                      borderRight: !last ? '1px solid var(--tiers-line)' : undefined,
                      background: tier.popular ? 'rgba(242,80,31,0.07)' : undefined,
                      ...(tablet ? { flex: '0 0 100%', scrollSnapAlign: 'start', scrollSnapStop: 'always', borderRight: 'none' } : {}),
                    }}>
                      <TierCard tier={tier} billing={billing} onCheckout={onCheckout} />
                    </div>
                  )
                })}
              </div>

            </div>

              {tablet && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 4, marginTop: 6 }}>
                  {Array.from({ length: cellCount }, (_, i) => (
                    <button key={i} type="button" onClick={() => goTo(i)} aria-label={`${i + 1} / ${cellCount}`} aria-current={i === active ? 'true' : undefined}
                      style={{ background: 'none', border: 'none', padding: 10, cursor: 'pointer', display: 'flex' }}>
                      <span style={{ width: i === active ? 22 : 8, height: 8, borderRadius: 4, background: i === active ? 'var(--brand-orange)' : 'var(--text3)', transition: 'width 0.25s, background 0.25s' }} />
                    </button>
                  ))}
                </div>
              )}

              {/* Managed SOC band (Simeon 2026-11-01): the outsourced security department
                  for teams without in-house capacity, 24/7 monitoring, 1 h incident
                  response, fix within 24 h. Merged with the former Enterprise band
                  (custom surfaces, MSP, multi-tenant, white-label, SLAs) the same day. */}
              <div id="pricing-managed-soc" className="fx-soc" style={{ scrollMarginTop: 84, marginTop: 14, border: '1px solid var(--border)', borderRadius: 16, padding: tablet ? '28px 22px' : '36px 36px', display: 'grid', gridTemplateColumns: tablet ? '1fr' : 'minmax(0, 0.8fr) minmax(0, 1.2fr)', gap: tablet ? 22 : 40, alignItems: 'center' }}>
                <div>
                  <h2 style={{ fontSize: 'clamp(1.5rem, 2.4vw, 2rem)', color: 'var(--text)', margin: '0 0 20px', lineHeight: 1.15 }}>{t.pricing.managedSoc.heading}</h2>
                  <p style={{ fontSize: 'var(--fs-body)', color: 'var(--text2)', lineHeight: 1.5, margin: '-8px 0 18px' }}>{t.pricing.managedSoc.price}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    {/* Simeon 18.11.: a visitor who looks for the customer portal gets the window with sign-in and access here as well. */}
                    <button type="button" onClick={onOpenLogin} aria-haspopup="dialog" data-testid="managed-soc-sign-in" className="btn-frost" style={{ padding: '12px 22px', borderRadius: 8, fontWeight: 700, fontSize: 'var(--fs-body)', whiteSpace: 'nowrap', cursor: 'pointer' }}>
                      <IconLogin size={18} stroke={2} aria-hidden />{t.login.requestPortalAccess}
                    </button>
                    <button type="button" className="fx-cta-glass" onClick={() => onSelectTier('Managed SOC')} style={{ padding: '12px 22px', borderRadius: 10, fontWeight: 700, fontSize: 'var(--fs-body)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <IconHeartRateMonitor size={18} stroke={2} aria-hidden />{t.pricing.managedSoc.cta}
                    </button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: tablet ? '1fr' : '1fr 1fr', gap: 12 }}>
                  {t.pricing.managedSoc.points.map((pt, i) => {
                    const Icon = [IconRadar, IconBolt, IconCode, IconUsers, IconStack2, IconCertificate, IconListCheck, IconLayoutDashboard][i] ?? IconRadar
                    return (
                      <div key={pt} className="fx-tile fx-tile--static" style={{ ['--tile-hue' as string]: 'var(--accent-text)', padding: '16px 16px', borderRadius: 14, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                        <Icon size={22} stroke={1.6} style={{ color: 'var(--accent-text)', flexShrink: 0, marginTop: 1 }} />
                        <span style={{ fontSize: 'var(--fs-small)', color: 'var(--text)', fontWeight: 600, lineHeight: 1.4 }}>{pt}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
          </Reveal>

          <p style={{ margin: '20px 0 0', fontSize: 'var(--fs-small)', color: 'var(--text)', lineHeight: 1.6, textAlign: 'center' }}>
            {t.pricing.termsNote.text}{' '}
            <a href={t.pricing.termsNote.href} style={{ color: 'var(--accent-text)' }}>{t.pricing.termsNote.link}</a>
          </p>

          <div className="pricing-faq">
            <h3 className="pricing-faq-head">{t.pricing.faq.heading}</h3>
            <div className="svc-faq">{t.pricing.faq.items.map(([q, a], i) => <FaqItem key={q} q={q} a={a} id={`pricing-faq-${i}`} />)}</div>
          </div>

          <NeedSomethingElseRow domains={t.pricing.domains} onSelectTier={onSelectTier} />
        </div>
      </div>

      {freeModalOpen && (
        <div onClick={() => setFreeModalOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(4,4,10,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onClick={e => e.stopPropagation()}>
            <InitialReviewFlow variant="modal" />
          </div>
        </div>
      )}
    </section>
  )
}
