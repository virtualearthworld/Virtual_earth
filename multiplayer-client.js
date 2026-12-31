(()=>{"use strict";
const cfg=window.VIRTUAL_EARTH_MULTIPLAYER_CONFIG||{};
const configured=cfg.enabled&&/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(cfg.supabaseUrl||"")&&cfg.supabaseAnonKey&&cfg.supabaseAnonKey!=="YOUR_SUPABASE_ANON_PUBLIC_KEY";
const style=`
#ve-mp{position:fixed;right:14px;bottom:14px;z-index:99999;width:min(340px,calc(100vw - 28px));font:14px/1.45 system-ui,sans-serif;color:#eef5ff}
#ve-mp details{background:#102238;border:1px solid #4b7180;border-radius:14px;box-shadow:0 12px 40px #0008;overflow:hidden}
#ve-mp summary{cursor:pointer;padding:11px 14px;font-weight:800;color:#8be0bd;list-style:none}
#ve-mp summary::-webkit-details-marker{display:none}
#ve-mp .body{padding:0 14px 14px}
#ve-mp input{display:block;width:100%;box-sizing:border-box;margin:7px 0;padding:10px;border-radius:8px;border:1px solid #496276;background:#091827;color:#fff}
#ve-mp button{border:0;border-radius:8px;padding:9px 12px;margin:4px 4px 4px 0;background:#8be0bd;color:#09251d;font-weight:800;cursor:pointer}
#ve-mp button.alt{background:#29475e;color:#eef5ff}
#ve-mp .muted{color:#b4c2c2;font-size:12px}
#ve-mp .status{min-height:20px;color:#f2c879;font-size:12px}
#ve-mp .players{max-height:115px;overflow:auto;padding-left:18px}
`;
const styleEl=document.createElement("style");styleEl.textContent=style;document.head.appendChild(styleEl);
const root=document.createElement("div");root.id="ve-mp";root.innerHTML=`<details><summary>🌐 Shared World · <span id="ve-mp-state">Checking…</span></summary><div class="body"><div id="ve-mp-content"></div><div class="status" id="ve-mp-status" aria-live="polite"></div></div></details>`;document.body.appendChild(root);
const $=id=>document.getElementById("ve-mp-"+id),say=s=>{$("status").textContent=s};
if(!configured){$("state").textContent="Setup required";$("content").innerHTML='<p class="muted">Multiplayer files are installed. Connect a Supabase project to enable player accounts, cloud saves and the shared player directory.</p><p class="muted">Setup guide: <a href="MULTIPLAYER-SETUP.md" target="_blank" rel="noopener">open setup instructions</a>.</p>';return;}
const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";script.onload=boot;script.onerror=()=>say("Could not load the multiplayer service library. Check your connection.");document.head.appendChild(script);
function boot(){
 const sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const saveKeys=/^(virtualEarth|veVirtualEarth|veIndustryOffice:|veRestaurantOrdersV1|veBusinessAvailabilityV1|veVirtualEarthReputationV1|veVirtualEarthProjectTimersV1|veVirtualEarthAlertsV1|veBusinessPromotionsV1|veBrowserAlertsEnabled)/;
const isGameSaveKey=k=>typeof k==="string"&&saveKeys.test(k)&&!k.endsWith("__ve_cloud_saved_at");
 let user=null,saveTimer=0,presenceTimer=0,channel=null;
 const displayName=u=>(u.user_metadata&&u.user_metadata.display_name)||((u.email||"player").split("@")[0]);
 const safePage=()=>location.pathname.split("/").pop()||"world";
 function authUI(){
  $("state").textContent=user?"Online":"Sign in";
  $("content").innerHTML=user?
   '<p>Signed in as <strong>'+escapeHtml(displayName(user))+'</strong></p><p class="muted">Your private game saves are backed up to your account. Public business and player presence can be seen by other players.</p><a href="multiplayer-world.html" style="color:#8be0bd;display:inline-block;margin:6px 0">Explore shared world directory</a><br><button id="ve-mp-sync">Sync my progress</button><button class="alt" id="ve-mp-out">Sign out</button><div id="ve-mp-count" class="muted"></div><p class="muted">Other players online: <strong id="ve-mp-online">0</strong></p><ul class="players" id="ve-mp-players"></ul>' :
   '<p class="muted">Create an account or sign in to save your Virtual Earth progress across devices and enter the shared world.</p><input id="ve-mp-name" autocomplete="nickname" placeholder="Player name (for new account)"><input id="ve-mp-email" type="email" autocomplete="email" placeholder="Email"><input id="ve-mp-password" type="password" autocomplete="current-password" placeholder="Password (at least 6 characters)"><button id="ve-mp-signup">Create account</button><button class="alt" id="ve-mp-login">Sign in</button>';
  if(!user){$("ve-mp-signup").onclick=signup;$("ve-mp-login").onclick=login;}
  else{$("ve-mp-sync").onclick=()=>syncAll(true);$("ve-mp-out").onclick=async()=>{await sb.auth.signOut();};}
 }
 function escapeHtml(s){return String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 async function signup(){const email=$("ve-mp-email").value.trim(),password=$("ve-mp-password").value,name=$("ve-mp-name").value.trim()||"Player";if(!email||password.length<6){say("Enter an email and password with at least 6 characters.");return;}say("Creating account…");const {error}=await sb.auth.signUp({email,password,options:{data:{display_name:name}}});say(error?error.message:"Account request sent. If email confirmation is enabled, verify your email, then sign in.");}
 async function login(){const email=$("ve-mp-email").value.trim(),password=$("ve-mp-password").value;if(!email||!password){say("Enter your email and password.");return;}say("Signing in…");const {error}=await sb.auth.signInWithPassword({email,password});if(error)say(error.message);}
 async function upsertProfile(){const {error}=await sb.from("player_profiles").upsert({user_id:user.id,display_name:displayName(user),updated_at:new Date().toISOString()},{onConflict:"user_id"});if(error)throw error;}
 async function syncAll(show){
  if(!user)return;let pushed=0,pulled=0;
  const {data:cloud,error}=await sb.from("player_saves").select("save_key,save_value,updated_at");if(error){say(error.message);return;}
  const cloudMap=new Map((cloud||[]).map(x=>[x.save_key,x]));
  const localKeys=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&isGameSaveKey(k)){localKeys.push(k);}}
  for(const key of localKeys){const localValue=localStorage.getItem(key);if(localValue===null)continue;let parsed;try{parsed=JSON.parse(localValue)}catch{continue;}const remote=cloudMap.get(key);const localStamp=Number(localStorage.getItem(key+"__ve_cloud_saved_at"))||0;const remoteStamp=remote?Date.parse(remote.updated_at)||0:0;
   if(remote&&remoteStamp>localStamp){localStorage.setItem(key,JSON.stringify(remote.save_value));localStorage.setItem(key+"__ve_cloud_saved_at",String(remoteStamp));pulled++;}
   else{const {error:e}=await sb.from("player_saves").upsert({user_id:user.id,save_key:key,save_value:parsed,updated_at:new Date().toISOString()},{onConflict:"user_id,save_key"});if(!e){localStorage.setItem(key+"__ve_cloud_saved_at",String(Date.now()));pushed++;}else{say(e.message);return;}}
  }
  // Restore cloud-only saves, including progress from a different device.
  for(const [key,remote] of cloudMap){if(!localKeys.includes(key)){localStorage.setItem(key,JSON.stringify(remote.save_value));localStorage.setItem(key+"__ve_cloud_saved_at",String(Date.parse(remote.updated_at)||Date.now()));pulled++;}}
  await publishBusinesses();if(show)say("Cloud sync complete · "+pushed+" uploaded · "+pulled+" restored.");
  const count=$("count");if(count)count.textContent="Cloud save keys: "+(localKeys.length+pulled);
 }
 async function saveKey(key){if(!user||!isGameSaveKey(key))return;let value;try{value=JSON.parse(localStorage.getItem(key)||"null")}catch{return;}if(value===null)return;const {error}=await sb.from("player_saves").upsert({user_id:user.id,save_key:key,save_value:value,updated_at:new Date().toISOString()},{onConflict:"user_id,save_key"});if(error)say("Cloud save: "+error.message);else if(key==="virtualEarthBusinessAccountsV1")await publishBusinesses();}
 function scheduleSave(key){clearTimeout(saveTimer);saveTimer=setTimeout(()=>saveKey(key),900);}
 async function publishBusinesses(){
  const raw=localStorage.getItem("virtualEarthBusinessAccountsV1");if(!raw)return;let parsed;try{parsed=JSON.parse(raw)}catch{return;}const accounts=parsed.accounts||{};
  for(const [id,account] of Object.entries(accounts)){const name=(id.split(":").pop()||"Business").slice(0,90);const {error}=await sb.from("world_businesses").upsert({owner_id:user.id,business_id:id,business_name:name,category:categoryFor(name),public_data:{level:Number(account.level)||1,employees:Array.isArray(account.employees)?account.employees.length:0,open:true},updated_at:new Date().toISOString()},{onConflict:"owner_id,business_id"});if(error){say("Business directory: "+error.message);return;}}
 }
 function categoryFor(n){return /restaurant|food|cafe/i.test(n)?"Food & Hospitality":/farm|agri/i.test(n)?"Agriculture":/taxi|transport|truck/i.test(n)?"Transportation":/construction|property/i.test(n)?"Construction":n.split(" ")[0]||"Other";}
 async function presence(){if(!user)return;const {error}=await sb.from("world_presence").upsert({user_id:user.id,display_name:displayName(user),current_page:safePage(),last_seen:new Date().toISOString()},{onConflict:"user_id"});if(error)say("Presence: "+error.message);}
 async function loadPlayers(){const {data,error}=await sb.from("world_presence").select("user_id,display_name,current_page,last_seen").gte("last_seen",new Date(Date.now()-120000).toISOString()).order("last_seen",{ascending:false}).limit(30);if(error)return;const others=(data||[]).filter(p=>p.user_id!==user.id);$("online").textContent=String(others.length);$("players").innerHTML=others.map(p=>'<li>'+escapeHtml(p.display_name)+' <span class="muted">· '+escapeHtml(p.current_page)+'</span></li>').join("")||'<li class="muted">No other players online yet.</li>';}
 function startLive(){if(channel)sb.removeChannel(channel);channel=sb.channel("ve-world-live").on("postgres_changes",{event:"*",schema:"public",table:"world_presence"},()=>loadPlayers()).on("postgres_changes",{event:"*",schema:"public",table:"world_businesses"},()=>{}).on("postgres_changes",{event:"*",schema:"public",table:"player_saves",filter:"user_id=eq."+user.id},()=>syncAll(false)).subscribe();presence();loadPlayers();clearInterval(presenceTimer);presenceTimer=setInterval(()=>{presence();loadPlayers();},30000);}
 sb.auth.onAuthStateChange((_event,session)=>{user=session?.user||null;authUI();if(user){Promise.resolve().then(async()=>{await upsertProfile();await syncAll(false);startLive();}).catch(e=>say(e.message||"Multiplayer setup error."));}else{if(channel)sb.removeChannel(channel);clearInterval(presenceTimer);}});
 const originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(this===localStorage&&isGameSaveKey(key))originalSet.call(this,key+"__ve_cloud_saved_at",String(Date.now()));originalSet.call(this,key,value);if(this===localStorage&&isGameSaveKey(key))scheduleSave(key);};
 window.addEventListener("storage",e=>{if(e.key&&isGameSaveKey(e.key)&&user)scheduleSave(e.key);});
 window.addEventListener("beforeunload",()=>{if(user)presence();});
}
})();