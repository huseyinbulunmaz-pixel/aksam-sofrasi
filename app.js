import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import{getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,signOut,updateProfile}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import{getMessaging,getToken,isSupported}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";
import{initializeFirestore,persistentLocalCache,persistentMultipleTabManager,doc,getDoc,setDoc,deleteDoc,collection,onSnapshot,writeBatch}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const app=initializeApp({apiKey:"AIzaSyAy_ircGJ4UN0hHsP3rZzJSNcWLycHzev0",authDomain:"aksam-sofrasi.firebaseapp.com",projectId:"aksam-sofrasi",storageBucket:"aksam-sofrasi.firebasestorage.app",messagingSenderId:"903035915770",appId:"1:903035915770:web:4da883ef7a2fd763be6843"});
const auth=getAuth(app);
let fs;try{fs=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})}catch(e){fs=initializeFirestore(app,{})}
const VAPID="BKGQ1ETpeVYXDF397EnGj6HBaz-tKuuiFAvjFRScUTT3y0SUWX3DaQMFsAUNl6iDz8I9DCNL70Tr5L2KB71V_wA";
let USER=null,EV=null,EVDOC={},UYE={},unsubs=[],authMode="giris",authErr="",busy=false;

const SLOTS=[["corba","Çorba","#e0a040"],["ana","Ana yemek","#c63a26"],["yan","Yanında","#b08a5a"],["salata","Salata","#3f9a4a"],["tatli","Tatlı","#8a4b93"]];
const CATN={corba:"Çorba",ana:"Ana yemek",yan:"Yanında",salata:"Salata",tatli:"Tatlı"};
const KN={et:"Et / kıyma",tavuk:"Tavuk",baklagil:"Baklagil",sebze:"Sebze / zeytinyağlı",balik:"Balık",hamur:"Hamur işi"};
const KYAN={et:["pirinc_pilavi","bulgur_pilavi","firin_patates"],tavuk:["pirinc_pilavi","bulgur_pilavi","tereyagli_makarna"],baklagil:["pirinc_pilavi","sehriyeli_pilav","yogurt_kase"],sebze:["yogurt_kase","pirinc_pilavi"],balik:["firin_patates"],hamur:["yogurt_kase"]};
const MEAS={sb:"su bardağı",yk:"yemek kaşığı",tk:"tatlı kaşığı",ck:"çay kaşığı",pk:"paket",tane:"tane",tutam:"tutam",kf:"kahve fincanı"};
const GUN=["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"],GK=["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"];
const AY=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const pd=s=>{const[a,b,c]=s.split("-").map(Number);return new Date(a,b-1,c)};
const add=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x};
const mon=d=>add(d,-((d.getDay()+6)%7));
const today=()=>ymd(new Date());
const dl=s=>{const d=pd(s);return d.getDate()+" "+AY[d.getMonth()].slice(0,3)};
const SV={plan:{},kiler:{},tarif:{},ayar:{},rapor:{},bildirim:{}};
let ING={},BASE=[],R=[],BY={},db=null,canWrite=true;
const st={tab:"plan",mode:"hafta",anchor:mon(new Date()),cat:"hepsi",q:"",ek:"7",kq:""};
const kisi=()=>Math.max(1,Number(SV.ayar.genel?.kisi)||4);
const hedef=()=>Math.max(0,Number(SV.ayar.genel?.hedef)||0);
const pkc=p=>SLOTS.reduce((t,[s])=>t+(BY[p?.[s]]?.kc||0),0);

/* ---------- format ---------- */
function fr(x){if(x<=0)return"0";const w=Math.floor(x+1e-9),r=x-w;const F=[[0,""],[.25,"¼"],[1/3,"⅓"],[.5,"½"],[2/3,"⅔"],[.75,"¾"],[1,""]];let b=F[0];for(const f of F)if(Math.abs(r-f[0])<Math.abs(r-b[0]))b=f;const W=b[0]===1?w+1:w;return(W?String(W):"")+b[1]||"¼"}
function amt(k,a){const d=ING[k];if(!d)return String(a);if(d.b==="g"||d.b==="ml"){const big=d.b==="g"?"kg":"L";if(a>=1000)return(Math.round(a/100)/10).toLocaleString("tr-TR")+" "+big;return(a<10?Math.round(a*10)/10:Math.round(a)).toLocaleString("tr-TR")+" "+d.b}return fr(a)+" "+(d.l||"adet")}
function ingTxt(g,f){const[k,a,q,u]=g,d=ING[k];if(q&&MEAS[u]){const m=fr(q*f)+" "+MEAS[u];return(d&&(d.b==="g"||d.b==="ml")&&!d.st)?m+" ("+amt(k,a*f)+")":m}return amt(k,a*f)}
function buy(k,x){const d=ING[k];if(!d)return x;if(d.b==="g"||d.b==="ml"){if(x<=20)return Math.ceil(x/5)*5;if(x<=200)return Math.ceil(x/25)*25;return Math.ceil(x/50)*50}return Math.ceil(x-1e-9)}
function nutr(r){const t=[0,0,0,0];for(const[k,a]of r.g){const d=ING[k];if(!d)continue;const g=(d.b==="adet"||d.b==="demet")?a*(d.w||0):a;t[0]+=g/100*d.kc;t[1]+=g/100*d.p;t[2]+=g/100*d.c;t[3]+=g/100*d.f}const s=r.s||1;return{kc:Math.round(t[0]/s),p:Math.round(t[1]/s*10)/10,cb:Math.round(t[2]/s*10)/10,f:Math.round(t[3]/s*10)/10}}

/* ---------- data ---------- */
function rebuild(){R=BASE.slice();for(const[id,v]of Object.entries(SV.tarif)){if(!v||!v.n||!Array.isArray(v.g))continue;const r={id,n:String(v.n),c:CATN[v.c]?v.c:"ana",s:Number(v.s)||4,t:Number(v.t)||0,g:v.g.filter(x=>Array.isArray(x)&&ING[x[0]]).map(x=>[x[0],Number(x[1])||0]),y:Array.isArray(v.y)?v.y.map(String):[],k:KN[v.k]?v.k:undefined,u:1};r.yan=r.c==="ana"?(KYAN[r.k]||[]):undefined;Object.assign(r,nutr(r));R.push(r)}BY={};for(const r of R)BY[r.id]=r}
function put(col,id,data){if(data===null)delete SV[col][id];else SV[col][id]=data;if(col==="tarif")rebuild();schedule();if(!EV)return Promise.resolve();
 const ref=doc(fs,"evler",EV,col,id);return(data===null?deleteDoc(ref):setDoc(ref,data)).catch(e=>{if(e&&e.code==="permission-denied"){canWrite=false;toast("Değişiklik kaydedilemedi: bu evde düzenleme yetkiniz yok.");render()}else if(e&&e.code==="resource-exhausted")toast("Günlük ücretsiz kullanım sınırı doldu, yarın tekrar deneyin.");else toast("Kaydedilemedi, tekrar deneyin.")})}
let rt=null;function schedule(){clearTimeout(rt);rt=setTimeout(()=>{render();writeReport()},60)}

