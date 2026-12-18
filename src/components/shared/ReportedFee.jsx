const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export default function ReportedFee({ payment }) {
  const fee = Number(payment.convenience_fee)
  if (!(fee > 0)) return null
  return <span style={{display:'block',fontSize:12,lineHeight:1.6,marginTop:4}}>
    + {dollars.format(fee)} convenience fee · {dollars.format(Number(payment.amount) + fee)} total
  </span>
}
