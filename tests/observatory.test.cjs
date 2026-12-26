// Run from the project root with node --test tests/observatory.test.cjs
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')

// Keep the boundary at the route's existing auth, database and Next.js imports.
// These tests do not require a production service account.
function load(file, imports = {}) {
  const source = fs.readFileSync(file+'.ts','utf8')
  const js = ts.transpileModule(source, {compilerOptions: {
    target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS
  }}).outputText
  const mod = {exports:{}}
  new Function('module','exports','require',js)(mod,mod.exports,id => {
    assert.ok(Object.hasOwn(imports,id), 'Unexpected module '+id)
    return imports[id]
  })
  return mod.exports
}
const theme = load('lib/themes')
const safe = load('lib/safeStyle',{'./themes':theme})
const design = load('lib/observatory',{'./safeStyle':safe})
const {defaults,parseDesign,settingsKey} = design
const calendar = load('app/_components/home2/almanac')
const {calendarExport} = load('app/_components/home2/calendarExport',{'./almanac':calendar})

test('Every month has a sourced entry and each image set is present',()=>{
  const {events} = calendar
  assert.equal(new Set(events.map(r=>r.date.slice(0,2))).size,12)
  for(const row of events){
    assert.ok(design.validDay(row.date))
    assert.match(row.source,/^(https:\/\/|\/about)/)
  }
  for(const id of [...design.sceneKeys,...design.tourKeys,...design.tourKeys.map(x=>'photo-'+x)]){
    assert.ok(fs.statSync('public/campus/'+id+'.webp').size>1000)
  }
})
test('The calendar turns at Dhaka midnight and wraps around the year',()=>{
  assert.equal(calendar.dhakaDate(new Date('2026-12-31T17:59:59Z')),'12-31')
  assert.equal(calendar.dhakaDate(new Date('2026-12-31T18:00:00Z')),'01-01')
  assert.equal(calendar.findDates(calendar.events,'next','','','12-27')[0].date,'01-01')
  assert.equal(calendar.findDates(calendar.events,'','People','bose','01-01').length,2)
  assert.equal(calendar.findDates(calendar.events,'09','NDSC','','01-01')[0].year,1955)
})
test('iCalendar exports all selected entries and folds UTF-8 by byte length',()=>{
  const date=new Date('2026-12-31T18:00:00Z')
  const data=calendarExport(calendar.events,date)
  assert.equal((data.match(/BEGIN:VEVENT/g)||[]).length,calendar.events.length)
  assert.ok(data.includes('DTSTART;VALUE=DATE:20270101'))
  const sample=calendarExport([{date:'02-29',title:'বিজ্ঞান'.repeat(8),description:'One, two;\nNEXT',source:''}],date)
  assert.ok(sample.includes('DTSTART;VALUE=DATE:20280229'))
  assert.ok(sample.includes('One\\, two\\;\\nNEXT'))
  assert.ok(sample.replace(/\r\n /g,'').includes('বিজ্ঞান'.repeat(8)))
  assert.ok((data+sample).split('\r\n').every(line=>Buffer.byteLength(line)<=75))
})
test('Validated settings preserve the whole chapter list and reject invalid media and dates',()=>{
  const check=x=>parseDesign(JSON.stringify({...defaults,...x}))
  assert.deepEqual(check({}),defaults)
  const day={date:'02-29',title:'Leap day',text:'Anniversary'}
  assert.ok(check({dates:[day]}))
  for(const invalid of [
    {order:['calendar']},{hidden:defaults.order},{scenes:{saturn:'javascript:bad'}},
    {stats:[]},{panoramas:{quad:'//invalid'}},{accent:'red'},{motion:'true'},
    {dates:[{...day,date:'02-30'}]},{dates:[day,day]},{unexpected:true}
  ]) assert.equal(check(invalid),null)
})
test('Only an admin may save, only valid designs persist, and only successful saves revalidate',async()=>{
  let allowed=false, row=null, failed=false, invalidated=0
  const database={from(table){
    assert.ok(allowed)
    assert.equal(table,'homepage_settings')
    return {
      select(){return this},eq(k,v){assert.equal(k,'key');assert.equal(v,settingsKey);return this},
      async maybeSingle(){return {data:row}},
      async upsert(value,opts){
        assert.equal(value.key,settingsKey)
        assert.equal(opts.onConflict,'key')
        if(failed)return {error:'offline'}
        row=value
        return {error:null}
      }
    }
  }}
  const route=load('app/api/admin/observatory/route',{
    '@/lib/api/admin-auth':{requireAdmin:async()=>allowed?null:{status:401}},
    '@/lib/api/response':{apiOk:body=>({status:200,body}),apiError:(error,status)=>({status,error})},
    '@/lib/supabase':{supabaseAdmin:database},'@/lib/observatory':design,
    'next/cache':{revalidatePath:p=>{assert.equal(p,'/');invalidated++}}
  })
  const save=d=>route.PUT({text:async()=>JSON.stringify(d)})
  assert.equal((await route.GET()).status,401)
  assert.equal((await save(defaults)).status,401)
  allowed=true
  assert.deepEqual((await route.GET()).body,defaults)
  assert.equal((await save({first:'unknown'})).status,400)
  assert.equal(row,null)
  assert.equal((await save({first:'multiverse'})).status,200)
  assert.equal((await route.GET()).body.first,'multiverse')
  failed=true
  assert.equal((await save(defaults)).status,500)
  assert.equal(invalidated,1)
})
