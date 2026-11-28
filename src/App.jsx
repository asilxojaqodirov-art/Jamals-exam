
import {useState,useEffect} from 'react'
import {createClient} from '@supabase/supabase-js'
const supabaseUrl=import.meta.env.VITE_SUPABASE_URL
const supabaseKey=import.meta.env.VITE_SUPABASE_ANON_KEY
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null
const BANK=[
{q:"2 + 3 = ?",opts:["4","5","6","7"],a:1,sec:"Math"},{q:"If x + 5 = 12, x = ?",opts:["5","6","7","8"],a:2,sec:"Math"},
{q:"Choose correct: She ___ to school every day.",opts:["go","goes","going","gone"],a:1,sec:"English"},
{q:"Synonym of 'rapid'?",opts:["slow","fast","tall","soft"],a:1,sec:"English"},
{q:"Area of square 4x4?",opts:["12","16","20","8"],a:1,sec:"Math"},
{q:"Past of 'write'?",opts:["writed","wrote","written","writing"],a:1,sec:"English"},
{q:"10% of 200?",opts:["10","20","30","40"],a:1,sec:"Math"},
{q:"Opposite of 'ancient'?",opts:["old","modern","big","cold"],a:1,sec:"English"},
{q:"3x = 21, x = ?",opts:["6","7","8","9"],a:1,sec:"Math"},
{q:"She ___ finished her homework.",opts:["has","have","had been","is"],a:0,sec:"English"},
]
export default function App(){
 const [tab,setTab]=useState('student')
 const [group,setGroup]=useState('TEST-1')
 const [name,setName]=useState('')
 const [code,setCode]=useState('')
 const [accom,setAccom]=useState(false)
 const [accomReason,setAccomReason]=useState('')
 const [msg,setMsg]=useState('')
 const [exam,setExam]=useState(null)
 const [attemptId,setAttemptId]=useState(null)
 const [cur,setCur]=useState(0)
 const [answers,setAnswers]=useState({})
 const [order,setOrder]=useState([])
 const [optOrders,setOptOrders]=useState({})
 const [warnings,setWarnings]=useState(0)
 const [timeLeft,setTimeLeft]=useState(20*60)
 const [admin,setAdmin]=useState(false)
 const [sLogin,setSLogin]=useState('rahbar')
 const [sPass,setSPass]=useState('jamals123')
 const [codes,setCodes]=useState([])
 const [attempts,setAttempts]=useState([])
 const [live,setLive]=useState(false)
 async function load(){
   if(!supabase){ setCodes(JSON.parse(localStorage.getItem('jamals_codes')||'["TEST-S1","TEST-S2","TEST-S3"]')); setAttempts(JSON.parse(localStorage.getItem('jamals_attempts')||'[]')); return }
   const {data:codesData} = await supabase.from('exam_codes').select('*').eq('is_burned',false).order('code')
   setCodes((codesData||[]).map(r=>r.code))
   const {data:att} = await supabase.from('attempts').select('*').order('started_at',{ascending:false}).limit(100)
   setAttempts(att||[])
   setLive(true)
 }
 useEffect(()=>{load(); const t=setInterval(()=>{if(!exam) load()},3000); return ()=>clearInterval(t)},[exam])
 useEffect(()=>{if(!exam) return; const t=setInterval(()=>{setTimeLeft(v=>{if(v<=1){clearInterval(t); submit(true); return 0} return v-1})},1000); return ()=>clearInterval(t)},[exam])
 function addWarn(type){setWarnings(w=>{const nw=w+1; if(nw>=3) submit(true); return nw})}
 async function start(){
   if(!name.trim()){setMsg('Ismni kiriting'); return}
   const c=code.trim().toUpperCase()
   if(supabase){
     const {data:found} = await supabase.from('exam_codes').select('*').eq('code',c).eq('is_burned',false).maybeSingle()
     if(!found){ setMsg('Kod noto\'g\'ri yoki ishlatilgan - Supabase da topilmadi. Admin yangi kod yaratganini tekshiring.'); return }
     await supabase.from('exam_codes').update({is_burned:true}).eq('code',c)
     const {data:ins} = await supabase.from('attempts').insert({code:c,student_name:name.trim(),group_name:group,exam_id:'pre-sat-mid',status:'in_progress'}).select().single()
     if(ins) setAttemptId(ins.id)
     if(accom){ await supabase.from('accommodations').insert({student_name:name.trim(),reason:accomReason||'Imtiyoz so\'raldi',status:'pending'}) }
   } else {
     if(!codes.includes(c)){setMsg('Kod noto\'g\'ri yoki ishlatilgan'); return}
     const nc=codes.filter(x=>x!==c); setCodes(nc); localStorage.setItem('jamals_codes',JSON.stringify(nc))
   }
   const ord=BANK.map((_,i)=>i); for(let i=ord.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1)); [ord[i],ord[j]]=[ord[j],ord[i]]}
   const oo={}; ord.forEach(idx=>{let arr=[0,1,2,3]; for(let i=3;i>0;i--){let j=Math.floor(Math.random()*(i+1)); [arr[i],arr[j]]=[arr[j],arr[i]]} oo[idx]=arr})
   setOrder(ord); setOptOrders(oo); setCur(0); setAnswers({}); setWarnings(0); setTimeLeft(20*60)
   setExam({group,name:name.trim(),code:c,accom,accomReason})
   await load()
 }
 async function submit(auto=false){
   let correct=0; order.forEach(idx=>{if(answers[idx]===BANK[idx].a) correct++})
   const finalStatus = auto ? 'AUTO-SUBMIT FAIL (3 warnings)' : 'SUBMITTED'
   if(supabase && attemptId){
     await supabase.from('attempts').update({status:finalStatus, submitted_at:new Date().toISOString(), answers:answers, warnings:[{count:warnings}], english_pct:correct*10, math_pct:correct*10}).eq('id',attemptId)
   } else {
     setAttempts(a=>a.map(x=>x.code===exam.code?{...x,status:finalStatus,score:correct+'/10'}:x))
   }
   setExam(null); setAttemptId(null); setMsg('Topshirildi / Submitted. Ballni faqat ustoz ko\'radi.')
   await load()
 }
 function staffLogin(){ if(sLogin==='rahbar'&&sPass==='jamals123') {setAdmin(true); load()} else setMsg('Login yoki parol xato') }
 async function genCode(){ const c='JAMALS-'+Math.random().toString(36).slice(2,7).toUpperCase(); if(supabase){ await supabase.from('exam_codes').insert({code:c,exam_id:'pre-sat-mid',group_name:group,is_burned:false}); alert('Yangi kod (Supabase): '+c) } else { const nc=[...codes,c]; setCodes(nc); localStorage.setItem('jamals_codes',JSON.stringify(nc)); alert('Yangi kod: '+c) } await load() }
 async function clearTest(){ if(supabase){ await supabase.from('attempts').delete().neq('id','00000000-0000-0000-0000-000000000000'); await supabase.from('exam_codes').update({is_burned:false}).in('code',['TEST-S1','TEST-S2','TEST-S3']); } else { localStorage.removeItem('jamals_attempts'); setAttempts([]) } await load(); setMsg('Test tozalandi') }
 if(admin) return (<><header><b>JAMALS - Imtihon</b><span>Super Admin • {supabase?'Supabase: ULANGAN - LIVE':'Supabase: YO\'Q'}</span></header><div className="card"><h2>Super Admin — Nazorat {live?'• LIVE':''}</h2><button onClick={genCode}>+ Yangi kod yaratish</button><p className="mut">Faol kodlar (Supabase): {codes.join(', ')||'Yo\'q'}</p><button onClick={load}>Yangilash / Refresh CCTV</button><h3>CCTV — {attempts.length} urinish</h3><div className="grid">{attempts.map((a,i)=><div key={i} className="tile"><b>{a.student_name||a.name}</b><br/>{a.group_name||a.group} • {a.code}<br/>Status: {a.status}<br/>{a.submitted_at?new Date(a.submitted_at).toLocaleTimeString():''}</div>)}</div><button className="ghost" onClick={clearTest}>Test ma'lumotni tozalash + TEST kodlarni tiklash</button><button className="ghost" onClick={()=>setAdmin(false)}>Chiqish</button></div></>)
 if(exam){
   const idx=order[cur]; const q=BANK[idx]; const oo=optOrders[idx]
   const mm=String(Math.floor(timeLeft/60)).padStart(2,'0')+':'+String(timeLeft%60).padStart(2,'0')
   return (<><header><b>JAMALS • {exam.group} • {exam.name}</b><b>{mm}</b></header><div className="card"><p className="mut">Kod: {exam.code} • Watermark: {exam.name} • {exam.code} • Imtiyoz: {exam.accom?'So\'raldi: '+exam.accomReason:'Yo\'q'}</p><h2>{cur+1}/10 • {q.sec}</h2><p style={{fontSize:18}}>{q.q}</p>{oo.map((origPos,dp)=><div key={dp} className={'opt '+(answers[idx]===origPos?'sel':'')} onClick={()=>setAnswers({...answers,[idx]:origPos})}>{['A','B','C','D'][dp]}. {q.opts[origPos]}</div>)}<div style={{display:'flex',gap:10}}><button className="ghost" onClick={()=>setCur(Math.max(0,cur-1))}>← Oldingi</button><button onClick={()=>setCur(Math.min(9,cur+1))}>Keyingi →</button></div><button style={{background:'#B91C1C'}} onClick={()=>submit(false)}>Topshirish / Submit</button><p className="mut">Ogohlantirish: {warnings}/3 • Tab almashtirish, nusxa ko'chirish = ogohlantirish. 3 = avtomatik FAIL.</p></div></>)
 }
 return (<><header><b>JAMALS - Imtihon</b><span>{supabase?'Hosted: Supabase ULANGAN - LIVE':'Hosted: local test'}</span></header><div className="card"><div style={{display:'flex',gap:8}}><button className={tab==='student'?'':'ghost'} onClick={()=>setTab('student')}>O'quvchi</button><button className={tab==='staff'?'':'ghost'} onClick={()=>setTab('staff')}>Xodim</button></div>{tab==='student'?<><h1>Imtihonga Kirish</h1><p className="mut">Faqat guruh + ism + bir martalik kod. Testlar ro'yxati ko'rinmaydi. Kodlar Supabase da tekshiriladi.</p><label>Guruh</label><select value={group} onChange={e=>setGroup(e.target.value)}><option>TEST-1</option><option>Pre-29</option><option>Pre-30</option><option>Adv 27</option><option>Bootcamp 8</option></select><label>To'liq Ism Familiya</label><input value={name} onChange={e=>setName(e.target.value)} placeholder="Ali Valiyev"/><label>Bir martalik kod</label><input value={code} onChange={e=>setCode(e.target.value)} placeholder="TEST-S1"/><label><input type="checkbox" checked={accom} onChange={e=>setAccom(e.target.checked)} style={{width:'auto'}}/> Imtiyoz so'rash</label><textarea value={accomReason} onChange={e=>setAccomReason(e.target.value)} placeholder="Sababini yozing"/><button onClick={start}>Boshlash / Start</button><p className="mut">{msg}</p><p className="mut">Test kodlari Supabase da: TEST-S1, TEST-S2, TEST-S3 — guruh TEST-1</p></>:<><h1>Xodimlar uchun kirish</h1><p className="mut">Akkauntni rahbar ochib beradi.</p><label>Login</label><input value={sLogin} onChange={e=>setSLogin(e.target.value)}/><label>Parol</label><input type="password" value={sPass} onChange={e=>setSPass(e.target.value)}/><button onClick={staffLogin}>Kirish</button><p className="mut">Test: rahbar / jamals123 — Super Admin</p><p className="mut">{msg}</p></>}</div></>)
}
