(function(){
const pc=n=>{const w=String(n).trim().split(/\s+/);return(w.length>1?w.map(x=>x[0]).join(''):String(n).slice(0,2)).toUpperCase()};
const kode=(p,s,k)=>pc(p)+' SEM'+s+' '+k;
const kn=k=>String(k).replace(/ S$/,' Siang').replace(/ M$/,' Malam');
const isB=()=>window.cloudRole==='bendahara';
const kb=k=>k.ro?(k.sumSaldo||0):sum(k,'in')-sum(k,'out');
const km=k=>k.ro?(k.sumN||0):k.members.length;
let nav={p:null,s:null},htab='trx',hper=10,hpage=0;
let sopen=false,sq='';
/* ===== Tabel riwayat (Beranda) ===== */
const num=n=>new Intl.NumberFormat('id-ID').format(n);
const p2=n=>String(n).padStart(2,'0');
const iso=d=>{const t=new Date(d);return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())};
const umur=d=>{const m=Math.max(0,(Date.now()-new Date(d))/6e4);if(m<1)return 'baru';if(m<60)return Math.floor(m)+'m';const j=m/60;if(j<24)return Math.floor(j)+'j';const h=j/24;if(h<30)return Math.floor(h)+'h';if(h<365)return Math.floor(h/30)+'bln';return Math.floor(h/365)+'th'};
const wkKey=d=>{const t=new Date(d);t.setHours(0,0,0,0);t.setDate(t.getDate()-(t.getDay()+6)%7);return iso(t)};
const HT=[['trx','Transaksi'],['day','Hari'],['week','Minggu'],['mon','Bulan']];
const HK={day:iso,week:wkKey,mon:d=>iso(d).slice(0,7)};
const HL={trx:'Tanggal',day:'Tanggal',week:'Mulai',mon:'Bulan'};
function grup(R,kf){const m={};R.forEach(b=>{const k=kf(b.x.d),g=m[k]||(m[k]={k,n:0,net:0,ks:{},last:0});g.n++;g.net+=b.x.t==='out'?-b.x.n:b.x.n;g.ks[b.k.name]=1;const t=new Date(b.x.d).getTime();if(t>g.last)g.last=t});return Object.keys(m).map(k=>m[k]).sort((a,b)=>a.k<b.k?1:-1)}
const sgn=(n,o)=>`<td class="r ${o?'out':'in'}">${o?'−':'+'}${num(n)}</td>`;
function riwayat(R){
  const A=htab==='trx'?R:grup(R,HK[htab]),tot=A.length,pages=Math.max(1,Math.ceil(tot/hper));
  hpage=Math.max(0,Math.min(hpage,pages-1));
  const a=hpage*hper,pg=A.slice(a,a+hper);
  const rows=pg.map(z=>{
    if(htab!=='trx'){const kl=Object.keys(z.ks);return `<tr><td class="tl">${esc(z.k)}</td><td>${z.n} trx</td><td>${kl.length===1?esc(kl[0]):kl.length+' kelas'}</td>${sgn(Math.abs(z.net),z.net<0)}<td class="r mu">${umur(z.last)}</td></tr>`}
    const k=z.k,x=z.x,o=x.t==='out',mb=k.members.find(m=>m.id===x.m),idc=o?'<span class="ct">Catatan</span>':esc((mb&&mb.pid)||String(x.id).slice(0,8).toUpperCase());
    return `<tr class="ptr" data-act="ptx" data-k="${esc(k.id)}" data-id="${esc(x.id)}"><td class="tl">${iso(x.d)}</td><td>${idc}</td><td>${esc(k.name)}</td>${sgn(x.n,o)}<td class="r mu">${umur(x.d)}</td></tr>`}).join('');
  const tabs='<div class="htabs">'+HT.map(t=>`<button class="${htab===t[0]?'on':''}" data-act="htab" data-id="${t[0]}">${t[1]}</button>`).join('')+'</div>';
  const bar=`<div class="hbar"><span>${tot?(a+1)+' – '+(a+pg.length):0} dari ${tot} baris</span><select id="hpp" aria-label="Baris per halaman">${[10,25,50].map(n=>`<option value="${n}" ${hper===n?'selected':''}>${n} per halaman</option>`).join('')}</select></div>`;
  const tb=tot?`<div class="card htc"><div class="hsc"><table class="ht"><thead><tr><th>${HL[htab]}</th><th>${htab==='trx'?'ID':'Trx'}</th><th>Kelas</th><th class="r">${htab==='trx'?'Jumlah':'Bersih'}</th><th class="r">Umur</th></tr></thead><tbody>${rows}</tbody></table></div></div>`:'<div class="card"><div class="empty">Belum ada transaksi.</div></div>';
  const pb=(v,t)=>`<button class="pgb" data-act="hpg" data-id="${v}">${t}</button>`;
  const nv=pages>1?`<div class="pg"><span>${hpage>0?pb('new','Terbaru')+pb('prev','Lebih baru'):''}</span><span>${hpage<pages-1?pb('next','Lebih lama')+pb('old','Terlama'):''}</span></div>`:'';
  return tabs+bar+tb+nv}
/* ===== Grafik saldo gaya Decred (anak tangga) ===== */
const D=864e5;
const BL=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const sod=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
const BK={
  day:t=>sod(t),
  week:t=>{const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d.getTime()},
  mon:t=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth(),1).getTime()},
  year:t=>new Date(new Date(t).getFullYear(),0,1).getTime()
};
function series(all,g){
  let run=0;const pts=[];
  all.forEach(x=>{
    const t=new Date(x.d).getTime();run+=x.t==='out'?-x.n:x.n;
    const k=g==='trx'?t:BK[g](t),L=pts[pts.length-1];
    if(L&&L[0]===k)L[1]=run;else pts.push([k,run])});
  return pts}
function at(pts,t){let v=0;for(let i=0;i<pts.length;i++){if(pts[i][0]<=t)v=pts[i][1];else break}return v}
function stepD(pts,x0,x1,X,Y){
  let v=at(pts,x0),d='M'+X(x0)+' '+Y(v);
  pts.forEach(p=>{if(p[0]>x0&&p[0]<=x1){d+='H'+X(p[0])+'V'+Y(p[1]);v=p[1]}});
  return d+'H'+X(x1)}
