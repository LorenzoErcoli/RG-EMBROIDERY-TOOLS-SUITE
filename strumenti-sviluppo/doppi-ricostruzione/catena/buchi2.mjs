// Dove l'originale è cucito e la mia versione no: zone, area, posizione. Solo conti. Argomenti: file, [raggio mm].
import { readFileSync } from 'node:fs';
const D='dati/';
const orig=JSON.parse(readFileSync(D+'primo-caso-punti.json','utf8')).oggetti[1].punti;
const C=0.25,cella=(x,y)=>`${Math.floor(x/C)},${Math.floor(y/C)}`;
const segna=(P,S)=>{for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])/1000;if(l>12)continue;const n=Math.max(1,Math.ceil(l/0.1));for(let q=0;q<=n;q++)S.add(cella((a[0]+(b[0]-a[0])*q/n)/1000,(a[1]+(b[1]-a[1])*q/n)/1000));}};
const O=new Set();segna(orig,O);
for(const f of process.argv.slice(2)){const {oggetti}=JSON.parse(readFileSync(f,'utf8'));const M=new Set();for(const o of oggetti)segna(o.punti,M);
 const R=Number(process.env.R??2);// tre celle: 0,5 mm attorno
 const vicino=(cx,cy)=>{for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)if(M.has(`${cx+i},${cy+j}`))return true;return false;};
 const man=new Set();for(const c of O){const [x,y]=c.split(',').map(Number);if(!vicino(x,y))man.add(c);}
 const vis=new Set(),zone=[];for(const c of man){if(vis.has(c))continue;const st=[c];vis.add(c);let n=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;while(st.length){const k=st.pop();n++;const [x,y]=k.split(',').map(Number);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const q=`${x+i},${y+j}`;if(man.has(q)&&!vis.has(q)){vis.add(q);st.push(q);}}}zone.push({a:n*C*C,x0:x0*C,x1:(x1+1)*C,y0:y0*C,y1:(y1+1)*C});}
 zone.sort((a,b)=>b.a-a.a);console.log(f,'zone cucite nell\'originale e vuote qui:',zone.length,'area',zone.reduce((s,z)=>s+z.a,0).toFixed(1),'mm2');console.log(zone.filter(z=>z.y1-z.y0>=Number(process.env.LMIN??0)).slice(0,Number(process.env.QUANTE??20)).map(z=>`${z.a.toFixed(1)}mm2 x ${z.x0.toFixed(1)}-${z.x1.toFixed(1)} y ${z.y0.toFixed(1)}-${z.y1.toFixed(1)}`).join(' | '));}
