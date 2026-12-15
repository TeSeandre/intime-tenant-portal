export default function AboutPage() {
  return (
    <>
      <section className='page-hero'><div className='wrap'>
        <div className='mono crumb'>About</div>
        <h1 className='hero-in'>Where timing meets opportunity.</h1>
        <p className='hero-in' style={{ '--hd': '120ms' }}>Housing that’s consistent, quality, and honest.</p>
      </div></section>
      <section className='sec' style={{ paddingTop: 56 }}><div className='wrap'>
        <div className='prose rv'>
          <p>In Time Realty owns and manages rental homes in Wichita and Derby, Kansas. We’re an Omnivation company.</p>
          <h2>Square business</h2>
          <p>We believe a lease is a two-way promise. We keep the homes in good shape, respond when you reach out, and do what we say we’ll do. In return, we ask residents to pay on time, take care of the home, and tell us early when something’s wrong.</p>
          <p>Fair dealing, both ways. That’s the whole idea.</p>
        </div>
        <div className='values rv'>
          <div><span className='mono'>Consistent</span><h3>The same standard, every time</h3><p>Every home held to the same standard, and every question gets a reply within one business day.</p></div>
          <div><span className='mono'>Quality</span><h3>Repairs done right</h3><p>Problems get fixed properly, not patched over.</p></div>
          <div><span className='mono'>Honest</span><h3>No surprises</h3><p>Clear terms, fees explained before you apply, and straight answers.</p></div>
        </div>
      </div></section>
    </>
  )
}
