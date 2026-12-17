import {createClient} from '@supabase/supabase-js'
import {empty,type State,type Table} from './model.ts'
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if(Boolean(url)!==Boolean(key))throw Error('Provide both Supabase settings.')
if(key&&!key.startsWith('sb_publishable_'))throw Error('Use a Supabase publishable key.')
export const client=url?createClient(url,key,{auth:{flowType:'pkce'}}):null
export async function loadTeam(team:string){const s=empty()
await Promise.all((Object.keys(s) as Table[]).map(async table=>{const out=[];for(let start=0;;start+=500){const {data,error}=await client!.from(table).select('*').eq('team_id',team).order('id').range(start,start+499);if(error)throw error
out.push(...data.map(({team_id,...row})=>row));if(data.length<500)break}Object.assign(s,{[table]:out})}));return s}
export async function saveTeam(team:string,old:State,next:State){const changes=[]
for(const table of Object.keys(old) as Table[]){const before=new Map(old[table].map(r=>[r.id,r] as const)),after=new Map(next[table].map(r=>[r.id,r] as const))
for(const id of new Set([...before.keys(),...after.keys()])){const a=before.get(id)??null,b=after.get(id)??null;if(JSON.stringify(a)!==JSON.stringify(b))changes.push({table,before:a,after:b})}}
const {error}=await client!.rpc('save_changes',{team,changes});if(error)throw error}
