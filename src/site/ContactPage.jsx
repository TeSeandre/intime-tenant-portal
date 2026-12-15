import ContactForm from './ContactForm'

export default function ContactPage() {
  return (
    <>
      <section className='page-hero'><div className='wrap'>
        <div className='mono crumb'>Contact</div>
        <h1 className='hero-in'>Ask about availability.</h1>
        <p className='hero-in' style={{ '--hd': '120ms' }}>
          We don’t post listings online. Our homes in Wichita and Derby rarely open up, so tell us what you need and we’ll let you know what’s open now or coming up. Questions about anything else go here too.
        </p>
      </div></section>
      <section className='sec' style={{ paddingTop: 56 }}><div className='wrap'>
        <div className='steps'>
          <div className='rail' />
          <div className='step rv'><div className='n'>1</div><h3>Ask what’s open</h3><p>Bedrooms, move-in date, pets: whatever matters to you.</p></div>
          <div className='step rv' style={{ '--rd': '150ms' }}><div className='n'>2</div><h3>Tour and apply</h3><p>If a home fits, we set up a time for you to see it.</p></div>
          <div className='step rv' style={{ '--rd': '300ms' }}><div className='n'>3</div><h3>Sign and move in</h3><p>E-sign your lease and get your resident login.</p></div>
        </div>
      </div></section>
      <section className='sec sec-alt' id='write'><div className='wrap'><ContactForm title='Send us a message.' /></div></section>
    </>
  )
}
