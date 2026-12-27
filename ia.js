"use strict";
// La clave publicable es pública por diseño: los permisos los pone la base de datos.
const sb = supabase.createClient("https://ijgosbhgeaiimqvjavdm.supabase.co", "sb_publishable_jlSVeCht7nZsy35MAHk5yw_W2n6chMN");
const DRIVE = "https://drive.google.com/drive/folders/1FknAq6Ge_aWEa55XZc6U7-y2xFxh00yD";
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ESTILOS = {anime:"Anime",realista:"Humano realista",animacion3d:"Animación 3D",caricatura:"Dibujos animados 2D",munecos:"Muñecos (stop motion)",comic:"Cómic",acuarela:"Acuarela / cuento",pixel:"Pixel art"};
const FORMATOS = {"16:9":"Horizontal 16:9","9:16":"Vertical 9:16","1:1":"Cuadrado 1:1"};
const ENCUADRES = {general:"Plano general",entero:"Plano entero",medio:"Plano medio",primer:"Primer plano",detalle:"Plano detalle",hombro:"Sobre el hombro",picado:"Picado (desde arriba)",contrapicado:"Contrapicado (desde abajo)"};
const MOVIMIENTOS = {fija:"Cámara fija",acercar:"Acercamiento",alejar:"Alejamiento",derecha:"Paneo a la derecha",izquierda:"Paneo a la izquierda",arriba:"Inclinación arriba",abajo:"Inclinación abajo",seguimiento:"Seguimiento",mano:"Cámara en mano"};
const VOCES = {"Niñez": {"nina": "Niña", "nina_timida": "Niña tímida", "nino": "Niño", "nino_travieso": "Niño travieso"}, "Jóvenes": {"chica_dulce": "Chica dulce", "chica_firme": "Chica segura", "chica_serena": "Chica serena", "chica_orgullosa": "Chica orgullosa", "chica_energica": "Chica enérgica", "chica_misteriosa": "Chica misteriosa", "chico_heroe": "Chico protagonista", "chico_frio": "Chico frío", "chico_burlon": "Chico burlón", "chico_timido": "Chico tímido", "chico_energico": "Chico impulsivo"}, "Adultos": {"hombre_fuerte": "Hombre fuerte", "hombre_grunon": "Hombre gruñón", "hombre_elegante": "Hombre elegante", "hombre_calmado": "Hombre tranquilo", "hombre_comico": "Hombre cómico", "mujer_madura": "Mujer madura", "mujer_guerrera": "Mujer guerrera", "mujer_enigmatica": "Mujer enigmática", "narrador": "Narrador", "narradora": "Narradora"}, "Mayores": {"anciano_sabio": "Anciano sabio", "anciano_severo": "Anciano severo", "abuelo_tierno": "Abuelo tierno", "anciana": "Anciana", "bruja": "Bruja"}, "Criaturas": {"villano": "Villano", "general_oscuro": "General oscuro", "demonio": "Demonio", "espiritu": "Espíritu", "hada": "Hada", "voz_maquina": "Voz de la pared"}};
const IDIOMAS = {"es": "Español latino", "ja": "Japonés", "en": "Inglés", "pt": "Portugués", "fr": "Francés", "it": "Italiano", "de": "Alemán", "ko": "Coreano", "zh": "Chino", "ru": "Ruso"};
const ANTES = {ef_dora:"chica_firme",em_alex:"chico_heroe",em_santa:"hombre_fuerte"};
const vozDe = v => ANTES[v] || v;
const TIPOS = {episodio:["Capítulo o episodio",{tipo:"video",formato:"16:9",minutos:10}],corto:["Corto",{tipo:"video",formato:"16:9",minutos:2}],avance:["Avance o tráiler",{tipo:"video",formato:"16:9",minutos:.5}],reel:["Reel o TikTok",{tipo:"video",formato:"9:16",minutos:.5}],cuento:["Cuento narrado",{tipo:"video",formato:"16:9",minutos:3}],diseno:["Diseño gráfico",{tipo:"diseno",formato:"1:1"}]};
const CLASES = {personaje:"Personaje",lugar:"Lugar",estilo:"Estilo",objeto:"Objeto",pagina:"Página de manga"};
const ORIGEN = {manual:"Lo escribiste tú",respuesta:"De una respuesta tuya",correccion:"De una corrección",opinion:"De tus votos a las tomas",investigacion:"Investigado"};
const S = {yo:null, rol:null, pag:"crear", hoja:"preguntas", proyectos:[], cuentas:[], refs:[], memoria:[], investigaciones:[], motor:null, p:null, trabajos:[], archivos:[], preguntas:[], opiniones:[], urls:{}, plan:null, sucio:false,
  f:{clase:"episodio",titulo:"",idea:"",estilo:"anime",formato:"16:9",minutos:10,voz:true,musica:true,automatico:false}, registro:false, nueva:{tipo:"personaje"}};

