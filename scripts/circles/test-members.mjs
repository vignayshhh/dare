process.on("uncaughtException", (e) => {
  console.error(e.message);
  process.exit(1);
});
import { PGlite } from "../../.tmp/circle-db/node_modules/@electric-sql/pglite/dist/index.js";
import { pgcrypto } from "../../.tmp/circle-db/node_modules/@electric-sql/pglite/dist/contrib/pgcrypto.js";
import fs from "node:fs";
import { pg_trgm } from "../../.tmp/circle-db/node_modules/@electric-sql/pglite/dist/contrib/pg_trgm.js";
const db = new PGlite({ extensions: { pgcrypto, pg_trgm } });
await db.exec(`
create role anon; create role authenticated; create role service_role bypassrls;
alter default privileges in schema public grant all on tables to authenticated,service_role;
alter default privileges in schema public grant all on sequences to authenticated,service_role;
create publication supabase_realtime;
create schema auth; create schema extensions; create schema storage; create schema realtime;
create extension pgcrypto with schema extensions;
create function public.rls_auto_enable() returns event_trigger language plpgsql as $$ begin return; end $$;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb, raw_app_meta_data jsonb default '{}'::jsonb,created_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role',true),''),'service_role') $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('sub',auth.uid(),'role',auth.role()) $$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner uuid,owner_id text,metadata jsonb);
create function storage.foldername(text) returns text[] language sql as $$ select string_to_array($1,'/') $$;
create table realtime.messages(id bigint,topic text,extension text);
create function realtime.topic() returns text language sql as $$ select ''::text $$;
create function realtime.send(jsonb,text,text,boolean) returns void language plpgsql as $$ begin return; end $$;
create function realtime.broadcast_changes(text,text,text,text,text,record,record) returns void language plpgsql as $$ begin return; end $$;
grant usage on schema public,auth,extensions,storage,realtime to authenticated,anon,service_role;
`);
for (const name of fs
  .readdirSync("supabase/migrations")
  .filter((n) => n.endsWith(".sql"))
  .sort()) {
  try {
    await db.exec(fs.readFileSync("supabase/migrations/" + name, "utf8"));
  } catch (e) {
    console.error(name, e.message);
    process.exit(1);
  }
}
console.log("All migrations applied");
const assert=(ok,message)=>{if(!ok)throw new Error(message);console.log('PASS',message);};
const users=Array.from({length:3},(_,i)=>`10000000-0000-4000-8000-00000000000${i+1}`);
for(let i=0;i<users.length;i++)await db.query("insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)",[users[i],`member${i}@example.test`,JSON.stringify({username:`member${i}`,display_name:`Member ${i}`})]);
async function actor(index,circle){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role','authenticated',false),set_config('request.headers',$2,false)",[users[index],JSON.stringify(circle?{'x-circle-id':circle}:{})]);await db.exec('set role authenticated');}
async function one(sql,args=[]){return (await db.query(sql,args)).rows[0];}
async function rejects(fn,message){let failed=false;try{await fn();}catch{failed=true;}assert(failed,message);}
await actor(0);const circle=(await one("select create_circle('Members QA','') id")).id;
await db.exec('reset role');await db.query('insert into circle_members(circle_id,user_id) values($1,$2),($1,$3)',[circle,users[1],users[2]]);
await actor(0);const other=(await one("select create_circle('Other circle','') id")).id;
await actor(0,circle);
const save=async(kind,subject,title,data={},extra={})=>(await one('select save_circle_member_entry($1,gen_random_uuid(),$2) id',[circle,JSON.stringify({kind,subjectId:users[subject],title,data,...extra})])).id;
const act=async(action,id,value=null)=>(await one('select circle_member_action($1,$2,$3,$4) result',[circle,action,id,JSON.stringify(value)])).result;
const snapshot=async()=>(await one('select circle_members_snapshot($1) data',[circle])).data;
await rejects(()=>save('profile',1,'Not yours'),'Cannot edit another member profile');
const profile=await save('profile',0,'Memory keeper',{awardsOptIn:true,takesVisible:false});
await actor(1,circle);const profileB=await save('profile',1,'Storyteller',{awardsOptIn:true});
const take=await save('take',0,'My take',{}, {body:'Always saves a seat.'});
await actor(2,circle);assert(!(await snapshot()).entries.some(e=>e.id===take),'Private takes hidden from other members');
await actor(0,circle);assert((await snapshot()).entries.some(e=>e.id===take),'Subject can read private take');
await rejects(()=>db.query('select * from circle_member_entries'),'No direct table access');
const relationship=await save('relationship',1,'Travel Buddies');
await rejects(()=>act('confirm',relationship),'Proposer cannot self-confirm');
await actor(2,circle);assert(!(await snapshot()).entries.some(e=>e.id===relationship),'Pending relationship hidden from third member');
await actor(1,circle);await act('confirm',relationship);
await actor(2,circle);assert((await snapshot()).entries.some(e=>e.id===relationship && e.status==='confirmed'),'Mutual relationship visible after confirmation');
await actor(0,circle);const question=await save('question',0,'Favourite snack?',{options:['Dosa','Cake','Noodles','Chai']},{answer:2});
assert(!JSON.stringify(await snapshot()).includes('"answer"'),'Correct answer absent from snapshot');
await actor(1,circle);await rejects(()=>db.query('select * from circle_member_answers'),'Quiz answers are server-only');
assert((await act('guess',question,2)).correct,'Quiz evaluates correct guess');
assert((await act('guess',question,1)).choice===2,'Repeated guesses cannot rewrite score');
await actor(2,circle);assert((await snapshot()).attempts.find(a=>a.question_id===question).choice===null,'Other players cannot inspect chosen answers');
await actor(0,circle);const a1=await save('award',1,'Funniest member'),a2=await save('award',1,'Best storyteller');
await rejects(()=>save('award',1,'Most adventurous'),'Repeat nominations limited per recipient per month');
await act('vote',a1,true);await act('vote',a2,true);
await actor(2,circle);const a3=await save('award',1,'Most adventurous');
await actor(0,circle);await rejects(()=>act('vote',a3,true),'Repeat voting limited per recipient per month');
await rejects(()=>save('award',2,'Thoughtful friend'),'Awards require opt-in');
await actor(1,circle);await save('profile',1,'Storyteller',{awardsOptIn:false});
assert(!(await snapshot()).entries.some(e=>e.kind==='award' && e.subject_id===users[1]),'Opt-out removes awards and nominations');
await actor(0,circle);await act('remove',take);assert(!(await snapshot()).entries.some(e=>e.id===take),'Subject can remove a take');
const highlight=await save('highlight',0,'A real memory',{}, {body:'The best part of the day.'});
await actor(1,circle);await act('report',highlight,'Please review');assert(!(await snapshot()).entries.some(e=>e.id===highlight),'Reported contribution hidden for reporter');
await actor(0,circle);assert((await snapshot()).reports.some(r=>r.entry_id===highlight),'Circle owner can review reports');
await act('dismiss_report',highlight);await actor(1,circle);assert((await snapshot()).entries.some(e=>e.id===highlight),'Owner can restore reviewed contribution');
await actor(0,other);await rejects(snapshot,'Active Circle boundary rejects other Circle reads');
await actor(0,circle);await rejects(()=>save('milestone',0,'Invented future',{date:'2099-01-01'}),'Future history rejected');
await rejects(()=>save('relationship',1,'Enemy'),'Sensitive relationship labels rejected');
await db.exec('reset role');await db.query('delete from circle_members where circle_id=$1 and user_id=$2',[circle,users[1]]);
await actor(0,circle);assert(!(await snapshot()).entries.some(e=>e.author_id===users[1] || e.subject_id===users[1]),'Leaving member removes their circle contributions');
await db.close();
