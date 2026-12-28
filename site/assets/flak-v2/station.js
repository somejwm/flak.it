'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const main=$('main'),panel=$('#panel'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
 globe:'<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5Q3 12 12 21.5Q21 12 12 2.5"/>',
 external:'<path d="M5 19 19 5M6 5h13v13"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 up:'<path d="M12 21V3M4 11l8-8 8 8"/>',
 search:'<circle cx="10.3" cy="10.3" r="7.1"/><path d="m16 16 5 5"/>',
 bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z"/>',
 upload:'<path d="M3 15v4q0 2 2 2h14q2 0 2-2v-4M12 16V3m-5 5 5-5 5 5"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 skull:'<path d="M8 16.5C4.5 15.7 3 13 3 10a9 8 0 0 1 18 0c0 3-1.5 5.7-5 6.5V21H8Z"/><path d="M10.7 21v-2.5M13.4 21v-2.5"/><g fill="currentColor" stroke="none"><circle cx="8.5" cy="10.5" r="2.35"/><circle cx="15.5" cy="10.5" r="2.35"/><path d="m12 13-1.6 3h3.2Z"/></g>',
 play:'<path fill="currentColor" stroke="none" d="M5 4.8Q5 2 7.5 3.4l13 7.1q2.4 1.5 0 3L7.5 20.6Q5 22 5 19.2Z"/>',
 radio:'<circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M7.8 7.7a6 6 0 0 0 0 8.6m8.4 0a6 6 0 0 0 0-8.6M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14"/>',
 eq:'<path d="M2 10v4m4-8v12m4-16v20m4-15v10m4-13v16m4-10v4"/>',
 back:'<path d="m15 5-7 7 7 7"/>',next:'<path d="m9 5 7 7-7 7"/>',arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',check:'<path d="m4 12 5 5L20 6"/>',
 download:'<path d="M4 18v3h16v-3M12 3v12m-5-5 5 5 5-5"/>',time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
 trend:'<path d="m2 17 7-7 4 4 9-9m-7 0h7v7"/>',
 share:'<path d="M12 3v12m-5-7 5-5 5 5M5 10H3v11h18V10h-2"/>'
};
const I=(n)=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[n]}</svg>`;
$$('[data-i]').forEach(e=>e.outerHTML=I(e.dataset.i));
const url=(k,id)=>`#${k}/${encodeURIComponent(id)}`, find=(id)=>catalog.find(x=>x.id===id);
const btn=(action,content,id='',cl='btn subtle',label='')=>`<button class="${cl}" data-do="${action}" data-id="${esc(id)}"${label?` title="${esc(label)}" aria-label="${esc(label)}"`:''}>${content}</button>`;
const time=n=>`${Math.floor(n/60)}:${String(Math.floor(n%60)).padStart(2,'0')}`;
const read=key=>{try{let a=JSON.parse(localStorage.getItem('flak-'+key)||'[]');return Array.isArray(a)?a.filter(s=>typeof s==='string'):[]}catch{return []}};
const state={saved:read('saved'),following:read('following'),history:read('history')};
let viewer = null, synced = false, pending = Promise.resolve();
const localOnly = id => id.startsWith('local-');
function persist(key) {
 const refs = state[key].slice(0, key === 'history' ? 100 : 200);
 state[key] = refs;
 // Keep private uploads on this device. Account lists come from the server on each visit.
 try {
  localStorage.setItem('flak-'+key, JSON.stringify(synced ? refs.filter(localOnly) : refs));
 } catch { toast('Storage is unavailable. Changes last for this visit.'); }
 if (!synced) return;
 const body = JSON.stringify({ [key]: refs.filter(id => !localOnly(id)) });
 pending = pending.then(async () => {
  const response = await fetch('/api/me/lists', {
   method: 'PUT', headers: {'Content-Type':'application/json'}, body, keepalive: true
  });
  if (!response.ok) throw Error('Save failed');
 }).catch(() => toast('Could not sync your library. Please try again.'));
}