/* ---------- needs & missing ---------- */
function dayNeeds(date,out,force){const d=SV.plan[date];if(!d||(d.pisti&&!force))return out;for(const[s]of SLOTS){const r=BY[d[s]];if(!r)continue;const f=kisi()/r.s;for(const[k,a]of r.g){if(k==="su")continue;out[k]=(out[k]||0)+a*f}}return out}
function needs(from,to){const out={},t=pd(today());for(let i=from;i<=to;i++)dayNeeds(ymd(add(t,i)),out);return out}
const have=k=>Number(SV.kiler[k]?.m)||0;
const stapleOut=k=>SV.kiler[k]&&Number(SV.kiler[k].m)===0;
function short(n){const o={};for(const[k,v]of Object.entries(n)){const d=ING[k];if(!d)continue;if(d.st){if(stapleOut(k))o[k]=v}else if(v-have(k)>1e-6)o[k]=v-have(k)}return o}
function missing(from,to){const all=short(needs(0,to)),pre=from>0?short(needs(0,from-1)):{},inR=needs(from,to),o={};for(const[k,v]of Object.entries(all)){if(!inR[k])continue;const d=ING[k];const x=d.st?v:v-(pre[k]||0);if(x>1e-6)o[k]=x}return o}
function dayMissing(date){return Object.keys(short(dayNeeds(date,{}))).length}
function recipeMissing(r,f){let n=0;for(const[k,a]of r.g){const d=ING[k];if(!d||k==="su")continue;if(d.st?stapleOut(k):have(k)+1e-6<a*f)n++}return n}

/* ---------- suggestions ---------- */
function used(ctx,date,slot,days){const s=new Set(),d=pd(date);for(let i=-days;i<=days;i++){if(!i)continue;const v=ctx[ymd(add(d,i))];if(v&&v[slot])s.add(v[slot])}return s}
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function pick(cat,avoid,ok){const all=R.filter(r=>r.c===cat);let c=all.filter(r=>!avoid.has(r.id)&&(!ok||ok(r)));if(!c.length)c=all.filter(r=>!avoid.has(r.id));if(!c.length)c=all;return c.length?rnd(c).id:null}
function pool(cat,avoid,ok){const all=R.filter(r=>r.c===cat);let c=all.filter(r=>!avoid.has(r.id)&&(!ok||ok(r)));if(!c.length)c=all.filter(r=>!avoid.has(r.id));return c.length?c:all}
function suggest(ctx,date){const prev=ctx[ymd(add(pd(date),-1))],pk=prev&&BY[prev.ana]?.k,H=hedef();
 const P={ana:pool("ana",used(ctx,date,"ana",12),r=>r.k!==pk),corba:pool("corba",used(ctx,date,"corba",6)),salata:pool("salata",used(ctx,date,"salata",3)),tatli:pool("tatli",used(ctx,date,"tatli",6))};
 const one=()=>{const ana=P.ana.length?rnd(P.ana).id:null,A=BY[ana];let yan=null;if(A&&A.yan&&A.yan.length){const ok=A.yan.filter(y=>BY[y]);const ys=ok.filter(y=>y!==prev?.yan);yan=rnd(ys.length?ys:ok)||null}
  return{corba:P.corba.length?rnd(P.corba).id:null,ana,yan,salata:P.salata.length?rnd(P.salata).id:null,tatli:P.tatli.length?rnd(P.tatli).id:null,kilit:false,pisti:false}};
 if(!H)return one();let best=null,bs=Infinity;const sc=(c,pen)=>{const t=pkc(c);return(t<=H?H-t:100000+t-H)+pen};for(let i=0;i<3000;i++){const c=one();let x=sc(c,0);if(x<bs){bs=x;best=c}if(c.yan){const c2={...c,yan:null};x=sc(c2,150);if(x<bs){bs=x;best=c2}}if(bs<40)break}return best}
async function fill(dates,mode){if(!canWrite)return toast("Düzenleme yetkiniz yok.");const ctx={...SV.plan},t=today(),w=[];for(const d of dates){if(d<t)continue;const c=ctx[d];if(c&&c.kilit)continue;if(mode==="bos"&&c&&c.ana)continue;ctx[d]=suggest(ctx,d);w.push(d)}
 if(!w.length)return toast(mode==="bos"?"Boş gün yok.":"Değiştirilecek gün yok (kilitli ya da geçmiş).");for(const d of w)put("plan",d,ctx[d]);toast(w.length+" gün için menü önerildi.")}
function weekDates(){return[...Array(7)].map((_,i)=>ymd(add(st.anchor,i)))}
function monthDates(){const a=st.anchor,m=new Date(a.getFullYear(),a.getMonth(),1),n=new Date(a.getFullYear(),a.getMonth()+1,0).getDate();return[...Array(n)].map((_,i)=>ymd(new Date(m.getFullYear(),m.getMonth(),i+1)))}

/* ---------- views ---------- */
function vPlan(){const t=today();let h=`<div class="bar"><div class="seg" role="group" aria-label="Görünüm"><button data-a="mode" data-v="hafta" aria-pressed="${st.mode==="hafta"}">Hafta</button><button data-a="mode" data-v="ay" aria-pressed="${st.mode==="ay"}">Ay</button></div>`;
 if(st.mode==="hafta"){const e=add(st.anchor,6);h+=`<div class="nav"><button class="btn sm" data-a="prev" aria-label="Önceki hafta">‹</button><span class="lbl">${st.anchor.getDate()} ${AY[st.anchor.getMonth()].slice(0,3)} – ${e.getDate()} ${AY[e.getMonth()].slice(0,3)}</span><button class="btn sm" data-a="next" aria-label="Sonraki hafta">›</button></div></div>
 <div class="bar"><button class="btn pri" data-a="fill" data-v="bos">Boş günleri doldur</button><button class="btn" data-a="fill" data-v="yenile">Kilitsizleri yenile</button><button class="btn" data-a="go-today">Bugün</button></div>${weekNote()}<div class="grid">${weekDates().map(d=>dayCard(d,t)).join("")}</div>`}
 else{const a=st.anchor;h+=`<div class="nav"><button class="btn sm" data-a="prev" aria-label="Önceki ay">‹</button><span class="lbl">${AY[a.getMonth()]} ${a.getFullYear()}</span><button class="btn sm" data-a="next" aria-label="Sonraki ay">›</button></div></div>
 <div class="bar"><button class="btn pri" data-a="fill" data-v="bos">Ayın boş günlerini doldur</button><button class="btn" data-a="fill" data-v="yenile">Kilitsizleri yenile</button></div>`;
 const ds=monthDates(),lead=(pd(ds[0]).getDay()+6)%7;h+=`<div class="month">${["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"].map(x=>`<div class="wd">${x}</div>`).join("")}${"<div></div>".repeat(lead)}${ds.map(d=>{const p=SV.plan[d],r=p&&BY[p.ana],m=p&&d>=t&&!p.pisti?dayMissing(d):0;return`<button class="mc${d===t?" today":""}${d<t?" out":""}" data-a="openday" data-d="${d}"><b>${pd(d).getDate()}</b><span>${r?esc(r.n):"—"}</span>${m?`<em>${m} eksik</em>`:""}</button>`}).join("")}</div>
 <p class="note" style="margin-top:12px">Bir güne dokunun, o haftanın ayrıntılı planı açılır.</p>`}
 return h}
