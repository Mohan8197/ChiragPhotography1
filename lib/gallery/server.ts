import { createClient } from '@supabase/supabase-js';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { BUCKET, type Gallery, type Media } from './shared';

export class HttpError extends Error { constructor(message:string, public status=400){super(message)} }
export const safeFields='id,slug,title,customer,project_id,event_type,event_date,venue,published,allow_downloads,face_search_enabled,albums';
export const mediaFields='id,name,album,mime,bytes,original_path,preview_path,ready';
export function service(){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) throw new HttpError('Gallery storage is not configured. Contact the studio.',503);
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
export type DB=ReturnType<typeof service>;
export function checked<T>(result:{data:T;error:unknown}):NonNullable<T>{
  if(result.error || result.data==null) throw new HttpError('Gallery storage is unavailable. Check the migration and storage setup.',503);
  return result.data as NonNullable<T>;
}
export async function admin(req:NextRequest){
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if(!token) throw new HttpError('Sign in again.',401);
  const db=service();
  const {data,error}=await db.auth.getUser(token);
  if(error||!data.user) throw new HttpError('Sign in again.',401);
  const profile=checked(await db.from('profiles').select('role').eq('id',data.user.id).single());
  if(!['owner','admin'].includes(profile.role)) throw new HttpError('Studio admin access required.',403);
  return db;
}
export function json(data:unknown,status=200){
 return NextResponse.json(data,{status,headers:{'Cache-Control':'no-store, private','Referrer-Policy':'no-referrer'}});
}
export function fail(e:unknown){
 if(e instanceof HttpError)return json({error:e.message},e.status);
 return json({error:'Unable to complete the gallery request.'},500);
}
export async function body(req:NextRequest){
 if(!req.headers.get('content-type')?.includes('application/json')) throw new HttpError('Expected JSON.');
 const b=await req.json().catch(()=>null);
 if(!b||typeof b!=='object'||Array.isArray(b)) throw new HttpError('Invalid request.');
 return b;
}
export function passwordHash(password:string){
 if(password.length<12||password.length>128)throw new HttpError('Use a 12–128 character gallery password.');
 const salt=randomBytes(16).toString('hex');
 return salt+':'+scryptSync(password,salt,32).toString('hex');
}
export function verifyPassword(password:string,hash:string){
 if(typeof password!=='string'||password.length>128)return false;
 try {const [salt,digest]=hash.split(':');const a=Buffer.from(digest,'hex');return a.length===32&&timingSafeEqual(a,scryptSync(password,salt,32));}catch{return false}
}
function secret(){
 const s=process.env.GALLERY_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!s||s.length<32)throw new HttpError('Gallery session signing is not configured.',503);
 return s;
}
export const cookieName=(slug:string)=>'cg_'+slug;
const signature=(data:string)=>createHmac('sha256',secret()).update(data).digest('base64url');
export function sessionToken(galleryId:string,version:string,guest:string){
 const data=Buffer.from(JSON.stringify({galleryId,version,guest,exp:Date.now()+7*86400000})).toString('base64url');
 return data+'.'+signature(data);
}
export function readSession(req:NextRequest,slug:string,galleryId:string,version:string):string|null{
 const raw=req.cookies.get(cookieName(slug))?.value;
 if(!raw)return null;
 try {
  const [data,sig,extra]=raw.split('.');if(extra||!data||!sig)return null;
  const expected=Buffer.from(signature(data)),actual=Buffer.from(sig);
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;
  const p=JSON.parse(Buffer.from(data,'base64url').toString());
  return p.galleryId===galleryId&&p.version===version&&p.exp>Date.now()&&/^[0-9a-f-]{36}$/i.test(p.guest)?p.guest:null;
 }catch{return null}
}
export function attemptScope(slug:string,ip:string){return signature('unlock:'+slug+':'+ip)}
type MediaRow=Omit<Media,"url"> & {original_path:string;preview_path:string|null};
export async function signedMedia(db:DB,rows:MediaRow[],allowOriginalVideo:boolean){
 const paths=rows.map(r=>r.preview_path||(allowOriginalVideo&&!r.mime.startsWith('image/')?r.original_path:null));
 const unique=paths.filter((p):p is string=>!!p);
 const urls=unique.length?checked(await db.storage.from(BUCKET).createSignedUrls(unique,600)):[];
 const byPath=new Map(urls.map(v=>[v.path,v.signedUrl]));
 return rows.map((r,i)=>({id:r.id,name:r.name,album:r.album,mime:r.mime,bytes:r.bytes,ready:r.ready,url:paths[i]?byPath.get(paths[i]!)||null:null}));
}
export function matcherConfigured(){
  try { return !!process.env.GALLERY_MATCHER_TOKEN && new URL(process.env.GALLERY_MATCHER_URL||'').protocol==='https:' && new URL(process.env.GALLERY_MATCHER_PRIVACY_URL||'').protocol==='https:'; } catch { return false; }
}
export function publicGallery(g:Gallery){return {title:g.title,event_type:g.event_type,event_date:g.event_date,venue:g.venue,allow_downloads:g.allow_downloads,face_search_enabled:g.face_search_enabled&&matcherConfigured(),matcher_privacy_url:g.face_search_enabled&&matcherConfigured()?process.env.GALLERY_MATCHER_PRIVACY_URL:null,albums:g.albums}}
