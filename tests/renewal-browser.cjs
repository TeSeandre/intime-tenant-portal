// Run with Playwright and a local Vite preview built with https://fixture.supabase.co.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
const page=await browser.newPage()
page.setDefaultTimeout(5000)
const base='http://127.0.0.1:4173'
let role='admin', rows=[],writes=0
const lease={id:'l',unit_id:'u',start_date:'2020-01-01',end_date:'2099-03-01',signed_at:'2020-01-01',pdf_url:'fixture.pdf'}
const tenant={id:'tenant',name:'Fixture',email:'fixture@example.invalid',unit_id:'u',lease_id:'l',units:{address:'Fixture address'},leases:[lease]}
await page.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url())
 if(url.origin===base)return route.continue()
 if(url.origin!=='https://fixture.supabase.co')return route.abort()
 const table=url.pathname.split('/').pop()
 let json={profiles:{role,id:role},tenants:[tenant,{...tenant,id:'bad',unit_id:null}],renewal_inquiries:rows}[table]||[]
 if(req.method()==='POST'){
 const body=req.postDataJSON()
 if(table==='renewal_inquiries'){rows=[{...body,id:'i',renewal_responses:null}];json={id:'i'}}
 else if(table==='renewal_responses'){writes++;json={...body,submitted_at:new Date().toISOString()};rows[0].renewal_responses=json}
 else return route.abort()
 }
 await route.fulfill({json})
})
async function open(as,width){
 role=as
 await page.setViewportSize({width,height:800})
 await page.goto(base+'/login')
 await page.evaluate(id=>localStorage.setItem('sb-fixture-auth-token',JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Date.now()/1000+3600,user:{id}})),as)
 await page.goto(base+(as==='admin'?'/admin/renewals':'/tenant/lease-renewal'))
}
try{
await open('admin',1280)
await page.locator('select').selectOption('tenant')
assert(await page.locator('option[value=bad]').evaluate(o=>o.disabled))
assert.equal(await page.locator('input[type=date]').first().inputValue(),lease.end_date)
await page.locator('input[type=date]').last().fill('2099-01-01')
await page.getByRole('checkbox').check()
await page.getByText('Publish private inquiry').click()
await page.getByText('Awaiting response').waitFor()
for(const choice of ['renew','month_to_month','move_out','undecided']){
 rows[0].renewal_responses=null
 await open('tenant',375)
 await page.locator('input[value="'+choice+'"]').check()
 const submit=page.getByText('Submit response',{exact:true})
 assert(await submit.isDisabled())
 await page.getByRole('checkbox').check()
 if(choice==='renew'){assert(await submit.isDisabled());await page.locator('select').selectOption('12')}
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await submit.click()
 await page.getByText(/Response recorded/).first().waitFor()
 assert.equal(rows[0].renewal_responses.intent,choice)
 await page.reload()
 await page.getByText(/Response recorded/).first().waitFor()
 assert.equal(await submit.count(),0)
}
assert.equal(writes,4)
await open('admin',1280)
await page.getByText('Responded',{exact:true}).waitFor()
console.log('PASS admin, assignment guard, mobile, all four intents, confirmation, reload and history')
} catch(e){console.error((await page.locator('body').innerText()).slice(0,450));throw e} finally{await browser.close()}
})()
