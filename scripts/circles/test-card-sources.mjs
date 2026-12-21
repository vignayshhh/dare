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
const circle = (await one("select create_circle('Source test','S') id")).id;
const other = (await one("select create_circle('Other test','O') id")).id;
await actor(null, null, 'service_role');
await db.query("insert into circle_members(circle_id,user_id) values($1,$2)", [circle, users[1]]);
await actor(users[0], circle);
const post = (await one("insert into posts(author_id,body,visibility) values($1,'Original post','FRIENDS') returning id",[users[0]])).id;
const story = (await one("insert into stories(author_id,body,visibility,expires_at) values($1,'Original story','FRIENDS',now()+interval '1 day') returning id",[users[0]])).id;
const thumb='data:image/jpeg;base64,/9j/';
const create = async (source, table='drama_posts') => table==='truths'
 ? one("insert into truths(creator_id,receiver_id,question,status,visibility,source_ref) values($1,$2,'What happened?','OPEN','FRIENDS',$3) returning id,source_ref",[users[0],users[1],source])
 : one("insert into drama_posts(creator_id,kind,payload,source_ref) values($1,'custom',$2,$3) returning id,source_ref",[users[0],{statement:'Will it happen?',choiceOneText:'Yes',choiceTwoText:'No',scope:'friends'},source]);
const preview = async (card,table='drama_posts') => (await one('select get_card_source_preview($1,$2) value',[table,card.id])).value;
const direct = await create(null); assert(direct.source_ref===null,'Standalone card has no source');
const linked = await create({kind:'post',id:post,thumbnail:thumb});
assert(linked.source_ref.kind==='post' && !linked.source_ref.thumbnail,'Feed gets reference only');
assert((await preview(linked)).body==='Original post','Authoritative post text');
const truth = await create({kind:'story',id:story,thumbnail:thumb},'truths');
assert((await preview(truth,'truths')).available,'Live story opens');
await db.query("update stories set expires_at=now()-interval '1 second' where id=$1",[story]);
assert(!(await preview(truth,'truths')).available,'Expired story cannot open');
await actor(null,null,'service_role');
await db.query("update card_source_previews set preview=jsonb_set(preview,'{expiresAt}',to_jsonb((now()-interval '1 second')::text)) where card_id=$1",[truth.id]);
await db.query('delete from stories where id=$1',[story]);
await actor(users[1],circle);
assert((await preview(truth,'truths')).thumbnail===thumb,'Expired cover survives story cleanup');
await actor(users[2],circle);assert(await preview(linked)===null,'Non-member cannot read preview');
await actor(users[0],other);assert(await preview(linked)===null,'Active Circle boundary');
await rejects(()=>create({kind:'post',id:post}), 'Cross-Circle source rejected');
await actor(users[0],circle);
await rejects(()=>db.query('update drama_posts set source_ref=null where id=$1',[linked.id]),'Source immutable');
await rejects(()=>create({kind:'post',id:post,thumbnail:'https://untrusted.example/track'}),'Remote cover rejected');
await rejects(()=>db.query('select * from card_source_previews'),'Raw snapshots not readable');
await db.query('delete from posts where id=$1',[post]);assert(await preview(linked)===null,'Deleted post not replayed');
const privateStory = (await one("insert into stories(author_id,body,visibility,expires_at) values($1,'Secret','CLOSE_FRIENDS',now()+interval '1 day') returning id",[users[0]])).id;
const privateCard=await create({kind:'story',id:privateStory,thumbnail:thumb});
await actor(users[1],circle);assert(await preview(privateCard)===null,'Close-friends source stays restricted');
await actor(users[0],circle);
const message=(await one('select (send_circle_chat(gen_random_uuid(),$1,$2)).id id',[circle,'Original message'])).id;
await db.query("select set_config('request.headers',$1,false)",[JSON.stringify({'x-circle-id':circle,'x-chat-source-id':message})]);
const chatCard=await create(null);assert(chatCard.source_ref.kind==='message','Existing chat creation attaches source');
assert((await preview(chatCard)).body==='Original message','Chat preview loads original');
await db.query('delete from drama_posts where id=$1',[chatCard.id]);
await actor(null,null,'service_role');
assert((await one('select count(*)::integer n from card_source_previews where card_id=$1',[chatCard.id])).n===0,'Card deletion cleans snapshot');
await actor(users[0],circle);
const changedStory=(await one("insert into stories(author_id,body,visibility,expires_at) values($1,'Audience changes','FRIENDS',now()+interval '1 day') returning id",[users[0]])).id;
await db.query("select set_config('request.headers',$1,false)",[JSON.stringify({'x-circle-id':circle})]);
const changedCard=await create({kind:'story',id:changedStory,thumbnail:thumb});
await db.query("update stories set visibility='PRIVATE',expires_at=now()-interval '1 second' where id=$1",[changedStory]);
await actor(null,null,'service_role');await db.query('delete from stories where id=$1',[changedStory]);
await actor(users[1],circle);assert(await preview(changedCard)===null,'Audience restriction survives expiry cleanup');
await actor(users[0],circle);
const deletedStory=(await one("insert into stories(author_id,body,visibility,expires_at) values($1,'Deleted early','FRIENDS',now()+interval '1 day') returning id",[users[0]])).id;
const deletedCard=await create({kind:'story',id:deletedStory,thumbnail:thumb});
await db.query('delete from stories where id=$1',[deletedStory]);
assert(await preview(deletedCard)===null,'Deliberately deleted live story is unavailable');
console.log('PASS card sources: post, story, message, truth, expiry, privacy, immutable provenance and cleanup');
await db.close();
