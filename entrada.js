"use strict";
const $ = s => document.querySelector(s), di = t => $("#texto").textContent = t;
const sb = supabase.createClient("https://ijgosbhgeaiimqvjavdm.supabase.co", "sb_publishable_jlSVeCht7nZsy35MAHk5yw_W2n6chMN");
async function puente(s) {
  if (!("serviceWorker" in navigator)) throw new Error("Este navegador no sirve para IA GRAFICA. Usa Chrome, Edge o Safari, sin modo incógnito.");
  const r = await navigator.serviceWorker.register("sw.js", {updateViaCache: "none"});
  r.update().catch(() => {});
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) await new Promise(si => { navigator.serviceWorker.addEventListener("controllerchange", si, {once: true}); setTimeout(si, 4000); });
  const w = navigator.serviceWorker.controller || r.active;
  await new Promise(si => { const {port1, port2} = new MessageChannel(); port1.onmessage = si; setTimeout(si, 4000); w.postMessage({t: "sesion", s: {token: s.access_token, vence: s.expires_at * 1000, uid: s.user.id, correo: s.user.email}}, [port2]); });
}
async function pasar(s) {
  $("#entrar").hidden = true; di("Abriendo tu app.");
  const {data, error} = await sb.from("perfiles").select("rol").eq("id", s.user.id).maybeSingle();
  if (error) throw new Error("La web no respondió. Intenta de nuevo en un momento.");
  if (data?.rol !== "admin") { $("#salir").hidden = false; return di("Esta página es solo para la cuenta dueña de IA GRAFICA."); }
  await puente(s); location.replace("app/");
}
const formulario = () => { di("Entra con tu cuenta. Es la misma app de tu computador."); $("#entrar").hidden = false; $("#correo").focus(); };
$("#ver").onchange = e => $("#clave").type = e.target.checked ? "text" : "password";
$("#salir").onclick = async () => { await sb.auth.signOut({scope: "local"}); $("#salir").hidden = true; formulario(); };
$("#entrar").onsubmit = async e => {
  e.preventDefault(); const b = $("#entrar button"); b.disabled = true; $("#error").textContent = "";
  try {
    const {data, error} = await sb.auth.signInWithPassword({email: $("#correo").value.trim(), password: $("#clave").value});
    if (error) throw new Error(/confirm/i.test(error.message) ? "Falta confirmar el correo. Revisa tu bandeja." : error.status === 429 ? "Demasiados intentos. Espera un minuto." : error.status ? "El correo o la contraseña no coinciden." : "No hay conexión. Revisa tu internet.");
    $("#clave").value = ""; await pasar(data.session);
  } catch (x) { formulario(); $("#error").textContent = x.message; }
  b.disabled = false;
};
sb.auth.getSession().then(({data}) => data.session ? pasar(data.session) : formulario()).catch(e => { formulario(); $("#error").textContent = e.message; });
