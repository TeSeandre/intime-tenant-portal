import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {useAuth} from '../../hooks/useAuth'
import {loadRenewals,formatDate} from '../../lib/renewals'
import T from '../../lib/theme'
export default function RenewalReminder(){
 const {user}=useAuth();const [result,setResult]=useState(null)
 useEffect(()=>{if(!user?.id)return;const ctl=new AbortController();let active=true;loadRenewals(user.id,ctl.signal).then(rows=>{if(active)setResult({id:user.id,record:rows.find(x=>!x.response)||rows[0]||null})}).catch(()=>{});return()=>{active=false;ctl.abort()}},[user?.id])
 const record=result?.id===user?.id?result?.record:null
 if(!record)return null
 return <section style={{background:T.bgCard,border:'1px solid '+T.tanGhost,borderLeft:'3px solid '+T.terra,borderRadius:12,padding:16,marginBottom:16,flexShrink:0}}><p style={{fontSize:11,color:T.textMid,letterSpacing:1,margin:0}}>LEASE SERVICES</p><h2 style={{fontFamily:'Playfair Display, Georgia, serif',color:T.bright,fontSize:21,margin:'6px 0'}}>Lease renewal inquiry</h2><p style={{color:T.textMid,fontSize:13,margin:'0 0 10px'}}>{record.response?'Your response is recorded.':'Please respond by '+formatDate(record.respond_by)+'.'}</p><Link to="/tenant/lease-renewal" style={{display:'inline-block',padding:'10px 14px',background:T.terra,color:T.bg,borderRadius:8,fontSize:14,fontWeight:600,textDecoration:'none'}}>{record.response?'View response':'Respond to inquiry'} →</Link></section>
}
