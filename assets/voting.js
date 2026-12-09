(function(){
const root=document.getElementById("voting"),app=document.getElementById("app");if(!root||!app)return;
root.className="card";
const P0="0".repeat(64),F=t=>new Date(t).toLocaleString("id-ID"),
E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])),
R=t=>{const s=(Date.now()-t)/1e3;return s<60?"baru saja":s<3600?(s/60|0)+" mnt":s<86400?(s/3600|0)+" jam":(s/86400|0)+" hari"},
I=d=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${d}</svg>`,
CL=`<i class="vc">${I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}</i>`,
LK=`<i class="vl">${I('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')}</i>`,
TK='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2" stroke-linejoin="round"><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/></svg>';
let list=[];
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,"0")).join("");
const it=x=>`<div class="vi"><div class="vh"><b style="flex:1">#${x.i} · ${E(x.kat)}</b><span class="vk">${x.h.slice(0,4)}…${x.h.slice(-4)} ${x.btc?LK:CL}</span></div>
<div class="${x.y>=5?"vo":"vn"}">${x.y>=5?"✓ Lolos":"✕ Ditolak"} · ${x.y}/8 · ${R(x.t)}</div>
<div class="vm">waktu: ${F(x.t)}<br>hash: ${x.h}<br>sebelumnya: ${x.p}<br>pengaju: ${E(x.by)} · bitcoin: ${x.btc?"terkunci ("+F(x.btc)+")":"menunggu"}</div></div>`;
function draw(){
 const l=list[list.length-1];
 root.innerHTML=`<div class="vh"><h3>${TK}Voting</h3><span class="vx">⌄</span></div>
<div class="vs">${l?`#${list.length} · ${E(l.kat)} · ${l.y>=5?"✓ Lolos":"✕ Ditolak"} ${l.y}/8 · ${R(l.t)}`:"Belum ada voting."}</div>
<div class="vb">${l?list.slice(-5).reverse().map(it).join(""):'<div class="vi vm">Riwayat dan hash muncul di sini setelah ada voting.</div>'}</div>`;
}
async function set(v){let p=P0,o=[];for(const x of v||[]){const h=await sha(p+JSON.stringify([x.kat,x.by,x.y,x.n,x.t]));o.push({...x,h,p,i:o.length+1});p=h}list=o;draw()}
function mount(){
 if(app.querySelector(".lvl-p")){if(root.parentNode!==app||app.lastElementChild!==root)app.appendChild(root)}
 else if(root.parentNode)root.remove();
}
new MutationObserver(mount).observe(app,{childList:true,subtree:true});
root.addEventListener("click",()=>root.classList.toggle("on"));
setInterval(draw,30000);
window.VotingBox={set};set([]);mount();
})();