async function loadViewer() {
 const session = await fetch('/api/me', {cache:'no-store'});
 if (!session.ok) return;
 const account = await session.json();
 if (!account.signedIn) return;
 viewer = account;
 const link = $('#account');
 link.href = account.creator ? '/dashboard' : '/account';
 link.textContent = account.creator ? 'Dashboard' : 'Account';
 if (route === 'creators' || route === 'home') refresh();

 const response = await fetch('/api/me/lists', {cache:'no-store'});
 if (!response.ok) return;
 const remote = await response.json();
 synced = true;
 for (const key of Object.keys(state)) {
  const guest = state[key];
  state[key] = [...new Set([...guest, ...remote[key]])].slice(0, key === 'history' ? 100 : 200);
  if (guest.some(id => !localOnly(id))) persist(key);
 }
 if (route !== 'watch') refresh();
}
let toastTimer;
function toast(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2800)}
const feed=window.FLAK_LOCAL, people=Object.fromEntries(feed.channels.map(c=>[c.id,c]));
const uploadMark='/assets/flak-v2/art/u-play.svg';
people.you={name:'Your uploads',id:'you',art:uploadMark,bio:'Videos stored in this browser.'};
let catalog=[...feed.items],uploads=[],feature=0,group='All',route='',key='',active=null,returnHash='#home',lastTrigger,activeUpload;
const ids=keys=>keys.map(find).filter(Boolean);
const downloads=feed.items.filter(v=>v.torrent);
const features=ids(['central-state','peppering','the-broods-leg-day']);
function saveButton(id,small=false){
 const on=state.saved.includes(id);
 const label=on?'Remove from Watch later':'Watch later';
 return btn('save',I(on?'check':'bookmark')+(small?'':on?'Saved':'Watch later'),id,small?'round':'btn glass',small?label+' · '+find(id).title:label)
}
function follow(id){return id==='you'?'':btn('follow',state.following.includes(id)?I('check')+'Following':I('plus')+'Follow',id,state.following.includes(id)?'btn subtle':'btn solid')}
const number=n=>String(n).padStart(2,'0');
function hero(){
 const v=features[feature];
 if(!v)return '';
 const heading={
  'central-state':'Central <em>State</em>',
  'peppering':'Peppering<em>.</em>',
  'the-broods-leg-day':'The Broods <em>Leg Day</em>'
 };
 return `<section class="hero id-${v.id}" aria-label="Featured films" aria-roledescription="carousel">
  <div class="scene"><img src="${v.poster}" fetchpriority="high" alt=""></div>
  <div class="heroText" aria-live="polite" aria-atomic="true">
   <div class="eyebrow"><span class="onAir"></span> Featured film <span class="divider"></span> ${time(v.seconds)}</div>
   <h1 aria-label="${esc(v.title)}">${heading[v.id]||esc(v.title)}</h1>
   <p>${esc(v.summary)}</p>
   <div class="actions"><a class="btn solid" href="${v.href}">${I('play')}Play film</a>${saveButton(v.id)}</div>
  </div>
  <div class="tune">
   <span class="counter">${number(feature+1)}<span class="scale" style="--index:${feature};--count:${features.length}"></span>${number(features.length)}</span>
   ${btn('prev',I('back'),'','round','Previous feature')}${btn('next',I('next'),'','round','Next feature')}
  </div>
 </section>`
}
function card(v){
 const c=people[v.channel];
 return `<article class="card">
  <a href="${v.href}" class="thumb" aria-label="Watch ${esc(v.title)}">
   <img loading="lazy" src="${esc(v.portrait||v.poster||uploadMark)}" alt="">
   <span class="dur">${esc(v.duration||time(v.seconds))}</span><span class="play">${I('play')}</span>
  </a>
  <div class="info">
   <h3><a href="${v.href}">${esc(v.title)}</a></h3>
   <a class="by" href="${url('channel',c.id)}">${esc(c.name)}</a>
   ${saveButton(v.id,true)}
  </div>
 </article>`
}
function grid(list){return list.length?`<div class="grid">${list.map(card).join('')}</div>`:''}
function films(){
 const list=feed.items.filter(v=>group==='All'||v.channel===group);
 const filters=[{id:'All',name:'All'},...feed.channels];
 const tag=route==='home'?'h2':'h1';
 return `<section class="films" aria-labelledby="filmsTitle">
  <div class="shelfTitle">
   <${tag} id="filmsTitle">Films <sup aria-live="polite">${number(list.length)}</sup></${tag}>
   <div class="types" role="group" aria-label="Filter films by channel">
    ${filters.map(c=>`<button data-do="type" data-id="${c.id}" aria-pressed="${c.id===group}">${esc(c.name)}</button>`).join('')}
   </div>
  </div>
  ${grid(list)}
 </section>`
}
function creators(){
 return `<section class="create">
  <div><div class="eyebrow">FLAK for creators</div><h2>Let it air. <em>Let it pay.</em></h2>
  <p>Give your audience one link for memberships and one-time offers.</p></div>
  <a class="btn solid" href="${viewer?.creator?'/dashboard':'/dashboard/setup'}">${viewer?.creator?'Creator dashboard':'Get your page'} ${I('arrow')}</a>
 </section>`
}
function channel(c){
 const count=feed.items.filter(v=>v.channel===c.id).length;
 return `<article class="profile">
  <a href="#channel/${c.id}"><img loading="lazy" src="${c.art}" alt="">
   <div><h3>${esc(c.name)}</h3><small>${count} films</small></div>
  </a>${follow(c.id)}
 </article>`
}
const profiles=()=>`<div class="profiles">${feed.channels.map(channel).join('')}</div>`;
function home(){
 return hero()+`<div class="content">${films()}
  <section class="channels"><h2>Channels</h2>${profiles()}</section>
  ${creators()}
 </div>`
}
function page(title,body,sub='',pre='FLAK.IT'){
 return `<div class="content page"><div class="eyebrow">${pre}</div><h1>${title}</h1>${sub?`<p class="intro">${sub}</p>`:''}${body}</div>`
}
function bay(){
 return page('Take a copy.',`<div class="bay">${downloads.map(x=>`<article><a href="${x.href}"><img src="${x.poster}" alt=""><div>${x.title}<small>${people[x.channel].name} · ${time(x.seconds)} · ${(x.bytes/1e6).toFixed(1)} MB</small></div></a><div class="actions"><a class="btn subtle" href="${x.src}" download>${I('download')} MP4</a><a class="btn solid" href="${x.torrent}" download>Torrent</a></div></article>`).join('')}</div><a class="more" href="https://ugly.media/bay/">Visit The UGLY Bay ↗</a>`,'Original releases shared by their creators. Grab the MP4 or open the torrent in your client. Seed availability varies.',I('skull')+' The UGLY Bay')
}
const blank=(msg)=>`<div class="blank">${msg} <a href="#films">Browse films ${I('arrow')}</a></div>`;
const normalize=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const matches=q=>catalog.filter(x=>normalize(q).split(' ').every(w=>normalize([x.title,x.topic,x.channel,people[x.channel].name,x.summary].join(' ')).includes(w)));
function libraryNav(){return `<nav class="libraryNav" aria-label="My library">${Object.entries({saved:'Watch later',following:'Following',history:'History',uploads:'Uploads'}).map(([id,n])=>`<a class="${route===id?'current':''}" href="#${id}">${n}</a>`).join('')}</nav>`}
function view(){
 switch(route){
 case 'home':return home();
 case 'films':return '<div class="content page">'+films()+'</div>';
 case 'bay':return bay();
 case 'channels':return page('Channels',profiles());
 case 'channel':{
 const c=Object.hasOwn(people,key)?people[key]:null;
 if(!c)return page('Channel unavailable',blank('Try another channel.'));
 const extra=key==='dist'?'<a class="btn glass" href="/assets/flak-v2/the/index.html">Open THE player ↗</a><a class="more" href="https://the.dist.net/">the.dist.net ↗</a>':key==='violetly'?'<a class="btn glass" href="https://ugly.media/bay/#violetly">VioletLy on The UGLY Bay ↗</a>':'';
 return page(c.name,`<div class="actions profileTools">${follow(c.id)}${extra}</div>`+grid(catalog.filter(x=>x.channel===c.id)),c.bio,'Channel')}
 case 'about':return page('Who gets to be heard?',`<div class="essay"><p>A station used to need a tower, a license and somebody willing to pay the electricity bill. Now one person with a phone can cover a protest, shoot a comedy or put a song out before breakfast.</p><p>Then one button can make it disappear.</p><p>FLAK.IT gives independent creators a page of their own, a way to get paid, and a place for people to find them again. At The UGLY Bay, the audience can keep a copy of the work its creators choose to share.</p><a class="btn solid" href="#creators">Let it air. ${I('arrow')}</a></div>`,'','About FLAK.IT');
 case 'creators':return `<div class="content page">${creators()}<div class="essay"><h2>Your post gets the views. Your page gets paid.</h2><p>Choose a handle at flak.it/you, set up a membership or a one-time offer, and share your link with your audience.</p><div class="actions">${viewer?'<a class="more" href="/account">Your account ↗</a>':'<a class="more" href="/login?next=/dashboard">Sign in to your dashboard ↗</a>'}</div></div></div>`;
 case 'topic':case 'search':{
 const list=route==='search'?matches(key):catalog.filter(x=>x.topic===key);
 return page(esc(key||'All films'),grid(list)||blank('No matching videos.'),'',route==='search'?'Search results':'Topic')}
 case 'uploads':return page('Uploads',libraryNav()+btn('upload',I('plus')+'Add a video','','btn solid')+`<div class="localList">${uploads.map(x=>`<div>${card(x)}${btn('remove','Remove from device',x.id,'more')}</div>`).join('')}</div>`,'Only visible in this browser. Uploads never enter the public feed.');
 case 'following':return page('Following',libraryNav()+(grid(catalog.filter(x=>state.following.includes(x.channel)))||blank('Follow a channel to bring its videos here.')));
 case 'history':case 'saved':return page(route==='history'?'History':'Watch later',libraryNav()+(route==='history'&&state.history.length?btn('clear','Clear history','','more clear'):'')+(grid(ids(state[route]))||blank(route==='saved'?'Bookmark a video to find it here.':'When you play a video it will appear here.')));
 default:return page('Off the air',blank('This link is unavailable.'))
 }
}
function show(html,title,cl=''){
 if(!panel.open)lastTrigger=document.activeElement;
 stop();
 panel.className=cl;panel.innerHTML=`<h2 class="sr" id="panelTitle">${esc(title)}</h2>${btn('dismiss',I('close'),'','round dismiss','Close')}${html}`;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
function stop(){
 const v=panel.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}
 if(activeUpload){URL.revokeObjectURL(activeUpload);activeUpload=null}
 active=null
}
function hide(){stop();if(panel.open)panel.close();panel.innerHTML='';if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});lastTrigger=null}
function closePanel(){
 if(route==='watch'){if(history.state?.fromFlak)history.back();else{history.replaceState(null,'',returnHash);navigate()}}
 else hide()
}
function watch(v){
 if(!v){show('<h2>Video unavailable</h2>'+blank('This video is no longer available.'),'Video unavailable');return}
 const c=people[v.channel],pool=v.kind==='local'?uploads:feed.items,next=pool[(pool.indexOf(v)+1)%pool.length];
 const desc=v.kind==='local'?'This browser only':v.topic;
 show(`<div class="video"><video controls playsinline autoplay preload="auto" poster="${esc(v.width>v.height?v.poster:v.portrait||v.poster)}" aria-label="${esc(v.title)}"></video></div><div class="details"><div class="eyebrow">${desc} · ${esc(v.duration||time(v.seconds))}</div><h2>${esc(v.title)}</h2><div class="actions"><a href="#channel/${c.id}" class="more">${c.name}</a>${follow(c.id)}${saveButton(v.id,true)}${v.kind!=='local'?btn('share',I('share'),'','round',location.protocol==='file:'?'Copy planned FLAK.IT link':'Copy link'):''}</div><p>${esc(v.summary)}</p><div class="actions">${v.kind!=='local'?`<a class="more" id="handoff" href="/assets/flak-v2/the/index.html#watch/${v.id}">Play in THE ↗</a>`:''}${v.torrent?`<a download href="${v.torrent}" class="more">${I('download')} Torrent</a>`:''}${next!==v?`<a class="more end" href="${next.href}">Next ${I('next')}</a>`:''}</div><small role="status"></small></div>`,v.title,'player');
 active=v;
 const video=$('video');
 video.onplay=()=>{state.history=[v.id,...state.history.filter(i=>i!==v.id)].slice(0,100);persist('history')};
 video.onerror=()=>{if(active===v&&video.hasAttribute('src'))$('.details small').textContent='This browser could not play the video. Try a browser with MP4 playback.'};
 if(v.captions){
   const track=document.createElement('track');track.kind='captions';track.srclang='en';track.label='English';track.src=v.captions;video.append(track);
 }
 if(v.id==='change-your-mind'){
   const go=document.createElement('a');go.href='https://dist.net/the/reversible/';go.className='more';go.textContent='Try the edit ↗';$('#handoff').after(go);
 }
 video.src=v.src;video.play().catch(()=>{})
}
function refresh(){
 main.innerHTML=view();
 $$('.links a').forEach(a=>{if(a.hash==='#'+route||a.hash==='#channels'&&route==='channel')a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=route==='home'?'FLAK.IT — Let it air.':(main.querySelector('h1,h2')?.textContent||'Discover')+' · FLAK.IT'
}
function navigate(){
 const prev=route;
 let [path,...args]=location.hash.slice(1).split('/');
 if(path==='main'){main.focus();return}
 if(['shorts','trending','live'].includes(path)){
   path='films';history.replaceState(null,'','#films');
 }
 route=path||'home';try{key=decodeURIComponent(args.join('/'))}catch{key=''}
 if(route==='watch'){
 if(!main.innerHTML.trim()){route='home';refresh();route='watch'}
 if(prev&&prev!=='watch')history.replaceState({fromFlak:true},'',location.href);
 let [watchKey,query]=key.split('?');
 if(watchKey==='the'||watchKey==='meet-the'){
   watchKey='living-canvas';query='';
   history.replaceState(history.state,'',url('watch',watchKey))
 }
 key=watchKey;
 watch(find(key));
 const seek=Number(new URLSearchParams(query).get('t'));
 if(active&&seek>0&&seek<active.seconds)$('video').currentTime=seek;
 document.title=`${find(key)?.title||'Watch'} · FLAK.IT`;return
 }
 if(panel.open)hide();
 returnHash=location.hash||'#home';refresh();
 if(prev!=='watch')window.scrollTo(0,0)
}
function menu(full){
 show(`<h2>${full?'FLAK.IT':'Library'}</h2><div class="menu">${full?$('.links').innerHTML+'<a href="#creators">For creators</a>':''}${viewer?'<a href="/account">Your account</a>':''}${viewer?.creator?'<a href="/dashboard">Creator dashboard</a>':''}${libraryNav()}${btn('upload',I('upload')+'Upload')}<a href="#about">About FLAK</a>${full?'':'<a href="/assets/flak-v2/the/index.html">Open THE player ↗</a>'}</div>`,'Navigation')
}
function search(){
 show(`<form id="search">${I('search')}<input aria-label="Search videos and channels" placeholder="Search titles, channels, topics" autocomplete="off" autofocus maxlength="120"></form><div id="results"></div>`,'Search FLAK.IT','searchBox');
 const input=$('#search input'),update=()=>{
 const query=input.value.trim();
 $('#results').innerHTML=`<small>${query?'Matches':'Latest films'}</small>`+((query?matches(query):feed.items).slice(0,7).map(v=>`<a href="${v.href}"><img src="${esc(v.poster)}" alt=""><span>${esc(v.title)}<small>${people[v.channel].name}</small></span></a>`).join('')||'<p>No matches. Try another title.</p>')
 };
 input.oninput=update;$('#search').onsubmit=e=>{e.preventDefault();hide();location.hash=url('search',input.value.trim())};update();input.focus()
}
function storage(method,...args){
 return new Promise((resolve,reject)=>{
 const request=indexedDB.open('flak-video',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('uploads',{keyPath:'id'});
 request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('Storage busy'));
 request.onsuccess=()=>{
 const db=request.result,tx=db.transaction('uploads',method==='getAll'?'readonly':'readwrite'),q=tx.objectStore('uploads')[method](...args);
 tx.oncomplete=()=>{db.close();resolve(q.result)};tx.onabort=()=>{db.close();reject(tx.error)}
 }
 })
}
async function readUploads(){
 const rows=await storage('getAll');
 uploads.forEach(x=>URL.revokeObjectURL(x.src));
 uploads=rows.filter(x=>x.file instanceof Blob&&/^local-[\w-]+$/.test(x.id)).sort((a,b)=>b.added-a.added).map(x=>({...x,poster:/^data:image\/(png|webp|jpeg);base64,/.test(x.poster)?x.poster:uploadMark,kind:'local',channel:'you',summary:'Saved on this device.',href:url('watch',x.id),src:URL.createObjectURL(x.file)}));
 catalog=[...feed.items,...uploads]
}
function upload(){
 show(`<h2>Upload a video</h2><p>Keep a private copy in this browser. Clearing site data removes it.</p><form id="upload"><label>Video<input required type="file" accept="video/*"></label><label>Title<input maxlength="150" placeholder="Use the filename"></label><button class="btn solid">Add to my uploads</button><small role="status"></small></form>`,'Upload a video');
 $('#upload').onsubmit=async e=>{
 e.preventDefault();const form=e.currentTarget,file=form.elements[0].files[0],title=form.elements[1].value.trim()||file.name;
 const v=document.createElement('video'),src=URL.createObjectURL(file);
 form.querySelector('button').disabled=true;
 try{
 await new Promise((ok,no)=>{v.muted=true;v.onloadeddata=ok;v.onerror=no;v.preload='auto';v.src=src});
 if(!Number.isFinite(v.duration))throw Error();
 const cv=document.createElement('canvas');cv.width=480;cv.height=Math.max(1,Math.min(960,480*v.videoHeight/v.videoWidth));cv.getContext('2d').drawImage(v,0,0,cv.width,cv.height);
 if(!form.isConnected)return;
 await storage('put',{id:'local-'+crypto.randomUUID(),title,file,added:Date.now(),poster:cv.toDataURL('image/jpeg',.82),duration:time(Math.round(v.duration))});
 await readUploads();hide();if(route==='uploads')refresh();else location.hash='uploads'
 }catch{form.querySelector('small').textContent='Could not save. Try a playable MP4 and check available browser storage.'}
 finally{form.querySelector('button').disabled=false;v.removeAttribute('src');v.load();URL.revokeObjectURL(src)}
 }
}
document.addEventListener('click',async e=>{
 const a=e.target.closest('a');
 if(!e.target.closest('.sites')||a) $('.sites').open=false;
 if(a?.id==='handoff'&&active)a.href='/assets/flak-v2/the/index.html#watch/'+active.id+'?t='+Math.floor($('video').currentTime);
 if(a?.classList.contains('skip')){e.preventDefault();main.focus();main.scrollIntoView();return}
 if(a&&a.getAttribute('href')?.startsWith('#')){
 if(panel.open&&route!=='watch')hide();
 if(route==='watch'&&a.hash.startsWith('#watch/')){e.preventDefault();history.replaceState(history.state,'',a.hash);navigate()}
 if(a.hash===location.hash&&a.hash==='#home')window.scrollTo(0,0);
 return
 }
 const b=e.target.closest('[data-do]');if(!b)return;
 const {do:action,id}=b.dataset;
 switch(action){
 case 'next':case 'prev':
 feature=(feature+(action==='next'?1:features.length-1))%features.length;$('.hero').outerHTML=hero();$('[data-do="'+action+'"]').focus({preventScroll:true});break;
 case 'type':group=id;$('.films').outerHTML=films();$('.types [aria-pressed=true]').focus({preventScroll:true});break;
 case 'menu':case 'library':menu(action==='menu');break;
 case 'dismiss':closePanel();break;
 case 'search':search();break;
 case 'top':window.scrollTo(0,0);$('.brand').focus({preventScroll:true});break;
 case 'save':case 'follow':{
 const k=action==='save'?'saved':'following',had=state[k].includes(id);
 state[k]=had?state[k].filter(t=>t!==id):[id,...state[k]];persist(k);
 $$('[data-do="'+action+'"]').filter(el=>el.dataset.id===id).forEach(el=>{el.outerHTML=k==='saved'?saveButton(id,el.classList.contains('round')):follow(id)});
 if(route===k)refresh();
 break}
 case 'clear':state.history=[];persist('history');refresh();break;
 case 'upload':upload();break;
 case 'remove':if(confirm('Remove this local copy from this browser?')){try{await storage('delete',id);await readUploads();for(const k of ['saved','history']){state[k]=state[k].filter(t=>t!==id);persist(k)}refresh()}catch{toast('Could not remove this copy.')}}break;
 case 'share':{
 const link=(location.protocol==='file:'?'https://flak.it/':location.href.split('#')[0])+active.href;
 try{await navigator.clipboard.writeText(link);$('.details small').textContent=location.protocol==='file:'?'Planned FLAK.IT link copied. Requires deployment.':'FLAK.IT link copied.'}catch{prompt('Copy the FLAK.IT link',link)}break}
 }
});
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
panel.addEventListener('click',e=>{if(e.target===panel&&e.target.getBoundingClientRect().width){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()}});
document.addEventListener('keydown',e=>{
 if(panel.open||e.metaKey||e.ctrlKey||e.altKey)return;
 if(e.key==='Escape'&&$('.sites').open){$('.sites').open=false;$('.sites summary').focus();return}
 if(e.key==='/'){e.preventDefault();search()}
 else if(route==='home'&&scrollY<200&&features.length>1&&!e.target.closest('.types,.sites')&&['ArrowRight','ArrowLeft'].includes(e.key))$('[data-do="'+(e.key==='ArrowRight'?'next':'prev')+'"]').click()
});
$('.sites').addEventListener('focusout',e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false});
window.addEventListener('hashchange',navigate);
main.innerHTML='';
navigate();
loadViewer().catch(() => { if (viewer) toast('Library sync unavailable.'); });
readUploads().then(()=>{if(['history','saved','uploads','search'].includes(route)||route==='channel'&&key==='you'||route==='watch'&&key.startsWith('local-'))navigate()}).catch(()=>{if(route==='uploads')toast('Browser storage is unavailable.')});
