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
/* Tema awal: terang. Pilihan Otomatis/Terang/Gelap tetap sama. */
if(!S.theme){S.theme='light';try{applyTheme()}catch(e){}}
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
  const tile=(act,id,ic,nm,sub,v)=>`<button class="tile" data-act="${act}" data-id="${esc(id)}"><span class="av">${ic}</span><div class="nm">${nm}</div><div class="mu sm">${sub}</div><div class="tv">${rpS(v)}</div></button>`;
  const lock=(ic,nm,sub,v)=>`<div class="tile terkunci"><span class="av">${ic}</span><div class="nm">${nm}</div><div class="mu sm">${sub} · 🔒</div><div class="tv">${rpS(v)}</div></div>`;
  const empty=()=>admin&&!isB()?'<button class="tile e" data-act="newfocus"><div style="font-size:24px">+</div><div class="sm">Tambah</div></button>':'<div class="tile e"><div class="sm">Belum tersedia</div></div>';
  let T='',title,tip;
  if(!nav.p){title='Prodi';P.forEach(p=>{const a=S.classes.filter(k=>k.p===p);T+=tile('navp',p,ini(p),esc(p),a.length+' kelas · '+mem(a)+' mhs',bal(a))});for(let i=P.length;i<8;i++)T+=empty();tip=''}
  else if(!nav.s){title=esc(nav.p);for(let i=1;i<=8;i++){const a=S.classes.filter(k=>k.p===nav.p&&k.sem===i);T+=tile('navs',i,i,'Semester '+i,a.length+' kelas · '+mem(a)+' mhs',bal(a))}tip='Ketuk semester untuk memilih kelas.'}
  else{title=esc(nav.p)+' · Semester '+nav.s;const a=ks.slice().sort((x,y)=>x.kl<y.kl?-1:1);a.forEach(k=>{if(k.ro)T+=lock(ini(k.kl),esc(kn(k.kl)),km(k)+' mhs',kb(k));else T+=tile(admin?'open':'mhsclass',k.id,ini(k.kl),esc(kn(k.kl)),km(k)+' mhs',kb(k))});for(let i=a.length;i<4;i++)T+=empty();tip=isB()?'Hanya kelasmu yang bisa dibuka. Kelas lain terkunci.':admin?'Mode admin aktif. Ketuk kelas untuk mengelola.':'Ketuk kelasmu untuk bayar iuran.'}
  t.innerHTML=T;
  h2.innerHTML=(nav.p?'<button class="g" data-act="navup" style="margin-right:8px">‹</button>':'')+title;
  if(hint){hint.textContent=tip;hint.style.display=tip?'':'none'}
  t.className='tiles'+(nav.p?'':' lvl-p');
  const fl=document.querySelector('#app .flow span');
  if(fl){fl.innerHTML='Prodi <b>'+P.length+'/8</b> · Kelas <b>'+S.classes.length+'</b> · Mahasiswa <b>'+mem(S.classes)+'</b>';
    Array.from(fl.parentNode.children).forEach(s=>{if(s!==fl)s.remove()})}
  const all=[];S.classes.forEach(k=>k.tx.forEach(x=>all.push(x)));
  all.sort((a,b)=>new Date(a.d)-new Date(b.d));
  const R=blocks().filter(b=>ks.includes(b.k)).reverse();
  const sec=document.createElement('div');
  sec.innerHTML=`<h2 style="margin-bottom:2px">Riwayat transaksi</h2><div class="mu sm" style="margin:0 2px 8px">Ketuk transaksi untuk memeriksa hash.</div><div id="alur">${riwayat(R)}</div><h2>Total dana semua jurusan</h2><div class="card">${chart({tx:all})}</div>`;
  const ref=hint||t;Array.from(sec.childNodes).reverse().forEach(n=>ref.after(n));
  if(admin){
    const o=$('cn');if(o){const cd=o.closest('.card'),hh=cd.previousElementSibling;cd.remove();if(hh&&hh.tagName==='H2')hh.remove()}
    if(!isB()){
    const f=document.createElement('div');
    f.innerHTML=`<h2>Tambah kelas</h2><div class="card"><input id="cn" placeholder="Nama prodi, mis. Sistem Informasi" value="${esc(nav.p||'')}"><input id="cm" type="number" inputmode="numeric" placeholder="Semester (1-8)" value="${nav.s||''}"><input id="ck" placeholder="Kelas dan shift, mis. A1 S"><input id="ci" type="number" inputmode="numeric" placeholder="Iuran per minggu, mis. 5000"><input id="cp" placeholder="Nama penerima QRIS (bendahara)"><div class="mu" style="margin-top:6px">Bulan mulai iuran</div><input id="cs" type="month" value="2026-09"><button class="full" data-act="newclass" style="margin-top:8px">Buat kelas</button></div>`;
    const kd=[...pad.children].find(n=>n.tagName==='H2'&&n.textContent==='Kurs dolar');
    Array.from(f.childNodes).forEach(n=>kd?pad.insertBefore(n,kd):pad.appendChild(n));
    }
  }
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
+'.hml{font-size:12px;opacity:.6;padding:8px 12px 0}'
+'.hmt{display:flex;gap:6px;padding:4px 6px 8px}'
+'.hmt button{text-align:center;padding:8px 4px;font-size:13px;border:1px solid rgba(128,128,128,.35)}'
+'.hmt button.on{background:#2970ff;color:#fff;border-color:#2970ff}'
+'#psr{position:fixed;inset:0;z-index:60;overflow:auto;-webkit-overflow-scrolling:touch}'
+'.srb{position:sticky;top:0;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,.1);z-index:2}'
+'.srf{display:flex;align-items:center;gap:10px;background:#fff;border:0;border-radius:12px;padding:8px 12px;color:#5b6486}'
+'.srf input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#1a1f36;font-size:16px;padding:4px 0;margin:0;box-shadow:none}'
+'.srf input::placeholder{color:#8a92ad}'
+'.srx{background:transparent;border:0;color:#5b6486;padding:2px;line-height:0;cursor:pointer}'
+'.srl{padding:6px 18px 28px}'
+'.srh{font-size:14px;opacity:.65;padding:12px 4px}'
+'.srr{display:flex;align-items:flex-start;gap:12px;padding:12px 4px;border-bottom:1px solid rgba(128,128,128,.25);cursor:pointer}'
+'.srr .grow{flex:1;min-width:0}'
+'.srv{text-align:right}'
+'.srk{display:inline-block;font-size:11px;font-weight:500;letter-spacing:.3px;padding:2px 8px;border-radius:6px}'
+'.srk.s{background:#e6ebfa;color:#1b3a8f}'
+'.srk.m{background:#f4e4f7;color:#8a2398}'
+'.srr .in{color:#16a34a;white-space:nowrap}.srr .out{color:#ef4444;white-space:nowrap}'
+'#psr mark{background:rgba(255,184,0,.3);color:inherit;border-radius:4px;padding:0 3px}';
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
  g.appendChild(sb);g.appendChild(hb);top.appendChild(g);
  try{const c=getComputedStyle(hd).backgroundColor;top.style.background=(c&&c!=='rgba(0, 0, 0, 0)')?c:'#081540'}catch(e){top.style.background='#081540'}
}
function menu(){
  const old=document.getElementById('hm');if(old){old.remove();return}
  const cbs=document.querySelectorAll('.cloudbtn'),cb=cbs[0],mg=cbs[1],th=S.theme||'light',o=document.createElement('div');o.id='hm';
  const lg=!!window.cloudRole,stt=/^(Tersimpan|Gagal)/.test(window.cloudStatus||'')?window.cloudStatus:'';
  o.innerHTML='<div class="hmb"></div><div class="hmp"><button data-m="home">Beranda</button><button data-m="page" data-u="info/cara-bayar.html">Cara bayar</button><button data-m="page" data-u="info/keamanan.html">Keamanan dan verifikasi</button><button data-m="page" data-u="info/privasi.html">Privasi</button><button data-m="page" data-u="info/layanan.html">Ketentuan layanan</button><button data-m="page" data-u="info/tentang.html">Tentang</button>'+(window.cloudRole==='dev'&&mg?'<button data-m="mgr">Akun bendahara</button>':'')+'<div class="hml">Bahasa</div><div class="hmt"><button class="on" data-m="lang" data-v="id">Indonesia</button><button data-m="lang" data-v="en">English</button></div><div class="hml">Tema</div><div class="hmt">'+[['auto','Otomatis'],['light','Terang'],['dark','Gelap']].map(t=>'<button data-m="th" data-v="'+t[0]+'" class="'+(th===t[0]?'on':'')+'">'+t[1]+'</button>').join('')+'</div>'+(cb?'<button data-m="cloud">'+(lg?'Keluar':'Masuk admin')+'</button>'+(lg&&stt?'<div class="hml" style="padding-top:0">'+esc(stt)+'</div>':''):'')+'</div>';
  document.body.appendChild(o);
  o.addEventListener('click',e=>{
    const b=e.target.closest('[data-m]');
    if(!b){o.remove();return}
    const m=b.dataset.m;o.remove();
    if(m==='page'){location.href=b.dataset.u}
    else if(m==='lang'){if(b.dataset.v==='en')location.href='info/about-en.html'}
    else if(m==='home'){const x=document.querySelector('#app .brand');if(x)x.click()}
    else if(m==='th'){S.theme=b.dataset.v;applyTheme();save();render()}
    else if(m==='mgr'&&mg)mg.click();
    else if(m==='cloud'&&cb)cb.click();
  });
}
document.getElementById('app').addEventListener('click',e=>{
  if(e.target.closest('.hamb'))menu();
  else if(e.target.closest('.srbtn'))opensr();
});
const _r=render;
render=async function(){mig();await _r.apply(this,arguments);try{post()}catch(e){console.error(e)}try{bar()}catch(e){console.error(e)}try{if(sopen)rs()}catch(e){console.error(e)}};
render();
})();