function nice(max,min){
  const r=(max-min)||1,raw=r/4,m=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/m,s=(f<=1?1:f<=2?2:f<=5?5:10)*m;
  const lo=Math.floor(min/s)*s,hi=Math.ceil(max/s)*s,a=[];
  for(let v=lo;v<=hi+s/2;v+=s)a.push(v);
  if(a.length<2)a.push(lo+s);
  return a}
const r1=n=>String(Math.round(n*10)/10).replace('.',',');
const sh=v=>{const a=Math.abs(v),s=v<0?'-':'';if(a>=1e9)return s+r1(a/1e9)+'M';if(a>=1e6)return s+r1(a/1e6)+'jt';if(a>=1e3)return s+r1(a/1e3)+'rb';return s+a};
const dl=(t,span)=>{const d=new Date(t);if(span<2*D)return p2(d.getHours())+'.'+p2(d.getMinutes());if(span>400*D)return BL[d.getMonth()]+' '+d.getFullYear();return p2(d.getDate())+' '+BL[d.getMonth()]};
const dlf=(t,jam)=>{const d=new Date(t);return p2(d.getDate())+' '+BL[d.getMonth()]+' '+d.getFullYear()+(jam?' '+p2(d.getHours())+'.'+p2(d.getMinutes()):'')};
const ICF='<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICX='<svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let cz={g:'day',zoom:'all',a:0,b:1,fs:false,all:[],pts:[],dom:[0,1],v:null,w:0};
function dcZoom(z){
  cz.zoom=z;
  const sp=cz.dom[1]-cz.dom[0],ZS={year:365*D,mon:30*D,week:7*D,day:D};
  if(z==='all'||!ZS[z]||ZS[z]>=sp){cz.a=0;cz.b=1}else{cz.b=1;cz.a=1-ZS[z]/sp}}
function dcInit(all){
  cz.all=all;
  if(all.length){const f=new Date(all[0].d).getTime(),l=new Date(all[all.length-1].d).getTime();cz.dom=[sod(f)-D,Math.max(Date.now(),l)]}
  if(cz.zoom)dcZoom(cz.zoom);
  dcDraw()}
