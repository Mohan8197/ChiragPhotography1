import { readdir, stat, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
const { GALLERY_UPLOAD_KEY, GALLERY_ID, GALLERY_WATCH_DIR, GALLERY_SITE_URL, GALLERY_ALBUM='Highlights', NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }=process.env;
if(!GALLERY_UPLOAD_KEY||!GALLERY_ID||!GALLERY_WATCH_DIR||!GALLERY_SITE_URL||!NEXT_PUBLIC_SUPABASE_URL||!NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)throw new Error('See docs/GALLERY_SETUP.md for required local environment variables.');
const site=new URL(GALLERY_SITE_URL);
if(site.protocol!=='https:'&&site.hostname!=='localhost')throw new Error('Use HTTPS for the studio upload API.');
const dir=resolve(GALLERY_WATCH_DIR), statePath=join(dir,'.chirag-upload-'+GALLERY_ID+'.json');
const db=createClient(NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const saved=JSON.parse(await readFile(statePath,'utf8').catch(()=> '{}'));
const completed=new Set(saved.hashes||[]);
const stable=new Map();
const mimes={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
async function api(action,body){
 const r=await fetch(new URL('/api/studio-galleries',site),{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-Gallery-Upload-Key':GALLERY_UPLOAD_KEY},body:JSON.stringify({action,gallery_id:GALLERY_ID,...body}),signal:AbortSignal.timeout(30000)});
 const d=await r.json();if(!r.ok)throw new Error(d.error||'Upload API failed');return d;
}
async function upload(name,path,mime){
 const data=await readFile(path);
 if(!data.length||data.length>50*1024*1024)throw new Error('File exceeds 50 MB or is empty');
 const hash=createHash('sha256').update(data).digest('hex');
 if(completed.has(hash))return;
 const base=await sharp(data,{limitInputPixels:100_000_000}).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).flatten({background:'#fff'}).jpeg({quality:84}).toBuffer();
 const metadata=await sharp(base).metadata();
 const size=Math.max(12,Math.round(metadata.width*.028));
 const mark=Buffer.from('<svg width="'+metadata.width+'" height="'+metadata.height+'"><text x="'+(metadata.width-12)+'" y="'+(metadata.height-12)+'" font-size="'+size+'" font-family="sans-serif" font-weight="bold" text-anchor="end" fill="white" stroke="black" stroke-width=".4">CHIRAG PHOTOGRAPHY</text></svg>');
 const preview=await sharp(base).composite([{input:mark}]).jpeg({quality:83}).toBuffer();
 const job=await api('prepare',{name,mime,bytes:data.length,album:GALLERY_ALBUM});
 for(const [target,buffer,type] of [[job.original,data,mime],[job.preview,preview,'image/jpeg']]){
  const {error}=await db.storage.from('studio-private-gallery').uploadToSignedUrl(target.path,target.token,buffer,{contentType:type});
  if(error)throw new Error(error.message);
 }
 await api('finish',{media_id:job.id});
 completed.add(hash);await writeFile(statePath,JSON.stringify({hashes:[...completed]}),{mode:0o600});console.log('Uploaded:',name);
}
console.log('Watching',dir,'for settled JPG/PNG/WebP files. Press Ctrl+C to stop.');
while(true){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  if(!entry.isFile())continue;
  const ext=entry.name.split('.').at(-1).toLowerCase(),mime=mimes[ext];if(!mime)continue;
  const path=join(dir,entry.name),s=await stat(path).catch(()=>null);if(!s)continue;
  const stamp=s.size+':'+s.mtimeMs;
  if(stable.get(entry.name)===stamp){
   try{await upload(entry.name,path,mime);stable.set(entry.name,'done:'+stamp)}catch(e){console.error('Upload paused for',entry.name,':',e.message);stable.set(entry.name,'failed:'+stamp)}
  }else if(!['done:'+stamp,'failed:'+stamp].includes(stable.get(entry.name)))stable.set(entry.name,stamp);
 }
 await new Promise(r=>setTimeout(r,2500));
}
