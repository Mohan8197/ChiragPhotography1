import { NextRequest } from 'next/server';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { admin, body, checked, fail, HttpError, json, mediaFields, matcherConfigured, passwordHash, safeFields, service, signedMedia } from '@/lib/gallery/server';
import { BUCKET, cleanText, MAX_BYTES, MIME_EXT, PAGE_SIZE, UUID, uniqueIds } from '@/lib/gallery/shared';
export const runtime='nodejs';
export const dynamic='force-dynamic';

export async function GET(req:NextRequest){
 try{
  const db=await admin(req);
  const id=req.nextUrl.searchParams.get('id');
  if(!id){
   const galleries=checked(await db.from('studio_galleries').select(safeFields).order('created_at',{ascending:false}).limit(500));
   return json({galleries,matcherConfigured:matcherConfigured()});
  }
  if(!UUID.test(id))throw new HttpError('Invalid gallery.');
  const gallery=checked(await db.from('studio_galleries').select(safeFields).eq('id',id).single());
  if(req.nextUrl.searchParams.get('export')==='1'){
   const selections=checked(await db.from('studio_gallery_selections').select('guest_name,photo_ids,favourites,updated_at').eq('gallery_id',id).order('updated_at',{ascending:false}).limit(1000));
   const ids=[...new Set(selections.flatMap(s=>[...s.photo_ids,...s.favourites]))];
   const names=new Map<string,string>();
   for(let i=0;i<ids.length;i+=100){
    const rows=checked(await db.from('studio_gallery_media').select('id,name').eq('gallery_id',id).eq('ready',true).in('id',ids.slice(i,i+100)));
    rows.forEach(r=>names.set(r.id,r.name));
   }
   return json({selections:selections.map(s=>({guest_name:s.guest_name,updated_at:s.updated_at,selected:s.photo_ids.map((id:string)=>({id,filename:names.get(id)||'(removed)'})),favourites:s.favourites.map((id:string)=>({id,filename:names.get(id)||'(removed)'}))}))});
  }
  const offset=Math.max(0,Math.min(100000,Number(req.nextUrl.searchParams.get('offset'))||0));
  const r=await db.from('studio_gallery_media').select(mediaFields,{count:'exact'}).eq('gallery_id',id).order('created_at',{ascending:false}).order('id').range(offset,offset+PAGE_SIZE-1);
  const media=await signedMedia(db,checked(r),true);
  const selections=checked(await db.from('studio_gallery_selections').select('guest_name,photo_ids,favourites,updated_at').eq('gallery_id',id).order('updated_at',{ascending:false}).limit(1000));
  return json({gallery,media,selections,total:r.count||0});
 }catch(e){return fail(e)}
}
export async function POST(req:NextRequest){
 try{
  const b=await body(req);
  const uploadKey=req.headers.get('x-gallery-upload-key');
  const db=uploadKey?service():await admin(req);
  if(uploadKey){
   if(!['prepare','finish'].includes(b.action)||typeof b.gallery_id!=='string'||!UUID.test(b.gallery_id)||!/^([0-9a-f]{64})$/.test(uploadKey))throw new HttpError('Invalid upload key.',403);
   const key=await db.from('studio_gallery_upload_keys').select('gallery_id').eq('gallery_id',b.gallery_id).eq('token_hash',createHash('sha256').update(uploadKey).digest('hex')).gt('expires_at',new Date().toISOString()).maybeSingle();
   if(key.error||!key.data)throw new HttpError('Upload key expired or invalid.',403);
  }
  if(b.action==='create'){
   const title=cleanText(b.title),customer=cleanText(b.customer);
   if(!title||!customer)throw new HttpError('Enter a gallery and customer name.');
   if(typeof b.password!=='string')throw new HttpError('Password required.');
   const projectId=cleanText(b.project_id);
   if(projectId){
    if(!UUID.test(projectId))throw new HttpError('Invalid project.');
    const p=await db.from('projects').select('id').eq('id',projectId).maybeSingle();
    if(p.error||!p.data)throw new HttpError('Project not found.');
   }
   const eventDate=cleanText(b.event_date,10);
   if(eventDate&&!/^\d{4}-\d{2}-\d{2}$/.test(eventDate))throw new HttpError('Invalid event date.');
   const gallery=checked(await db.from('studio_galleries').insert({slug:randomBytes(16).toString('hex'),title,customer,project_id:projectId||null,event_type:cleanText(b.event_type)||'Wedding',venue:cleanText(b.venue),event_date:eventDate||null,password_hash:passwordHash(b.password)}).select(safeFields).single());
   return json({gallery},201);
  }
  const id=b.gallery_id;
  if(typeof id!=='string'||!UUID.test(id))throw new HttpError('Invalid gallery.');
  const gallery=checked(await db.from('studio_galleries').select(safeFields).eq('id',id).single());
  if(b.action==='issue_upload_key'){
   const key=randomBytes(32).toString('hex'), expires_at=new Date(Date.now()+24*60*60*1000).toISOString();
   checked(await db.from('studio_gallery_upload_keys').upsert({gallery_id:id,token_hash:createHash('sha256').update(key).digest('hex'),expires_at},{onConflict:'gallery_id'}).select('gallery_id').single());
   return json({key,expires_at});
  }
  if(b.action==='revoke_upload_key'){
   checked(await db.from('studio_gallery_upload_keys').delete().eq('gallery_id',id).select('gallery_id'));
   return json({ok:true});
  }
  if(b.action==='settings'){
   if(typeof b.published!=='boolean'||typeof b.allow_downloads!=='boolean')throw new HttpError('Invalid settings.');
   const update:Record<string,unknown>={published:b.published,allow_downloads:b.allow_downloads};
   if(typeof b.face_search_enabled==='boolean'){
    if(b.face_search_enabled&&!matcherConfigured())throw new HttpError('No approved face search provider is configured.',503);
    update.face_search_enabled=b.face_search_enabled;
   }
   if(b.published!==gallery.published)update.access_version=randomUUID();
   if(typeof b.password==='string'&&b.password){update.password_hash=passwordHash(b.password);update.access_version=randomUUID()}
   return json({gallery:checked(await db.from('studio_galleries').update(update).eq('id',id).select(safeFields).single())});
  }
  if(b.action==='album'){
   const name=cleanText(b.name,60);
   if(!name||gallery.albums.includes(name)||gallery.albums.length>=60)throw new HttpError('Enter a unique album name (maximum 60 albums).');
   return json({gallery:checked(await db.from('studio_galleries').update({albums:[...gallery.albums,name]}).eq('id',id).select(safeFields).single())});
  }
  if(b.action==='move'){
   const ids=uniqueIds(b.ids);
   if(!gallery.albums.includes(b.album)||!ids.length)throw new HttpError('Choose media and an album.');
   checked(await db.from('studio_gallery_media').update({album:b.album}).eq('gallery_id',id).in('id',ids).select('id'));
   return json({ok:true});
  }
  if(b.action==='prepare'){
   const mime=b.mime,bytes=b.bytes;
   if(typeof mime!=='string'||!Object.hasOwn(MIME_EXT,mime)||!Number.isSafeInteger(bytes)||bytes<=0||bytes>MAX_BYTES)throw new HttpError('Unsupported file or file exceeds 50 MB.');
   const name=cleanText(b.name,200).replace(/[\x00-\x1f\x7f/\\]/g,'_');
   if(!name||!gallery.albums.includes(b.album))throw new HttpError('Choose a filename and album.');
   const mediaId=randomUUID(),prefix=id+'/'+mediaId;
   const original_path=prefix+'/original.'+MIME_EXT[mime];
   const preview_path=mime.startsWith('image/')?prefix+'/preview.jpg':null;
   checked(await db.from('studio_gallery_media').insert({id:mediaId,gallery_id:id,name,album:b.album,mime,bytes,original_path,preview_path}).select('id').single());
   const bucket=db.storage.from(BUCKET);
   const original=checked(await bucket.createSignedUploadUrl(original_path));
   const preview=preview_path?checked(await bucket.createSignedUploadUrl(preview_path)):null;
   return json({id:mediaId,original:{path:original_path,token:original.token},preview:preview&&{path:preview_path,token:preview.token}});
  }
  if(b.action==='finish'||b.action==='delete'){
   if(typeof b.media_id!=='string'||!UUID.test(b.media_id))throw new HttpError('Invalid media.');
   const row=checked(await db.from('studio_gallery_media').select(mediaFields).eq('gallery_id',id).eq('id',b.media_id).single());
   const bucket=db.storage.from(BUCKET);
   if(b.action==='finish'){
    const files=checked(await bucket.list(id+'/'+row.id,{limit:10}));
    const original=files.find(f=>f.name===row.original_path.split('/').at(-1));
    const preview=files.find(f=>f.name==='preview.jpg');
    if(!original||Number(original.metadata?.size)!==Number(row.bytes)||original.metadata?.mimetype!==row.mime||(row.preview_path&&(!preview||preview.metadata?.mimetype!=='image/jpeg'||!Number(preview.metadata?.size)||Number(preview.metadata?.size)>MAX_BYTES)))throw new HttpError('Upload incomplete or file metadata does not match. Remove the pending item and retry.',409);
    checked(await db.from('studio_gallery_media').update({ready:true}).eq('gallery_id',id).eq('id',row.id).select('id'));
    return json({ok:true});
   }
   // Hide immediately; a failed storage deletion leaves a recoverable pending row.
   checked(await db.from('studio_gallery_media').update({ready:false}).eq('gallery_id',id).eq('id',row.id).select('id'));
   checked(await bucket.remove([row.original_path,...(row.preview_path?[row.preview_path]:[])]));
   checked(await db.from('studio_gallery_media').delete().eq('gallery_id',id).eq('id',row.id).select('id'));
   return json({ok:true});
  }
  throw new HttpError('Unknown gallery action.');
 }catch(e){return fail(e)}
}