function weekNote(){const H=hedef(),ks=weekDates().map(d=>pkc(SV.plan[d])).filter(Boolean);if(!ks.length)return"";const av=Math.round(ks.reduce((a,b)=>a+b,0)/ks.length),ov=H?ks.filter(k=>k>H).length:0;return`<p class="note">Bu hafta akşam yemeği ortalaması <b>${av} kcal</b> / kişi${H?` · hedef ${H} kcal${ov?` · <b style="color:var(--warn)">${ov} akşam hedefin üstünde</b>`:" · tüm akşamlar hedefte"}`:` · <button class="btn sm" data-a="settings" style="margin-left:4px">Kalori hedefi belirle</button>`}</p>`}
function dayCard(d,t){const p=SV.plan[d]||{},dt=pd(d),H=hedef();let kc=0;const rows=SLOTS.map(([s,l,c])=>{const r=BY[p[s]];if(r)kc+=r.kc;return`<button class="slot" data-a="pick" data-d="${d}" data-s="${s}"><i style="background:${c}"></i><span><span class="k">${l}</span><span class="v${r?"":" e"}">${r?esc(r.n):"Seçilmedi"}</span></span><span class="c">${r?r.kc+" kcal":"+"}</span></button>`}).join("");
 const m=d>=t&&!p.pisti&&p.ana?dayMissing(d):-1;const tags=(d===t?`<span class="tag t">Bugün</span>`:"")+(p.kilit?`<span class="tag lk">Kilitli</span>`:"")+(p.pisti?`<span class="tag ok">Pişti</span>`:m===0?`<span class="tag ok">Malzeme tamam</span>`:m>0?`<span class="tag no">${m} eksik</span>`:"");
 return`<article class="day${d===t?" today":""}${d<t?" past":""}" id="d-${d}"><div class="dh"><div class="dt">${GUN[dt.getDay()]}<span>${dl(d)}</span></div>${tags}</div>${rows}
 <div class="df"><span class="kc"${H&&kc>H?' style="color:var(--warn)"':""}>${kc?(H?kc+" / "+H+" kcal":kc+" kcal / kişi"):"Menü yok"}</span><button class="btn sm" data-a="reday" data-d="${d}">Yenile</button><button class="btn sm" data-a="lock" data-d="${d}">${p.kilit?"Kilidi aç":"Kilitle"}</button>${p.ana?`<button class="btn sm" data-a="cook" data-d="${d}">${p.pisti?"Geri al":"Pişirdik"}</button>`:""}</div>
 ${kc?`<div class="kcbar" title="${H?"Akşam kalori hedefine göre":"Günlük 2000 kcal içindeki payı"}"><div style="width:${Math.min(100,H?kc/H*100:kc/20)}%${H&&kc>H?";background:var(--warn)":""}"></div></div>`:""}</article>`}
function vTarif(){const f=kisi();const cats=[["hepsi","Tümü"],...Object.entries(CATN)];const ql=st.q.toLocaleLowerCase("tr");const list=R.filter(r=>(st.cat==="hepsi"||r.c===st.cat)&&(!ql||r.n.toLocaleLowerCase("tr").includes(ql))).sort((a,b)=>a.n.localeCompare(b.n,"tr"));
 return`<div class="chips">${cats.map(([k,l])=>`<button class="chip" data-a="cat" data-v="${k}" aria-pressed="${st.cat===k}">${l}</button>`).join("")}</div>
 <input class="search" id="tq" type="search" placeholder="Tarif ara…" value="${esc(st.q)}" aria-label="Tarif ara">
 <div class="bar"><span class="note" style="margin:0;flex:1">${list.length} tarif · miktarlar ${f} kişilik · kaloriler porsiyon başı, yaklaşık</span><button class="btn" data-a="newrec">+ Yeni tarif</button></div>
 <div class="list">${list.map(r=>{const m=recipeMissing(r,f/r.s);return`<button class="row" data-a="rec" data-id="${esc(r.id)}"><span class="nm">${esc(r.n)}<small>${CATN[r.c]}${r.k?" · "+KN[r.k]:""}${r.t?" · "+r.t+" dk":""}${r.u?" · sizin tarifiniz":""}</small></span><span class="r">${r.kc} kcal<br>${m?`<span style="color:var(--warn)">${m} eksik</span>`:`<span style="color:var(--ok)">tamam</span>`}</span></button>`}).join("")||`<p class="empty">Bu aramada tarif yok.</p>`}</div>`}
function vKiler(){const items=Object.entries(SV.kiler).filter(([k,v])=>ING[k]&&!ING[k].st&&Number(v.m)>0).sort((a,b)=>ING[a[0]].n.localeCompare(ING[b[0]].n,"tr"));const grp={};for(const[k]of items)(grp[ING[k].r]=grp[ING[k].r]||[]).push(k);
 const st2=Object.keys(ING).filter(k=>ING[k].st&&k!=="su").sort((a,b)=>ING[a].n.localeCompare(ING[b].n,"tr"));
 return`<p class="note">Evde olanları girin; plandaki yemekler bununla karşılaştırılır. <b>Pişirdik</b> dediğinizde malzemeler buradan otomatik düşer.</p>
 <h2>Malzeme ekle</h2><div class="list" style="padding:12px"><input class="inp" id="kadd" list="ingl" placeholder="Malzeme adı yazın (ör. Pirinç)" autocomplete="off"><datalist id="ingl">${Object.keys(ING).filter(k=>!ING[k].st).map(k=>`<option value="${esc(ING[k].n)}">`).join("")}</datalist>
 <div class="bar" style="margin:8px 0 0"><input class="inp" id="kamt" type="number" inputmode="decimal" min="0" step="any" placeholder="Miktar" style="flex:1"><span id="kunit" style="color:var(--mute);min-width:44px">—</span><button class="btn pri" data-a="kadd">Ekle</button></div></div>
 <h2>Evde olanlar (${items.length})</h2>${items.length?Object.keys(grp).sort().map(g=>`<h2 style="font-size:15px;color:var(--mute)">${esc(g)}</h2><div class="list">${grp[g].map(k=>{const d=ING[k],v=Number(SV.kiler[k].m);return`<div class="row"><span class="nm">${esc(d.n)}</span><div class="qty"><button data-a="kdec" data-k="${k}" aria-label="Azalt">−</button><input type="number" inputmode="decimal" step="any" min="0" value="${Math.round(v*100)/100}" data-k="${k}" class="kin" aria-label="${esc(d.n)} miktarı"><span class="u">${esc(d.b==="adet"||d.b==="demet"?d.l||"adet":d.b)}</span><button data-a="kinc" data-k="${k}" aria-label="Artır">+</button></div></div>`}).join("")}</div>`).join(""):`<div class="list"><p class="empty">Kiler boş. Yukarıdan ekleyin ya da Eksikler sekmesinde "Aldım" diyerek doldurun.</p></div>`}
 <h2>Temel malzemeler</h2><p class="note">Baharatlar ve tuz gibi malzemeler varsayılan olarak "var" kabul edilir; biterse "Yok" yapın, eksik listesine girsin.</p>
 <div class="list">${st2.map(k=>{const o=stapleOut(k);return`<div class="row"><span class="nm">${esc(ING[k].n)}</span><button class="tog ${o?"off":"on"}" data-a="stog" data-k="${k}">${o?"Yok":"Var"}</button></div>`}).join("")}</div>`}
