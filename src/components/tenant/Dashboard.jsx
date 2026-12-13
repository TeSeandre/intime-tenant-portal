import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import NavLayout from '../shared/NavLayout'
import RenewalReminder from './RenewalReminder'
import { useAuth } from '../../hooks/useAuth'
import { useLedger } from '../../hooks/useLedger'
import { supabase } from '../../lib/supabase'
import T from '../../lib/theme'
const font = "'DM Sans', 'Avenir', sans-serif"
const mono = "'DM Mono', 'SF Mono', monospace"
const skipAnimation = () => !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches

function AnimCounter({ target, prefix = '', suffix = '', duration = 1400, color, decimals = 0 }) {
  const [reduced] = useState(skipAnimation)
  const [val, setVal] = useState(0)
  const [started, setStarted] = useState(reduced)
  const ref = useRef(null)

  useEffect(() => {
    if (reduced) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setStarted(true); obs.disconnect() }
    }, { threshold: 0.3 })
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [reduced])

  useEffect(() => {
    if (reduced || !started || target === null || target === undefined) return
    const start = Date.now()
    let frame
    const tick = () => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setVal(eased * target)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced, started, target, duration])

  return (
    <div ref={ref} style={{
      fontSize: '28px', fontWeight: 300, color: color || T.tan,
      fontFamily: mono, lineHeight: 1,
      opacity: started ? 1 : 0,
      transform: started ? 'translateY(0)' : 'translateY(10px)',
      transition: 'opacity 500ms ease, transform 500ms ease',
    }}>
      {prefix}{(reduced ? Number(target) || 0 : val).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{suffix}
    </div>
  )
}

function StatCard({ label, sub, color, children, delay = 0 }) {
  const [visible, setVisible] = useState(skipAnimation)
  const ref = useRef(null)

  useEffect(() => {
    if (visible) return
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect() }
    }, { threshold: 0.2 })
    if (ref.current) obs.observe(ref.current)
    return () => obs.disconnect()
  }, [visible])

  return (
    <div ref={ref} style={{
      background: T.bgCard, borderRadius: '12px', padding: '18px',
      border: `1px solid ${T.tanFaded}`,
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(12px)',
      transition: `all 500ms ease ${delay}ms`,
      display: 'flex', flexDirection: 'column', gap: '8px',
    }}>
      <div style={{ fontSize: '12px', letterSpacing: '0.8px', color: T.textMid, textTransform: 'uppercase' }}>
        {label}
      </div>
      {children}
      {sub && <div style={{ fontSize: '10px', color: T.textDim }}>{sub}</div>}
    </div>
  )
}

