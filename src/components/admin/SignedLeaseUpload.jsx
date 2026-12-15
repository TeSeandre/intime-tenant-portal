import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export default function SignedLeaseUpload({ lease, tenant, onSaved }) {
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!tenant || tenant.id !== lease.tenant_id || tenant.lease_id !== lease.id ||
      !tenant.unit_id || tenant.unit_id !== lease.unit_id || !lease.signed_at || lease.pdf_url) return null
  async function attach(event) {
    event.preventDefault()
    if (!file || busy) return
    setBusy(true)
    setError('')
    try {
      if (file.size > 10485760 || await file.slice(0,5).text() !== '%PDF-') {
        throw Error('Choose a valid signed PDF up to 10 MB.')
      }
      const path = 'leases/' + lease.id + '-signed.pdf'
      const bucket = supabase.storage.from('documents')
      const { error: uploadError } = await bucket.upload(path, file, {contentType:'application/pdf', upsert:false})
      if (uploadError) {
        // A previous upload may have succeeded before the database update failed.
        const {data} = await bucket.download(path)
        const hash = async blob => new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())).join(',')
        if (!data || await hash(data) !== await hash(file)) throw Error('Upload unavailable or a different document already exists. No file was replaced.')
      }
      const locator = bucket.getPublicUrl(path).data.publicUrl
      const result = await supabase.from('leases').update({pdf_url:locator})
        .eq('id',lease.id).eq('tenant_id',tenant.id).eq('unit_id',tenant.unit_id)
        .is('pdf_url',null).select('*').single()
      if (result.error || !result.data) throw Error('Could not verify the attachment. Refresh and check the lease before retrying.')
      onSaved(result.data)
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return <form onSubmit={attach} style={{display:'grid',gap:12}}>
    <label>Signed lease PDF for {tenant.name}
      <input type="file" accept="application/pdf" required disabled={busy} style={{display:'block',maxWidth:'100%'}}
        onChange={e=>setFile(e.target.files[0])}/>
    </label>
    <label><input type="checkbox" key={file?.name+':'+file?.lastModified} required disabled={busy}/> I checked the tenant, property and lease dates. This file will be visible to the tenant.</label>
    <button type="submit" disabled={!file||busy} style={{padding:12,border:'1px solid currentColor',borderRadius:8}}>{busy?'Uploading…':'Attach signed lease'}</button>
    {error && <p role="alert">{error}</p>}
  </form>
}
