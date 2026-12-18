import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import T from '../../lib/theme'

const money = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
function date(value, monthOnly=false) {
  return new Date(value+'T12:00:00').toLocaleDateString('en-US',{
    year:'numeric',month:'short',day:monthOnly?undefined:'numeric'
  })
}
export default function ReceiptHistory({tenantId}) {
  const [result,setResult] = useState(null)
  useEffect(()=>{
    if (!tenantId) return
    const controller=new AbortController()
    supabase.from('rent_receipts').select('id,received_on,rent_month,amount,review_note,third_party')
      .eq('tenant_id',tenantId).order('received_on',{ascending:false}).order('id')
      .abortSignal(controller.signal).then(({data,error})=>{
        if (!controller.signal.aborted) setResult({tenantId,data,error})
      })
    return ()=>controller.abort()
  },[tenantId])
  if(!tenantId || result?.tenantId!==tenantId) return null
  if(result.error) return <p role="alert">Cash App receipt history unavailable. Refresh to retry.</p>
  if(!result.data.length) return null
  const total=result.data.reduce((sum,r)=>sum+Math.round(r.amount*100),0)
  return <details style={{color:T.bright,padding:16,background:T.bgCard,borderRadius:12,marginBottom:20}}>
    <summary style={{cursor:'pointer'}}>Cash App receipts · {result.data.length} records</summary>
    <p style={{fontSize:14,marginBlock:12}}>Receipt total {money.format(total/100)}. This history includes payments under review. Only manager-confirmed payments count toward the rent balance.</p>
    {result.data.map(r=><article key={r.id} style={{borderTop:'1px solid '+T.tanFaded,paddingBlock:10}}>
      <strong>{money.format(r.amount)} · {r.rent_month?date(r.rent_month,true):'Allocation under review'}</strong>
      <p style={{fontSize:13,color:T.textMid}}>Received {date(r.received_on)}{r.third_party?' · Third-party payer':''}</p>
      {r.review_note && <p style={{fontSize:13}}>{r.review_note}</p>}
    </article>)}
  </details>
}
