// Her pazartesi çalışır: her evin bir sonraki haftasına (7–13. günler) ait eksik malzemeleri
// hesaplar ve evin kayıtlı cihazlarına bildirim gönderir.
// Ortam değişkenleri: FIREBASE_SERVICE_ACCOUNT (JSON), TEST=1 ise "deneme" etiketiyle gönderir.
import { readFileSync } from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

const ING = JSON.parse(readFileSync(new URL("../data/malzeme.json", import.meta.url)));
const RECS = JSON.parse(readFileSync(new URL("../data/tarifler.json", import.meta.url)));
const SLOTS = ["corba", "ana", "yan", "salata", "tatli"];
const AY = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const URL_APP = "https://huseyinbulunmaz-pixel.github.io/aksam-sofrasi/";

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore(), fcm = getMessaging();

// İstanbul saatine göre bugünün tarihi
const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const [Y, M, D] = parts.split("-").map(Number);
const T0 = new Date(Date.UTC(Y, M - 1, D));
const dayStr = i => { const d = new Date(T0); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); };
const dayLbl = i => { const d = new Date(T0); d.setUTCDate(d.getUTCDate() + i); return d.getUTCDate() + " " + AY[d.getUTCMonth()]; };

function fr(x) { const w = Math.floor(x + 1e-9), r = x - w; const F = [[0, ""], [.25, "¼"], [1 / 3, "⅓"], [.5, "½"], [2 / 3, "⅔"], [.75, "¾"], [1, ""]]; let b = F[0]; for (const f of F) if (Math.abs(r - f[0]) < Math.abs(r - b[0])) b = f; const W = b[0] === 1 ? w + 1 : w; return ((W ? String(W) : "") + b[1]) || "¼"; }
function amt(k, a) { const d = ING[k]; if (d.b === "g" || d.b === "ml") { const big = d.b === "g" ? "kg" : "L"; if (a >= 1000) return (Math.round(a / 100) / 10).toLocaleString("tr-TR") + " " + big; return Math.round(a).toLocaleString("tr-TR") + " " + d.b; } return fr(a) + " " + (d.l || "adet"); }
function buy(k, x) { const d = ING[k]; if (d.b === "g" || d.b === "ml") { if (x <= 20) return Math.ceil(x / 5) * 5; if (x <= 200) return Math.ceil(x / 25) * 25; return Math.ceil(x / 50) * 50; } return Math.ceil(x - 1e-9); }

async function ev(evDoc) {
  const ref = evDoc.ref;
  const [planS, kilerS, tarifS, ayarS, cihazS] = await Promise.all(["plan", "kiler", "tarif", "ayar", "cihazlar"].map(c => ref.collection(c).get()));
  const tokens = cihazS.docs.map(d => d.id);
  const BY = Object.fromEntries(RECS.map(r => [r.id, r]));
  tarifS.forEach(d => { const v = d.data(); if (v && Array.isArray(v.g)) BY[d.id] = { s: Number(v.s) || 4, g: v.g }; });
  const plan = {}; planS.forEach(d => plan[d.id] = d.data());
  const kiler = {}; kilerS.forEach(d => kiler[d.id] = d.data());
  const ayar = ayarS.docs.find(d => d.id === "genel")?.data() || {};
  const kisi = Math.max(1, Number(ayar.kisi) || 4);
  const have = k => Number(kiler[k]?.m) || 0, out = k => kiler[k] && Number(kiler[k].m) === 0;
  const needs = (a, b) => { const o = {}; for (let i = a; i <= b; i++) { const p = plan[dayStr(i)]; if (!p || p.pisti) continue; for (const s of SLOTS) { const r = BY[p[s]]; if (!r) continue; const f = kisi / r.s; for (const [k, x] of r.g) { if (k === "su" || !ING[k]) continue; o[k] = (o[k] || 0) + x * f; } } } return o; };
  const short = n => { const o = {}; for (const [k, v] of Object.entries(n)) { if (ING[k].st) { if (out(k)) o[k] = v; } else if (v - have(k) > 1e-6) o[k] = v - have(k); } return o; };
  const A = 7, B = 13, all = short(needs(0, B)), pre = short(needs(0, A - 1)), inR = needs(A, B), miss = {};
  for (const [k, v] of Object.entries(all)) { if (!inR[k]) continue; const x = ING[k].st ? v : v - (pre[k] || 0); if (x > 1e-6) miss[k] = x; }
  let gun = 0; for (let i = A; i <= B; i++) if (plan[dayStr(i)]?.ana) gun++;
  const aralik = dayLbl(A) + " – " + dayLbl(B);
  const keys = Object.keys(miss).sort((x, y) => ING[x].r.localeCompare(ING[y].r, "tr") || ING[x].n.localeCompare(ING[y].n, "tr"));
  let title, body;
  if (!gun) { title = "Gelecek hafta için menü yok"; body = aralik + " için henüz plan yapılmamış. Uygulamada Plan > Boş günleri doldur ile hızlıca oluşturabilirsiniz."; }
  else if (!keys.length) { title = "Gelecek haftanın malzemeleri tamam"; body = aralik + ": " + gun + " akşamın tüm malzemeleri evde görünüyor."; }
  else { title = "Gelecek hafta için " + keys.length + " eksik malzeme"; const items = keys.map(k => ING[k].n + " " + (ING[k].st ? "" : amt(k, buy(k, miss[k])))).map(s => s.trim()); body = aralik + ": " + items.slice(0, 8).join(", ") + (items.length > 8 ? " ve " + (items.length - 8) + " malzeme daha." : "."); }
  if (process.env.TEST === "1") title = "[Deneme] " + title;
  await ref.collection("bildirim").doc("son").set({ title, body, t: Date.now(), aralik });
  if (!tokens.length) return { ev: evDoc.id, gonderilen: 0, not: "cihaz yok" };
  const res = await fcm.sendEachForMulticast({ tokens, data: { title, body, url: URL_APP, tag: "haftalik-eksik" }, webpush: { headers: { Urgency: "high", TTL: "86400" } } });
  const bad = [];
  res.responses.forEach((r, i) => { if (!r.success && ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"].includes(r.error?.code)) bad.push(tokens[i]); });
  await Promise.all(bad.map(t => ref.collection("cihazlar").doc(t).delete()));
  return { ev: evDoc.id, gonderilen: res.successCount, hatali: res.failureCount, silinen: bad.length, baslik: title };
}

const evler = await db.collection("evler").get();
for (const d of evler.docs) { try { console.log(JSON.stringify(await ev(d))); } catch (e) { console.log("Hata", d.id, e.message); process.exitCode = 1; } }
console.log("Tamam:", evler.size, "ev");
