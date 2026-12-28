"use strict";
// El marco de IA GRAFICA: menú, chat, voces y las secciones generales. Es el mismo archivo en el computador y en la web, por eso se ven igual.
// Cada una entrega sus datos y sus acciones en Marco.iniciar({...}); aquí no se sabe de dónde vienen.
const Marco = (() => {
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const GENERAL = {crear: "Crear", proyectos: "Proyectos", imagenes: "Imágenes", voces: "Voces", investigar: "Investigar", memoria: "Lo que ha aprendido", ajustes: "Ajustes"};
  const PROYECTO = {historia: "Historia", personajes: "Personajes", lugares: "Lugares", storyboard: "Storyboard", pelicula: "Película", diseno: "Diseño"};
  const ESTILOS = {anime:"Anime",realista:"Humano realista",animacion3d:"Animación 3D",caricatura:"Dibujos animados 2D",munecos:"Muñecos (stop motion)",comic:"Cómic",acuarela:"Acuarela / cuento",pixel:"Pixel art"};
  const FORMATOS = {"16:9":"Horizontal 16:9","9:16":"Vertical 9:16","1:1":"Cuadrado 1:1"};
  const TIPOS = {episodio:["Capítulo o episodio",{tipo:"video",formato:"16:9",minutos:10}],corto:["Corto",{tipo:"video",formato:"16:9",minutos:2}],avance:["Avance o tráiler",{tipo:"video",formato:"16:9",minutos:.5}],reel:["Reel o TikTok",{tipo:"video",formato:"9:16",minutos:.5}],cuento:["Cuento narrado",{tipo:"video",formato:"16:9",minutos:3}],diseno:["Diseño gráfico",{tipo:"diseno",formato:"1:1"}]};
  const CLASES = {personaje:"Personaje",lugar:"Lugar",estilo:"Estilo",objeto:"Objeto",pagina:"Página de manga"};
  const ORIGEN = {manual:"Lo escribiste tú",respuesta:"De una respuesta tuya",correccion:"De una corrección",opinion:"De tus votos a las tomas",investigacion:"Investigado"};
  const VOZ = {genero:["Quién habla",{hombre:"Hombre",mujer:"Mujer",neutra:"Neutra"}],edad:["Edad",{nino:"Niñez",adolescente:"Adolescente",joven:"Joven",adulto:"Adulto",mayor:"Mayor"}],tono:["Tono",{grave:"Grave",medio:"Medio",agudo:"Agudo"}],
    ritmo:["Ritmo",{lento:"Pausado",normal:"Normal",rapido:"Rápido"}],caracter:["Carácter",{calido:"Cálido y amable",serio:"Serio y frío",energico:"Enérgico",misterioso:"Misterioso",burlon:"Burlón",sabio:"Sabio y sereno",amenazante:"Amenazante",timido:"Tímido"}]};
  const F = {clase:"episodio",titulo:"",idea:"",estilo:"anime",formato:"16:9",minutos:10,voz:true,musica:true,automatico:false};
  const V = {como:"audio",genero:"hombre",edad:"joven",tono:"medio",ritmo:"normal",caracter:"calido",nombre:"",detalle:"",texto:"",permiso:false,archivo:null,url:"",grabando:false,ajustar:null};
  const guardado = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  const ops = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${esc(k)}"${k === v ? " selected" : ""}>${esc(n)}</option>`).join("");
  let A = null, refTipo = "personaje";

  // ---------- menú ----------
  function menu(pie = "", avisos = {}) {
    const d = A.datos(), ir = (k, t, off) => `<button class="ir" data-m="ir:${k}"${d.pag === k ? ' aria-current="page"' : ""}${off ? " disabled" : ""}>${t}${avisos[k] ? `<span class="n">${avisos[k]}</span>` : ""}</button>`;
    $("#lado").hidden = false;
    $("#lado").innerHTML = `<button class="marca" data-m="ir:proyectos">IA GRAFICA</button><nav aria-label="General">${Object.entries(GENERAL).map(([k, t]) => ir(k, t)).join("")}</nav>
      <nav class="obra" aria-label="Proyecto abierto"><span class="grupo" title="${esc(d.proyecto || "")}">${d.proyecto ? esc(d.proyecto) : "Abre un proyecto"}</span>${Object.entries(PROYECTO).map(([k, t]) => ir(k, t, !d.proyecto)).join("")}</nav><div class="pie-lado">${pie}</div>`;
  }
  function cerrar() { $("#lado").hidden = true; $("#charla").hidden = true; $("#abrir-chat").hidden = true; $("#app").classList.add("sola"); }
  function abrirMarco() { $("#app").classList.remove("sola"); ponerChat(guardado("chat") !== "0" && innerWidth > 1200); }

  // ---------- chat ----------
  const C = {n: 0, l: [], pensando: false, reloj: null, primera: true};
  function ponerChat(si) {
    $("#app").classList.toggle("con-chat", si); $("#charla").hidden = !si; $("#abrir-chat").hidden = si;
    if (si && !$("#charla").firstChild) $("#charla").innerHTML = `<div class="ch-cab"><h2>Chat</h2><button class="b liso" data-m="chat:0" aria-label="Minimizar el chat">Minimizar</button></div><div class="ch-lista" id="ch-lista" role="log" aria-live="polite" tabindex="0"></div>
      <form class="ch-pie" id="ch-form"><textarea id="ch-texto" rows="1" maxlength="4000" aria-label="Escríbele a IA GRAFICA" placeholder="Escríbele a IA GRAFICA"></textarea><button class="b si" aria-label="Enviar">Enviar</button></form>`;
    if (si) { pintarChat(); leerChat(); }
  }
  const linea = t => esc(t).replace(/^\s*[-*] (.*)$/gm, "• $1").replace(/^#+ (.*)$/gm, "<b>$1</b>").replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/`([^`\n]+)`/g, "<code>$1</code>").replace(/(.*): (https?:\/\/[^\s<]+)$/gm, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  function pintarChat() {
    const d = $("#ch-lista"); if (!d) return;
    const abajo = d.scrollHeight - d.scrollTop - d.clientHeight < 60 || C.primera, ult = C.l.length - 1;
    d.innerHTML = (C.l.length ? "" : `<div class="ch-vacio"><p>Dime qué quieres hacer y lo hago en tu proyecto.</p>${["Ayuda", "¿Cuánto falta?", "Revisa el guion"].map(t => `<button class="ch-op" data-m="decir:${t}">${t}</button>`).join("")}</div>`)
      + C.l.map((m, i) => `<div class="ch-m ${m.autor}">${linea(m.texto)}${m.ir && !m.ir.startsWith("!") && m.autor === "ia" ? `<button class="ch-ir" data-m="ir:${esc(m.ir)}">Ver en ${esc((PROYECTO[m.ir] || GENERAL[m.ir] || m.ir))}</button>` : ""}</div>${i === ult && m.autor === "ia" && m.botones?.length ? `<div class="ch-ops">${m.botones.map(b => `<button class="ch-op" data-m="decir:${esc(b)}">${esc(b)}</button>`).join("")}</div>` : ""}`).join("")
      + (C.pensando ? `<div class="ch-m ia piensa">${esc(A.espera?.() || "Pensando")}<i></i><i></i><i></i></div>` : "");
    if (abajo) d.scrollTop = d.scrollHeight;
    if (C.l.length) C.primera = false;
  }
  async function leerChat() {
    clearTimeout(C.reloj);
    if ($("#charla").hidden || document.hidden) { C.reloj = setTimeout(leerChat, 3000); return; }
    let hay = false;
    try {
      const r = await A.chatLeer(C.n), nuevos = r.mensajes.filter(m => !C.l.some(x => x.id === m.id && !x.local));
      hay = nuevos.length || r.pensando !== C.pensando;
      const primera = C.primera && !C.n;
      C.l = [...C.l.filter(m => !m.local), ...nuevos, ...C.l.filter(m => m.local && !nuevos.some(x => x.id === m.id))].slice(-120); C.pensando = r.pensando;
      if (r.mensajes.length) C.n = r.mensajes.at(-1).n;
      if (hay) pintarChat();
      const respuesta = nuevos.filter(m => m.autor === "ia").at(-1);
      if (respuesta && !primera) { if (respuesta.ir?.startsWith("!")) await A.ir(respuesta.ir.slice(1)); else await A.cambio?.(); }
    } catch {}
    C.reloj = setTimeout(leerChat, C.pensando ? 1000 : 3000);
  }
  async function decir(t) {
    t = t.trim(); if (!t) return;
    const m = {id: crypto.randomUUID(), autor: "tu", texto: t, local: true, botones: []};
    C.l.push(m); C.pensando = true; C.primera = true; pintarChat();
    try { await A.chatEnviar(m.id, t); } catch (x) { C.l = C.l.filter(y => y !== m); C.pensando = false; pintarChat(); $("#ch-texto").value = t; throw x; }
    setTimeout(leerChat, 400);
  }

  // ---------- secciones generales ----------
  const cab = (t, p, b = "") => `<div class="cabecera"><div><h1>${t}</h1><p>${p}</p></div>${b}</div>`;
  const sinNube = que => `<div class="vacio"><h2>${que}</h2><p>Esta sección se comparte entre tu computador y la web. Únelos una vez en Ajustes para usarla aquí.</p><button class="b si" data-m="ir:ajustes">Ir a Ajustes</button></div>`;
  const VISTA = {
    crear() {
      const f = F, dis = f.clase === "diseno";
      return `${cab("Pega tu capítulo", "También puedes escribir una idea o un plan de tomas con tiempos. IA GRAFICA lo divide en planos y tú corriges lo que quieras antes de dibujar.")}
      <form class="pedido" id="m-crear"><div class="tipos" role="group" aria-label="Qué crear">${Object.entries(TIPOS).map(([k, v]) => `<button type="button" data-m="clase:${k}" aria-pressed="${f.clase === k}">${v[0]}</button>`).join("")}</div>
        <label class="c">Título<input data-f="titulo" required maxlength="120" value="${esc(f.titulo)}"></label>
        <label class="c">${dis ? "Qué debe mostrar y transmitir la pieza" : "Capítulo, guion o idea"}<textarea data-f="idea" required minlength="10" maxlength="200000">${esc(f.idea)}</textarea></label>
        <div class="opciones"><label class="c">Estilo<select data-f="estilo">${ops(ESTILOS, f.estilo)}</select></label><label class="c">Formato<select data-f="formato">${ops(FORMATOS, f.formato)}</select></label>
        ${dis ? "" : `<label class="c">Duración, en minutos<input data-f="minutos" type="number" min="0.25" max="30" step="0.25" value="${f.minutos}"></label><div class="marcas"><label><input type="checkbox" data-f="voz"${f.voz ? " checked" : ""}>Voces</label><label><input type="checkbox" data-f="musica"${f.musica ? " checked" : ""}>Música</label></div>`}</div>
        ${dis ? "" : `<div class="modo"><label><input type="radio" name="modo" data-f="automatico" value=""${f.automatico ? "" : " checked"}><span>Reviso cada paso<small>Apruebas el guion, luego las imágenes y al final la película.</small></span></label>
        <label><input type="radio" name="modo" data-f="automatico" value="1"${f.automatico ? " checked" : ""}><span>Que lo haga sola<small>Escribe, dibuja, filma y monta sin esperar.</small></span></label></div>`}
        <div class="fila entre"><span class="chico suave">${dis ? "" : "Si pegas un plan de tomas, se respetan sus tiempos y no la duración de arriba."}</span><button class="b si">${dis ? "Crear diseño" : "Empezar"}</button></div></form>`;
    },
    proyectos() {
      const l = A.datos().proyectos;
      return cab("Proyectos", "Lo que haces en tu computador aparece en la web, y al revés.", `<button class="b si" data-m="ir:crear">Crear</button>`) + (l.length ? `<div class="proyectos">${l.map(p => `<article><button class="proyecto" data-m="abrir:${p.id}"><span class="cuadro">${p.portada ? `<img src="${esc(p.portada)}" alt="" loading="lazy">` : "Sin imágenes"}</span><h3>${esc(p.titulo)}</h3><span class="chico suave">${esc(p.detalle)}</span>${p.estado ? `<span class="chico estado">${esc(p.estado)}</span>` : ""}</button>${p.quitar ? `<button class="ic quita" data-m="eliminar:${p.id}" aria-label="Eliminar ${esc(p.titulo)}" title="Eliminar">✕</button>` : ""}</article>`).join("")}</div>`
        : `<div class="vacio"><h2>Todavía no hay proyectos</h2><p>Pega un capítulo o una idea para empezar.</p><button class="b si" data-m="ir:crear">Crear el primero</button></div>`);
    },
    imagenes() {
      const d = A.datos(); if (!d.nube) return cab("Imágenes", "Los diseños de tus personajes y lugares.") + sinNube("Tus imágenes están en la web");
      const g = Object.keys(CLASES).map(k => [k, d.refs.filter(r => r.tipo === k)]).filter(x => x[1].length);
      return `${cab("Imágenes", "Sube los diseños de tus personajes y lugares. Ponles el mismo nombre que usas en el capítulo: IA GRAFICA los reconoce por el nombre y dibuja siguiendo esas hojas.")}
      <div class="soltar" id="m-soltar"><div class="tipos" role="group" aria-label="Qué son estas imágenes">${Object.entries(CLASES).map(([k, t]) => `<button type="button" data-m="reftipo:${k}" aria-pressed="${refTipo === k}">${t}</button>`).join("")}</div>
        <span>Arrastra varias imágenes aquí</span><label class="b si" for="m-archivos">Elegir imágenes</label><input class="oculto" type="file" id="m-archivos" accept="image/png,image/jpeg,image/webp" multiple></div>
      ${g.map(([k, l]) => `<div class="seccion"><h2>${{personaje: "Personajes", lugar: "Lugares", estilo: "Estilos", objeto: "Objetos", pagina: "Páginas de manga"}[k]}</h2><span class="suave chico">${l.length}</span></div><div class="galeria">${l.map(r => `<article class="tarjeta"><button class="cuadro" data-m-ver="${esc(r.url)}" aria-label="Ver ${esc(r.nombre)} en grande"><img src="${esc(r.url)}" alt="${esc(r.nombre)}" loading="lazy"></button><div class="datos"><input data-ref="${r.id}" data-campo-ref="nombre" value="${esc(r.nombre)}" aria-label="Nombre" maxlength="80"><div class="fila entre"><select data-ref="${r.id}" data-campo-ref="tipo" aria-label="Tipo" style="width:auto;flex:1">${ops(CLASES, r.tipo)}</select><button class="ic" data-m="borrarref:${r.id}" aria-label="Eliminar ${esc(r.nombre)}">✕</button></div></div></article>`).join("")}</div>`).join("") || `<div class="vacio"><p>Aún no has subido imágenes.</p></div>`}`;
    },
    voces() {
      const d = A.datos().voces; if (!d) return cab("Voces", "Cargando el catálogo.");
      const grupos = {}; for (const [k, v] of Object.entries(d.grupos)) if (!d.propias[k]) (grupos[v[0]] ??= []).push([k, v[1]]);
      const oir = (k, i, t, l) => `<button class="b" data-m="oir:${k}:${i}"${d.hechas && !d.hechas.includes(k + "_" + i) ? " disabled title=\"Todavía no está preparada\"" : ""}${l ? ` lang="${l}"` : ""}>${t}</button>`;
      const propias = Object.entries(d.propias);
      return `${cab("Voces", "Asigna una voz a cada personaje en Personajes. Todas hablan español latino y japonés, y conservan su timbre en inglés, portugués, francés, italiano, alemán, coreano, chino y ruso.")}
      <section class="panel creador"><div class="fila entre"><h2>Crear una voz</h2><div class="tipos" role="group" aria-label="Cómo crearla">${[["audio", "Desde un audio"], ["describir", "Describiéndola"]].map(([k, t]) => `<button type="button" data-m="como:${k}" aria-pressed="${V.como === k}">${t}</button>`).join("")}</div></div>
      <form id="m-voz" class="pila"><label class="c">Nombre de la voz<input data-v="nombre" required maxlength="40" value="${esc(V.nombre)}" placeholder="Por ejemplo: Kain"></label>
      ${V.como === "audio" ? `<div class="soltar voz-soltar" id="m-soltar-voz">${V.archivo ? `<b>${esc(V.archivo.name)}</b><audio controls src="${V.url}"></audio><button type="button" class="b liso" data-m="sinaudio">Usar otro</button>` : `<span>Arrastra aquí un audio o un video con la voz, o grábala ahora</span><div class="fila"><label class="b" for="m-audio">Importar un archivo</label><button type="button" class="b" data-m="grabar">${V.grabando ? "Terminar la grabación" : "Grabar con el micrófono"}</button></div><span class="chico">${V.grabando ? "Grabando. Habla con naturalidad unos 15 segundos." : "MP3, WAV, M4A, OGG, FLAC, MP4 o WebM. Bastan 10 segundos claros, sin música de fondo."}</span>`}<input class="oculto" type="file" id="m-audio" accept="audio/*,video/mp4,video/webm,.mp3,.wav,.m4a,.ogg,.flac,.opus"></div>
        <label class="c">Qué dice en el audio (opcional; si lo escribes exacto, se parece más)<input data-v="texto" maxlength="600" value="${esc(V.texto)}"></label>
        <label class="linea"><input type="checkbox" data-v="permiso" required${V.permiso ? " checked" : ""}>Es mi voz, o la persona me dio permiso para usarla</label>`
      : `<div class="opciones">${Object.entries(VOZ).map(([k, [t, o]]) => `<label class="c">${t}<select data-v="${k}">${ops(o, V[k])}</select></label>`).join("")}</div><label class="c">Algo más sobre cómo suena (opcional)<textarea data-v="detalle" maxlength="400" style="min-height:64px" placeholder="Por ejemplo: voz rasposa, habla entre dientes y se ríe bajito.">${esc(V.detalle)}</textarea></label>`}
      <div class="fila entre"><span class="chico suave">${esc(d.nota || "")}</span><button class="b si"${V.como === "audio" && !V.archivo ? " disabled" : ""}>Crear la voz</button></div></form></section>
      ${propias.length ? `<h2>Mis voces</h2><div class="voces">${propias.map(([k, v]) => `<article class="voz mia"><div class="fila entre"><b>${esc(v.nombre)}</b><span class="chico suave">${v.estado === "cola" ? "En espera" : v.estado === "error" ? "No se pudo crear" : v.origen === "audio" ? "De un audio" : "Descrita"}</span></div>${(v.consejos || []).map(x => `<p class="chico suave">${esc(x)}</p>`).join("")}${v.mensaje ? `<p class="chico">${esc(v.mensaje)}</p>` : ""}
        <div class="fila" style="gap:6px">${v.estado ? "" : oir(k, "es", "Oír") + (v.origen === "audio" ? "" : oir(k, "ja", "日本語", "ja"))}<button class="b liso" data-m="afinar:${k}" aria-expanded="${V.ajustar === k}">Afinar</button><button class="b liso" data-m="quitarvoz:${k}">Eliminar</button></div>
        ${V.ajustar === k ? `<label class="tira"><span>Altura</span><input type="range" min="-6" max="6" value="${v.altura || 0}" data-afinar="${k}:altura"><output>${v.altura || 0}</output></label><label class="tira"><span>Velocidad</span><input type="range" min="70" max="140" step="5" value="${v.velocidad || 100}" data-afinar="${k}:velocidad"><output>${v.velocidad || 100}</output></label><p class="chico suave">Se aplica a los diálogos que se graben desde ahora.</p>` : ""}</article>`).join("")}</div>` : ""}
      ${Object.entries(grupos).map(([g, l]) => `<h2>${esc(g)}</h2><div class="voces">${l.map(([k, t]) => `<div class="voz"><span>${esc(t)}</span><span class="fila" style="gap:6px;flex-wrap:nowrap">${oir(k, "es", "Español")}${oir(k, "ja", "日本語", "ja")}</span></div>`).join("")}</div>`).join("")}`;
    },
    investigar() {
      const d = A.datos(); if (!d.nube) return cab("Investigar", "Busca en internet y guarda lo que encontró con sus fuentes.") + sinNube("Tus investigaciones están en la web");
      return `${cab("Investigar", "Tu computador busca en internet, lee las páginas y guarda lo que encontró con sus fuentes. Lo usa cuando escribe sobre ese tema.")}
      <form class="pedido" id="m-investigar"><label class="c">Qué quieres saber<input id="m-tema" required minlength="3" maxlength="300"></label><div class="fila entre"><span></span><button class="b si">Investigar</button></div></form>
      <div class="lista-m">${d.investigaciones.map(i => `<article class="panel"><div class="fila entre"><h3>${esc(i.tema)}</h3><button class="ic" data-m="borrarinv:${i.id}" aria-label="Eliminar">✕</button></div>${i.estado === "listo" ? `<p class="nota" style="margin-top:10px">${esc(i.resultado)}</p><div class="fuentes">${(i.fuentes || []).map((f, n) => /^https?:/.test(f.url) ? `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">[${n + 1}] ${esc(f.titulo)}</a>` : "").join("")}</div>` : `<p class="suave" style="margin-top:8px">${{cola: "En espera de tu computador", activo: "Leyendo páginas", error: esc(i.resultado || "No se pudo investigar")}[i.estado]}</p>`}</article>`).join("")}</div>`;
    },
    memoria() {
      const d = A.datos();
      return `${cab("Lo que ha aprendido", "Cada respuesta, corrección y voto tuyo se guarda aquí y se tiene en cuenta en el siguiente capítulo. Puedes corregirlo o apagarlo.")}
      <form class="pedido" id="m-memoria"><label class="c">Enséñale algo<textarea id="m-regla" required maxlength="6000" style="min-height:80px" placeholder="Por ejemplo: Rauz siempre habla con calma y nunca grita."></textarea></label><div class="fila entre"><span></span><button class="b si">Guardar</button></div></form>${A.extraMemoria?.() || ""}
      <div class="lista-m">${d.memoria.map(m => `<article class="panel ${m.activa === false ? "apagada" : ""}"><div class="fila entre"><span class="chico suave">${esc(ORIGEN[m.origen] || "Lo escribiste tú")}${m.tema ? `: ${esc(m.tema)}` : ""}${m.usos ? `. Usado ${m.usos} ${m.usos === 1 ? "vez" : "veces"}` : ""}</span>${m.id ? `<span class="fila" style="gap:6px"><button class="b liso" data-m="mem:${m.id}:${m.activa ? 0 : 1}">${m.activa ? "Apagar" : "Encender"}</button><button class="ic" data-m="borrarmem:${m.id}" aria-label="Eliminar">✕</button></span>` : ""}</div><p class="nota">${esc(m.texto)}</p></article>`).join("") || `<div class="vacio"><p>Todavía no hay nada. Se irá llenando cuando respondas sus preguntas o le escribas «recuerda que…» en el chat.</p></div>`}</div>`;
    },
  };

  // ---------- acciones ----------
  let micro = null;
  async function grabar() {
    if (micro) { micro.stop(); return; }
    let s; try { s = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false}}); } catch { throw new Error("El navegador no dio permiso para usar el micrófono."); }
    const partes = []; micro = new MediaRecorder(s); V.grabando = true;
    micro.ondataavailable = e => partes.push(e.data);
    micro.onstop = () => { s.getTracks().forEach(t => t.stop()); const tipo = micro.mimeType || "audio/webm"; micro = null; V.grabando = false; audio(new File(partes, "grabacion." + (/mp4/.test(tipo) ? "m4a" : "webm"), {type: tipo})); };
    micro.start(); setTimeout(() => micro?.state === "recording" && micro.stop(), 60000); A.pintar();
  }
  function audio(f) {
    if (!f) return;
    if (!/^(audio|video)\//.test(f.type) && !/\.(mp3|wav|m4a|ogg|opus|flac|mp4|webm)$/i.test(f.name)) return A.avisar("Usa un archivo de audio o de video.");
    if (f.size > 45e6) return A.avisar("El archivo supera 45 MB. Recorta un trozo de unos segundos.");
    if (V.url) URL.revokeObjectURL(V.url);
    V.archivo = f; V.url = URL.createObjectURL(f); A.pintar();
  }
  const pregunta = {eliminar: "¿Eliminar este proyecto? Pasa a la papelera de tu computador.", borrarref: "¿Eliminar esta imagen?", borrarinv: "¿Eliminar esta investigación?", borrarmem: "¿Eliminar este recuerdo?", quitarvoz: "¿Eliminar esta voz? Los personajes que la usan pasan a la voz del narrador."};
  const H = {
    async ir(k) { await A.ir(k); if (innerWidth <= 1200 && !$("#charla").hidden) ponerChat(false); }, abrir: id => A.abrir(id), eliminar: id => A.eliminar(id),
    chat(v) { guardado("chat", v); ponerChat(v === "1"); if (v === "1") $("#ch-texto").focus(); }, decir: (...t) => decir(t.join(":")),
    clase(k) { const {tipo, ...v} = TIPOS[k][1]; Object.assign(F, v, {clase: k}); A.pintar(); }, reftipo(k) { refTipo = k; A.pintar(); }, como(k) { V.como = k; A.pintar(); }, sinaudio() { V.archivo = null; A.pintar(); }, grabar,
    oir: (k, i) => A.oir(k, i), afinar(k) { V.ajustar = V.ajustar === k ? null : k; A.pintar(); }, quitarvoz: k => A.vozQuitar(k), borrarref: id => A.borrarRef(id), borrarinv: id => A.borrarInv(id), borrarmem: id => A.borrarMem(id), mem: (id, v) => A.mem(id, v === "1"),
  };
  document.addEventListener("click", async e => {
    const v = e.target.closest("[data-m-ver]");
    if (v) { $("#visor").innerHTML = `<img src="${esc(v.dataset.mVer)}" alt="">`; return $("#visor").showModal(); }
    const el = e.target.closest("[data-m]"); if (!el || el.disabled) return;
    const [a, ...r] = el.dataset.m.split(":");
    if (pregunta[a] && !confirm(pregunta[a])) return;
    try { await H[a](...r); } catch (x) { A.avisar(x.message); }
  });
  document.addEventListener("input", e => {
    const el = e.target, d = el.dataset;
    if (d.f) F[d.f] = d.f === "automatico" ? !!el.value : el.type === "checkbox" ? el.checked : el.value;
    else if (d.v) V[d.v] = el.type === "checkbox" ? el.checked : el.value;
    else if (d.afinar) el.nextElementSibling.value = el.value;
    else if (el.id === "ch-texto") { el.style.height = "auto"; el.style.height = Math.min(160, el.scrollHeight) + "px"; }
  });
  document.addEventListener("change", async e => {
    const el = e.target, d = el.dataset;
    try {
      if (el.id === "m-archivos") await A.subirImagenes(el.files, refTipo);
      else if (el.id === "m-audio") audio(el.files[0]);
      else if (d.ref) { if (!el.value.trim()) return A.pintar(); await A.cambiarRef(d.ref, d.campoRef, el.value.trim()); }
      else if (d.afinar) { const [k, c] = d.afinar.split(":"); await A.vozCambiar(k, {[c]: +el.value}); }
    } catch (x) { A.avisar(x.message); }
  });
  document.addEventListener("keydown", e => { if (e.target.id === "ch-texto" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("#ch-form").requestSubmit(); } });
  document.addEventListener("submit", async e => {
    const f = e.target; if (!["ch-form", "m-crear", "m-voz", "m-investigar", "m-memoria"].includes(f.id)) return;
    e.preventDefault();
    const b = f.querySelector("button.si"); b.disabled = true;
    try {
      if (f.id === "ch-form") { const c = $("#ch-texto"), t = c.value; c.value = ""; c.style.height = "auto"; await decir(t); c.focus(); }
      else if (f.id === "m-crear") { await A.crear({...F, ...TIPOS[F.clase][1], formato: F.formato, minutos: +F.minutos || 1}); F.titulo = F.idea = ""; }
      else if (f.id === "m-investigar") await A.investigar($("#m-tema").value.trim());
      else if (f.id === "m-memoria") await A.regla($("#m-regla").value.trim());
      else { const {archivo, url, grabando, ajustar, ...d} = V; await (V.como === "audio" ? A.vozAudio(archivo, d) : A.vozNueva(d)); Object.assign(V, {nombre: "", texto: "", detalle: "", archivo: null, permiso: false}); A.pintar(); }
    } catch (x) { A.avisar(x.message); } finally { b.disabled = false; }
  });
  for (const t of ["dragover", "dragleave", "drop"]) document.addEventListener(t, e => {
    const z = e.target.closest?.("#m-soltar,#m-soltar-voz"); if (!z) return;
    e.preventDefault(); z.classList.toggle("encima", t === "dragover");
    if (t === "drop") z.id === "m-soltar" ? A.subirImagenes(e.dataTransfer.files, refTipo).catch(x => A.avisar(x.message)) : audio(e.dataTransfer.files[0]);
  });
  return {iniciar(a) { A = a; }, menu, cerrar, abrir: abrirMarco, VISTA, GENERAL, PROYECTO, ESTILOS, FORMATOS, olvidarChat() { C.n = 0; C.l = []; C.primera = true; $("#charla").innerHTML = ""; }};
})();