function vEksik(){const R2={"7":[0,6,"Önümüzdeki 7 gün"],"14":[7,13,"Sonraki hafta (7–13. gün)"],"30":[0,29,"30 gün"]}[st.ek];const m=missing(R2[0],R2[1]);const keys=Object.keys(m).sort((a,b)=>ING[a].n.localeCompare(ING[b].n,"tr"));const grp={};for(const k of keys)(grp[ING[k].r]=grp[ING[k].r]||[]).push(k);
 const t=pd(today()),a=add(t,R2[0]),b=add(t,R2[1]);
 return`${sonBildirim()}<div class="seg" role="group" aria-label="Dönem" style="margin-bottom:10px;flex-wrap:wrap">${[["7","7 gün"],["14","Sonraki hafta"],["30","30 gün"]].map(([k,l])=>`<button data-a="ek" data-v="${k}" aria-pressed="${st.ek===k}">${l}</button>`).join("")}</div>
 <p class="note"><b>${R2[2]}</b>: ${a.getDate()} ${AY[a.getMonth()].slice(0,3)} – ${b.getDate()} ${AY[b.getMonth()].slice(0,3)} · ${kisi()} kişilik. Miktarlar alışverişe uygun yuvarlanır. Önceki günlerde kullanılacak malzemeler hesaba katılır.</p>
 ${keys.length?`<div class="bar"><button class="btn pri" data-a="allbuy">Hepsini aldım</button><button class="btn" data-a="copy">Listeyi kopyala</button></div>${Object.keys(grp).sort().map(g=>`<h2 style="font-size:15px;color:var(--mute)">${esc(g)}</h2><div class="list">${grp[g].map(k=>{const d=ING[k];return`<div class="row"><span class="nm">${esc(d.n)}<small>${d.st?"evde yok olarak işaretli":"evde: "+amt(k,have(k))}</small></span><span class="r" style="color:var(--ink);font-weight:600">${d.st?"1 paket":amt(k,buy(k,m[k]))}</span><button class="btn sm" data-a="bought" data-k="${k}" data-x="${buy(k,m[k])}">Aldım</button></div>`}).join("")}</div>`).join("")}`
 :`<div class="list"><p class="empty">${Object.keys(needs(R2[0],R2[1])).length?"Bu dönemdeki tüm yemeklerin malzemesi evde var.":"Bu dönem için planlanmış yemek yok. Plan sekmesinden menü oluşturun."}</p></div>`}
 `}
function render(){const v=$("#view");if(!BASE.length)return;if(!EV)return renderAuth();document.body.classList.remove("noapp");const y=window.scrollY;v.innerHTML=st.tab==="plan"?vPlan():st.tab==="tarif"?vTarif():st.tab==="kiler"?vKiler():vEksik();
 for(const b of document.querySelectorAll(".tabs button"))b.toggleAttribute("aria-current",b.dataset.tab===st.tab),b.dataset.tab===st.tab&&b.setAttribute("aria-current","page");
 const n=Object.keys(missing(0,6)).length,e=$("#edot");e.hidden=!n;e.textContent=n;
 $("#sub").textContent=(EVDOC.ad||"Evimiz")+(canWrite?"":" · yalnızca görüntüleme")+" · "+kisi()+" kişi";window.scrollTo(0,y)}

/* ---------- sheets ---------- */
let shCtx=null;
function openSheet(title,body){$("#sheet").innerHTML=`<div class="sh"><h3 id="shT">${title}</h3><button class="x" data-a="close" aria-label="Kapat">×</button></div>${body}`;$("#sheet").classList.add("open");$("#back").classList.add("open");$("#sheet").scrollTop=0}
function closeSheet(){$("#sheet").classList.remove("open");$("#back").classList.remove("open");shCtx=null}
function pickSheet(d,s){shCtx={d,s};const p=SV.plan[d]||{},A=BY[p.ana],cur=p[s];const f=kisi();let list=R.filter(r=>r.c===s);const pref=s==="yan"&&A?(A.yan||[]):[];list.sort((a,b)=>(pref.includes(b.id)-pref.includes(a.id))||a.n.localeCompare(b.n,"tr"));
 const H=hedef(),base=pkc(p)-(BY[cur]?.kc||0);const lab=SLOTS.find(x=>x[0]===s)[1];openSheet(esc(lab)+" · "+GK[pd(d).getDay()]+" "+dl(d),`<input class="search" id="pq" type="search" placeholder="Ara…" aria-label="Ara">${s==="yan"&&A?`<p class="note">${esc(A.n)} için önerilenler üstte.</p>`:""}
 <div class="list" id="plist">${list.map(r=>{const m=recipeMissing(r,f/r.s);return`<div class="row" data-n="${esc(r.n.toLocaleLowerCase("tr"))}"><button class="nm" style="border:0;background:none;text-align:left;padding:0;min-height:44px" data-a="set" data-id="${esc(r.id)}">${r.id===cur?"✓ ":""}${esc(r.n)}<small>${r.kc} kcal · paket <span${H&&base+r.kc>H?' style="color:var(--warn);font-weight:600"':""}>${base+r.kc}${H?" / "+H:""}</span>${pref.includes(r.id)?" · önerilen":""} · ${m?m+" eksik":"malzeme tamam"}</small></button><button class="btn sm" data-a="rec" data-id="${esc(r.id)}">Tarif</button></div>`}).join("")}</div>
 <div class="bar" style="margin-top:12px"><button class="btn" data-a="set" data-id="">Boş bırak</button><button class="btn" data-a="setrnd">Rastgele seç</button></div>`)}
function recSheet(id){const r=BY[id];if(!r)return;const n=kisi(),f=n/r.s;shCtx={rec:id,n};
 openSheet(esc(r.n),`<div class="meta"><div class="stat"><b>${r.kc}</b><span>kcal / porsiyon</span></div><div class="stat"><b>${r.p} g</b><span>protein</span></div><div class="stat"><b>${r.cb} g</b><span>karbonhidrat</span></div><div class="stat"><b>${r.f} g</b><span>yağ</span></div></div>
 <p class="note">${CATN[r.c]}${r.k?" · "+KN[r.k]:""}${r.t?" · "+r.t+" dakika":""} · tarif ${r.s} porsiyonluk; aşağıda <b>${n} kişilik</b> miktarlar. Kaloriler malzemelerden hesaplanmış yaklaşık değerlerdir.</p>
 <h2>Malzemeler</h2><div>${r.g.map(g=>{const d=ING[g[0]];if(!d)return"";const ok=g[0]==="su"?null:d.st?!stapleOut(g[0]):have(g[0])+1e-6>=g[1]*f;return`<div class="ing"><span class="m ${ok===null?"":ok?"y":"n"}">${ok===null?"":ok?"✓":"!"}</span><span>${esc(d.n)}</span><span class="a">${esc(ingTxt(g,f))}</span></div>`}).join("")}</div>
 <h2>Yapılışı</h2><ol class="steps">${r.y.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>
 <h2>Plana ekle</h2><div class="bar"><input class="inp" type="date" id="rdate" value="${today()}" style="flex:1"><button class="btn pri" data-a="recplan">${CATN[r.c]} olarak ekle</button></div>
 ${r.u?`<button class="btn" data-a="delrec" style="margin-top:8px">Bu tarifi sil</button>`:""}`)}
