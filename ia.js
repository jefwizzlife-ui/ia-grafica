"use strict";
// La clave publicable es pública por diseño: los permisos los pone la base de datos.
const sb = supabase.createClient("https://ijgosbhgeaiimqvjavdm.supabase.co", "sb_publishable_jlSVeCht7nZsy35MAHk5yw_W2n6chMN");
const DRIVE = "https://drive.google.com/drive/folders/1FknAq6Ge_aWEa55XZc6U7-y2xFxh00yD";
const {ESTILOS, FORMATOS} = Marco;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ENCUADRES = {general:"Plano general",entero:"Plano entero",medio:"Plano medio",primer:"Primer plano",detalle:"Plano detalle",hombro:"Sobre el hombro",picado:"Picado (desde arriba)",contrapicado:"Contrapicado (desde abajo)"};
const MOVIMIENTOS = {fija:"Cámara fija",acercar:"Acercamiento",alejar:"Alejamiento",derecha:"Paneo a la derecha",izquierda:"Paneo a la izquierda",arriba:"Inclinación arriba",abajo:"Inclinación abajo",seguimiento:"Seguimiento",mano:"Cámara en mano"};
const VOCES = {"Niñez": {"nina": "Niña", "nina_timida": "Niña tímida", "nino": "Niño", "nino_travieso": "Niño travieso"}, "Jóvenes": {"chica_dulce": "Chica dulce", "chica_firme": "Chica segura", "chica_serena": "Chica serena", "chica_orgullosa": "Chica orgullosa", "chica_energica": "Chica enérgica", "chica_misteriosa": "Chica misteriosa", "chico_heroe": "Chico protagonista", "chico_frio": "Chico frío", "chico_burlon": "Chico burlón", "chico_timido": "Chico tímido", "chico_energico": "Chico impulsivo"}, "Adultos": {"hombre_fuerte": "Hombre fuerte", "hombre_grunon": "Hombre gruñón", "hombre_elegante": "Hombre elegante", "hombre_calmado": "Hombre tranquilo", "hombre_comico": "Hombre cómico", "mujer_madura": "Mujer madura", "mujer_guerrera": "Mujer guerrera", "mujer_enigmatica": "Mujer enigmática", "narrador": "Narrador", "narradora": "Narradora"}, "Mayores": {"anciano_sabio": "Anciano sabio", "anciano_severo": "Anciano severo", "abuelo_tierno": "Abuelo tierno", "anciana": "Anciana", "bruja": "Bruja"}, "Criaturas": {"villano": "Villano", "general_oscuro": "General oscuro", "demonio": "Demonio", "espiritu": "Espíritu", "hada": "Hada", "voz_maquina": "Voz de la pared"}};
const IDIOMAS = {"es": "Español latino", "ja": "Japonés", "en": "Inglés", "pt": "Portugués", "fr": "Francés", "it": "Italiano", "de": "Alemán", "ko": "Coreano", "zh": "Chino", "ru": "Ruso"};
const ANTES = {ef_dora:"chica_firme",em_alex:"chico_heroe",em_santa:"hombre_fuerte"};
const vozDe = v => ANTES[v] || v;
const S = {yo:null, rol:null, pag:"proyectos", hoja:"historia", voces:[], hechas:{}, proyectos:[], cuentas:[], refs:[], memoria:[], investigaciones:[], motor:null, p:null, trabajos:[], archivos:[], preguntas:[], opiniones:[], urls:{}, plan:null, sucio:false, registro:false};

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
const opVoz = v => (S.voces.some(x => x.estado === "lista") ? `<optgroup label="Mis voces">${op(Object.fromEntries(S.voces.filter(x => x.estado === "lista").map(x => [x.clave, x.nombre])), v)}</optgroup>` : "") + Object.entries(VOCES).map(([g, l]) => `<optgroup label="${esc(g)}">${op(l, vozDe(v))}</optgroup>`).join("");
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
  const [perfil, proyectos, motores, refs, memoria, inv, voces, portadas] = await Promise.all([
    de("perfiles", "rol").eq("id", S.yo.id).maybeSingle().then(ok),
    de("proyectos", "id,titulo,tipo,estilo,minutos,automatico,creado,trabajos(estado,progreso,fase,id),preguntas(respuesta)").order("creado", {ascending: false}).limit(100).then(ok),
    de("motores").order("latido", {ascending: false}).limit(1).then(ok),
    de("referencias").eq("dueno", S.yo.id).order("creado", {ascending: false}).limit(500).then(ok),
    de("memoria").eq("dueno", S.yo.id).order("id", {ascending: false}).limit(300).then(ok),
    de("investigaciones").eq("dueno", S.yo.id).order("id", {ascending: false}).limit(60).then(ok),
    de("voces").eq("dueno", S.yo.id).neq("estado", "borrar").order("creado").then(r => r.data || []),
    de("archivos", "proyecto,ruta").eq("tipo", "cuadro").eq("orden", 1).limit(200).then(r => r.data || [])]);
  Object.assign(S, {rol: perfil?.rol ?? "pendiente", proyectos, motor: motores[0] ?? null, refs, memoria, investigaciones: inv, voces});
  await firmar([...refs, ...portadas].map(r => r.ruta));
  for (const p of proyectos) p.portada = S.urls[portadas.find(x => x.proyecto === p.id)?.ruta]?.u;
  if (S.rol === "admin") S.cuentas = ok(await de("perfiles", "id,correo,rol,creado").neq("id", S.yo.id).order("creado"));
}
async function abrir(id, forzar) {
  const de = (t, c = "*") => sb.from(t).select(c);
  const [p, trabajos, archivos, preguntas, opiniones] = await Promise.all([
    de("proyectos").eq("id", id).single().then(ok), de("trabajos").eq("proyecto", id).order("id", {ascending: false}).then(ok),
    de("archivos", "tipo,ruta,orden,creado").eq("proyecto", id).order("orden").then(ok), de("preguntas").eq("proyecto", id).order("id").then(ok),
    de("opiniones", "toma,voto").eq("proyecto", id).order("id").then(ok)]);
  if (S.p?.id !== id) { S.sucio = false; S.pag = S.hoja = p.tipo === "diseno" ? "diseno" : preguntas.some(q => q.respuesta == null) ? "historia" : p.enlace ? "pelicula" : "storyboard"; }
  Object.assign(S, {p, trabajos, archivos, preguntas, opiniones});
  if (!S.sucio || forzar) S.plan = p.plan ? structuredClone(p.plan) : null;
  await firmar(archivos.map(a => a.ruta));
}
const url = nombre => S.urls[`${S.p.id}/${nombre}`]?.u;
const escribiendo = () => document.activeElement?.matches("textarea,input,select");
setInterval(async () => {
  if (!S.yo || document.hidden) return;
  try {
    if (S.p && !(S.pag in Marco.GENERAL)) {
      if (!abierto() && porResponder().length) return;
      const foto = () => JSON.stringify([S.trabajos, S.archivos.length, S.preguntas.length, S.p.enlace]), antes = foto();
      await abrir(S.p.id);
      S.motor = ok(await sb.from("motores").select("*").order("latido", {ascending: false}).limit(1))[0] ?? null;
      if (foto() !== antes && !escribiendo()) pintar();
    } else if (S.rol && ["proyectos", "voces", "investigar"].includes(S.pag) && !escribiendo()) { const foto = () => JSON.stringify([S.proyectos, S.voces, S.investigaciones]), antes = foto(); await cargar(); if (foto() !== antes && !escribiendo()) pintar(); }
  } catch {}
}, 7000);

