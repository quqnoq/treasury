const K='kaskelas.v2';let S=null;
try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
if(!S||!Array.isArray(S.classes))S={classes:[],cur:null};S.cur=null;S.classes.forEach(k=>{k.name=String(k.name||'').toUpperCase()});if(!S.classes.length&&!S.seeded){S.seeded=1;S.classes.push({id:'si1',name:'SISTEM INFORMASI',tarif:5000,pen:'',start:'2026-09',members:[],tx:[]})}
window.S=S;
let view='pick',admin=false,login=false,tab='home',det=null,armed=null,sel=null,msg='',mhs=null,q='',per=1,win=0,DL=null,zoom='all';
const applyTheme=()=>{const t=S.theme||'light',r=document.documentElement;if(t==='dark'||t==='light')r.dataset.theme=t;else delete r.dataset.theme;if(S.warna==='oranye'||S.warna==='bara')r.dataset.warna=S.warna;else delete r.dataset.warna};applyTheme();
try{window.claude&&claude.use&&claude.use('downloads').then(d=>{DL=d}).catch(()=>{})}catch(e){}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){msg='Penyimpanan penuh atau diblokir.'}};
const uid=()=>Math.random().toString(36).slice(2,9);
/* ID publik acak 8 digit hex, tidak boleh sama dengan yang sudah ada */
const newPid=()=>{const used=new Set(S.classes.flatMap(k=>k.members.map(m=>m.pid)));let p;do p=[...crypto.getRandomValues(new Uint8Array(4))].map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();while(used.has(p));return p};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rp=n=>'Rp'+new Intl.NumberFormat('id-ID').format(n);
const kr=()=>S.kurs&&S.kurs.r>0?S.kurs:{r:18179,d:'11 Nov 2026'};
const rpS=n=>`<small class="cur">Rp</small>${new Intl.NumberFormat('id-ID').format(n)}`;
const usd=n=>'US$ '+new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}).format(n/kr().r);
async function loadKurs(force){if(!force&&S.kurs&&S.kurs.manual&&S.kurs.d===tgl(new Date()))return false;try{const r=await fetch('https://open.er-api.com/v6/latest/USD'),j=await r.json(),v=j&&j.rates&&j.rates.IDR;if(j.result==='success'&&v>1000){S.kurs={r:Math.round(v*100)/100,d:tgl(new Date()),auto:1};save();return true}}catch(e){}return false}
const cls=()=>S.classes.find(c=>c.id===S.cur);
const urut=()=>[...S.classes].sort((a,b)=>(sum(b,'in')-sum(b,'out'))-(sum(a,'in')-sum(a,'out')));
const $=id=>document.getElementById(id);const val=id=>$(id)?$(id).value.trim():'';
const tgl=d=>new Date(d).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'});
const sum=(c,t)=>c.tx.filter(x=>x.t===t).reduce((a,x)=>a+x.n,0);
const ini=n=>esc((n.trim()[0]||'?').toUpperCase());
const sh=h=>h?h.slice(0,8)+'…'+h.slice(-4):'-';
function mn(c,i){const[y,m]=(c.start||'2026-09').split('-').map(Number);return new Date(y,m-1+i,1).toLocaleDateString('id-ID',{month:'long',year:'numeric'})}
const wk=(c,w)=>mn(c,Math.floor((w-1)/4)).split(' ')[0];
function lunasTxt(c,w){const f=Math.floor(w/4),r=w%4,a=[];for(let i=0;i<f;i++)a.push(mn(c,i));return (a.join(', ')||'-')+(r?' (+'+r+' mgg)':'')}
function curM(c){const[y,m]=(c.start||'2026-09').split('-').map(Number),n=new Date();return Math.max(1,Math.min(12,(n.getFullYear()-y)*12+n.getMonth()+2-m))}
async function sha(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return ''}}
const core=(x,p)=>p+'|'+[x.t,x.n,x.w||0,x.m||'',x.f||0,x.to||0,x.note,x.d].join('|');
async function chain(c){const o=[];let p='GENESIS';for(const x of c.tx){p=await sha(core(x,p));o.push(p)}return o}
async function rechain(c){const o=await chain(c);c.tx.forEach((x,i)=>{x.p=i?o[i-1]:'GENESIS';x.h=o[i]})}
async function verify(c){const o=await chain(c);for(let i=0;i<c.tx.length;i++)if(c.tx[i].h!==o[i])return i;return -1}
(async()=>{let ch=0;for(const k of S.classes)if(k.tx.some(x=>!x.h)){await rechain(k);ch=1}if(ch){save();render()}})();
async function qrisHtml(c){
  if(!c.qris)return '<div class="empty">QRIS kelas belum diunggah.<br>Minta bendahara mengunggahnya di Setelan.</div>';
  const h=await sha(c.qris);
  if(!h||h!==c.hash)return '<div class="warn">QRIS diblokir: hash tidak cocok. Gambar mungkin tertukar atau diubah. Hubungi bendahara.</div>';
  return `<img class="q" src="${esc(c.qris)}" alt="QRIS kelas"><div class="mu" style="text-align:center">Penerima resmi ${esc(c.name)}:<br><b style="color:var(--ink);font-size:16px">${esc(c.pen||'-')}</b><br>Cocokkan nama penerima saat scan. Hash terverifikasi ✓</div>`}
