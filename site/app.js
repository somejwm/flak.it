"use strict";
const paths = {
  home:'<path d="m3 10 9-7 9 7v10H15v-6H9v6H3z"/>',
  about:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>',
  trending:'<path d="m2 17 6-7 5 4 8-10m-6 0h6v6"/>',
  live:'<circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><path d="M7.7 7.8a6 6 0 0 0 0 8.4m8.6-8.4a6 6 0 0 1 0 8.4M4.8 4.8a10 10 0 0 0 0 14.4m14.4-14.4a10 10 0 0 1 0 14.4"/>',
  shorts:'<path d="m13 2-9 12h6l-1 8 11-14h-7l2-6z" fill="currentColor" stroke="none"/>',
  following:'<path d="M6 3h12M4 6h16"/><rect x="2" y="9" width="20" height="13" rx="2"/><path d="m10 13 4 2.5-4 2.5z" fill="currentColor" stroke="none"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',
  history:'<path d="M3 10a9 9 0 1 1 1.7 7.4M2 5v5h5m5-3v6l3 2"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
  upload:'<path d="M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5"/>',
  bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  play:'<path d="m5 2 16 10L5 22z" fill="currentColor" stroke="none"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  more:'<g stroke="none" fill="currentColor"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></g>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  radio:'<path d="m12 12-4 9h8zM8 6a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 3a10 10 0 0 0 0 14M19 3a10 10 0 0 1 0 14"/><circle cx="12" cy="9" r="1.5"/>',
  flask:'<path d="M9 3h6m-5 0v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7 15h10"/>',
  wave:'<path d="M2 13h3l2-7 4 13 3-15 3 12 2-5h3"/>',
  aperture:'<circle cx="12" cy="12" r="9"/><path d="m9 4 5 8m6-6-6 9m7 1H10m4 5-5-9m-6 6 6-10M3 8h11"/>',
  chip:'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  disc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><path d="M6 12a6 6 0 0 1 6-6"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M15 9.2c-.6-.9-1.7-1.4-3-1.4-1.8 0-3 .9-3 2.1 0 2.9 6 1.4 6 4.3 0 1.2-1.3 2.1-3 2.1-1.4 0-2.6-.6-3.1-1.5M12 6v1.8m0 8.4V18"/>',
  signin:'<path d="M14 4h5a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-5M10 16l4-4-4-4m4 4H3"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  flame:'<path d="M13 2c1 6-5 7-5 11-2-1-2-3-2-4-4 6-2 13 6 13 7 0 11-7 6-13 0 3-1 4-2 4 1-4 0-8-3-11z"/><path d="M13 15c0 3-3 3-3 6"/>'
};
function icon(name){return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24">'+(paths[name]||"")+'</svg>'}
const $ = selector => document.querySelector(selector);
const escapeMap = {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};
const esc = value => String(value??"").replace(/[&<>"']/g, c => escapeMap[c]);
const main = $("#main"), dialog = $("#dialog"), search = $("#search-input");
const siteTitle = document.title;
const features = [
  {id:"frequency", lines:["Off the","Frequency."]},
  {id:"peptide", lines:["The peptide","files."]},
  {id:"signal", lines:["Signal","loss."]}
];
const topics = ["For you","Peptides","Documentaries","Underground tech","Field reports","Culture","Science"];
const navGroups = [[["home","home","Discover"],["trending","trending","Trending"],["live","live","Live streams"],["shorts","shorts","Shorts"],["about","about","About FLAK"]],[["following","following","Following"],["saved","bookmark","Watch later"],["history","history","History"]],[["creators","coin","Get paid"],["login","signin","Creator dashboard","/dashboard"]]];
function readList(key, fallback=[]){try{const v=JSON.parse(localStorage.getItem("flak-"+key));return Array.isArray(v)?v:fallback}catch{return fallback}}
const state = {saved:readList("saved"),history:readList("history"),following:readList("following",["dead","lab","signal"]),uploads:[],feature:0,base:"#home",screen:"home",param:""};
function persist(key){try{localStorage.setItem("flak-"+key,JSON.stringify(state[key]))}catch{}if(SYNCED.includes(key))scheduleSync()}
const allVideos = () => [...state.uploads,...catalog];
const findVideo = id => allVideos().find(v=>v.id===id);
const poster = v => v.local ? v.posterUrl : "assets/"+v.image+".webp";
const avatar = key => '<span class="avatar '+channels[key].color+'">'+icon(channels[key].icon)+'</span>';
const browseLink=(key,value)=>"#"+key+(value?"/"+encodeURIComponent(value):"");
let toastTimer, dialogId=null, uploadDb;
function notify(message){clearTimeout(toastTimer);$("#toast").textContent=message;$("#toast").classList.add("on");toastTimer=setTimeout(()=>$("#toast").classList.remove("on"),1700)}
function navLink(entry){const [id,symbol,label,href]=entry;return '<a class="nav-item '+(state.screen===id?"current":"")+'" '+(state.screen===id?'aria-current="page"':'')+' href="'+(href||"#"+id)+'" aria-label="'+label+'" title="'+label+'">'+icon(symbol)+'<span>'+label+'</span>'+(id==="live"?'<i class="nav-pip"></i>':'')+'</a>'}
function renderNav(){
  $("#navigation").innerHTML=navGroups.map((group,i)=>'<div class="side-group"><h2 class="nav-label">'+["Explore","Library","Creators"][i]+'</h2>'+group.map(navLink).join("")+'</div>').join("")+
  (state.following.length?'<div class="side-group"><h2 class="nav-label">Your channels</h2>'+state.following.filter(k=>channels[k]).map(k=>'<a class="nav-item channel-nav '+(state.screen==="channel"&&state.param===k?"current":"")+'" href="#channel/'+k+'" title="'+channels[k].name+'" aria-label="'+channels[k].name+'">'+avatar(k)+'<span>'+channels[k].name+'</span></a>').join("")+'</div>':"");
}
function savedButton(v,compact=false){const saved=state.saved.includes(v.id);return '<button data-action="save" data-id="'+v.id+'" aria-label="'+(saved?"Remove from":"Add to")+' Watch later" aria-pressed="'+saved+'" class="'+(compact?"hero-save":"secondary")+'">'+icon(saved?"check":"bookmark")+(compact?"":saved?"Saved":"Watch later")+'</button>'}
function hero(){const f=features[state.feature],v=findVideo(f.id);return '<section class="hero" aria-label="Featured broadcast"><img class="hero-pic" src="'+poster(v)+'" alt=""><div class="hero-shade"></div><div class="hero-scan"></div><div class="hero-copy"><p class="eyebrow">'+icon("live")+' Featured broadcast</p><h1><span>'+f.lines[0]+'</span><span>'+f.lines[1]+'</span></h1><p class="hero-desc">'+esc(v.desc)+'</p><div class="hero-actions"><a class="primary" href="#watch/'+v.id+'">'+icon("play")+'Watch now</a>'+savedButton(v,true)+'</div></div><span class="hero-counter"><em>0'+(state.feature+1)+'</em> / 03</span><div class="hero-nav" aria-label="Choose a feature">'+features.map((s,i)=>'<button data-action="feature" data-index="'+i+'" class="'+(i===state.feature?"selected":"")+'" aria-label="Feature '+(i+1)+', '+findVideo(s.id).title+'" aria-pressed="'+(i===state.feature)+'"></button>').join("")+'</div></section>'}
function chips(current){return '<div class="chip-row" aria-label="Topics">'+topics.map(t=>'<a class="chip '+(current===t?"active":"")+'" '+(current===t?'aria-current="true"':'')+' href="'+(t==="For you"?"#home":browseLink("topic",t))+'">'+t+'</a>').join("")+'</div>'}
function card(v){
  const art=v.label?'<span aria-hidden="true" class="art-text '+v.style+'">'+v.label.map(s=>'<span>'+s+'</span>').join("")+'</span>':"";
  const img=poster(v),channel=channels[v.channel];
  const meta=v.live?"Live layout preview":v.local?"Local upload":esc(v.views)+' views'+(v.age?'<span class="dotsep">·</span>'+v.age:"");
  return '<article class="card"><a href="#watch/'+v.id+'" class="thumbnail" aria-label="Watch '+esc(v.title)+'">'+(img?'<img class="thumb-img" loading="lazy" src="'+esc(img)+'" alt="">':'')+art+'<span class="'+(v.live?"live-badge":"duration")+'">'+(v.live?"LIVE DEMO":esc(v.duration))+'</span></a><div class="card-details">'+avatar(v.channel)+'<div><h3><a href="#watch/'+v.id+'">'+esc(v.title)+'</a></h3><div class="card-meta"><a class="channel-link" href="#channel/'+v.channel+'">'+channel.name+'</a>'+meta+'</div></div><button class="card-more" data-action="options" data-id="'+v.id+'" aria-label="Options for '+esc(v.title)+'">'+icon("more")+'</button></div></article>'
}
function creatorBand(){return '<aside class="creator-band" aria-label="For creators"><span class="creator-band-icon">'+icon("coin")+'</span><div><strong>Your post gets the views. Your page gets paid.</strong><span>Sell deals and memberships from one link at flak.it/<i>you</i>.</span></div><a class="primary" href="#creators">Get your page <span aria-hidden="true">→</span></a></aside>'}
function shortCard(v){return '<a class="short-item" href="#watch/'+v.id+'"><img loading="lazy" src="'+poster(v)+'" alt=""><span class="short-time">'+v.duration+'</span><span class="short-info">'+esc(v.title)+'<small>'+v.views+' views</small></span></a>'}
function grid(list,cls=""){return '<div class="video-grid '+cls+'">'+list.map(card).join("")+'</div>'}
function shorts(list){return '<div class="short-grid">'+list.map(shortCard).join("")+'</div>'}
function sectionHead(label,symbol,href){return '<div class="section-head"><h2>'+icon(symbol)+label+'</h2><a class="see-all" href="'+href+'" aria-label="View all '+label+'">View all</a></div>'}
function empty(message){return '<div class="empty"><p>'+esc(message)+'</p><a class="secondary" href="#home">Browse videos</a></div>'}
function followButton(k){const f=state.following.includes(k);return '<button class="secondary" data-action="follow" data-channel="'+k+'" aria-pressed="'+f+'">'+(f?"Following":"Follow channel")+'</button>'}
function renderPage(){
  const {screen,param}=state,all=allVideos(),long=catalog.filter(v=>!v.short&&!v.live),clips=catalog.filter(v=>v.short);
  renderNav();
  if(screen==="about"||screen==="creators"){
    main.replaceChildren($("#"+screen+"-page").content.cloneNode(true));
    return;
  }
  if(screen==="home"||screen==="topic"){
    const active=screen==="home"?"For you":param;
    const filtered=all.filter(v=>v.tag===param);
    main.innerHTML=hero()+chips(active)+(screen==="home"?'<section>'+sectionHead("Trending now","trending","#trending")+grid(long.slice(1,4),"home-trends")+'</section>'+creatorBand()+'<section class="short-section">'+sectionHead("Shorts","shorts","#shorts")+shorts(clips)+'</section>':'<section><div class="section-head"><h2>'+esc(param)+'</h2></div>'+grid(filtered)+'</section>');
    return;
  }
  let title="",sub="",list=[],fallback="",extra="";
  if(screen==="trending"){title="Trending now";list=[...long.slice(1),long[0]]}
  else if(screen==="shorts"){title="Shorts";list=clips}
  else if(screen==="live"){title="Live streams";sub="Explore a sample live broadcast.";list=all.filter(v=>v.live)}
  else if(screen==="saved"){title="Watch later";list=state.saved.map(findVideo).filter(Boolean);fallback="Save a video to watch it later."}
  else if(screen==="history"){title="Watch history";list=state.history.map(findVideo).filter(Boolean);fallback="The videos you open will appear here."}
  else if(screen==="following"){title="Following";list=all.filter(v=>state.following.includes(v.channel));fallback="Follow a channel to see its videos here."}
  else if(screen==="channel"&&channels[param]){title=channels[param].name;list=all.filter(v=>v.channel===param);extra=param==="you"?"":followButton(param);sub=list.length+" "+(list.length===1?"video":"videos")}
  else if(screen==="uploads"){title="Your uploads";list=state.uploads;fallback="Videos you add on this device will appear here.";extra='<button class="primary" data-action="upload">Add a video</button>'}
  else if(screen==="search"){title="Search results";sub='Results for “'+param+'”';const q=param.toLowerCase().trim().split(/\s+/);list=all.filter(v=>{const haystack=[v.title,channels[v.channel].name,v.tag,v.desc||"",v.label?.join(" ")||""].join(" ").toLowerCase();return q.every(t=>haystack.includes(t))});fallback="No videos matched your search. Try a topic or channel name."}
  else {title="Page unavailable";fallback="This page could not be found."}
  main.innerHTML='<div class="page-top"><div><h1 class="page-heading">'+esc(title)+'</h1>'+(sub?'<p class="page-sub">'+esc(sub)+'</p>':'')+'</div>'+extra+'</div>'+(list.length?(screen==="shorts"?'<div class="shorts-page">'+shorts(list)+'</div>':grid(list)):empty(fallback));
}
function showDialog(body,label=""){
  $("#dialog-content").innerHTML='<div class="dialog-bar"><span>'+esc(label)+'</span><button class="icon-button" data-action="close" aria-label="Close dialog">'+icon("close")+'</button></div>'+body;
  if(!dialog.open)dialog.showModal();
}
function dismiss(){
  if(dialog.open)dialog.close();
  $("#dialog-content").replaceChildren();
  dialogId=null;
}
function closeDialog(){if(location.hash.startsWith("#watch/"))history.replaceState(null,"",state.base);dismiss();renderPage();restoreFocus()}
let lastFocus;
function restoreFocus(){if(lastFocus){const target=[...document.querySelectorAll("a,button")].find(e=>e.getAttribute("href")===lastFocus&&e.offsetWidth);target?.focus({preventScroll:true});lastFocus=null}}
function openWatch(v){
  if(!v){showDialog('<div class="dialog-body"><h2 id="dialog-title">Video unavailable</h2><p>This video is unavailable on this device.</p></div>');return}
  if(dialogId===v.id&&dialog.open)return;
  dialogId=v.id;state.history=[v.id,...state.history.filter(k=>k!==v.id)].slice(0,100);persist("history");
  const preview=v.local?v.src:"assets/"+(v.short?"short-":"")+v.image+".mp4";
  const series=catalog.filter(s=>s.short),i=series.findIndex(s=>s.id===v.id);
  const step=v.short?'<a class="secondary" href="#watch/'+series[(i+series.length-1)%series.length].id+'">Previous short</a><a class="secondary" href="#watch/'+series[(i+1)%series.length].id+'">Next short</a>':"";
  showDialog('<video class="player '+(v.short?"vertical-player":"")+'" controls autoplay playsinline preload="metadata" '+(poster(v)?'poster="'+esc(poster(v))+'"':'')+' src="'+esc(preview)+'"></video><div class="dialog-body"><h2 id="dialog-title">'+esc(v.title)+'</h2><div class="dialog-info">'+avatar(v.channel)+'<a href="#channel/'+v.channel+'">'+channels[v.channel].name+'</a>'+(v.channel==="you"?"":followButton(v.channel))+'</div>'+(v.desc?'<p>'+esc(v.desc)+'</p>':'')+'<div class="dialog-actions">'+savedButton(v)+step+'</div></div>',v.local?"Your video":v.live?"Live broadcast concept · 10-second preview":"FLAK.it screening room · 10-second visual preview");
  const video=$(".player");video.addEventListener("error",()=>{if(video.isConnected)video.insertAdjacentHTML("afterend",'<p class="player-error">This browser could not play the video.</p>')},{once:true});
}
function route(){
  const hash=location.hash||"#home";
  const raw=hash.slice(1).split("/"),screen=raw.shift()||"home";
  document.title=screen==="about"?"About FLAK.it — Who gets to be heard?":screen==="creators"?"For creators — FLAK.it":siteTitle;
  let param="";try{param=decodeURIComponent(raw.join("/"))}catch{}
  hideProfile();document.body.classList.remove("nav-open");
  if(screen==="watch"){if(!main.children.length)renderPage();openWatch(findVideo(param));return}
  dismiss();state.screen=screen;state.param=param;state.base=hash;search.value=screen==="search"?param:"";renderPage();window.scrollTo({top:0,behavior:"instant"});
}
// Free FLAK.it account: the Node app at /api/me says who is signed in. Lists sync to the account.
const SYNCED=["saved","history","following"];
let account={signedIn:false},syncTimer=null;
function renderAccount(){
  const btn=$(".profile-button"),signin=$("#signin-link"),u=account.user;
  signin.hidden=account.signedIn;
  btn.innerHTML=u?(u.avatarUrl?'<img src="'+esc(u.avatarUrl)+'" alt="">':esc(u.name.slice(0,1).toUpperCase())):icon("user");
  btn.classList.toggle("guest",!u);btn.setAttribute("aria-label",u?"Open profile menu for "+u.name:"Open profile menu");
  const lists='<a href="#saved">Watch later</a><a href="#history">Watch history</a><a href="#following">Following</a><a href="#uploads">Your uploads</a>';
  $("#profile-menu").innerHTML=u
    ?'<strong>'+esc(u.name)+'</strong><span>'+esc(u.email)+'</span><hr><a href="/account">Your account</a>'+lists+(account.creator?'<a href="/dashboard">Creator dashboard</a>':'<a href="#creators">Start a creator page</a>')+'<hr><form method="post" action="/api/auth/logout"><button type="submit">Sign out</button></form>'
    :'<strong>Guest</strong><span>Lists are saved on this device</span><a class="primary menu-signin" href="/login?next=/">Sign in</a><span class="menu-note">Free account. Keeps your lists on every device.</span><hr>'+lists;
}
async function loadAccount(){
  renderAccount();
  try{const r=await fetch("/api/me",{credentials:"same-origin",cache:"no-store"});if(!r.ok)return;account=await r.json()}catch{return}
  renderAccount();
  if(account.signedIn)await pullLists();
}
async function pullLists(){
  try{
    const r=await fetch("/api/me/lists",{credentials:"same-origin",cache:"no-store"});if(!r.ok)return;
    const remote=await r.json();let changed=false;
    for(const k of SYNCED){const merged=[...new Set([...state[k],...(remote[k]||[])])].slice(0,k==="history"?100:200);if(merged.join()!==(remote[k]||[]).join())changed=true;if(merged.join()!==state[k].join()){state[k]=merged;try{localStorage.setItem("flak-"+k,JSON.stringify(merged))}catch{}}}
    if(changed)pushLists();
    if(!dialog.open)renderPage();else renderNav();
  }catch{}
}
function scheduleSync(){if(!account.signedIn)return;clearTimeout(syncTimer);syncTimer=setTimeout(pushLists,800)}
function pushLists(){
  const body={};for(const k of SYNCED)body[k]=state[k];
  fetch("/api/me/lists",{method:"PUT",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),keepalive:true}).catch(()=>{});
}
function hideProfile(){$("#profile-menu").hidden=true;$(".profile-button").setAttribute("aria-expanded","false")}
function changeSaved(id,button){
  const removing=state.saved.includes(id);state.saved=removing?state.saved.filter(k=>k!==id):[id,...state.saved];persist("saved");notify(removing?"Removed from Watch later":"Saved to Watch later");
  if(dialogId&&dialog.open){const box=button.parentElement;button.outerHTML=savedButton(findVideo(id));box.querySelector("button")?.focus({preventScroll:true})}
  else if(dialog.open){dismiss();renderPage()}
  else{renderPage();main.querySelector('[data-action="save"][data-id="'+id+'"]')?.focus({preventScroll:true})}
}
function options(v){showDialog('<div class="dialog-body"><h2 id="dialog-title">'+esc(v.title)+'</h2><div class="options-list">'+savedButton(v)+'<a href="#channel/'+v.channel+'">'+icon("user")+'View channel</a></div></div>',"Video options")}
function uploadForm(){
  showDialog('<div class="dialog-body"><h2 id="dialog-title">Upload a video</h2><p>Add a video to your local FLAK.it profile. It stays in this browser.</p><form class="upload-form" id="upload-form"><label>Video file<input name="file" type="file" accept="video/*" required></label><label>Video title<input name="title" maxlength="140" placeholder="Give your video a title" required></label><span class="hint" id="upload-status" role="status"></span><button class="primary" type="submit">Add video</button></form></div>',"Your uploads");
  $("#upload-form").elements.file.addEventListener("change",e=>{const f=e.target.files[0];const title=$("#upload-form").elements.title;if(f&&!title.value)title.value=f.name.replace(/\.[^.]+$/,"").slice(0,140)});
}
function database(){
  if(!uploadDb)uploadDb=new Promise((resolve,reject)=>{const request=indexedDB.open("flak-video",1);request.onupgradeneeded=()=>request.result.createObjectStore("uploads",{keyPath:"id"});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
  return uploadDb;
}
function localRecord(record){return {...record,channel:"you",local:true,src:URL.createObjectURL(record.file),posterUrl:record.poster||"",tag:"Uploads"}}
async function restoreUploads(){try{const db=await database();const rows=await new Promise((resolve,reject)=>{const r=db.transaction("uploads").objectStore("uploads").getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});state.uploads=rows.sort((a,b)=>b.added-a.added).map(localRecord)}catch{}}
async function inspectVideo(file){
  const el=document.createElement("video"),url=URL.createObjectURL(file);el.muted=true;el.preload="auto";el.playsInline=true;
  try{return await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error("Video preview timed out.")),14000);
    el.onerror=()=>{clearTimeout(timer);reject(new Error("This video format cannot play in this browser."))};
    el.onloadeddata=()=>{clearTimeout(timer);const total=Math.floor(el.duration);let poster="";try{const canvas=document.createElement("canvas");canvas.width=360;canvas.height=Math.round(360*el.videoHeight/el.videoWidth);canvas.getContext("2d").drawImage(el,0,0,canvas.width,canvas.height);poster=canvas.toDataURL("image/jpeg",0.7)}catch{}resolve({poster,duration:Number.isFinite(total)?Math.floor(total/60)+":"+String(total%60).padStart(2,"0"):"Video"})};el.src=url;
  })}finally{el.removeAttribute("src");el.load();URL.revokeObjectURL(url)}
}
async function addUpload(form){
  const file=form.elements.file.files[0],title=form.elements.title.value.trim(),status=$("#upload-status"),button=form.querySelector("button");
  if(!file||!title){status.textContent="Choose a file and enter a title.";return}button.disabled=true;status.textContent="Preparing your video…";
  try{const metadata=await inspectVideo(file),db=await database();const row={id:"local-"+crypto.randomUUID(),title,file,added:Date.now(),...metadata};
    await new Promise((resolve,reject)=>{const tx=db.transaction("uploads","readwrite");tx.objectStore("uploads").add(row);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});
    state.uploads.unshift(localRecord(row));dismiss();location.hash="#uploads";renderPage();notify("Video added to your profile");
  }catch(e){status.textContent=e.name==="QuotaExceededError"?"This device has insufficient space for that video.":(e.message||"Could not save this video.");button.disabled=false}
}
document.addEventListener("click",e=>{
  const link=e.target.closest("a"),button=e.target.closest("[data-action]");
  if(link?.hash==="#main"){e.preventDefault();main.focus();return}
  if(link){if(link.hash.startsWith("#watch/"))lastFocus=link.getAttribute("href");if(link.hash===location.hash&&dialog.open&&!link.hash.startsWith("#watch/"))dismiss();hideProfile();document.body.classList.remove("nav-open")}
  if(!button){if(!e.target.closest("#profile-menu"))hideProfile();return}
  const action=button.dataset.action,id=button.dataset.id;
  if(action!=="profile")hideProfile();
  if(action==="menu"){document.body.classList.toggle("nav-open");$(".mobile-menu").setAttribute("aria-expanded",document.body.classList.contains("nav-open"))}
  if(action==="profile"){const p=$("#profile-menu");p.hidden=!p.hidden;button.setAttribute("aria-expanded",!p.hidden)}
  if(action==="feature"){state.feature=Number(button.dataset.index);const wrapper=$(".hero");wrapper.outerHTML=hero();main.querySelector('[data-index="'+state.feature+'"]').focus({preventScroll:true})}
  if(action==="save")changeSaved(id,button);
  if(action==="options")options(findVideo(id));
  if(action==="follow"){const k=button.dataset.channel,f=state.following.includes(k);state.following=f?state.following.filter(v=>v!==k):[...state.following,k];persist("following");button.textContent=f?"Follow channel":"Following";button.setAttribute("aria-pressed",!f);renderNav();notify(f?"Channel unfollowed":"Channel followed")}
  if(action==="close")closeDialog();
  if(action==="upload")uploadForm();
});
dialog.addEventListener("cancel",e=>{e.preventDefault();closeDialog()});
dialog.addEventListener("click",e=>{if(e.target===dialog)closeDialog()});
document.addEventListener("submit",e=>{if(e.target.id==="search-form"){e.preventDefault();const q=search.value.trim();if(q)location.hash=browseLink("search",q);else search.focus()}if(e.target.id==="upload-form"){e.preventDefault();addUpload(e.target)}});
document.addEventListener("keydown",e=>{if(e.key==="/"&&!dialog.open&&!["INPUT","TEXTAREA"].includes(document.activeElement.tagName)){e.preventDefault();search.focus()}if(e.key==="Escape"){hideProfile();document.body.classList.remove("nav-open")}});
$("#search-icon").innerHTML=icon("search");$(".mobile-menu").innerHTML=icon("menu");document.querySelectorAll("[data-icon]").forEach(el=>el.innerHTML=icon(el.dataset.icon));
window.addEventListener("hashchange",route);route();
loadAccount();
restoreUploads().then(()=>{if(state.uploads.length)route()});
