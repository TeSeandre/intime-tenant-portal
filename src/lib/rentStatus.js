// Money calculations use integer cents. Never infer a missed rent payment from an empty ledger.
export function getRentStatus(charges, payments, month, today) {
  const within = date => typeof date === 'string' && date.slice(0,7) === month
  const cents = n => Math.round(Number(n)*100)
  const rent = charges.filter(c=>c.type==='rent' && within(c.date))
  const expected = rent.reduce((sum,c)=>sum+cents(c.amount),0)
  const due = rent.filter(c=>c.date<=today).reduce((sum,c)=>sum+cents(c.amount),0)
  // Require an explicitly rent-related note and an unambiguous month allocation.
  const relevant = payments.filter(p=>{
    if (!within(p.due_date)) return false
    const note = (p.reference_note||'').trim()
    return /^rent(?:\b|_)/i.test(note) && !/deposit|fee|refund|reversal/i.test(note)
  })
  const confirmed = relevant.filter(p=>p.status==='confirmed' && p.confirmed_by && p.paid_date).reduce((sum,p)=>sum+cents(p.amount),0)
  const pending = relevant.filter(p=>p.status==='pending').reduce((sum,p)=>sum+cents(p.amount),0)
  const ambiguous = payments.some(p=>['pending','confirmed'].includes(p.status) && (within(p.due_date)||(!p.due_date&&(within(p.paid_date)||within(p.created_at)))) && !relevant.includes(p))
  if (!rent.length || !Number.isFinite(expected) || expected<=0) return {status:'Not recorded',tone:'neutral',expected:null,confirmed,pending}
  if (confirmed>=expected) return {status:'Paid',tone:'green',expected,confirmed,pending}
  if (pending>0 || ambiguous) return {status:'Review needed',tone:'amber',expected,confirmed,pending}
  if (confirmed>0) return {status:'Partial',tone:'amber',expected,confirmed,pending}
  return {status:due>0?'Unpaid':'Not due',tone:due>0?'red':'neutral',expected,confirmed,pending}
}
