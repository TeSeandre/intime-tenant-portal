import { useEffect, useState } from 'react'
import NavLayout from '../shared/NavLayout'
import { supabase } from '../../lib/supabase'
import T from '../../lib/theme'
const font = "'DM Sans', 'Avenir', sans-serif"
const mono = "'DM Mono', 'SF Mono', monospace"

const TOPIC_LABELS = {
  availability: 'Whether a home is available',
  waitlist: 'Next opening list',
  resident: 'Current resident',
  other: 'Something else',
}

// Messages sent from the contact form on the public site. Only admins can read them (RLS).
export default function Inquiries() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function load() {
      const { data, error: err } = await supabase
        .from('contact_inquiries')
        .select('id, name, email, topic, message, created_at')
        .order('created_at', { ascending: false })
        .limit(200)
      if (err) setError('Couldn’t load inquiries.')
      else setRows(data)
      setLoading(false)
    }
    load()
  }, [])

  return (
    <NavLayout>
      <div style={{ maxWidth: '720px', margin: '0 auto', fontFamily: font }}>
        <h1 style={{ fontSize: '20px', fontWeight: 400, color: T.tan, marginBottom: '6px', letterSpacing: '0.3px' }}>
          Inquiries
        </h1>
        <p style={{ fontSize: '12px', color: T.textDim, marginBottom: '24px' }}>
          Messages from the contact form on the website. Reply by email.
        </p>

        {loading ? (
          <p style={{ fontSize: '13px', color: T.textDim }}>Loading…</p>
        ) : error ? (
          <p style={{ fontSize: '13px', color: T.terra }}>{error}</p>
        ) : rows.length === 0 ? (
          <p style={{ fontSize: '13px', color: T.textDim }}>No inquiries yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {rows.map((r) => (
              <div key={r.id} style={{ background: T.bgCard, borderRadius: '10px', padding: '14px 16px', border: `1px solid ${T.tanFaded}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <p style={{ fontSize: '13px', fontWeight: 500, color: T.tan, margin: 0 }}>{r.name || 'No name given'}</p>
                  <p style={{ fontSize: '11px', color: T.textDim, margin: 0, fontFamily: mono }}>
                    {new Date(r.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </p>
                </div>
                <a href={`mailto:${r.email}?subject=${encodeURIComponent('Re: your message to In Time Realty')}`}
                  style={{ fontSize: '12px', color: T.terra, fontFamily: mono, textDecoration: 'none' }}>
                  {r.email}
                </a>
                <p style={{ fontSize: '11px', color: T.textDim, marginTop: '6px' }}>{TOPIC_LABELS[r.topic] || r.topic}</p>
                {r.message && (
                  <p style={{ fontSize: '13px', color: T.textMid, marginTop: '8px', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{r.message}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </NavLayout>
  )
}