const pill=m=>m.w?`<span class="pill ok">${m.w} minggu</span>`:'<span class="pill bad">Belum bayar</span>';
function dots(c,m){let h='';for(let g=0;g<4;g++){const mi=win*4+g;h+=`<div class="mg"><i>${mn(c,mi).split(' ')[0].slice(0,3)}</i><div>`;for(let k=1;k<=4;k++)h+=`<b class="${mi*4+k<=m.w?'f':''}"></b>`;h+='</div></div>'}return `<div class="dots">${h}</div>`}
const trow=(x,i,l)=>`<button class="tr" data-act="txdet" data-id="${x.id}"><span class="bk">#${i+1}</span><span class="grow"><div class="nm">${esc(l!==undefined?l:x.note)}</div><div class="hs">${sh(x.h)}</div></span><span class="r"><div class="${x.t==='in'?'in':'out'}">${x.t==='in'?'+':'−'}${rp(x.n)}</div><div class="mu sm">${tgl(x.d)}</div></span></button>`;
const ZM=[['all','Semua'],['y','Tahun'],['m','Bulan'],['w','Minggu'],['d','Hari']],ZD={y:365,m:30,w:7,d:1};
const cp=n=>{const a=Math.abs(n),f=v=>(Math.round(v*10)/10).toString().replace('.',',');return 'Rp'+(n<0?'-':'')+(a>=1e9?f(a/1e9)+'M':a>=1e6?f(a/1e6)+'jt':a>=1e3?f(a/1e3)+'rb':Math.round(a))};
function chart(c){
  const L=c.tx.map(x=>[new Date(x.d).getTime(),x.t==='in'?x.n:-x.n]).sort((a,b)=>a[0]-b[0]);
  if(!L.length)return '<div class="empty">Grafik muncul setelah ada transaksi.</div>';
  const DAY=864e5,t1=Math.max(Date.now(),L[L.length-1][0]),t0=zoom==='all'?L[0][0]:t1-ZD[zoom]*DAY;
  let b=0,s0=0;const P=[];
  L.forEach(z=>{b+=z[1];if(zoom!=='all'&&z[0]<t0)s0=b;else P.push([z[0],b])});
  if(zoom!=='all'){P.unshift([t0,s0]);P.push([t1,b])}
  else if(P.length===1)P.unshift([P[0][0]-DAY,0]);
  const ta=P[0][0],tb=P[P.length-1][0],span=(tb-ta)||1,X0=52,X1=316,Y0=28,Y1=108;
  const vs=P.map(p=>p[1]),mi=Math.min(0,...vs);let mx=Math.max(...vs);if(mx<=mi)mx=mi+1000;
  const xs=t=>X0+(t-ta)/span*(X1-X0),ys=v=>Y1-(v-mi)/(mx-mi)*(Y1-Y0);
  const d=P.map((p,i)=>(i?'L':'M')+xs(p[0]).toFixed(1)+' '+ys(p[1]).toFixed(1)).join('');
  const lp=P[P.length-1],lx=xs(lp[0]),ly=ys(lp[1]);
  const fd=t=>zoom==='d'?new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}):new Date(t).toLocaleDateString('id-ID',span>300*DAY?{day:'numeric',month:'short',year:'2-digit'}:{day:'numeric',month:'short'});
  const tx=(x,y,a,t)=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="11" fill="currentColor" fill-opacity=".6">${esc(t)}</text>`;
  const gl=y=>`<line x1="${X0}" y1="${y}" x2="${X1+4}" y2="${y}" stroke="currentColor" stroke-opacity=".12"/>`;
  const zr='<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:2px">'+ZM.map(z=>`<button data-act="zoom" data-id="${z[0]}" style="font-size:11px;line-height:1.4;padding:3px 9px;min-width:0;width:auto;height:auto;margin:0;border:0;box-shadow:none;border-radius:999px;background:${zoom===z[0]?'var(--ac)':'rgba(128,128,128,.18)'};color:${zoom===z[0]?'var(--acx,#fff)':'inherit'}">${z[1]}</button>`).join('')+'</div>';
  return `<svg viewBox="0 0 340 140" style="width:100%;display:block" role="img" aria-label="Grafik saldo">${gl(Y0)}${gl((Y0+Y1)/2)}${gl(Y1)}${tx(46,Y0+4,'end',cp(mx))}${tx(46,(Y0+Y1)/2+4,'end',cp((mx+mi)/2))}${tx(46,Y1+4,'end',cp(mi))}<path d="${d}L${lx.toFixed(1)} ${Y1}L${X0} ${Y1}Z" fill="var(--ac)" opacity=".15"/><path d="${d}" fill="none" stroke="var(--ac)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4.5" fill="var(--ac)"/><text x="${Math.min(lx,X1+4).toFixed(1)}" y="${Math.max(12,ly-10).toFixed(1)}" text-anchor="end" font-size="12" font-weight="600" fill="currentColor">${esc(cp(lp[1]))}</text>${tx(X0,128,'start',fd(ta))}${tx((X0+X1)/2,128,'middle',fd((ta+tb)/2))}${tx(X1+4,128,'end',fd(tb))}</svg>${zr}`}
const LOGO='<svg viewBox="0 0 26 26"><rect x="2" y="3" width="10" height="9" rx="2.5" fill="#2970ff"/><rect x="14" y="3" width="10" height="9" rx="2.5" fill="#2ed8a3"/><rect x="2" y="14" width="10" height="9" rx="2.5" fill="#2ed8a3"/><rect x="14" y="14" width="10" height="9" rx="2.5" fill="#2970ff"/></svg>';
const IC={home:'<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>',bayar:'<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2"/><circle cx="16" cy="14" r="1"/>',blok:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>',rekap:'<path d="M5 20V10M12 20V4M19 20v-7"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1c.6.5 1.3.9 2 1.2L10 21h4l.5-2.6c.7-.3 1.4-.7 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>'};
const TABS=[['home','Beranda'],['bayar','Bayar'],['blok','Blok'],['rekap','Rekap'],['set','Setelan']];

/* ===== Layar publik: Detail transaksi (pemasukan) dan Catatan (pengeluaran) ===== */
/* uid admin sama dengan di cloud.js; 'by' diisi server dan dipaksa aturan Firestore = auth.uid, jadi tidak bisa dipalsukan */
const ADMIN_UID='GjD1n9bQO6PnsBA4PHhSyq3zDWC2';
const allB=()=>{const a=[];S.classes.forEach(k=>k.tx.forEach(x=>a.push([k,x])));a.sort((p,q)=>new Date(p[1].d)-new Date(q[1].d));return a.map((z,i)=>({k:z[0],x:z[1],n:i+1}))};
const wkt=(d,jam)=>{const t=new Date(d),a=t.toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});return jam?a+', '+t.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}):a};
const sh4=h=>h?h.slice(0,4)+'…'+h.slice(-4):'-';
async function merkle(hs){let L=hs.filter(Boolean);if(!L.length)return '';while(L.length>1){const N=[];for(let i=0;i<L.length;i+=2)N.push(await sha(L[i]+(L[i+1]||L[i])));L=N}return L[0]}
function buktiNota(p){
  if(!p)return '<span class="mu">Belum ada</span>';
  p=String(p);
  if(/^https?:\/\//i.test(p)){const nm=decodeURIComponent(p.split('?')[0].split('/').pop()||p);return `<a href="${esc(p)}" target="_blank" rel="noopener">${esc(nm)}</a>`}
  return esc(p)}
async function pubHtml(){
  const hd='<div class="hd slim"><div class="top"><div class="brand">'+LOGO+'Treasury</div></div></div>';
  const B=allB(),i=det&&det.k==='ptx'?B.findIndex(b=>b.k.id===det.c&&b.x.id===det.id):-1;
  if(i<0)return hd+'<div class="pad pubv"><div class="pvt"><button class="bk2" data-act="back">← Kembali</button></div><div class="card"><div class="empty">Transaksi tidak ditemukan.</div></div></div>';
  const b=B[i],k=b.k,x=b.x,pv=B[i-1],nx=B[i+1];
  if(x.t==='out'){
    return hd+`<div class="pad pubv"><div class="pvt"><button class="bk2" data-act="back">← Kembali</button></div>
    <div class="card"><div class="nm tt">Catatan #${b.n}</div><div class="nbox">${esc(x.note||'Pengeluaran')}</div>
    <div class="kv"><span>Jumlah</span><span class="out">−${rp(x.n)}</span></div>
    <div class="kv"><span>Kelas</span><span>${esc(k.name)}</span></div>
    <div class="kv"><span>Waktu</span><span>${wkt(x.d)}</span></div>
    <div class="kv"><span>Bukti nota</span><span>${buktiNota(x.proof)}</span></div></div></div>`}
  const ci=k.tx.indexOf(x),vi=await verify(k),ok=vi<0||vi>ci,root=await merkle(k.tx.map(t=>t.h));
  const mb=k.members.find(m=>m.id===x.m),pid=(mb&&mb.pid)||String(x.id).slice(0,8).toUpperCase();
  const go=(z,t)=>z?`<button class="g" data-act="pubgo" data-k="${esc(z.k.id)}" data-id="${esc(z.x.id)}">${t}</button>`:`<button class="g" disabled>${t}</button>`;
  return hd+`<div class="pad pubv"><div class="pvt"><button class="bk2" data-act="back">← Kembali</button><span class="pill ${ok?'ok':'bad'}">${ok?'Hash valid':'Hash tidak cocok'}</span></div>
  <div class="card"><div class="nm tt">Transaksi #${b.n}</div>
  <div class="kv"><span>Jenis</span><span class="in">Pemasukan</span></div>
  <div class="kv"><span>Jumlah</span><span>${rp(x.n)}</span></div>
  <div class="kv"><span>Kelas</span><span>${esc(k.name)}</span></div>
  <div class="kv"><span>ID</span><span>${esc(pid)}</span></div>
  <div class="kv"><span>Waktu</span><span>${wkt(x.d,1)}</span></div>
  <div class="kv stk"><span>Hash</span><span class="hx">${esc(x.h||'-')}</span></div>
  <div class="kv stk"><span>Hash sebelumnya</span><span class="hx">${esc(x.p||'-')}</span></div>
  <div class="pn">${go(pv,'← #'+(b.n-1))}${go(nx,'#'+(b.n+1)+' →')}</div></div>
  <div class="card"><div class="nm tt">Bukti keaslian</div>
  <div class="kv"><span>Merkle root</span><span class="hx">${sh4(root)}</span></div>
  <div class="kv"><span>Cakupan</span><span>${k.tx.length} transaksi kelas ini</span></div>
  <div class="kv"><span>Cap waktu</span><span id="cap">Memeriksa…</span></div>
  <div class="kv"><span>Dicatat oleh</span><span>${x.by?(x.by===ADMIN_UID?'Admin':'Bendahara '+esc(k.name)):'-'}</span></div></div></div>`}

/* Cap waktu: cocokkan transaksi dengan data/ledger.csv, lalu ledger dengan cap OpenTimestamps di anchors/ */
const isoD=d=>{const t=new Date(d);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const hex=b=>[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('');
function csvRows(t){const R=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'&&t[i+1]==='"'){f+='"';i++}else if(c==='"')q=false;else f+=c}else if(c==='"')q=true;else if(c===','){r.push(f);f=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;r.push(f);f='';if(r.length>1||r[0])R.push(r);r=[]}else f+=c}if(f||r.length){r.push(f);R.push(r)}return R}
const BTC=[5,0x88,0x96,0x0d,0x73,0xd7,0x19,0x01];
const hasBtc=u=>{for(let i=0;i+BTC.length<=u.length;i++){let ok=true;for(let j=0;j<BTC.length;j++)if(u[i+j]!==BTC[j]){ok=false;break}if(ok)return true}return false};
async function anchorList(){
  try{const c=sessionStorage.getItem('anc.v1');if(c){const o=JSON.parse(c);if(Date.now()-o.t<6e5)return o.l}}catch(e){}
  const r=await fetch('https://api.github.com/repos/quqnoq/treasury/contents/anchors');if(!r.ok)throw 0;
  const l=(await r.json()).map(f=>f.name).filter(n=>/^\d{4}-\d{2}-\d{2}\.txt$/.test(n)).sort();
  try{sessionStorage.setItem('anc.v1',JSON.stringify({t:Date.now(),l}))}catch(e){}
  return l}
async function capInfo(k,x){
  const e=$('cap');if(!e)return;
  const put=t=>{const el=$('cap');if(el)el.textContent=t};
  try{
    const r=await fetch('data/ledger.csv',{cache:'no-cache'});if(!r.ok)throw 0;
    const raw=await r.arrayBuffer(),dg=hex(await crypto.subtle.digest('SHA-256',raw));
    const mb=k.members.find(m=>m.id===x.m),desc=x.t==='out'?String(x.note||'Pengeluaran'):((mb&&mb.pid)||'');
    const ada=csvRows(new TextDecoder().decode(raw)).some(z=>z[0]===isoD(x.d)&&z[2]===x.t&&+z[3]===x.n&&z[4]===desc);
    if(!ada){put('Belum masuk ledger.csv');return}
    const L=await anchorList();if(!L.length){put('Belum ada cap');return}
    const last=L[L.length-1],tgl0=last.slice(0,10);
    const man=await (await fetch('anchors/'+last,{cache:'no-cache'})).text(),m=/sha256:([0-9a-f]{64})/.exec(man);
    if(!m||m[1]!==dg){put('Menunggu cap berikutnya');return}
    let btc=false;try{const o=await fetch('anchors/'+last+'.ots',{cache:'no-cache'});if(o.ok)btc=hasBtc(new Uint8Array(await o.arrayBuffer()))}catch(z){}
    put('Tercap '+wkt(tgl0+'T12:00:00')+(btc?' · Terkonfirmasi Bitcoin':' · Menunggu konfirmasi Bitcoin'))
  }catch(z){put('Tidak dapat diperiksa')}}

async function render(){
  const a=$('app'),c=cls();let h='';
  if(view==='pub'){h=await pubHtml()}
  else if(view==='pick'||!c&&view!=='mhs'){
    const tot=S.classes.reduce((a,k)=>a+sum(k,'in')-sum(k,'out'),0),nm=S.classes.reduce((a,k)=>a+k.members.length,0),nb=S.classes.reduce((a,k)=>a+k.tx.length,0);
    let T='';const SC=urut();for(let i=0;i<8;i++){const k=SC[i];
      if(k)T+=`<button class="tile" data-act="${admin?'open':'mhsclass'}" data-id="${k.id}"><span class="av">${ini(k.name)}</span><div class="nm">${esc(k.name)}</div><div class="mu sm">${k.members.length} mhs</div><div class="tv">${rpS(sum(k,'in')-sum(k,'out'))}</div></button>`;
      else T+=admin?`<button class="tile e" data-act="newfocus"><div style="font-size:24px">+</div><div class="sm">Tambah kelas</div></button>`:`<div class="tile e"><div class="sm">Belum tersedia</div></div>`}
    h=`<div class="hd"><div class="top"><div class="brand">${LOGO}Treasury</div>${admin?'<button class="hb" data-act="logout">Keluar admin</button>':'<button class="hb" data-act="loginopen">Admin</button>'}</div><div class="sub" style="margin-top:16px">Total seluruh dana</div><div class="bal">${rpS(tot)}</div><div class="usd">≈ ${usd(tot)} <span>· kurs Rp${new Intl.NumberFormat('id-ID').format(kr().r)} per US$ (${esc(kr().d)})</span></div><div class="flow"><span>Kelas <b>${S.classes.length}/8</b></span><span>Mahasiswa <b>${nm}</b></span><span>Blok <b>${nb}</b></span></div></div><div class="pad"><h2>Kelas</h2><div class="tiles">${T}</div><div class="mu" style="margin:10px 2px">${admin?'Mode admin aktif. Ketuk kelas untuk mengelola.':'Ketuk kelasmu untuk bayar iuran.'}</div>`+
    (admin&&S.classes.length<8?`<h2>Buat kelas baru</h2><div class="card"><input id="cn" placeholder="NAMA KELAS, MIS. SISTEM INFORMASI" style="text-transform:uppercase"><input id="ci" type="number" inputmode="numeric" placeholder="Iuran per minggu, mis. 5000"><input id="cp" placeholder="Nama penerima QRIS (bendahara)"><div class="mu" style="margin-top:6px">Bulan mulai iuran</div><input id="cs" type="month" value="2026-09"><button class="full" data-act="newclass" style="margin-top:8px">Buat kelas</button></div>`:'')+
    (admin?`<h2>Kurs dolar</h2><div class="card"><div class="mu">Rupiah per 1 US$. Diambil otomatis saat online di hosting sendiri (GitHub Pages atau APK). Bisa juga diisi manual.</div><input id="kr" type="number" inputmode="numeric" value="${kr().r}"><button class="g full" data-act="fetchkurs" style="margin-top:6px">Ambil kurs otomatis</button><button class="full" data-act="setkurs" style="margin-top:6px">Simpan kurs manual</button></div>`:'')+
    (admin?`<h2>Pulihkan backup</h2><div class="card"><input id="rf" type="file" accept=".json"></div>`:'')+`</div>`+
    (login?`<div class="ov" data-act="closelogin"></div><div class="sheet"><div class="nm" style="font-size:18px">${S.pin?'Masuk admin':'Buat PIN admin'}</div><div class="mu" style="margin:4px 0 8px">${S.pin?'Masukkan PIN bendahara.':'PIN pertama ini dipakai untuk masuk admin (minimal 4 angka).'}</div><input id="lp" type="password" inputmode="numeric" placeholder="PIN">${S.pin?'':'<input id="lp2" type="password" inputmode="numeric" placeholder="Ulangi PIN">'}<div class="row" style="margin-top:8px"><button class="g" data-act="closelogin">Batal</button><button data-act="dologin" style="flex:1">${S.pin?'Masuk':'Simpan PIN dan masuk'}</button></div></div>`:'');
  }else if(view==='mhs'){
    h=`<div class="hd lengket"><div class="top"><div class="brand">${LOGO}Treasury</div></div><div class="sub" style="margin-top:6px">Pilih kelas dan namamu, lalu scan QRIS kelas.</div></div><div class="pad">`;
    if(!mhs){h+=(S.classes.length?urut().map(k=>`<button class="m row full" data-act="mhsclass" data-id="${k.id}" style="background:var(--sf);color:var(--ink);text-align:left"><span class="av">${ini(k.name)}</span><span class="nm">${esc(k.name)}</span></button>`).join(''):'<div class="empty">Belum ada kelas di perangkat ini.</div>')}
    else{const k=S.classes.find(x=>x.id===mhs.c);
      if(!mhs.m){h+=`<div class="card"><div class="nm">${esc(k.name)}</div><div class="mu">Dana kelas ${rp(sum(k,'in')-sum(k,'out'))}</div><input id="sq" placeholder="Masukkan NIM atau nama" value="${esc(q)}"><div id="sl"></div></div>`}
      else{const m=k.members.find(x=>x.id===mhs.m);h+=`<div class="card"><div class="row sp"><div><div class="nm">${esc(m.name)}</div><div class="mu">${esc(m.nim||'')}</div></div>${pill(m)}</div><div class="mu" style="margin-top:8px">Lunas: ${lunasTxt(k,m.w)}</div><div class="mu">${rp(k.tarif)}/minggu · 1 bulan ${rp(k.tarif*4)} · 2 bulan ${rp(k.tarif*8)}</div></div>${mhs.pay?`<div class="card">${await qrisHtml(k)}</div>`:'<button class="full" data-act="mhspay" style="margin-bottom:12px">Pembayaran</button>'}<div class="mu" style="padding:0 4px">Bendahara akan mengecek mutasi dan mencatat pembayaranmu.</div><button class="g full" data-act="mhsback" style="margin-top:12px">Pilih nama lain</button>`}}
    h+='</div>';
  }else{
    const inn=sum(c,'in'),out=sum(c,'out');
    h=`<div class="hd lengket kls"><div class="top"><div class="brand">${LOGO}Treasury</div></div>${tab==='home'&&!det?'<input id="srch" class="srch" placeholder="Cari ID atau keterangan">':''}</div><div class="pad">`;
    if(det&&det.k==='tx'){
      const i=c.tx.findIndex(x=>x.id===det.id),x=c.tx[i];
      if(!x){det=null}else{const m=c.members.find(z=>z.id===x.m);
      h+=`<button class="g" data-act="back" style="margin-bottom:10px">‹ Kembali</button><div class="card"><div class="nm" style="font-size:17px;margin-bottom:4px">Blok #${i+1}</div>
      <div class="kv"><span>Jenis</span><span class="${x.t==='in'?'in':'out'}">${x.t==='in'?'Pemasukan':'Pengeluaran'}</span></div>
      <div class="kv"><span>Jumlah</span><span>${rp(x.n)}</span></div>
      <div class="kv"><span>Keterangan</span><span>${esc(x.note)}</span></div>
      ${m?`<div class="kv"><span>Mahasiswa</span><span><button class="lk" data-act="memdet" data-id="${m.id}" style="color:var(--ac)">${esc(m.name)}</button></span></div>`:''}
      ${x.w?`<div class="kv"><span>Minggu</span><span>${x.f}–${x.to} (${wk(c,x.f)})</span></div>`:''}
      <div class="kv"><span>Waktu</span><span>${tgl(x.d)}</span></div>
      <div class="kv"><span>Hash</span><span class="hs">${esc(x.h||'-')}</span></div>
      <div class="kv"><span>Hash sebelumnya</span><span class="hs">${esc(x.p||'-')}</span></div></div>`}
    }else if(det&&det.k==='mem'){
      const m=c.members.find(z=>z.id===det.id);
      if(!m){det=null}else{h+=`<button class="g" data-act="back" style="margin-bottom:10px">‹ Kembali</button><div class="card"><div class="row sp"><div class="row"><span class="av">${ini(m.name)}</span><div><div class="nm" style="font-size:17px">${esc(m.name)}</div><div class="mu">${esc(m.nim||'Tanpa NIM')}</div></div></div>${pill(m)}</div>
      <div class="kv" style="margin-top:8px"><span>Bulan lunas</span><span>${lunasTxt(c,m.w)}</span></div><div class="kv"><span>Total setoran</span><span>${rp(c.tx.filter(x=>x.m===m.id).reduce((s,x)=>s+x.n,0))}</span></div>
      <div class="win"><button class="g" data-act="win" data-id="-1">‹</button><span class="mu">${mn(c,win*4).split(' ')[0]} – ${mn(c,win*4+3)}</span><button class="g" data-act="win" data-id="1">›</button></div>${dots(c,m)}<button class="full" data-act="sel" data-id="${m.id}" style="margin-top:14px">Catat pembayaran</button></div>
      <h2>Blok milik ${esc(m.name.split(' ')[0])}</h2><div class="card">`+(c.tx.map((x,i)=>[x,i]).filter(z=>z[0].m===m.id).reverse().map(z=>trow(z[0],z[1])).join('')||'<div class="empty">Belum ada pembayaran.</div>')+'</div>'}
    }
    if(!det||(det.k==='tx'&&!c.tx.find(x=>x.id===det.id))||(det.k==='mem'&&!c.members.find(z=>z.id===det.id))){
      det=null;
      if(tab==='home'){
        const cm=curM(c),ln=c.members.filter(m=>m.w>=cm*4).length,tot=c.members.length,pc=tot?Math.round(ln/tot*100):0,v=await verify(c);
        h+=`<div class="kjd"><h1>${esc(c.p||c.name)}</h1>${c.p?`<div class="mu">Semester ${c.sem} · Kelas ${esc(String(c.kl).replace(/ [SP]$/,' Pagi').replace(/ M$/,' Malam'))}</div>`:''}</div>`;
        h+=`<div class="stats"><div class="st"><div class="mu">Saldo dana</div><div class="v">${rpS(inn-out)}</div><div class="mu sm">≈ ${usd(inn-out)}</div></div><div class="st o"><div class="mu">Pemasukan</div><div class="v">${rpS(inn)}</div></div><div class="st b"><div class="mu">Pengeluaran</div><div class="v">${rpS(out)}</div></div><div class="st n"><div class="mu">Blok · Mahasiswa</div><div class="v">${c.tx.length} · ${tot}</div></div></div>
        <div id="sr"></div>
        <div class="card"><div class="row sp"><b>Saldo dari waktu ke waktu</b></div>${chart(c)}</div>
        <div class="card"><div class="row sp"><b>Lunas ${mn(c,cm-1)}</b><span class="pill ${pc>=100?'ok':'bad'}">${pc}%</span></div><div class="bar"><i style="width:${pc}%"></i></div><div class="mu">${ln} dari ${tot} mahasiswa lunas sampai bulan ini</div></div>
        <div class="card" style="display:flex;gap:10px;align-items:center"><span style="font-size:20px">${v<0?'✅':'⚠️'}</span><div class="grow"><b>${v<0?'Rantai blok valid':'Rantai blok rusak di blok #'+(v+1)}</b><div class="mu">${v<0?'Semua hash cocok, tidak ada data yang diubah.':'Ada data yang berubah di luar aplikasi.'}</div></div></div>
        <div class="row sp"><h2>Blok terbaru</h2><button class="d" data-act="tab" data-id="blok">Lihat semua</button></div><div class="card">`+(c.tx.map((x,i)=>trow(x,i)).slice(-8).reverse().join('')||'<div class="empty">Belum ada transaksi. Catat pembayaran pertama di tab Bayar.</div>')+'</div>';
      }else if(tab==='bayar'){
        h+=`<div class="win"><button class="g" data-act="win" data-id="-1">‹</button><span class="mu">${mn(c,win*4).split(' ')[0]} – ${mn(c,win*4+3)}</span><button class="g" data-act="win" data-id="1">›</button></div>`+
        (c.members.length?c.members.map(m=>`<div class="m"><div class="row"><button class="lk" data-act="memdet" data-id="${m.id}"><span class="av">${ini(m.name)}</span><span class="grow"><div class="nm">${esc(m.name)}</div><div class="mu">${esc(m.nim||'')}</div></span></button>${pill(m)}<button data-act="sel" data-id="${m.id}" style="padding:8px 12px">Bayar</button></div>${dots(c,m)}</div>`).join(''):'<div class="empty">Belum ada mahasiswa.<br>Tambahkan di Setelan.</div>');
      }else if(tab==='blok'){
        h+=`<div class="card"><div class="nm">Catat pengeluaran</div><input id="en" type="number" inputmode="numeric" placeholder="Jumlah (Rp)"><input id="ek" placeholder="Untuk apa? mis. beli spidol"><input id="ep" placeholder="Bukti nota: link atau nama file (opsional)"><button class="full" data-act="addout" style="margin-top:6px">Simpan pengeluaran</button></div><h2>Semua blok (${c.tx.length})</h2><div class="card">`+(c.tx.map((x,i)=>trow(x,i)).slice(-100).reverse().join('')||'<div class="empty">Belum ada blok.</div>')+'</div>';
      }else if(tab==='rekap'){
        const req=per*4,rows=c.members.map(m=>({m,ok:m.w>=req,tg:Math.max(0,req-m.w)*c.tarif}));
        h+=`<div class="card"><div class="mu">Rekap sampai bulan</div><select id="pp">${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${per===i+1?'selected':''}>${mn(c,i)}</option>`).join('')}</select><div class="row" style="margin:8px 0"><span class="pill ok">${rows.filter(r=>r.ok).length} lunas</span><span class="pill bad">${rows.filter(r=>!r.ok).length} belum lunas</span></div><div class="row"><button data-act="csv" style="flex:1">Unduh CSV</button><button class="g" data-act="txt">Salin teks</button></div><textarea id="tx" rows="1" style="display:none"></textarea></div><div class="card">`+
        (rows.map(r=>`<div class="tr" style="cursor:default"><span class="grow"><div class="nm">${esc(r.m.name)}</div><div class="mu">${lunasTxt(c,r.m.w)}</div></span>${r.ok?'<span class="pill ok">Lunas</span>':`<span class="pill bad">Kurang ${rp(r.tg)}</span>`}</div>`).join('')||'<div class="empty">Belum ada mahasiswa.</div>')+`</div>`;
      }else{
        h+=`<div class="card"><div class="nm">Mahasiswa (${c.members.length})</div><div class="mu" style="margin:6px 0">Tulis satu nama per baris. Boleh ditambah NIM: Nama, NIM. ID dibuat otomatis.</div><textarea id="bm" rows="4" placeholder="NAMA CONTOH&#10;NAMA LAIN, 12345678"></textarea><button class="full" data-act="bulk" style="margin:6px 0 8px">Tambah mahasiswa</button>`+c.members.map(m=>`<div class="tr" style="cursor:default"><span class="av">${ini(m.name)}</span><span class="grow"><div class="nm">${esc(m.name)}</div><div class="mu">${esc(m.nim||'')}${m.pid?' · ID '+esc(m.pid):' · ID belum diisi'}</div></span><button class="d" data-act="delm" data-id="${m.id}">${armed===m.id?'Yakin?':'Hapus'}</button></div>`).join('')+`</div>
        <div class="card"><div class="nm">Pengaturan kelas</div><div class="mu" style="margin-top:8px">Nama kelas</div><input id="sn" value="${esc(c.name)}" style="text-transform:uppercase"><div class="mu">Iuran per minggu</div><input id="st" type="number" value="${c.tarif}"><div class="mu">Nama penerima QRIS resmi</div><input id="sp" value="${esc(c.pen||'')}"><div class="mu">Bulan mulai</div><input id="ss" type="month" value="${esc(c.start||'2026-09')}"><button class="full" data-act="setsave" style="margin-top:6px">Simpan pengaturan</button></div>
        <div class="card"><div class="nm">QRIS kelas</div><div class="mu">Unggah gambar QRIS bendahara kelas ini (maks 1 MB). Disimpan dengan hash SHA-256.</div><input id="qf" type="file" accept="image/*">${await qrisHtml(c)}</div>
        <div class="card"><div class="nm">Tema</div><div class="seg">${[['auto','Otomatis'],['light','Terang'],['dark','Gelap']].map(t=>`<button class="${(S.theme||'light')===t[0]?'':'g'}" data-act="theme" data-id="${t[0]}">${t[1]}</button>`).join('')}</div></div>
        <div class="card"><div class="nm">Warna</div><div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['biru','Biru'],['oranye','Oranye'],['bara','Bara']].map(t=>`<button class="${(S.warna||'biru')===t[0]?'':'g'}" data-act="warna" data-id="${t[0]}">${t[1]}</button>`).join('')}</div></div>
        <div class="card"><div class="nm">Keamanan dan backup</div><div class="row" style="margin-top:8px"><button class="g" data-act="verify" style="flex:1">Periksa rantai blok</button><button class="g" data-act="backup" style="flex:1">Unduh backup</button></div></div>`;
      }
    }
    h+=`</div><nav class="nav">${TABS.map(t=>`<button class="${tab===t[0]?'on':''}" data-act="tab" data-id="${t[0]}"><svg viewBox="0 0 24 24">${IC[t[0]]}</svg>${t[1]}</button>`).join('')}</nav>`;
    const sm=sel?c.members.find(x=>x.id===sel):null;
    if(sm)h+=`<div class="ov" data-act="cancel"></div><div class="sheet"><div class="row sp"><div><div class="nm" style="font-size:18px">${esc(sm.name)}</div><div class="mu">Terbayar ${sm.w} minggu</div></div>${pill(sm)}</div><div class="chips"><button class="g" data-act="qk" data-id="1">1 minggu<small>${rp(c.tarif)}</small></button><button class="g" data-act="qk" data-id="4">1 bulan<small>${rp(c.tarif*4)}</small></button><button class="g" data-act="qk" data-id="8">2 bulan<small>${rp(c.tarif*8)}</small></button></div><input id="pn" type="number" inputmode="numeric" placeholder="Atau isi nominal bebas (Rp)"><div id="pv" class="pv mu"></div><div class="row"><button class="g" data-act="cancel">Batal</button><button data-act="pay" style="flex:1">Catat pembayaran</button></div></div>`;
  }
  a.innerHTML=h;
  if(view==='pub'&&det&&det.k==='ptx'){const bb=allB().find(z=>z.k.id===det.c&&z.x.id===det.id);if(bb&&bb.x.t!=='out')capInfo(bb.k,bb.x)}
  if(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),2600);msg=''}
  if(view==='mhs'&&mhs&&!mhs.m)list();
  const ev=(id,fn)=>{if($(id))$(id).addEventListener('change',fn)};
  ev('pp',e=>{per=+e.target.value;render()});
  ev('rf',e=>file(e.target.files[0],t=>{try{const d=JSON.parse(t);if(!Array.isArray(d.classes))throw 0;S=d;S.cur=null;save();msg='Backup dipulihkan.';applyTheme();render()}catch(x){msg='File backup tidak valid.';render()}},false));
  ev('qf',e=>file(e.target.files[0],async u=>{if(u.length>1400000){msg='Gambar terlalu besar. Maksimal 1 MB.';render();return}const k=cls();k.qris=u;k.hash=await sha(u);save();msg='QRIS tersimpan.';render()},true));
}
function file(f,cb,url){if(!f)return;const r=new FileReader();r.onload=()=>cb(r.result);url?r.readAsDataURL(f):r.readAsText(f)}
function list(){const k=S.classes.find(x=>x.id===mhs.c),s=q.toLowerCase().trim();if(s.length<2){$('sl').innerHTML='<div class="empty">Ketik minimal 2 huruf nama atau NIM.</div>';return}$('sl').innerHTML=k.members.filter(m=>(m.name+' '+(m.nim||'')).toLowerCase().includes(s)).map(m=>`<div class="tr" style="cursor:default"><span class="av">${ini(m.name)}</span><span class="grow"><div class="nm">${esc(m.name)}</div><div class="mu">${esc(m.nim||'')}</div></span><button data-act="mhspick" data-id="${m.id}">Pilih</button></div>`).join('')||'<div class="empty">Nama tidak ditemukan.</div>'}
const pubL=(c,x)=>{const m=x.t==='in'&&x.m?c.members.find(z=>z.id===x.m):null;return m?'Iuran '+(m.pid||'mahasiswa')+(x.w?' ('+x.w+' mgg)':''):String(x.note||'')};
function search(s){const c=cls(),t=s.toLowerCase().trim(),o=$('sr');if(!o)return;if(!t){o.innerHTML='';return}
  const ts=c.tx.map((x,i)=>[x,i]).filter(z=>{const m=z[0].m&&c.members.find(k=>k.id===z[0].m);return (pubL(c,z[0])+' '+((m&&m.pid)||'')+' '+(z[0].h||'')).toLowerCase().includes(t)}).slice(0,8);
  o.innerHTML=`<div class="card"><b>Hasil pencarian</b>`+ts.map(z=>trow(z[0],z[1],pubL(c,z[0]))).join('')+(ts.length?'':'<div class="empty">Tidak ada hasil.</div>')+'</div>'}
