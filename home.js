(function(){
const pc=n=>{const w=String(n).trim().split(/\s+/);return(w.length>1?w.map(x=>x[0]).join(''):String(n).slice(0,2)).toUpperCase()};
const kode=(p,s,k)=>pc(p)+' SEM'+s+' '+k;
const kn=k=>String(k).replace(/ S$/,' Siang').replace(/ M$/,' Malam');
const isB=()=>window.cloudRole==='bendahara';
const kb=k=>k.ro?(k.sumSaldo||0):sum(k,'in')-sum(k,'out');
const km=k=>k.ro?(k.sumN||0):k.members.length;
let nav={p:null,s:null},more=false;
function mig(){S.classes.forEach(k=>{if(k.p)return;const m=/^(\S+) SEM(\d+) (.+)$/.exec(k.name||'');if(m){k.p=m[1];k.sem=+m[2];k.kl=m[3]}else{k.p=k.name;k.sem=1;k.kl='A1 S';k.name=kode(k.p,1,'A1 S')}})}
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
  if(!nav.p){title='Prodi';P.forEach(p=>{const a=S.classes.filter(k=>k.p===p);T+=tile('navp',p,ini(p),esc(p),a.length+' kelas · '+mem(a)+' mhs',bal(a))});for(let i=P.length;i<8;i++)T+=empty();tip='Ketuk prodi untuk memilih semester.'}
  else if(!nav.s){title=esc(nav.p);for(let i=1;i<=8;i++){const a=S.classes.filter(k=>k.p===nav.p&&k.sem===i);T+=tile('navs',i,i,'Semester '+i,a.length+' kelas · '+mem(a)+' mhs',bal(a))}tip='Ketuk semester untuk memilih kelas.'}
  else{title=esc(nav.p)+' · Semester '+nav.s;const a=ks.slice().sort((x,y)=>x.kl<y.kl?-1:1);a.forEach(k=>{if(k.ro)T+=lock(ini(k.kl),esc(kn(k.kl)),km(k)+' mhs',kb(k));else T+=tile(admin?'open':'mhsclass',k.id,ini(k.kl),esc(kn(k.kl)),km(k)+' mhs',kb(k))});for(let i=a.length;i<4;i++)T+=empty();tip=isB()?'Hanya kelasmu yang bisa dibuka. Kelas lain terkunci.':admin?'Mode admin aktif. Ketuk kelas untuk mengelola.':'Ketuk kelasmu untuk bayar iuran.'}
  t.innerHTML=T;
  h2.innerHTML=(nav.p?'<button class="g" data-act="navup" style="margin-right:8px">‹</button>':'')+title;
  if(hint)hint.textContent=tip;
  const fl=document.querySelector('#app .flow span');if(fl)fl.innerHTML='Prodi <b>'+P.length+'/8</b> · Kelas <b>'+S.classes.length+'</b>';
  const all=[];S.classes.forEach(k=>k.tx.forEach(x=>all.push(x)));
  all.sort((a,b)=>new Date(a.d)-new Date(b.d));
  const R=[];ks.forEach(k=>k.tx.forEach(x=>R.push([k,x])));
  R.sort((a,b)=>new Date(b[1].d)-new Date(a[1].d));
  const lim=more?R.length:30;
  const rows=R.slice(0,lim).map(z=>{const k=z[0],x=z[1],o=x.t==='out',mb=k.members.find(m=>m.id===x.m),lb=o||admin?x.note:'Iuran '+(mb&&mb.pid?mb.pid:'mahasiswa')+(x.w?' ('+x.w+' mgg)':'');return `<div class="tr" style="cursor:default"><span class="grow"><div class="nm">${esc(lb)}</div><div class="mu sm">${esc(k.name)}</div></span><span class="r"><div class="${o?'out':'in'}">${o?'−':'+'}${rp(x.n)}</div><div class="mu sm">${tgl(x.d)}</div></span></div>`}).join('')+(R.length>lim?'<button class="g full" data-act="more" style="margin-top:8px">Tampilkan semua ('+R.length+')</button>':'');
  const sec=document.createElement('div');
  sec.innerHTML=`<h2>Total dana semua jurusan</h2><div class="card">${chart({tx:all})}</div><h2>Riwayat transaksi</h2><div class="card" id="alur">${rows||'<div class="empty">Belum ada transaksi.</div>'}</div>`;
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
+'.hamb{background:transparent;border:0;color:#fff;padding:6px;line-height:0;cursor:pointer}'
+'#hm{position:fixed;inset:0;z-index:55}'
+'.hmb{position:absolute;inset:0;background:rgba(0,0,0,.45)}'
+'.hmp{position:absolute;top:60px;right:12px;width:min(260px,calc(100vw - 24px));background:var(--sf,#fff);color:var(--ink,#111);border-radius:14px;padding:8px;box-shadow:0 10px 30px rgba(0,0,0,.35)}'
+'.hmp button{display:block;width:100%;text-align:left;background:transparent;border:0;color:inherit;padding:12px;border-radius:10px;font-size:15px}'
+'.hml{font-size:12px;opacity:.6;padding:8px 12px 0}'
+'.hmt{display:flex;gap:6px;padding:4px 6px 8px}'
+'.hmt button{text-align:center;padding:8px 4px;font-size:13px;border:1px solid rgba(128,128,128,.35)}'
+'.hmt button.on{background:#2970ff;color:#fff;border-color:#2970ff}';
document.head.appendChild(sty);
document.getElementById('app').addEventListener('click',e=>{
  if(!e.target.closest('.brand'))return;
  nav={p:null,s:null};more=false;
  S.cur=null;view='pick';mhs=null;det=null;sel=null;tab='home';login=false;
  render();
});
document.getElementById('app').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='navp'){nav={p:b.dataset.id,s:null};more=false}
  else if(a==='navs'){nav.s=+b.dataset.id;more=false}
  else if(a==='navup'){if(nav.s)nav.s=null;else nav.p=null;more=false}
  else if(a==='more')more=true;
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
function bar(){
  const top=document.querySelector('#app .top');if(!top||top.querySelector('.hamb'))return;
  const hd=top.closest('.hd'),g=document.createElement('div');g.className='tg';
  [...top.children].filter(n=>!n.classList.contains('brand')).forEach(n=>g.appendChild(n));
  const hb=document.createElement('button');hb.className='hamb';hb.setAttribute('aria-label','Menu');
  hb.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
  g.appendChild(hb);top.appendChild(g);
  try{const c=getComputedStyle(hd).backgroundColor;top.style.background=(c&&c!=='rgba(0, 0, 0, 0)')?c:'#081540'}catch(e){top.style.background='#081540'}
}
function menu(){
  const old=document.getElementById('hm');if(old){old.remove();return}
  const cbs=document.querySelectorAll('.cloudbtn'),cb=cbs[0],mg=cbs[1],th=S.theme||'auto',o=document.createElement('div');o.id='hm';
  const lg=!!window.cloudRole,stt=/^(Tersimpan|Gagal)/.test(window.cloudStatus||'')?window.cloudStatus:'';
  o.innerHTML='<div class="hmb"></div><div class="hmp"><button data-m="home">Beranda</button>'+(S.cur?'<button data-m="cls">Ganti kelas</button>':'')+(window.cloudRole==='dev'&&mg?'<button data-m="mgr">Akun bendahara</button>':'')+'<div class="hml">Tema</div><div class="hmt">'+[['auto','Otomatis'],['light','Terang'],['dark','Gelap']].map(t=>'<button data-m="th" data-v="'+t[0]+'" class="'+(th===t[0]?'on':'')+'">'+t[1]+'</button>').join('')+'</div>'+(cb?'<button data-m="cloud">'+(lg?'Keluar':'Masuk')+'</button>'+(lg&&stt?'<div class="hml" style="padding-top:0">'+esc(stt)+'</div>':''):'')+'</div>';
  document.body.appendChild(o);
  o.addEventListener('click',e=>{
    const b=e.target.closest('[data-m]');
    if(!b){o.remove();return}
    const m=b.dataset.m;o.remove();
    if(m==='home'){const x=document.querySelector('#app .brand');if(x)x.click()}
    else if(m==='cls'){const x=document.querySelector('#app [data-act="home"]');if(x)x.click()}
    else if(m==='th'){S.theme=b.dataset.v;applyTheme();save();render()}
    else if(m==='mgr'&&mg)mg.click();
    else if(m==='cloud'&&cb)cb.click();
  });
}
document.getElementById('app').addEventListener('click',e=>{if(e.target.closest('.hamb'))menu()});
const _r=render;
render=async function(){mig();await _r.apply(this,arguments);try{post()}catch(e){console.error(e)}try{bar()}catch(e){console.error(e)}};
render();
})();