function settingsSheet(){openSheet("Ayarlar",`<label class="f">Kaç kişiyiz? (tarif miktarları ve eksikler buna göre hesaplanır)</label><div class="qty"><button data-a="kisi" data-v="-1" aria-label="Azalt">−</button><input readonly value="${kisi()}" aria-label="Kişi sayısı"><span class="u">kişi</span><button data-a="kisi" data-v="1" aria-label="Artır">+</button></div>
 <h2>Akşam kalori hedefi</h2><p class="note">Kişi başı, bir akşamın tüm paketi için (çorba + ana yemek + yanında + salata + tatlı). Açıkken öneriler bu sınırın altında kalan paketlerden seçilir.</p>
 <div class="chips" style="flex-wrap:wrap">${[0,700,900,1100,1300].map(v=>`<button class="chip" data-a="hedef" data-v="${v}" aria-pressed="${hedef()===v}">${v?v+" kcal":"Kapalı"}</button>`).join("")}</div>
 ${hedef()?`<div class="qty"><button data-a="hedefd" data-v="-50" aria-label="50 azalt">−</button><input readonly value="${hedef()}" aria-label="Kalori hedefi"><span class="u">kcal</span><button data-a="hedefd" data-v="50" aria-label="50 artır">+</button></div><p class="note" style="margin-top:10px">Mevcut planı hedefe uydurmak için Plan sekmesinde <b>Kilitsizleri yenile</b>'ye dokunun.</p>`:""}
 <h2>Ev: ${esc(EVDOC.ad||"")}</h2><p class="note">Aile üyeleri uygulamada hesap açıp <b>Davet kodum var</b> bölümüne bu kodu yazarak evinize katılır.</p><div class="code">${esc(EVDOC.kod||"")}</div><button class="btn" data-a="copylink">Davet bağlantısını kopyala</button>
 <h2>Üyeler (${Object.keys(UYE).length})</h2><div class="list">${Object.values(UYE).map(u=>`<div class="row"><span class="nm">${esc(u.ad||"İsimsiz")}</span></div>`).join("")}</div>
 <h2>Bildirimler</h2>${bildirimHTML()}
 <h2>Hesap</h2><p class="note">${esc(USER?.email||"")}</p><button class="btn" data-a="logout">Çıkış yap</button>
 <h2>Kalori verisi</h2><p class="note">Besin değerleri USDA FoodData Central referans değerlerine dayanan yaklaşık değerlerdir. Kızartmalarda yağın yaklaşık %15'inin yiyeceğe geçtiği varsayılır.</p>`)}
let fRows=1;
function newRecSheet(){fRows=4;openSheet("Yeni tarif",`<label class="f" for="nn">Tarif adı</label><input class="inp" id="nn">
 <div class="bar" style="margin-top:6px"><div style="flex:2"><label class="f" for="nc">Kategori</label><select class="inp" id="nc">${Object.entries(CATN).map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></div><div style="flex:1"><label class="f" for="ns">Porsiyon</label><input class="inp" id="ns" type="number" value="4" min="1"></div><div style="flex:1"><label class="f" for="nt">Süre (dk)</label><input class="inp" id="nt" type="number" value="30" min="0"></div></div>
 <label class="f" for="nk">Türü (ana yemek için)</label><select class="inp" id="nk">${Object.entries(KN).map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select>
 <label class="f">Malzemeler (listeden seçin)</label><datalist id="ingall">${Object.keys(ING).map(k=>`<option value="${esc(ING[k].n)}">`).join("")}</datalist><div id="frows">${[0,1,2,3].map(fRow).join("")}</div><button class="btn sm" data-a="frow">+ Malzeme</button>
 <label class="f" for="ny">Yapılışı (her adım ayrı satırda)</label><textarea class="inp" id="ny"></textarea>
 <div class="bar" style="margin-top:12px"><button class="btn pri" data-a="saverec">Kaydet</button><span class="note" style="margin:0">Kalori otomatik hesaplanır.</span></div>`)}
function fRow(i){return`<div class="frow"><input class="inp fi" list="ingall" placeholder="Malzeme" aria-label="Malzeme ${i+1}"><input class="inp fa" type="number" inputmode="decimal" step="any" placeholder="Miktar" aria-label="Miktar ${i+1}"><span class="u fu">—</span><span></span></div>`}
const byName=n=>{const t=String(n||"").trim().toLocaleLowerCase("tr");return Object.keys(ING).find(k=>ING[k].n.toLocaleLowerCase("tr")===t)};
const unitOf=k=>{const d=ING[k];return d?(d.b==="adet"||d.b==="demet"?d.l||"adet":d.b):"—"};

/* ---------- actions ---------- */
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),2600)}
function setSlot(d,s,id){const p={corba:null,ana:null,yan:null,salata:null,tatli:null,kilit:false,pisti:false,...(SV.plan[d]||{})};p[s]=id||null;if(s==="ana"){const A=BY[id];if(A&&!(A.yan||[]).includes(p.yan))p.yan=A.yan&&A.yan.length?rnd(A.yan.filter(y=>BY[y]))||null:null}put("plan",d,p)}
async function cook(d){const p=SV.plan[d];if(!p)return;const n=dayNeeds(d,{},true);const undo=p.pisti;if(undo){put("plan",d,{...p,pisti:false})}
 for(const[k,v]of Object.entries(n)){const g=ING[k];if(!g||g.st)continue;if(undo)put("kiler",k,{m:Math.round((have(k)+v)*100)/100});else if(have(k)>0)put("kiler",k,{m:Math.max(0,Math.round((have(k)-v)*100)/100)})}
 if(!undo){put("plan",d,{...p,pisti:true});toast("Afiyet olsun! Kullanılan malzemeler kilerden düşüldü.")}else toast("Geri alındı, malzemeler kilere eklendi.")}
