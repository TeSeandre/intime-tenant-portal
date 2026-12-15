// Calculate in cents, half up, matching PostgreSQL round(numeric, 2).
export function paymentQuote(amount, method) {
  const parts = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(amount))
  if (!parts) return null
  const cents = Number(parts[1]) * 100 + Number((parts[2] || '').padEnd(2, '0'))
  if (cents < 1 || cents > 5000000) return null
  const fee = ['cash', 'cashier_check'].includes(method)
    ? Math.floor((cents * 15 + 500) / 1000) : 0
  return { rent: cents / 100, fee: fee / 100, total: (cents + fee) / 100 }
}