let reloj;
function avisar(t) { const a = $("#aviso"); a.textContent = t; a.style.display = "block"; clearTimeout(reloj); reloj = setTimeout(() => a.style.display = "none", 7000); }
const ok = ({data, error}) => { if (error) throw new Error(traducir(error.message)); return data; };
function traducir(m) {
  if (/Invalid login/i.test(m)) return "El correo o la contraseña no coinciden.";
  if (/not confirmed/i.test(m)) return "Falta confirmar el correo. Revisa tu bandeja.";
  if (/rate limit|after \d+ seconds/i.test(m)) return "Demasiados intentos. Espera un momento.";
  if (/already registered/i.test(m)) return "Ese correo ya tiene cuenta. Entra con tu contraseña.";
  if (/at least \d+ char|weak/i.test(m)) return "La contraseña es muy débil. Usa al menos 8 caracteres.";
  if (/un_trabajo_abierto/.test(m)) return "Este proyecto ya tiene un trabajo en curso.";
  if (/fetch/i.test(m)) return "No hay conexión con Supabase.";
  return m;
}
const op = (o, v, vacio) => (vacio ? `<option value="">${vacio}</option>` : "") + Object.entries(o).map(([k, n]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(n)}</option>`).join("");
const opVoz = v => Object.entries(VOCES).map(([g, l]) => `<optgroup label="${esc(g)}">${op(l, vozDe(v))}</optgroup>`).join("");
const tiempo = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const abierto = () => S.trabajos.find(t => t.estado === "cola" || t.estado === "activo");
const tomas = () => S.plan ? S.plan.escenas.flatMap(e => e.tomas) : [];
const hace = f => (Date.now() - new Date(f)) / 1000;
const nid = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10);
const porResponder = () => S.preguntas.filter(q => q.respuesta == null);

// ---------- datos ----------
async function firmar(rutas) {
  const faltan = rutas.filter(r => !S.urls[r] || Date.now() - S.urls[r].t > 3e6);
  for (let i = 0; i < faltan.length; i += 100)
    for (const u of ok(await sb.storage.from("medios").createSignedUrls(faltan.slice(i, i + 100), 7200)))
      if (u.signedUrl) S.urls[u.path] = {u: u.signedUrl, t: Date.now()};
}
async function cargar() {
  const de = (t, c = "*") => sb.from(t).select(c);
  const [perfil, proyectos, motores, refs, memoria, inv] = await Promise.all([
    de("perfiles", "rol").eq("id", S.yo.id).maybeSingle().then(ok),
    de("proyectos", "id,titulo,tipo,estilo,minutos,automatico,creado,trabajos(estado,progreso,fase,id),preguntas(respuesta)").order("creado", {ascending: false}).limit(100).then(ok),
    de("motores").order("latido", {ascending: false}).limit(1).then(ok),
    de("referencias").eq("dueno", S.yo.id).order("creado", {ascending: false}).limit(500).then(ok),
    de("memoria").eq("dueno", S.yo.id).order("id", {ascending: false}).limit(300).then(ok),
    de("investigaciones").eq("dueno", S.yo.id).order("id", {ascending: false}).limit(60).then(ok)]);
  Object.assign(S, {rol: perfil?.rol ?? "pendiente", proyectos, motor: motores[0] ?? null, refs, memoria, investigaciones: inv});
  await firmar(refs.map(r => r.ruta));
  if (S.rol === "admin") S.cuentas = ok(await de("perfiles", "id,correo,rol,creado").neq("id", S.yo.id).order("creado"));
}
async function abrir(id, forzar) {
  const de = (t, c = "*") => sb.from(t).select(c);
  const [p, trabajos, archivos, preguntas, opiniones] = await Promise.all([
    de("proyectos").eq("id", id).single().then(ok), de("trabajos").eq("proyecto", id).order("id", {ascending: false}).then(ok),
    de("archivos", "tipo,ruta,orden,creado").eq("proyecto", id).order("orden").then(ok), de("preguntas").eq("proyecto", id).order("id").then(ok),
    de("opiniones", "toma,voto").eq("proyecto", id).order("id").then(ok)]);
  if (S.p?.id !== id) { S.sucio = false; S.hoja = preguntas.some(q => q.respuesta == null) ? "preguntas" : p.enlace ? "pelicula" : "planos"; }
  Object.assign(S, {p, trabajos, archivos, preguntas, opiniones});
  if (!S.sucio || forzar) S.plan = p.plan ? structuredClone(p.plan) : null;
  await firmar(archivos.map(a => a.ruta));
}
const url = nombre => S.urls[`${S.p.id}/${nombre}`]?.u;
const escribiendo = () => document.activeElement?.matches("textarea,input,select");
setInterval(async () => {
  if (!S.yo || document.hidden) return;
  try {
    if (S.p) {
      if (!abierto() && porResponder().length) return;
      const foto = () => JSON.stringify([S.trabajos, S.archivos.length, S.preguntas.length, S.p.enlace]), antes = foto();
      await abrir(S.p.id);
      S.motor = ok(await sb.from("motores").select("*").order("latido", {ascending: false}).limit(1))[0] ?? null;
      if (foto() !== antes && !escribiendo()) pintar();
    } else if (S.rol && !escribiendo()) { await cargar(); if (!escribiendo()) pintar(); }
  } catch {}
}, 7000);

// ---------- páginas ----------
function lado() {
  const vivo = S.motor && (hace(S.motor.latido) < 120 || S.trabajos.some(t => t.estado === "activo" && hace(t.latido) < 180));
  const nQ = S.proyectos.reduce((a, p) => a + (p.preguntas || []).filter(q => q.respuesta == null).length, 0);
  const ir = (k, t, n) => `<button class="ir" data-ir="${k}"${!S.p && S.pag === k ? ' aria-current="page"' : ""}>${t}${n ? `<span class="n">${n}</span>` : ""}</button>`;
  $("#app").classList.toggle("sola", !S.yo);
  $("#lado").hidden = !S.yo;
  if (S.yo) $("#lado").innerHTML = `<button class="marca" data-ir="crear">IA GRAFICA</button>${ir("crear", "Crear")}${ir("proyectos", "Mis proyectos", nQ)}${ir("imagenes", "Imágenes")}${ir("voces", "Voces")}${ir("investigar", "Investigar")}${ir("memoria", "Lo que ha aprendido")}${S.rol === "admin" ? ir("cuentas", "Cuentas", S.cuentas.filter(c => c.rol === "pendiente").length) : ""}${ir("salir", "Salir")}
    <div class="motorestado ${vivo ? "si" : ""}"><i></i><span>${vivo ? "Tu computador está conectado y trabajando los pedidos." : "Tu computador está apagado. Puedes dejar pedidos: empezarán cuando abras ABRIR LA APP."}</span></div>${/^127\.|^localhost/.test(location.hostname) ? `<a class="ir otra" href="/">Volver a la app de este computador</a>` : `<a class="ir otra" href="http://127.0.0.1:8420/" target="_blank" rel="noopener">Abrir la app de mi computador</a>`}`;
}
const estadoDe = p => { const t = [...p.trabajos].sort((a, b) => b.id - a.id)[0], q = (p.preguntas || []).filter(x => x.respuesta == null).length;
  if (q) return `${q} ${q === 1 ? "pregunta" : "preguntas"} por responder`;
  return !t ? "" : t.estado === "activo" ? `Trabajando, ${t.progreso} %` : {cola: "En espera", error: "Con error", cancelado: "Cancelado", listo: {guion: "Guion por revisar", imagenes: "Imágenes por revisar"}[t.fase] || "Terminado"}[t.estado]; };
const PAG = {
  entrar: () => `<form class="entrar panel" id="entrar"><h1>${S.registro ? "Crea tu cuenta" : "Entra a IA GRAFICA"}</h1>
    <label class="c">Correo<input id="correo" type="email" autocomplete="email" required></label>
    <label class="c">Contraseña<input id="clave" type="password" minlength="8" autocomplete="${S.registro ? "new-password" : "current-password"}" required></label>
    <button class="b si">${S.registro ? "Crear cuenta" : "Entrar"}</button>
    <button type="button" class="b liso" data-ir="registro">${S.registro ? "Ya tengo cuenta" : "Crear una cuenta"}</button></form>`,
  pendiente: () => `<div class="vacio"><h2>Tu cuenta espera aprobación</h2><p>La persona que administra IA GRAFICA debe activarla antes de que puedas crear.</p></div>`,
  crear() {
    const f = S.f, dis = f.clase === "diseno";
    return `<div class="cabecera"><div><h1>Pega tu capítulo</h1><p>También puedes escribir una idea o un plan de tomas con tiempos. La IA lo divide en planos, te pregunta lo que no esté claro y usa tus imágenes y lo que ya aprendió de ti.</p></div></div>
    <form class="pedido" id="pedido"><div class="tipos" role="group" aria-label="Qué crear">${Object.entries(TIPOS).map(([k, v]) => `<button type="button" data-clase="${k}" aria-pressed="${f.clase === k}">${v[0]}</button>`).join("")}</div>
      <label class="c">Título<input id="f-titulo" required maxlength="120" value="${esc(f.titulo)}"></label>
      <label class="c">${dis ? "Qué debe mostrar y transmitir la pieza" : "Capítulo, guion o idea"}<textarea id="f-idea" required minlength="10" maxlength="200000">${esc(f.idea)}</textarea></label>
      <div class="opciones"><label class="c">Estilo<select id="f-estilo">${op(ESTILOS, f.estilo)}</select></label><label class="c">Formato<select id="f-formato">${op(FORMATOS, f.formato)}</select></label>
      ${dis ? "" : `<label class="c">Duración, en minutos<input id="f-minutos" type="number" min="0.25" max="30" step="0.25" value="${f.minutos}"></label>
      <div class="marcas"><label><input type="checkbox" id="f-voz"${f.voz ? " checked" : ""}>Voces</label><label><input type="checkbox" id="f-musica"${f.musica ? " checked" : ""}>Música</label></div>`}</div>
      ${dis ? "" : `<div class="modo"><label><input type="radio" name="modo" data-auto="0"${f.automatico ? "" : " checked"}><span>Reviso cada paso<small>Apruebas el guion, luego las imágenes y al final la película.</small></span></label>
      <label><input type="radio" name="modo" data-auto="1"${f.automatico ? " checked" : ""}><span>Que lo haga sola<small>Solo te hace las preguntas necesarias; cuando respondas, dibuja, filma y monta.</small></span></label></div>`}
      <div class="fila entre"><span class="chico suave">${dis ? "" : "Si pegas un plan de tomas, se respetan sus tiempos y no la duración de arriba."}</span><button class="b si">${dis ? "Crear diseño" : "Empezar"}</button></div></form>`;
  },
  proyectos: () => `<div class="cabecera"><h1>Mis proyectos</h1></div>${S.proyectos.length ? `<div class="proyectos">${S.proyectos.map(p => `<button class="proyecto" data-abrir="${p.id}"><h3>${esc(p.titulo)}</h3><span class="chico suave">${esc(ESTILOS[p.estilo])}${p.tipo === "video" ? `, ${+p.minutos} min${p.automatico ? ", automático" : ""}` : ", diseño"}</span><span class="chico">${esc(estadoDe(p))}</span></button>`).join("")}</div>` : `<div class="vacio"><h2>Todavía no hay proyectos</h2><button class="b si" data-ir="crear">Pegar un capítulo</button></div>`}`,
  imagenes() {
    const n = S.nueva, grupos = Object.keys(CLASES).map(k => [k, S.refs.filter(r => r.tipo === k)]).filter(g => g[1].length);
    return `<div class="cabecera"><div><h1>Imágenes</h1><p>Sube los diseños de tus personajes y lugares. Ponles el mismo nombre que usas en el capítulo: la IA los reconoce por el nombre y dibuja siguiendo esas hojas.</p></div></div>
    <div class="soltar" id="soltar"><div class="tipos" role="group" aria-label="Qué son estas imágenes">${Object.entries(CLASES).map(([k, t]) => `<button type="button" data-clase-ref="${k}" aria-pressed="${n.tipo === k}">${t}</button>`).join("")}</div>
      <span>Arrastra varias imágenes aquí</span><label class="b si" for="archivos">Elegir imágenes</label><input class="oculto" type="file" id="archivos" accept="image/png,image/jpeg,image/webp" multiple></div>
    ${grupos.map(([k, l]) => `<div class="seccion"><h2>${{personaje: "Personajes", lugar: "Lugares", estilo: "Estilos", objeto: "Objetos", pagina: "Páginas de manga"}[k]}</h2><span class="suave chico">${l.length}</span></div><div class="galeria">${l.map(r => `<article class="tarjeta"><button class="cuadro" data-ver="${esc(S.urls[r.ruta]?.u)}" aria-label="Ver ${esc(r.nombre)} en grande"><img src="${esc(S.urls[r.ruta]?.u)}" alt="${esc(r.nombre)}" loading="lazy"></button><div class="datos"><input data-ref="${r.id}" data-campo="nombre" value="${esc(r.nombre)}" aria-label="Nombre" maxlength="80"><div class="fila entre"><select data-ref="${r.id}" data-campo="tipo" aria-label="Tipo" style="width:auto;flex:1">${op(CLASES, r.tipo)}</select><button class="ic" data-borrar-ref="${r.id}" aria-label="Eliminar ${esc(r.nombre)}">✕</button></div></div></article>`).join("")}</div>`).join("") || `<div class="vacio"><p>Aún no has subido imágenes.</p></div>`}`;
  },
  voces: () => `<div class="cabecera"><div><h1>Voces</h1><p>Se asignan a cada personaje dentro del proyecto, en Personajes. Cada voz existe en español latino y en japonés, y conserva su timbre en inglés, portugués, francés, italiano, alemán, coreano, chino y ruso.</p></div></div>${Object.entries(VOCES).map(([g, l]) => `<h2>${esc(g)}</h2><div class="voces">${Object.entries(l).map(([k, t]) => `<div class="voz"><span>${esc(t)}</span><span class="fila" style="gap:6px"><button class="b" data-oir="${k}:es">Español</button><button class="b" data-oir="${k}:ja" lang="ja">日本語</button></span></div>`).join("")}</div>`).join("")}`,
  investigar: () => `<div class="cabecera"><div><h1>Investigar</h1><p>Tu computador busca en internet, lee las páginas y guarda lo que encontró con sus fuentes. Lo usará cuando escriba sobre ese tema.</p></div></div>
    <form class="pedido" id="f-investigar"><label class="c">Qué quieres saber<input id="tema" required minlength="3" maxlength="300"></label><div class="fila entre"><span></span><button class="b si">Investigar</button></div></form>
    <div class="lista-m">${S.investigaciones.map(i => `<article class="panel"><div class="fila entre"><h3>${esc(i.tema)}</h3><button class="ic" data-borrar-inv="${i.id}" aria-label="Eliminar">✕</button></div>${i.estado === "listo" ? `<p class="nota" style="margin-top:10px">${esc(i.resultado)}</p><div class="fuentes">${(i.fuentes || []).map((f, n) => /^https?:/.test(f.url) ? `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">[${n + 1}] ${esc(f.titulo)}</a>` : "").join("")}</div>` : `<p class="suave" style="margin-top:8px">${{cola: "En espera de tu computador", activo: "Leyendo páginas", error: esc(i.resultado || "No se pudo investigar")}[i.estado]}</p>`}</article>`).join("")}</div>`,
  memoria: () => `<div class="cabecera"><div><h1>Lo que ha aprendido</h1><p>Cada respuesta, corrección y voto tuyo se guarda aquí y se tiene en cuenta en el siguiente capítulo. Puedes corregirlo o apagarlo.</p></div></div>
    <form class="pedido" id="f-memoria"><label class="c">Enséñale algo<textarea id="regla" required maxlength="6000" style="min-height:80px" placeholder="Por ejemplo: Rauz siempre habla con calma y nunca grita."></textarea></label><div class="fila entre"><span></span><button class="b si">Guardar</button></div></form>
    <div class="lista-m">${S.memoria.map(m => `<article class="panel ${m.activa ? "" : "apagada"}"><div class="fila entre"><span class="chico suave">${esc(ORIGEN[m.origen])}${m.tema ? `: ${esc(m.tema)}` : ""}${m.usos ? `. Usado ${m.usos} ${m.usos === 1 ? "vez" : "veces"}` : ""}</span><span class="fila" style="gap:6px"><button class="b liso" data-mem="${m.id}:${m.activa ? 0 : 1}">${m.activa ? "Apagar" : "Encender"}</button><button class="ic" data-borrar-mem="${m.id}" aria-label="Eliminar">✕</button></span></div><p class="nota">${esc(m.texto)}</p></article>`).join("") || `<div class="vacio"><p>Todavía no hay nada. Se irá llenando cuando respondas sus preguntas.</p></div>`}</div>`,
  cuentas: () => `<div class="cabecera"><div><h1>Cuentas</h1><p>Quien se registra queda en espera hasta que lo actives.</p></div></div>${S.cuentas.length ? `<div class="panel">${S.cuentas.map(c => `<div class="cuenta"><span>${esc(c.correo)}</span><button class="b ${c.rol === "pendiente" ? "si" : ""}" data-rol="${c.id}:${c.rol === "pendiente" ? "usuario" : "pendiente"}">${c.rol === "pendiente" ? "Activar" : "Desactivar"}</button></div>`).join("")}</div>` : `<div class="vacio"><p>Solo existe tu cuenta.</p></div>`}`,
  proyecto() {
    const p = S.p, t = abierto(), ult = S.trabajos[0], dis = url("diseno.jpg"), hay = S.archivos.some(a => a.tipo === "cuadro"), faltan = porResponder().length;
    const estado = t ? `<div class="panel pila" style="margin-bottom:22px"><div class="fila entre"><b>${esc(t.estado === "cola" ? "En espera de tu computador" : t.mensaje || "Empezando")}</b><button class="b liso" data-hacer="cancelar">Cancelar</button></div><div class="avance"><span style="width:${t.progreso}%"></span></div></div>`
      : ult?.estado === "error" ? `<div class="panel" style="margin-bottom:22px;border-color:var(--mal)"><b>No se pudo terminar.</b> ${esc(ult.mensaje)}</div>` : ult?.estado === "listo" && /fallaron/.test(ult.mensaje) ? `<div class="panel" style="margin-bottom:22px">${esc(ult.mensaje)}</div>` : "";
    const cab = `<div class="cabecera"><div><h1>${esc(p.titulo)}</h1><p>${esc(ESTILOS[p.estilo])}, ${esc(FORMATOS[p.formato])}</p></div>${p.tipo === "video" ? `<label class="linea"><input type="checkbox" data-automatico${p.automatico ? " checked" : ""}>Que siga sola cuando no tenga dudas</label>` : ""}</div>`;
    if (p.tipo === "diseno") return cab + estado + (dis ? `<div class="lienzo"><img src="${esc(dis)}" alt="Diseño terminado"></div>` : "") + (t ? "" : `<div class="barra"><button class="b" data-fase="todo">Crear otra versión</button></div>`);
    const total = tomas().reduce((a, x) => a + x.duracion, 0), h = (k, a, b) => `<button data-hoja="${k}"${S.hoja === k ? ' aria-current="true"' : ""}><b>${a}</b>${b}</button>`;
    return `${cab}<div class="pasos">${h("preguntas", "Preguntas", faltan ? `${faltan} por responder` : S.preguntas.length ? "Todas respondidas" : "Ninguna")}${h("personajes", "Personajes y lugares", S.plan ? `${S.plan.personajes.length} y ${S.plan.lugares.length}` : "Se están escribiendo")}${h("planos", "Planos", S.plan ? `${tomas().length} planos, ${tiempo(total)}` : "Se están escribiendo")}${h("pelicula", "Película", p.enlace ? "Lista" : "Pendiente")}</div>${estado}${HOJA[S.hoja](t)}
    ${t ? "" : `<div class="barra"><p>${!S.plan ? "El guion no llegó a escribirse." : faltan ? "Responde las preguntas para que el resultado sea el que imaginas. También puedes seguir sin responder." : !hay ? "Corrige lo que quieras y luego dibuja. Es más rápido cambiar el texto que repetir imágenes." : "Al volver a dibujar o filmar solo se rehace lo que cambiaste."}</p>
      ${S.sucio ? `<button class="b" data-hacer="guardar">Guardar cambios</button>` : ""}${!S.plan ? `<button class="b si" data-fase="guion">Intentar de nuevo</button>` : `<button class="b ${hay ? "" : "si"}" data-fase="imagenes">${hay ? "Actualizar imágenes" : "Aprobar planos y dibujar"}</button><button class="b ${hay ? "si" : ""}" data-fase="pelicula">${p.enlace ? "Actualizar película" : hay ? "Aprobar imágenes y filmar" : "Filmar sin revisar imágenes"}</button>`}</div>`}`;
  },
};
const foto = (id, vacio, nombre, tipo) => { const r = S.refs.find(x => x.tipo === tipo && x.nombre.trim().toLowerCase() === (nombre || "").trim().toLowerCase()), u = url(id + ".jpg") || (r && S.urls[r.ruta]?.u); return u ? `<button class="cuadro" data-ver="${esc(u)}" aria-label="Ver en grande"><img src="${esc(u)}" alt="" loading="lazy"></button>` : `<div class="cuadro">${vacio}</div>`; };
const HOJA = {
  preguntas: () => S.preguntas.length ? S.preguntas.map(q => `<form class="panel pregunta" data-pregunta="${q.id}"><h3>${esc(q.pregunta)}</h3>${q.respuesta != null ? `<p class="suave">${esc(q.respuesta || "Decidió la IA")}</p>${q.aplicada ? "" : `<div><button type="button" class="b liso" data-reabrir="${q.id}">Cambiar respuesta</button></div>`}` : `${(q.opciones || []).length ? `<div class="tipos">${q.opciones.map(o => `<button type="button" data-responder="${q.id}" data-texto="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : ""}<div class="fila"><input aria-label="Tu respuesta" maxlength="4000" style="flex:1 1 260px;width:auto" required><button class="b si">Responder</button><button type="button" class="b liso" data-responder="${q.id}" data-texto="">Decide tú</button></div>`}</form>`).join("") : `<div class="vacio"><p>${S.plan ? "No tiene dudas sobre este capítulo." : "Cuando termine de leer el capítulo, aquí aparecerán sus preguntas."}</p></div>`,
  personajes(t) {
    if (!S.plan) return "";
    const des = t ? " disabled" : "", p = S.p;
    return `${p.voz ? `<label class="c" style="max-width:320px;margin-bottom:8px">Idioma de las voces<select data-p="idioma"${des}>${op(IDIOMAS, S.plan.idioma || "es")}</select></label>` : ""}<div class="seccion"><h2>Personajes</h2><button class="b" data-ir="imagenes">Subir diseños</button></div><div class="reparto">${S.plan.personajes.map((c, i) => `<article class="${c.descripcion.trim() ? "" : "falta"}">${foto(c.id, "Sin dibujar", c.nombre, "personaje")}<div class="datos"><label class="c">Nombre<input data-p="personajes.${i}.nombre" value="${esc(c.nombre)}"${des}></label><label class="c">Cómo es<textarea data-p="personajes.${i}.descripcion" placeholder="Edad, rostro, piel, pelo y ropa con colores"${des}>${esc(c.descripcion)}</textarea></label>${p.voz ? `<label class="c">Voz<span class="fila" style="gap:6px;flex-wrap:nowrap"><select data-p="personajes.${i}.voz"${des}>${opVoz(c.voz)}</select><button type="button" class="ic" data-oir="${esc(vozDe(c.voz))}:${S.plan.idioma || "es"}" aria-label="Escuchar la voz">▶</button></span></label>` : ""}</div></article>`).join("") || `<p class="suave">No hay personajes en el guion.</p>`}</div>
    <h2>Lugares</h2><div class="reparto">${S.plan.lugares.map((l, i) => `<article>${foto(l.id, "Sin dibujar", l.nombre, "lugar")}<div class="datos"><label class="c">Nombre<input data-p="lugares.${i}.nombre" value="${esc(l.nombre)}"${des}></label><label class="c">Cómo es<textarea data-p="lugares.${i}.descripcion"${des}>${esc(l.descripcion)}</textarea></label></div></article>`).join("") || `<p class="suave">No hay lugares en el guion.</p>`}</div>`;
  },
  planos(t) {
    if (!S.plan) return "";
    const des = t ? " disabled" : "", nombres = Object.fromEntries(S.plan.personajes.map(c => [c.id, c.nombre])), lug = Object.fromEntries(S.plan.lugares.map(l => [l.id, l.nombre])), voto = Object.fromEntries(S.opiniones.map(o => [o.toma, o.voto]));
    let n = 0, seg = 0;
    return S.plan.escenas.map((e, i) => `<section><div class="seccion"><input data-p="escenas.${i}.titulo" value="${esc(e.titulo)}" aria-label="Título de la escena" style="font-weight:800;font-size:18px;flex:1 1 240px;width:auto"${des}><select data-p="escenas.${i}.lugar" aria-label="Lugar" style="width:auto"${des}>${op(lug, e.lugar, "Sin lugar")}</select></div><div class="planos">${e.tomas.map((x, j) => { n++; const r = `escenas.${i}.tomas.${j}`, ini = seg; seg += x.duracion; return `<article class="plano">${foto(x.id, "Plano " + n)}<div class="datos"><div class="barrita"><b>${n}. <span class="suave">${tiempo(ini)}</span></b>${url(x.id + ".jpg") ? `<button class="ic ${voto[x.id] === 1 ? "va" : ""}" data-votar="${x.id}:1" aria-label="Me gusta este plano" title="Me gusta">＋</button><button class="ic ${voto[x.id] === -1 ? "va" : ""}" data-votar="${x.id}:-1" aria-label="No me gusta este plano" title="No me gusta">－</button>` : ""}${t ? "" : `<button class="ic" data-mover="${i}.${j}.-1" aria-label="Mover antes" title="Mover antes">←</button><button class="ic" data-mover="${i}.${j}.1" aria-label="Mover después" title="Mover después">→</button><button class="ic" data-copiar="${i}.${j}" aria-label="Duplicar" title="Duplicar">⧉</button><button class="ic" data-quitar="${i}.${j}" aria-label="Quitar" title="Quitar">✕</button>`}</div>
      <textarea data-p="${r}.accion" aria-label="Qué pasa" placeholder="Qué pasa"${des}>${esc(x.accion)}</textarea><textarea data-p="${r}.dialogo" aria-label="Diálogo" placeholder="Diálogo" style="min-height:44px"${des}>${esc(x.dialogo)}</textarea>${x.dialogo.trim() ? [...new Set(["ja", S.plan.idioma || "es"])].filter(i => i !== "es").map(i => `<textarea data-p="${r}.doblaje.${i}" lang="${i}" aria-label="Diálogo en ${IDIOMAS[i]}" placeholder="Diálogo en ${IDIOMAS[i].toLowerCase()}" style="min-height:44px"${des}>${esc(x.doblaje?.[i])}</textarea>`).join("") : ""}
      <div class="dos"><select data-p="${r}.habla" aria-label="Quién habla"${des}>${op(nombres, x.habla, "Narrador")}</select><label class="linea chico suave"><input type="number" min="1" max="15" data-p="${r}.duracion" value="${x.duracion}" aria-label="Segundos"${des}>s</label><select data-p="${r}.encuadre" aria-label="Encuadre"${des}>${op(ENCUADRES, x.encuadre)}</select><select data-p="${r}.movimiento" aria-label="Cámara"${des}>${op(MOVIMIENTOS, x.movimiento)}</select></div>
      <div class="marcas chico">${S.plan.personajes.map(c => `<label><input type="checkbox" data-sale="${i}.${j}.${c.id}"${x.personajes.includes(c.id) ? " checked" : ""}${des}>${esc(c.nombre)}</label>`).slice(0, 14).join("")}</div></div></article>`; }).join("")}${t ? "" : `<button class="nueva" data-anadir="${i}">Añadir plano</button>`}</div></section>`).join("") + (t ? "" : `<div class="seccion"><button class="b" data-hacer="escena">Añadir escena</button></div>`);
  },
  pelicula() {
    const p = S.p, video = url("previa.mp4");
    return p.enlace ? `<section>${video ? `<video controls src="${esc(video)}"></video>` : `<div class="vacio"><p>La vista previa no cabe en Supabase, pero la película completa está guardada.</p></div>`}<div class="fila" style="margin-top:14px">${p.enlace.startsWith("drive:") ? `<a class="b si" href="${DRIVE}" target="_blank" rel="noopener">Abrir en Drive</a>` : ""}<span class="suave chico">${p.enlace.startsWith("drive:") ? "Película en alta calidad" : "Guardada en tu computador"}: ${esc(p.enlace.replace(/^\w+:/, ""))}</span></div></section>` : `<div class="vacio"><p>La película aparecerá aquí cuando esté montada.</p></div>`;
  },
};
function pintar() {
  const a = document.activeElement, k = a?.dataset?.p, sel = k && "selectionStart" in a ? [a.selectionStart, a.selectionEnd] : null, y = scrollY;
  lado();
  const v = $("#vista");
  v.className = S.p ? "v" + S.p.formato.replace(":", "") : "";
  v.innerHTML = !S.yo ? PAG.entrar() : S.rol === "pendiente" ? PAG.pendiente() : S.p ? PAG.proyecto() : PAG[S.pag]();
  document.title = S.p ? `${S.p.titulo}: IA GRAFICA` : "IA GRAFICA";
  scrollTo(0, y);
  if (k) { const e = document.querySelector(`[data-p="${k}"]`); e?.focus({preventScroll: true}); try { sel && e.setSelectionRange(...sel); } catch {} }
}

// ---------- acciones ----------
async function guardarPlan() {
  if (!S.sucio) return;
  const antes = S.p.plan, r = ok(await sb.from("proyectos").update({plan: S.plan}).eq("id", S.p.id).select("id"));
  if (!r.length) throw new Error("No se puede corregir mientras hay un trabajo en curso.");
  S.sucio = false;
  const notas = [];                             // lo que corriges a mano también enseña
  for (const c of S.plan.personajes) { const o = antes?.personajes.find(x => x.id === c.id); if (o && c.descripcion.trim() && o.descripcion !== c.descripcion) notas.push({tema: c.nombre, texto: `${c.nombre}: ${c.descripcion}`, origen: "correccion"}); }
  for (const l of S.plan.lugares) { const o = antes?.lugares.find(x => x.id === l.id); if (o && l.descripcion.trim() && o.descripcion !== l.descripcion) notas.push({tema: l.nombre, texto: `${l.nombre}: ${l.descripcion}`, origen: "correccion"}); }
  if (notas.length) ok(await sb.from("memoria").insert(notas));
  S.p.plan = structuredClone(S.plan);
}
async function pedir(fase) {
  await guardarPlan();
  ok(await sb.from("trabajos").insert({proyecto: S.p.id, fase}));
  await abrir(S.p.id); pintar(); scrollTo(0, 0);
}
async function responder(id, texto) {
  ok(await sb.from("preguntas").update({respuesta: texto}).eq("id", id));
  await abrir(S.p.id); pintar();
}
function achicar(f) {                           // 1 GB en total: cada imagen se guarda en un tamaño suficiente para dibujar
  return new Promise((si, no) => { const im = new Image(), u = URL.createObjectURL(f); im.onerror = () => no(new Error(`No se pudo abrir ${f.name}.`));
    im.onload = () => { const e = Math.min(1, 1920 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * e); c.height = Math.round(im.height * e); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? si(b) : no(new Error(`No se pudo leer ${f.name}.`)), "image/jpeg", .9); }; im.src = u; });
}
async function subir(archivos) {
  const l = [...archivos].filter(f => /^image\/(png|jpeg|webp)$/.test(f.type)); let n = 0;
  if (!l.length) return avisar("Elige imágenes PNG, JPG o WebP.");
  for (const f of l) {
    avisar(`Subiendo ${++n} de ${l.length}`);
    const b = await achicar(f), ruta = `ref/${S.yo.id}/${crypto.randomUUID()}.jpg`;
    ok(await sb.storage.from("medios").upload(ruta, b, {contentType: "image/jpeg"}));
    ok(await sb.from("referencias").insert({nombre: f.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 80) || "Imagen", tipo: S.nueva.tipo, ruta, bytes: b.size}));
  }
  await cargar(); pintar(); avisar("Listo. Ponle a cada imagen el nombre que usas en el capítulo.");
}
const voz = new Audio();
async function oir(k, i) {                       // las voces actuadas las sube tu computador; mientras tanto suena la muestra sencilla
  const ruta = `voces/${k}_${i === "ja" ? "ja" : "es"}.mp3`;
  if (!S.urls[ruta]) try { await firmar([ruta]); } catch {}
  voz.src = S.urls[ruta]?.u || (i === "ja" ? "" : `voz-${k}.mp3`);
  try { if (!voz.getAttribute("src")) throw 0; await voz.play(); } catch { avisar("Esta voz se está preparando en tu computador."); }
}
document.addEventListener("input", e => {
  const el = e.target, d = el.dataset;
  const marcar = () => { if (!S.sucio) { S.sucio = true; const b = $(".barra p"); if (b && !$("[data-hacer=guardar]")) b.insertAdjacentHTML("afterend", `<button class="b" data-hacer="guardar">Guardar cambios</button>`); } };
  if (d.p) {
    const r = d.p.split("."), c = r.pop(); let o = S.plan; for (const x of r) o = o[x];
    if (r.at(-1) === "doblaje") o = o || (S.plan.escenas[r[1]].tomas[r[3]].doblaje = {});
    if (c === "duracion") { const n = Math.round(+el.value); if (!(n >= 1 && n <= 15)) return; o[c] = n; } else o[c] = el.value || (["habla", "lugar"].includes(c) ? null : "");
    marcar();
    if (d.p === "idioma") pintar();
  } else if (d.sale) { const [i, j, id] = d.sale.split("."), x = S.plan.escenas[i].tomas[j]; x.personajes = el.checked ? [...x.personajes, id] : x.personajes.filter(y => y !== id); marcar(); }
  else if (d.auto) S.f.automatico = d.auto === "1";
  else if (el.id?.startsWith("f-")) S.f[el.id.slice(2)] = el.type === "checkbox" ? el.checked : el.value;
});
document.addEventListener("change", async e => {
  const el = e.target, d = el.dataset;
  try {
    if (el.id === "archivos") await subir(el.files);
    else if (d.ref) { if (!el.value.trim()) return pintar(); ok(await sb.from("referencias").update({[d.campo]: el.value.trim()}).eq("id", d.ref)); const r = S.refs.find(x => x.id === d.ref); r[d.campo] = el.value.trim(); if (d.campo === "tipo") pintar(); }
    else if ("automatico" in d) { ok(await sb.from("proyectos").update({automatico: el.checked}).eq("id", S.p.id)); S.p.automatico = el.checked; }
  } catch (x) { avisar(x.message); }
});
for (const t of ["dragover", "dragleave", "drop"]) document.addEventListener(t, e => { const z = e.target.closest?.("#soltar"); if (!z) return; e.preventDefault(); z.classList.toggle("encima", t === "dragover"); if (t === "drop") subir(e.dataTransfer.files).catch(x => avisar(x.message)); });
const BOTON = "[data-ir],[data-clase],[data-clase-ref],[data-abrir],[data-fase],[data-hacer],[data-ver],[data-rol],[data-quitar],[data-mover],[data-copiar],[data-anadir],[data-hoja],[data-responder],[data-reabrir],[data-votar],[data-oir],[data-mem],[data-borrar-mem],[data-borrar-ref],[data-borrar-inv]";
document.addEventListener("click", async e => {
  if (e.target.closest("#visor")) return $("#visor").close();
  const el = e.target.closest(BOTON);
  if (!el || el.disabled) return;
  const d = el.dataset, cambio = () => { S.sucio = true; pintar(); };
  try {
    if (d.ir) {
      if (S.sucio && !confirm("Hay cambios sin guardar en los planos. ¿Salir sin guardarlos?")) return;
      S.sucio = false;
      if (d.ir === "registro") { S.registro = !S.registro; return pintar(); }
      if (d.ir === "salir") { await sb.auth.signOut(); return; }
      S.p = null; S.trabajos = []; S.pag = d.ir;
      if (S.yo) await cargar();
      pintar(); scrollTo(0, 0);
    } else if (d.clase) { const {tipo, ...v} = TIPOS[d.clase][1]; Object.assign(S.f, v, {clase: d.clase}); pintar(); }
    else if (d.claseRef) { S.nueva.tipo = d.claseRef; pintar(); }
    else if (d.abrir) { await abrir(d.abrir); pintar(); scrollTo(0, 0); }
    else if (d.hoja) { S.hoja = d.hoja; pintar(); }
    else if (d.fase) { el.disabled = true; try { await pedir(d.fase); } finally { el.disabled = false; } }
    else if (d.hacer === "guardar") { await guardarPlan(); pintar(); }
    else if (d.hacer === "escena") { S.plan.escenas.push({id: nid(), titulo: `Escena ${S.plan.escenas.length + 1}`, lugar: null, tomas: []}); cambio(); }
    else if (d.hacer === "cancelar") { ok(await sb.from("trabajos").update({estado: "cancelado"}).eq("id", abierto().id)); await abrir(S.p.id); pintar(); }
    else if (d.ver) { $("#visor").innerHTML = `<img src="${esc(d.ver)}" alt="">`; $("#visor").showModal(); }
    else if (d.rol) { const [id, rol] = d.rol.split(":"); ok(await sb.from("perfiles").update({rol}).eq("id", id)); await cargar(); pintar(); }
    else if (d.quitar) { const [i, j] = d.quitar.split("."); S.plan.escenas[i].tomas.splice(j, 1); cambio(); }
    else if (d.copiar) { const [i, j] = d.copiar.split(".").map(Number), l = S.plan.escenas[i].tomas; l.splice(j + 1, 0, {...structuredClone(l[j]), id: nid()}); cambio(); }
    else if (d.mover) { const [i, j, m] = d.mover.split(".").map(Number), E = S.plan.escenas, l = E[i].tomas, k = j + m; const [x] = l.splice(j, 1); if (k < 0 && i > 0) E[i - 1].tomas.push(x); else if (k > l.length && i < E.length - 1) E[i + 1].tomas.unshift(x); else l.splice(Math.max(0, k), 0, x); cambio(); }
    else if (d.anadir) { S.plan.escenas[d.anadir].tomas.push({id: nid(), accion: "", encuadre: "medio", movimiento: "fija", duracion: 4, personajes: [], habla: null, dialogo: ""}); cambio(); }
    else if (d.responder) await responder(d.responder, d.texto);
    else if (d.reabrir) await responder(d.reabrir, null);
    else if (d.votar) { const [toma, v] = d.votar.split(":"); const nota = v === "-1" ? prompt("¿Qué está mal en este plano? Así aprende para el próximo.") : ""; if (nota === null) return; ok(await sb.from("opiniones").insert({proyecto: S.p.id, toma, voto: +v, nota: nota.slice(0, 1000)})); await abrir(S.p.id); pintar(); }
    else if (d.oir) await oir(...d.oir.split(":"));
    else if (d.mem) { const [id, a] = d.mem.split(":"); ok(await sb.from("memoria").update({activa: a === "1"}).eq("id", id)); await cargar(); pintar(); }
    else if (d.borrarMem) { ok(await sb.from("memoria").delete().eq("id", d.borrarMem)); await cargar(); pintar(); }
    else if (d.borrarInv) { ok(await sb.from("investigaciones").delete().eq("id", d.borrarInv)); await cargar(); pintar(); }
    else if (d.borrarRef) { const r = S.refs.find(x => x.id === d.borrarRef); if (!confirm(`¿Eliminar la imagen "${r.nombre}"?`)) return; ok(await sb.storage.from("medios").remove([r.ruta])); ok(await sb.from("referencias").delete().eq("id", r.id)); await cargar(); pintar(); }
  } catch (x) { avisar(x.message); }
});
document.addEventListener("submit", async e => {
  e.preventDefault();
  const f0 = e.target, b = f0.querySelector("button.si"); b.disabled = true;
  try {
    if (f0.id === "entrar") {
      const c = {email: $("#correo").value.trim(), password: $("#clave").value};
      if (S.registro) { const r = ok(await sb.auth.signUp({...c, options: {emailRedirectTo: location.origin + location.pathname}})); if (!r.session) avisar("Cuenta creada. Confirma el correo que te enviamos y luego entra."), S.registro = false, pintar(); }
      else ok(await sb.auth.signInWithPassword(c));
    } else if (f0.dataset.pregunta) await responder(f0.dataset.pregunta, f0.querySelector("input").value.trim());
    else if (f0.id === "f-investigar") { ok(await sb.from("investigaciones").insert({tema: $("#tema").value.trim()})); await cargar(); pintar(); }
    else if (f0.id === "f-memoria") { ok(await sb.from("memoria").insert({texto: $("#regla").value.trim()})); await cargar(); pintar(); }
    else {
      const f = S.f, dis = f.clase === "diseno";
      const datos = {tipo: dis ? "diseno" : "video", titulo: f.titulo.trim(), idea: f.idea.trim(), estilo: f.estilo, formato: f.formato};
      if (!dis) Object.assign(datos, {minutos: +f.minutos, voz: f.voz, musica: f.musica, automatico: f.automatico});
      const p = ok(await sb.from("proyectos").insert(datos).select("id").single());
      await abrir(p.id); await pedir(dis ? "todo" : "guion");
      f.titulo = f.idea = "";
    }
  } catch (x) { avisar(x.message); } finally { b.disabled = false; }
});
addEventListener("beforeunload", e => { if (S.sucio) e.preventDefault(); });
sb.auth.onAuthStateChange((ev, s) => setTimeout(async () => {
  if (S.yo?.id === s?.user?.id && ev !== "INITIAL_SESSION") return;
  S.yo = s?.user ?? null; S.p = null; S.rol = null;
  try { if (S.yo) await cargar(); } catch (x) { avisar(x.message); }
  pintar();
}));
