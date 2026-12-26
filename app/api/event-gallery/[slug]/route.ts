import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { attemptScope, body, checked, cookieName, fail, HttpError, json, mediaFields, matcherConfigured, publicGallery, readSession, service, sessionToken, signedMedia, verifyPassword } from '@/lib/gallery/server';
import { BUCKET, cleanText, PAGE_SIZE, SLUG, UUID, uniqueIds } from '@/lib/gallery/shared';
export const runtime='nodejs';
export const dynamic='force-dynamic';
type Ctx={params:Promise<{slug:string}>};
async function context(req:NextRequest,ctx:Ctx){
 const {slug}=await ctx.params;
 if(!SLUG.test(slug))throw new HttpError('Gallery unavailable.',404);
 const db=service();
 const result=await db.from('studio_galleries').select('*').eq('slug',slug).eq('published',true).maybeSingle();
 if(result.error)throw new HttpError('Gallery temporarily unavailable.',503);
 if(!result.data)throw new HttpError('Gallery unavailable.',404);
 const gallery=result.data;
 return {db,gallery,slug,guest:readSession(req,slug,gallery.id,gallery.access_version)};
}
export async function GET(req:NextRequest,ctx:Ctx){
 try{
  const {db,gallery,guest}=await context(req,ctx);
  if(!guest)return json({locked:true});
  const download=req.nextUrl.searchParams.get('download');
  if(download){
   if(!gallery.allow_downloads)throw new HttpError('Downloads are disabled for this event.',403);
   if(!UUID.test(download))throw new HttpError('Invalid media.');
   const row=checked(await db.from('studio_gallery_media').select('original_path,name').eq('id',download).eq('gallery_id',gallery.id).eq('ready',true).single());
   return json({url:checked(await db.storage.from(BUCKET).createSignedUrl(row.original_path,60,{download:row.name})).signedUrl});
  }
  const offset=Math.floor(Math.max(0,Math.min(100000,Number(req.nextUrl.searchParams.get('offset'))||0)));
  const album=req.nextUrl.searchParams.get('album');
  let query=db.from('studio_gallery_media').select(mediaFields,{count:'exact'}).eq('gallery_id',gallery.id).eq('ready',true);
  if(album&&gallery.albums.includes(album))query=query.eq('album',album);
  const r=await query.order('created_at',{ascending:false}).order('id').range(offset,offset+PAGE_SIZE-1);
  const media=await signedMedia(db,checked(r),gallery.allow_downloads);
  const selection=await db.from('studio_gallery_selections').select('guest_name,photo_ids,favourites').eq('gallery_id',gallery.id).eq('guest_id',guest).maybeSingle();
  if(selection.error)throw new HttpError('Unable to load your selection.',503);
  return json({gallery:publicGallery(gallery),media,total:r.count||0,selection:selection.data});
 }catch(e){return fail(e)}
}
export async function POST(req:NextRequest,ctx:Ctx){
 try{
  const {db,gallery,slug,guest}=await context(req,ctx);
  const b=await body(req);
  if(b.action==='unlock'){
   // Throttle requests by event and the trusted platform IP header.
   const ip=req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()||'unknown';
   const scope=attemptScope(slug,ip);
   const allowed=checked(await db.rpc('studio_gallery_try_unlock',{p_scope:scope}));
   if(!allowed)throw new HttpError('Too many attempts. Please wait 15 minutes.',429);
   if(!verifyPassword(b.password,gallery.password_hash))throw new HttpError('Incorrect gallery password.',401);
   // Successful guests on shared event Wi-Fi must not exhaust the failed-password budget.
   await db.from('studio_gallery_attempts').delete().eq('scope',scope);
   const response=json({ok:true});
   response.cookies.set(cookieName(slug),sessionToken(gallery.id,gallery.access_version,guest||randomUUID()),{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path:'/api/event-gallery/'+slug,maxAge:7*86400});
   return response;
  }
  if(!guest)throw new HttpError('Unlock this gallery first.',401);
  if(b.action==='face_search'){
   if(!gallery.face_search_enabled||!matcherConfigured())throw new HttpError('Face matching is not enabled for this event.',503);
   if(b.consent!==true||typeof b.selfie!=='string'||b.selfie.length>1500000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.selfie))throw new HttpError('A consented JPEG selfie is required.');
   const rate=checked(await db.rpc('studio_gallery_try_unlock',{p_scope:attemptScope(slug,'face:'+guest)}));
   if(!rate)throw new HttpError('Too many searches. Try again later.',429);
   // This contract is deliberately opt-in: a configured provider must be vetted and
   // discard selfies and temporary photo URLs. The application does not store selfies.
   const candidates=checked(await db.from('studio_gallery_media').select(mediaFields).eq('gallery_id',gallery.id).eq('ready',true).like('mime','image/%').order('id').limit(1001));
   if(candidates.length>1000)throw new HttpError('This event requires an indexed matching provider. Browse the gallery instead.',409);
   if(!candidates.length)return json({media:[]});
   const previews=await signedMedia(db,candidates,false);
   const allowed=previews.filter(m=>m.url);
   let response:Response;
   try{
    response=await fetch(process.env.GALLERY_MATCHER_URL!,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+process.env.GALLERY_MATCHER_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({gallery_id:gallery.id,selfie:b.selfie,photos:allowed.map(m=>({id:m.id,url:m.url}))}),signal:AbortSignal.timeout(25000),cache:'no-store'});
   }catch{throw new HttpError('Matching provider is temporarily unavailable.',503)}
   if(!response.ok)throw new HttpError('Matching provider is temporarily unavailable.',503);
   const match=await response.json().catch(()=>null);
   if(!match||!Array.isArray(match.photo_ids)||match.photo_ids.length>1000)throw new HttpError('Invalid matching response.',502);
   const ids=new Set(match.photo_ids.filter((v:unknown)=>typeof v==='string'));
   return json({media:allowed.filter(m=>ids.has(m.id))});
  }
  if(b.action==='selection'){
   const name=cleanText(b.guest_name,100);
   if(!name)throw new HttpError('Enter your name so the studio can identify your shortlist.');
   const photoIds=uniqueIds(b.photo_ids),favourites=uniqueIds(b.favourites);
   const ids=[...new Set([...photoIds,...favourites])];
   // Chunk IN clauses to avoid URL length limits.
   let valid=0;
   for(let i=0;i<ids.length;i+=100){
    const rows=checked(await db.from('studio_gallery_media').select('id').eq('gallery_id',gallery.id).eq('ready',true).like('mime','image/%').in('id',ids.slice(i,i+100)));
    valid+=rows.length;
   }
   if(valid!==ids.length)throw new HttpError('Some selected photographs are no longer available. Refresh and update your shortlist.',409);
   checked(await db.from('studio_gallery_selections').upsert({gallery_id:gallery.id,guest_id:guest,guest_name:name,photo_ids:photoIds,favourites,updated_at:new Date().toISOString()},{onConflict:'gallery_id,guest_id'}).select('guest_id').single());
   return json({ok:true});
  }
  throw new HttpError('Unknown action.');
 }catch(e){return fail(e)}
}
