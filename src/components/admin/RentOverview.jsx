import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { supabase } from '../../lib/supabase'
import T from '../../lib/theme'
import { getRentStatus } from '../../lib/rentStatus'
const fmt = n=>n===null?'—':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100)
const tones = {green:{bg:'#DCEAD8',fg:'#254B2C'},red:{bg:'#F6DEDA',fg:'#892E26'},amber:{bg:'#F9E8CA',fg:'#77500C'},neutral:{bg:'#E8E1D7',fg:'#514638'}}
function centralDate() { return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()) }
export default function RentOverview(){
  const { user, isAdmin } = useAuth()
  const [data,setData]=useState(null)
  const [error,setError]=useState(false)
  const [shortcut,setShortcut]=useState(null)
  const [linkError,setLinkError]=useState(false)
  const [reload,setReload]=useState(0)
  const [month,setMonth]=useState(()=>centralDate().slice(0,7))
  useEffect(()=>{
    if(!user?.id || !isAdmin) return
    let live=true
    setShortcut(null);setLinkError(false)
    supabase.from('owner_accounting_links').select('airtable_url').eq('owner_id',user.id).maybeSingle().then(({data,error})=>{
      if(!live)return
      if(error){setLinkError(true);return}
      const url=data?.airtable_url
      if(typeof url==='string' && /^https:\/\/airtable\.com\/app[A-Za-z0-9]{14}$/.test(url))setShortcut(url)
    }).catch(()=>{if(live)setLinkError(true)})
    return ()=>{live=false}
  },[user?.id,isAdmin,reload])
  useEffect(()=>{
    if(!isAdmin || !user?.id || !/^\d{4}-\d{2}$/.test(month))return
    let live=true
    const ctl=new AbortController()
    const timer=setTimeout(()=>ctl.abort(),15000)
    setError(false);setData(null)
    async function load(){
      try{
        const start=month+'-01'
        const [y,m]=month.split('-').map(Number)
        const next=new Date(Date.UTC(y,m,1)).toISOString().slice(0,10)
        const [t,c,p]=await Promise.all([
          supabase.from('tenants').select('id,name,unit_id,units(address,unit_number)').limit(1000).abortSignal(ctl.signal),
          supabase.from('charges').select('tenant_id,type,amount,date').gte('date',start).lt('date',next).limit(1000).abortSignal(ctl.signal),
          supabase.from('payments').select('tenant_id,amount,status,due_date,paid_date,created_at,reference_note,confirmed_by').or('and(due_date.gte.'+start+',due_date.lt.'+next+'),and(due_date.is.null,paid_date.gte.'+start+',paid_date.lt.'+next+'),and(due_date.is.null,created_at.gte.'+start+'T00:00:00-06:00,created_at.lt.'+next+'T00:00:00-05:00)').limit(1000).abortSignal(ctl.signal)
        ])
        if([t,c,p].some(r=>r.error || !Array.isArray(r.data)||r.data.length>=1000))throw new Error('Incomplete ledger')
        const rows=t.data.filter(x=>x.unit_id||c.data.some(a=>a.tenant_id===x.id)||p.data.some(a=>a.tenant_id===x.id)).map(x=>({...x,...getRentStatus(c.data.filter(a=>a.tenant_id===x.id),p.data.filter(a=>a.tenant_id===x.id),month,centralDate())}))
        if(live)setData(rows)
      }catch{if(live)setError(true)}finally{clearTimeout(timer)}
    }
    load()
    const onFocus=()=>setReload(n=>n+1)
    window.addEventListener('focus',onFocus)
    return ()=>{live=false;ctl.abort();clearTimeout(timer);window.removeEventListener('focus',onFocus)}
  },[user?.id,isAdmin,month,reload])
  if(!isAdmin)return null
  const paid=data?.filter(x=>x.status==='Paid').length??0
  const unpaid=data?.filter(x=>x.status==='Unpaid').length??0
  const other=data?data.length-paid-unpaid:0
  const card={background:T.bgCard,border:'1px solid '+T.tanFaded,borderRadius:14,padding:18,marginBottom:20}
  return <section aria-label="Rent overview" style={card} className="rent-overview">
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
      <div><p style={{fontSize:11,color:T.textMid,letterSpacing:1.2,textTransform:'uppercase',margin:0}}>Property accounting</p><h2 style={{fontFamily:'Playfair Display, Georgia, serif',fontSize:25,color:T.bright,margin:'5px 0'}}>Rent overview</h2></div>
      {shortcut && <a href={shortcut} target="_blank" rel="noopener noreferrer" style={{padding:'12px 14px',border:'1px solid '+T.tanFaded,borderRadius:9,color:T.bright,textDecoration:'none',fontSize:13,transition:'transform 250ms ease'}} className="accounting-shortcut">Open Airtable ↗</a>}
    </div>
    {linkError&&<p role="status" style={{fontSize:12,color:T.textMid}}>Accounting shortcut unavailable. Refresh to retry.</p>}
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:10,margin:'12px 0'}}>
      <label htmlFor="rent-overview-month" style={{fontSize:13,color:T.textMid}}>Rent month</label>
      <input id="rent-overview-month" type="month" value={month} onChange={e=>{if(e.target.value)setMonth(e.target.value)}} style={{background:T.bgHover,color:T.bright,border:'1px solid '+T.tanFaded,padding:10,borderRadius:8}}/>
      <button type="button" onClick={()=>setReload(n=>n+1)} style={{background:T.bgHover,color:T.bright,border:'1px solid '+T.tanFaded,borderRadius:8,padding:10}}>Refresh</button>
    </div>
    {error?<p role="alert" style={{color:T.bright}}>Ledger unavailable. Refresh to retry; no payment status has been inferred.</p>:!data?<p role="status" style={{color:T.textMid}}>Loading rent records…</p>:<>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8,marginBottom:14}}>
        {[['Paid',paid,'green'],['Unpaid',unpaid,'red'],['Other / review',other,'amber']].map(([label,count,tone])=><div key={label} style={{borderRadius:10,padding:'12px 8px',background:tones[tone].bg,color:tones[tone].fg}}><div style={{fontSize:11}}>{label}</div><strong style={{fontSize:25,fontFamily:'DM Mono, monospace'}}>{count}</strong></div>)}
      </div>
      {data.length===0?<p style={{color:T.textMid,fontSize:13,lineHeight:1.6}}>No assigned tenants or rent ledger entries for this month. Reconcile imported Cash App receipts and add rent charges before relying on payment status.</p>:data.map(row=><div key={row.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap',borderTop:'1px solid '+T.tanGhost,padding:'14px 0'}}>
        <div style={{minWidth:0,flex:'1 1 140px'}}><Link to={'/admin/tenants/'+row.id} style={{color:T.bright,fontWeight:500,textDecoration:'none'}}>{row.name||'Tenant'}</Link><p style={{fontSize:12,color:T.textMid,margin:'4px 0'}}>{[row.units?.address,row.units?.unit_number].filter(Boolean).join(' · ')||'Unit not assigned'}</p><p style={{fontSize:12,color:T.textMid,margin:0}}>{fmt(row.confirmed)} verified / {fmt(row.expected)} expected{row.pending>0?' · '+fmt(row.pending)+' pending':''}</p></div>
        <span style={{background:tones[row.tone].bg,color:tones[row.tone].fg,borderRadius:99,padding:'7px 11px',fontSize:12,fontWeight:600,whiteSpace:'nowrap'}}>{row.status}</span>
      </div>)}
    </>}
    <div style={{borderTop:'1px solid '+T.tanGhost,paddingTop:12,marginTop:12,display:'flex',gap:12,justifyContent:'space-between',flexWrap:'wrap'}}><p style={{fontSize:11,color:T.textMid,margin:0,flex:'1 1 170px',lineHeight:1.5}}>Verified portal ledger only. Airtable email receipts are not automatically credited.</p><Link to="/admin/payments" style={{color:T.bright,fontSize:13}}>Review payments →</Link></div>
    <style>{'.accounting-shortcut:hover,.accounting-shortcut:focus-visible{transform:translateY(-2px)}'}</style>
  </section>
}
