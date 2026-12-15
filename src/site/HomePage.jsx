import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { HERO, KEYS, keyedHouse, ICON } from './drawings'
import { home, heroStyle } from './visit'
import { useSite } from './shared'
import Drawing from './Drawing'
import ContactForm from './ContactForm'

// "Ask about availability" on the homepage jumps to the form further down instead of leaving the page.
function AskButton() {
  const onClick = (e) => {
    const target = document.getElementById('write')
    if (!target) return
    e.preventDefault()
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(() => target.querySelector('input')?.focus({ preventScroll: true }), 600)
  }
  return <Link className='btn btn-primary' to='/contact' onClick={onClick}>Ask about availability <span className='arr'>→</span></Link>
}

// Shown on phones only; on larger screens "Resident sign-in" is already in the top bar.
const LiveHere = () => <Link className='btn btn-ghost phone-only' to='/residents'>I live here</Link>

function HomeA() {
  const { ready } = useSite()
  return (
    <>
      <section className='a-hero'>
        <div className='wrap'>
          <div>
            <div className='where hero-in' style={{ '--hd': '0ms' }}><i />Where timing meets opportunity</div>
            <h1 className='hero-in' style={{ '--hd': '120ms' }}>
              Good homes, kept up by people who <em className='em-a' style={{ fontStyle: 'italic' }}>answer</em>.
            </h1>
            <p className='lede hero-in' style={{ '--hd': '240ms' }}>
              Rental homes in Wichita and Derby, Kansas. We own and manage every one. When something breaks, you reach us, not a call center.
            </p>
            <div className='ctas hero-in' style={{ '--hd': '360ms' }}>
              <AskButton />
              <LiveHere />
            </div>
          </div>
          <Drawing className={`art draw hero-draw hero-in${ready ? ' in' : ''}`} svg={HERO_SVG} />
        </div>
      </section>

      <section className='sec sec-alt'>
        <div className='wrap'>
          <div className='sec-head rv' style={{ marginBottom: 16 }}>
            <div><div className='kicker' style={{ color: 'var(--accent-2)' }}>Renting with us</div><h2>We don’t post listings. Ask us.</h2></div>
          </div>
          <p className='muted rv' style={{ fontSize: 17, maxWidth: '40em', marginBottom: 44 }}>
            Our homes rarely open up, so tell us what you need and we’ll let you know whether anything is open now or coming up.
          </p>
          <div className='steps'>
            <div className='rail' />
            <div className='step rv'><div className='n'>1</div><h3>Ask what’s open</h3><p>Tell us what you need and when you’d like to move in. The form is below.</p></div>
            <div className='step rv' style={{ '--rd': '150ms' }}><div className='n'>2</div><h3>Tour and apply</h3><p>If a home fits, we set up a time for you to see it.</p></div>
            <div className='step rv' style={{ '--rd': '300ms' }}><div className='n'>3</div><h3>Sign and move in</h3><p>E-sign your lease, pick up keys, and set up your resident login.</p></div>
          </div>
        </div>
      </section>

      <section className='sec'>
        <div className='wrap'>
          <div className='sec-head rv'><div><div className='kicker'>Living here</div><h2>What every lease includes.</h2></div></div>
          <div className='facts-list rv'>
            <Fact icon='rent' title='Rent with receipts'>Log each payment in your portal and get a receipt once we confirm it.</Fact>
            <Fact icon='lease' title='Lease on your phone'>Read it, ask questions, and sign without printing anything.</Fact>
            <Fact icon='fix' title='Repairs you can track'>Send photos with your request. You’ll see when it’s scheduled and when it’s fixed.</Fact>
            <Fact icon='file' title='Records in one place'>Payment history and documents, ready if you need them for taxes or your next lease.</Fact>
          </div>
        </div>
      </section>

      <section className='sec' id='write'><div className='wrap'><ContactForm /></div></section>
    </>
  )
}

function Fact({ icon, title, children }) {
  return (
    <div className='fact'>
      <Drawing svg={ICON[icon]} contents />
      <h3>{title}</h3><p>{children}</p>
    </div>
  )
}

