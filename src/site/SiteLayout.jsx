import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import './site.css'
import { theme, home, introStyle, shouldPlayIntro, markIntroSeen } from './visit'
import { INTRO } from './drawings'
import Drawing from './Drawing'
import { EMAIL, SLOGAN, SiteContext } from './shared'


function BrandMark({ size = 22 }) {
  return (
    <svg viewBox='0 0 24 24' width={size} height={size} aria-hidden='true'>
      <polygon points='12,3 3,13 21,13' fill='none' stroke='var(--accent)' strokeWidth='1.8' />
      <rect x='8' y='13' width='8' height='7' fill='none' stroke='var(--accent)' strokeWidth='1.5' rx='1' />
    </svg>
  )
}

function Intro({ onDone }) {
  const [stage, setStage] = useState('')
  const [gone, setGone] = useState(false)
  const finishRef = useRef(null)

  useEffect(() => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      setGone(true)
      onDone()
    }
    finishRef.current = finish
    const timers = [
      setTimeout(() => setStage('solid'), 1650),       // linework → finished house
      setTimeout(() => setStage('solid open'), 2350),  // door swings open, light spills out
      setTimeout(() => setStage('solid open walk'), 3050), // walk through the door
      setTimeout(finish, 3750),
    ]
    return () => timers.forEach(clearTimeout)
  }, [onDone])

  return (
    <div id='intro' aria-hidden='true' data-style={introStyle} className={`${stage}${gone ? ' gone' : ''}`}>
      <div className='paper' />
      <div className='stage draw in'>
        <div className='doorway' />
        <div className='spill' />
        <Drawing svg={INTRO[introStyle]()} id='intro-svg' />
        <div className='door-frame'><div className='door' /></div>
      </div>
      <button className='skip' type='button' onClick={() => finishRef.current?.()}>Skip</button>
    </div>
  )
}

export default function SiteLayout() {
  const { pathname } = useLocation()
  const page = pathname === '/' || pathname === '/home' ? 'home' : pathname.slice(1)
  const rootRef = useRef(null)
  const [playIntro] = useState(() => { const play = shouldPlayIntro(pathname); markIntroSeen(); return play })
  const [introMounted, setIntroMounted] = useState(playIntro)
  const [ready, setReady] = useState(!playIntro)
  // The phone menu remembers which page it was opened on, so it is closed again after navigating.
  const [drawerPath, setDrawerPath] = useState(null)
  const drawerOpen = drawerPath === pathname
  const setDrawerOpen = (open) => setDrawerPath(open ? pathname : null)
  const [scrolled, setScrolled] = useState(false)
  // Pages that already lead with the slogan don't repeat it in the footer.
  const sloganOnPage = page === 'about' || (page === 'home' && home === 'a')

  // Match the page background behind the site (overscroll, short pages), and restore it on the way out.
  useLayoutEffect(() => {
    const prev = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--bg')
    return () => { document.body.style.background = prev }
  }, [])

  useEffect(() => {
    if (!introMounted) return
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [introMounted])

  const handleIntroDone = useCallback(() => {
    setReady(true)
    document.body.style.overflow = ''
    setTimeout(() => setIntroMounted(false), 520)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // New page: back to the top, close the menu, and reveal sections as they scroll into view.
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0)
    const main = rootRef.current.querySelector('main')
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return
      e.target.classList.add('in')
      e.target.querySelectorAll('.draw').forEach((d) => d.classList.add('in'))
      io.unobserve(e.target)
    }), { threshold: 0.15 })
    main.querySelectorAll('.rv, .steps').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const close = (e) => { if (!e.target.closest('.drawer, .burger')) setDrawerPath(null) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [drawerOpen])

  const onResidents = page === 'residents'

  return (
    <SiteContext.Provider value={{ ready }}>
      <div ref={rootRef} className={`site${ready ? ' ready' : ''}`} data-palette={theme} data-page={page}>
        {introMounted && <Intro onDone={handleIntroDone} />}

        <header className={`nav${scrolled || page !== 'home' ? ' solid' : ''}`}>
          <div className='wrap'>
            <Link className='brand' to='/' aria-label='In Time Realty home'>
              <BrandMark /><span>In Time Realty</span>
            </Link>
            <nav className='nav-links' aria-label='Main'>
              <NavLink to='/about'>About</NavLink>
              <NavLink to='/contact'>Contact</NavLink>
            </nav>
            <Link className='btn btn-ghost' to='/residents' aria-current={onResidents ? 'page' : undefined}>Resident sign-in</Link>
            <button className='burger' type='button' aria-label='Menu' aria-expanded={drawerOpen} aria-controls='drawer'
              onClick={() => setDrawerOpen(!drawerOpen)}><i /><i /><i /></button>
          </div>
        </header>
        <div className={`drawer${drawerOpen ? ' open' : ''}`} id='drawer'>
          <Link to='/about'>About</Link>
          <Link to='/contact'>Contact</Link>
          <Link className='btn btn-primary' to='/residents' aria-current={onResidents ? 'page' : undefined}>Resident sign-in</Link>
        </div>

        <main id='view' tabIndex={-1}>
          <Outlet />
        </main>

        <footer>
          <div className='wrap'>
            <div>
              <Link className='brand' to='/'><BrandMark size={20} /><span>In Time Realty</span></Link>
              {!sloganOnPage && (
                <p style={{ marginTop: 14, fontFamily: 'var(--serif)', fontStyle: 'italic', fontSize: 18, color: 'var(--accent)' }}>{SLOGAN}.</p>
              )}
              <p className='muted' style={{ marginTop: 6, fontSize: 15, maxWidth: '28em' }}>
                Locally owned rental homes in Wichita and Derby, Kansas. An Omnivation company.
              </p>
            </div>
            <div className='foot-mail'>
              <h4>Email</h4>
              <a className='link' href={`mailto:${EMAIL}`} style={{ display: 'inline' }}>{EMAIL}</a>
            </div>
            <div className='legal'>
              <span>© {new Date().getFullYear()} In Time Realty</span>
              <span>
                <Link style={{ display: 'inline', fontSize: 13 }} to='/privacy'>Privacy</Link>
                {' · '}
                <Link style={{ display: 'inline', fontSize: 13 }} to='/terms'>Terms</Link>
              </span>
            </div>
          </div>
        </footer>
      </div>
    </SiteContext.Provider>
  )
}