const step=k=>{const d=ING[k];return d.b==="g"||d.b==="ml"?(have(k)>=1000?250:100):1};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a],[data-tab]");if(!b)return;if(b.dataset.tab){st.tab=b.dataset.tab;closeSheet();render();window.scrollTo(0,0);return}
 const a=b.dataset.a,d=b.dataset.d,k=b.dataset.k,v=b.dataset.v,ro=["hedef","hedefd","fill","reday","lock","cook","set","setrnd","recplan","kadd","kdec","kinc","stog","bought","allbuy","saverec","delrec","kisi"];if(!canWrite&&ro.includes(a))return toast("Düzenleme yetkiniz yok.");
 if(authAct(a,b))return;
 switch(a){
 case"close":closeSheet();break;
 case"settings":settingsSheet();break;
 case"mode":{if(st.mode===v)break;st.mode=v;const A=st.anchor;if(v==="ay"){const x=add(A,3);st.anchor=new Date(x.getFullYear(),x.getMonth(),1)}else{const n=new Date();st.anchor=(n.getFullYear()===A.getFullYear()&&n.getMonth()===A.getMonth())?mon(n):mon(A)}render();break}
 case"prev":case"next":{const s=a==="prev"?-1:1;st.anchor=st.mode==="hafta"?add(st.anchor,7*s):new Date(st.anchor.getFullYear(),st.anchor.getMonth()+s,1);render();break}
 case"go-today":st.anchor=mon(new Date());render();document.getElementById("d-"+today())?.scrollIntoView({block:"center"});break;
 case"openday":st.mode="hafta";st.anchor=mon(pd(d));render();document.getElementById("d-"+d)?.scrollIntoView({block:"center"});break;
 case"fill":fill(st.mode==="hafta"?weekDates():monthDates(),v);break;
 case"reday":{if(SV.plan[d]?.kilit)return toast("Bu gün kilitli.");const ctx={...SV.plan};put("plan",d,suggest(ctx,d));toast("Yeni menü önerildi.");break}
 case"lock":{const p=SV.plan[d]||{};put("plan",d,{...p,kilit:!p.kilit});break}
 case"cook":cook(d);break;
 case"pick":pickSheet(d,b.dataset.s);break;
 case"set":if(shCtx&&shCtx.d){setSlot(shCtx.d,shCtx.s,b.dataset.id);closeSheet()}break;
 case"setrnd":if(shCtx&&shCtx.d){setSlot(shCtx.d,shCtx.s,pick(shCtx.s,used(SV.plan,shCtx.d,shCtx.s,6)));closeSheet()}break;
 case"rec":recSheet(b.dataset.id);break;
 case"recplan":{const r=BY[shCtx?.rec],dd=$("#rdate").value;if(!r||!dd)return;setSlot(dd,r.c,r.id);toast(dl(dd)+" planına eklendi.");closeSheet();break}
 case"delrec":{const id=shCtx?.rec;if(!id||!BY[id]?.u)return;if(b.dataset.ok!=="1"){b.dataset.ok="1";b.textContent="Emin misiniz? Tekrar dokunun";return}put("tarif",id,null);closeSheet();toast("Tarif silindi.");break}
 case"cat":st.cat=v;render();break;
 case"newrec":if(!canWrite)return toast("Düzenleme yetkiniz yok.");newRecSheet();break;
 case"frow":$("#frows").insertAdjacentHTML("beforeend",fRow(fRows++));break;
 case"saverec":{const n=$("#nn").value.trim();if(!n)return toast("Tarif adını yazın.");const g=[];for(const row of document.querySelectorAll("#frows .frow")){const nm=row.querySelector(".fi").value;if(!nm.trim())continue;const key=byName(nm),am=Number(row.querySelector(".fa").value);if(!key)return toast('"'+nm+'" listede yok; listeden seçin.');if(!(am>0))return toast(nm+" için miktar girin.");g.push([key,am])}
  if(!g.length)return toast("En az bir malzeme ekleyin.");const id="u_"+Date.now().toString(36);put("tarif",id,{n,c:$("#nc").value,s:Number($("#ns").value)||4,t:Number($("#nt").value)||0,k:$("#nk").value,g,y:$("#ny").value.split("\n").map(s=>s.trim()).filter(Boolean)});closeSheet();toast("Tarif kaydedildi.");break}
 case"kadd":{const key=byName($("#kadd").value),x=Number($("#kamt").value);if(!key)return toast("Listeden bir malzeme seçin.");if(!(x>0))return toast("Miktar girin.");put("kiler",key,{m:Math.round((have(key)+x)*100)/100});toast(ING[key].n+" eklendi.");break}
 case"kdec":put("kiler",k,{m:Math.max(0,have(k)-step(k))});break;
 case"kinc":put("kiler",k,{m:have(k)+step(k)});break;
 case"stog":put("kiler",k,{m:stapleOut(k)?1:0});break;
 case"ek":st.ek=v;render();break;
 case"bought":put("kiler",k,{m:ING[k].st?1:Math.round((have(k)+Number(b.dataset.x))*100)/100});toast(ING[k].n+" kilere eklendi.");break;
 case"allbuy":{const R2={"7":[0,6],"14":[7,13],"30":[0,29]}[st.ek],m=missing(R2[0],R2[1]);for(const[kk,x]of Object.entries(m))put("kiler",kk,{m:ING[kk].st?1:Math.round((have(kk)+buy(kk,x))*100)/100});toast("Tümü kilere eklendi.");break}
 case"copy":{const R2={"7":[0,6],"14":[7,13],"30":[0,29]}[st.ek],m=missing(R2[0],R2[1]);const txt="Alışveriş listesi\n"+Object.keys(m).sort((x,y)=>ING[x].r.localeCompare(ING[y].r,"tr")).map(kk=>"- "+ING[kk].n+": "+(ING[kk].st?"1 paket":amt(kk,buy(kk,m[kk])))).join("\n");navigator.clipboard.writeText(txt).then(()=>toast("Liste kopyalandı."),()=>toast("Kopyalanamadı."));break}
 case"hedef":case"hedefd":{const n=a==="hedef"?Number(v):Math.min(3000,Math.max(300,hedef()+Number(v)));put("ayar","genel",{...(SV.ayar.genel||{}),hedef:n});settingsSheet();break}
 case"kisi":{const n=Math.min(20,Math.max(1,kisi()+Number(v)));put("ayar","genel",{...(SV.ayar.genel||{}),kisi:n});settingsSheet();break}
 }});
document.addEventListener("input",e=>{const t=e.target;if(t.id==="tq"){st.q=t.value;const p=t.selectionStart;render();const n=$("#tq");n.focus();n.setSelectionRange(p,p)}
 else if(t.id==="pq"){const v=t.value.toLocaleLowerCase("tr");for(const r of document.querySelectorAll("#plist .row"))r.hidden=!r.dataset.n.includes(v)}
 else if(t.id==="kadd"){const k=byName(t.value);$("#kunit").textContent=unitOf(k)}
 else if(t.classList.contains("fi")){t.parentElement.querySelector(".fu").textContent=unitOf(byName(t.value))}});
document.addEventListener("change",e=>{const t=e.target;if(t.classList.contains("kin")){if(!canWrite)return toast("Düzenleme yetkiniz yok.");const x=Number(t.value);if(x>=0)put("kiler",t.dataset.k,{m:x})}});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});

/* ---------- weekly report for the notification task ---------- */
let lastRep="";const ready=new Set();
function report(){const t=pd(today());let off=(8-t.getDay())%7;if(off===0)off=7;const h={};for(let w=0;w<3;w++){const a=off+7*w,b=a+6,m=missing(a,b),s=add(t,a),e=add(t,b);let n=0;for(let i=a;i<=b;i++){const p=SV.plan[ymd(add(t,i))];if(p&&p.ana)n++}
 h[ymd(s)]={aralik:dl(ymd(s))+" – "+dl(ymd(e)),planli_gun:n,eksik:Object.keys(m).sort((x,y)=>ING[x].r.localeCompare(ING[y].r,"tr")).map(k=>({ad:ING[k].n,miktar:ING[k].st?"1 paket":amt(k,buy(k,m[k])),reyon:ING[k].r}))}}return{kisi:kisi(),hafta:h}}
