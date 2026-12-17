import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,uid,dateKey,addSession,block,planned,statistics,seconds,valid,athleteView,records,offset} from '../src/model.ts'
import {fictional} from '../src/demo.ts'
test('decimal, minute and comma times parse without coercing missing results',()=>{
 for(const [text,value] of [['11.24',11.24],['35.82',35.82],['52.13',52.13],['1:24.56',84.56],['7,81',7.81]])assert.equal(seconds(text),value)
 for(const text of ['','DNF','DNS','Skipped']){assert.equal(seconds(text),null);assert.ok(valid(text))}
 for(const text of ['0','0:00.00','-1','1:62','Infinity','NaN','7.','7.2599','  ','1e2'])assert.ok(!valid(text))
})
test('completed volume, average and fastest use timed repetitions only',()=>{
 assert.deepEqual(statistics(['11.24','11.26','','DNS','DNF','Skipped'].map(value=>({value,distance:100}))),{count:2,average:11.25,fastest:11.24,metres:200})
 assert.deepEqual(statistics([]),{count:0,average:null,fastest:null,metres:0})
})
test('eight athletes, two same-day sessions, isolated override, reload and own history',()=>{
 const s=empty(),day=dateKey()
 for(let n=0;n<8;n++)s.athletes.push({id:uid(),name:'Fixture '+n,discipline:'Sprints',archived:false})
 const team=s.athletes.map(a=>a.id)
 for(const [index,distance] of [300,60].entries()){
  const b={...block(),distance,reps:index?5:3,name:distance+' m'},session={id:uid(),title:b.name,day,start_time:'09:00',location:'Oval',objective:'',group_name:'Test',status:'Planned'}
  addSession(s,session,team.slice(index*4,index*4+4),[b]);b.reps=99
 }
 const primary=s.blocks[0];s.modifications.push({id:uid(),session_id:primary.session_id,block_id:primary.id,athlete_id:team[0],count:2,target:'42.0'})
 assert.equal(planned(s,primary,team[0]).length,2);assert.equal(planned(s,primary,team[1]).length,3)
 for(const session of s.sessions){const b=s.blocks.find(b=>b.session_id===session.id)
  for(const p of s.participants.filter(p=>p.session_id===session.id)){p.attendance='Present';for(const r of planned(s,b,p.athlete_id))s.results.push({id:uid(),session_id:session.id,athlete_id:p.athlete_id,rep_id:r.id,value:b.distance===300?'42.13':'7.16',method:'Hand',note:'',wind:''})}
  session.status='Completed'
 }
 s.group_members=[];s.athletes[0].archived=true
 const reloaded=JSON.parse(JSON.stringify(s));assert.equal(reloaded.results.length,31);assert.equal(reloaded.sessions.filter(s=>s.status==='Completed'&&s.day===day).length,2)
 const view=athleteView(reloaded,team[0]);assert.equal(view.sessions.length,1);assert.equal(view.participants.length,1);assert.equal(view.results.length,2);assert.ok(records(view).every(r=>r.athlete_id===team[0]&&r.value==='42.13'))
 assert.equal(athleteView(s,uid()).results.length,0)
})
test('fixtures contain consistent assignments and no invented times for today',()=>{
 const s=fictional(),today=dateKey();assert.equal(s.sessions.filter(x=>x.day===today).length,3)
 assert.ok(records(s).every(r=>r.day<today&&r.distance>0&&seconds(r.value)!==null))
 assert.equal(offset('2028-03-01',-1),'2028-02-29')
})
