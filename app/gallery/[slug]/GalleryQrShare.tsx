"use client";
import { useEffect, useState } from 'react';
import { galleryQr } from '@/lib/gallery/qr';
export default function GalleryQrShare({slug}:{slug?:string}){
 const [url,setUrl]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{setUrl(window.location.origin+(slug?'/gallery/'+slug:window.location.pathname))},[slug]);
 let matrix:boolean[][]|null=null;try{if(url)matrix=galleryQr(url)}catch{}
 const path=matrix?.map((row,y)=>row.map((on,x)=>on?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'').join('')).join('');
 function download(){
  if(!path)return;
  const blob=new Blob(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="900" height="900"><rect width="45" height="45" fill="white"/><path d="'+path+'" fill="black"/></svg>'],{type:'image/svg+xml'});
  const src=URL.createObjectURL(blob);const a=document.createElement('a');a.href=src;a.download='chirag-gallery-qr.svg';a.click();setTimeout(()=>URL.revokeObjectURL(src),2000);
 }
 return <section className="mt-8 grid items-center gap-6 border border-[#ded6c9] bg-[#fbfaf7] p-6 sm:grid-cols-[1fr_180px]">
  <div><h2 className="font-serif text-2xl">Share the gallery</h2>
   <p className="mt-2 text-sm text-[#827c72]">Guests scan the code or open the link, then enter the event password. Share the password separately.</p>
   <div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={!url} onClick={async()=>{try{await navigator.clipboard.writeText(url);setNotice('Link copied.')}catch{setNotice('Copy the link below.')}}} className="border px-4 py-2 text-sm">Copy link</button><button type="button" disabled={!matrix} onClick={download} className="border px-4 py-2 text-sm">Save QR card</button></div>
   <a href={url||undefined} className="mt-3 block break-all text-xs underline">{url}</a><p role="status" className="text-xs">{notice}</p>
  </div>
  {matrix?<svg viewBox="0 0 45 45" className="mx-auto w-full max-w-[180px] bg-white" shapeRendering="crispEdges" role="img" aria-label="Event gallery QR code"><rect width="45" height="45" fill="white"/><path d={path} fill="black"/></svg>:<p className="text-xs">QR unavailable for this URL. Share the link instead.</p>}
 </section>
}
