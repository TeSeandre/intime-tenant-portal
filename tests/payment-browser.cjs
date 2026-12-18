// Run with Playwright and a local Vite preview built with https://fixture.supabase.co.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
const page=await browser.newPage()
page.setDefaultTimeout(5000)
const base='http://127.0.0.1:4173'
const reports=[]
const user={id:'tenant',email:'fixture@example.invalid'}
await page.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url())
 if(url.origin===base)return route.continue()
 if(url.origin!=='https://fixture.supabase.co')return route.abort()
 const table=url.pathname.split('/').pop()
 let json={profiles:{role:'tenant',id:user.id,full_name:'Test Person'},user,charges:[{type:'rent',date:'2027-01-05',amount:1450}]}[table]||[]
 if(req.method()==='POST' && table==='payments'){
  reports.push(req.postDataJSON())
  json={id:'fixture'}
 }
 await route.fulfill({json})
})
try{
 await page.setViewportSize({width:375,height:800})
 await page.goto(base+'/login')
 await page.evaluate(user=>localStorage.setItem('sb-fixture-auth-token',JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Date.now()/1000+3600,user})),user)
 for(const method of ['cash','cashier_check','cashapp']){
  await page.goto(base+'/tenant/payments')
  await page.getByText('Open Cash App',{exact:true}).waitFor()
  assert.equal(await page.getByRole("link",{name:"Open Cash App"}).getAttribute("href"),"https://cash.app/$HamiltonITRE")
  await page.locator('input[type=month]').fill('2027-01')
  if(method!=='cashapp'){
   await page.getByText(/Other · Cash/).click()
   await page.locator('select').selectOption(method)
   assert.equal(await page.getByText('Open Cash App',{exact:true}).count(),0)
  }
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.locator('#payment-amount').fill('1450')
  const fee=method==='cashapp'?0:21.75
  const summary=page.locator('[aria-live="polite"]').filter({hasText:'Total to pay'})
  assert((await summary.innerText()).includes(fee?'$1,471.75':'$1,450.00'))
  const submit=page.getByRole('button',{name:'Report payment'})
  assert(await submit.isDisabled())
  await page.getByRole('checkbox').check()
  await submit.click()
  await page.getByText(/Submitted for Review/).waitFor()
  assert.deepEqual(reports.at(-1),{amount:1450,convenience_fee:fee,method,due_date:'2027-01-05',tenant_id:'tenant',reference_note:'RENT | 2027-01',status:'pending'})
 }
 assert.equal(reports.length,3)
 console.log('PASS 3 mobile payment reports, method, review, fee totals and rent allocation')
}finally{await browser.close()}
})()