function dcBtn(){document.querySelectorAll('#dcw [data-z]').forEach(b=>b.classList.toggle('on',b.dataset.z===cz.zoom))}
function dcMain(){
  const m=document.getElementById('dcm');if(!m)return;
  const W=m.clientWidth||320,H=cz.fs?Math.max(220,innerHeight-360):230,L=46,R=12,T=12,B=24;
  const f0=cz.dom[0],sp=cz.dom[1]-f0,x0=f0+cz.a*sp,x1=f0+cz.b*sp,pts=cz.pts;
  let hi=at(pts,x0),lo=hi;
  pts.forEach(p=>{if(p[0]>x0&&p[0]<=x1){hi=Math.max(hi,p[1]);lo=Math.min(lo,p[1])}});
  const tk=nice(Math.max(hi,0),Math.min(lo,0)),ymx=tk[tk.length-1],ymn=tk[0];
  const X=t=>(L+(t-x0)/(x1-x0)*(W-L-R)).toFixed(1),Y=v=>(T+(ymx-v)/(ymx-ymn)*(H-T-B)).toFixed(1);
  const d=stepD(pts,x0,x1,X,Y);
  let g='';
  tk.forEach(v=>{g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="rgba(128,128,128,.28)"/><text x="'+(L-6)+'" y="'+(+Y(v)+4).toFixed(1)+'" text-anchor="end" font-size="11" fill="currentColor" opacity=".7">'+sh(v)+'</text>'});
  [[0,'start'],[1/3,'middle'],[2/3,'middle'],[1,'end']].forEach(a=>{const t=x0+a[0]*(x1-x0);g+='<text x="'+X(t)+'" y="'+(H-6)+'" text-anchor="'+a[1]+'" font-size="11" fill="currentColor" opacity=".7">'+dl(t,x1-x0)+'</text>'});
  m.innerHTML='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" style="display:block;touch-action:pan-y">'+g
    +'<path d="'+d+'V'+Y(0)+'H'+X(x0)+'Z" fill="#66cc6e"/>'
    +'<path d="'+d+'" fill="none" stroke="#2f9e44" stroke-width="2" stroke-linejoin="round"/>'
    +'<line x1="'+L+'" x2="'+L+'" y1="'+T+'" y2="'+(H-B)+'" stroke="rgba(128,128,128,.6)"/>'
    +'<line id="dcx" x1="'+L+'" x2="'+L+'" y1="'+T+'" y2="'+(H-B)+'" stroke="currentColor" stroke-width="1" stroke-dasharray="3 3" opacity="0"/></svg>';
  cz.v={x0,x1,L,R,W}}
function dcSl(){
  const s=document.getElementById('dcs');if(!s)return;
  const W=s.clientWidth||320,P=10,w=W-2*P,xa=P+cz.a*w,xb=P+cz.b*w,g=i=>s.querySelector('#'+i);
  if(!g('sl0'))return;
  g('sl0').setAttribute('width',Math.max(0,xa-P));
  g('sl1').setAttribute('x',xb);g('sl1').setAttribute('width',Math.max(0,P+w-xb));
  g('sh0').setAttribute('x',xa-6);g('sh1').setAttribute('x',xb-6);
  g('sbx').setAttribute('x',xa);g('sbx').setAttribute('width',Math.max(0,xb-xa))}
function dcSlBuild(){
  const s=document.getElementById('dcs');if(!s)return;
  const W=s.clientWidth||320,H=46,P=10,w=W-2*P,f0=cz.dom[0],sp=cz.dom[1]-f0,pts=cz.pts;
  let hi=0;pts.forEach(p=>{hi=Math.max(hi,p[1])});if(hi<=0)hi=1;
  const X=t=>(P+(t-f0)/sp*w).toFixed(1),Y=v=>(H-8-(v/hi)*(H-20)).toFixed(1);
  const d=stepD(pts,f0,cz.dom[1],X,Y);
  const hs='style="fill:var(--sf,#fff)" stroke="rgba(110,125,190,.95)" stroke-width="1.4"';
  s.innerHTML='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" style="display:block;touch-action:none">'
    +'<path d="'+d+'V'+Y(0)+'H'+X(f0)+'Z" fill="rgba(110,125,190,.35)"/>'
    +'<path d="'+d+'" fill="none" stroke="rgba(110,125,190,.8)" stroke-width="1.2"/>'
    +'<rect id="sl0" x="'+P+'" y="4" height="'+(H-8)+'" fill="rgba(128,128,128,.28)"/>'
    +'<rect id="sl1" y="4" height="'+(H-8)+'" fill="rgba(128,128,128,.28)"/>'
    +'<rect id="sbx" y="4" height="'+(H-8)+'" fill="none" stroke="rgba(110,125,190,.9)"/>'
    +'<rect id="sh0" y="6" width="12" height="'+(H-12)+'" rx="5" '+hs+'/>'
    +'<rect id="sh1" y="6" width="12" height="'+(H-12)+'" rx="5" '+hs+'/></svg>';
  dcSl()}
function dcBind(){
  const s=document.getElementById('dcs'),m=document.getElementById('dcm');
  if(s){
    let mode=null,sx=0,a0=0,b0=0;const P=10;
    const fr=e=>{const r=s.getBoundingClientRect();return(e.clientX-r.left-P)/(r.width-2*P)};
    s.addEventListener('pointerdown',e=>{
      const f=fr(e),w=s.clientWidth-2*P,ha=Math.abs(f-cz.a)*w,hb=Math.abs(f-cz.b)*w;
      if(ha<=22&&ha<=hb)mode='a';else if(hb<=22)mode='b';else if(f>cz.a&&f<cz.b)mode='m';else return;
      sx=f;a0=cz.a;b0=cz.b;try{s.setPointerCapture(e.pointerId)}catch(x){}e.preventDefault()});
    s.addEventListener('pointermove',e=>{
      if(!mode)return;const f=fr(e),mn=0.02;
      if(mode==='a')cz.a=Math.max(0,Math.min(f,cz.b-mn));
      else if(mode==='b')cz.b=Math.min(1,Math.max(f,cz.a+mn));
      else{let d=f-sx;d=Math.max(-a0,Math.min(1-b0,d));cz.a=a0+d;cz.b=b0+d}
      cz.zoom=null;dcSl();dcMain();dcBtn()});
    const end=()=>{mode=null};
    s.addEventListener('pointerup',end);s.addEventListener('pointercancel',end);
  }
  if(m){
    const mv=e=>{
      const v=cz.v;if(!v)return;
      const r=m.getBoundingClientRect();let px=e.clientX-r.left;
      px=Math.max(v.L,Math.min(v.W-v.R,px));
      const t=v.x0+(px-v.L)/(v.W-v.L-v.R)*(v.x1-v.x0),x=document.getElementById('dcx'),o=document.getElementById('dcv');
      if(x){x.setAttribute('x1',px);x.setAttribute('x2',px);x.setAttribute('opacity','.6')}
      if(o)o.textContent=dlf(t,cz.g==='trx'||(v.x1-v.x0)<2*D)+' · Rp'+num(at(cz.pts,t))};
    m.addEventListener('pointermove',mv);m.addEventListener('pointerdown',mv);
  }
}
function dcDraw(){
  const el=document.getElementById('dcw');if(!el)return;
  if(!cz.all.length){el.innerHTML='<div class="dch"><b>Saldo dari waktu ke waktu</b></div><div class="empty">Grafik muncul setelah ada transaksi.</div>';return}
  cz.pts=series(cz.all,cz.g);
  el.classList.toggle('fs',cz.fs);
  let bgc='';
  if(cz.fs){try{bgc=getComputedStyle(document.body).backgroundColor}catch(e){}if(!bgc||bgc==='rgba(0, 0, 0, 0)')bgc='#fff'}
  el.style.background=bgc;
  document.body.style.overflow=cz.fs?'hidden':'';
  const Z=[['all','Semua'],['year','Tahun'],['mon','Bulan'],['week','Minggu'],['day','Hari']],
        G=[['year','Tahun'],['mon','Bulan'],['week','Minggu'],['day','Hari'],['trx','Transaksi']];
  const bt=(k,a,l,on)=>'<button data-'+k+'="'+a+'" class="'+(on?'on':'')+'">'+l+'</button>';
  const cur=cz.pts.length?cz.pts[cz.pts.length-1][1]:0;
  el.innerHTML='<div class="dch"><b>Saldo dari waktu ke waktu</b><button class="dcf" data-fs="1" aria-label="Layar penuh">'+(cz.fs?ICX:ICF)+'</button></div>'
    +'<div class="dcl">Zoom</div><div class="dcg">'+Z.map(z=>bt('z',z[0],z[1],cz.zoom===z[0])).join('')+'</div>'
    +'<div class="dcl">Kelompok</div><div class="dcg">'+G.map(g=>bt('g',g[0],g[1],cz.g===g[0])).join('')+'</div>'
    +'<div class="dcv" id="dcv">Saldo kini Rp'+num(cur)+'</div><div id="dcm"></div><div id="dcs"></div>';
  el.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.z){dcZoom(b.dataset.z);dcDraw()}
    else if(b.dataset.g){cz.g=b.dataset.g;dcDraw()}
    else if(b.dataset.fs){cz.fs=!cz.fs;dcDraw()}};
  dcMain();dcSlBuild();dcBind();
  cz.w=el.clientWidth}
