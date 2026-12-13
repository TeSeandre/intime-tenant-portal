import assert from 'node:assert/strict'
import {getRentStatus} from '../src/lib/rentStatus.js'
const month='2026-12',today='2026-12-13'
const charges=[{type:'rent',amount:1450,date:'2026-12-01'}]
const p={status:'confirmed',confirmed_by:'admin',paid_date:'2026-12-01',due_date:'2026-12-01',reference_note:'RENT | 2026-12 | Tenant',amount:1450}
const s=(c,a)=>getRentStatus(c,a,month,today).status
assert.equal(s([],[]),'Not recorded')
assert.equal(s(charges,[]),'Unpaid')
assert.equal(s(charges,[p]),'Paid')
assert.equal(s(charges,[{...p,status:'pending'}]),'Review needed')
assert.equal(s(charges,[{...p,amount:500}]),'Partial')
assert.equal(s(charges,[{...p,reference_note:'deposit'}]),'Review needed')
assert.equal(s(charges,[{...p,due_date:'2026-11-01'}]),'Unpaid')
assert.equal(s([{...charges[0],date:'2026-12-20'}],[]),'Not due')
console.log('Rent status checks passed')
