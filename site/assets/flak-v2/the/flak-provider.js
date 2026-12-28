/* A read-only provider. This adapter has no account access and never enumerates local uploads. */
(function(global){
'use strict';
const normalize=s=>String(s).toLowerCase().replace(/vio\.let/g,'violet').replace(/[^a-z0-9]+/g,' ').trim();
async function connect({endpoint,embedded}={}){
 const url=new URL(endpoint||'../api/v1/catalog.json',location.href);
 let feed=embedded;
 if(!feed){
 const response=await fetch(url,{credentials:'omit',cache:'no-cache',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Catalog unavailable ('+response.status+')');
 feed=await response.json();
 }
 if(!feed||feed.provider!=='flak.it'||feed.version!==1||!Array.isArray(feed.items)||!Array.isArray(feed.channels))throw Error('Unknown FLAK catalog');
 const base=new URL(feed.base,url),home=new URL('/',base);
 const media=path=>{
 if(embedded)path=path.replace(/^\/assets\/flak-v2\//,'');
 if(!/^(art|shows|torrents)\/[a-zA-Z0-9.-]+$/.test(path))throw Error('Invalid asset path');
 return new URL(path,base).href
 };
 const channels=feed.channels.map(c=>({...c,art:media(c.art),href:new URL('#channel/'+encodeURIComponent(c.id),home).href}));
 const items=feed.items.filter(x=>x.kind==='release'||x.kind==='campaign').map(x=>{
 const creator=channels.find(c=>c.id===x.channel);
 if(!creator||!/^[a-z0-9-]+$/.test(x.id)||x.mime!=='video/mp4')throw Error('Invalid broadcast');
 return {...x,creator:creator.name,src:media(x.src),captions:x.captions?media(x.captions):null,poster:media(x.poster),portrait:x.portrait?media(x.portrait):null,torrent:x.torrent?media(x.torrent):null,href:new URL('#watch/'+x.id,home).href}
 });
 function search(query='',opts={}){
 const terms=normalize(query).split(' ').filter(Boolean);
 return items.filter(i=>(!opts.channel||i.channel===opts.channel)&&(!opts.kind||i.kind===opts.kind)&&(!opts.short||i.short)).map(i=>{
 const title=normalize(i.title),who=normalize(i.creator+' '+i.channel),tags=normalize(i.topic+' '+i.kind+' '+(i.short?'short shorts':''));
 const score=terms.map(t=>title.includes(t)?7:who.includes(t)?5:tags.includes(t)?3:normalize(i.summary).includes(t)?1:0);
 return {item:i,fit:score.every(Boolean)?score.reduce((n,s)=>n+s,0):-1}
 }).filter(x=>x.fit>=0).sort((a,b)=>b.fit-a.fit).map(x=>x.item)
 }
 return {id:feed.provider,version:1,mode:embedded?'file':'http',base:home.href,items,channels,search,
 get:id=>items.find(x=>x.id===id),
 playback(id){const i=items.find(x=>x.id===id);if(!i)throw Error('Unknown FLAK title');return {url:i.src,type:i.mime,seconds:i.seconds,poster:i.portrait||i.poster}}}
}
global.FlakProvider={connect};
})(window);