// ---------- páginas ----------
function lado() {
  if (!S.yo || S.rol === "pendiente") return Marco.cerrar();
  const vivo = S.motor && (hace(S.motor.latido) < 120 || S.trabajos.some(t => t.estado === "activo" && hace(t.latido) < 180));
  const nQ = S.proyectos.reduce((a, p) => a + (p.preguntas || []).filter(q => q.respuesta == null).length, 0);
  if ($("#app").classList.contains("sola")) Marco.abrir();
  Marco.menu(`<div class="motorestado ${vivo ? "si" : ""}"><i></i><span>${vivo ? "Tu computador está conectado" : "Tu computador está apagado. Los pedidos empiezan cuando lo enciendas."}</span></div><button class="ir" data-hacer="salir">Salir</button>`, {proyectos: nQ, historia: S.p ? porResponder().length : 0, ajustes: S.cuentas.filter(c => c.rol === "pendiente").length});
}
const estadoDe = p => { const t = [...p.trabajos].sort((a, b) => b.id - a.id)[0], q = (p.preguntas || []).filter(x => x.respuesta == null).length;
  if (q) return `${q} ${q === 1 ? "pregunta" : "preguntas"} por responder`;
  return !t ? "" : t.estado === "activo" ? `Trabajando, ${t.progreso} %` : {cola: "En espera", error: "Con error", cancelado: "Cancelado", listo: {guion: "Guion por revisar", imagenes: "Imágenes por revisar"}[t.fase] || "Terminado"}[t.estado]; };
