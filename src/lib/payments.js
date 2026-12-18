import { supabase } from './supabase'

export async function submitRentPayment({ method, amount, fee, dueDate, referenceNote }) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return supabase.from('payments').insert({
    tenant_id: user.id,
    amount,
    convenience_fee: fee,
    due_date: dueDate,
    method,
    status: 'pending',
    reference_note: referenceNote,
  }).select('id').single()
}

export async function confirmPayment(paymentId) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return supabase
    .from('payments')
    .update({
      status: 'confirmed',
      paid_date: new Date().toISOString().slice(0, 10),
      confirmed_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', paymentId)
    .eq('status', 'pending')
    .select('id').single()
}

export async function rejectPayment(paymentId) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  return supabase
    .from('payments')
    .update({
      status: 'rejected',
      confirmed_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', paymentId)
    .eq('status', 'pending')
    .select('id').single()
}

// ─── Future Stripe ACH stub ──────────────────────────────────────────────────
// export async function createStripePaymentIntent({ tenantId, amount }) { ... }
// export async function confirmStripePayment(paymentIntentId) { ... }