function writeReport(){if(!EV||!canWrite||!BASE.length||ready.size<5)return;const r=report(),s=JSON.stringify(r);if(s===lastRep)return;lastRep=s;put("rapor","eksik",{...r,guncelleme:new Date().toISOString()})}


/* ---------- auth & household ---------- */
const ERR={"auth/invalid-credential":"E-posta ya da şifre hatalı.","auth/wrong-password":"E-posta ya da şifre hatalı.","auth/user-not-found":"Bu e-postayla kayıtlı hesap yok.","auth/email-already-in-use":"Bu e-postayla zaten bir hesap var. Giriş yapmayı deneyin.","auth/weak-password":"Şifre en az 6 karakter olmalı.","auth/invalid-email":"E-posta adresi geçersiz.","auth/too-many-requests":"Çok fazla deneme yapıldı. Biraz sonra tekrar deneyin.","auth/network-request-failed":"İnternet bağlantısı yok gibi görünüyor."};
const emsg=e=>ERR[e?.code]||(e?.code==="permission-denied"?"Bu işlem için yetki yok.":"Bir sorun oluştu, tekrar deneyin.");
const urlKod=()=>{try{return(new URLSearchParams(location.search).get("kod")||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}catch(e){return""}};
function renderAuth(){document.body.classList.add("noapp");$("#sub").textContent=USER?"Hoş geldiniz":"Aile yemek planı";const v=$("#view");const er=`<div class="err" role="alert">${esc(authErr)}</div>`;
 if(authMode==="yukleniyor"){v.innerHTML=`<p class="empty">Yükleniyor…</p>`;return}
 if(!USER){if(authMode==="kayit")v.innerHTML=`<div class="auth"><h2>Hesap oluştur</h2><p>Her aile üyesi kendi hesabını açar.</p>
 <label class="f" for="aad">Adınız</label><input class="inp" id="aad" autocomplete="name"><label class="f" for="aem">E-posta</label><input class="inp" id="aem" type="email" autocomplete="email" inputmode="email">
 <label class="f" for="apw">Şifre (en az 6 karakter)</label><input class="inp" id="apw" type="password" autocomplete="new-password">${er}<button class="btn pri" data-a="signup">Hesap oluştur</button><button class="link" data-a="amode" data-v="giris">Zaten hesabım var, giriş yap</button></div>`;
 else if(authMode==="sifre")v.innerHTML=`<div class="auth"><h2>Şifremi unuttum</h2><p>E-postanıza şifre sıfırlama bağlantısı gönderelim.</p><label class="f" for="aem">E-posta</label><input class="inp" id="aem" type="email" autocomplete="email" inputmode="email">${er}<button class="btn pri" data-a="reset">Bağlantı gönder</button><button class="link" data-a="amode" data-v="giris">Girişe dön</button></div>`;
 else v.innerHTML=`<div class="auth"><h2>Giriş yap</h2><p>Akşam Sofrası'na hoş geldiniz.</p><label class="f" for="aem">E-posta</label><input class="inp" id="aem" type="email" autocomplete="email" inputmode="email">
 <label class="f" for="apw">Şifre</label><input class="inp" id="apw" type="password" autocomplete="current-password">${er}<button class="btn pri" data-a="login">Giriş yap</button><button class="link" data-a="amode" data-v="kayit">Hesabım yok, oluştur</button><button class="link" data-a="amode" data-v="sifre">Şifremi unuttum</button></div>`;return}
 v.innerHTML=`<div class="auth"><h2>Merhaba ${esc(USER.displayName||"")}</h2><p>Ailenizin evine katılın ya da yeni bir ev kurun.</p>
 <h2 style="font-size:17px;margin-top:8px">Davet kodum var</h2><input class="inp" id="kod" placeholder="Örn. K7M2P9QX" value="${esc(urlKod())}" autocapitalize="characters" autocomplete="off"><button class="btn pri" data-a="join">Eve katıl</button>
 <h2 style="font-size:17px;margin-top:22px">Yeni ev kur</h2><input class="inp" id="evad" placeholder="Örn. Bulunmaz ailesi"><button class="btn" data-a="newev">Ev kur</button>${er}
 <button class="link" data-a="logout">Çıkış yap</button></div>`}
const val=id=>($("#"+id)?.value||"").trim();
function code(){const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",b=new Uint32Array(8);crypto.getRandomValues(b);return[...b].map(x=>A[x%A.length]).join("")}
function showErr(m){authErr=m;const el=$(".auth .err");if(el)el.textContent=m;else renderAuth()}
async function guard(fn){if(busy)return;busy=true;showErr("");try{await fn()}catch(e){showErr(emsg(e))}finally{busy=false}}
function authAct(a,b){switch(a){
 case"amode":authMode=b.dataset.v;authErr="";renderAuth();return true;
 case"login":guard(()=>signInWithEmailAndPassword(auth,val("aem"),$("#apw").value));return true;
 case"signup":{const ad=val("aad");if(!ad){showErr("Adınızı yazın.");return true}guard(async()=>{const c=await createUserWithEmailAndPassword(auth,val("aem"),$("#apw").value);await updateProfile(c.user,{displayName:ad});USER=c.user;authErr="";renderAuth()});return true}
 case"reset":guard(async()=>{await sendPasswordResetEmail(auth,val("aem"));showErr("Bağlantı gönderildi. E-postanızı (gerekirse spam klasörünü) kontrol edin.")});return true;
 case"logout":closeSheet();signOut(auth);return true;
 case"newev":guard(async()=>{const ad=val("evad")||"Evimiz",ref=doc(collection(fs,"evler")),k=code(),bt=writeBatch(fs);
  bt.set(ref,{ad,sahip:USER.uid,kod:k});bt.set(doc(fs,"davet",k),{ev:ref.id});bt.set(doc(fs,"evler",ref.id,"uyeler",USER.uid),{ad:USER.displayName||"",kod:k});bt.set(doc(fs,"evler",ref.id,"ayar","genel"),{kisi:4,hedef:0});bt.set(doc(fs,"users",USER.uid),{ev:ref.id});await bt.commit();startEv(ref.id)});return true;
 case"join":guard(async()=>{const k=val("kod").toUpperCase().replace(/[^A-Z0-9]/g,"");if(k.length<6){showErr("Davet kodunu kontrol edin.");return}const d=await getDoc(doc(fs,"davet",k));if(!d.exists()){showErr("Bu davet kodu bulunamadı.");return}
  const ev=d.data().ev,bt=writeBatch(fs);bt.set(doc(fs,"evler",ev,"uyeler",USER.uid),{ad:USER.displayName||"",kod:k});bt.set(doc(fs,"users",USER.uid),{ev});await bt.commit();try{history.replaceState(null,"",location.pathname)}catch(e){}startEv(ev)});return true;
 case"copylink":{const u=location.origin+location.pathname+"?kod="+(EVDOC.kod||"");navigator.clipboard.writeText("Akşam Sofrası'na katıl: "+u+"\nDavet kodu: "+(EVDOC.kod||"")).then(()=>toast("Davet bağlantısı kopyalandı. WhatsApp'tan gönderebilirsiniz."),()=>toast("Kopyalanamadı. Kodu elle paylaşın: "+(EVDOC.kod||"")));return true}
 }return false}
function stopEv(){for(const u of unsubs)try{u()}catch(e){}unsubs=[];EV=null;EVDOC={};UYE={};for(const c of Object.keys(SV))SV[c]={};ready.clear();lastRep="";canWrite=true;rebuild()}
function startEv(ev){stopEv();EV=ev;authErr="";render();setTimeout(bekleyeniGoster,0);
 const timer=setTimeout(()=>toast("Veriler henüz alınamadı; internet bağlantınızı kontrol edin."),10000);
 unsubs.push(onSnapshot(doc(fs,"evler",ev),s=>{EVDOC=s.data()||{};render()},e=>{clearTimeout(timer);if(e.code==="permission-denied"){toast("Bu eve erişiminiz yok.");stopEv();renderAuth()}}));
 unsubs.push(onSnapshot(collection(fs,"evler",ev,"uyeler"),s=>{UYE={};s.forEach(d=>UYE[d.id]=d.data())},()=>{}));
 for(const col of["plan","kiler","tarif","ayar","rapor","bildirim"])unsubs.push(onSnapshot(collection(fs,"evler",ev,col),s=>{if(!s.metadata.fromCache){clearTimeout(timer);ready.add(col)}const o={};s.forEach(d=>o[d.id]=d.data());SV[col]=o;
  if(col==="rapor"){lastRep=o.eksik?JSON.stringify({kisi:o.eksik.kisi,hafta:o.eksik.hafta}):"";schedule();return}if(col==="tarif")rebuild();schedule()},e=>{clearTimeout(timer);if(e.code==="permission-denied"){canWrite=false;render()}}))}
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&!EV){const b=$(".auth .btn.pri");if(b&&e.target.tagName==="INPUT")b.click()}});


