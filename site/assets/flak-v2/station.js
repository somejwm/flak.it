'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const main=$('main'),panel=$('#panel'),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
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
const releases=feed.items.filter(x=>x.kind==='release'),ids=a=>a.map(find).filter(Boolean);
const picks=['the-broods-leg-day','change-your-mind','living-canvas','signal','fly-easy-dad','peptide','airplank','asmr','street','boards','frequency','gears-of-sore','married-to-the-gym','tower','synth','whistle-twice-reprise','bro-ross-gestures','touch-haptic-feedback','bro-ross-canvas','student-trainer'];
const campaigns=[
 ['fold','Galaxy Z Fold6','Airplank','Two passengers. One armrest. A phone that takes up both seats.','airplank'],
 ['valor','Stolen Valor','Pipi Club','Put the face of a hero exactly where your dignity used to be.','https://stolenvalor.shop/'],
 ['peptides','The Bench','Peptides','An idea for a science series. Start with one very small molecule and one very loud argument.','peptide'],
 ['juicebox','Juicebox','Totally natty.','Even the fucking straw is flexing.',''],
 ['beauty','UGLY Beauty','Pretty suspicious.','The jar has better lighting than you do.','https://uglybeauty.store/'],
 ['health','UGLY Health','Out of office.','Your out-of-office reply should work on your phone, too.','https://uglyhealth.store/']
];
const features=[
 ['frequency','freq','Featured broadcast','They pulled the plug. We bought a fucking boat.','Watch preview'],
 ['living-canvas','the','DIST CORP   /   Living Canvas','Select a quote to jump to the moment it was spoken.','Watch Living Canvas'],
 ['fly-easy-dad','fly','VioletLy original','Three friends take flight. Dad learns to let go.','Watch now']
];
function saveButton(id,small=false){
 const on=state.saved.includes(id);
 return btn('save',I(on?'check':'bookmark')+(small?'':on?'Saved':'Watch later'),id,small?'round':'btn glass',on?'Remove from Watch later':'Watch later')
}
function follow(id){return id==='you'?'':btn('follow',state.following.includes(id)?I('check')+'Following':I('plus')+'Follow',id,state.following.includes(id)?'btn subtle':'btn solid')}
function hero(){
 const [id,prefix,label,copy,action]=features[feature],v=find(id);
 return `<section class="hero slide${feature}" aria-label="Featured broadcasts" aria-roledescription="carousel">
 <div class="scene"><img src="${v.id==='living-canvas'?'/assets/flak-v2/art/dist-sunset.webp':v.poster}" fetchpriority="high" alt=""></div>
 <div class="heroText" aria-live="polite"><div class="eyebrow">${I('radio')} ${label}</div>
 <h1 aria-label="${esc(v.title)}"><img src="/assets/flak-v2/art/${prefix}1.svg" alt=""><img src="/assets/flak-v2/art/${prefix}2.svg" alt=""></h1>
 <p>${copy}</p><div class="actions"><a class="btn solid" href="${v.href}">${I('play')}${action}</a>${saveButton(id)}</div></div>
 <div class="tune"><div class="tuner" aria-label="Featured selection">0${feature+1}<span class="scale" style="--x:${feature*50}%"></span><span>03</span></div>${btn('prev',I('back'),'','round','Previous feature')}${btn('next',I('next'),'','round','Next feature')}</div>
 </section>`
}
function card(x,short=false){
 const c=people[x.channel],art=short&&x.portrait||x.poster||uploadMark;
 return `<article class="card ${short?'portrait':''} id-${esc(x.id)}"><a href="${x.href}" class="thumb" aria-label="Watch ${esc(x.title)}"><img loading="lazy" src="${esc(art)}" alt="">${x.kind==='preview'?'<span class="flag">Preview</span>':''}<span class="dur">${esc(x.duration||time(x.seconds))}</span><span class="play">${I('play')}</span></a><div class="info"><a href="${x.href}">${esc(x.title)}</a><a class="by" href="${url('channel',c.id)}">${esc(c.name)}</a>${saveButton(x.id,true)}</div></article>`
}
function grid(list,short=false,rail=false){return list.length?`<div class="grid${short?' shorts':''}${rail?' rail':''}">${list.map(x=>card(x,short)).join('')}</div>`:''}
const more=(path,label='View all')=>`<a class="more" href="#${path}">${label} ${I('arrow')}</a>`;
function section(title,html,link='',icon=''){return `<section class="shelf"><div class="shelfTitle"><h2>${icon?I(icon):''}${title}</h2>${link}</div>${html}</section>`}
function selected(){
 const all=ids(picks);
 return group==='All'?all:group==='Originals'?releases:all.filter(v=>v.topic===group||(group==='Tech'&&v.topic==='Underground tech'))
}
function featuredGrid(full=false){
 return `<section class="shelf first"><div class="shelfTitle filters"><h2>${I('trend')}On the dial</h2><div class="types">${['All','Originals','Comedy','Animation','Tech','Peptides'].map(t=>`<button data-do="type" data-id="${t}" aria-pressed="${group===t}">${t}</button>`).join('')}</div>${full?'':more('trending')}</div>${grid(selected().slice(0,full?50:4),false,!full)}</section>`
}
function adGrid(){
 return `<div class="ads">${campaigns.map(([id,name,line])=>`<button class="ad" data-do="ad" data-id="${id}"><img src="/assets/flak-v2/art/${id}.webp" alt="" loading="lazy"><span>${name} ${I('arrow')}</span><small>${line}</small></button>`).join('')}</div>`
}
function creators(){
 return `<section class="create"><div><div class="eyebrow">${I('radio')} FLAK for creators</div><h2>Let it air. <em>Let it pay.</em></h2><p>Claim your page. Offer memberships or a one-time deal.</p><a class="btn solid" href="${viewer?.creator?'/dashboard':'/dashboard/setup'}">${viewer?.creator?'Creator dashboard':'Get your page'} ${I('arrow')}</a></div></section>`
}
function home(){
 return hero()+`<div class="content">${featuredGrid()}${section('Shorts',grid(ids(['the-broods-leg-day','change-your-mind','living-canvas','bro-ross-gestures','touch-haptic-feedback','pinkcoin','bro-ross-canvas','asmr','gears-of-sore','airplank','married-to-the-gym','whistle-twice-reprise','short-glow']),true,true),more('shorts'),'eq')}
 ${section('DIST CORP • THE',grid(catalog.filter(x=>x.channel==='dist'),false,true),more('channel/dist','All films'))}
 <section class="provider"><img loading="lazy" src="/assets/flak-v2/art/duo.webp" alt="Aimee and Chad.bb"><div><div class="eyebrow">U. Labs &nbsp; / &nbsp; sis. &nbsp; bro.</div><h2>FLAK.IT on THE</h2><p>Tell Aimee what to play. Switch to Chad.bb mid-sentence. The film keeps rolling.</p><a href="/assets/flak-v2/the/index.html" class="btn cream">Open THE player ${I('arrow')}</a></div></section>
 ${section('Commercial break',adGrid(),'<small>UGLY concept ads</small>')}${creators()}</div>`
}
function channel(c){
 return `<article class="profile"><a href="#channel/${c.id}"><img src="${c.art}" alt=""><div><h3>${c.name}</h3><small>${catalog.filter(v=>v.channel===c.id).length} videos</small></div></a>${follow(c.id)}</article>`
}
function page(title,body,sub='',pre='FLAK.IT'){
 return `<div class="content page"><div class="eyebrow">${pre}</div><h1>${title}</h1>${sub?`<p class="intro">${sub}</p>`:''}${body}</div>`
}
function bay(){
 return page('Steal our shit.',`<div class="bay">${releases.map(x=>`<article><a href="${x.href}"><img src="${x.poster}" alt=""><div>${x.title}<small>${people[x.channel].name} · ${time(x.seconds)} · ${(x.bytes/1e6).toFixed(1)} MB</small></div></a><div class="actions"><a class="btn subtle" href="${x.src}" download>${I('download')} MP4</a><a class="btn solid" href="${x.torrent}" download>Torrent</a></div></article>`).join('')}</div><a class="more" href="https://ugly.media/bay/">Visit The UGLY Bay ↗</a>`,'Original releases shared by their creators. Grab the MP4 or open the torrent in your client. Seed availability varies.',I('skull')+' The UGLY Bay')
}
const blank=(msg)=>`<div class="blank">${msg} <a href="#home">Discover videos ${I('arrow')}</a></div>`;
const normalize=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const matches=q=>catalog.filter(x=>normalize(q).split(' ').every(w=>normalize([x.title,x.topic,x.channel,people[x.channel].name,x.summary].join(' ')).includes(w)));
function libraryNav(){return `<nav class="libraryNav" aria-label="My library">${Object.entries({saved:'Watch later',following:'Following',history:'History',uploads:'Uploads'}).map(([id,n])=>`<a class="${route===id?'current':''}" href="#${id}">${n}</a>`).join('')}</nav>`}
function view(){
 switch(route){
 case 'home':return home();
 case 'trending':return `<div class="content page">${featuredGrid(true)}</div>`;
 case 'bay':return bay();
 case 'shorts':return page('Shorts',grid(catalog.filter(x=>x.short).sort((a,b)=>Number(a.kind==='preview')-Number(b.kind==='preview')),true));
 case 'channels':return page('Channels',`<div class="profiles">${feed.channels.map(channel).join('')}</div>`);
 case 'channel':{
 const c=Object.hasOwn(people,key)?people[key]:null;
 if(!c)return page('Channel unavailable',blank('Try another channel.'));
 const extra=key==='dist'?'<a class="btn glass" href="/assets/flak-v2/the/index.html">Open THE player ↗</a><a class="more" href="https://the.dist.net/">the.dist.net ↗</a>':key==='violetly'?'<a class="btn glass" href="https://ugly.media/bay/#violetly">VioletLy on The UGLY Bay ↗</a>':'';
 return page(c.name,`<div class="actions profileTools">${follow(c.id)}${extra}</div>`+grid(catalog.filter(x=>x.channel===c.id)),c.bio,'Channel')}
 case 'about':return page('Who gets to be heard?',`<div class="essay"><p>A station used to need a tower, a license and somebody willing to pay the electricity bill. Now one person with a phone can cover a protest, shoot a comedy or put a song out before breakfast.</p><p>Then one button can make it disappear.</p><p>FLAK.IT gives independent creators a page of their own, a way to get paid, and a place for people to find them again. At The UGLY Bay, the audience can keep a copy of the work its creators choose to share.</p><a class="btn solid" href="#creators">Let it air. ${I('arrow')}</a></div>`,'','About FLAK.IT');
 case 'creators':return `<div class="content page">${creators()}<div class="essay"><h2>Your post gets the views. Your page gets paid.</h2><p>Choose a handle at flak.it/you, set up a membership or a one-time offer, and share your link with your audience.</p><div class="actions">${viewer?'<a class="more" href="/account">Your account ↗</a>':'<a class="more" href="/login?next=/dashboard">Sign in to your dashboard ↗</a>'}</div></div></div>`;
 case 'live':return page('Live streams',grid([find('studio-live')]),'No active broadcasts in this catalog. Preview the late transmission from Dead Air Collective.');
 case 'topic':case 'search':{
 const list=route==='search'?matches(key):catalog.filter(x=>x.topic===key);
 return page(esc(key||'All broadcasts'),grid(list)||blank('No matching videos.'),'',route==='search'?'Search results':'Topic')}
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
 if(!v){show('<h2>Video unavailable</h2>'+blank('This video isn’t on this device.'),'Video unavailable');return}
 const c=people[v.channel],pool=catalog.filter(x=>x.kind===v.kind),next=pool[(pool.indexOf(v)+1)%pool.length];
 const desc=v.kind==='preview'?'Visual preview'+(v.audio?'':' · Silent'):v.kind==='local'?'This browser only':v.topic;
 show(`<div class="video"><video controls playsinline autoplay preload="auto" poster="${esc(v.width>v.height?v.poster:v.portrait||v.poster)}" aria-label="${esc(v.title)}"></video></div><div class="details"><div class="eyebrow">${desc} · ${esc(v.duration||time(v.seconds))}</div><h2>${esc(v.title)}</h2><div class="actions"><a href="#channel/${c.id}" class="more">${c.name}</a>${follow(c.id)}${saveButton(v.id,true)}${v.kind!=='local'?btn('share',I('share'),'','round',location.protocol==='file:'?'Copy planned FLAK.IT link':'Copy link'):''}</div><p>${esc(v.summary)}</p><div class="actions">${v.kind!=='local'?`<a class="more" id="handoff" href="/assets/flak-v2/the/index.html#watch/${v.id}">Play in THE ↗</a>`:''}${v.torrent?`<a download href="${v.torrent}" class="more">${I('download')} Torrent</a>`:''}${next!==v?`<a class="more end" href="${next.href}">Next ${I('next')}</a>`:''}</div><small role="status"></small></div>`,v.title,'player');
 active=v;
 const video=$('video');
 video.onplay=()=>{state.history=[v.id,...state.history.filter(i=>i!==v.id)].slice(0,100);persist('history')};
 video.onerror=()=>{if(active===v&&video.hasAttribute('src'))$('.details small').textContent='This browser could not play the video. Try a browser with MP4 playback.'};
 if(v.id==='change-your-mind'){
   const track=document.createElement('track');track.kind='captions';track.srclang='en';track.label='English';track.src='/assets/flak-v2/shows/change-your-mind.vtt';video.append(track);
   const go=document.createElement('a');go.href='https://dist.net/the/reversible/';go.className='more';go.textContent='Try the edit ↗';$('#handoff').after(go);
 }
 video.src=v.src;video.play().catch(()=>{})
}
function refresh(){
 main.innerHTML=view();
 $$('.links a').forEach(a=>{if(a.hash==='#'+route||a.hash==='#home'&&route==='trending')a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.title=route==='home'?'FLAK.IT — Let it air.':(main.querySelector('h1,h2')?.textContent||'Discover')+' · FLAK.IT'
}
function navigate(){
 const prev=route;
 let [path,...args]=location.hash.slice(1).split('/');
 if(path==='main'){main.focus();return}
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
 show(`<h2>${full?'FLAK.IT':'Library'}</h2><div class="menu">${full?$('.links').innerHTML:''}${viewer?'<a href="/account">Your account</a>':''}${viewer?.creator?'<a href="/dashboard">Creator dashboard</a>':''}${libraryNav()}${btn('upload',I('upload')+'Upload')}<a href="#about">About FLAK</a>${full?'':'<a href="/assets/flak-v2/the/index.html">Open THE player ↗</a>'}</div>`,'Navigation')
}
function search(){
 show(`<form id="search">${I('search')}<input aria-label="Search videos and channels" placeholder="Search titles, channels, topics" autocomplete="off" autofocus maxlength="120"></form><div id="results"></div>`,'Search FLAK.IT','searchBox');
 const input=$('#search input'),update=()=>{
 const query=input.value.trim();
 $('#results').innerHTML=`<small>${query?'Matches':'On the dial'}</small>`+((query?matches(query):ids(picks)).slice(0,7).map(v=>`<a href="${v.href}"><img src="${esc(v.poster)}" alt=""><span>${esc(v.title)}<small>${people[v.channel].name}</small></span></a>`).join('')||'<p>No matches. Try another title.</p>')
 };
 input.oninput=update;$('#search').onsubmit=e=>{e.preventDefault();hide();location.hash=url('search',input.value.trim())};update();input.focus()
}
function showAd(id){
 const [,name,tag,copy,link]=campaigns.find(x=>x[0]===id);
 show(`<img class="product" alt="${name} concept" src="/assets/flak-v2/art/${id}.webp"><div class="details"><div class="eyebrow">${name} · Concept ad</div><h2>${tag}</h2><p>${copy}</p>${link?`<a class="btn solid" href="${link.startsWith('https')?link:url('watch',link)}">${link.startsWith('https')?'Visit '+name+' ↗':I('play')+' Watch '+(id==='fold'?'Airplank':'preview')}</a>`:'<small>Juicebox is a working title. Keep the straw.</small>'}</div>`,name,'campaign')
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
 case 'type':group=id;$('.first').outerHTML=featuredGrid(route==='trending');$('.types [aria-pressed=true]').focus({preventScroll:true});break;
 case 'menu':case 'library':menu(action==='menu');break;
 case 'dismiss':closePanel();break;
 case 'search':search();break;
 case 'ad':showAd(id);break;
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
 if(e.key==='/'){e.preventDefault();search()}
 else if(route==='home'&&scrollY<200&&!e.target.closest('.rail,.types')&&['ArrowRight','ArrowLeft'].includes(e.key))$('[data-do="'+(e.key==='ArrowRight'?'next':'prev')+'"]').click()
});
window.addEventListener('hashchange',navigate);
main.innerHTML='';
navigate();
loadViewer().catch(() => { if (viewer) toast('Library sync unavailable.'); });
readUploads().then(()=>{if(['history','saved','uploads','search'].includes(route)||route==='channel'&&key==='you'||route==='watch'&&key.startsWith('local-'))navigate()}).catch(()=>{if(route==='uploads')toast('Browser storage is unavailable.')});
