import { useState } from 'react'
import { openLeaseDocument } from '../../lib/documents'
export default function DocumentLink({documentUrl, children, style}) {
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(null)
  async function open(){
    if(busy)return
    setBusy(true);setError(null)
    try{await openLeaseDocument(documentUrl)}
    catch{setError('Unable to open this document. Try again or contact your property manager.')}
    finally{setBusy(false)}
  }
  return <span><button type="button" disabled={busy} onClick={open} style={{...style,cursor:busy?'wait':'pointer'}}>{busy?'Opening…':children}</button>{error&&<span role="alert" style={{display:'block',fontSize:13,marginTop:8}}>{error}</span>}</span>
}
