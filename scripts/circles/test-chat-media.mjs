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

await actor(users[0]);
const circle = (await one("select create_circle('Photo chat','x') id")).id;
const other = (await one("select create_circle('Other chat','x') id")).id;
await db.exec('reset role');
await db.query('insert into public.circle_members(circle_id,user_id) values($1,$2)',[circle,users[1]]);
await db.exec('alter table storage.objects enable row level security; grant select,insert,update,delete on storage.objects to authenticated;');
const imagePath = `${circle}/${users[0]}/test.png`;
await actor(users[0],circle);
await db.query("insert into storage.objects(bucket_id,name,owner_id) values('circle-chat-images',$1,$2)",[imagePath,users[0]]);
const id = '30000000-0000-4000-8000-000000000001';
const photo = await one("select (send_circle_chat_content($1,$2,'',$3,null)).*",[id,circle,imagePath]);
assert(photo.image_path===imagePath && photo.body==='', 'photo-only message');
const again = await one("select (send_circle_chat_content($1,$2,'',$3,null)).*",[id,circle,imagePath]);
assert(again.id===photo.id,'idempotent photo retry');
await rejects(()=>one("select send_circle_chat_content($1,$2,'different',$3,null)",[id,circle,imagePath]),'retry cannot change message payload');
await rejects(()=>one("select send_circle_chat_content(gen_random_uuid(),$1,'',null,null)",[circle]),'empty message blocked');
await actor(users[1],circle);
assert((await one('select can_read_circle_chat_image($1) allowed',[imagePath])).allowed,'member can read photo');
const reply = await one("select (send_circle_chat_content(gen_random_uuid(),$1,'Love this',null,$2)).*",[circle,id]);
assert(reply.reply_to_id===id && reply.reply_preview.image_path===imagePath && reply.reply_preview.author_name===photo.author_name,'authoritative reply snapshot');
await rejects(()=>one("select send_circle_chat_content(gen_random_uuid(),$1,'',$2,null)",[circle,imagePath]),'cannot attach another sender photo');
await actor(users[0],other);
assert(!(await one('select can_delete_circle_chat_image($1) allowed',[imagePath])).allowed,'switching Circle cannot permit deleting posted photo');
await rejects(()=>one("select send_circle_chat_content(gen_random_uuid(),$1,'Reply',null,$2)",[other,id]),'cross-circle reply blocked');
await rejects(()=>one("select send_circle_chat_content(gen_random_uuid(),$1,'',$2,null)",[other,imagePath]),'cross-circle photo blocked');
await actor(users[2],circle);
assert(!(await one('select can_read_circle_chat_image($1) allowed',[imagePath])).allowed,'outsider cannot read photo');
assert((await one("select count(*)::int n from storage.objects where name=$1",[imagePath])).n===0,'storage RLS hides photo');
await rejects(()=>one("select send_circle_chat_content(gen_random_uuid(),$1,'Hello',null,null)",[circle]),'outsider cannot send');
await rejects(()=>one("insert into storage.objects(bucket_id,name,owner_id) values('circle-chat-images',$1,$2)",[`${circle}/${users[2]}/bad.png`,users[2]]),'outsider cannot upload');
await actor(users[0],circle);
await db.query("delete from storage.objects where name=$1",[imagePath]);
assert((await one('select count(*)::int n from storage.objects where name=$1',[imagePath])).n===1,'posted image cannot be deleted');
await db.query("update storage.objects set metadata='{}'::jsonb where name=$1",[imagePath]);
assert((await one('select metadata from storage.objects where name=$1',[imagePath])).metadata===null,'posted image cannot be overwritten');
await actor(users[0], circle);
const saveIdentity = (circle, draft, id = null, path = null) => one(
  "select save_circle_identity_entry($1,coalesce($2::uuid,gen_random_uuid()),$3::jsonb,$4) id",
  [circle,id,JSON.stringify(draft),path],
);
const profile = await saveIdentity(circle,{kind:"profile",title:"",description:"Met at the station."});
assert((await saveIdentity(circle,{kind:"profile",title:"Last train crew"})).id===profile.id,"identity hero is a singleton");
assert((await one("select description from circle_identity_entries where id=$1",[profile.id])).description==="Met at the station.","partial profile edits preserve contributions");
const bucketItem = await saveIdentity(circle,{kind:"bucket",title:"Night train trip"});
await actor(users[1],circle);
await one("select vote_circle_identity($1,$2,true)",[circle,bucketItem.id]);
await one("select vote_circle_identity($1,$2,true)",[circle,bucketItem.id]);
assert((await one("select count(*)::int n from circle_identity_votes where entry_id=$1",[bucketItem.id])).n===1,"vote retry is idempotent");
await saveIdentity(circle,{kind:"bucket",title:"Night train trip",status:"completed"},bucketItem.id);
assert((await one("select author_id from circle_identity_entries where id=$1",[bucketItem.id])).author_id===users[0],"member edits preserve original author");
await rejects(()=>saveIdentity(circle,{kind:"occurrence",title:"Sunday",parentId:bucketItem.id}),"occurrence must reference a tradition");
const tradition = await saveIdentity(circle,{kind:"tradition",title:"Sunday sessions",frequency:"Weekly"});
await saveIdentity(circle,{kind:"occurrence",title:"First session",parentId:tradition.id});
await actor(users[0],other);
assert((await one("select count(*)::int n from circle_identity_entries")).n===0,"identity is scoped to active Circle");
await rejects(()=>saveIdentity(circle,{kind:"rule",title:"Wrong circle"}),"cannot write to inactive Circle");
await actor(users[0]);
await rejects(()=>saveIdentity(circle,{kind:"rule",title:"Missing context"}),"identity writes require the selected Circle");
await actor(users[0],circle);
console.log("PASS identity hero, contributions, votes, tradition history and circle isolation");
const identityPath = `${circle}/${users[0]}/test.mp4`;
await db.query("insert into storage.objects(bucket_id,name,owner_id,metadata) values('circle-identity',$1,$2,$3)",[identityPath,users[0],JSON.stringify({mimetype:"video/mp4"})]);
await actor(users[1],circle);
assert((await one("select count(*)::int n from storage.objects where name=$1",[identityPath])).n===0,"unpublished identity media stays with its author");
await actor(users[0],circle);
const milestone = await saveIdentity(circle,{kind:"milestone",title:"Our first trip"},null,identityPath);
assert((await one("select media_type from circle_identity_entries where id=$1",[milestone.id])).media_type==="video","video belongs to milestone");
await actor(users[1],circle);
assert((await one("select count(*)::int n from storage.objects where name=$1",[identityPath])).n===1,"members can open milestone media");
await rejects(()=>saveIdentity(circle,{kind:"milestone",title:"Reuse a friend's upload"},null,identityPath),"new attachments require ownership");
await actor(users[2],circle);
assert((await one("select count(*)::int n from storage.objects where name=$1",[identityPath])).n===0,"outsiders cannot open identity uploads");
await rejects(()=>saveIdentity(circle,{kind:"rule",title:"Outside edit"}),"outsiders cannot contribute to identity");
await db.exec('reset role');
await db.query('delete from circle_members where circle_id=$1 and user_id=$2',[circle,users[1]]);
await actor(users[1],circle);
assert(!(await one('select can_read_circle_chat_image($1) allowed',[imagePath])).allowed,'removed member cannot mint image access');
console.log('PASS photo send, idempotent retry, reply snapshot, storage ownership, membership and cross-circle boundaries');
await db.close();
