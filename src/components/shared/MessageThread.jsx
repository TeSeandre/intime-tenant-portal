import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import T from '../../lib/theme'

export default function MessageThread({ recipientId }) {
  const { user } = useAuth()
  const uid = user?.id
  const [messages,setMessages] = useState([])
  const [body,setBody] = useState('')
  const [sending,setSending] = useState(false)
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState(null)
  const lock = useRef(false)
  const generation = useRef(0)
  const cancelLoad = useCallback(() => { generation.current++ }, [])
  const bottom = useRef(null)
  const load = useCallback(async () => {
    if (!uid || !recipientId) return
    const request = ++generation.current
    setLoading(true); setError(null)
    try {
      const {data,error:err} = await supabase.from('messages').select('*')
        .or(`and(sender_id.eq.${uid},recipient_id.eq.${recipientId}),and(sender_id.eq.${recipientId},recipient_id.eq.${uid})`)
        .order('created_at',{ascending:false}).limit(200)
      if (err) throw err
      if (generation.current !== request) return
      setMessages((data??[]).reverse())
      const unread = (data??[]).filter(m=>m.recipient_id===uid&&!m.read_at).map(m=>m.id)
      if (unread.length) await supabase.from('messages').update({read_at:new Date().toISOString()}).in('id',unread)
    } catch { if (generation.current===request) setError('Messages could not be loaded. Try refreshing.') }
    finally { if (generation.current===request) setLoading(false) }
  },[uid,recipientId])
  useEffect(()=>{
    if (!uid||!recipientId) return
    load()
    const channel=supabase.channel(`inbox-${uid}-${recipientId}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:`recipient_id=eq.${uid}`},payload=>{if(payload.new.sender_id===recipientId)load()})
      .subscribe()
    return ()=>{ cancelLoad(); supabase.removeChannel(channel) }
  },[uid,recipientId,load,cancelLoad])
  useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'})},[messages])
  async function send(e){
    e.preventDefault()
    if(lock.current||!uid||!recipientId||!body.trim())return
    lock.current=true;setSending(true);setError(null)
    try {
      // Valid UUID for new thread; existing rows are retrieved by participant pair.
      const threadId=messages[0]?.thread_id??crypto.randomUUID()
      const {error:err}=await supabase.from('messages').insert({sender_id:uid,recipient_id:recipientId,thread_id:threadId,body:body.trim()}).select('id').single()
      if(err)throw err
      setBody(''); await load()
    } catch {setError('Delivery could not be verified. Refresh before resending to avoid duplicates.')}
    finally {lock.current=false;setSending(false)}
  }
  return <div className="flex flex-col h-full min-h-72" style={{background:T.bgCard,color:T.bright}}>
    <div className="flex items-center justify-between p-3 border-b"><span className="text-sm">Recent messages</span><button type="button" onClick={load} className="p-2 text-sm" disabled={loading}>Refresh</button></div>
    {error&&<p role="alert" className="p-3 text-red-700 text-sm">{error}</p>}
    <div role="log" aria-live="polite" className="flex-1 overflow-y-auto flex flex-col gap-3 p-4">
      {loading&&!messages.length&&<p role="status">Loading messages…</p>}
      {!loading&&!error&&!messages.length&&<p className="text-sm">No messages yet.</p>}
      {messages.map(m=><div key={m.id} className={`flex ${m.sender_id===uid?'justify-end':'justify-start'}`}><div className="max-w-xs break-words px-4 py-3 rounded-2xl text-sm" style={{background:m.sender_id===uid?T.terraFaded:T.bgHover,color:T.bright,border:`1px solid ${m.sender_id===uid?T.terraGlow:T.tanGhost}`}}><p className="whitespace-pre-wrap">{m.body}</p><p className="text-xs mt-1">{new Date(m.created_at).toLocaleString()}</p></div></div>)}
      <div ref={bottom}/>
    </div>
    <form onSubmit={send} className="border-t border-gray-200 p-3 flex gap-2"><label className="sr-only" htmlFor="portal-message">Message</label><textarea id="portal-message" value={body} onChange={e=>setBody(e.target.value)} maxLength={4000} rows={2} placeholder="Type a message…" className="flex-1 min-w-0 border rounded-lg p-3 text-sm" style={{background:T.bgAlt,color:T.bright,borderColor:T.tanGhost}}/><button type="submit" disabled={sending||loading||!body.trim()} className="px-4 bg-brand-terra text-white rounded-lg disabled:opacity-50">{sending?'Sending…':'Send'}</button></form>
  </div>
}
