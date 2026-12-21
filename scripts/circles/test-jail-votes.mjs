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
const assert = (value, message) => {
  if (!value) throw new Error(message);
};
const users = [
  "10000000-0000-4000-8000-000000000001",
  "10000000-0000-4000-8000-000000000002",
  "10000000-0000-4000-8000-000000000003",
];
for (let i = 0; i < users.length; i++)
  await db.query(
    "insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)",
    [
      users[i],
      "person" + i + "@example.com",
      JSON.stringify({ username: "person" + i, display_name: "Person " + i }),
    ],
  );
async function actor(user, circle = null, role = "authenticated") {
  await db.exec("reset role");
  await db.query(
    "select set_config('request.jwt.claim.sub',$1,false), set_config('request.jwt.claim.role',$2,false),set_config('request.headers',$3,false)",
    [user || "", role, JSON.stringify(circle ? { "x-circle-id": circle } : {})],
  );
  await db.exec("set role " + role);
}
async function one(sql, args = []) {
  return (await db.query(sql, args)).rows[0];
}
async function rejects(fn, label) {
  let failed = false;
  try {
    await fn();
  } catch {
    failed = true;
  }
  assert(failed, label);
  console.log("PASS", label);
}

const fourth = '10000000-0000-4000-8000-000000000004';
await db.query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',[fourth,'four@example.com',JSON.stringify({username:'four'})]);
users.push(fourth);
await actor(users[0]);
const circle = (await one("select create_circle('Jail test','x') id")).id;
await db.exec('reset role');
for (const user of users.slice(1)) await db.query('insert into circle_members(circle_id,user_id) values($1,$2)',[circle,user]);
await actor(users[1],circle);
const source = await one("select * from send_circle_chat(gen_random_uuid(),$1,'A questionable joke')",[circle]);
const imagePath = `${circle}/${users[1]}/test.png`;
await db.exec('reset role');
await db.query("insert into storage.objects(bucket_id,name,owner_id) values('circle-chat-images',$1,$2)",[imagePath,users[1]]);
await actor(users[0],circle);
const jail = await one("select * from create_circle_jail_case(gen_random_uuid(),$1,$2,'Crimes against comedy',$3)",[circle,users[1],source.id]);
const competing = await one("select * from create_circle_jail_case(gen_random_uuid(),$1,$2,'Another ballot',null)",[circle,users[2]]);
assert(jail.eligible_ids.length===4,'all four members included');
assert((await one('select count(*)::int n from circle_chat_messages where interaction_id=$1',[jail.id])).n===1,'one chat card');
const retry = await one('select * from create_circle_jail_case($1,$2,$3,$4,$5)',[jail.id,circle,users[1],jail.reason,source.id]);
assert(retry.id===jail.id,'create is idempotent');
await rejects(()=>one('select create_circle_jail_case($1,$2,$3,$4,$5)',[jail.id,circle,users[2],jail.reason,source.id]),'cannot reuse ID for a different target');
await rejects(()=>one("select create_circle_jail_case(gen_random_uuid(),$1,$2,'Wrong source',$3)",[circle,users[2],source.id]),'source author must be target');
await rejects(()=>one("update circle_jail_cases set status='jailed' where id=$1",[jail.id]),'client cannot bypass voting with direct update');
const vote = async (user,guilty,id=jail.id)=>{await actor(user,circle);return one('select (vote_circle_jail_case($1,$2)).*',[id,guilty]);};
assert((await vote(users[0],true)).status==='open','one of four is not majority');
assert((await vote(users[1],true)).status==='open','exactly half is not majority');
const sentenced = await vote(users[2],true);
assert(sentenced.status==='jailed','three of four sentences');
assert((await one('select status from circle_jail_cases where id=$1',[competing.id])).status==='dismissed','winning sentence closes competing ballot');
assert(new Date(sentenced.sentenced_until)-new Date(sentenced.resolved_at)===3600000,'sentence exactly one hour');
assert((await vote(users[2],true)).sentenced_until.getTime()===sentenced.sentenced_until.getTime(),'retry does not extend sentence');
await actor(users[0],circle);
await rejects(()=>one("select create_circle_jail_case(gen_random_uuid(),$1,$2,'Another case',null)",[circle,users[2]]),'occupied jail blocks all new cases');
await actor(users[1],circle);
await rejects(()=>one("select send_circle_chat(gen_random_uuid(),$1,'No escape')",[circle]),'jailed text send blocked');
await rejects(()=>one("select send_circle_chat_content(gen_random_uuid(),$1,'',$2,null)",[circle,imagePath]),'jailed photo send blocked');
assert((await one('select count(*)::int n from circle_chat_messages where circle_id=$1',[circle])).n===3,'inmate still reads chat');
await actor(users[0],circle);
await one("select send_circle_chat(gen_random_uuid(),$1,'We can still talk')",[circle]);
await db.exec('reset role');
await db.query("update circle_jail_cases set sentenced_until=clock_timestamp()-interval '1 second' where id=$1",[jail.id]);
await actor(users[1],circle);
await one("select send_circle_chat(gen_random_uuid(),$1,'I am free')",[circle]);
await actor(users[0],circle);
await rejects(()=>one("select create_circle_jail_case(gen_random_uuid(),$1,$2,'Again',null)",[circle,users[1]]),'released member cannot be sentenced twice today');
const forgiven = await one("select * from create_circle_jail_case(gen_random_uuid(),$1,$2,'Forgive this one',null)",[circle,users[2]]);
assert((await vote(users[0],false,forgiven.id)).status==='open','one forgive remains open');
assert((await vote(users[1],false,forgiven.id)).status==='dismissed','half forgive makes strict send majority impossible');
await actor(users[0],circle);
const removed = await one("select * from create_circle_jail_case(gen_random_uuid(),$1,$2,'Membership check',null)",[circle,users[3]]);
await db.exec('reset role');
await db.query('delete from circle_members where circle_id=$1 and user_id=$2',[circle,users[2]]);
await rejects(()=>vote(users[2],true,removed.id),'removed member cannot vote');
await db.exec('reset role');
await db.query('delete from circle_members where circle_id=$1 and user_id=$2',[circle,users[3]]);
assert((await vote(users[0],true,removed.id)).status==='dismissed','departed target cannot be sentenced');
await db.exec('reset role');
await db.query("update circle_jail_cases set resolved_at=clock_timestamp()-interval '23 hours',sentenced_until=clock_timestamp()-interval '22 hours' where id=$1",[jail.id]);
await actor(users[0],circle);
await rejects(()=>one("select create_circle_jail_case(gen_random_uuid(),$1,$2,'Too early',null)",[circle,users[1]]),'23 hours after sentence remains on cooldown');
await db.exec('reset role');
await db.query("update circle_jail_cases set resolved_at=clock_timestamp()-interval '24 hours 1 second',sentenced_until=clock_timestamp()-interval '23 hours 1 second' where id=$1",[jail.id]);
await actor(users[0],circle);
const tomorrow = await one("select * from create_circle_jail_case(gen_random_uuid(),$1,$2,'Cooldown finished',null)",[circle,users[1]]);
assert(tomorrow.status==='open','24 hours after sentence allows new case');
console.log('PASS strict majority, one-hour sentence, idempotency, read-only jail, expiry, rolling 24-hour limit, forgiveness and membership boundaries');
await db.close();