const cuentas = () => `${S.cuentas.length ? `<div class="panel">${S.cuentas.map(c => `<div class="cuenta"><span>${esc(c.correo)}</span><button class="b ${c.rol === "pendiente" ? "si" : ""}" data-rol="${c.id}:${c.rol === "pendiente" ? "usuario" : "pendiente"}">${c.rol === "pendiente" ? "Activar" : "Desactivar"}</button></div>`).join("")}</div>` : `<div class="vacio"><p>Solo existe tu cuenta.</p></div>`}`;
const PAG = {
  entrar: () => `<form class="entrar panel" id="entrar"><h1>${S.registro ? "Crea tu cuenta" : "Entra a IA GRAFICA"}</h1>
    <label class="c">Correo<input id="correo" type="email" autocomplete="email" required></label>
    <label class="c">Contraseña<input id="clave" type="password" minlength="8" autocomplete="${S.registro ? "new-password" : "current-password"}" required></label>
    <button class="b si">${S.registro ? "Crear cuenta" : "Entrar"}</button>
    <button type="button" class="b liso" data-ir="registro">${S.registro ? "Ya tengo cuenta" : "Crear una cuenta"}</button></form>`,
  pendiente: () => `<div class="vacio"><h2>Tu cuenta espera aprobación</h2><p>La persona que administra IA GRAFICA debe activarla antes de que puedas crear.</p></div>`,
  ajustes: () => `<div class="cabecera"><div><h1>Ajustes</h1><p>Tu cuenta es ${esc(S.yo.email)}. Quién dibuja, quién anima y la seguridad se cambian en tu computador.</p></div></div><div class="ajustes"><div class="panel pila"><h2>Tu computador</h2><p class="suave">${S.motor ? `${esc(S.motor.tarjeta || "")}. ${hace(S.motor.latido) < 120 ? "Conectado ahora." : `Última conexión: ${new Date(S.motor.latido).toLocaleString("es-CO", {dateStyle: "medium", timeStyle: "short"})}.`}` : "Todavía no se ha conectado. Abre IA GRAFICA en tu computador y entra con esta cuenta en Ajustes."}</p><div><a class="b" href="${DRIVE}" target="_blank" rel="noopener">Películas en Drive</a></div></div>${S.rol === "admin" ? `<div class="panel pila"><h2>Cuentas</h2><p class="suave">Quien se registra queda en espera hasta que lo actives.</p>${cuentas()}</div>` : ""}</div>`,
  proyecto() {
    const p = S.p, t = abierto(), ult = S.trabajos[0], dis = url("diseno.jpg"), hay = S.archivos.some(a => a.tipo === "cuadro"), faltan = porResponder().length;
    const estado = t ? `<div class="panel pila" style="margin-bottom:22px"><div class="fila entre"><b>${esc(t.estado === "cola" ? "En espera de tu computador" : t.mensaje || "Empezando")}</b><button class="b liso" data-hacer="cancelar">Cancelar</button></div><div class="avance"><span style="width:${t.progreso}%"></span></div></div>`
      : ult?.estado === "error" ? `<div class="panel" style="margin-bottom:22px;border-color:var(--mal)"><b>No se pudo terminar.</b> ${esc(ult.mensaje)}</div>` : ult?.estado === "listo" && /fallaron/.test(ult.mensaje) ? `<div class="panel" style="margin-bottom:22px">${esc(ult.mensaje)}</div>` : "";
    const total = tomas().reduce((a, x) => a + x.duracion, 0), DE = {historia: [p.titulo, "El capítulo que escribiste y lo que IA GRAFICA necesita saber para dibujarlo bien."], personajes: ["Personajes", "Cómo se ve y cómo habla cada uno. Con esa descripción se dibujan siempre iguales."], lugares: ["Lugares", "El decorado de cada escena. También se usa como referencia para que no cambie entre tomas."],
      storyboard: ["Storyboard", `${tomas().length} tomas, unos ${tiempo(total)} minutos. Elige una para editarla.`], pelicula: ["Película", p.enlace ? "La copia terminada." : "Aparece aquí cuando esté montada."], diseno: ["Diseño", "Afiches, publicaciones y banners."]}[S.hoja];
    const cab = `<div class="cabecera"><div><h1>${esc(DE[0])}</h1><p>${esc(DE[1])}</p></div>${p.tipo === "video" ? `<label class="linea"><input type="checkbox" data-automatico${p.automatico ? " checked" : ""}>Que siga sola cuando no tenga dudas</label>${S.hoja === "storyboard" && !t ? `<button class="b" data-hacer="escena">Agregar escena</button>` : ""}` : ""}</div>`;
    if (S.hoja === "diseno") return cab + estado + (p.tipo === "diseno" ? (dis ? `<div class="lienzo"><img src="${esc(dis)}" alt="Diseño terminado"></div>` : `<div class="vacio"><p>El diseño aparecerá aquí cuando tu computador lo termine.</p></div>`) + (t ? "" : `<div class="barra"><button class="b" data-fase="todo">Crear otra versión</button></div>`) : `<div class="vacio"><h2>Afiches y piezas para redes</h2><p>Crea una pieza nueva con el tipo «Diseño gráfico». Las de este proyecto se editan en tu computador, en esta misma sección.</p><button class="b si" data-m="ir:crear">Crear una pieza</button></div>`);
    if (p.tipo === "diseno") return cab + estado + `<div class="vacio"><p>Este proyecto es una pieza gráfica. Está en Diseño.</p><button class="b" data-m="ir:diseno">Ver el diseño</button></div>`;
    return `${cab}${estado}${HOJA[S.hoja](t)}
    ${t ? "" : `<div class="barra"><p>${!S.plan ? "El guion no llegó a escribirse." : faltan ? "Responde las preguntas para que el resultado sea el que imaginas. También puedes seguir sin responder." : !hay ? "Corrige lo que quieras y luego dibuja. Es más rápido cambiar el texto que repetir imágenes." : "Al volver a dibujar o filmar solo se rehace lo que cambiaste."}</p>
      ${S.sucio ? `<button class="b" data-hacer="guardar">Guardar cambios</button>` : ""}${!S.plan ? `<button class="b si" data-fase="guion">Intentar de nuevo</button>` : `<button class="b ${hay ? "" : "si"}" data-fase="imagenes">${hay ? "Actualizar imágenes" : "Aprobar planos y dibujar"}</button><button class="b ${hay ? "si" : ""}" data-fase="pelicula">${p.enlace ? "Actualizar película" : hay ? "Aprobar imágenes y filmar" : "Filmar sin revisar imágenes"}</button>`}</div>`}`;
  },
};
const foto = (id, vacio, nombre, tipo) => { const r = S.refs.find(x => x.tipo === tipo && x.nombre.trim().toLowerCase() === (nombre || "").trim().toLowerCase()), u = url(id + ".jpg") || (r && S.urls[r.ruta]?.u); return u ? `<button class="cuadro" data-ver="${esc(u)}" aria-label="Ver en grande"><img src="${esc(u)}" alt="" loading="lazy"></button>` : `<div class="cuadro">${vacio}</div>`; };
function inspector(t) {
  const i = S.plan.escenas.findIndex(e => e.tomas.some(x => x.id === S.toma)), j = i < 0 ? -1 : S.plan.escenas[i].tomas.findIndex(x => x.id === S.toma);
  if (i < 0) return `<aside class="inspector"><div class="int"><h2>Toma</h2><p class="suave">Elige una toma para editarla.</p></div></aside>`;
  const x = S.plan.escenas[i].tomas[j], r = `escenas.${i}.tomas.${j}`, des = t ? " disabled" : "", voto = S.opiniones.filter(o => o.toma === x.id).at(-1)?.voto, u = url(x.id + ".jpg"), nombres = Object.fromEntries(S.plan.personajes.map(c => [c.id, c.nombre || "Sin nombre"]));
  return `<aside class="inspector" aria-label="Toma elegida">${u ? `<button class="cuadro f" data-ver="${esc(u)}" aria-label="Ver en grande"><img src="${esc(u)}" alt=""></button>` : `<div class="cuadro f">Sin dibujar</div>`}<div class="int">
    <label class="c">Qué pasa<textarea data-p="${r}.accion" placeholder="Una sola acción que se pueda ver"${des}>${esc(x.accion)}</textarea></label>
    <div class="dos"><label class="c">Encuadre<select data-p="${r}.encuadre"${des}>${op(ENCUADRES, x.encuadre)}</select></label><label class="c">Cámara<select data-p="${r}.movimiento"${des}>${op(MOVIMIENTOS, x.movimiento)}</select></label></div>
    <label class="c">Duración, en segundos (1 a 15)<input type="number" min="1" max="15" data-p="${r}.duracion" value="${x.duracion}"${des}></label>
    ${S.plan.personajes.length ? `<div class="pila" style="gap:7px"><span class="chico suave">Personajes en cuadro</span><div class="marcas">${S.plan.personajes.map(c => `<label><input type="checkbox" data-sale="${i}.${j}.${c.id}"${x.personajes.includes(c.id) ? " checked" : ""}${des}>${esc(c.nombre || "Sin nombre")}</label>`).join("")}</div></div>` : ""}
    <label class="c">Diálogo<textarea data-p="${r}.dialogo"${des}>${esc(x.dialogo)}</textarea></label>${x.dialogo.trim() ? [...new Set(["ja", S.plan.idioma || "es"])].filter(k => k !== "es").map(k => `<label class="c">Diálogo en ${IDIOMAS[k].toLowerCase()}<textarea data-p="${r}.doblaje.${k}" lang="${k}"${des}>${esc(x.doblaje?.[k])}</textarea></label>`).join("") : ""}
    <label class="c">Quién habla<select data-p="${r}.habla"${des}>${op(nombres, x.habla, "Narrador")}</select></label>
    ${u ? `<div class="fila entre"><span class="chico suave">¿Cómo quedó el dibujo?</span><span class="fila" style="gap:6px"><button class="b ${voto === 1 ? "si" : ""}" data-votar="${x.id}:1">Está bien</button><button class="b ${voto === -1 ? "si" : ""}" data-votar="${x.id}:-1">Tiene un error</button></span></div>` : ""}
    ${t ? "" : `<div class="fila entre"><div><button class="b liso" data-mover="${i}.${j}.-1">Antes</button><button class="b liso" data-mover="${i}.${j}.1">Después</button><button class="b liso" data-copiar="${i}.${j}">Duplicar</button></div><button class="b liso" data-quitar="${i}.${j}">Quitar toma</button></div>`}</div></aside>`;
}
const HOJA = {
  historia: () => `<details class="panel" style="margin-bottom:18px"><summary style="cursor:pointer;font-weight:600">El capítulo que escribiste</summary><p class="nota" style="margin-top:12px">${esc(S.p.idea)}</p></details><h2 style="margin-bottom:14px">Preguntas</h2>` + (S.preguntas.length ? S.preguntas.map(q => `<form class="panel pregunta" data-pregunta="${q.id}"><h3>${esc(q.pregunta)}</h3>${q.respuesta != null ? `<p class="suave">${esc(q.respuesta || "Decidió la IA")}</p>${q.aplicada ? "" : `<div><button type="button" class="b liso" data-reabrir="${q.id}">Cambiar respuesta</button></div>`}` : `${(q.opciones || []).length ? `<div class="tipos">${q.opciones.map(o => `<button type="button" data-responder="${q.id}" data-texto="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : ""}<div class="fila"><input aria-label="Tu respuesta" maxlength="4000" style="flex:1 1 260px;width:auto" required><button class="b si">Responder</button><button type="button" class="b liso" data-responder="${q.id}" data-texto="">Decide tú</button></div>`}</form>`).join("") : `<div class="vacio"><p>${S.plan ? "No tiene dudas sobre este capítulo." : "Cuando termine de leer el capítulo, aquí aparecerán sus preguntas."}</p></div>`),
  personajes(t) {
    if (!S.plan) return "";
    const des = t ? " disabled" : "", p = S.p;
    return `${p.voz ? `<label class="c" style="max-width:320px;margin-bottom:8px">Idioma de las voces<select data-p="idioma"${des}>${op(IDIOMAS, S.plan.idioma || "es")}</select></label>` : ""}<div class="seccion"><span></span><button class="b" data-m="ir:imagenes">Subir diseños</button></div><div class="reparto">${S.plan.personajes.map((c, i) => `<article class="${c.descripcion.trim() ? "" : "falta"}">${foto(c.id, "Sin dibujar", c.nombre, "personaje")}<div class="datos"><label class="c">Nombre<input data-p="personajes.${i}.nombre" value="${esc(c.nombre)}"${des}></label><label class="c">Cómo es<textarea data-p="personajes.${i}.descripcion" placeholder="Edad, rostro, piel, pelo y ropa con colores"${des}>${esc(c.descripcion)}</textarea></label>${p.voz ? `<label class="c">Voz<span class="fila" style="gap:6px;flex-wrap:nowrap"><select data-p="personajes.${i}.voz"${des}>${opVoz(c.voz)}</select><button type="button" class="ic" data-oir="${esc(vozDe(c.voz))}:${S.plan.idioma || "es"}" aria-label="Escuchar la voz">▶</button></span></label>` : ""}</div></article>`).join("") || `<p class="suave">No hay personajes en el guion.</p>`}</div>`;
  },
  lugares(t) {
    if (!S.plan) return "";
    const des = t ? " disabled" : "";
    return `<div class="seccion"><span></span><button class="b" data-m="ir:imagenes">Subir diseños</button></div><div class="reparto">${S.plan.lugares.map((l, i) => `<article>${foto(l.id, "Sin dibujar", l.nombre, "lugar")}<div class="datos"><label class="c">Nombre<input data-p="lugares.${i}.nombre" value="${esc(l.nombre)}"${des}></label><label class="c">Cómo es<textarea data-p="lugares.${i}.descripcion"${des}>${esc(l.descripcion)}</textarea></label></div></article>`).join("") || `<p class="suave">No hay lugares en el guion.</p>`}</div>`;
  },
  storyboard(t) {
    if (!S.plan) return "";
    const des = t ? " disabled" : "", lug = Object.fromEntries(S.plan.lugares.map(l => [l.id, l.nombre])); let n = 0;
    if (!tomas().some(x => x.id === S.toma)) S.toma = null;
    return `<div class="tablero"><div>${S.plan.escenas.map((e, i) => `<section class="escena"><div class="fila"><input class="nom" data-p="escenas.${i}.titulo" value="${esc(e.titulo)}" aria-label="Título de la escena" placeholder="Escena sin título"${des}><select data-p="escenas.${i}.lugar" aria-label="Lugar"${des}>${op(lug, e.lugar, "Sin lugar")}</select></div>
      <div class="tomas">${e.tomas.map(x => { n++; const u = url(x.id + ".jpg"); return `<article class="toma"><button class="cuadro f" data-toma="${x.id}" aria-pressed="${S.toma === x.id}" aria-label="Editar toma ${n}">${u ? `<img src="${esc(u)}" alt="" loading="lazy">` : "Sin dibujar"}</button><div class="pie"><b>${n}. ${esc(ENCUADRES[x.encuadre])}</b><span class="suave">${x.duracion} s${u ? ", dibujada" : ""}</span></div><p>${esc(x.accion || "Sin descripción")}</p></article>`; }).join("")}
      ${t ? "" : `<button class="mas" data-anadir="${i}">Agregar toma</button>`}</div></section>`).join("")}</div>${inspector(t)}</div>`;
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
  v.innerHTML = !S.yo ? PAG.entrar() : S.rol === "pendiente" ? PAG.pendiente() : S.p && !(S.pag in Marco.GENERAL) ? PAG.proyecto() : (PAG[S.pag] || Marco.VISTA[S.pag] || Marco.VISTA.proyectos)();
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
async function subir(archivos, tipo) {
  const l = [...archivos].filter(f => /^image\/(png|jpeg|webp)$/.test(f.type)); let n = 0;
  if (!l.length) return avisar("Elige imágenes PNG, JPG o WebP.");
  for (const f of l) {
    avisar(`Subiendo ${++n} de ${l.length}`);
    const b = await achicar(f), ruta = `ref/${S.yo.id}/${crypto.randomUUID()}.jpg`;
    ok(await sb.storage.from("medios").upload(ruta, b, {contentType: "image/jpeg"}));
    ok(await sb.from("referencias").insert({nombre: f.name.replace(/\.\w+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 80) || "Imagen", tipo, ruta, bytes: b.size}));
  }
  await cargar(); pintar(); avisar("Listo. Ponle a cada imagen el nombre que usas en el capítulo.");
}
const voz = new Audio();
async function oir(k, i) {
  const ruta = `voces/${k}_${i === "ja" ? "ja" : "es"}.mp3`;
  if (!S.urls[ruta]) try { await firmar([ruta]); } catch {}
  voz.src = S.urls[ruta]?.u || (i === "ja" || k.startsWith("mia_") ? "" : `voz-${k}.mp3`);
  try { if (!voz.getAttribute("src")) throw 0; await voz.play(); } catch { avisar("Esta voz se está preparando en tu computador."); }
}
async function irA(k) {
  if (S.sucio && k in Marco.GENERAL && !confirm("Hay cambios sin guardar en los planos. ¿Salir sin guardarlos?")) return;
  if (k in Marco.GENERAL) { S.pag = k; if (S.sucio) { S.sucio = false; S.plan = S.p?.plan ? structuredClone(S.p.plan) : null; } pintar(); scrollTo(0, 0); await cargar(); if (S.pag === k && !escribiendo()) pintar(); return; }
  if (!S.p) return avisar("Abre un proyecto primero.");
  S.pag = S.hoja = k; pintar(); scrollTo(0, 0);
}
const nuevaVoz = async d => { ok(await sb.from("voces").insert(d)); await cargar(); pintar(); avisar("Pedido enviado. Tu computador crea la voz y aparece en Mis voces."); };
Marco.iniciar({
  avisar, pintar: () => pintar(), ir: irA, oir,
  datos: () => ({pag: S.pag, proyecto: S.p?.titulo || "", nube: true, refs: S.refs.map(r => ({...r, url: S.urls[r.ruta]?.u})), memoria: S.memoria, investigaciones: S.investigaciones,
    proyectos: S.proyectos.map(p => ({id: p.id, titulo: p.titulo, portada: p.portada, detalle: `${ESTILOS[p.estilo]}${p.tipo === "video" ? `, ${+p.minutos} min` : ", diseño"}`, estado: estadoDe(p)})),
    voces: {grupos: Object.fromEntries(Object.entries(VOCES).flatMap(([g, l]) => Object.entries(l).map(([k, t]) => [k, [g, t]]))), propias: Object.fromEntries(S.voces.map(v => [v.clave || v.id, {nombre: v.nombre, origen: v.origen, estado: v.estado === "lista" ? "" : v.estado, mensaje: v.mensaje, altura: v.altura, velocidad: v.velocidad, consejos: v.detalle?.consejos}])), nota: "La crea tu computador. Si está apagado, queda en espera."}}),
  async abrir(id) { await abrir(id); pintar(); scrollTo(0, 0); },
  async crear(f) {
    const p = ok(await sb.from("proyectos").insert({titulo: f.titulo.trim(), idea: f.idea.trim(), tipo: f.tipo, estilo: f.estilo, formato: f.formato, minutos: f.tipo === "diseno" ? 1 : f.minutos, voz: f.voz, musica: f.musica, automatico: f.automatico}).select("id").single());
    ok(await sb.from("trabajos").insert({proyecto: p.id, fase: f.tipo === "diseno" ? "todo" : "guion"}));
    await abrir(p.id); pintar(); scrollTo(0, 0);
  },
  subirImagenes: subir,
  async cambiarRef(id, c, v) { ok(await sb.from("referencias").update({[c]: v}).eq("id", id)); S.refs.find(x => x.id === id)[c] = v; if (c === "tipo") pintar(); },
  async borrarRef(id) { const r = S.refs.find(x => x.id === id); await sb.storage.from("medios").remove([r.ruta]); ok(await sb.from("referencias").delete().eq("id", id)); await cargar(); pintar(); },
  async investigar(t) { ok(await sb.from("investigaciones").insert({tema: t})); await cargar(); pintar(); }, async borrarInv(id) { ok(await sb.from("investigaciones").delete().eq("id", id)); await cargar(); pintar(); },
  async regla(t) { ok(await sb.from("memoria").insert({texto: t, origen: "manual"})); await cargar(); pintar(); }, async mem(id, v) { ok(await sb.from("memoria").update({activa: v}).eq("id", id)); await cargar(); pintar(); }, async borrarMem(id) { ok(await sb.from("memoria").delete().eq("id", id)); await cargar(); pintar(); },
  vozNueva: d => nuevaVoz({nombre: d.nombre.trim(), origen: "descripcion", detalle: {genero: d.genero, edad: d.edad, tono: d.tono, ritmo: d.ritmo, caracter: d.caracter, detalle: d.detalle}}),
  async vozAudio(f, d) { const ruta = `ref/${S.yo.id}/voz-${crypto.randomUUID()}.${(f.name.split(".").pop() || "webm").toLowerCase().replace(/[^a-z0-9]/g, "")}`; avisar("Subiendo el audio"); ok(await sb.storage.from("medios").upload(ruta, f, {contentType: f.type || "audio/webm"})); await nuevaVoz({nombre: d.nombre.trim(), origen: "audio", ruta, detalle: {texto: d.texto, permiso: d.permiso}}); },
  async vozCambiar(k, d) { ok(await sb.from("voces").update(d).eq("clave", k)); const v = S.voces.find(x => x.clave === k); if (v) Object.assign(v, d); },
  async vozQuitar(k) { const v = S.voces.find(x => (x.clave || x.id) === k); ok(v.clave ? await sb.from("voces").update({estado: "borrar"}).eq("id", v.id) : await sb.from("voces").delete().eq("id", v.id)); await cargar(); pintar(); },
  async chatLeer(n) { const l = ok(await sb.from("mensajes").select("*").eq("dueno", S.yo.id).gt("n", n).order("n", {ascending: false}).limit(80)).reverse(), u = l.at(-1) || S.ultimoMensaje; S.ultimoMensaje = u; return {mensajes: l, pensando: !!u && u.autor === "tu" && hace(u.creado) < 86400}; },
  async chatEnviar(id, t) { ok(await sb.from("mensajes").insert({id, autor: "tu", texto: t, proyecto: S.p?.id || null})); },
  espera: () => S.motor && hace(S.motor.latido) < 180 ? "Pensando" : "Te respondo cuando tu computador esté encendido",
  cambio: async () => { if (S.p && !S.sucio && !escribiendo()) { await abrir(S.p.id); if (!(S.pag in Marco.GENERAL)) pintar(); } },
});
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
});
document.addEventListener("change", async e => {
  const el = e.target, d = el.dataset;
  try {
    if ("automatico" in d) { ok(await sb.from("proyectos").update({automatico: el.checked}).eq("id", S.p.id)); S.p.automatico = el.checked; }
  } catch (x) { avisar(x.message); }
});
const BOTON = "[data-ir],[data-fase],[data-hacer],[data-ver],[data-rol],[data-quitar],[data-mover],[data-copiar],[data-anadir],[data-toma],[data-responder],[data-reabrir],[data-votar],[data-oir]";
document.addEventListener("click", async e => {
  if (e.target.closest("#visor")) return $("#visor").close();
  const el = e.target.closest(BOTON);
  if (!el || el.disabled) return;
  const d = el.dataset, cambio = () => { S.sucio = true; pintar(); };
  try {
    if (d.ir === "registro") { S.registro = !S.registro; return pintar(); }
    else if (d.hacer === "salir") { if (S.sucio && !confirm("Hay cambios sin guardar en los planos. ¿Salir sin guardarlos?")) return; S.sucio = false; Marco.olvidarChat(); await sb.auth.signOut(); }
    else if (d.toma) { S.toma = d.toma; pintar(); }
    else if (d.fase) { el.disabled = true; try { await pedir(d.fase); } finally { el.disabled = false; } }
    else if (d.hacer === "guardar") { await guardarPlan(); pintar(); }
    else if (d.hacer === "escena") { S.plan.escenas.push({id: nid(), titulo: `Escena ${S.plan.escenas.length + 1}`, lugar: null, tomas: []}); cambio(); }
    else if (d.hacer === "cancelar") { ok(await sb.from("trabajos").update({estado: "cancelado"}).eq("id", abierto().id)); await abrir(S.p.id); pintar(); }
    else if (d.ver) { $("#visor").innerHTML = `<img src="${esc(d.ver)}" alt="">`; $("#visor").showModal(); }
    else if (d.rol) { const [id, rol] = d.rol.split(":"); ok(await sb.from("perfiles").update({rol}).eq("id", id)); await cargar(); pintar(); }
    else if (d.quitar) { const [i, j] = d.quitar.split("."); S.plan.escenas[i].tomas.splice(j, 1); cambio(); }
    else if (d.copiar) { const [i, j] = d.copiar.split(".").map(Number), l = S.plan.escenas[i].tomas; l.splice(j + 1, 0, {...structuredClone(l[j]), id: nid()}); cambio(); }
    else if (d.mover) { const [i, j, m] = d.mover.split(".").map(Number), E = S.plan.escenas, l = E[i].tomas, k = j + m; const [x] = l.splice(j, 1); if (k < 0 && i > 0) E[i - 1].tomas.push(x); else if (k > l.length && i < E.length - 1) E[i + 1].tomas.unshift(x); else l.splice(Math.max(0, k), 0, x); cambio(); }
    else if (d.anadir) { S.toma = nid(); S.plan.escenas[d.anadir].tomas.push({id: S.toma, accion: "", encuadre: "medio", movimiento: "fija", duracion: 4, personajes: [], habla: null, dialogo: ""}); cambio(); }
    else if (d.responder) await responder(d.responder, d.texto);
    else if (d.reabrir) await responder(d.reabrir, null);
    else if (d.votar) { const [toma, v] = d.votar.split(":"); const nota = v === "-1" ? prompt("¿Qué está mal en este plano? Así aprende para el próximo.") : ""; if (nota === null) return; ok(await sb.from("opiniones").insert({proyecto: S.p.id, toma, voto: +v, nota: nota.slice(0, 1000)})); await abrir(S.p.id); pintar(); }
    else if (d.oir) await oir(...d.oir.split(":"));
  } catch (x) { avisar(x.message); }
});
document.addEventListener("submit", async e => {
  const f0 = e.target; if (f0.id !== "entrar" && !f0.dataset.pregunta) return;
  e.preventDefault();
  const b = f0.querySelector("button.si"); b.disabled = true;
  try {
    if (f0.id === "entrar") {
      const c = {email: $("#correo").value.trim(), password: $("#clave").value};
      if (S.registro) { const r = ok(await sb.auth.signUp({...c, options: {emailRedirectTo: location.origin + location.pathname}})); if (!r.session) avisar("Cuenta creada. Confirma el correo que te enviamos y luego entra."), S.registro = false, pintar(); }
      else ok(await sb.auth.signInWithPassword(c));
    } else if (f0.dataset.pregunta) await responder(f0.dataset.pregunta, f0.querySelector("input").value.trim());
  } catch (x) { avisar(x.message); } finally { b.disabled = false; }
});
addEventListener("beforeunload", e => { if (S.sucio) e.preventDefault(); });
sb.auth.onAuthStateChange((ev, s) => setTimeout(async () => {
  if (S.yo?.id === s?.user?.id && ev !== "INITIAL_SESSION") return;
  S.yo = s?.user ?? null; S.p = null; S.rol = null; S.pag = "proyectos";
  try { if (S.yo) await cargar(); } catch (x) { avisar(x.message); }
  pintar();
}));
