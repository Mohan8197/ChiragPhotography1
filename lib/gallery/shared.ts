export const MIME_EXT: Record<string,string> = {
  'image/jpeg':'jpg','image/png':'png','image/webp':'webp',
  'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov',
};
export const MAX_BYTES = 50 * 1024 * 1024;
export const PAGE_SIZE = 48;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SLUG = /^[0-9a-f]{32}$/;
export const BUCKET = 'studio-private-gallery';
export type Gallery = {
 id:string; slug:string; title:string; customer:string; project_id:string|null;
 event_type:string; event_date:string|null; venue:string|null; published:boolean;
 allow_downloads:boolean; face_search_enabled:boolean; albums:string[];
};
export type Media = {
 id:string; name:string; album:string; mime:string; bytes:number; url:string|null; ready?:boolean;
};
export type Selection = {guest_name:string;photo_ids:string[];favourites:string[]; updated_at?:string};
export function cleanText(value:unknown,max=120) {
  return typeof value==='string' ? value.trim().slice(0,max) : '';
}
export function uniqueIds(value:unknown):string[] {
  if (!Array.isArray(value) || value.length>2000 || !value.every(v=>typeof v==='string' && UUID.test(v))) throw new Error('Invalid photo selection.');
  return [...new Set(value)];
}