let rzT;
window.addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{const e=document.getElementById('dcw');if(e&&e.clientWidth!==cz.w)dcDraw()},150)});
/* ===== Header kartu putih (desain B) ===== */
function hmini(all){
  const pts=series(all,'trx'),f0=sod(new Date(all[0].d).getTime())-D,f1=Math.max(Date.now(),new Date(all[all.length-1].d).getTime());
  const W=190,H=150,L=6,R=6,T=8,B=24;
  let hi=0,lo=0;pts.forEach(p=>{hi=Math.max(hi,p[1]);lo=Math.min(lo,p[1])});if(hi<=lo)hi=lo+1;
  const X=t=>(L+(t-f0)/(f1-f0)*(W-L-R)).toFixed(1),Y=v=>(T+(hi-v)/(hi-lo)*(H-T-B)).toFixed(1);
  const d=stepD(pts,f0,f1,X,Y);
  let g='';[lo,(lo+hi)/2,hi].forEach(v=>{g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="rgba(128,128,128,.3)"/>'});
  return '<svg class="hrg" viewBox="0 0 '+W+' '+H+'">'+g
    +'<path d="'+d+'V'+Y(0)+'H'+X(f0)+'Z" fill="#66cc6e"/>'
    +'<path d="'+d+'" fill="none" stroke="#2f9e44" stroke-width="1.6"/>'
    +'<text x="'+L+'" y="'+(H-6)+'" font-size="11" fill="currentColor" opacity=".65">'+dl(f0,9*D)+'</text>'
    +'<text x="'+(W-R)+'" y="'+(H-6)+'" text-anchor="end" font-size="11" fill="currentColor" opacity=".65">'+dl(f1,9*D)+'</text></svg>'}
function hero(){
  const top=document.querySelector('#app .top'),hd=top&&top.closest('.hd');if(!hd)return;
  if(!hd.classList.contains('h2')){
    /* ambil dari variabel tema, bukan dari .hd: di Beranda .hd sengaja putih */
    let c0='';try{c0=getComputedStyle(document.documentElement).getPropertyValue('--hd').trim()}catch(e){}
    window.__hdbg=(c0&&c0!=='rgba(0, 0, 0, 0)')?c0:'#081540';
    hd.classList.add('h2')}
  top.style.background=window.__hdbg||'#081540';
  const fl=document.querySelector('#app .flow');if(fl&&!hd.contains(fl))fl.style.display='none';
  const tot=S.classes.reduce((x,k)=>x+kb(k),0),P=new Set(S.classes.map(k=>k.p)).size,mem=S.classes.reduce((x,k)=>x+km(k),0);
  const all=[];S.classes.forEach(k=>k.tx.forEach(x=>all.push(x)));
  /* kelas lain (ro) untuk bendahara: pakai total dari ringkasan */
  let tin=0,tout=0,nin=0,nout=0;
  S.classes.forEach(k=>{if(k.ro){tin+=k.sumIn||0;tout+=k.sumOut||0;nin+=k.cntIn||0;nout+=k.cntOut||0}
    else k.tx.forEach(x=>{if(x.t==='in'){tin+=x.n||0;nin++}else if(x.t==='out'){tout+=x.n||0;nout++}})});
  const K=kr(),ks=new Intl.NumberFormat('id-ID',{maximumFractionDigits:2}).format(K.r);
  const st=(l,v,n)=>'<div class="kst"><div class="ksl">'+l+'</div><div class="ksv"><span>Rp</span>'+v+'</div><div class="ksn">'+n+'</div></div>';
  const old=document.getElementById('hrc');if(old)old.remove();
  const c=document.createElement('div');c.id='hrc';c.className='hrc';
  c.innerHTML='<h1 class="ktt">Kas Seluruh Kelas</h1><div class="kgr">'
    +st('Saldo',(tot<0?'−':'')+num(Math.abs(tot)),'≈ '+esc(usd(tot)))
    +st('Pemasukan',num(tin),nin?nin+' setoran':'')
    +st('Pengeluaran',num(tout),nout?nout+' pengeluaran':'')
    +st('Kurs per US$',esc(ks),esc(K.d||''))
    +'</div><div class="hrf">Prodi <b>'+P+'/8</b> · Kelas <b>'+S.classes.length+'</b> · Mahasiswa <b>'+mem+'</b></div>';
  hd.after(c);
  if(!hd._ob){
    hd._ob=new MutationObserver(()=>{clearTimeout(hd._t);hd._t=setTimeout(()=>{if(document.body.contains(hd)){try{hero()}catch(e){}}},80)});
    hd._ob.observe(hd,{subtree:true,childList:true,characterData:true})}
}
/* Tema awal: terang. Pilihan Otomatis/Terang/Gelap tetap sama. */
if(!S.theme){S.theme='light';try{applyTheme()}catch(e){}}
/* Warna ikut tema (satu paket): Terang = biru, Gelap = oranye.
   Otomatis mengikuti HP: terang jadi biru, gelap jadi oranye.
   Oranye dengan latar terang tidak bisa dipilih. */
const gelapOS=()=>{try{return !!(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)}catch(e){return false}};
const gelap=()=>{const t=S.theme||'light';return t==='dark'||(t==='auto'&&gelapOS())};
function aw(){
  const r=document.documentElement;
  if(gelap())r.setAttribute('data-warna','oranye');else r.removeAttribute('data-warna');
  try{const h=getComputedStyle(r).getPropertyValue('--hd').trim(),m=document.querySelector('meta[name="theme-color"]');if(m&&h)m.setAttribute('content',h)}catch(e){}
}
try{aw()}catch(e){}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{setTimeout(()=>{try{aw()}catch(e){}},60)})}catch(e){}
function mig(){S.classes.forEach(k=>{if(k.p)return;const m=/^(\S+) SEM(\d+) (.+)$/.exec(k.name||'');if(m){k.p=m[1];k.sem=+m[2];k.kl=m[3]}else{k.p=k.name;k.sem=1;k.kl='A1 S';k.name=kode(k.p,1,'A1 S')}})}
/* ===== Pencarian Beranda ===== */
const pub=(k,x)=>{const mb=k.members.find(m=>m.id===x.m);return x.t==='out'||!mb?String(x.note||''):'Iuran '+(mb.pid||'mahasiswa')+(x.w?' ('+x.w+' mgg)':'')};
function blocks(){const a=[];S.classes.forEach(k=>k.tx.forEach(x=>a.push([k,x])));a.sort((p,q)=>new Date(p[1].d)-new Date(q[1].d));return a.map((z,i)=>({k:z[0],x:z[1],n:i+1}))}
function hl(t,q){t=String(t);const i=t.toLowerCase().indexOf(q);if(i<0||!q)return esc(t);return esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+q.length))+'</mark>'+esc(t.slice(i+q.length))}
function rs(){
  const o=document.getElementById('psr');if(!o)return;
  const L=o.querySelector('.srl'),q=sq.trim().toLowerCase();
  if(!q){L.innerHTML='<div class="srh">Cari ID atau keterangan.</div>';return}
    const H=blocks().filter(b=>pub(b.k,b.x).toLowerCase().includes(q)||String(b.k.name).toLowerCase().includes(q)).reverse().slice(0,60);
  L.innerHTML='<div class="srh">'+H.length+' hasil di semua kelas</div>'+(H.map(b=>{const x=b.x,out=x.t==='out',lb=pub(b.k,x);
    return '<div class="srr" data-k="'+esc(b.k.id)+'" data-t="'+esc(x.id||'')+'" data-n="'+b.n+'"><span class="grow"><div class="nm">'+hl(lb,q)+'</div><div style="margin-top:4px"><span class="srk '+(/ M$/.test(String(b.k.kl||b.k.name))?'m':'s')+'">'+hl(b.k.name,q)+'</span></div></span><span class="srv"><div class="'+(out?'out':'in')+'">'+(out?'−':'+')+rp(x.n)+'</div><div class="mu sm" style="margin-top:2px">'+tgl(x.d)+'</div></span></div>'}).join('')||'<div class="srh">Tidak ada hasil.</div>');
}
function opensr(){
  if(document.getElementById('psr'))return;
  const top=document.querySelector('#app .top'),o=document.createElement('div');o.id='psr';
  let bg='#081540',bb='#fff',tx='#111';
  try{if(top){const c=getComputedStyle(top).backgroundColor;if(c&&c!=='rgba(0, 0, 0, 0)')bg=c}
    const b=getComputedStyle(document.body);bb=b.backgroundColor;tx=b.color;if(!bb||bb==='rgba(0, 0, 0, 0)')bb='#fff'}catch(e){}
  o.style.background=bb;o.style.color=tx;
  o.innerHTML='<div class="srb" style="background:'+bg+'"><div class="srf"><svg viewBox="0 0 24 24" width="22" height="22"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2.2" fill="none"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><input id="sri" type="search" placeholder="Cari ID atau keterangan" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="srx" aria-label="Tutup"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div></div><div class="srl"></div>';
  document.body.appendChild(o);sopen=true;
  const i=o.querySelector('#sri');i.value=sq;rs();
  i.addEventListener('input',()=>{sq=i.value;rs()});
  o.querySelector('.srx').addEventListener('click',closesr);
  o.querySelector('.srl').addEventListener('click',e=>{
    const r=e.target.closest('.srr');if(!r)return;
    window.dispatchEvent(new CustomEvent('treasury:openblock',{detail:{kelas:r.dataset.k,tx:r.dataset.t,blok:+r.dataset.n}}));
  });
  setTimeout(()=>{try{i.focus()}catch(e){}},50);
}
function closesr(){const o=document.getElementById('psr');if(o)o.remove();sopen=false;sq=''}
/* ===== Beranda ===== */
function post(){
  const t=document.querySelector('#app .tiles');if(!t)return;
  document.querySelectorAll('#app [data-act="loginopen"],#app [data-act="logout"]').forEach(x=>x.remove());
  const pad=t.parentElement,h2=t.previousElementSibling,hint=t.nextElementSibling;
  const P=[...new Set(S.classes.map(k=>k.p))];
  if(nav.p&&!P.includes(nav.p))nav={p:null,s:null};
  const ks=S.classes.filter(k=>(!nav.p||k.p===nav.p)&&(!nav.s||k.sem===nav.s));
  const bal=a=>a.reduce((x,k)=>x+kb(k),0),mem=a=>a.reduce((x,k)=>x+km(k),0);
  const row=(act,id,nm,cells,v,lk)=>`<tr${lk?' class="lk"':` class="ptr" data-act="${act}" data-id="${esc(id)}"`}><td class="tl">${nm}${lk?' <span class="mu">🔒</span>':''}</td>${cells.map(x=>`<td class="r">${x}</td>`).join('')}<td class="r">${rp(v)}</td></tr>`;
  let rows='',head,title,tip;
  if(!nav.p){title='Prodi';head=['Nama','Kelas','Mhs'];/* prodi yang sudah ada isinya di atas */
P.map((p,i)=>{const a=S.classes.filter(k=>k.p===p);return{p,i,a,v:bal(a),m:mem(a)}}).sort((x,y)=>(y.v-x.v)||(y.m-x.m)||(x.i-y.i)).forEach(z=>{rows+=row('navp',z.p,esc(z.p),[z.a.length,z.m],z.v)});tip=''}
  else if(!nav.s){title=esc(nav.p);head=['Semester','Kelas','Mhs'];for(let i=1;i<=8;i++){const a=S.classes.filter(k=>k.p===nav.p&&k.sem===i);if(a.length||admin)rows+=row('navs',i,'Semester '+i,[a.length,mem(a)],bal(a))}tip='Ketuk semester untuk memilih kelas.'}
  else{title=esc(nav.p)+' · Semester '+nav.s;head=['Kelas','Mhs'];const a=ks.slice().sort((x,y)=>x.kl<y.kl?-1:1);a.forEach(k=>{rows+=row(admin?'open':'mhsclass',k.id,esc(kn(k.kl)),[km(k)],kb(k),k.ro)});tip=isB()?'Hanya kelasmu yang bisa dibuka. Kelas lain terkunci.':admin?'Mode admin aktif. Ketuk kelas untuk mengelola.':'Ketuk kelasmu untuk bayar iuran.'}
  const add=admin&&!isB()?'<button class="g kadd" data-act="newfocus">+ Tambah kelas</button>':'';
  t.innerHTML=(rows?`<div class="hsc"><table class="ht kt"><thead><tr>${head.map((h,i)=>`<th${i?' class="r"':''}>${h}</th>`).join('')}<th class="r">Saldo</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty">Belum ada kelas.</div>')+add;
  h2.innerHTML=(nav.p?'<button class="g" data-act="navup" style="margin-right:8px">‹</button>':'')+title;
  if(hint){hint.textContent=tip;hint.style.display=tip?'':'none'}
  t.className='ptab'+(nav.p?'':' lvl-p');
  const fl=document.querySelector('#app .flow span');
  if(fl){fl.innerHTML='Prodi <b>'+P.length+'/8</b> · Kelas <b>'+S.classes.length+'</b> · Mahasiswa <b>'+mem(S.classes)+'</b>';
    Array.from(fl.parentNode.children).forEach(s=>{if(s!==fl)s.remove()})}
  const all=[];S.classes.forEach(k=>k.tx.forEach(x=>all.push(x)));
  all.sort((a,b)=>new Date(a.d)-new Date(b.d));
  const R=blocks().filter(b=>ks.includes(b.k)).reverse();
  const sec=document.createElement('div');
  sec.innerHTML=`<h2 style="margin-bottom:2px">Riwayat transaksi</h2><div class="mu sm" style="margin:0 2px 8px">Ketuk transaksi untuk memeriksa hash.</div><div id="alur">${riwayat(R)}</div><div class="card dcw" id="dcw" style="margin-top:18px"></div>`;
  const ref=hint||t;Array.from(sec.childNodes).reverse().forEach(n=>ref.after(n));
  try{dcInit(all)}catch(e){console.error(e)}
  if(admin){
    const o=$('cn');if(o){const cd=o.closest('.card'),hh=cd.previousElementSibling;cd.remove();if(hh&&hh.tagName==='H2')hh.remove()}
    if(!isB()){
    const f=document.createElement('div');
    f.innerHTML=`<h2>Tambah kelas</h2><div class="card"><input id="cn" placeholder="Nama prodi, mis. Sistem Informasi" value="${esc(nav.p||'')}"><input id="cm" type="number" inputmode="numeric" placeholder="Semester (1-8)" value="${nav.s||''}"><input id="ck" placeholder="Kelas dan shift, mis. A1 S"><input id="ci" type="number" inputmode="numeric" placeholder="Iuran per minggu, mis. 5000"><input id="cp" placeholder="Nama penerima QRIS (bendahara)"><div class="mu" style="margin-top:6px">Bulan mulai iuran</div><input id="cs" type="month" value="2026-09"><button class="full" data-act="newclass" style="margin-top:8px">Buat kelas</button></div>`;
    const kd=[...pad.children].find(n=>n.tagName==='H2'&&n.textContent==='Kurs dolar');
    Array.from(f.childNodes).forEach(n=>kd?pad.insertBefore(n,kd):pad.appendChild(n));
    }
  }
  try{hero()}catch(e){console.error(e)}
}
const sty=document.createElement('style');
sty.textContent='.brand{cursor:pointer}'
+'.cloudbtn{display:none!important}'
+'#app .hd{padding-top:72px!important}'
+'#app .top{position:fixed;top:0;left:0;right:0;z-index:30;padding:12px 18px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(255,255,255,.1)}'
+'.tg{display:flex;align-items:center;gap:8px}'
+'.hamb,.srbtn{background:transparent;border:0;color:#fff;padding:6px;line-height:0;cursor:pointer}'
+'#hm{position:fixed;inset:0;z-index:55}'
+'.hmb{position:absolute;inset:0;background:rgba(0,0,0,.45)}'
+'.hmp{position:absolute;top:60px;right:12px;width:min(260px,calc(100vw - 24px));background:var(--sf,#fff);color:var(--ink,#111);border-radius:14px;padding:8px;box-shadow:0 10px 30px rgba(0,0,0,.35);max-height:calc(100vh - 80px);overflow-y:auto}'
+'.hmp button{display:block;width:100%;text-align:left;background:transparent;border:0;color:inherit;padding:12px;border-radius:10px;font-size:15px}'
/* aksen: hover item menu */
+'.hmp button:hover{color:var(--at,var(--ac))}'
+'.hml{font-size:12px;opacity:.6;padding:8px 12px 0}'
+'.hmt{display:flex;gap:6px;padding:4px 6px 8px}'
+'.hmt button{text-align:center;padding:8px 4px;font-size:13px;border:1px solid rgba(128,128,128,.35)}'
/* aksen: tombol tema/bahasa aktif (dulu #2970ff) */
+'.hmt button.on{background:var(--ac);color:var(--acx);border-color:var(--ac)}'
+'#psr{position:fixed;inset:0;z-index:60;overflow:auto;-webkit-overflow-scrolling:touch}'
+'.srb{position:sticky;top:0;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,.1);z-index:2}'
+'.srf{display:flex;align-items:center;gap:10px;background:#fff;border:0;border-radius:12px;padding:8px 12px;color:#5b6486}'
+'.srf input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#1a1f36;font-size:16px;padding:4px 0;margin:0;box-shadow:none}'
+'.srf input::placeholder{color:#8a92ad}'
+'.srx{background:transparent;border:0;color:#5b6486;padding:2px;line-height:0;cursor:pointer}'
+'.srl{padding:6px 18px 28px}'
+'.srh{font-size:14px;opacity:.65;padding:12px 4px}'
+'.srr{display:flex;align-items:flex-start;gap:12px;padding:12px 4px;border-bottom:1px solid rgba(128,128,128,.25);cursor:pointer}'
/* aksen: hover hasil pencarian */
+'.srr:hover .nm{color:var(--at,var(--ac))}'
+'.srr .grow{flex:1;min-width:0}'
+'.srv{text-align:right}'
+'.srk{display:inline-block;font-size:11px;font-weight:500;letter-spacing:.3px;padding:2px 8px;border-radius:6px}'
+'.srk.s{background:#e6ebfa;color:#1b3a8f}'
+'.srk.m{background:#f4e4f7;color:#8a2398}'
+'.srr .in{color:#16a34a;white-space:nowrap}.srr .out{color:#ef4444;white-space:nowrap}'
+'#psr mark{background:rgba(255,184,0,.3);color:inherit;border-radius:4px;padding:0 3px}'
/* header kartu putih (B) */
+'#app .hd.h2{padding-bottom:0!important;min-height:0!important}'
+'#app .hd.h2>*:not(.top){display:none!important}'
+'.hrc{margin:14px 14px 0;padding:16px 18px 12px;background:var(--sf,#fff);color:var(--ink,#111);border:1px solid rgba(128,128,128,.22);border-radius:22px}'
+'.hrt{display:flex;gap:10px;align-items:flex-start}'
+'.hrl{flex:1;min-width:0}'
+'.hrk{font-size:14px;opacity:.65}'
+'.hrv{margin-top:2px;white-space:nowrap}.hrv span{font-size:16px;font-weight:600;margin-right:3px}.hrv b{font-size:34px;line-height:1.1}'
+'.hru{font-size:17px;font-weight:600;margin-top:4px}'
+'.hrx{font-size:12px;opacity:.65;margin-top:2px;line-height:1.35}'
+'.hrg{width:46%;max-width:210px;flex:none;align-self:flex-end}'
+'.hrf{margin-top:12px;padding-top:10px;border-top:1px solid rgba(128,128,128,.25);font-size:14px;opacity:.75}'
/* grafik saldo */
+'.dcw{padding:14px 14px 12px}'
+'.dcw.fs{position:fixed;inset:0;z-index:70;margin:0!important;border-radius:0;border:0;overflow:auto;padding:16px}'
+'.dch{display:flex;align-items:center;justify-content:space-between;gap:10px}'
+'.dch b{font-size:18px}'
+'.dcf{border:1px solid rgba(128,128,128,.45);background:transparent;color:inherit;border-radius:10px;width:42px;height:38px;line-height:0;flex:none}'
+'.dcl{font-size:14px;font-weight:600;opacity:.7;margin:10px 0 2px}'
+'.dcg{display:flex;flex-wrap:wrap}'
+'.dcg button{background:transparent;border:1px solid transparent;color:inherit;padding:7px 11px;border-radius:8px;font-size:14px}'
+'.dcg button.on{border-color:currentColor;font-weight:700}'
+'.dcv{font-size:13px;opacity:.75;margin:10px 0 2px;min-height:18px}'
/* ===== Beranda desain laporan (kh) ===== */
+':root:root{--hd:var(--sf);--hx:var(--ink);--hm:var(--mu)}'
+'#app .top{border-bottom:1px solid var(--ln)!important;gap:14px}'
+'.hamb,.srbtn{color:var(--ink)!important}'
+'.srbtn{display:none!important}'
+'.srin{display:block;flex:1;min-width:0;margin:0;text-align:left;background:var(--sf);color:var(--mu);border:1px solid var(--ln);border-radius:8px;padding:9px 12px;font:inherit;font-size:15px;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:text}'
+'#app .brand{flex:none}'
+'#app .hd #srch{display:none}'
+'#app .hd:not(.h2){padding-bottom:4px}'
/* halaman kelas: tinggi ruang header = tinggi bar atas, supaya tidak ada celah */
+'#app .hd.kls{padding:66px 0 0!important}'
+'.kjd{margin:0 2px 12px}.kjd h1{font-size:20px;line-height:1.25;margin:0 0 2px}'
+'button.hb{border:1px solid var(--ln)}'
+'@media(min-width:900px) and (pointer:fine){.srin{max-width:720px}.tg{margin-left:auto}}'
+'body.kh,html:has(body.kh){background:var(--sf)}'
+'body.kh #app .hd{background:var(--sf)!important}'
+'.srf{border:1px solid var(--ln)!important}'
+'body.kh .hrc{margin:0;padding:18px 16px 0;background:none;border:0;border-radius:0}'
+'.ktt{font-size:26px;font-weight:500;margin:0 0 16px;line-height:1.2}'
+'.kgr{display:grid;grid-template-columns:1fr 1fr;gap:18px 16px}'
+'.ksl{font-size:14px;color:var(--mu)}'
+'.ksv{margin-top:4px;white-space:nowrap;line-height:1.15}.ksv span{font-size:15px;font-weight:600;margin-right:3px}.ksv{font-size:26px;font-weight:700}'
+'.ksn{font-size:14px;color:var(--mu);margin-top:4px}'
+'body.kh .hrf{margin:18px 0 0;padding:12px 0;border-top:1px solid var(--ln);border-bottom:1px solid var(--ln);opacity:1;color:var(--mu);font-size:14px}'
+'body.kh .hrf b{color:var(--ink)}'
+'body.kh #app .pad{padding:0 16px}'
+'body.kh #app .pad>h2{font-size:20px;font-weight:500;margin:26px 0 12px}'
+'body.kh #app .pad>.mu.sm{font-size:13px}'
+'.ptab .hsc{overflow-x:auto}'
+'body.kh .ht{font-size:14px}'
+'body.kh .ht th{color:var(--ink);font-weight:600;padding:10px 8px;border-bottom:2px solid var(--ln)}'
+'body.kh .ht td{padding:12px 8px}'
+'body.kh .ht tbody tr:nth-child(odd){background:color-mix(in srgb,var(--mu) 7%,transparent)}'
+'body.kh .ht tbody tr:last-child td{border-bottom:1px solid var(--ln)}'
+'body.kh .htc{background:none;border:0;border-radius:0;margin-bottom:8px}'
+'body.kh .htabs button{font-size:14px;padding:10px 14px}'
+'body.kh .hbar,body.kh .hbar select,body.kh .pgb{font-size:13px}'
+'.kt .tl{white-space:normal;min-width:120px}'
+'body.kh #alur .ht td.tl{color:var(--ink)}'
/* aksen: kolom ID; pakai --at (aksen untuk teks) bila ada */
+'body.kh #alur .ht tr.ptr td:nth-child(2){color:var(--at,var(--ac))}'
+'@media(max-width:479px){body.kh #alur .ht th:last-child,body.kh #alur .ht td:last-child{display:none}}'
+'.kt tr.lk .tl{color:var(--ink)}'
+'.kadd{margin-top:10px}'
+'body.kh #dcw{margin-top:26px!important}'
+'body.kh #voting{margin:0 16px 16px}'
+'@media(min-width:640px){.kgr{grid-template-columns:repeat(4,1fr)}}'
+'@media(min-width:900px) and (pointer:fine){#app.kw{max-width:1120px}body.kh .hrc{padding:28px 32px 0}body.kh #app .pad{padding:0 32px}body.kh #voting{margin:0 32px 24px}.ktt{font-size:28px}}';
document.head.appendChild(sty);
document.getElementById('app').addEventListener('click',e=>{
  if(!e.target.closest('.brand'))return;
  nav={p:null,s:null};hpage=0;htab='trx';
  S.cur=null;view='pick';mhs=null;det=null;sel=null;tab='home';login=false;
  render();
});
document.getElementById('app').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='navp'){nav={p:b.dataset.id,s:null};hpage=0}
  else if(a==='navs'){nav.s=+b.dataset.id;hpage=0}
  else if(a==='navup'){if(nav.s)nav.s=null;else nav.p=null;hpage=0}
  else if(a==='htab'){e.stopPropagation();htab=b.dataset.id;hpage=0;redo();return}
  else if(a==='hpg'){e.stopPropagation();const v=b.dataset.id;hpage=v==='new'?0:v==='prev'?hpage-1:v==='next'?hpage+1:1e9;redo();return}
  else if(a==='newclass'){
    e.stopPropagation();if(!admin||isB())return;
    let p=val('cn');const s=parseInt(val('cm'))||0,k=val('ck')||'A1 S',i=parseInt(val('ci'))||0;
    if(!p||s<1||s>8||i<=0){msg='Isi prodi, semester 1-8, dan iuran mingguan.';render();return}
    mig();const ex=S.classes.find(x=>pc(x.p)===pc(p));if(ex)p=ex.p;
    if(!ex&&new Set(S.classes.map(x=>x.p)).size>=8){msg='Maksimal 8 prodi.';render();return}
    const nm=kode(p,s,k);if(S.classes.some(x=>x.name===nm)){msg='Kelas '+nm+' sudah ada.';render();return}
    const c={id:uid(),name:nm,p,sem:s,kl:k,tarif:i,pen:val('cp'),start:val('cs')||'2026-09',members:[],tx:[]};
    S.classes.push(c);S.cur=c.id;nav={p,s};view='main';tab='home';det=null;save();render();
  }
},true);
function redo(){const y=window.scrollY;Promise.resolve(render()).then(()=>window.scrollTo(0,y))}
document.getElementById('app').addEventListener('change',e=>{
  if(e.target.id==='hpp'){hper=+e.target.value||10;hpage=0;redo()}
});
/* Hasil pencarian: buka layar detail transaksi / catatan */
window.addEventListener('treasury:openblock',e=>{
  const d=e.detail||{};if(!d.kelas||!d.tx)return;
  closesr();S.cur=null;view='pub';mhs=null;sel=null;armed=null;det={k:'ptx',c:d.kelas,id:d.tx};render();
});
function bar(){
  const top=document.querySelector('#app .top');if(!top)return;
  const br=top.querySelector('.brand');if(br&&!br.querySelector('svg'))br.insertAdjacentHTML('afterbegin',LOGO);
  if(top.querySelector('.hamb'))return;
  const hd=top.closest('.hd'),g=document.createElement('div');g.className='tg';
  [...top.children].filter(n=>!n.classList.contains('brand')).forEach(n=>g.appendChild(n));
  const sb=document.createElement('button');sb.className='srbtn';sb.setAttribute('aria-label','Cari');
  sb.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26"><circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2.4" fill="none"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const hb=document.createElement('button');hb.className='hamb';hb.setAttribute('aria-label','Menu');
  hb.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
  const si=document.createElement('button');si.className='srin';si.type='button';si.textContent='Cari ID atau keterangan';
  top.appendChild(si);
  g.appendChild(sb);g.appendChild(hb);top.appendChild(g);
  try{const c=window.__hdbg||getComputedStyle(hd).backgroundColor;top.style.background=(c&&c!=='rgba(0, 0, 0, 0)')?c:'#081540'}catch(e){top.style.background='#081540'}
}
function menu(){
  const old=document.getElementById('hm');if(old){old.remove();return}
  const cbs=document.querySelectorAll('.cloudbtn'),cb=cbs[0],mg=cbs[1],th=S.theme||'light',o=document.createElement('div');o.id='hm';
  const lg=!!window.cloudRole,stt=/^(Tersimpan|Gagal)/.test(window.cloudStatus||'')?window.cloudStatus:'';
  const en=S.lang==='en';
  const tr=(id,enText)=>en?enText:id;
  o.innerHTML='<div class="hmb"></div><div class="hmp"><button data-m="home">'+tr('Beranda','Home')+'</button><button data-m="page" data-u="info/cara-bayar.html">'+tr('Cara bayar','How to pay')+'</button><button data-m="page" data-u="info/voting.html">Voting</button><button data-m="page" data-u="info/keamanan.html">'+tr('Keamanan dan verifikasi','Security and verification')+'</button><button data-m="page" data-u="info/privasi.html">'+tr('Privasi','Privacy')+'</button><button data-m="page" data-u="info/layanan.html">'+tr('Ketentuan layanan','Terms of service')+'</button><button data-m="page" data-u="info/tentang.html">'+tr('Tentang','About')+'</button>'+(window.cloudRole==='dev'&&mg?'<button data-m="mgr">'+tr('Akun bendahara','Treasurer accounts')+'</button>':'')+'<div class="hml">'+tr('Bahasa','Language')+'</div><div class="hmt"><button class="'+(!en?'on':'')+'" data-m="lang" data-v="id">Indonesia</button><button class="'+(en?'on':'')+'" data-m="lang" data-v="en">English</button></div><div class="hml">'+tr('Tema','Theme')+'</div><div class="hmt">'+[['auto','Otomatis','Automatic'],['light','Terang','Light'],['dark','Gelap','Dark']].map(t=>'<button data-m="th" data-v="'+t[0]+'" class="'+(th===t[0]?'on':'')+'">'+tr(t[1],t[2])+'</button>').join('')+'</div>'+(cb?'<button data-m="cloud">'+(lg?tr('Keluar','Logout'):tr('Masuk admin','Admin login'))+'</button>'+(lg&&stt?'<div class="hml" style="padding-top:0">'+esc(stt)+'</div>':''):'')+'</div>';
  document.body.appendChild(o);
  o.addEventListener('click',e=>{
    const b=e.target.closest('[data-m]');
    if(!b){o.remove();return}
    const m=b.dataset.m;o.remove();
    if(m==='page'){location.href=b.dataset.u}
    else if(m==='lang'){S.lang=b.dataset.v==='en'?'en':'id';save();if(window.TreasuryI18n)TreasuryI18n.setLanguage(S.lang);applyTheme();render()}
    else if(m==='home'){const x=document.querySelector('#app .brand');if(x)x.click()}
    else if(m==='th'){S.theme=b.dataset.v;applyTheme();save();aw();render()}
    else if(m==='mgr'&&mg)mg.click();
    else if(m==='cloud'&&cb)cb.click();
  });
}
document.getElementById('app').addEventListener('click',e=>{
  if(e.target.closest('.hamb'))menu();
  else if(e.target.closest('.srbtn,.srin'))opensr();
});
function post2(){
  if(view!=='main'||tab!=='home'||det)return;
  const c=cls();if(!c)return;
  const card=[...document.querySelectorAll('#app .card')].find(d=>{const b=d.querySelector(':scope > .row > b');return b&&b.textContent==='Saldo dari waktu ke waktu'});
  if(!card)return;
  card.id='dcw';card.classList.add('dcw');card.innerHTML='';
  /* urutan sama dengan Beranda: transaksi dulu, lalu grafik, lalu voting */
  const hh=[...document.querySelectorAll('#app .pad h2')].find(h=>/terbaru$/.test(h.textContent)),
    lst=hh&&hh.parentElement&&hh.parentElement.nextElementSibling;
  if(lst&&lst.classList.contains('card'))lst.after(card);
  dcInit(c.tx.slice().sort((a,b)=>new Date(a.d)-new Date(b.d)));
}
const _r=render;
render=async function(){mig();try{aw()}catch(e){}await _r.apply(this,arguments);try{const kh=!!document.querySelector('#app .tiles');document.body.classList.toggle('kh',kh);document.getElementById('app').classList.toggle('kw',kh)}catch(e){}try{post()}catch(e){console.error(e)}try{post2()}catch(e){console.error(e)}try{bar()}catch(e){console.error(e)}try{if(sopen)rs()}catch(e){console.error(e)}
  if(!document.getElementById('dcw')&&cz.fs){cz.fs=false;document.body.style.overflow=''}};
render();
})();