export default function TenantDashboard() {
  const { user, profile } = useAuth()
  const { balance, loading: ledgerLoading, error: ledgerError } = useLedger(user?.id)
  const [unit, setUnit] = useState(null)
  const [announcements, setAnnouncements] = useState([])
  const [openTickets, setOpenTickets] = useState(0)
  const [dataLoaded, setDataLoaded] = useState(false)
  const [dashboardError, setDashboardError] = useState(false)

  useEffect(() => {
    if (!user) return
    async function load() {
      try {
        const [tenantRes, announcementsRes, maintenanceRes] = await Promise.all([
          supabase
            .from('tenants')
            .select('unit_id, units(address, unit_number, rent_amount)')
            .eq('id', user.id)
            .single(),
          supabase
            .from('announcements')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(3),
          supabase
            .from('maintenance')
            .select('id', { count: 'exact' })
            .eq('tenant_id', user.id)
            .in('status', ['open', 'in_progress']),
        ])
        if (tenantRes.error || announcementsRes.error || maintenanceRes.error) throw new Error('Dashboard unavailable')
        if (tenantRes.data?.units) setUnit(tenantRes.data.units)
        if (announcementsRes.data) setAnnouncements(announcementsRes.data)
        if (maintenanceRes.count != null) setOpenTickets(maintenanceRes.count)
        setDataLoaded(true)
      } catch {
        setDashboardError(true)
        setDataLoaded(false)
      }
    }
    load()
  }, [user])

  const fmt = n => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })

  return (
    <NavLayout>
      <div style={{ maxWidth: '640px', margin: '0 auto', fontFamily: font }}>
        {/* Greeting */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontFamily: 'Playfair Display, Georgia, serif', fontSize: '30px', fontWeight: 400, color: T.bright, letterSpacing: '0.3px', margin: 0 }}>
            Welcome back{profile?.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
          </h1>
          {unit && (
            <p style={{ fontSize: '12px', color: T.textDim, marginTop: '4px', letterSpacing: '0.5px' }}>
              {unit.address}{unit.unit_number ? ` — Unit ${unit.unit_number}` : ''}
            </p>
          )}
        </div>

        {(ledgerError || dashboardError) && <p role="alert" style={{ color: T.tan, marginBottom: 16 }}>Some account information is unavailable. Refresh to retry; do not rely on missing balances.</p>}
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '24px' }}>
          <StatCard label="Balance Due" color={balance > 0 ? T.terra : T.olive} delay={0}>
            {!ledgerLoading && !ledgerError && dataLoaded ? (
              <AnimCounter
                target={balance} decimals={2}
                prefix="$"
                color={balance > 0 ? T.terra : T.olive}
                duration={1200}
              />
            ) : (
              <div style={{ fontSize: '28px', color: T.textDim, fontFamily: mono }}>—</div>
            )}
          </StatCard>

          <StatCard label="Monthly Rent" sub="per month" delay={80}>
            {unit ? (
              <AnimCounter
                target={Number(unit.rent_amount)} decimals={2}
                prefix="$"
                color={T.tan}
                duration={1300}
              />
            ) : (
              <div style={{ fontSize: '28px', color: T.textDim, fontFamily: mono }}>—</div>
            )}
          </StatCard>

          <StatCard label="Open Tickets" color={openTickets > 0 ? T.terra : T.olive} delay={160}>
            {dataLoaded ? (
              <AnimCounter target={openTickets} color={openTickets > 0 ? T.terra : T.olive} duration={1000} />
            ) : (
              <div style={{ fontSize: '28px', color: T.textDim, fontFamily: mono }}>—</div>
            )}
          </StatCard>

          <StatCard label="Account Status" delay={240}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '4px 10px', borderRadius: '20px', marginTop: '4px',
              background: T.oliveFaded, border: `1px solid ${T.oliveGlow}`,
            }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: T.olive }} />
              <span style={{ fontSize: '12px', color: T.olive, fontWeight: 500 }}>{dashboardError || ledgerError ? 'Unavailable' : dataLoaded && !ledgerLoading ? 'Active' : 'Loading'}</span>
            </div>
          </StatCard>
        </div>

        {/* Quick actions */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '32px' }}>
          <Link to='/tenant/payments' style={{
            background: T.terra, color: '#fff', borderRadius: '10px', padding: '14px',
            fontSize: '13px', fontWeight: 500, textAlign: 'center', textDecoration: 'none',
            letterSpacing: '0.3px', transition: 'all 200ms ease',
            boxShadow: `0 4px 16px ${T.terraGlow}`,
            fontFamily: font,
          }}
            onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
            onMouseLeave={e => e.currentTarget.style.opacity = '1'}
          >
            Pay Rent
          </Link>
          <Link to='/tenant/maintenance' style={{
            background: T.bgCard, color: T.tan, borderRadius: '10px', padding: '14px',
            fontSize: '13px', fontWeight: 500, textAlign: 'center', textDecoration: 'none',
            letterSpacing: '0.3px', border: `1px solid ${T.tanGhost}`,
            transition: 'all 200ms ease', fontFamily: font,
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = T.terra; e.currentTarget.style.color = T.terra }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = T.tanGhost; e.currentTarget.style.color = T.tan }}
          >
            Submit Request
          </Link>
        </div>

        <RenewalReminder />
        <section aria-label="Resident services" style={{ marginBottom: 28 }}>
          <h2 style={{fontFamily:'Playfair Display, Georgia, serif',fontSize:22,color:T.bright,marginBottom:12}}>Resident services</h2>
          <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:12}}>
            {[['/tenant/lease','Your lease','Review your documents'],['/tenant/inbox','Messages','Contact your property manager'],['/tenant/payment-history','Payment history','Review your ledger'],['/tenant/profile','Your profile','Update contact information']].map(([to,title,sub]) =>
              <Link key={to} to={to} className="resident-service" style={{background:T.bgCard,border:`1px solid ${T.tanGhost}`,borderRadius:12,padding:16,display:'flex',flexDirection:'column',gap:6,textDecoration:'none',color:T.bright,transition:'transform 250ms cubic-bezier(0.34,1.56,0.64,1), box-shadow 250ms ease'}}>
                <span style={{fontSize:15,fontWeight:500}}>{title}</span><span style={{fontSize:12,color:T.textMid}}>{sub}</span><span aria-hidden="true" style={{color:T.terra,alignSelf:'flex-end'}}>→</span>
              </Link>)}
          </div>
        </section>
        {/* Announcements */}
        {announcements.length > 0 && (
          <section>
            <div style={{ fontSize: '9px', letterSpacing: '2px', color: T.textDim, textTransform: 'uppercase', marginBottom: '12px' }}>
              Announcements
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {announcements.map(a => (
                <div key={a.id} style={{
                  background: T.bgCard, borderRadius: '10px', padding: '14px 16px',
                  border: `1px solid ${T.tanFaded}`,
                }}>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: T.tan, margin: 0 }}>{a.title}</p>
                  <p style={{ fontSize: '12px', color: T.textMid, marginTop: '4px', lineHeight: 1.5 }}>{a.body}</p>
                  <p style={{ fontSize: '10px', color: T.textDim, marginTop: '8px', fontFamily: mono }}>
                    {new Date(a.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </NavLayout>
  )
}
