// Run with Playwright and a local Vite preview built with https://fixture.supabase.co.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
const page=await browser.newPage()
page.setDefaultTimeout(5000)
const base='http://127.0.0.1:4173'
const tenant={id:'person',name:'Fixture Person',unit_id:'unit',lease_id:'lease',units:{address:'Fixture',rent_amount:1450}}
const lease={id:'lease',tenant_id:'person',unit_id:'unit',start_date:'2025-03-01',end_date:'2027-03-01',signed_at:'2025-03-01T06:00:00Z'}
let recovery,upload,update
await page.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url())
 if(url.origin===base)return route.continue()
 if(url.origin!=='https://fixture.supabase.co')return route.abort()
 const table=url.pathname.split('/').pop()
 let json={profiles:{role:'admin',id:'admin'},tenants:tenant,leases:lease}[table]||[]
 if(table==='recover'){recovery=req.postDataJSON();json={}}
 if(table==='lease-signed.pdf'){upload=url.pathname;json={Key:upload}}
 if(table==='leases'&&req.method()==='PATCH'){update=req.postDataJSON();json={...lease,...update}}
 await route.fulfill({json})
})
try {
 await page.goto(base+'/login')
 await page.getByText(/First time here/).click()
 await page.locator('#resetEmail').fill('fixture@example.invalid')
 await page.getByText('Email me a setup link').click()
 await page.getByText(/private link/).waitFor()
 assert.equal(recovery.email,'fixture@example.invalid')
 assert(!('password' in recovery))
 await page.evaluate(()=>localStorage.setItem('sb-fixture-auth-token',JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Date.now()/1000+3600,user:{id:'admin'}})))
 await page.goto(base+'/admin/tenants/person')
 await page.getByRole('button',{name:/^lease$/i}).click()
 await page.locator('input[type=file]').setInputFiles({name:'fixture.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 fixture')})
 await page.getByRole('checkbox').check()
 await page.getByText('Attach signed lease').click()
 await page.getByText(/View Lease PDF/).waitFor()
 assert.equal(upload,'/storage/v1/object/documents/leases/lease-signed.pdf')
 assert(update.pdf_url.endsWith('/documents/leases/lease-signed.pdf'))
 console.log('PASS password setup request and authenticated lease attachment using mock services')
}finally{await browser.close()}
})()
