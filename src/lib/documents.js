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
