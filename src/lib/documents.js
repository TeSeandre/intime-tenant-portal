import { supabase } from './supabase'

// Database stores a stable object locator, not an expiring credential.
export function documentPath(locator) {
  if (typeof locator !== 'string' || !locator) throw new Error('Document unavailable')
  const expected = new URL(import.meta.env.VITE_SUPABASE_URL)
  const url = new URL(locator)
  if (url.origin !== expected.origin || url.username || url.password) throw new Error('Invalid document origin')
  const prefix = '/storage/v1/object/public/documents/'
  if (!url.pathname.startsWith(prefix)) throw new Error('Unrecognized document path')
  const path = decodeURIComponent(url.pathname.slice(prefix.length))
  if (!path || path.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid document path')
  return path
}
export async function privateDocumentUrl(locator) {
  const {data,error} = await supabase.storage.from('documents').createSignedUrl(documentPath(locator), 120)
  if (error || !data?.signedUrl) throw new Error('Document access could not be verified')
  return data.signedUrl
}
export async function downloadDocument(locator) {
  const {data,error} = await supabase.storage.from('documents').download(documentPath(locator))
  if (error || !data) throw new Error('Document could not be downloaded')
  return data.arrayBuffer()
}

// Only fetch the binary when a signed-in reader explicitly opens a document.
export async function openLeaseDocument(locator) {
  if (!locator.startsWith('lease-document:')) {
    window.location.assign(await privateDocumentUrl(locator))
    return
  }
  const match = /^lease-document:([0-9a-f-]{36}):([a-f0-9]{64})$/.exec(locator)
  if (!match) throw Error('Invalid lease document')
  const [,leaseId,expected] = match
  const {data,error} = await supabase.from('lease_documents')
    .select('part,content_base64').eq('lease_id',leaseId).order('part')
  if (error || !data?.length || data.some((p,i)=>p.part!==i)) throw Error('Incomplete document')
  const bytes = Uint8Array.from(atob(data.map(p=>p.content_base64).join('')),c=>c.charCodeAt(0))
  const digest = await crypto.subtle.digest('SHA-256',bytes)
  const actual = Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
  if (expected!==actual) throw Error('Document integrity check failed')
  const url = URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
  const link = document.createElement('a')
  link.download='Signed-lease.pdf'
  link.href=url
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