function csvData(c){
  const req=per*4,e=v=>'"'+String(v).replace(/"/g,'""')+'"';
  const L=[['Kelas','Periode s/d','Nama','NIM','Status','Total setoran (Rp)','Minggu terbayar','Bulan lunas','Tunggakan (Rp)','Riwayat bayar'].map(e).join(',')];
  c.members.forEach(m=>{const t=c.tx.filter(x=>x.m===m.id),tot=t.reduce((a,x)=>a+x.n,0),ok=m.w>=req;
    L.push([c.name,mn(c,per-1),m.name,m.nim||'',ok?'SUDAH BAYAR':'BELUM BAYAR (MERAH)',tot,m.w,lunasTxt(c,m.w),Math.max(0,req-m.w)*c.tarif,t.map(x=>tgl(x.d)+': '+rp(x.n)+' (Mgg '+x.f+'-'+x.to+', '+wk(c,x.f)+')').join(' | ')].map(e).join(','))});
  return '\ufeff'+L.join('\r\n')}
async function dlf(name,data){
  try{if(DL){await DL.save({filename:name,data});return}
    const u=URL.createObjectURL(new Blob([data],{type:'text/plain'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);msg='File diunduh.'
  }catch(x){if(x&&x.code!=='declined')msg='Gagal mengunduh. Pakai Salin teks.'}}
$('app').addEventListener('input',e=>{
  if(e.target.id==='sq'){q=e.target.value;list()}
  if(e.target.id==='srch')search(e.target.value);
  if(e.target.id==='pn'){const c=cls(),n=parseInt(e.target.value)||0,w=Math.floor(n/c.tarif),m=c.members.find(x=>x.id===sel);$('pv').textContent=w?`${w} minggu: Mgg ${m.w+1}–${m.w+w} (${wk(c,m.w+1)})`+(n%c.tarif?` · sisa ${rp(n%c.tarif)} tidak dihitung`:''):'Belum cukup untuk 1 minggu'}});
$('app').addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act,id=b.dataset.id,c=cls(),now=new Date().toISOString();
  if(act==='newclass'){const n=val('cn').toUpperCase(),i=parseInt(val('ci'))||0;if(!admin||S.classes.length>=8){msg='Maksimal 8 kelas.'}else if(!n||i<=0){msg='Isi nama kelas dan iuran mingguan.'}else if(S.classes.some(k=>k.name===n)){msg='Nama kelas sudah ada.'}else{const k={id:uid(),name:n,tarif:i,pen:val('cp'),start:val('cs')||'2026-09',members:[],tx:[]};S.classes.push(k);S.cur=k.id;view='main';tab='home';det=null}}
  else if(act==='open'&&admin){S.cur=id;view='main';tab='home';det=null;sel=null;win=0}
  else if(act==='home'){S.cur=null;view='pick';mhs=null;det=null}
  else if(act==='loginopen'){login=true}
  else if(act==='closelogin'){login=false}
  else if(act==='dologin'){const p=val('lp'),hp=await sha('pin|'+p);if(p.length<4){msg='PIN minimal 4 angka.'}else if(!hp){msg='Perangkat ini tidak mendukung PIN.'}else if(!S.pin){if(p!==val('lp2')){msg='PIN tidak sama.'}else{S.pin=hp;admin=true;login=false;msg='PIN dibuat. Kamu masuk sebagai admin.'}}else if(hp===S.pin){admin=true;login=false;msg='Masuk sebagai admin.'}else{msg='PIN salah.'}}
  else if(act==='logout'){admin=false;S.cur=null;view='pick';det=null;sel=null;msg='Keluar dari admin.'}
  else if(act==='fetchkurs'){const o=await loadKurs(true);msg=o?'Kurs diperbarui dari internet.':'Gagal mengambil kurs. Pakai kurs manual.'}
  else if(act==='setkurs'){const r=parseInt(val('kr'));if(!r||r<1000){msg='Isi kurs yang masuk akal, mis. 18179.'}else{S.kurs={r,d:tgl(new Date()),manual:1};msg='Kurs disimpan.'}}
  else if(act==='newfocus'){const el=$('cn');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus()}return}
  else if(act==='mhsclass'){view='mhs';mhs={c:id};q=''}
  else if(act==='mhspick'){mhs.m=id;mhs.pay=false}
  else if(act==='mhspay'){mhs.pay=true}
  else if(act==='mhsback'){mhs={c:mhs.c};q=''}
  else if(act==='tab'){tab=id;armed=null;sel=null;det=null}
  else if(act==='ptx'||act==='pubgo'){view='pub';S.cur=null;mhs=null;sel=null;armed=null;det={k:'ptx',c:b.dataset.k,id}}
  else if(act==='txdet'){det={k:'tx',id};armed=null}
  else if(act==='memdet'){det={k:'mem',id}}
  else if(act==='back'){det=null;armed=null}
  else if(act==='win'){win=Math.max(0,Math.min(2,win+(+id)))}
  else if(act==='zoom'){zoom=id}
  else if(act==='sel'){sel=id}
  else if(act==='cancel'){sel=null}
  else if(act==='theme'){S.theme=id;applyTheme()}
  else if(act==='warna'){S.warna=id;applyTheme()}
  else if(act==='verify'){const v=await verify(c);msg=v<0?'Rantai valid. Semua hash cocok.':'Rantai rusak di blok #'+(v+1)}
  else if(act==='qk'){$('pn').value=c.tarif*(+id);$('pn').dispatchEvent(new Event('input',{bubbles:true}));return}
  else if(act==='pay'){const m=c.members.find(x=>x.id===sel),n=parseInt(val('pn'))||0,w=Math.floor(n/c.tarif);if(!w){msg='Nominal belum cukup untuk 1 minggu ('+rp(c.tarif)+').'}else{c.tx.push({id:uid(),t:'in',n,w,m:m.id,f:m.w+1,to:m.w+w,note:'Iuran '+(m.pid||'mhs')+' ('+w+' mgg)',d:now});m.w+=w;await rechain(c);sel=null;msg='Tercatat: '+w+' minggu untuk '+m.name}}
  else if(act==='bulk'){val('bm').split('\n').forEach(l=>{const p=l.split(/[,;\t]/).map(s=>s.trim());if(p[0])c.members.push({id:uid(),name:p[0],nim:p[1]||'',pid:(p[2]||'').toUpperCase()||newPid(),w:0})})}
  else if(act==='delm'){if(armed!==id){armed=id;render();return}c.members=c.members.filter(x=>x.id!==id);armed=null}
  else if(act==='addout'){const n=parseInt(val('en'));if(!n||n<=0){msg='Isi jumlah pengeluaran.'}else{c.tx.push({id:uid(),t:'out',n,note:val('ek')||'Pengeluaran',d:now,...(val('ep')?{proof:val('ep')}:{})});await rechain(c);msg='Pengeluaran tersimpan.'}}
  else if(act==='setsave'){const nn=val('sn').toUpperCase();if(nn&&S.classes.some(k=>k.id!==c.id&&k.name.toLowerCase()===nn.toLowerCase())){msg='Nama kelas sudah dipakai kelas lain.';render();return}if(nn)c.name=nn;c.tarif=parseInt(val('st'))||c.tarif;c.pen=val('sp');c.start=val('ss')||c.start;msg='Pengaturan tersimpan.'}
  else if(act==='csv'){await dlf('rekap-'+c.name.replace(/\W+/g,'-')+'-bln'+per+'.csv',csvData(c));save();render();return}
  else if(act==='txt'){const t=$('tx');t.style.display='block';t.value=csvData(c).slice(1);t.rows=8;t.select();return}
  else if(act==='backup'){await dlf('backup-dana-kelas.json',JSON.stringify(S));render();return}
  save();render();
});
render();loadKurs().then(o=>{if(o)render()});
