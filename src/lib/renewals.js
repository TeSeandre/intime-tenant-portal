import {supabase} from './supabase'
export const options=[['renew','I would like to renew'],['month_to_month','I prefer month-to-month'],['move_out','I am planning to move out'],['undecided','I am still deciding']]
export const formatDate=s=>s?new Date(s+'T12:00:00').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}):'Not specified'
export async function loadRenewals(tenantId,signal){
 let q=supabase.from('renewal_inquiries').select('id,tenant_id,lease_expiration,respond_by,created_at,renewal_responses(intent,preferred_term,anticipated_move_out,comments,submitted_at)').order('created_at',{ascending:false}).limit(200)
 if(tenantId)q=q.eq('tenant_id',tenantId)
 if(signal)q=q.abortSignal(signal)
 const {data,error}=await q
 if(error)throw error
 if(data.length>=200)throw new Error('Too many records; contact your manager')
 return data.map(x=>({...x,response:Array.isArray(x.renewal_responses)?x.renewal_responses[0]:x.renewal_responses}))
}
