import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fictional} from '../src/demo.ts'
import {uid} from '../src/model.ts'
test('PostgreSQL RLS denies peer reads and official-result writes', async()=>{
 const {PGlite}=await import('@electric-sql/pglite')
 const db=new PGlite()
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to authenticated;`)
 await db.exec(await readFile(new URL('../supabase/migrations/001_notebook.sql',import.meta.url),'utf8'))
 const users=[uid(),uid(),uid(),uid()],team=uid(),other=uid()
 for(const id of users)await db.query('insert into auth.users values($1)',[id])
 for(const id of [team,other])await db.query("insert into teams values($1,'Test')",[id])
 for(const [i,user] of users.entries())await db.query('insert into memberships values($1,$2,$3)',[i===3?other:team,user,i===0||i===3?'coach':'athlete'])
 const fixture=fictional();fixture.athletes[0].user_id=users[1];fixture.athletes[1].user_id=users[2]
 const as=async user=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user]);await db.exec('set role authenticated')}
 await as(users[0])
 const changes=Object.entries(fixture).flatMap(([table,rows])=>rows.map(after=>({table,before:null,after})))
 await db.query('select save_changes($1,$2)',[team,JSON.stringify(changes)])
 const original=fixture.results.find(x=>x.athlete_id===fixture.athletes[1].id)
 await as(users[1])
 const own=await db.query('select * from results');assert.ok(own.rows.length>0&&own.rows.every(r=>r.athlete_id===fixture.athletes[0].id))
 assert.equal((await db.query('select * from results where id=$1',[original.id])).rows.length,0)
 assert.equal((await db.query("update results set value='1.00' returning id")).rows.length,0)
 await assert.rejects(db.query('select save_changes($1,$2)',[team,'[]']))
 await as(users[3]);assert.equal((await db.query('select * from results')).rows.length,0)
 await assert.rejects(db.query('select save_changes($1,$2)',[team,'[]']))
 await as(users[0]);assert.equal((await db.query('select value from results where id=$1',[original.id])).rows[0].value,original.value)
 await db.exec('reset role;set role anon');await assert.rejects(db.query('select * from results'))
 }finally{await db.close()}
})
