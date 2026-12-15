import assert from 'node:assert/strict'
import {paymentQuote} from '../src/lib/paymentFee.js'
for(const method of ['cash','cashier_check']){
  assert.deepEqual(paymentQuote('1450',method),{rent:1450,fee:21.75,total:1471.75})
  assert.equal(paymentQuote('1.00',method).fee,0.02)
  assert.equal(paymentQuote('100.33',method).fee,1.50)
  assert.equal(paymentQuote('100.34',method).fee,1.51)
  assert.equal(paymentQuote('50000',method).fee,750)
}
assert.equal(paymentQuote(1450,'cashapp').fee,0)
for(const n of ['','-2','0','50000.01','12.125']) assert.equal(paymentQuote(n,'cash'),null)
