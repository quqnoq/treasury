(function(){
const root=document.getElementById("voting");if(!root)return;
root.innerHTML=`<div class="vt"><h3><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2" stroke-linejoin="round"><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/></svg>Voting</h3><hr>
<div class="r"><b>#1 · Lainnya</b><span id="sh"></span></div><div class="ok">✓ Lolos · 5/8 · <span id="rl">baru saja</span></div>
<div class="dt" id="dt"></div><button id="bt">Simulasi terkunci di Bitcoin</button></div>`;
const $=i=>document.getElementById(i),t0=Date.now(),P="0".repeat(64),F=t=>new Date(t).toLocaleString("id-ID");
const I=(c,d)=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round">${d}</svg>`;
const CL=I("#64748b",'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),LK=I("#16a34a",'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
let h="",L=0;
const draw=()=>{$("dt").innerHTML=`waktu: ${F(t0)}<br>hash: ${h}<br>sebelumnya: ${P}<br>pengaju: AR · bitcoin: ${L?"terkunci "+F(L):"menunggu"}`;
$("sh").innerHTML=`<small style="font:13px monospace;color:#64748b">${h.slice(0,4)}…${h.slice(-4)}</small> ${L?LK:CL}`};
crypto.subtle.digest("SHA-256",new TextEncoder().encode(P+"voting1")).then(b=>{h=[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,0)).join("");draw()});
$("bt").onclick=()=>{L=Date.now();$("bt").disabled=1;draw()};
setInterval(()=>{const s=(Date.now()-t0)/1e3;$("rl").textContent=s<60?"baru saja":(s/60|0)+" mnt"},15000);draw();
})();
