"use strict";
// Puente entre la app y el computador del dueño. La app no nota la diferencia: pide lo mismo de siempre y aquí se consigue por el buzón privado. v2
const URL_ = "https://ijgosbhgeaiimqvjavdm.supabase.co", PUBLICA = "sb_publishable_jlSVeCht7nZsy35MAHk5yw_W2n6chMN";
const BASE = new URL("./", self.location).pathname, APP = BASE + "app/";
const dormir = ms => new Promise(r => setTimeout(r, ms));

// ---------- memoria del navegador ----------
let bd;
const base = () => bd ??= new Promise((si, no) => { const r = indexedDB.open("ia-grafica", 1); r.onupgradeneeded = () => r.result.createObjectStore("x"); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); });
const trae = async k => { const b = await base(); return new Promise((si, no) => { const r = b.transaction("x").objectStore("x").get(k); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); }); };
const pon = async (k, v) => { const b = await base(); return new Promise((si, no) => { const t = b.transaction("x", "readwrite"); t.objectStore("x").put(v, k); t.oncomplete = si; t.onerror = () => no(t.error); }); };
const vaciar = async () => { const b = await base(); await new Promise(si => { const t = b.transaction("x", "readwrite"); t.objectStore("x").clear(); t.oncomplete = si; }); for (const c of await caches.keys()) if (c.startsWith("ia-")) await caches.delete(c); };

let sesion = null, elevada = 0;
const quien = async () => sesion ??= await trae("sesion");
const paginas = () => self.clients.matchAll({type: "window"});
const avisar = async m => { for (const c of await paginas()) c.postMessage(m); };
async function renovar() {
  for (const c of await paginas()) {
    const s = await new Promise(si => { const {port1, port2} = new MessageChannel(); port1.onmessage = e => si(e.data); c.postMessage({t: "renovar"}, [port2]); setTimeout(() => si(null), 6000); });
    if (s?.token) { sesion = s; await pon("sesion", s); return s; }
  }
  return null;
}
async function nube(ruta, o = {}, otra) {
  const s = await quien();
  if (!s) throw new Error("sin sesion");
  if (s.vence && Date.now() > s.vence - 20000 && !otra) { await renovar(); return nube(ruta, o, true); }
  const r = await fetch(URL_ + ruta, {...o, headers: {apikey: PUBLICA, Authorization: "Bearer " + s.token, ...o.headers}, cache: "no-store"});
  if ((r.status === 401 || r.status === 403) && !otra && await renovar()) return nube(ruta, o, true);
  return r;
}
const casa = async () => `espejo/${(await quien()).uid}/`;
const bajar = async ruta => { const r = await nube(`/storage/v1/object/authenticated/medios/${await casa()}${ruta}`); return r.ok ? r : null; };
const json = (d, codigo = 200) => new Response(JSON.stringify(d), {status: codigo, headers: {"Content-Type": "application/json"}});

// ---------- ¿está prendido el computador? ----------
const pc = {vivo: null, mirado: 0};
async function vive(ya) {
  if (!ya && Date.now() - pc.mirado < (pc.vivo ? 15000 : 5000)) return pc.vivo;
  const r = await nube("/rest/v1/rpc/espejo_vivo", {method: "POST", headers: {"Content-Type": "application/json"}, body: "{}"});
  if (!r.ok) throw new Error("La web no respondió.");
  const s = await r.json(), v = s !== null && s < 50;
  pc.mirado = Date.now();
  if (v !== pc.vivo) { pc.vivo = v; avisar({t: "pc", vivo: v}); }
  return v;
}

