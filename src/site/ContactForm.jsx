import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { EMAIL } from './shared'

const TOPICS = [
  ['availability', 'Whether a home is available'],
  ['waitlist', 'Getting on the list for the next opening'],
  ['resident', 'I already live in one of your homes'],
  ['other', 'Something else'],
]
// Same pattern the database enforces.
const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/
const LIMITS = { name: 120, email: 254, message: 2000 }

export default function ContactForm({ title = 'Ask us anything.' }) {
  const [form, setForm] = useState({ name: '', email: '', topic: 'availability', message: '' })
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [emailError, setEmailError] = useState('')
  const [sentTo, setSentTo] = useState('')

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function onSubmit(e) {
    e.preventDefault()
    if (status === 'sending') return
    const email = form.email.trim()
    if (!EMAIL_RE.test(email)) {
      setEmailError(email ? 'That email doesn’t look right.' : 'Add your email so we can reply.')
      e.currentTarget.querySelector('#f-email')?.focus()
      return
    }
    setEmailError('')
    setStatus('sending')
    const { error } = await supabase.from('contact_inquiries').insert({
      name: form.name.trim() || null,
      email,
      topic: form.topic,
      message: form.message.trim() || null,
    })
    // 23505 = this email already wrote today; we already have their message, so treat it as received.
    if (error && error.code !== '23505') { setStatus('error'); return }
    setSentTo(email)
    setStatus('sent')
  }

  return (
    <div className='contact-grid'>
      <div className='rv'>
        <h2 style={{ fontSize: 'clamp(30px,3.8vw,44px)', lineHeight: 1.12, marginBottom: 16 }}>{title}</h2>
        <p className='muted' style={{ fontSize: 17, marginBottom: 32 }}>
          A real person reads every message and replies within one business day.
        </p>
        <div className='info'>
          <div className='item'><div className='mono'>Email</div><a className='link' href={`mailto:${EMAIL}`}>{EMAIL}</a></div>
        </div>
      </div>

      {status === 'sent' ? (
        <div className='ok card rv in' role='status'>
          <h3 style={{ fontSize: 24, marginBottom: 8 }}>Thanks, we’ve got it.</h3>
          <p className='muted'>You’ll hear from us within one business day at <b>{sentTo}</b>.</p>
        </div>
      ) : (
        <form className='form card rv' style={{ '--rd': '120ms' }} noValidate onSubmit={onSubmit}>
          <div className='row2'>
            <div className='field'>
              <label htmlFor='f-name'>Name</label>
              <input id='f-name' name='name' autoComplete='name' maxLength={LIMITS.name} value={form.name} onChange={set('name')} />
            </div>
            <div className={`field${emailError ? ' err' : ''}`}>
              <label htmlFor='f-email'>Email</label>
              <input id='f-email' name='email' type='email' autoComplete='email' required maxLength={LIMITS.email}
                aria-invalid={!!emailError} aria-describedby={emailError ? 'f-email-msg' : undefined}
                value={form.email} onChange={set('email')} />
              {emailError && <div className='msg' id='f-email-msg'>{emailError}</div>}
            </div>
          </div>
          <div className='field'>
            <label htmlFor='f-about'>I’m asking about</label>
            <select id='f-about' name='topic' value={form.topic} onChange={set('topic')}>
              {TOPICS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
          </div>
          <div className='field'>
            <label htmlFor='f-msg'>Message <span style={{ color: 'var(--ink-3)' }}>(optional)</span></label>
            <textarea id='f-msg' name='message' maxLength={LIMITS.message} placeholder='Bedrooms you need, move-in date, pets…'
              value={form.message} onChange={set('message')} />
          </div>
          {status === 'error' && (
            <p className='form-msg' role='alert'>
              That didn’t send. Please try again, or email us at <a className='link' href={`mailto:${EMAIL}`}>{EMAIL}</a>.
            </p>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className='btn btn-primary' type='submit' disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : <>Send message <span className='arr'>→</span></>}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