/* ---------- push notifications ---------- */
const standalone=()=>{try{return navigator.standalone===true||matchMedia("(display-mode: standalone)").matches}catch(e){return false}};
const tokKey="aksam-sofrasi-token";
function bildirimHTML(){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
 if(ios&&!standalone())return`<p class="note">iPhone'da bildirim alabilmek için uygulamayı önce ana ekrana ekleyin: Safari'de <b>Paylaş &gt; Ana Ekrana Ekle</b>. Sonra ana ekrandaki simgeden açıp buraya dönün.</p>`;
 if(!("Notification"in window)||!("serviceWorker"in navigator))return`<p class="note">Bu tarayıcı bildirimleri desteklemiyor.</p>`;
 let on=false;try{on=Notification.permission==="granted"&&!!localStorage.getItem(tokKey)}catch(e){}
 if(Notification.permission==="denied")return`<p class="note">Bildirim izni kapalı. iPhone'da <b>Ayarlar &gt; Bildirimler &gt; Akşam Sofrası</b> bölümünden açabilirsiniz.</p>`;
 return on?`<p class="note"><b>Bu telefonda bildirimler açık.</b> Her pazartesi sabahı bir sonraki haftanın eksik listesi gelir.</p><button class="btn sm" data-a="pushon">Yeniden kaydet</button>`
  :`<p class="note">Her pazartesi sabahı, bir sonraki haftanın eksik listesi bu telefona bildirim olarak gelir.</p><button class="btn pri" data-a="pushon">Bu telefonda bildirimleri aç</button>`}
async function pushOn(){try{if(!(await isSupported()))return toast("Bu cihaz bildirimleri desteklemiyor.");const p=await Notification.requestPermission();if(p!=="granted")return toast("Bildirim izni verilmedi.");
 const reg=await navigator.serviceWorker.ready;const t=await getToken(getMessaging(app),{vapidKey:VAPID,serviceWorkerRegistration:reg});if(!t)return toast("Bildirim kaydı alınamadı, tekrar deneyin.");
 const old=(()=>{try{return localStorage.getItem(tokKey)}catch(e){return null}})();if(old&&old!==t)deleteDoc(doc(fs,"evler",EV,"cihazlar",old)).catch(()=>{});
 await setDoc(doc(fs,"evler",EV,"cihazlar",t),{uid:USER.uid,ad:USER.displayName||"",t:Date.now()});try{localStorage.setItem(tokKey,t)}catch(e){}toast("Bildirimler açıldı.");settingsSheet()}catch(e){toast("Bildirimler açılamadı: "+(e&&e.code?e.code:"bilinmeyen hata"))}}
document.addEventListener("click",e=>{const b=e.target.closest('[data-a="pushon"]');if(b&&EV)pushOn()});


/* ---------- notification content in the app ---------- */
function sonBildirim(){const b=SV.bildirim?.son;if(!b||!b.title)return"";const d=new Date(Number(b.t)||0);const ds=isNaN(d)?"":d.getDate()+" "+AY[d.getMonth()]+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
 return`<div class="list" style="padding:12px 14px;margin-bottom:12px;border-color:var(--red)"><div style="font-size:12px;color:var(--mute)">Son bildirim${ds?" · "+esc(ds):""}</div><div style="font-weight:600;margin:2px 0 4px">${esc(b.title)}</div><div style="font-size:15px">${esc(b.body||"")}</div></div>`}
function bildirimGoster(t,m){st.tab="eksik";st.ek="14";closeSheet();render();openSheet(esc(t||"Akşam Sofrası"),`<p style="font-size:17px;margin:0 0 14px">${esc(m||"")}</p><button class="btn pri" data-a="close" style="width:100%;justify-content:center">Sonraki haftanın eksiklerine bak</button>`)}
let bekleyen=null;
(()=>{try{const p=new URLSearchParams(location.search);if(p.has("bt")){bekleyen={t:p.get("bt"),m:p.get("bm")||""};p.delete("bt");p.delete("bm");const q=p.toString();history.replaceState(null,"",location.pathname+(q?"?"+q:""))}}catch(e){}})();
if("serviceWorker"in navigator)navigator.serviceWorker.addEventListener("message",e=>{const d=e.data||{};if(d.type==="bildirim"){if(EV)bildirimGoster(d.title,d.body);else bekleyen={t:d.title,m:d.body}}});
function bekleyeniGoster(){if(bekleyen&&EV&&BASE.length){const b=bekleyen;bekleyen=null;bildirimGoster(b.t,b.m)}}

/* ---------- boot ---------- */
async function boot(){authMode="yukleniyor";renderAuth();try{const[a,b]=await Promise.all([fetch("data/malzeme.json").then(r=>r.json()),fetch("data/tarifler.json").then(r=>r.json())]);ING=a;BASE=b}catch(e){$("#view").innerHTML=`<p class="empty">Tarifler yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p>`;return}rebuild();
 onAuthStateChanged(auth,async u=>{USER=u;stopEv();if(!u){authMode="giris";renderAuth();return}authMode="yukleniyor";renderAuth();
  let ev=null;try{const d=await getDoc(doc(fs,"users",u.uid));ev=d.exists()?d.data().ev:null;if(ev){const m=await getDoc(doc(fs,"evler",ev,"uyeler",u.uid));if(!m.exists())ev=null}}catch(e){ev=null}
  if(ev)startEv(ev);else{authMode="ev";renderAuth()}})}
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
boot();