// ---------- pedidos ----------
async function pedir(metodo, ruta, cuerpo) {
  const id = crypto.randomUUID();
  const r = await nube("/rest/v1/espejo", {method: "POST", headers: {"Content-Type": "application/json", Prefer: "return=minimal"}, body: JSON.stringify({id, metodo, ruta, cuerpo})});
  if (!r.ok) throw new Error("No se pudo enviar el pedido.");
  return id;
}
async function esperar(id, limite) {
  const fin = Date.now() + limite; let n = 0;
  while (Date.now() < fin) {
    await dormir(n < 4 ? 350 : n < 12 ? 600 : 1500); n++;
    const r = await nube(`/rest/v1/espejo?id=eq.${id}&estado=eq.lista&select=codigo,respuesta`);
    const [x] = r.ok ? await r.json() : [];
    if (x) { nube(`/rest/v1/espejo?id=eq.${id}`, {method: "DELETE"}).catch(() => {}); return x; }
    if (n % 12 === 0 && !await vive(true)) return null;
  }
  return null;
}

// Rearma una respuesta con los trozos que ya estaban y los que llegaron
const hojas = (a, s = new Set()) => { if (a.h) s.add(a.h); else for (const x of a.o ? Object.values(a.o) : a.l) hojas(x, s); return s; };
const armar = (a, v) => a.h ? v[a.h] : a.o ? Object.fromEntries(Object.entries(a.o).map(([k, x]) => [k, armar(x, v)])) : a.l.map(x => armar(x, v));
const guardado = async ruta => { const g = await trae("r:" + ruta); return g ? armar(g.arbol, g.valores) : null; };
async function foto(ruta) {
  const g = await guardado(ruta);
  if (g) return g;
  const r = await bajar("f/" + ruta.replace(/^\/|\/$/g, "").replace(/^api\//, "api_").replace(/\W+/g, "_") + ".json");
  return r ? r.json() : null;
}

const enCamino = new Map(), ultimas = new Map();
function mirar(ruta) {
  const limpia = ruta.replace(/[?&]v=\d+/, "");
  const u = ultimas.get(limpia);
  if (u && Date.now() - u.t < 2000) return Promise.resolve(u.x);
  if (!enCamino.has(limpia)) enCamino.set(limpia, mirarYa(limpia).then(x => { if (x.codigo === 200 && !x.blob) ultimas.set(limpia, {t: Date.now(), x}); return x; }).finally(() => enCamino.delete(limpia)));
  return enCamino.get(limpia);
}
async function mirarYa(ruta) {
  const apagado = async () => { const g = await foto(ruta); if (!g) return {codigo: 503, json: {error: "Tu computador está apagado. Préndelo para usar esta parte."}}; if (g.tareas) g.tareas = []; return {codigo: 200, json: g}; };
  if (!await vive()) return apagado();
  const antes = await trae("r:" + ruta), id = await pedir("GET", ruta, {tengo: antes ? [...hojas(antes.arbol)] : []});
  const x = await esperar(id, 90000);
  if (!x) return apagado();
  const r = x.respuesta;
  if (r.arbol) {
    const valores = {...antes?.valores, ...r.valores}, usa = hojas(r.arbol);
    if ([...usa].some(h => !(h in valores))) { await pon("r:" + ruta, undefined); return mirarYa(ruta); }
    await pon("r:" + ruta, {arbol: r.arbol, valores: Object.fromEntries([...usa].map(h => [h, valores[h]]))});
    return {codigo: 200, json: armar(r.arbol, valores)};
  }
  if (r.archivo) {
    const f = await bajar(r.archivo); if (!f) return {codigo: 502, json: {error: "No llegó completo. Intenta otra vez."}};
    const blob = await f.blob(); nube(`/storage/v1/object/medios/${await casa()}${r.archivo}`, {method: "DELETE"}).catch(() => {});
    return {codigo: x.codigo, blob: new Blob([blob], {type: r.tipo})};
  }
  return {codigo: x.codigo, json: r.json};
}

// Con el computador apagado, lo escrito se ve de una vez y se manda cuando vuelva
async function anticipar(metodo, ruta, d) {
  const m = ruta.match(/^\/api\/proyectos\/(\w+)(?:\/objetos\/(\w+))?$/); if (!m) return;
  const k = "/api/proyectos/" + m[1], g = await foto(k); if (!g?.proyecto) return;
  const p = g.proyecto, listas = [p.personajes, p.lugares, p.escenas, p.disenos, ...(p.escenas || []).map(e => e.tomas)].filter(Boolean);
  if (metodo === "PATCH") Object.assign(m[2] ? listas.flat().find(o => o.id === m[2]) || {} : p, d);
  if (metodo === "DELETE" && m[2]) for (const l of listas) { const i = l.findIndex(o => o.id === m[2]); if (i >= 0) l.splice(i, 1); }
  if (metodo === "DELETE" && !m[2]) { const i = await foto("/api/inicio"); if (i) { i.proyectos = i.proyectos.filter(x => x.id !== m[1]); await pon("r:/api/inicio", {arbol: {h: "x"}, valores: {x: i}}); } return; }
  p.rev++; await pon("r:" + k, {arbol: {h: "x"}, valores: {x: g}});
}
async function cambiar(req, ruta) {
  const metodo = req.method, datos = await req.arrayBuffer(), esJson = (req.headers.get("content-type") || "").includes("json");
  let cuerpo = null, d;
  if (datos.byteLength) {
    if (datos.byteLength > 45e6) return json({error: "Ese archivo supera 45 MB. Súbelo desde tu computador."}, 400);
    if (esJson && datos.byteLength < 200000) cuerpo = {json: d = JSON.parse(new TextDecoder().decode(datos))};
    else {
      const n = "s/" + crypto.randomUUID(), r = await nube(`/storage/v1/object/medios/${await casa()}${n}`, {method: "POST", headers: {"Content-Type": "application/octet-stream"}, body: datos});
      if (!r.ok) return json({error: "No se pudo subir el archivo."}, 502);
      cuerpo = {archivo: n};
    }
  }
  const vivo = await vive();
  if (!vivo && metodo === "POST" && !/\/objetos\/\w+\/vista$|\/charla$|\/generar$/.test(ruta)) return json({error: "Tu computador está apagado. Préndelo para hacer esto."}, 503);
  const id = await pedir(metodo, ruta, cuerpo);
  ultimas.clear();
  const luego = async () => { await anticipar(metodo, ruta, d); avisar({t: "guardado"}); return json({}); };
  if (!vivo) return luego();
  const x = await esperar(id, 180000);
  ultimas.clear();
  if (!x) return luego();
  if (x.respuesta.archivo) { const f = await bajar(x.respuesta.archivo); return f ? new Response(await f.blob(), {status: x.codigo, headers: {"Content-Type": x.respuesta.tipo}}) : json({}, 502); }
  return json(x.respuesta.json, x.codigo);
}

// ---------- imágenes y videos ----------
const pidiendo = new Map();
async function medio(req, u) {
  const clave = u.pathname, c = await caches.open("ia-medios");
  let r = await c.match(clave);
  if (!r) {
    if (!pidiendo.has(clave)) pidiendo.set(clave, (async () => {
      let f = await bajar("m/" + clave.slice(8));
      if (!f && await vive()) { const x = await esperar(await pedir("GET", clave, null), 120000); if (x?.codigo === 200) f = await bajar("m/" + clave.slice(8)); }
      if (f) await c.put(clave, new Response(await f.blob(), {headers: {"Content-Type": f.headers.get("Content-Type")}}));
    })().finally(() => pidiendo.delete(clave)));
    await pidiendo.get(clave);
    r = await c.match(clave);
    if (!r) return new Response("", {status: 404});
  }
  const b = await r.blob(), h = {"Content-Type": r.headers.get("Content-Type"), "Accept-Ranges": "bytes"}, d = u.searchParams.get("descargar");
  if (d) h["Content-Disposition"] = `attachment; filename="${d.replace(/[^\w. -]/g, "")}${clave.slice(clave.lastIndexOf("."))}"`;
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") || "");
  if (!m) return new Response(b, {headers: h});
  const a = +m[1], z = Math.min(m[2] ? +m[2] : b.size - 1, b.size - 1);
  if (a >= b.size) return new Response("", {status: 416, headers: {"Content-Range": `bytes */${b.size}`}});
  return new Response(b.slice(a, z + 1), {status: 206, headers: {...h, "Content-Range": `bytes ${a}-${z}/${b.size}`}});
}

// ---------- la app misma ----------
async function interfaz(u) {
  if (!await quien()) return Response.redirect(BASE);
  const n = u.pathname.slice(APP.length) || "index.html", c = await caches.open("ia-interfaz");
  if (n.includes("..")) return new Response("", {status: 404});
  let r = await bajar("web/" + n).catch(() => null);
  const h = {"Content-Type": {js: "text/javascript", css: "text/css", html: "text/html; charset=utf-8", ttf: "font/ttf"}[n.split(".").pop()] || "application/octet-stream",
    "Content-Security-Policy": `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' ${URL_} wss://ijgosbhgeaiimqvjavdm.supabase.co; base-uri 'none'; form-action 'self'`};
  if (r) {
    let t = await r.blob();
    if (n === "index.html") t = (await t.text()).replace('<script src="marco.js', '<script src="../supabase.js"></script>\n<script src="../web.js"></script>\n<script src="marco.js');
    await c.put(APP + n, new Response(t, {headers: h}));
  }
  return await c.match(APP + n) || new Response("Tu computador todavía no ha subido la app. Ábrela allá una vez.", {status: 404, headers: {"Content-Type": "text/plain; charset=utf-8"}});
}

async function api(req, u) {
  const ruta = u.pathname + u.search;
  try {
    if (!await quien()) return json({error: "Entra con tu cuenta.", bloqueada: false}, 401);
    if (ruta === "/api/seguridad/estado") return json({creada: true, abierta: true});
    if (ruta === "/api/seguridad/cerrar") { avisar({t: "salir"}); return json({}); }
    if (ruta === "/api/seguridad/maestra") {
      const {clave} = await req.json(), s = await quien();
      const r = await fetch(URL_ + "/auth/v1/token?grant_type=password", {method: "POST", headers: {apikey: PUBLICA, "Content-Type": "application/json"}, body: JSON.stringify({email: s.correo, password: clave})});
      if (!r.ok) return json({error: "La contraseña no coincide."}, 400);
      elevada = Date.now() + 300000; return json({});
    }
    if (ruta.startsWith("/api/seguridad")) return json({error: "Esto se cambia en tu computador."}, 403);
    if (req.method === "GET") { const x = await mirar(ruta); return x.blob ? new Response(x.blob, {status: x.codigo}) : json(x.json, x.codigo); }
    if ((ruta === "/api/config" || req.method === "DELETE" && /^\/api\/proyectos\/\w+\/?$/.test(u.pathname)) && Date.now() > elevada) return json({error: "Confirma tu contraseña.", maestra: true}, 403);
    return await cambiar(req, ruta);
  } catch (e) { return json({error: e instanceof TypeError ? "No hay internet. Revisa tu conexión." : e.message}, 503); }
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("message", e => e.waitUntil((async () => {
  const m = e.data;
  if (m.t === "sesion") { const s = await quien(); if (s && s.uid !== m.s.uid) await vaciar(); sesion = m.s; await pon("sesion", m.s); }
  if (m.t === "salir") { sesion = null; elevada = 0; await vaciar(); }
  if (m.t === "pc") { pc.mirado = 0; pc.vivo = null; await vive().catch(() => {}); }
  e.ports[0]?.postMessage("ok");
})()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.startsWith("/api/")) return e.respondWith(api(e.request, u));
  if (u.pathname.startsWith("/medios/")) return e.respondWith(medio(e.request, u).catch(() => new Response("", {status: 503})));
  if (u.pathname.startsWith(APP)) return e.respondWith(interfaz(u));
});
