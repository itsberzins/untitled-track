export type Athlete={id:string,name:string,discipline:string,archived:boolean,user_id?:string|null}
export type Group={id:string,name:string}
export type Link={id:string,group_id:string,athlete_id:string}
export type Session={id:string,title:string,day:string,start_time:string,location:string,objective:string,status:'Planned'|'Ongoing'|'Completed',group_name:string}
export type Block={id:string,session_id:string,name:string,category:string,distance:number,reps:number,sets:number,recovery:string,set_recovery:string,target:string,intensity:string,weight:string,instructions:string}
export type Rep={id:string,session_id:string,block_id:string,ordinal:number}
export type Participant={id:string,session_id:string,athlete_id:string,attendance:string,note:string}
export type Modification={id:string,session_id:string,block_id:string,athlete_id:string,count:number,target:string}
export type Result={id:string,session_id:string,athlete_id:string,rep_id:string,value:string,note:string,wind:string,method:string}
export type Competition={id:string,name:string,day:string,location:string}
export type State={athletes:Athlete[],groups:Group[],group_members:Link[],sessions:Session[],blocks:Block[],reps:Rep[],participants:Participant[],modifications:Modification[],results:Result[],competitions:Competition[]}
export type Table=keyof State
export const empty=():State=>({athletes:[],groups:[],group_members:[],sessions:[],blocks:[],reps:[],participants:[],modifications:[],results:[],competitions:[]})
export const uid=()=>crypto.randomUUID()
export function dateKey(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function offset(day:string,n:number){const d=new Date(day+'T12:00:00'); d.setDate(d.getDate()+n);return dateKey(d)}
export const categories=['Sprinting','Speed endurance','Special endurance','Tempo running','Hurdles','Starts and acceleration','Endurance running','Jumps','Throws','Strength training','Plyometrics','Mobility','Technical work','Recovery']
export function block():Block{return {id:uid(),session_id:'',name:'',category:'Sprinting',distance:60,reps:5,sets:1,recovery:'5 min',set_recovery:'',target:'',intensity:'',weight:'',instructions:''}}
export function seconds(value:string){if(!/^(?:\d+:[0-5]\d|\d+)(?:[.,]\d{1,3})?$/.test(value))return null
 const parts=value.replace(',','.').split(':').map(Number);const n=parts.length===2?parts[0]*60+parts[1]:parts[0];return Number.isFinite(n)&&n>0?n:null}
export const valid=(v:string)=>['','DNS','DNF','Skipped'].includes(v)||seconds(v)!==null
export function statistics(rows:readonly {value:string,distance:number}[]){const times=rows.flatMap(r=>{const time=seconds(r.value);return time===null?[]:[{time,d:r.distance}]});return {count:times.length,fastest:times.length?Math.min(...times.map(r=>r.time)):null,average:times.length?times.reduce((a,r)=>a+r.time,0)/times.length:null,metres:times.reduce((a,r)=>a+r.d,0)}}
export function addSession(s:State,session:Session,athletes:string[],blocks:Block[]){s.sessions.push(session)
 for(const a of new Set(athletes))s.participants.push({id:uid(),session_id:session.id,athlete_id:a,attendance:'Unmarked',note:''})
 for(const b of blocks){const item={...b,id:uid(),session_id:session.id};s.blocks.push(item);for(let n=1;n<=b.reps*b.sets;n++)s.reps.push({id:uid(),session_id:session.id,block_id:item.id,ordinal:n})}}
export function planned(s:State,b:Block,a:string){const m=s.modifications.find(x=>x.block_id===b.id&&x.athlete_id===a);return s.reps.filter(r=>r.block_id===b.id&&r.ordinal<=(m?.count??b.reps*b.sets)).sort((x,y)=>x.ordinal-y.ordinal)}
export function athleteView(s:State,a:string):State{const participants=s.participants.filter(p=>p.athlete_id===a),ids=new Set(participants.map(p=>p.session_id)),links=s.group_members.filter(x=>x.athlete_id===a)
return {...s,athletes:s.athletes.filter(x=>x.id===a),groups:s.groups.filter(g=>links.some(l=>l.group_id===g.id)),group_members:links,participants,sessions:s.sessions.filter(x=>ids.has(x.id)),blocks:s.blocks.filter(x=>ids.has(x.session_id)),reps:s.reps.filter(x=>ids.has(x.session_id)),results:s.results.filter(x=>x.athlete_id===a),modifications:s.modifications.filter(x=>x.athlete_id===a)}}
export function records(s:State){return s.results.map(r=>{const rep=s.reps.find(x=>x.id===r.rep_id),block=s.blocks.find(x=>x.id===rep?.block_id),session=s.sessions.find(x=>x.id===r.session_id);return {...r,ordinal:rep?.ordinal??0,block:block?.name??'',distance:block?.distance??0,title:session?.title??'',day:session?.day??'',athlete:s.athletes.find(a=>a.id===r.athlete_id)?.name??''}}).sort((a,b)=>b.day.localeCompare(a.day)||a.ordinal-b.ordinal)}
