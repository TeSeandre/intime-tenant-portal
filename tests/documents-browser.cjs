// Run with Playwright and a local Vite preview built with https://fixture.supabase.co.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium'})
const page=await browser.newPage()
page.setDefaultTimeout(5000)
const base='http://127.0.0.1:4173'
const {createHash}=require('node:crypto')
const fs=require('node:fs')
const pdf=process.env.LOCAL_FIXTURE_PDF?fs.readFileSync(process.env.LOCAL_FIXTURE_PDF):Buffer.from('%PDF-1.4 example')
const hash=createHash('sha256').update(pdf).digest('hex')
const id='00000000-0000-0000-0000-000000000001'
const user={id:'test'}
let damaged=false
await page.route('**/*',async route=>{
 const url=new URL(route.request().url())
 if(url.origin===base)return route.continue()
 if(url.origin!=='https://fixture.supabase.co')return route.abort()
 const table=url.pathname.split('/').pop()
 const parts=[]
 if(table==='lease_documents'&&!damaged){
   for(let i=0;i<pdf.length;i+=90000)parts.push({part:parts.length,content_base64:pdf.subarray(i,i+90000).toString('base64')})
 }
 const json={profiles:{id:'test',role:'tenant',full_name:'Example'},leases:{id,tenant_id:user.id,pdf_url:'lease-document:'+id+':'+hash,start_date:'2025-03-01',end_date:'2027-03-01',signed_at:'2025-03-01'},lease_documents:parts,rent_receipts:[{id,received_on:'2025-09-29',amount:1450,rent_month:'2025-10-01'}]}[table]||[]
 await route.fulfill({json})
})
try{
 await page.setViewportSize({width:375,height:800})
 await page.goto(base+'/login')
 await page.evaluate(user=>localStorage.setItem('sb-fixture-auth-token',JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Date.now()/1000+3600,user})),user)
 await page.goto(base+'/tenant/lease')
 const download=page.waitForEvent('download',{timeout:8000})
 await page.getByText('View PDF').click()
 const file=await download
 assert(pdf.equals(fs.readFileSync(await file.path())))
 await file.delete()
 damaged=true
 await page.getByText('View PDF').click()
 await page.getByText(/Unable to open this document/).waitFor()
 await page.goto(base+'/tenant/payment-history')
 await page.getByText(/Cash App receipts/).click()
 await page.getByText(/Oct 2025/).waitFor()
 await page.getByText(/balance has not been established/).waitFor()
 console.log('PASS private file download, integrity check, missing file, receipt history, empty ledger')
}finally{await browser.close()}
})()
