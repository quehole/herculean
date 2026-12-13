(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const cfg=window.HRC_CONFIG||{}, gates={setup:$("#config-gate"),login:$("#login-gate"),loading:$("#loading-gate"),shell:$("#dashboard-shell")};
let db, cache={players:[],matches:[],news:[],applications:[],settings:null}, activeType="", activeApp=null, toastTimer;
function gate(name){Object.keys(gates).forEach(k=>gates[k].hidden=k!==name)}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function say(message,error){const el=$("#admin-toast");el.textContent=message;el.classList.toggle("is-error",!!error);el.classList.add("is-visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("is-visible"),3500)}
function msg(sel,text,error){const el=$(sel);el.textContent=text||"";el.style.color=error?"#d5a18f":"#d9b95d"}
function date(v,opts){if(!v)return "—";const d=new Date(v);return isNaN(d)?"—":new Intl.DateTimeFormat(undefined,opts||{day:"2-digit",month:"short",year:"numeric"}).format(d)}
function localDate(v){if(!v)return "";const d=new Date(v);return isNaN(d)?"":new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function slug(v){return String(v||"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
function pill(v){v=String(v||"unknown").toLowerCase();return '<span class="admin-status admin-status--'+esc(v)+'">'+esc(v.replace(/_/g," "))+"</span>"}
function fail(e){console.error("[HRC admin]",e);say(e&&e.message?e.message:"Something went wrong.",true)}
async function authorised(session){
 if(!session){gate("login");return false}
 const {data,error}=await db.from("admin_users").select("user_id,display_name").eq("user_id",session.user.id).maybeSingle();
 if(error||!data){await db.auth.signOut();gate("login");msg("#login-message","This account is not authorised for HRC management.",true);return false}
 const name=data.display_name||session.user.email||"HRC Admin";$("#admin-user-name").textContent=name;$("#admin-avatar").textContent=name.charAt(0).toUpperCase();gate("shell");await refresh();return true
}
async function init(){
 if(!cfg.supabaseUrl||!cfg.supabaseAnonKey||!window.supabase?.createClient){gate("setup");return}
 try{db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}});gate("loading");const {data,error}=await db.auth.getSession();if(error)throw error;if(data.session)await authorised(data.session);else gate("login")}catch(e){gate("login");msg("#login-message",e.message||"Could not initialise authentication.",true)}
}
async function refresh(){
 const specs=[["players",db.from("players").select("*").order("sort_order").order("ign").limit(200)],["matches",db.from("matches").select("*").order("match_date",{ascending:false}).limit(200)],["news",db.from("news").select("*").order("created_at",{ascending:false}).limit(200)],["applications",db.from("applications").select("*").order("created_at",{ascending:false}).limit(200)],["settings",db.from("site_settings").select("*").eq("id",1).maybeSingle()]];
 const results=await Promise.all(specs.map(async ([key,q])=>({key,...await q}))), errors=[];
 results.forEach(x=>{if(x.error)errors.push(x.key+": "+x.error.message);else cache[x.key]=x.data||(x.key==="settings"?null:[])});
 $("#global-notice").hidden=!errors.length;$("#global-notice").textContent=errors.length?"Some data could not load. Check the Supabase schema and RLS policies. "+errors.join(" · "):"";
 render();
}
function render(){
 const stats=[["ROSTER MEMBERS",cache.players.filter(x=>x.status!=="staff"&&x.is_public).length,"Visible player profiles"],["UPCOMING MATCHES",cache.matches.filter(x=>x.status==="upcoming"&&new Date(x.match_date)>=new Date()).length,"Scheduled fixtures"],["PUBLISHED ARTICLES",cache.news.filter(x=>x.status==="published").length,"Official updates"],["NEW APPLICATIONS",cache.applications.filter(x=>x.status==="new").length,"Awaiting review"]];
 $("#overview-stats").innerHTML=stats.map(x=>'<article class="admin-stat"><span>'+x[0]+'</span><strong>'+x[1]+'</strong><small>'+x[2]+"</small></article>").join("");
 const apps=cache.applications.slice(0,5);$("#overview-applications").innerHTML=apps.length?apps.map(x=>'<div class="admin-activity"><div><strong>'+esc(x.applicant_name)+'</strong><small>'+esc(x.in_game_name)+" · "+date(x.created_at)+'</small></div>'+pill(x.status)+"</div>").join(""):'<div class="admin-empty">No applications received yet.</div>';
 const matches=cache.matches.filter(x=>x.status==="upcoming"||x.status==="live").sort((a,b)=>new Date(a.match_date)-new Date(b.match_date)).slice(0,5);$("#overview-matches").innerHTML=matches.length?matches.map(x=>'<div class="admin-activity"><div><strong>HRC vs '+esc(x.opponent)+'</strong><small>'+esc(x.event_name)+" · "+date(x.match_date)+'</small></div>'+pill(x.status)+"</div>").join(""):'<div class="admin-empty">No upcoming fixtures.</div>';
 const fresh=cache.applications.filter(x=>x.status==="new").length;$("#application-nav-count").hidden=!fresh;$("#application-nav-count").textContent=String(fresh);
 $("#players-table").innerHTML=cache.players.length?cache.players.map(x=>'<tr><td><div class="table-primary"><span class="table-avatar">'+esc((x.ign||"H").slice(0,2).toUpperCase())+'</span><span>'+esc(x.ign)+'<small class="table-secondary">'+esc(x.full_name||x.country||"HRC player")+'</small></span></div></td><td>'+esc(x.role)+'</td><td>'+pill(x.status)+'</td><td>'+pill(x.is_public?"visible":"hidden")+'</td><td><div class="admin-row-actions"><button data-edit="player" data-id="'+esc(x.id)+'">EDIT</button><button data-delete="player" data-id="'+esc(x.id)+'">DELETE</button></div></td></tr>').join(""):'<tr><td colspan="5" class="admin-empty">No roster entries yet.</td></tr>';
 $("#matches-table").innerHTML=cache.matches.length?cache.matches.map(x=>'<tr><td><div class="table-primary">'+esc(x.opponent)+'</div><small class="table-secondary">'+esc(x.event_name)+'</small></td><td>'+date(x.match_date,{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})+'</td><td>'+pill(x.status)+'</td><td>'+esc(x.result||x.score||"—")+'</td><td><div class="admin-row-actions"><button data-edit="match" data-id="'+esc(x.id)+'">EDIT</button><button data-delete="match" data-id="'+esc(x.id)+'">DELETE</button></div></td></tr>').join(""):'<tr><td colspan="5" class="admin-empty">No matches added yet.</td></tr>';
 $("#news-table").innerHTML=cache.news.length?cache.news.map(x=>'<tr><td><div class="table-primary">'+esc(x.title)+'</div><small class="table-secondary">/'+esc(x.slug)+'</small></td><td>'+esc(x.category)+'</td><td>'+pill(x.status)+'</td><td>'+date(x.updated_at||x.created_at)+'</td><td><div class="admin-row-actions"><button data-edit="news" data-id="'+esc(x.id)+'">EDIT</button><button data-delete="news" data-id="'+esc(x.id)+'">DELETE</button></div></td></tr>').join(""):'<tr><td colspan="5" class="admin-empty">No articles created yet.</td></tr>';
 renderApplications();renderSettings();
}
function renderApplications(){
 const filter=$("#application-filter").value, rows=cache.applications.filter(x=>filter==="all"||x.status===filter);
 $("#application-count").textContent=cache.applications.length+" application"+(cache.applications.length===1?"":"s");
 $("#applications-table").innerHTML=rows.length?rows.map(x=>'<tr><td><div class="table-primary">'+esc(x.applicant_name)+'</div><small class="table-secondary">'+esc(x.email)+'</small></td><td>'+esc(x.in_game_name)+'</td><td>'+esc(x.role)+'</td><td>'+esc(x.current_rank||"—")+'</td><td>'+pill(x.status)+'</td><td><div class="admin-row-actions"><button data-application="'+esc(x.id)+'">REVIEW</button></div></td></tr>').join(""):'<tr><td colspan="6" class="admin-empty">No applications in this view.</td></tr>';
 $("#applications-empty").hidden=rows.length>0;
}
function renderSettings(){
 const s=cache.settings||{},f=$("#settings-form");if(!f)return;
 f.elements.recruitment_open.checked=!!s.recruitment_open;f.elements.recruitment_notice.value=s.recruitment_notice||"";
 ["public_email","discord_url","instagram_url","x_url","youtube_url"].forEach(k=>f.elements[k].value=s[k]||"");
 $("#recruitment-state").textContent=s.recruitment_open?"OPEN":"CLOSED";$("#recruitment-state").classList.toggle("is-open",!!s.recruitment_open);
}
function field(name,label,value,type,opts,full){
 opts=opts||{};const cls="admin-field"+(full?" admin-field--full":"");let el="";
 if(type==="textarea")el='<textarea name="'+name+'" rows="'+(opts.rows||3)+'" placeholder="'+esc(opts.placeholder||"")+'">'+esc(value||"")+"</textarea>";
 else if(type==="select")el='<select name="'+name+'">'+opts.items.map(o=>'<option value="'+esc(o.value)+'"'+(String(value||opts.items[0].value)===o.value?" selected":"")+'>'+esc(o.label)+'</option>').join("")+"</select>";
 else el='<input name="'+name+'" type="'+(type||"text")+'" value="'+esc(type==="datetime-local"?localDate(value):value||"")+'" placeholder="'+esc(opts.placeholder||"")+'"'+(opts.required?" required":"")+">";
 return '<label class="'+cls+'">'+label+el+"</label>";
}
function openRecord(type,row){
 const d=row||{};activeType=type;let html="";
 if(type==="player"){
  $("#dialog-kicker").textContent="HRC / ROSTER";$("#dialog-title").textContent=row?"Edit player":"Add player";
  html=field("ign","In-game name",d.ign,"text",{required:true})+field("full_name","Name (optional)",d.full_name)+field("role","Role",d.role,"select",{items:["Duelist","Controller","Initiator","Sentinel","Flex","Coach","Manager"].map(x=>({value:x,label:x}))})+field("status","Roster status",d.status||"active","select",{items:["active","bench","staff"].map(x=>({value:x,label:x.charAt(0).toUpperCase()+x.slice(1)}))})+field("country","Country / region",d.country)+field("photo_url","Photo URL",d.photo_url,"url",{placeholder:"https://..."},true)+field("sort_order","Display order",d.sort_order==null?0:d.sort_order,"number")+field("bio","Player bio",d.bio,"textarea",{rows:4},true)+'<label class="admin-field admin-field--check admin-field--full"><input type="checkbox" name="is_public" '+(d.is_public!==false?"checked":"")+'> Show this profile publicly</label>';
 }else if(type==="match"){
  $("#dialog-kicker").textContent="HRC / COMPETITION";$("#dialog-title").textContent=row?"Edit match":"Add match";
  html=field("opponent","Opponent",d.opponent,"text",{required:true})+field("event_name","Tournament / event",d.event_name,"text",{required:true})+field("match_date","Date and time",d.match_date,"datetime-local",{required:true})+field("status","Status",d.status||"upcoming","select",{items:["upcoming","live","completed","cancelled"].map(x=>({value:x,label:x}))})+field("result","Result",d.result,"text",{placeholder:"Win / Loss / Draw"})+field("score","Final score",d.score,"text",{placeholder:"2–1"})+field("stream_url","Broadcast URL",d.stream_url,"url",{placeholder:"https://..."},true)+field("map_scores","Map scores (JSON)",JSON.stringify(d.map_scores||[],null,2),"textarea",{rows:3,placeholder:'[{"map":"Ascent","score":"13-8"}]'},true)+field("notes","Notes",d.notes,"textarea",{rows:2},true)+'<label class="admin-field admin-field--check admin-field--full"><input type="checkbox" name="is_public" '+(d.is_public!==false?"checked":"")+'> Show this match publicly</label>';
 }else{
  $("#dialog-kicker").textContent="HRC / PUBLICATION";$("#dialog-title").textContent=row?"Edit article":"Write article";
  html=field("title","Headline",d.title,"text",{required:true},true)+field("slug","URL slug",d.slug||slug(d.title),"text",{required:true})+field("category","Category",d.category||"Organisation")+field("status","Publication status",d.status||"draft","select",{items:[{value:"draft",label:"Draft"},{value:"published",label:"Published"}]})+field("cover_image_url","Cover image URL",d.cover_image_url,"url",{placeholder:"https://..."},true)+field("excerpt","Short summary",d.excerpt,"textarea",{rows:2},true)+field("content","Article content",d.content,"textarea",{rows:9,placeholder:"Plain text; line breaks are supported."},true);
 }
 $("#dialog-fields").innerHTML=html;$("#record-form").dataset.id=row?row.id:"";
 const title=$("#record-form [name=title]"),slugField=$("#record-form [name=slug]");
 if(title&&slugField&&!row)title.addEventListener("input",()=>slugField.value=slug(title.value));
 $("#record-dialog").showModal();
}
async function saveRecord(e){
 e.preventDefault();const f=$("#record-form"),d=new FormData(f),p={};d.forEach((v,k)=>p[k]=v);
 if(f.elements.is_public)p.is_public=f.elements.is_public.checked;
 if(activeType==="player")p.sort_order=Number(p.sort_order||0);
 if(activeType==="match"){if(!p.match_date){say("Choose a date and time.",true);return}p.match_date=new Date(p.match_date).toISOString();try{p.map_scores=JSON.parse(p.map_scores||"[]")}catch(_){say("Map scores must be valid JSON.",true);return}}
 if(activeType==="news"){p.slug=slug(p.slug||p.title);if(!p.slug){say("Enter a valid URL slug.",true);return}if(p.status==="published")p.published_at=new Date().toISOString();else p.published_at=null}
 if(f.dataset.id)p.id=f.dataset.id;
 const table=activeType==="player"?"players":activeType==="match"?"matches":"news",result=await db.from(table).upsert(p).select().single();
 if(result.error){fail(result.error);return}$("#record-dialog").close();say(f.dataset.id?"Record updated.":"Record created.");await refresh();
}
async function removeRecord(type,id){
 if(!confirm("Delete this record? This cannot be undone."))return;
 const table=type==="player"?"players":type==="match"?"matches":"news",r=await db.from(table).delete().eq("id",id);
 if(r.error){fail(r.error);return}say("Record deleted.");await refresh();
}
function openApplication(id){
 const row=cache.applications.find(x=>x.id===id);if(!row)return;activeApp=row;
 $("#application-dialog-title").textContent=row.applicant_name;
 const details=[["EMAIL",row.email],["IN-GAME NAME",row.in_game_name],["RIOT ID",row.riot_id],["ROLE",row.role],["CURRENT RANK",row.current_rank],["PEAK RANK",row.peak_rank],["AVAILABILITY",row.availability],["SUBMITTED",date(row.created_at,{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})],["EXPERIENCE",row.experience,true],["ABOUT",row.about,true]];
 $("#application-details").innerHTML=details.map(x=>'<div class="application-detail'+(x[2]?" application-detail--full":"")+'"><span>'+x[0]+'</span><strong>'+esc(x[1]||"—")+"</strong></div>").join("");
 $("#application-form").elements.status.value=row.status||"new";$("#application-form").elements.internal_notes.value=row.internal_notes||"";
 $("#application-dialog").showModal();
}
async function saveApplication(e){
 e.preventDefault();if(!activeApp)return;const f=$("#application-form");
 const r=await db.from("applications").update({status:f.elements.status.value,internal_notes:f.elements.internal_notes.value}).eq("id",activeApp.id);
 if(r.error){fail(r.error);return}$("#application-dialog").close();activeApp=null;say("Application review saved.");await refresh();
}
async function saveSettings(e){
 e.preventDefault();const f=$("#settings-form"),p={id:1,recruitment_open:f.elements.recruitment_open.checked,recruitment_notice:f.elements.recruitment_notice.value.trim(),public_email:f.elements.public_email.value.trim()||null,discord_url:f.elements.discord_url.value.trim()||null,instagram_url:f.elements.instagram_url.value.trim()||null,x_url:f.elements.x_url.value.trim()||null,youtube_url:f.elements.youtube_url.value.trim()||null};
 const r=await db.from("site_settings").upsert(p).select().single();if(r.error){msg("#settings-message",r.error.message,true);fail(r.error);return}cache.settings=r.data;renderSettings();msg("#settings-message","Settings saved. Public pages will use the updated values.");say("Settings saved.");
}
function navigate(view){
 $$(".admin-view").forEach(x=>x.classList.toggle("is-visible",x.id==="view-"+view));$$(".admin-nav [data-view]").forEach(x=>x.classList.toggle("is-active",x.dataset.view===view));
 $("#view-title").textContent=({overview:"Overview",players:"Roster",matches:"Matches",news:"News",applications:"Applications",settings:"Settings"})[view]||"Overview";
}
$("#login-form").addEventListener("submit",async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector("button");b.disabled=true;b.textContent="VERIFYING...";msg("#login-message","");
 const r=await db.auth.signInWithPassword({email:f.elements.email.value.trim(),password:f.elements.password.value});b.disabled=false;b.innerHTML='SIGN IN <span>↗</span>';
 if(r.error){msg("#login-message",r.error.message,true);return}await authorised(r.data.session);
});
$("#sign-out").addEventListener("click",async()=>{await db.auth.signOut();gate("login");say("Signed out.")});
$("#record-form").addEventListener("submit",saveRecord);$("#application-form").addEventListener("submit",saveApplication);$("#settings-form").addEventListener("submit",saveSettings);
$("#application-filter").addEventListener("change",renderApplications);
$$("[data-dialog-close]").forEach(x=>x.addEventListener("click",()=>$("#record-dialog").close()));
$$("[data-application-close]").forEach(x=>x.addEventListener("click",()=>$("#application-dialog").close()));
$("#recruitment-open").addEventListener("change",e=>{const s=$("#recruitment-state");s.textContent=e.target.checked?"OPEN":"CLOSED";s.classList.toggle("is-open",e.target.checked)});
document.addEventListener("click",e=>{
 const nav=e.target.closest("[data-view]");if(nav){navigate(nav.dataset.view);return}
 const jump=e.target.closest("[data-jump]");if(jump){navigate(jump.dataset.jump);return}
 const create=e.target.closest("[data-new]");if(create){openRecord(create.dataset.new,null);return}
 const edit=e.target.closest("[data-edit]");if(edit){const rows=edit.dataset.edit==="player"?cache.players:edit.dataset.edit==="match"?cache.matches:cache.news;openRecord(edit.dataset.edit,rows.find(x=>x.id===edit.dataset.id));return}
 const del=e.target.closest("[data-delete]");if(del){removeRecord(del.dataset.delete,del.dataset.id);return}
 const app=e.target.closest("[data-application]");if(app)openApplication(app.dataset.application);
});
init();
})();