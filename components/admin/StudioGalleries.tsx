"use client";
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { BUCKET, MAX_BYTES, MIME_EXT, PAGE_SIZE, type Gallery, type Media, type Selection } from '@/lib/gallery/shared';
import GalleryQrShare from '@/app/gallery/[slug]/GalleryQrShare';
type Project={id:string;project_name:string;customer_name?:string;event_type:string|null};
const field='mt-1 w-full border border-[#ded8ce] bg-white px-3 py-2 text-sm';
const button='border border-[#ded8ce] px-3 py-2 text-sm disabled:opacity-40';
const primary='bg-[#30251f] px-4 py-3 text-sm text-white disabled:opacity-40';
async function api(query='',payload?:object){
 const {data}=await supabase.auth.getSession();
 if(!data.session)throw new Error('Sign in again.');
 const response=await fetch('/api/studio-galleries'+query,{method:payload?'POST':'GET',headers:{Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'},body:payload?JSON.stringify(payload):undefined,cache:'no-store'});
 const result=await response.json();
 if(!response.ok)throw new Error(result.error||'Gallery request failed.');
 return result;
}
async function makePreview(file:File):Promise<Blob>{
 const src=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=src;await img.decode();
  const scale=Math.min(1,1600/Math.max(img.width,img.height));const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  const c=canvas.getContext('2d');if(!c)throw new Error('Image preview unavailable.');
  c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(img,0,0,canvas.width,canvas.height);
  const size=Math.max(12,Math.round(canvas.width*0.028));c.font=size+'px sans-serif';c.textAlign='right';c.textBaseline='bottom';
  c.shadowColor='black';c.shadowBlur=4;c.fillStyle='rgba(255,255,255,0.86)';c.fillText('CHIRAG PHOTOGRAPHY',canvas.width-12,canvas.height-12);
  return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Unable to create preview.')),'image/jpeg',0.83));
 }finally{URL.revokeObjectURL(src)}
}
function newPassword(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')}
export default function StudioGalleries({projects}:{projects:Project[]}){
 const [galleries,setGalleries]=useState<Gallery[]>([]),[gallery,setGallery]=useState<Gallery|null>(null);
 const [media,setMedia]=useState<Media[]>([]),[selections,setSelections]=useState<Selection[]>([]),[offset,setOffset]=useState(0),[total,setTotal]=useState(0);
 const [creating,setCreating]=useState(false),[form,setForm]=useState({title:'',customer:'',project_id:'',event_type:'Wedding',event_date:'',venue:'',password:''});
 const [password,setPassword]=useState(''),[album,setAlbum]=useState('Highlights'),[albumName,setAlbumName]=useState(''),[search,setSearch]=useState('');
 const [matcherReady,setMatcherReady]=useState(false);
 const [uploadKey,setUploadKey]=useState("");
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('');
 const refresh=useCallback(async()=>{const r=await api();setGalleries(r.galleries);setMatcherReady(r.matcherConfigured)},[]);
 const detail=useCallback(async(id:string,at=0)=>{const r=await api('?id='+id+'&offset='+at);setGallery(r.gallery);setMedia(r.media);setSelections(r.selections);setTotal(r.total);setOffset(at)},[]);
 useEffect(()=>{refresh().catch(e=>setError(e.message))},[refresh]);
 async function run(fn:()=>Promise<void>){setBusy(true);setError('');setStatus('');try{await fn()}catch(e){setError(e instanceof Error?e.message:'Operation failed.')}finally{setBusy(false)}}
 async function upload(files:FileList|null){
  if(!gallery||!files?.length)return;const list=Array.from(files),id=gallery.id;
  await run(async()=>{
   const failures:string[]=[];let completed=0;
   for(let i=0;i<list.length;i++){
    const file=list[i];let preparedId:string|undefined;
    try{
     if(!Object.hasOwn(MIME_EXT,file.type)||file.size>MAX_BYTES||!file.size)throw new Error('Unsupported/over 50 MB');
     setStatus('Uploading '+(i+1)+' of '+list.length+' — '+file.name);
     const preview=file.type.startsWith('image/')?await makePreview(file):null;
     const result=await api('',{action:'prepare',gallery_id:id,album,name:file.name,mime:file.type,bytes:file.size});
     preparedId=result.id;
     const original=await supabase.storage.from(BUCKET).uploadToSignedUrl(result.original.path,result.original.token,file,{contentType:file.type});
     if(original.error)throw original.error;
     if(preview){const p=await supabase.storage.from(BUCKET).uploadToSignedUrl(result.preview.path,result.preview.token,preview,{contentType:'image/jpeg'});if(p.error)throw p.error}
     await api('',{action:'finish',gallery_id:id,media_id:result.id});completed++;
    }catch(e){failures.push(file.name+': '+(e instanceof Error?e.message:'Upload failed'));if(preparedId)await api('',{action:'delete',gallery_id:id,media_id:preparedId}).catch(()=>{})}
   }
   await detail(id);setStatus(completed+' of '+list.length+' uploaded.');if(failures.length)setError(failures.join('; '));
  });
 }
 const shown=galleries.filter(g=>(g.title+' '+g.customer+' '+(g.venue||'')).toLowerCase().includes(search.toLowerCase()));
 return <section className="space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-serif text-3xl">Customer galleries</h2><p className="mt-1 text-sm text-[#827c72]">Private event collections and album shortlists</p></div><button disabled={busy} className={primary} onClick={()=>{setCreating(!creating);setForm({...form,password:newPassword()})}}>+ Create gallery</button></div>
  {error&&<p role="alert" className="border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}{status&&<p role="status" className="border bg-[#f7f4ed] p-3 text-sm">{status}</p>}
  {creating&&<form className="space-y-3 border bg-white p-5" onSubmit={e=>{e.preventDefault();void run(async()=>{const r=await api('',{action:'create',...form});setCreating(false);setStatus('Draft created. Share the password separately: '+form.password);await refresh();await detail(r.gallery.id);setForm({...form,title:'',customer:'',password:''})})}}>
   <label className="block text-sm">Existing project<select className={field} value={form.project_id} onChange={e=>{const p=projects.find(p=>p.id===e.target.value);setForm({...form,project_id:e.target.value,...(p?{title:p.project_name,customer:p.customer_name||'',event_type:p.event_type||'Wedding'}:{})})}}><option value="">No linked project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.project_name}</option>)}</select></label>
   <div className="grid gap-3 sm:grid-cols-2">{(['title','customer','event_type','event_date','venue','password'] as const).map(k=><label key={k} className="text-sm capitalize">{k.replace('_',' ')}<input className={field} type={k==='event_date'?'date':'text'} required={['title','customer','password'].includes(k)} minLength={k==='password'?12:undefined} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}</div>
   <p className="text-xs">Save the password securely. The studio cannot retrieve it later, only reset it.</p><button disabled={busy} className={primary}>Create private draft</button>
  </form>}
  <input aria-label="Search galleries" placeholder="Search galleries" className={field} value={search} onChange={e=>setSearch(e.target.value)}/>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{shown.map(g=><button key={g.id} disabled={busy} onClick={()=>{setAlbum('Highlights');setPassword('');setUploadKey('');void run(()=>detail(g.id))}} className={'border bg-white p-5 text-left '+(gallery?.id===g.id?'border-[#8b7658]':'border-[#ded8ce]')}><span className="text-xs text-[#8b7658]">{g.published?'Published':'Draft'}</span><h3 className="mt-2 font-serif text-xl">{g.title}</h3><p className="text-sm">{g.customer} · {g.event_type}</p><span className="mt-3 block text-xs">Manage media and access →</span></button>)}</div>
  {!shown.length&&<p className="text-sm text-[#827c72]">No galleries found. Create a private draft to get started.</p>}
  {gallery&&<div className="space-y-6 border bg-white p-5">
   <div className="flex justify-between gap-2"><h3 className="font-serif text-2xl">{gallery.title}</h3><button className={button} disabled={busy} onClick={()=>setGallery(null)}>Close</button></div>
   <form className="space-y-3 border p-4" onSubmit={e=>{e.preventDefault();void run(async()=>{await api('',{action:'settings',gallery_id:gallery.id,published:gallery.published,allow_downloads:gallery.allow_downloads,face_search_enabled:gallery.face_search_enabled,password});setStatus(password?'Settings saved; new password: '+password:'Access settings saved.');setPassword('');await refresh();await detail(gallery.id,offset)})}}>
    <h4 className="font-serif text-xl">Access settings</h4>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={gallery.published} onChange={e=>setGallery({...gallery,published:e.target.checked})}/> Publish gallery</label>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={gallery.allow_downloads} onChange={e=>setGallery({...gallery,allow_downloads:e.target.checked})}/> Allow full-resolution downloads and video playback</label>
    <label className="flex items-start gap-2 text-sm"><input type="checkbox" disabled={!matcherReady} checked={gallery.face_search_enabled} onChange={e=>setGallery({...gallery,face_search_enabled:e.target.checked})}/> Enable opt-in face search for this event (only after confirming participant consent and provider privacy terms).</label>
    {!matcherReady&&<p className="text-xs text-[#827c72]">Face matching is not connected. No selfies will be uploaded.</p>}
    <label className="block text-sm">Reset password (optional)<input className={field} value={password} minLength={12} onChange={e=>setPassword(e.target.value)} autoComplete="new-password"/></label>
    <button type="button" disabled={busy} className={button} onClick={()=>setPassword(newPassword())}>Generate password</button> <button disabled={busy} className={primary}>Save access settings</button>
   </form>
   <GalleryQrShare slug={gallery.slug}/>
   <div className="space-y-3 border p-4"><h4 className="font-serif text-xl">Upload media</h4><label className="block text-sm">Album<select className={field} value={album} onChange={e=>setAlbum(e.target.value)}>{gallery.albums.map(a=><option key={a}>{a}</option>)}</select></label>
    <form className="flex gap-2" onSubmit={e=>{e.preventDefault();void run(async()=>{await api('',{action:'album',gallery_id:gallery.id,name:albumName});setAlbum(albumName.trim());setAlbumName('');await detail(gallery.id,offset)})}}><input className={field} placeholder="New album name" required value={albumName} onChange={e=>setAlbumName(e.target.value)}/><button disabled={busy} className={button}>Create album</button></form>
    <label className="block text-sm">Upload photos or videos<input type="file" multiple accept={Object.keys(MIME_EXT).join(',')} disabled={busy} className={field} onChange={e=>{void upload(e.target.files);e.target.value=''}}/></label>
    <label className="block text-sm">Capture from phone camera<input type="file" capture="environment" accept="image/jpeg,image/png,image/webp" disabled={busy} className={field} onChange={e=>{void upload(e.target.files);e.target.value=''}}/></label>
    <p className="text-xs">Up to 50 MB per file. On upload, photos get a watermarked preview. Videos are only visible to guests when downloads are enabled.</p>
   </div>
   <div className="space-y-3 border p-4"><h4 className="font-serif text-xl">Live camera folder sync</h4><p className="text-xs">Use the studio desktop uploader with a folder receiving tethered-camera JPGs. The upload key expires after 24 hours and can only upload to this event.</p><div className="flex flex-wrap gap-2"><button disabled={busy} className={button} onClick={()=>void run(async()=>{const r=await api('',{action:'issue_upload_key',gallery_id:gallery.id});setUploadKey(r.key);setStatus('Upload key generated. The previous key no longer works.')})}>Generate upload key</button><button disabled={busy} className={button} onClick={()=>void run(async()=>{await api('',{action:'revoke_upload_key',gallery_id:gallery.id});setUploadKey('');setStatus('Upload key revoked.')})}>Revoke key</button></div>{uploadKey&&<div className="space-y-1 break-all bg-[#f7f4ed] p-3 text-xs"><div>Gallery ID: {gallery.id}</div><div>Upload key: {uploadKey}</div><p>Copy securely now; the key cannot be recovered later.</p></div>}</div>
   <div className="flex items-center justify-between"><h4 className="font-serif text-xl">Media ({total})</h4><button disabled={busy} className={button} onClick={()=>void run(()=>detail(gallery.id,offset))}>Refresh</button></div>
   <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{media.map(m=><article key={m.id} className="min-w-0 border p-2">{m.url&&m.mime.startsWith('image/')?<img src={m.url} className="aspect-square w-full object-cover" alt={m.name}/>:m.url?<video src={m.url} className="aspect-square w-full" controls preload="none"/>:<div className="grid aspect-square place-content-center bg-neutral-100 text-xs">{m.ready?'Preview unavailable':'Pending upload'}</div>}<p className="truncate text-xs" title={m.name}>{m.name}</p><select aria-label={'Album for '+m.name} className={field} value={m.album} disabled={busy} onChange={e=>void run(async()=>{await api('',{action:'move',gallery_id:gallery.id,ids:[m.id],album:e.target.value});await detail(gallery.id,offset)})}>{gallery.albums.map(a=><option key={a}>{a}</option>)}</select><button type="button" className="mt-2 text-xs text-red-700" disabled={busy} onClick={()=>{if(confirm('Remove this media permanently?'))void run(async()=>{await api('',{action:'delete',gallery_id:gallery.id,media_id:m.id});await detail(gallery.id,Math.max(0,Math.min(offset,total-2)))})}}>Remove</button></article>)}</div>
   <div className="flex items-center gap-3"><button className={button} disabled={busy||offset===0} onClick={()=>void run(()=>detail(gallery.id,Math.max(0,offset-PAGE_SIZE)))}>Previous</button><span className="text-xs">{total?offset+1:0}–{Math.min(total,offset+PAGE_SIZE)} of {total}</span><button className={button} disabled={busy||offset+PAGE_SIZE>=total} onClick={()=>void run(()=>detail(gallery.id,offset+PAGE_SIZE))}>Next</button></div>
   <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-serif text-xl">Submitted shortlists ({selections.length})</h4><button disabled={busy||!selections.length} className={button} onClick={()=>void run(async()=>{const result=await api('?id='+gallery.id+'&export=1');const u=URL.createObjectURL(new Blob([JSON.stringify(result.selections,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='album-shortlists.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)})}>Export filenames</button></div>
   {selections.map((s,i)=><div key={i} className="border p-3 text-sm"><strong>{s.guest_name}</strong> · {s.photo_ids.length} selected · {s.favourites.length} favourites <button className={button} onClick={()=>{const data=JSON.stringify(s,null,2);const u=URL.createObjectURL(new Blob([data],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='selection-'+(i+1)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}}>Export IDs</button></div>)}
  </div>}
 </section>
}