const PARTS = { 1: 'mail', 2: 'win', 3: 'door', 4: 'roof' }
// Built once per visit.
const HERO_SVG = HERO[heroStyle]()
const KEYED_SVG = keyedHouse()

function HomeC() {
  const { ready } = useSite()
  const drawRef = useRef(null)
  const [pinned, setPinned] = useState(0)
  const [hover, setHover] = useState(0)
  const active = hover || pinned

  // Highlight the matching part of the drawing for the note being hovered, focused, or tapped.
  useEffect(() => {
    const svg = drawRef.current?.querySelector('.keyed')
    if (!svg) return
    svg.classList.toggle('focus', !!active)
    svg.querySelectorAll('.part').forEach((g) => g.classList.toggle('hot', g.dataset.part === PARTS[active]))
    svg.querySelectorAll('.tag').forEach((t) => t.classList.toggle('hot', +t.dataset.k === active))
  }, [active])

  const tagKey = (e) => +(e.target.closest?.('.tag')?.dataset.k || 0)
  const toggle = (k) => setPinned((p) => (p === k ? 0 : k))

  return (
    <div className='c-sheet'>
      <section className='c-hero'>
        <div className='wrap'>
          <div className='c-frame hero-in' style={{ '--hd': '0ms' }}>
            <div className='c-top'>
              <div className='c-copy'>
                <div className='mono'>Sheet A-1 · Homepage</div>
                <h1>Rental homes in Wichita, with the <span className='em-a'>details worked out</span>.</h1>
                <p>In Time Realty owns and manages rental homes in Wichita and Derby. Tap the numbers on the drawing to see how residents use each part.</p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
                  <AskButton />
                  <LiveHere />
                </div>
              </div>
              <div ref={drawRef}
                onMouseOver={(e) => { const k = tagKey(e); if (k) setHover(k) }}
                onMouseOut={(e) => { if (tagKey(e)) setHover(0) }}
                onFocus={(e) => { const k = tagKey(e); if (k) setHover(k) }}
                onBlur={(e) => { if (tagKey(e)) setHover(0) }}
                onClick={(e) => { const k = tagKey(e); if (k) toggle(k) }}
                onKeyDown={(e) => { const k = tagKey(e); if (k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(k) } }}>
                <Drawing className={`c-draw draw hero-draw${ready ? ' in' : ''}`} svg={KEYED_SVG} />
              </div>
            </div>
            <div className='c-notes'>
              {KEYS.map((k) => (
                <button key={k.k} type='button' className={active === k.k ? 'hot' : undefined} aria-pressed={pinned === k.k}
                  onMouseEnter={() => setHover(k.k)} onMouseLeave={() => setHover(0)}
                  onFocus={() => setHover(k.k)} onBlur={() => setHover(0)} onClick={() => toggle(k.k)}>
                  <span className='k'>{k.k}</span>
                  <span><b>{k.h}</b><span className='d'>{k.d}</span></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className='sec' style={{ paddingTop: 56 }}>
        <div className='wrap'>
          <div className='sheet-label rv'><span className='id'>A-2</span><span className='mono' style={{ color: 'var(--ink)' }}>Renting with us</span><span className='rule' /></div>
          <p className='c-lead rv'>We don’t post listings. Write to us and we’ll tell you what’s open.</p>
          <div className='spec rv'>
            <div><span className='mono'>Step 01</span><h3>Ask what’s open</h3><p>Tell us what you need and your move-in date.</p></div>
            <div><span className='mono'>Step 02</span><h3>Tour &amp; approval</h3><p>See the home in person before you sign anything.</p></div>
            <div><span className='mono'>Step 03</span><h3>Sign &amp; move in</h3><p>E-sign, pick up keys, and get your portal login.</p></div>
          </div>
        </div>
      </section>

      <section className='sec' id='write' style={{ paddingTop: 24 }}>
        <div className='wrap'>
          <div className='sheet-label rv'><span className='id'>A-3</span><span className='mono' style={{ color: 'var(--ink)' }}>Contact</span><span className='rule' /></div>
          <ContactForm />
        </div>
      </section>
    </div>
  )
}

export default function HomePage() {
  return home === 'c' ? <HomeC /> : <HomeA />
}
