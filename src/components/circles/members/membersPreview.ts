import { identityPreviewCircle } from "../identityPreview";
import { type MemberEntry, type MembersSnapshot } from "./model";

export const previewPeople = identityPreviewCircle.members.map(person=>({...person,avatar:person.id==="sample-mira" ? "/images/members-previews/mira-story.webp" : person.avatar}));
export const previewViewer="sample-mira";
const [mira,arjun,rohan,tara]=previewPeople.map(p=>p.id);
const round=new Date().toISOString().slice(0,7)+"-01";
const past=new Date(`${round}T12:00:00Z`);past.setUTCMonth(past.getUTCMonth()-1);
const previousRound=past.toISOString().slice(0,10);
const occasion=past.toLocaleDateString("en",{month:"long",year:"numeric",timeZone:"UTC"});
function entry(id:string,kind:MemberEntry["kind"],author:string,subject:string,title:string,body="",data:MemberEntry["data"]={},status:MemberEntry["status"]="active",awardRound:string|null=null):MemberEntry {
  return {id,kind,author_id:author,subject_id:subject,title,body,data,status,round:awardRound,created_at:"2025-10-21T12:00:00Z"};
}
const profiles=[
  entry("sample-profile-mira","profile",mira,mira,"The memory keeper","",{bio:"Usually behind the camera. Occasionally the reason everyone’s laughing. I collect little moments and very big earrings.",interests:"Film photography, Midnight walks, Chai",personality:"I’ll say ‘one more photo’ at least seven times.",obsession:"Turning ordinary Tuesdays into photo albums.",favourites:"Rain on the terrace. Extra ginger in my chai. People who stay.",bucketList:"A no-itinerary trip to the mountains with these three.",fact:"I have a playlist for every person in this circle.",awardsOptIn:true,takesVisible:true}),
  entry("sample-profile-arjun","profile",arjun,arjun,"The plot twist","",{bio:"Great at making plans. Even better at changing them. Probably carrying snacks for everyone.",interests:"Road trips, Cricket, Street food",personality:"Somehow turns a chai run into a whole adventure.",obsession:"Finding the city’s best midnight dosa.",favourites:"Long drives, loud playlists, and the last bite.",bucketList:"Drive all the way to Ladakh.",fact:"I’ve never actually won at UNO. I just argue convincingly.",awardsOptIn:true,takesVisible:true}),
  entry("sample-profile-rohan","profile",rohan,rohan,"The unofficial DJ","",{bio:"There’s a song for this. There’s a song for everything. Give me the aux and a minute.",interests:"Live music, Terrible jokes, Football",personality:"Makes the quietest dinner feel like the after-party.",obsession:"Learning a guitar riff nobody asked for.",favourites:"Front-row concerts and really bad puns.",bucketList:"Play a set with all my friends in the front row.",fact:"My most-played song is a cartoon theme tune.",awardsOptIn:true,takesVisible:true}),
  entry("sample-profile-tara","profile",tara,tara,"The plan behind the chaos","",{bio:"Someone has to book the table. It might as well be the person who already knows what everyone’s ordering.",interests:"Food trails, Sketching, Weekend escapes",personality:"Has a spreadsheet. Also has a spontaneous side.",obsession:"A tiny bakery that only opens on Sundays.",favourites:"Window seats and people who arrive on time.",bucketList:"A whole summer of train journeys.",fact:"I can name everyone’s coffee order from memory.",awardsOptIn:true,takesVisible:true}),
];
const entries:MemberEntry[]=[...profiles,
  entry("sample-take-arjun-mira","take",arjun,mira,"My take","Acts like she’s just taking photos. Actually makes sure nobody feels left out."),
  entry("sample-take-rohan-mira","take",rohan,mira,"My take","The only person who remembers the story behind every single picture."),
  entry("sample-take-tara-mira","take",tara,mira,"My take","My 2 a.m. voice-note person. No context needed. Ever."),
  entry("sample-take-mira-arjun","take",mira,arjun,"My take","Says ‘trust me’ right before our favourite memories happen."),
  entry("sample-take-tara-arjun","take",tara,arjun,"My take","The detour is usually his fault. So is the best part of the trip."),
  entry("sample-take-arjun-rohan","take",arjun,rohan,"My take","He doesn’t just bring the speaker. He brings the whole evening."),
  entry("sample-take-mira-tara","take",mira,tara,"My take","Looks after everyone in ways we only notice later."),
  entry("sample-duo-mira-arjun","relationship",mira,arjun,"Travel Buddies","She finds the view. He finds a way to get lost on the way.",{},"confirmed"),
  entry("sample-duo-mira-tara","relationship",mira,tara,"Best Friends","From sharing a charger to sharing absolutely everything.",{},"confirmed"),
  entry("sample-duo-mira-rohan","relationship",rohan,mira,"Favourite Debate Opponents","The playlist debate has entered its fifth year.",{},"confirmed"),
  entry("sample-duo-arjun-rohan","relationship",arjun,rohan,"Partners in Crime","One has the idea. The other says ‘obviously’.",{},"confirmed"),
  entry("sample-duo-tara-rohan","relationship",tara,rohan,"Study Partners","The deadline survival committee.",{},"confirmed"),
  entry("sample-duo-mira-pending","relationship",tara,mira,"Go-to People","First call when the day gets a little too much.",{},"pending"),
  entry("sample-award-mira","award",tara,mira,"Thoughtful friend","For noticing the quiet one and saving them a seat.",{occasion},"active",previousRound),
  entry("sample-award-arjun","award",mira,arjun,"Funniest member","For the train-station story we still can’t tell with a straight face.",{occasion},"active",previousRound),
  entry("sample-nomination-arjun","award",mira,arjun,"Funniest member","Still quoting his last voice note.",{},"active",round),
  entry("sample-nomination-rohan","award",tara,rohan,"Funniest member","The impressions are getting dangerously accurate.",{},"active",round),
  entry("sample-question-mira-1","question",mira,mira,"My dream trip has to include…","",{options:["A cabin in the mountains","A beach with no Wi-Fi","Every café in Paris","A week of music festivals"]}),
  entry("sample-question-mira-2","question",mira,mira,"What am I ordering at midnight?","",{options:["Masala dosa","A giant brownie","Extra-spicy noodles","One more cup of chai"]}),
  entry("sample-question-arjun","question",arjun,arjun,"What’s always in my backpack?","",{options:["An emergency snack stash","A paperback I never finish","Three charging cables","A tiny umbrella"]}),
  entry("sample-question-rohan","question",rohan,rohan,"Which song am I secretly obsessed with?","",{options:["A cartoon theme tune","A classical piano piece","The latest viral remix","Our school anthem"]}),
  entry("sample-question-tara","question",tara,tara,"My perfect Sunday starts with…","",{options:["A bakery and a window seat","A sunrise run","Sleeping until noon","A very detailed to-do list"]}),
  entry("sample-memory-mira","highlight",mira,mira,"The midnight cake mission","We said we were going for chai. We came back with a cake, six candles and the most suspicious poker faces.",{date:"2025-10-20",mediaUrl:"/images/members-previews/midnight-memory.webp",mediaType:"image"}),
  entry("sample-memory-mira-2","highlight",mira,mira,"One more photo. Obviously.","The ‘quick catch-up’ that became our favourite evening of the year.",{date:"2025-09-12",mediaUrl:"/images/members-previews/members-cover.webp",mediaType:"image"}),
  entry("sample-memory-arjun","highlight",arjun,arjun,"We missed the turn. Kept the memory.","Nobody remembers where we were supposed to go. Everyone remembers the sunset.",{date:"2025-09-12",mediaUrl:"/images/friend-circle-previews/memory-rooftop-v2.webp",mediaType:"image"}),
  entry("sample-memory-rohan","highlight",rohan,rohan,"The unofficial rooftop concert","Three songs. One very enthusiastic audience. A neighbour with excellent patience.",{date:"2025-10-20",mediaUrl:"/images/members-previews/members-cover.webp",mediaType:"image"}),
  entry("sample-memory-tara","highlight",tara,tara,"Five stalls. Four very happy people.","The food crawl that absolutely deserved its own spreadsheet.",{date:"2025-10-18",mediaUrl:"/images/moments-previews/street-food-walk.webp",mediaType:"image"}),
  ...previewPeople.flatMap(p=>[
    entry(`sample-first-${p.id}`,"milestone",p.id,p.id,"The first chai after class","One spare seat at the canteen. A lot of conversations since.",{date:"2021-08-23"}),
    entry(`sample-reunion-${p.id}`,"milestone",p.id,p.id,"Same people. A new city.","Four trains, one table. Some things don’t change.",{date:"2024-12-14"}),
  ]),
];
export const previewAnswers:Record<string,number>={"sample-question-mira-1":0,"sample-question-mira-2":2,"sample-question-arjun":0,"sample-question-rohan":0,"sample-question-tara":0};
export const membersPreview:MembersSnapshot={entries,round,reports:[],reactions:[],
  votes:[{entry_id:"sample-award-mira",user_id:arjun},{entry_id:"sample-award-mira",user_id:tara},{entry_id:"sample-award-arjun",user_id:mira},{entry_id:"sample-award-arjun",user_id:rohan},{entry_id:"sample-nomination-arjun",user_id:tara},{entry_id:"sample-nomination-rohan",user_id:arjun}],
  attempts:[{question_id:"sample-question-mira-1",user_id:arjun,choice:0,correct:true},{question_id:"sample-question-mira-2",user_id:arjun,choice:2,correct:true},{question_id:"sample-question-mira-1",user_id:tara,choice:1,correct:false},{question_id:"sample-question-mira-2",user_id:tara,choice:2,correct:true}],
  joined:previewPeople.map(p=>({user_id:p.id,joined_at:"2021-08-20T12:00:00Z"})),
};
