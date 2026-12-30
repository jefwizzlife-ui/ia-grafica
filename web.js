"use strict";
// Dentro de la app en la web: mantiene viva la sesión y cuenta si el computador está prendido. v3
self.IAWEB = true;
(() => {
  const sb = supabase.createClient("https://ijgosbhgeaiimqvjavdm.supabase.co", "sb_publishable_jlSVeCht7nZsy35MAHk5yw_W2n6chMN");
  const paquete = s => s && {token: s.access_token, vence: s.expires_at * 1000, uid: s.user.id, correo: s.user.email};
  const casa = location.pathname.replace(/app\/.*$/, "");
  const dar = s => navigator.serviceWorker.controller?.postMessage({t: "sesion", s: paquete(s)});
  let saliendo = false;
  const salir = async () => { if (saliendo) return; saliendo = true; navigator.serviceWorker.controller?.postMessage({t: "salir"}); await sb.auth.signOut({scope: "local"}).catch(() => {}); location.replace(casa); };
  sb.auth.onAuthStateChange((ev, s) => { if (s) dar(s); else if (ev === "SIGNED_OUT" || ev === "INITIAL_SESSION") setTimeout(salir, 0); });
  let cinta;
  const pc = vivo => {
    if (!cinta) { cinta = document.createElement("div"); cinta.setAttribute("role", "status"); cinta.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:99;max-width:min(92vw,560px);padding:10px 16px;border-radius:12px;background:#3a2a10;color:#ffe2b8;border:1px solid #ffb35c;font-size:14px;line-height:1.4;box-shadow:0 6px 24px #0008"; document.body.append(cinta); }
    cinta.textContent = "Tu computador está apagado o sin internet. Ves lo último que se guardó; lo que corrijas se aplica cuando lo prendas."; cinta.hidden = vivo;
  };
  navigator.serviceWorker.addEventListener("message", async e => {
    const m = e.data;
    if (m.t === "renovar") { const {data} = await sb.auth.getSession(); let s = data.session; if (s && s.expires_at * 1000 < Date.now() + 60000) s = (await sb.auth.refreshSession()).data.session; e.ports[0]?.postMessage(paquete(s)); }
    if (m.t === "pc") pc(m.vivo);
    if (m.t === "guardado") self.avisar?.("Quedó guardado. Se aplica cuando prendas tu computador.");
    if (m.t === "salir") salir();
  });
  addEventListener("load", () => navigator.serviceWorker.controller?.postMessage({t: "pc"}));
})();
