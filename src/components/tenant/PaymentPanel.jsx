import { paymentQuote } from '../../lib/paymentFee'
import { useRef, useState } from 'react'
import NavLayout from '../shared/NavLayout'
import { useAuth } from '../../hooks/useAuth'
import { useLedger } from '../../hooks/useLedger'
import { submitRentPayment } from '../../lib/payments'
import T from '../../lib/theme'
const font = "'DM Sans', 'Avenir', sans-serif"
const mono = "'DM Mono', 'SF Mono', monospace"

const inputStyle = {
  width: '100%', background: T.bgHover, border: `1px solid ${T.tanFaded}`,
  borderRadius: '8px', padding: '10px 12px', fontSize: '13px',
  color: T.tan, fontFamily: font, outline: 'none',
  boxSizing: 'border-box', transition: 'border-color 200ms ease',
}

export default function PaymentPanel() {
  const { user, profile } = useAuth()
  const { charges, balance, loading: ledgerLoading, error: ledgerError } = useLedger(user?.id)
  const [amount, setAmount] = useState('')
  const [referenceNote, setReferenceNote] = useState('')
  const [method, setMethod] = useState('cashapp')
  const quote = paymentQuote(amount, method)
  const labels = { cashapp: 'Cash App', cash: 'Cash', cashier_check: "Cashier’s check" }
  function choose(next) {
    setMethod(next)
    setPaid(false)
    setReferenceNote('')
    setCopyStatus('')
    setError(null)
  }
  const [btnState, setBtnState] = useState('idle') // idle | processing | success
  const [error, setError] = useState(null)
  const [submittedAmount, setSubmittedAmount] = useState(null)
  const [paid, setPaid] = useState(false)
  const [rentMonth, setRentMonth] = useState(() => {
    return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date()).slice(0,7)
  })
  const [copyStatus, setCopyStatus] = useState('')
  const tenantName = (profile?.full_name || '').trim().replace(/[|\r\n]/g, ' ').replace(/\s+/g,' ')
  const paymentMemo = 'RENT | ' + rentMonth + ' | ' + (tenantName || 'Your full lease name')
  async function copyMemo() {
    if (!tenantName || !/^\d{4}-\d{2}$/.test(rentMonth)) return
    try { await navigator.clipboard.writeText(paymentMemo); setCopyStatus('Copied. Paste this into your Cash App payment note.') }
    catch { setCopyStatus('Select and copy the note manually.') }
  }
  const submitting = useRef(false)

  const fmt = n => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`

  async function handleSubmit() {
    if (submitting.current || !paid) return
    if (!labels[method] || !/^\d{4}-(0[1-9]|1[0-2])$/.test(rentMonth)) {
      setError('Select a payment method and rent month.')
      return
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) {
      setError('Enter a valid payment amount.')
      return
    }
    if (Number(amount) > 50000) {
      setError('Amount exceeds maximum. Contact your property manager for large payments.')
      return
    }
    submitting.current = true
    setError(null)
    setBtnState('processing')
    try {
      const { error: payErr } = await submitRentPayment({
        amount: quote.rent,
        fee: quote.fee,
        method,
        dueDate: charges.find(c=>c.type==="rent" && c.date?.startsWith(rentMonth+"-"))?.date ?? rentMonth + "-01",
        referenceNote: ['RENT', rentMonth, referenceNote.trim()].filter(Boolean).join(' | '),
      })
      if (payErr) throw payErr
      setSubmittedAmount(quote)
      setBtnState('success')
      setAmount('')
      setReferenceNote('')
      setPaid(false)
    } catch {
      setError('Submission could not be verified. Check payment history before retrying; do not send money again.')
      setBtnState('idle')
    } finally { submitting.current = false }
  }

  const btnBg = btnState === 'success' ? T.olive : btnState === 'processing' ? T.bgHover : T.terra
  const btnColor = btnState === 'processing' ? T.tanSoft : '#fff'
  const btnShadow = btnState === 'success' ? `0 0 24px ${T.oliveGlow}` : `0 4px 16px ${T.terraGlow}`

  return (
    <NavLayout>
      <div style={{ maxWidth: '520px', margin: '0 auto', fontFamily: font }}>
        <h1 style={{ fontSize: '20px', fontWeight: 400, color: T.tan, marginBottom: '24px', letterSpacing: '0.3px' }}>
          Pay Rent
        </h1>

        {/* Balance card */}
        <div style={{
          background: T.bgCard, borderRadius: '14px', padding: '24px',
          border: `1px solid ${T.tanFaded}`, marginBottom: '20px',
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', top: '-40px', right: '-40px', width: '150px', height: '150px',
            borderRadius: '50%', background: `radial-gradient(circle, ${T.terraGlow} 0%, transparent 70%)`,
            pointerEvents: 'none',
          }} />
          <div style={{ fontSize: '9px', letterSpacing: '2px', color: T.textDim, textTransform: 'uppercase', marginBottom: '8px' }}>
            Balance Due
          </div>
          <div style={{ fontSize: '36px', fontWeight: 300, color: balance > 0 ? T.terra : T.tan, fontFamily: mono }}>
            {ledgerLoading || ledgerError ? '—' : charges.length ? fmt(balance) : 'Not established'}
          </div>
        </div>

        {ledgerError && <p role="alert" style={{ color: T.tan }}>Balance unavailable. Confirm the amount with your manager before submitting.</p>}

        <fieldset disabled={btnState!=='idle'} style={{border:0,padding:0,margin:'0 0 18px',display:'grid',gap:12,color:T.bright,minWidth:0}}>
          <legend style={{marginBottom:12}}>Payment method</legend>
          <label><input type="radio" name="channel" checked={method==='cashapp'} onChange={()=>choose('cashapp')}/> Cash App · Preferred · No portal fee</label>
          <label><input type="radio" name="channel" checked={method!=='cashapp'} onChange={()=>choose('')}/> Other · Cash or check · 1.5% convenience fee</label>
          {method!=='cashapp' && <>
            <label>Choose a payment method
              <select value={method} onChange={e=>choose(e.target.value)} style={inputStyle}>
                <option value="">Select a method</option>
                <option value="cash">Cash</option>
                <option value="cashier_check">Cashier’s check</option>
              </select>
            </label>
            <p style={{lineHeight:1.6,margin:0}}>Arrange delivery with your manager in the <a href="/tenant/inbox" style={{color:T.tan}}>portal inbox</a>. Request a receipt and report the payment here only after handing it over. The 1.5% convenience fee is calculated on the rent amount you enter below.</p>
          </>}
            <label htmlFor="rent-payment-month" style={{fontSize:13,color:T.textMid}}>Rent month being paid</label>
            <input id="rent-payment-month" type="month" value={rentMonth} onChange={e=>{setRentMonth(e.target.value);setPaid(false);setCopyStatus('')}} style={{...inputStyle,colorScheme:T.isDark?'dark':'light'}}/>
        </fieldset>
        {method==='cashapp' && (
        <div style={{
          background: T.bgCard, borderRadius: '10px', padding: '14px 16px',
          border: `1px solid ${T.tanFaded}`, marginBottom: '20px',
          borderLeft: `3px solid ${T.terra}`,
        }}>
          <p style={{ fontSize: '12px', fontWeight: 500, color: T.terra, marginBottom: '8px', letterSpacing: '0.3px' }}>
            How to pay with Cash App
          </p>
          <ol style={{ margin: 0, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {[
              'Open Cash App and verify the recipient is In Time Hamilton ($HamiltonITRE).',
              'Make sure your Cash App display name matches your full name on the lease. If someone else pays for you, contact your manager first.',
              'Select the rent month below and copy the exact payment note into Cash App before sending.',
              'Return here and enter the amount and transaction reference or note.',
              'Your manager verifies receipt before crediting your rent ledger.',
            ].map((step, i) => (
              <li key={i} style={{ fontSize: '12px', color: T.textMid }}>{step}</li>
            ))}
          </ol>
          <div style={{marginTop:16,background:T.bgAlt,border:'1px solid '+T.tanGhost,borderRadius:10,padding:14,display:'grid',gap:10}}>
            <label htmlFor="cashapp-rent-note" style={{fontSize:13,color:T.bright}}>Required Cash App payment note</label>
            <input id="cashapp-rent-note" readOnly value={paymentMemo} onFocus={e=>e.target.select()} style={{...inputStyle,fontFamily:mono}}/>
            <button type="button" onClick={copyMemo} disabled={!tenantName || !/^\d{4}-\d{2}$/.test(rentMonth)} style={{padding:12,borderRadius:8,border:'1px solid '+T.tanGhost,background:T.bgHover,color:T.bright,fontSize:14}}>Copy payment note</button>
            <p role="status" style={{fontSize:12,color:T.textMid,lineHeight:1.5}}>{copyStatus || 'Use this exact note, including the separators. Choose the month the payment is for, not necessarily the current month.'}</p>
            {!tenantName && <p role="alert" style={{fontSize:13,color:T.bright}}>Your lease name is unavailable. Contact your manager before paying.</p>}
            <p style={{fontSize:12,color:T.textMid,lineHeight:1.5}}>For partial rent, use the same month and name. For deposits, fees or payments covering several months, contact your manager for instructions.</p>
          </div>
          <a href="https://cash.app/$HamiltonITRE" target="_blank" rel="noopener noreferrer" style={{display:'block',marginTop:16,padding:'14px',textAlign:'center',borderRadius:10,background:T.terra,color:T.bg,fontSize:15,fontWeight:600,textDecoration:'none',boxShadow:`0 4px 16px ${T.terraGlow}`}}>Open Cash App</a>
          <p style={{fontFamily:mono,fontSize:14,color:T.bright,textAlign:'center',marginTop:10}}>$HamiltonITRE</p>
          <p style={{fontSize:13,color:T.textMid,lineHeight:1.6,marginTop:8}}>Opens Cash App or its website. Verify $HamiltonITRE and the amount before sending. InTime does not collect or automatically verify funds. A payment notification is not proof of receipt.</p>
        </div>)}

        {error && (
          <div style={{
            background: 'rgba(194,112,62,0.08)', border: `1px solid ${T.terraGlow}`,
            borderRadius: '8px', padding: '10px 14px', fontSize: '12px', color: T.terra,
            marginBottom: '16px',
          }}>
            {error}
          </div>
        )}

        {/* Form */}
        <div style={{
          background: T.bgCard, borderRadius: '14px', padding: '20px',
          border: `1px solid ${T.tanFaded}`, display: 'flex', flexDirection: 'column', gap: '16px',
        }}>
          <div>
            <label htmlFor="payment-amount" style={{ fontSize: '11px', letterSpacing: '1px', color: T.textDim, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
              Rent amount before fees ($)
            </label>
            <input id="payment-amount"
              type='number' disabled={btnState!=='idle'} min='0.01' step='0.01' value={amount}
              onChange={e => {setAmount(e.target.value);setPaid(false)}}
              placeholder='0.00'
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = T.terra}
              onBlur={e => e.target.style.borderColor = T.tanFaded}
            />
          </div>

          {method && btnState!=='success' && <div aria-live="polite" style={{color:T.bright,lineHeight:1.8}}>
            <div>Convenience fee {method==='cashapp'?'':'(1.5%)'} <strong>{quote ? fmt(quote.fee) : '—'}</strong></div>
            <div>Total to pay <strong>{quote ? fmt(quote.total) : '—'}</strong></div>
            {method!=='cashapp' && <small>Only the rent amount is credited to your rent balance. To avoid the fee, choose Cash App.</small>}
          </div>}
          <div>
            <label htmlFor="payment-referenceNote" style={{ fontSize: '11px', letterSpacing: '1px', color: T.textDim, textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
              {method==='cashapp'?'Cash App reference (optional)':'Receipt reference (optional) · Omit bank details'}
            </label>
            <textarea id="payment-referenceNote"
              rows={2} maxLength={180} value={referenceNote}
              onChange={e => setReferenceNote(e.target.value)}
              placeholder='Enter a transaction reference or note'
              style={{ ...inputStyle, resize: 'none' }}
              onFocus={e => e.target.style.borderColor = T.terra}
              onBlur={e => e.target.style.borderColor = T.tanFaded}
            />
          </div>

          <label style={{display:'flex',alignItems:'center',gap:10,fontSize:14,color:T.bright,lineHeight:1.5}}>
            <input type="checkbox" checked={paid} onChange={e=>setPaid(e.target.checked)} disabled={btnState!=='idle'} style={{width:20,flexShrink:0,accentColor:T.terra}}/>
            I have already {method==='cashapp'?'sent this payment through Cash App':'delivered this payment to management'}{quote && method ? ' totaling '+fmt(quote.total) : ''}.
          </label>
          {/* Animated submit button */}
          <button
            onClick={btnState === 'idle' ? handleSubmit : undefined}
            disabled={btnState !== 'idle' || !paid || !quote || !method || !rentMonth}
            style={{
              padding: '14px', borderRadius: '10px', border: 'none',
              fontFamily: font, fontSize: '13px', fontWeight: 500,
              letterSpacing: '0.5px', cursor: btnState === 'idle' ? 'pointer' : 'default',
              position: 'relative', overflow: 'hidden',
              background: btnBg, color: btnColor,
              transition: 'all 500ms cubic-bezier(0.34,1.56,0.64,1)',
              transform: btnState === 'success' ? 'scale(1.02)' : 'scale(1)',
              boxShadow: btnShadow,
            }}
          >
            {btnState === 'processing' && (
              <div style={{
                position: 'absolute', inset: 0,
                background: `linear-gradient(90deg, transparent, ${T.tanFaded}, transparent)`,
                animation: 'shimmer 1.2s ease infinite',
              }} />
            )}
            <span style={{ position: 'relative', zIndex: 1 }}>
              {btnState === 'idle' && 'Report payment'}
              {btnState === 'processing' && 'Processing...'}
              {btnState === 'success' && '✓ Submitted for Review'}
            </span>
          </button>
        </div>

        {/* Receipt slide-down */}
        <div style={{
          marginTop: '12px', borderRadius: '10px', overflow: 'hidden',
          background: T.bgCard, border: `1px solid ${T.tanFaded}`,
          maxHeight: btnState === 'success' ? '200px' : '0',
          opacity: btnState === 'success' ? 1 : 0,
          transition: 'all 600ms cubic-bezier(0.34,1.56,0.64,1) 200ms',
          padding: btnState === 'success' ? '16px' : '0 16px',
        }}>
          <div role="status" style={{ fontSize: '12px', letterSpacing: '1px', color: T.textDim, textTransform: 'uppercase', marginBottom: '12px' }}>
            Payment Notification
          </div>
          {[
            ['Rent', submittedAmount ? fmt(submittedAmount.rent) : '—'],
            ['Convenience fee', submittedAmount ? fmt(submittedAmount.fee) : '—'],
            ['Total reported', submittedAmount ? fmt(submittedAmount.total) : '—'],
            ['Method', labels[method]],
            ['Status', 'Pending Manager Review'],
          ].map(([label, val], i) => (
            <div key={label} style={{
              display: 'flex', justifyContent: 'space-between', padding: '6px 0',
              borderBottom: i < 2 ? `1px solid ${T.tanFaded}` : 'none',
              opacity: btnState === 'success' ? 1 : 0,
              transform: btnState === 'success' ? 'translateX(0)' : 'translateX(-10px)',
              transition: `all 400ms ease ${300 + i * 100}ms`,
            }}>
              <span style={{ fontSize: '12px', color: T.textMid }}>{label}</span>
              <span style={{ fontSize: '12px', color: T.tan, fontFamily: mono }}>{val}</span>
            </div>
          ))}
        </div>

        <style>{`
          @keyframes shimmer {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(100%); }
          }
          input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.5); }
        `}</style>
      </div>
    </NavLayout>
  )
}
