/* Tambah kelas tanpa mengetik: hanya kelas yang belum dibuat yang tampil.
   Muat SETELAH js/app.js dan js/home.js. */
(function(){
let fp='',fs=1,asal='',fi='5000',fn='',fb='2026-09';
const pc=n=>{const w=String(n).trim().split(/\s+/);return(w.length>1?w.map(x=>x[0]).join(''):String(n).slice(0,2)).toUpperCase()};
const norm=k=>String(k||'').trim().toUpperCase().replace(/\s+/g,' ').replace(/ (PAGI|S)$/,' P').replace(/ MALAM$/,' M');
const label=k=>k.replace(/ P$/,' Pagi').replace(/ M$/,' Malam');
const daftarProdi=()=>[...new Set(S.classes.map(k=>k.p).filter(Boolean))].sort();
const belumAda=(p,s)=>['A','B'].flatMap(h=>[h+s+' P',h+s+' M'])
  .filter(kl=>!S.classes.some(k=>k.p===p&&+k.sem===+s&&norm(k.kl)===kl));

function isi(kartu){
  const P=daftarProdi();
  if(!P.includes(fp))fp=P[0]||'';
  const sisa=belumAda(fp,fs);
  const opsi=(v,t,pilih)=>'<option value="'+esc(v)+'"'+(pilih?' selected':'')+'>'+esc(t)+'</option>';
  kartu.id='pilihkelas';
  kartu.innerHTML=
    '<div class="mu">Prodi</div><select id="cn">'+P.map(p=>opsi(p,p,p===fp)).join('')+'</select>'
    +'<div class="mu">Semester</div><select id="pk-s">'+[1,2,3,4,5,6,7,8].map(s=>opsi(s,'Semester '+s,s===fs)).join('')+'</select>'
    +'<div class="mu">Iuran per minggu (Rp)</div><input id="pk-i" type="number" inputmode="numeric" value="'+esc(fi)+'">'
    +'<div class="mu">Nama penerima QRIS (boleh kosong)</div><input id="pk-n" value="'+esc(fn)+'">'
    +'<div class="mu">Bulan mulai iuran</div><input id="pk-b" type="month" value="'+esc(fb)+'">'
    +'<div class="mu" style="margin:10px 0 4px">'+(sisa.length?'Belum dibuat. Ketuk untuk membuat:':'Semua kelas di semester ini sudah dibuat.')+'</div>'
    +sisa.map(kl=>'<button type="button" class="g full" data-mk="'+kl+'" style="margin-top:6px">+ '+label(kl)+'</button>').join('');
}

function pasang(){
  /* "P" ditampilkan "Pagi", "M" ditampilkan "Malam" */
  document.querySelectorAll('#app .kt td.tl').forEach(td=>{
    const t=td.firstChild;
    if(t&&t.nodeType===3){
      const baru=t.textContent
        .replace(/ P(?=\s*(🔒|$))/,' Pagi')
        .replace(/ M(?=\s*(🔒|$))/,' Malam');
      if(baru!==t.textContent)t.textContent=baru;
    }
  });
  const cm=document.getElementById('cm');if(!cm)return;
  const cn=document.getElementById('cn'),kunci=cn.value+'|'+cm.value;
  /* ikuti prodi/semester yang sedang dibuka */
  if(kunci!==asal){asal=kunci;if(cn.value)fp=cn.value;if(cm.value)fs=+cm.value}
  isi(cm.closest('.card'));
}

const app=document.getElementById('app');
app.addEventListener('change',e=>{
  const id=e.target.id,v=e.target.value,kartu=e.target.closest('#pilihkelas');
  if(!kartu)return;
  if(id==='cn'){fp=v;isi(kartu)}
  else if(id==='pk-s'){fs=+v;isi(kartu)}
  else if(id==='pk-i')fi=v;
  else if(id==='pk-n')fn=v;
  else if(id==='pk-b')fb=v;
});
app.addEventListener('click',async e=>{
  const b=e.target.closest('[data-mk]');
  if(!b||!admin||window.cloudRole==='bendahara')return;
  const kl=b.dataset.mk,iuran=parseInt(val('pk-i'))||0,y=window.scrollY;
  if(iuran<=0){msg='Isi iuran per minggu.'}
  else if(belumAda(fp,fs).includes(kl)){
    fi=val('pk-i');fn=val('pk-n');fb=val('pk-b')||fb;
    S.classes.push({id:uid(),name:pc(fp)+' SEM'+fs+' '+kl,p:fp,sem:fs,kl,tarif:iuran,pen:fn,start:fb,members:[],tx:[]});
    save();msg='Kelas '+label(kl)+' dibuat.';
  }
  await render();window.scrollTo(0,y);
});

const sebelum=render;
render=async function(){await sebelum.apply(this,arguments);try{pasang()}catch(e){console.error(e)}};
render();
})();
