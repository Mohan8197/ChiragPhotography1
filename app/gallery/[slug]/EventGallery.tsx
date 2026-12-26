"use client";
import { useCallback, useEffect, useState } from 'react';
import GalleryQrShare from './GalleryQrShare';
import AiPhotoDiscovery from './AiPhotoDiscovery';
import { PAGE_SIZE, type Gallery, type Media, type Selection } from '@/lib/gallery/shared';
type GuestGallery=Pick<Gallery,'title'|'event_type'|'event_date'|'venue'|'allow_downloads'|'albums'> & {face_search_enabled?:boolean; matcher_privacy_url?:string};
async function request(slug:string,query='',data?:object){
 const r=await fetch('/api/event-gallery/'+slug+query,{method:data?'POST':'GET',headers:{'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined,cache:'no-store'});
 const b=await r.json();if(!r.ok)throw new Error(b.error||'Gallery unavailable.');return b;
}
export default function EventGallery({slug}:{slug:string}){
 const [gallery,setGallery]=useState<GuestGallery|null>(null),[locked,setLocked]=useState(false),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [media,setMedia]=useState<Media[]>([]),[offset,setOffset]=useState(0),[total,setTotal]=useState(0),[password,setPassword]=useState('');
 const [selection,setSelection]=useState<Selection>({guest_name:'',photo_ids:[],favourites:[]}),[filter,setFilter]=useState('All'),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [lightbox,setLightbox]=useState<Media|null>(null),[matched,setMatched]=useState<Media[]|null>(null);
 const load=useCallback(async(at=0,restore=false,album="All")=>{
  const r=await request(slug,'?offset='+at+'&album='+encodeURIComponent(album));
  if(r.locked){setLocked(true);setGallery(null);setMedia([]);return}
  setLocked(false);setGallery(r.gallery);setMedia(r.media);setOffset(at);setTotal(r.total);
  if(restore)setSelection(r.selection||{guest_name:'',photo_ids:[],favourites:[]});
 },[slug]);
 useEffect(()=>{load(0,true).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[load]);
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');setNotice('');try{await fn()}catch(e){setError(e instanceof Error?e.message:'Something went wrong.')}finally{setBusy(false)}}
 function toggle(key:'photo_ids'|'favourites',id:string){setSelection(s=>({...s,[key]:s[key].includes(id)?s[key].filter(x=>x!==id):[...s[key],id]}));setNotice('Changes not yet submitted.')}
 async function download(id:string){await run(async()=>{const r=await request(slug,'?download='+id);const a=document.createElement('a');a.href=r.url;a.referrerPolicy='no-referrer';a.click()})}
 const btn='border border-[#d8d0c4] px-4 py-2 text-sm disabled:opacity-40';
 const primary='bg-[#30251f] px-4 py-3 text-sm text-white disabled:opacity-40';
 const visible=matched?matched.filter(m=>filter==='All'||m.album===filter):media;
 return <main className="min-h-screen bg-[#f7f4ed] text-[#30251f]">
  <header className="border-b bg-[#fbfaf7] px-5 py-5"><a href="/" className="font-serif text-xl tracking-[.12em]">CHIRAG PHOTOGRAPHY</a></header>
  <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
   {error&&<p role="alert" className="mb-4 border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
   {loading?<p role="status">Opening gallery…</p>:locked?<form className="mx-auto max-w-md space-y-4 border bg-white p-8" onSubmit={e=>{e.preventDefault();void run(async()=>{await request(slug,'',{action:'unlock',password});setPassword('');await load(0,true)})}}><h1 className="font-serif text-3xl">Private event gallery</h1><p className="text-sm text-[#827c72]">Enter the password provided by the studio.</p><label className="block text-sm">Gallery password<input required type="password" autoComplete="current-password" className="mt-2 w-full border p-3" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className={primary+' w-full'} disabled={busy}>Open gallery</button></form>:gallery?<div className="space-y-7">
    <section className="bg-[#211c19] p-10 text-center text-white sm:py-20"><p className="text-xs uppercase tracking-[.2em] text-[#d6bd8c]">{gallery.event_type}{gallery.event_date?' · '+gallery.event_date:''}</p><h1 className="mt-4 font-serif text-5xl sm:text-7xl">{gallery.title}</h1>{gallery.venue&&<p className="mt-4 text-sm">{gallery.venue}</p>}</section>
    {gallery.face_search_enabled&&<AiPhotoDiscovery privacyUrl={gallery.matcher_privacy_url} onMatch={async selfie=>{const result=await request(slug,'',{action:'face_search',selfie,consent:true});setFilter('All');setMatched(result.media);return result.media.length}}/>}
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-serif text-3xl">{matched?'Your possible matches':'The collection'}</h2><p className="text-sm text-[#827c72]">{matched?matched.length+' matches':total+' photographs and films'}</p></div><div className="flex gap-2"><select aria-label="Filter by album" className={btn+' bg-white'} value={filter} onChange={e=>{const a=e.target.value;setFilter(a);if(!matched)void run(()=>load(0,false,a))}}><option>All</option>{gallery.albums.map(a=><option key={a}>{a}</option>)}</select>{matched?<button className={btn} onClick={()=>{setMatched(null);setFilter("All");void run(()=>load(0))}}>Show all photos</button>:<button className={btn} disabled={busy} onClick={()=>void run(()=>load(offset,false,filter))}>Refresh</button>}</div></div>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{visible.map(m=><article key={m.id} className="overflow-hidden border bg-white">
     {m.url&&m.mime.startsWith('image/')?<button className="block w-full" onClick={()=>setLightbox(m)}><img loading="lazy" src={m.url} referrerPolicy="no-referrer" alt={m.name} className="aspect-[4/5] w-full object-cover"/></button>:m.url?<video className="aspect-[4/5] w-full bg-black" src={m.url} controls preload="none"/>:<div className="grid aspect-[4/5] place-content-center p-4 text-center text-xs text-[#827c72]">Video playback unavailable</div>}
     <div className="space-y-2 p-3"><p className="truncate text-xs" title={m.name}>{m.name}</p><p className="text-xs text-[#827c72]">{m.album}</p>{m.mime.startsWith('image/')&&<div className="flex flex-wrap gap-2"><button aria-pressed={selection.photo_ids.includes(m.id)} className={btn+(selection.photo_ids.includes(m.id)?' bg-[#30251f] text-white':'')} onClick={()=>toggle('photo_ids',m.id)}>{selection.photo_ids.includes(m.id)?'Selected':'Select'}</button><button aria-label="Favourite" aria-pressed={selection.favourites.includes(m.id)} className={btn} onClick={()=>toggle('favourites',m.id)}>{selection.favourites.includes(m.id)?'♥':'♡'}</button></div>}{gallery.allow_downloads&&<button disabled={busy} className="text-xs underline" onClick={()=>void download(m.id)}>Download original</button>}</div>
    </article>)}</div>
    {!visible.length&&<p className="border p-8 text-center text-sm">{matched?'No matches found. You can still browse all photos.':'No media on this page in the selected album.'}</p>}
    {!matched&&<div className="flex items-center gap-3"><button disabled={busy||!offset} className={btn} onClick={()=>void run(()=>load(Math.max(0,offset-PAGE_SIZE),false,filter))}>Previous</button><span className="text-xs">{total?offset+1:0}–{Math.min(offset+PAGE_SIZE,total)} of {total}</span><button disabled={busy||offset+PAGE_SIZE>=total} className={btn} onClick={()=>void run(()=>load(offset+PAGE_SIZE,false,filter))}>Next</button></div>}
    <form className="space-y-3 border bg-white p-5" onSubmit={e=>{e.preventDefault();void run(async()=>{await request(slug,'',{action:'selection',...selection});setNotice('Your selection has been saved and submitted to the studio.')})}}><h3 className="font-serif text-2xl">Your album shortlist</h3><p className="text-sm">{selection.photo_ids.length} selected · {selection.favourites.length} favourites</p><label className="block text-sm">Your name<input required className="mt-1 w-full max-w-md border p-2" value={selection.guest_name} onChange={e=>setSelection({...selection,guest_name:e.target.value})}/></label><button disabled={busy} className={primary}>Submit selection</button><p role="status" className="text-sm">{notice}</p></form>
    <GalleryQrShare slug={slug}/>
   </div>:<p className="text-center">This gallery is unavailable.</p>}
  </div>
  {lightbox&&<div role="dialog" aria-modal="true" aria-label={lightbox.name} className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4"><button autoFocus className="mb-3 bg-white px-4 py-2" onClick={()=>setLightbox(null)}>Close ×</button><img className="max-h-[80vh] max-w-full object-contain" src={lightbox.url||''} referrerPolicy="no-referrer" alt={lightbox.name}/></div>}
 </main>
}
