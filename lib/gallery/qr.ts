// QR Model 2, version 5-L, byte mode, mask 0. Fixed version keeps the
// encoder self-contained; the supported gallery URLs fit in 106 bytes.
export function galleryQr(value:string):boolean[][]{
 const bytes=new TextEncoder().encode(value);
 if(bytes.length>106)throw new Error('Link too long for printable QR. Use the production gallery URL.');
 const bits:number[]=[];
 const push=(v:number,n:number)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
 push(4,4);push(bytes.length,8);for(const b of bytes)push(b,8);
 push(0,Math.min(4,864-bits.length));while(bits.length%8)bits.push(0);
 const data:number[]=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>2*a+b,0));
 for(let i=0;data.length<108;i++)data.push(i%2?17:236);
 const mul=(x:number,y:number)=>{let z=0;while(y){if(y&1)z^=x;y>>>=1;x<<=1;if(x&256)x^=285}return z};
 let gen=[1],root=1;
 for(let i=0;i<26;i++){const next=Array(gen.length+1).fill(0);gen.forEach((v,j)=>{next[j]^=v;next[j+1]^=mul(v,root)});gen=next;root=mul(root,2)}
 const rem=[...data,...Array(26).fill(0)];
 for(let i=0;i<data.length;i++){const factor=rem[i];for(let j=0;j<gen.length;j++)rem[i+j]^=mul(gen[j],factor)}
 const words=[...data,...rem.slice(108)];
 const n=37, m=Array.from({length:n},()=>Array<boolean>(n).fill(false)), fixed=Array.from({length:n},()=>Array<boolean>(n).fill(false));
 function set(x:number,y:number,on:boolean){if(x>=0&&x<n&&y>=0&&y<n){m[y][x]=on;fixed[y][x]=true}}
 for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const r=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,r!==2&&r!==4)}
 for(let i=8;i<n-8;i++){set(i,6,i%2===0);set(6,i,i%2===0)}
 for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(30+dx,30+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
 const fmt=0x77c4,bit=(i:number)=>(fmt>>>i&1)!==0;
 for(let i=0;i<=5;i++)set(8,i,bit(i));
 set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));
 for(let i=9;i<15;i++)set(14-i,8,bit(i));
 for(let i=0;i<8;i++)set(n-1-i,8,bit(i));
 for(let i=8;i<15;i++)set(8,n-15+i,bit(i));
 set(8,n-8,true);
 let cursor=0,up=true;
 for(let right=n-1;right>=1;right-=2){
  if(right===6)right--;
  for(let i=0;i<n;i++){const y=up?n-1-i:i;for(let x=right;x>=right-1;x--){if(fixed[y][x])continue;const b=cursor<words.length*8?((words[cursor>>3]>>>(7-(cursor&7)))&1)!==0:false;cursor++;m[y][x]=b!==((x+y)%2===0)}}
  up=!up;
 }
 return m;
}
