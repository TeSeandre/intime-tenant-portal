import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { ICON } from './drawings'
import Drawing from './Drawing'

const Icon = ({ name }) => <Drawing svg={ICON[name]} contents />

// Sign-in comes first: "I live here" and "Resident sign-in" land right on the email and password fields.
// Uses the same Supabase sign-in and role redirect as /login.
function SignIn() {
  const navigate = useNavigate()
  const emailRef = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    // Only on devices with a mouse, so phones don't pop the keyboard over the page.
    if (matchMedia('(pointer:fine)').matches) {
      const t = setTimeout(() => emailRef.current?.focus({ preventScroll: true }), 400)
      return () => clearTimeout(t)
    }
  }, [])

  async function onSubmit(e) {
    e.preventDefault()
    if (busy) return
    if (!email.trim() || !password) { setError('Enter your email and password.'); return }
    setError('')
    setBusy(true)
    try {
      const { data, error: authErr } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (authErr) throw authErr
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).single()
      navigate(profile?.role === 'admin' ? '/admin/dashboard' : '/tenant/dashboard')
    } catch {
      // Same message for every failure, so the form doesn't reveal which emails have accounts.
      setError('That email and password don’t match. Try again, or reset your password.')
      setBusy(false)
    }
  }

  return (
    <form className='card form signin hero-in' style={{ '--hd': '0ms' }} noValidate onSubmit={onSubmit}>
      <h1 style={{ fontSize: 'clamp(30px,4vw,40px)', marginBottom: 2 }}>Resident sign-in</h1>
      <p className='muted' style={{ fontSize: 15, marginBottom: 6 }}>Use the email on your lease.</p>
      <div className='field'>
        <label htmlFor='r-email'>Email</label>
        <input ref={emailRef} id='r-email' type='email' autoComplete='email' value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className='field'>
        <label htmlFor='r-pw'>Password</label>
        <input id='r-pw' type='password' autoComplete='current-password' value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <p className='form-msg' role='alert'>{error}</p>}
      <button className='btn btn-primary' type='submit' style={{ justifyContent: 'center' }} disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </button>
      <Link className='link' to='/login?forgot=1' style={{ fontSize: 14, justifySelf: 'start' }}>Forgot your password?</Link>
    </form>
  )
}

export default function ResidentsPage() {
  return (
    <>
      <section className='res-top'><div className='wrap'>
        <SignIn />
        <div className='res-intro hero-in' style={{ '--hd': '120ms' }}>
          <div className='mono crumb'>Residents</div>
          <h2 style={{ fontSize: 'clamp(28px,3.6vw,44px)', lineHeight: 1.12 }}>Rent, repairs, and your lease, in one place.</h2>
          <p className='muted' style={{ fontSize: 17, marginTop: 14 }}>
            Haven’t set up a login yet? Check your move-in email or <Link className='link' to='/contact'>write to us</Link>.
          </p>
        </div>
      </div></section>
      <section className='sec' style={{ paddingTop: 48 }}><div className='wrap'>
        <div className='kicker'>In the portal</div>
        <div className='tasks rv'>
          <div className='task'><Icon name='rent' /><div><h3>Pay rent</h3><p>Log each payment. Once we confirm it, your receipt appears in payment history. Payment instructions are inside once you sign in.</p></div></div>
          <div className='task'><Icon name='fix' /><div><h3>Request a repair</h3><p>Describe it and add photos. You’ll see when it’s been seen, scheduled, and finished.</p></div></div>
          <div className='task'><Icon name='lease' /><div><h3>Your lease</h3><p>Read it any time. New leases and renewals are signed right here.</p></div></div>
          <div className='task'><Icon name='file' /><div><h3>Notices &amp; messages</h3><p>Announcements from us and your message history with us.</p></div></div>
        </div>
        <div className='urgent rv'>
          <h3>Something urgent?</h3>
          <p>For active water leaks, no heat in winter, or a lockout, submit a repair request in the portal and mark it urgent. Urgent requests go to the top of our list. If you smell gas, leave the home and call 911 and your gas company first.</p>
        </div>
      </div></section>
    </>
  )
}
