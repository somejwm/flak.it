'use strict';
const $=s=>document.querySelector(s),screenEl=$('#screen'),reply=$('#reply'),list=$('#list'),input=$('#prompt');
let provider,current,host='aimee',queue=[],display=[],isAll=false;
const time=n=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
const remarks={
 "change-your-mind":["I want the water back. Keep the title.","What if we keep both openings?"],
 frequency:['They said to take it offshore. I bought a boat.','Good reception. Questionable mooring.'],
 "bro-ross-canvas":["I was promised a happy little tree.","He’s still looking for the brush tool."],
 "student-trainer":["If he’s teaching me, why does his badge say student?","He’s learning how you work."],
 "living-canvas":["Take me to the part where she says that.","Highlight the line and we’re there."],
 "touch-haptic-feedback":["I can finally find the volume slider.","It found you."],
 "bro-ross-gestures":["Who gave gesture controls to a guy who talks with his hands?","I’ll put the windows back up."],
 'fly-easy-dad':['He taught her to fly. Somehow he thought she’d circle the house.','She said she’d call when she landed. He’s calling the sky.'],
 'whistle-twice-reprise':['The second whistle was for Dad. He missed the first one worrying.','Same sky. A little less holding on.'],
 airplank:['He brought a folding phone. I brought my own armrest.','He folded the phone. The dispute remains open.'],
 asmr:['I asked for a little bedroom noise. He bought a mechanical keyboard.','She wanted a quiet night. He had a few notes.'],
 'gears-of-sore':['Leg day was yesterday. The curb just found out.','It was a much smaller curb on Monday.'],
 'married-to-the-gym':['We registered at the squat rack. Somebody’s still in it.','We said till failure. So, Thursday.']
};
function say(a,b){reply.textContent=host==='aimee'?a:b}
function remark(){
 if(!current)return;
 say(...(remarks[current.id]||[current.summary,`${current.creator}. ${current.seconds} seconds. ${current.audio?'':'Quiet ones.'}`]))
}
function changeHost(id){
 host=id;document.body.classList.toggle('chad',id==='chad');
 for(const name of ['aimee','chad'])$('#'+name).setAttribute('aria-pressed',String(id===name));
 $('#byline').textContent=id==='chad'?'bro.   Chad.bb':'sis.   Aimee';remark()
}
function show(items,title='Up next'){
 display=items;list.replaceChildren();$('#heading').textContent=title;$('#count').textContent=String(items.length).padStart(2,'0');
 for(const item of items){
 const b=document.createElement('button');b.className='track';b.dataset.id=item.id;
 const img=document.createElement('img');img.src=item.poster;img.loading='lazy';img.alt='';
 const words=document.createElement('span'),name=document.createElement('strong'),by=document.createElement('small'),dur=document.createElement('small');
 name.textContent=item.title;by.textContent=item.creator+(item.kind==='preview'?' · Preview':'');dur.textContent=time(item.seconds);
 if(item.id===current?.id)b.setAttribute('aria-current','true');
 words.append(name,by);b.append(img,words,dur);
 b.onclick=()=>{if(title==='Matches'||title==='All titles')queue=items;choose(item,true)};
 list.append(b)
 }
 list.scrollTop=0
}
function upcoming(){
 isAll=false;
 const n=queue.indexOf(current),next=queue.slice(n+1).concat(queue.slice(0,Math.max(0,n)));
 if(next.length)show(next);else show(provider.items.filter(i=>i!==current),'More on FLAK.IT');
 $('#browse').textContent='All titles'
}
async function play(){
 try{await screenEl.play()}catch(err){if(err.name==='NotAllowedError')reply.textContent='Ready. Press play on the video to start.'}
}
function choose(item,start=false){
 if(!item)return;
 if(!queue.includes(item))queue=provider.items;
 const stream=provider.playback(item.id);
 if(current?.id!==item.id){
 current=item;
 screenEl.classList.toggle('wide',item.width>item.height);
 $('#unavailable').textContent='';
 screenEl.querySelectorAll('track[data-film]').forEach(t=>t.remove());
 if(item.id==='change-your-mind'){
  const t=document.createElement('track');t.dataset.film=item.id;t.kind='captions';t.label='English';t.srclang='en';t.src='../shows/change-your-mind.vtt';screenEl.append(t);
 }
 screenEl.poster=item.width>item.height?item.poster:stream.poster;screenEl.src=stream.url;screenEl.setAttribute('aria-label',item.title);
 $('#title').textContent=item.title;$('#channel').textContent=item.creator;$('#channel').href=provider.channels.find(c=>c.id===item.channel).href;
 $('#origin').href=item.href;$('#format').textContent=[item.kind==='release'?item.topic:'Preview',time(item.seconds),item.audio?'':'Silent'].filter(Boolean).join('  /  ');
 document.title=item.title+' · THE';history.replaceState(null,'',new URL('#watch/'+item.id,location.href).href)
 }
 remark();upcoming();if(start)play()
}
function step(n){
 if(queue.length<2)queue=provider.items;
 choose(queue[(queue.indexOf(current)+n+queue.length)%queue.length],true)
}
function browse(){
 if(isAll)return upcoming();
 isAll=true;show(provider.items,'All titles');$('#browse').textContent='Up next'
}
function command(raw){
 if(!provider||!raw.trim())return;
 let phrase=raw.trim().toLowerCase().replace(/[?!]+$/,'').replace(/^please\s+/,'');
 if(/^(switch to )?(aimee|sis\.?|chad(\.bb)?|bro\.?)$/.test(phrase)){changeHost(/aimee|sis/.test(phrase)?'aimee':'chad');return}
 phrase=phrase.replace(/^(aimee|chad(?:\.bb)?)[, ]+/,'').replace(/\s+please$/,'');
 if(/^(help|commands)$/.test(phrase)){reply.textContent='Try “play Airplank”, “find VioletLy”, “play 2”, “back 5 seconds”, “pause”, “resume”, “next” or “Chad”.';return}
 if(/^(pause|stop|hold on)$/.test(phrase)){screenEl.pause();say('I’ll hold your spot.','We’ll leave it there.');return}
 if(/^(play|resume|continue|go on)$/.test(phrase)){play();remark();return}
 if(/^(start over|restart|replay)$/.test(phrase)){screenEl.currentTime=0;play();return}
 if(/^(mute|unmute)$/.test(phrase)){screenEl.muted=phrase==='mute';reply.textContent=screenEl.muted?'Muted.':'Sound on.';return}
 if(/^(next|next one|skip|previous|prev|back)$/.test(phrase)){step(/^(prev|back)/.test(phrase)?-1:1);return}
 const seek=phrase.match(/^(?:go |skip )?(forward|back|rewind) (\d{1,4})(?: ?s(?:ec(?:onds?)?)?)?$/);
 if(seek){screenEl.currentTime=Math.max(0,Math.min(current.seconds,screenEl.currentTime+(seek[1]==='forward'?1:-1)*Number(seek[2])));return}
 if(/^(all|all titles|browse|show everything)$/.test(phrase)){isAll=false;browse();return}
 const num=phrase.match(/^play (?:number )?(\d+)$/);
 if(num){const item=display[Number(num[1])-1];if(item){queue=display;choose(item,true)}else reply.textContent='Pick a number from 1 to '+display.length+'.';return}
 const q=phrase.replace(/^(play|watch|start|find|search for|search|show me|show|put on)\s+/,'').replace(/^me\s+/,'').replace(/^(some|something|a|an)\s+/,'').replace(/\bfunny\b/g,'comedy').replace(/\boriginals?\b/g,'release').replace(/\b(from|by|with|videos?|films?|clips?|me|on flak\.it)\b/g,' ').trim();
 const results=provider.search(q);
 if(!results.length){say('Nothing under that name. Give me a title, a channel or a topic.','No match. Try another title.');return}
 if(/^(play|watch|start|put on)\s/.test(phrase)){
 queue=results.length>1?results:provider.items;
 choose(results[0],true)
 }else{
 isAll=false;$('#browse').textContent='All titles';
 show(results,'Matches');say(`${results.length===1?'Found one':`Found ${results.length}`}. Pick a title or type “play 1”.`,`${results.length} match${results.length===1?'':'es'}. “Play 1” starts the first.`)
 }
}
function localFeed(){
 return new Promise((ok,no)=>{
 const script=document.createElement('script');script.src='../api/v1/local.js?v=the-six-v08';script.onload=()=>ok(window.FLAK_LOCAL);script.onerror=no;document.head.append(script)
 })
}
async function start(){
 try{
 const endpoint=location.hostname==='the.dist.net'?'https://flak.it/assets/flak-v2/api/v1/catalog.json':'../api/v1/catalog.json';
 const embedded=location.protocol==='file:'?await localFeed():undefined;
 provider=await FlakProvider.connect({endpoint,embedded});queue=provider.items;
 $('#status').textContent=(provider.mode==='http'?'FLAK.IT API':'Local FLAK.IT catalog')+' · '+queue.length+' titles';
 $('#source').href=provider.base;
 const hashId=()=>{
   const id=location.hash.split('/')[1]?.split('?')[0];
   if(id==='the'||id==='meet-the'){
     history.replaceState(history.state,'','#watch/living-canvas');
     return 'living-canvas'
   }
   return id
 };
 const initial=hashId();
 const position=Number(new URLSearchParams(location.hash.split('?')[1]).get('t'));
 choose(provider.get(initial)||provider.get('frequency')||queue[0],!!initial);
 if(position>0&&position<current.seconds)screenEl.currentTime=position;
 $('#origin').onclick=()=>{$('#origin').href=current.href+'?t='+Math.floor(screenEl.currentTime)};
 $('#aimee').onclick=()=>changeHost('aimee');$('#chad').onclick=()=>changeHost('chad');$('#browse').onclick=browse;
 $('#next').onclick=()=>step(1);$('#prev').onclick=()=>step(-1);
 $('#choices').onclick=e=>{if(e.target.tagName==='BUTTON')command(e.target.textContent)};
 window.addEventListener('hashchange',()=>choose(provider.get(hashId()),true))
 }catch(err){
 $('#title').textContent='FLAK.IT is off the air';$('#status').textContent='Connection failed';reply.textContent='I couldn’t load the FLAK.IT catalog. Check your connection and try again.';$('#browse').textContent='Retry';$('#browse').onclick=()=>location.reload()
 }
}
$('form').onsubmit=e=>{e.preventDefault();command(input.value);input.value=''};
screenEl.onplay=()=>{if(reply.textContent.startsWith('Ready. Press play'))remark()};
screenEl.onerror=()=>{$('#unavailable').textContent='Playback failed. Try a different title or browser.'};
start();
