/* Caja del instalador · apartado «Obras»: una obra de principio a fin.
   Los datos van en localStorage y las fotos en IndexedDB, siempre en este dispositivo. */
(function () {
  'use strict';
  var M = window.Motor, O = window.MotorObras, C = window.Caja;
  if (!M || !O || !C) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = C.esc, n = M.fmtNum, sec = M.fmtSec, fechaEs = C.fechaEs, hueco = C.hueco;
  var CLAVE = 'caja-instalador-obras-v1';
  var hoy = O.iso(new Date());

  // ------------------------------------------------------------ estado
  var OB;
  try { OB = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { OB = {}; }
  OB.obras = OB.obras || [];
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(OB)); } catch (e) { alert('No queda espacio en este móvil para guardar la obra.'); } }
  function obra() { return completar(OB.obras.filter(function (o) { return o.id === OB.activa; })[0] || null); }
  function nuevaObra(nombre) {
    var v = C.viviendaActual();
    return {
      id: 'o' + Date.now().toString(36), creada: hoy,
      ficha: { nombre: nombre || 'Obra nueva', cliente: '', telefono: '', correo: '', nif: '', direccion: '', municipio: '', tipo: 'reforma', vivienda: 'piso',
        superficie: v.superficie, potencia: 9200, suministro: 'mono', esquema: 'TT', potContratada: '', cups: '', inicio: hoy, festivos: '' },
      fases: {}, plan: { jornadas: O.FASES.map(function (f) { return f.jornadas; }), esperas: O.FASES.map(function (f) { return f.espera; }) },
      diario: [], visita: { items: {}, nec: {}, diLinea: 'di1', diMat: 'cu', diS: '', diL: '', tierraR: '', pararrayos: false, igaExist: '', obs: '' },
      viv: v, replanteo: {}, longitudes: {}, cuadro: { nDif: '', sobretensiones: true, diS: '', diL: '' }, memoria: { descripcion: '', receptores: '' }
    };
  }
  /** Completa las obras guardadas con versiones anteriores. */
  function completar(o) {
    if (!o) return o;
    o.seguridad = o.seguridad || { partes: [] };
    o.pedido = o.pedido || { ajustes: {}, hecho: {}, extra: [], hiloMando: false };
    o.tubos = o.tubos || { montaje: 'empotrado', grupos: [{ n: 3, s: 2.5 }] };
    o.tapar = o.tapar || { paredes: [], vb: { fecha: '', por: '' } };
    o.cuadro2 = o.cuadro2 || { porFila: 12, iccOrigen: '', pcIga: 6, pcPia: 6, fecha: '' };
    o.rotulos = o.rotulos || {};
    o.banos = o.banos || {};
    o.entrega = o.entrega || { fechaFin: '', expediente: '', fecha: '', docs: {}, obs: '', telefono: '', garantiaMeses: 12, garantiaDesde: '',
      garantiaTexto: 'Cubre los defectos de los materiales suministrados por la empresa y de la mano de obra de la instalación.\nNo cubre el mal uso, las sobretensiones de la red, las averías de aparatos del cliente ni los cambios hechos por terceros.' };
    if (o.verif === undefined) o.verif = null;
    return o;
  }
  function getP(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); }
  function setP(o, p, v) {
    var ks = p.split('.'), a = o;
    for (var i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null || typeof a[ks[i]] !== 'object') a[ks[i]] = {}; a = a[ks[i]]; }
    a[ks[ks.length - 1]] = v;
  }
  function fase(o, k) { o.fases[k] = o.fases[k] || { estado: 'pendiente', checks: {}, nota: '' }; return o.fases[k]; }

  // ------------------------------------------------------------ fotos (IndexedDB)
  var db = null, urls = {};
  function abrirDB() {
    if (db) return Promise.resolve(db);
    return new Promise(function (ok, mal) {
      if (!window.indexedDB) { mal(new Error('sin IndexedDB')); return; }
      var r = indexedDB.open('caja-instalador-fotos', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('fotos'); };
      r.onsuccess = function () { db = r.result; ok(db); };
      r.onerror = function () { mal(r.error); };
    });
  }
  function tx(modo, fn) { return abrirDB().then(function (d) { return new Promise(function (ok, mal) { var t = d.transaction('fotos', modo); var r = fn(t.objectStore('fotos')); t.oncomplete = function () { ok(r && r.result); }; t.onerror = function () { mal(t.error); }; }); }); }
  function leerFoto(id) { return abrirDB().then(function (d) { return new Promise(function (ok) { var r = d.transaction('fotos').objectStore('fotos').get(id); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; }); }); }
  function guardarFoto(blob) { var id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return tx('readwrite', function (s) { s.put(blob, id); }).then(function () { return id; }); }
  function borrarFoto(id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } return tx('readwrite', function (s) { s.delete(id); }); }
  function comprimir(file) {
    return new Promise(function (ok) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height));
        var cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u);
        cv.toBlob(function (b) { ok(b || file); }, 'image/jpeg', 0.72);
      };
      img.onerror = function () { URL.revokeObjectURL(u); ok(file); };
      img.src = u;
    });
  }
  function pintarFotos(raiz) {
    (raiz || document).querySelectorAll('img[data-foto]').forEach(function (im) {
      var id = im.dataset.foto;
      if (urls[id]) { im.src = urls[id]; return; }
      leerFoto(id).then(function (b) { if (b) { urls[id] = URL.createObjectURL(b); im.src = urls[id]; } else im.alt = 'Foto no encontrada'; });
    });
  }
  function galeria(ruta, ids, conBorrar) {
    ids = ids || [];
    return '<div class="fotos">' + ids.map(function (id) { return '<figure><img data-foto="' + esc(id) + '" alt="Foto">' + (conBorrar ? '<button class="quitar-foto" data-quitar-foto="' + esc(id) + '" data-ruta="' + esc(ruta) + '" aria-label="Quitar foto">✕</button>' : '') + '</figure>'; }).join('') +
      '<label class="boton mini secundario foto-boton">📷 Foto<input type="file" accept="image/*" capture="environment" multiple hidden data-fotos="' + esc(ruta) + '"></label></div>';
  }

  // ------------------------------------------------------------ estructura de la pantalla
  var SUB = [['ficha', '📋 Obra'], ['fases', '🧭 Fases'], ['planning', '📅 Planning'], ['diario', '📓 Diario'], ['visita', '🔎 Visita'], ['unifilar', '⚡ Unifilar'], ['memoria', '📄 Memoria'], ['replanteo', '📐 Replanteo'], ['pedido', '📦 Pedido'], ['seguridad', '🦺 Seguridad'], ['tubos', '⭕ Tubos'], ['tapar', '🧱 Antes de tapar'], ['cuadro', '🔌 Cuadro'], ['bano', '🛁 Baño'], ['entrega', '🤝 Entrega'], ['equipos', '🧪 Equipos'], ['itc', '📚 ITC']];
  OB.sub = OB.sub || 'ficha';
  $('o-sub').innerHTML = SUB.map(function (s) { return '<button data-sub="' + s[0] + '">' + s[1] + '</button>'; }).join('');
  $('o-sub').addEventListener('click', function (ev) { var b = ev.target.closest('[data-sub]'); if (!b) return; irSub(b.dataset.sub); });
  function irSub(s) { OB.sub = s; guardar(); pintar(); window.scrollTo(0, 0); }

  function pintarSelector() {
    var sel = $('o-sel');
    sel.innerHTML = OB.obras.length ? OB.obras.map(function (o) { return '<option value="' + esc(o.id) + '">' + esc(o.ficha.nombre || 'Obra') + (o.ficha.cliente ? ' · ' + esc(o.ficha.cliente) : '') + '</option>'; }).join('') : '<option value="">— Sin obras —</option>';
    sel.value = OB.activa || '';
  }
  $('o-sel').addEventListener('change', function () { OB.activa = $('o-sel').value; guardar(); pintar(); });
  $('o-nueva').addEventListener('click', function () {
    var nom = prompt('Nombre de la obra (por ejemplo, «Piso calle Mayor 3»):', 'Obra ' + (OB.obras.length + 1));
    if (nom == null) return;
    var o = nuevaObra(nom.trim() || 'Obra nueva'); OB.obras.unshift(o); OB.activa = o.id; OB.sub = 'ficha'; guardar(); pintar();
  });
  $('o-borrar').addEventListener('click', function () {
    var o = obra(); if (!o) return;
    if (!confirm('¿Borrar la obra «' + o.ficha.nombre + '» con su diario y sus fotos? No se puede deshacer.')) return;
    fotosDeObra(o).forEach(function (id) { borrarFoto(id).catch(function () {}); });
    OB.obras = OB.obras.filter(function (x) { return x !== o; }); OB.activa = OB.obras[0] ? OB.obras[0].id : null; guardar(); pintar();
  });
  function fotosDeObra(o) {
    var ids = [];
    (o.diario || []).forEach(function (d) { ids = ids.concat(d.fotos || []); });
    Object.keys(o.visita.items || {}).forEach(function (k) { ids = ids.concat(o.visita.items[k].fotos || []); });
    ((o.tapar && o.tapar.paredes) || []).forEach(function (p) { ids = ids.concat(p.fotos || []); });
    return ids;
  }

  // ------------------------------------------------------------ enlaces de datos (data-o = ruta dentro de la obra)
  var cuerpo = $('o-cuerpo');
  function valorDe(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.dataset.tipo === 'num') { var v = parseFloat(String(el.value).replace(',', '.')); return isNaN(v) ? '' : v; }
    return el.value;
  }
  function alCambiar(ev) {
    var el = ev.target, o = obra(); if (!o) return;
    if (el.dataset.o) {
      setP(o, el.dataset.o, valorDe(el)); guardar();
      if (el.dataset.o === 'ficha.nombre' || el.dataset.o === 'ficha.cliente') pintarSelector();
      if (el.dataset.repinta === 'todo' && ev.type === 'change') pintar(); else refrescar();
    }
  }
  cuerpo.addEventListener('input', function (ev) { if (ev.target.type !== 'checkbox' && ev.target.tagName !== 'SELECT') alCambiar(ev); });
  cuerpo.addEventListener('change', function (ev) {
    if (ev.target.dataset.fotos) { anadirFotos(ev.target); return; }
    if (ev.target.type === 'checkbox' || ev.target.tagName === 'SELECT' || ev.target.dataset.repinta) alCambiar(ev);
  });
  cuerpo.addEventListener('click', function (ev) {
    var b = ev.target.closest('button, [data-accion]'); if (!b) return;
    var o = obra();
    if (b.dataset.quitarFoto) {
      if (!confirm('¿Quitar esta foto?')) return;
      var ruta = b.dataset.ruta, lista = ruta === 'borrador' ? borrador.fotos : (getP(o, ruta) || []);
      var i = lista.indexOf(b.dataset.quitarFoto); if (i >= 0) lista.splice(i, 1);
      borrarFoto(b.dataset.quitarFoto).catch(function () {}); guardar(); pintar(); return;
    }
    var a = b.dataset.accion; if (!a) return;
    if (ACCIONES[a]) ACCIONES[a](b, o);
  });
  function anadirFotos(input) {
    var o = obra(), ruta = input.dataset.fotos, files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    var aviso = document.createElement('p'); aviso.className = 'nota'; aviso.textContent = 'Guardando ' + files.length + ' foto(s)…'; input.closest('.fotos').appendChild(aviso);
    Promise.all(files.map(function (f) { return comprimir(f).then(guardarFoto); })).then(function (ids) {
      if (ruta === 'borrador') borrador.fotos = borrador.fotos.concat(ids);
      else { var l = getP(o, ruta); if (!Array.isArray(l)) { l = []; setP(o, ruta, l); } Array.prototype.push.apply(l, ids); }
      guardar(); pintar();
    }).catch(function () { alert('No se pudo guardar la foto en este navegador.'); pintar(); });
  }

  // ------------------------------------------------------------ campos
  function campo(etq, ruta, o, extra) {
    extra = extra || {};
    var v = getP(o, ruta); if (v == null) v = '';
    var tipo = extra.tipo || 'text';
    var attrs = ' data-o="' + ruta + '"' + (tipo === 'number' ? ' data-tipo="num" inputmode="decimal"' : '') + (extra.repinta ? ' data-repinta="todo"' : '') + (extra.attrs || '');
    if (extra.opciones) return '<label>' + etq + '<select' + attrs + '>' + extra.opciones.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (String(v) === String(p[0]) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select></label>';
    if (tipo === 'area') return '<label>' + etq + '<textarea rows="' + (extra.filas || 3) + '"' + attrs + '>' + esc(v) + '</textarea></label>';
    if (tipo === 'check') return '<label class="marca-l"><input type="checkbox"' + attrs + (v ? ' checked' : '') + '> ' + etq + '</label>';
    return '<label>' + etq + '<input type="' + tipo + '"' + attrs + ' value="' + esc(v) + '"' + (extra.ph ? ' placeholder="' + esc(extra.ph) + '"' : '') + '></label>';
  }
  function boton(texto, accion, clase, datos) { return '<button class="boton ' + (clase || 'secundario') + '" data-accion="' + accion + '"' + (datos || '') + '>' + texto + '</button>'; }

  // ------------------------------------------------------------ cálculos de la obra
  function opViv(v) { return { calefaccion: !!v.calefaccion, aire: !!v.aire, secadora: !!v.secadora, ve: !!v.ve }; }
  function vivienda(o) { return M.calcularVivienda(o.viv); }
  function nombreEstancias(est) {
    var cuenta = {}, tot = {};
    est.forEach(function (e) { tot[e.tipo] = (tot[e.tipo] || 0) + 1; });
    return est.map(function (e) { cuenta[e.tipo] = (cuenta[e.tipo] || 0) + 1; return M.ESTANCIAS[e.tipo] + (tot[e.tipo] > 1 ? ' ' + cuenta[e.tipo] : ''); });
  }
  function cuadroDe(o) {
    var r = vivienda(o);
    var nDif = Number(o.cuadro.nDif) || r.diferenciales;
    var grupos = O.repartoDiferenciales(r.circuitos, nDif);
    var esc_ = O.escalonDe(o.ficha.potencia || r.potenciaMinima);
    var iga = Math.max(esc_.iga, r.igaMinimo);
    var di = diDe(o);
    return { r: r, grupos: grupos, iga: iga, di: di, difCalibre: iga <= 40 ? 40 : 63 };
  }
  function diDe(o) {
    var v = o.visita, s = Number(o.cuadro.diS) || 0, L = Number(o.cuadro.diL) || Number(v.diL) || 0;
    var chk = L ? O.comprobarDI({ potencia: o.ficha.potencia, longitud: L, linea: v.diLinea, sistema: o.ficha.suministro, material: v.diMat, sExistente: v.diS }) : null;
    var nueva = s || (chk && chk.ok ? Number(v.diS) : chk ? chk.necesaria : 0);
    return { s: nueva || null, longitud: L || null, material: v.diMat || 'cu', chk: chk };
  }
  function datosUnifilar(o) {
    var q = cuadroDe(o);
    return { titulo: 'Esquema unifilar · ' + (o.ficha.nombre || 'Obra'), suministro: o.ficha.suministro, esquema: o.ficha.esquema, iga: q.iga, poderCorte: '4,5', di: q.di, sobretensiones: !!o.cuadro.sobretensiones,
      diferenciales: q.grupos.map(function (g) { return { calibre: q.difCalibre, idn: 30, circuitos: g.circuitos, exclusivo: g.exclusivo }; }) };
  }
  function plan(o) { return O.planificar(O.FASES.map(function (f, i) { return { jornadas: o.plan.jornadas[i], espera: o.plan.esperas[i] }; }), o.ficha.inicio, o.ficha.festivos); }
  function fechaCorta(s) { if (!s) return '—'; var d = O.deIso(s.fecha); var dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']; return dias[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1) + (s.tarde ? ' tarde' : ''); }

  // ------------------------------------------------------------ vistas
  var VISTAS = {}, REFRESCOS = {};
  function pintar() {
    pintarSelector();
    var o = obra();
    document.querySelectorAll('#o-sub button').forEach(function (b) { b.classList.toggle('activa', b.dataset.sub === OB.sub); });
    var act = document.querySelector('#o-sub button.activa'); if (act) $('o-sub').scrollLeft = Math.max(0, act.offsetLeft - 40);
    $('o-sub').hidden = !o; $('o-borrar').hidden = !o;
    if (!o && (OB.sub === 'equipos' || OB.sub === 'itc')) { cuerpo.innerHTML = '<div class="botonera">' + boton('← Volver', 'volverObras', 'suave') + '</div>' + VISTAS[OB.sub](null); REFRESCOS[OB.sub](null); return; }
    if (!o) {
      cuerpo.innerHTML = '<div class="tarjeta"><h2>Empieza una obra</h2><p>Cada obra lleva su ficha, el estado de las 10 fases del plan de obra, el diario con horas y fotos, el planning, la hoja de visita, el esquema unifilar, el borrador de la memoria técnica y la hoja de replanteo.</p>' +
        '<p>También: pedido de material, parte de seguridad diario, diámetro de tubos y registro antes de tapar con fotos.</p><button class="boton grande" id="o-primera">+ Crear la primera obra</button><div class="botonera"><button class="boton secundario" data-accion="ir" data-a="equipos">🧪 Mis equipos de medida</button><button class="boton secundario" data-accion="ir" data-a="itc">📚 Consulta del REBT</button></div><p class="nota">🔒 Todo se guarda solo en este móvil. Haz copias de seguridad desde «Fuentes y ajustes».</p></div>';
      $('o-primera').addEventListener('click', function () { $('o-nueva').click(); });
      return;
    }
    var abiertos = Array.prototype.map.call(cuerpo.querySelectorAll('details[data-key][open]'), function (d) { return d.dataset.key; });
    var cerrados = Array.prototype.map.call(cuerpo.querySelectorAll('details[data-key]:not([open])'), function (d) { return d.dataset.key; });
    cuerpo.innerHTML = VISTAS[OB.sub](o);
    cuerpo.querySelectorAll('details[data-key]').forEach(function (d) { if (abiertos.indexOf(d.dataset.key) >= 0) d.open = true; else if (cerrados.indexOf(d.dataset.key) >= 0) d.open = false; });
    pintarFotos(cuerpo);
    refrescar();
  }
  function refrescar() { var o = obra(); if (o && REFRESCOS[OB.sub]) REFRESCOS[OB.sub](o); }

  // ---------- 1. Ficha de obra
  VISTAS.ficha = function (o) {
    var h = '<div class="tarjeta"><h2>Ficha de la obra</h2>' + campo('Nombre de la obra', 'ficha.nombre', o) +
      '<div class="fila2">' + campo('Cliente', 'ficha.cliente', o) + campo('Teléfono', 'ficha.telefono', o, { tipo: 'tel' }) + '</div>' +
      '<div class="fila2">' + campo('Correo', 'ficha.correo', o, { tipo: 'email' }) + campo('NIF (opcional)', 'ficha.nif', o) + '</div>' +
      '<div class="fila2">' + campo('Dirección de la obra', 'ficha.direccion', o) + campo('Municipio', 'ficha.municipio', o) + '</div>' +
      '<p class="nota">🔒 Los datos del cliente se quedan en este móvil.</p></div>';
    h += '<div class="tarjeta"><h2>La instalación</h2><div class="fila2">' +
      campo('Tipo de obra', 'ficha.tipo', o, { opciones: [['reforma', 'Reforma integral'], ['nueva', 'Instalación nueva'], ['ampliacion', 'Ampliación o modificación']] }) +
      campo('Vivienda', 'ficha.vivienda', o, { opciones: [['piso', 'Piso en edificio'], ['unifamiliar', 'Unifamiliar']] }) + '</div><div class="fila2">' +
      campo('Potencia prevista (W)', 'ficha.potencia', o, { tipo: 'number' }) +
      campo('Suministro', 'ficha.suministro', o, { opciones: [['mono', 'Monofásico 230 V'], ['tri', 'Trifásico 400 V']] }) + '</div><div class="fila2">' +
      campo('Esquema de conexión a tierra', 'ficha.esquema', o, { opciones: [['TT', 'TT'], ['TN-S', 'TN-S'], ['TN-C-S', 'TN-C-S']] }) +
      campo('Potencia contratada (kW)', 'ficha.potContratada', o, { tipo: 'number' }) + '</div>' +
      campo('CUPS (opcional)', 'ficha.cups', o) + '<div id="of-res" class="mini-res"></div></div>';
    h += '<div class="tarjeta"><h2>Estancias y circuitos de la obra</h2><div id="of-viv" class="mini-res"></div><div class="botonera">' +
      boton('↙ Tomar las de «Vivienda»', 'tomarViv') + boton('↗ Editarlas en «Vivienda»', 'llevarViv', 'suave') + '</div>' +
      '<p class="nota">Las estancias se editan en la pestaña «Vivienda». Después, «Tomar» las copia a esta obra (replanteo, unifilar y memoria).</p></div>';
    h += '<div class="tarjeta"><h2>Fechas</h2><div class="fila2">' + campo('Inicio (visita)', 'ficha.inicio', o, { tipo: 'date' }) +
      campo('Festivos (dd/mm, separados por comas)', 'ficha.festivos', o, { ph: '6/1, 19/3' }) + '</div><p class="nota">El planning salta sábados, domingos y estos festivos.</p></div>';
    h += '<div class="botonera">' + boton('↗ Pasar cliente y dirección a «Presupuesto» y «Verificar»', 'pasarDatos', '') + '</div>';
    return h;
  };
  REFRESCOS.ficha = function (o) {
    var r = vivienda(o), esc_ = O.escalonDe(o.ficha.potencia), doc = O.documentacion(o.ficha.vivienda, o.ficha.potencia);
    var p = Number(o.ficha.potencia) || 0, h = '';
    h += '<b>Documentación:</b> ' + esc(doc.doc) + ' · ' + esc(doc.motivo) + '<span class="ref">' + doc.ref + '</span>';
    h += '<b>Interruptor general:</b> ' + esc_.iga + ' A para ' + n(esc_.p) + ' W<span class="ref">Guía BT-25, Tabla A (escalones de potencia)</span>';
    if (p && p < r.potenciaMinima) h += '<div class="avisos">La potencia prevista (' + n(p) + ' W) es menor que el mínimo de la vivienda (' + n(r.potenciaMinima) + ' W, ' + (r.elevada ? 'electrificación elevada' : 'básica') + ') (ITC-BT-10 ap. 2.2.1 e ITC-BT-25).</div>';
    var pc = Number(o.ficha.potContratada) || 0;
    if (pc && p && pc * 1000 < p) h += '<div class="avisos">La potencia contratada (' + n(pc) + ' kW) es menor que la prevista: puede saltar el limitador. Habla con el cliente sobre ampliarla.</div>';
    $('of-res').innerHTML = h;
    var nombres = nombreEstancias(o.viv.estancias || []);
    $('of-viv').innerHTML = (o.viv.estancias || []).length ? '<b>' + o.viv.estancias.length + ' estancias</b> (' + nombres.map(esc).join(', ') + ') · ' + n(o.viv.superficie) + ' m² · ' +
      (r.elevada ? 'electrificación elevada' : 'electrificación básica') + ' · ' + r.circuitos.length + ' circuitos (' + r.circuitos.map(function (c) { return c.id; }).join(', ') + ') · ' + r.diferenciales + ' diferenciales' : 'Sin estancias: tómalas de «Vivienda».';
  };

  // ---------- 2. Fases
  var HERR = {
    1: [['visita', '🔎 Hoja de visita'], ['tab:vivienda', '🏠 Vivienda'], ['tab:secciones', '📏 Secciones'], ['unifilar', '⚡ Unifilar'], ['memoria', '📄 Memoria técnica'], ['tab:presupuesto', '💶 Presupuesto']],
    2: [['replanteo', '📐 Hoja de replanteo'], ['pedido', '📦 Pedido de material']], 3: [['seguridad', '🦺 Parte de seguridad'], ['pedido', '📦 Pedido'], ['diario', '📓 Diario']],
    4: [['seguridad', '🦺 Parte de seguridad'], ['diario', '📓 Diario y fotos']], 5: [['tubos', '⭕ Tubos'], ['tapar', '🧱 Antes de tapar'], ['seguridad', '🦺 Parte de seguridad']],
    6: [['seguridad', '🦺 Parte de seguridad'], ['pedido', '📦 Pedido'], ['diario', '📓 Diario']], 7: [['cuadro', '🔌 Cuadro y rótulos'], ['unifilar', '⚡ Unifilar'], ['tab:protecciones', '🛡️ Protecciones']], 8: [['bano', '🛁 Baño: volúmenes'], ['diario', '📓 Diario']],
    9: [['entrega', '✅ Verificaciones de la obra'], ['tab:verificaciones', '✅ Verificar'], ['equipos', '🧪 Equipos de medida']], 10: [['entrega', '🤝 Entrega y documentos'], ['memoria', '📄 Memoria técnica'], ['unifilar', '⚡ Unifilar']]
  };
  VISTAS.fases = function (o) {
    var p = plan(o), hd = O.horasDiario(o.diario, o.plan.jornadas);
    var hechas = O.FASES.filter(function (f) { return fase(o, f.n).estado === 'hecha'; }).length;
    var h = '<div class="resultado"><div>Avance de la obra</div><div class="grande-res">' + hechas + ' de 10 fases</div><div class="barra"><i style="width:' + (hechas * 10) + '%"></i></div>' +
      '<p class="nota">Horas en el diario: oficial ' + n(hd.total.oficial, 1) + ' h · ayudante ' + n(hd.total.ayudante, 1) + ' h · previstas ' + n(hd.total.previstas, 1) + ' h por persona.</p></div>';
    var enCurso = O.FASES.some(function (f) { return fase(o, f.n).estado === 'curso'; });
    var primeraPend = O.FASES.filter(function (f) { return fase(o, f.n).estado === 'pendiente'; })[0];
    O.FASES.forEach(function (f, i) {
      var st = fase(o, f.n), pf = p && p.fases[i], hf = hd.filas[i];
      var abrir = st.estado === 'curso' || (!enCurso && primeraPend === f);
      var marcados = f.control.filter(function (c, j) { return st.checks[j]; }).length;
      h += '<details data-key="fase-' + f.n + '" class="tarjeta fase fase-' + st.estado + '" style="--c:' + f.color + '"' + (abrir ? ' open' : '') + '><summary><h2><span class="num-fase">' + f.n + '</span>' + esc(f.nombre) + '</h2>' +
        '<div class="fase-linea"><span class="etq ' + (st.estado === 'hecha' ? 'ok' : st.estado === 'curso' ? 'ojo' : '') + '">' + O.ESTADOS[st.estado] + '</span> ' +
        (pf && pf.inicio ? fechaCorta(pf.inicio) + ' → ' + fechaCorta(pf.fin) : '') + ' · ' + n(o.plan.jornadas[i]) + ' jorn.' + (hf.oficial ? ' · ' + n(hf.oficial, 1) + ' h hechas' : '') + ' · control ' + marcados + '/' + f.control.length + '</div></summary>';
      h += campo('Estado', 'fases.' + f.n + '.estado', o, { opciones: [['pendiente', 'Pendiente'], ['curso', 'En curso'], ['hecha', 'Hecha']], repinta: true });
      h += '<div class="botonera">' + HERR[f.n].map(function (t) { return boton(t[1], 'ir', 'mini secundario', ' data-a="' + t[0] + '"'); }).join('') + '</div>';
      h += '<h3>Control antes de darla por terminada</h3><div class="marcas">' + f.control.map(function (c, j) { return campo(esc(c), 'fases.' + f.n + '.checks.' + j, o, { tipo: 'check', repinta: true }); }).join('') + '</div>';
      if (marcados === f.control.length && st.estado !== 'hecha') h += '<p class="etq ok">✔ Control completo: ya puedes darla por hecha.</p>';
      h += campo('Notas', 'fases.' + f.n + '.nota', o, { tipo: 'area', filas: 2 }) + '</details>';
    });
    return h;
  };

  // ---------- 3. Planning
  VISTAS.planning = function (o) {
    var jp = C.jornadasPresupuesto();
    var h = '<div class="tarjeta"><h2>Jornadas y esperas por fase</h2><p class="nota">«Espera» son las jornadas laborables antes de empezar la fase: aceptación del presupuesto, tapado de rozas por el albañil, pintura… Se cuenta por medias jornadas.</p>' +
      '<div class="plan cab"><span>Fase</span><span>Jornadas</span><span>Espera</span></div>';
    O.FASES.forEach(function (f, i) {
      h += '<div class="plan"><span><i class="punto" style="background:' + f.color + '"></i>' + f.n + '. ' + esc(f.nombre) + (f.oficina ? ' <small>(oficina)</small>' : '') + '</span>' +
        '<input type="number" step="0.5" min="0" data-o="plan.jornadas.' + i + '" data-tipo="num" value="' + esc(o.plan.jornadas[i]) + '">' +
        '<input type="number" step="0.5" min="0" data-o="plan.esperas.' + i + '" data-tipo="num" value="' + esc(o.plan.esperas[i]) + '"></div>';
    });
    h += '<div class="botonera">' + (jp ? boton('Repartir las ' + n(jp, 1) + ' jornadas del presupuesto', 'repartir', 'mini secundario', ' data-j="' + jp + '"') : '') + boton('Volver al plan de partida', 'planPartida', 'mini suave') + '</div></div>';
    h += '<div id="op-res" class="resultado"></div><button class="boton grande" data-accion="pdfPlanning">📄 Ver y guardar el planning</button>';
    return h;
  };
  REFRESCOS.planning = function (o) {
    var p = plan(o);
    if (!p) { $('op-res').innerHTML = '<p>Pon la fecha de inicio en la ficha de la obra.</p>'; return; }
    $('op-res').innerHTML = '<div>Fin previsto</div><div class="grande-res">' + fechaCorta(p.fin) + '</div><p class="nota">' + n(p.jornadasObra, 1) + ' jornadas en obra · inicio ' + fechaCorta(p.fases[0].inicio) + '</p>' + gantt(p);
  };
  function gantt(p) {
    var tot = Math.max(1, p.mediosDias);
    var h = '<div class="gantt">';
    p.fases.forEach(function (f, i) {
      var F = O.FASES[i];
      h += '<div class="g-fila"><span class="g-n">' + F.n + '. ' + esc(F.nombre) + '</span><span class="g-pista">' + (f.inicio ? '<i style="left:' + (f.desde / tot * 100) + '%;width:' + Math.max(1.2, (f.hasta - f.desde) / tot * 100) + '%;background:' + F.color + '"></i>' : '') + '</span>' +
        '<span class="g-f">' + (f.inicio ? fechaCorta(f.inicio) + (f.fin.fecha !== f.inicio.fecha || f.fin.tarde !== f.inicio.tarde ? ' → ' + fechaCorta(f.fin) : '') : '—') + '</span></div>';
    });
    return h + '</div>';
  }

  // ---------- 4. Diario
  var borrador = { fecha: hoy, fase: '', hOf: 8, hAy: 8, texto: '', fotos: [] };
  VISTAS.diario = function (o) {
    var faseActual = O.FASES.filter(function (f) { return fase(o, f.n).estado === 'curso'; })[0];
    if (!borrador.fase) borrador.fase = faseActual ? faseActual.n : 1;
    var h = '<div class="tarjeta"><h2>Nueva entrada</h2><div class="fila2"><label>Fecha<input type="date" id="od-fecha" value="' + esc(borrador.fecha) + '"></label>' +
      '<label>Fase<select id="od-fase">' + O.FASES.map(function (f) { return '<option value="' + f.n + '"' + (Number(borrador.fase) === f.n ? ' selected' : '') + '>' + f.n + '. ' + esc(f.nombre) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="fila2"><label>Horas del oficial<input type="number" step="0.5" min="0" id="od-hof" value="' + esc(borrador.hOf) + '"></label><label>Horas del ayudante<input type="number" step="0.5" min="0" id="od-hay" value="' + esc(borrador.hAy) + '"></label></div>' +
      '<label>Qué se ha hecho, incidencias y material usado<textarea id="od-texto" rows="3">' + esc(borrador.texto) + '</textarea></label>' +
      galeria('borrador', borrador.fotos, true) + '<button class="boton grande" data-accion="anadirDiario">+ Añadir al diario</button></div>';
    var lista = (o.diario || []).slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0; });
    h += '<div class="tarjeta"><h2>Diario de obra (' + lista.length + ')</h2>' + (lista.map(function (d) {
      var F = O.FASES[(Number(d.fase) || 1) - 1];
      return '<div class="entrada" style="--c:' + F.color + '"><div class="cab"><b>' + esc(fechaEs(d.fecha)) + '</b> · <span class="etq" style="background:' + F.color + '22;color:' + F.color + '">' + F.n + '. ' + esc(F.nombre) + '</span> · ' + n(d.hOf || 0, 1) + ' h + ' + n(d.hAy || 0, 1) + ' h' +
        '<button class="boton mini suave" data-accion="borrarDiario" data-id="' + esc(d.id) + '">✕</button></div><p>' + esc(d.texto).replace(/\n/g, '<br>') + '</p>' + galeria('diario.' + o.diario.indexOf(d) + '.fotos', d.fotos, true) + '</div>';
    }).join('') || '<p class="nota">Todavía no hay entradas.</p>') + '</div>';
    h += '<div id="od-res" class="resultado"></div><button class="boton grande" data-accion="pdfDiario">📄 Ver y guardar el diario</button>';
    return h;
  };
  REFRESCOS.diario = function (o) {
    var hd = O.horasDiario(o.diario, o.plan.jornadas);
    var h = '<div>Horas hechas frente a previstas</div><div class="tabla-scroll"><table class="t"><tr><th>Fase</th><th class="num">Oficial</th><th class="num">Ayudante</th><th class="num">Previstas</th><th class="num">Desvío</th></tr>';
    hd.filas.forEach(function (f) { if (!f.oficial && !f.ayudante) return; h += '<tr><td>' + f.n + '. ' + esc(f.nombre) + '</td><td class="num">' + n(f.oficial, 1) + '</td><td class="num">' + n(f.ayudante, 1) + '</td><td class="num">' + n(f.previstas, 1) + '</td><td class="num ' + (f.desvio > 0 ? 'mal' : 'ok') + '">' + (f.desvio > 0 ? '+' : '') + n(f.desvio, 1) + '</td></tr>'; });
    var conHoras = hd.filas.filter(function (f) { return f.oficial || f.ayudante; });
    var dTot = conHoras.reduce(function (s, f) { return s + f.desvio; }, 0);
    h += '<tr class="marcada"><td>Total</td><td class="num">' + n(hd.total.oficial, 1) + '</td><td class="num">' + n(hd.total.ayudante, 1) + '</td><td class="num">' + n(hd.total.previstas, 1) + '</td><td class="num ' + (dTot > 0 ? 'mal' : 'ok') + '">' + (dTot > 0 ? '+' : '') + n(dTot, 1) + '</td></tr></table></div><p class="nota">Previstas: jornadas del planning × 8 h por persona. El desvío compara las horas del oficial solo en las fases con horas apuntadas.</p>';
    $('od-res').innerHTML = h;
    ['od-fecha', 'od-fase', 'od-hof', 'od-hay', 'od-texto'].forEach(function (id) {
      $(id).oninput = $(id).onchange = function () { borrador.fecha = $('od-fecha').value; borrador.fase = Number($('od-fase').value); borrador.hOf = $('od-hof').value; borrador.hAy = $('od-hay').value; borrador.texto = $('od-texto').value; };
    });
  };

  // ---------- 5. Hoja de visita
  var ITEMS = [
    ['cgp', 'Caja general de protección, contador y cuarto de contadores', 'Ubicación, estado, fusibles y espacio para el contador.'],
    ['di', 'Derivación individual', 'Sección, material, conductor de protección y tubo.'],
    ['tierra', 'Toma de tierra del edificio', '¿Existe? ¿Llega a la vivienda? Medida si se puede.'],
    ['cuadro', 'Cuadro existente', 'IGA, diferenciales, automáticos, estado y espacio.'],
    ['interior', 'Instalación interior existente', 'Cables, tubos, cajas y mecanismos.'],
    ['banos', 'Baños', 'Equipotencialidad, volúmenes y tomas.'],
    ['acceso', 'Acceso, horarios y comunidad', 'Aparcamiento, ascensor, zonas comunes y avisos.']
  ];
  var NEC = [['aire', 'Aire acondicionado (C9)'], ['calefaccion', 'Calefacción eléctrica (C8)'], ['secadora', 'Secadora independiente (C10)'], ['automatizacion', 'Domótica o seguridad (C11)'], ['ve', 'Recarga de coche eléctrico, unifamiliar (C13)'], ['masElectro', 'Más electrodomésticos de los básicos']];
  var EST_ITEM = [['', '—'], ['bien', '✔ Bien'], ['revisar', '⚠ Revisar'], ['mal', '✘ Mal o no existe'], ['na', 'No aplica']];
  VISTAS.visita = function (o) {
    var v = o.visita, h = '<p class="ayuda">Fase 1. Lo que hay que ver antes de presupuestar. Cada punto con su estado, nota y fotos.</p>';
    ITEMS.forEach(function (it) {
      var base = 'visita.items.' + it[0];
      v.items[it[0]] = v.items[it[0]] || { estado: '', nota: '', fotos: [] };
      var st = v.items[it[0]].estado;
      h += '<div class="tarjeta item-visita est-' + (st || 'nada') + '"><h2>' + esc(it[1]) + '</h2><p class="nota">' + esc(it[2]) + '</p>' +
        campo('Estado', base + '.estado', o, { opciones: EST_ITEM, repinta: true });
      if (it[0] === 'di') {
        h += '<div class="fila2">' + campo('Sección existente (mm²)', 'visita.diS', o, { tipo: 'number' }) + campo('Longitud (m)', 'visita.diL', o, { tipo: 'number' }) + '</div><div class="fila2">' +
          campo('Contadores', 'visita.diLinea', o, { opciones: [['di1', 'Totalmente concentrados (1 %)'], ['di05', 'En más de un lugar (0,5 %)'], ['di15', 'Un único usuario, sin LGA (1,5 %)']] }) +
          campo('Material', 'visita.diMat', o, { opciones: [['cu', 'Cobre'], ['al', 'Aluminio']] }) + '</div><div id="ov-di" class="mini-res"></div>';
      }
      if (it[0] === 'tierra') h += '<div class="fila2">' + campo('Resistencia medida (Ω)', 'visita.tierraR', o, { tipo: 'number' }) + campo('El edificio tiene pararrayos', 'visita.pararrayos', o, { tipo: 'check' }) + '</div><div id="ov-tierra" class="mini-res"></div>';
      if (it[0] === 'cuadro') h += campo('IGA existente (A)', 'visita.igaExist', o, { tipo: 'number' }) + '<div id="ov-cuadro" class="mini-res"></div>';
      h += campo('Nota', base + '.nota', o, { tipo: 'area', filas: 2 }) + galeria(base + '.fotos', v.items[it[0]].fotos, true) + '</div>';
    });
    h += '<div class="tarjeta"><h2>Necesidades del cliente</h2><div class="marcas">' + NEC.map(function (x) { return campo(x[1], 'visita.nec.' + x[0], o, { tipo: 'check' }); }).join('') + '</div>' +
      '<div class="botonera">' + boton('↗ Llevar estas necesidades a la obra y a «Vivienda»', 'necViv', 'mini secundario') + '</div>' +
      campo('Observaciones (aparatos de cocina, climatización, termo, iluminación deseada…)', 'visita.obs', o, { tipo: 'area', filas: 3 }) + '</div>';
    h += '<button class="boton grande" data-accion="pdfVisita">📄 Ver y guardar el informe de la visita</button>';
    return h;
  };
  REFRESCOS.visita = function (o) {
    var v = o.visita;
    if ($('ov-di')) {
      if (!Number(v.diL)) $('ov-di').innerHTML = 'Escribe la longitud para calcular la sección necesaria con ' + n(Number(o.ficha.potencia) || 0) + ' W.';
      else {
        var d = O.comprobarDI({ potencia: o.ficha.potencia, longitud: v.diL, linea: v.diLinea, sistema: o.ficha.suministro, material: v.diMat, sExistente: v.diS });
        $('ov-di').innerHTML = 'Necesaria para ' + n(Number(o.ficha.potencia) || 0) + ' W: <b>' + (d.necesaria != null ? sec(d.necesaria) + ' mm²' : 'sin solución') + '</b> (caída ≤ ' + n(d.calculo.pct) + ' %) ' +
          (d.ok == null ? '' : d.ok ? '<span class="etq ok">✔ La existente vale</span>' : '<span class="etq mal">✘ Hay que cambiarla</span>') + '<span class="ref">' + esc(d.ref) + '</span>';
      }
    }
    if ($('ov-tierra')) {
      var t = O.comprobarTierra(v.tierraR, 30, v.pararrayos);
      $('ov-tierra').innerHTML = t.R == null ? 'Sin medida.' : 'Máximo con diferencial de 30 mA: ' + n(t.max, 0) + ' Ω ' + (t.ok ? '<span class="etq ok">✔</span>' : '<span class="etq mal">✘</span>') + ' · recomendado ≤ ' + t.practico + ' Ω ' + (t.okPractico ? '<span class="etq ok">✔</span>' : '<span class="etq ojo">mejorable</span>') + '<span class="ref">' + esc(t.ref) + '</span>';
    }
    if ($('ov-cuadro')) {
      var ig = Number(v.igaExist), need = O.escalonDe(o.ficha.potencia).iga;
      $('ov-cuadro').innerHTML = ig ? (ig >= need ? '<span class="etq ok">✔ Suficiente para ' + n(Number(o.ficha.potencia)) + ' W (' + need + ' A)</span>' : '<span class="etq mal">✘ Para ' + n(Number(o.ficha.potencia)) + ' W hace falta un IGA de ' + need + ' A</span>') + '<span class="ref">Guía BT-25, Tabla A</span>' : '';
    }
  };

  // ---------- 6. Unifilar
  VISTAS.unifilar = function (o) {
    var q = cuadroDe(o);
    var h = '<div class="tarjeta"><h2>Datos del cuadro</h2><div class="fila2">' +
      campo('Diferenciales (mínimo ' + q.r.diferenciales + ')', 'cuadro.nDif', o, { tipo: 'number', ph: String(q.r.diferenciales) }) + campo('Protector de sobretensiones', 'cuadro.sobretensiones', o, { tipo: 'check' }) + '</div><div class="fila2">' +
      campo('Derivación individual (mm²)', 'cuadro.diS', o, { tipo: 'number', ph: q.di.s ? String(q.di.s) : '' }) + campo('Longitud de la DI (m)', 'cuadro.diL', o, { tipo: 'number', ph: o.visita.diL ? String(o.visita.diL) : '' }) + '</div>' +
      '<p class="nota">Si dejas la sección en blanco, se usa la de la hoja de visita. El IGA sale de la potencia prevista. Hasta 5 circuitos por diferencial, y el alumbrado y las tomas en diferenciales distintos.</p></div>';
    h += '<div class="tarjeta lienzo" id="ou-svg"></div><div id="ou-res" class="resultado"></div><button class="boton grande" data-accion="pdfUnifilar">📄 Ver y guardar el unifilar</button>';
    return h;
  };
  REFRESCOS.unifilar = function (o) {
    var q = cuadroDe(o);
    if (!q.r.circuitos.length) { $('ou-svg').innerHTML = '<p>La obra no tiene estancias: tómalas de «Vivienda» en la ficha.</p>'; $('ou-res').innerHTML = ''; return; }
    $('ou-svg').innerHTML = O.unifilarSVG(datosUnifilar(o));
    var h = '<div>Reparto en diferenciales</div><div class="tabla-scroll"><table class="t"><tr><th>Diferencial</th><th>Circuitos</th><th class="num">Σ calibres</th></tr>';
    q.grupos.forEach(function (g, i) { h += '<tr><td>ID ' + (i + 1) + (g.exclusivo ? ' (exclusivo)' : '') + '</td><td>' + g.circuitos.map(function (c) { return c.id + ' ' + (c.pia ? c.pia + ' A' : ''); }).join(' · ') + '</td><td class="num">' + n(g.suma) + ' A</td></tr>'; });
    h += '</table></div>';
    if (Number(o.cuadro.nDif) && Number(o.cuadro.nDif) < q.r.diferenciales) h += '<div class="avisos">Has puesto ' + o.cuadro.nDif + ' diferenciales, pero hacen falta al menos ' + q.r.diferenciales + ' (uno por cada cinco circuitos, ITC-BT-25 ap. 2.3.2).</div>';
    var nmod = 2 + (o.cuadro.sobretensiones ? 2 : 0) + q.grupos.length * 2 + q.r.circuitos.length * (o.ficha.suministro === 'tri' ? 2 : 1);
    h += '<p class="nota">Módulos aproximados: ' + nmod + ' (IGA 2, protector 2, diferenciales 2 cada uno, automáticos 1P+N 1 cada uno). Deja reserva para ampliaciones.</p>';
    $('ou-res').innerHTML = h;
  };

  // ---------- 7. Memoria técnica (borrador)
  function descripcionDef(o) {
    var r = vivienda(o), f = o.ficha;
    return 'Instalación eléctrica interior de ' + (f.vivienda === 'unifamiliar' ? 'vivienda unifamiliar' : 'vivienda en edificio') + ' de ' + n(Number(o.viv.superficie) || 0) + ' m² útiles (' +
      { reforma: 'reforma integral', nueva: 'instalación nueva', ampliacion: 'ampliación o modificación' }[f.tipo] + '), con grado de electrificación ' + (r.elevada ? 'elevado' : 'básico') +
      ' y potencia prevista de ' + n(Number(f.potencia) || 0) + ' W, suministro ' + (f.suministro === 'tri' ? 'trifásico a 400/230 V' : 'monofásico a 230 V') + ' y esquema ' + f.esquema + '. ' +
      'Conductores de cobre con aislamiento de 450/750 V bajo tubo empotrado, ' + r.circuitos.length + ' circuitos según la ITC-BT-25 y cuadro general con interruptor general automático, ' +
      'protección diferencial de 30 mA' + (o.cuadro.sobretensiones ? ', protector contra sobretensiones' : '') + ' y toma de tierra.';
  }
  function receptoresDef(o) {
    var nec = o.visita.nec || {}, l = ['Alumbrado general', 'Tomas de uso general y frigorífico', 'Cocina y horno', 'Lavadora, lavavajillas y termo eléctrico'];
    if (nec.aire || o.viv.aire) l.push('Aire acondicionado: ' + n(Number(o.viv.potAire) || 0) + ' W');
    if (nec.calefaccion || o.viv.calefaccion) l.push('Calefacción eléctrica: ' + n(Number(o.viv.potCalefaccion) || 0) + ' W');
    if (nec.secadora || o.viv.secadora) l.push('Secadora');
    return l.join('\n');
  }
  VISTAS.memoria = function (o) {
    var r = vivienda(o);
    var h = '<p class="ayuda">Borrador con los datos de la obra, ordenado como pide la ITC-BT-04 ap. 2.2. Cada Comunidad Autónoma tiene su modelo: pasa estos datos al impreso oficial.</p>';
    h += '<div class="tarjeta"><h2>Textos</h2>' + campo('Pequeña memoria descriptiva', 'memoria.descripcion', o, { tipo: 'area', filas: 6 }) + boton('Escribirla con los datos de la obra', 'descDef', 'mini suave') +
      campo('Receptores previstos y su potencia (uno por línea)', 'memoria.receptores', o, { tipo: 'area', filas: 5 }) + boton('Rellenar con las necesidades', 'recDef', 'mini suave') + '</div>';
    h += '<div class="tarjeta"><h2>Longitud de cada circuito (m)</h2><p class="nota">Hasta el punto más alejado. Sirve para la caída de tensión (ITC-BT-25 ap. 3, 3 % como máximo).</p><div class="longs">' +
      r.circuitos.map(function (c) { var v = o.longitudes[c.id]; return '<label>' + esc(c.id) + '<input type="number" min="0" step="0.5" data-o="longitudes.' + esc(c.id) + '" data-tipo="num" value="' + esc(v == null ? '' : v) + '" placeholder="' + (O.LONG_DEF[c.tipo] || 15) + '"></label>'; }).join('') + '</div><div id="om-res" class="mini-res"></div></div>';
    h += '<button class="boton grande" data-accion="pdfMemoria">📄 Ver y guardar el borrador de la memoria</button>';
    return h;
  };
  REFRESCOS.memoria = function (o) {
    var r = vivienda(o), cal = O.calculosCircuitos(r.circuitos, o.longitudes);
    var malos = cal.filter(function (c) { return c.ok === false; });
    $('om-res').innerHTML = malos.length ? '<div class="avisos">Con esas longitudes no cumplen la caída del 3 %: ' + malos.map(function (c) { return c.id + ' (' + n(c.cdt, 2) + ' %, necesita ' + sec(c.sNecesaria) + ' mm²)'; }).join(' · ') + '</div>' : '<span class="etq ok">✔ Todos los circuitos cumplen la caída del 3 %</span>';
  };

  // ---------- 8. Replanteo
  VISTAS.replanteo = function (o) {
    var est = o.viv.estancias || [], nombres = nombreEstancias(est), op = opViv(o.viv);
    if (!est.length) return '<div class="tarjeta"><p>La obra no tiene estancias: tómalas de «Vivienda» en la ficha.</p></div>';
    var h = '<p class="ayuda">Fase 2. Puntos por estancia con su altura. Se comparan con los mínimos de la ITC-BT-25 (Tabla 2).</p><div id="or-res" class="resultado"></div>';
    est.forEach(function (e, i) {
      if (!o.replanteo[i]) o.replanteo[i] = O.replanteoInicial(e, op);
      h += '<div class="tarjeta"><h2>' + esc(nombres[i]) + (e.superficie ? ' · ' + n(e.superficie) + ' m²' : '') + (e.longitud ? ' · ' + n(e.longitud) + ' m' : '') + '</h2><div id="or-est-' + i + '"></div>';
      o.replanteo[i].forEach(function (p, j) {
        var b = 'replanteo.' + i + '.' + j + '.';
        h += '<div class="rep"><label class="r-c">Circ.<input data-o="' + b + 'circuito" value="' + esc(p.circuito) + '"></label><label class="r-m">Mecanismo<input data-o="' + b + 'mecanismo" value="' + esc(p.mecanismo) + '"></label>' +
          '<label class="r-n">N.º<input type="number" min="0" data-o="' + b + 'n" data-tipo="num" value="' + esc(p.n) + '"></label><label class="r-a">Altura<input data-o="' + b + 'altura" value="' + esc(p.altura) + '"></label>' +
          '<button class="quitar r-q" data-accion="quitarPunto" data-i="' + i + '" data-j="' + j + '" aria-label="Quitar">✕</button></div>';
      });
      h += '<div class="botonera">' + boton('+ Punto', 'anadirPunto', 'mini secundario', ' data-i="' + i + '"') + boton('Volver a los mínimos', 'minimosEst', 'mini suave', ' data-i="' + i + '"') + '</div></div>';
    });
    h += '<div class="tarjeta aviso"><h2>Al marcar en obra</h2><ul class="lista">' +
      '<li>Cuadro: dispositivos entre 1,4 y 2 m del suelo (ITC-BT-17 ap. 1.1).</li>' +
      '<li>Tubos empotrados: es conveniente que los horizontales vayan a 50 cm como máximo del suelo o del techo y los verticales a 20 cm como máximo de las esquinas (ITC-BT-21 ap. 2.3).</li>' +
      '<li>Baños: tomas de corriente solo fuera de los volúmenes 0, 1 y 2, es decir, a más de 0,6 m del borde de la bañera o ducha, y con diferencial de 30 mA (ITC-BT-27 ap. 2.1 y Tabla 1).</li>' +
      '<li>Cocina: tomas de C5 sobre la encimera, fuera de 0,5 m del fregadero y de la placa (ITC-BT-25, Tabla 2).</li>' +
      '<li>Las alturas de mecanismos y tomas no las fija el REBT: son las habituales; respeta las que pida el cliente o la normativa de accesibilidad.</li></ul></div>';
    h += '<button class="boton grande" data-accion="pdfReplanteo">📄 Ver y guardar la hoja de replanteo para firmar</button>';
    return h;
  };
  REFRESCOS.replanteo = function (o) {
    var est = o.viv.estancias || [], op = opViv(o.viv), nombres = nombreEstancias(est), faltan = [];
    est.forEach(function (e, i) {
      var c = O.comprobarReplanteo(e, o.replanteo[i], op), el = $('or-est-' + i);
      if (el) el.innerHTML = c.ok ? '<span class="etq ok">✔ Cumple los mínimos</span>' : '<div class="avisos">Faltan: ' + c.faltan.map(function (f) { return esc(f.circuito + ' ' + f.mecanismo) + ' (' + f.previsto + ' de ' + f.minimo + ')'; }).join(' · ') + '</div>';
      if (!c.ok) faltan.push(nombres[i]);
    });
    var tot = 0; est.forEach(function (e, i) { (o.replanteo[i] || []).forEach(function (p) { tot += Number(p.n) || 0; }); });
    if ($('or-res')) $('or-res').innerHTML = '<div>Replanteo</div><div class="grande-res">' + (faltan.length ? '✘ ' + faltan.length + (faltan.length === 1 ? ' estancia' : ' estancias') + ' por debajo del mínimo' : '✔ Todo cumple') + '</div><p class="nota">' + tot + ' elementos en ' + est.length + ' estancias.' + (faltan.length ? ' Revisa: ' + faltan.map(esc).join(', ') + '.' : '') + '</p>';
  };


  // ============================================================ TANDA 2 · seguridad y montaje
  function faseEnCurso(o) { var f = O.FASES.filter(function (x) { return fase(o, x.n).estado === 'curso'; })[0]; return f ? f.n : 3; }

  // ---------- 9. Seguridad (RD 614/2001)
  function nuevoParte(o) { return { id: 'p' + Date.now().toString(36), fecha: hoy, fase: faseEnCurso(o), lugar: '', trabajadores: '', sinTension: true, reglas: {}, riesgos: {}, epis: {}, repuesta: {}, notas: '' }; }
  VISTAS.seguridad = function (o) {
    var h = '<div class="tarjeta aviso"><h2>Las cinco reglas de oro</h2><p class="nota">Para trabajar sin tensión, en este orden. Hasta completarlas, la instalación se considera en tensión.</p><ol class="lista reglas">' +
      O.REGLAS.map(function (r) { return '<li><b>' + esc(r.titulo) + '.</b> ' + esc(r.texto) + '</li>'; }).join('') + '</ol><span class="ref">RD 614/2001, anexo II, A.1. Las maniobras para quitar y dar tensión, por trabajadores autorizados.</span>' +
      '<h3>Al terminar, para dar tensión</h3><ol class="lista">' + O.REPOSICION.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol><span class="ref">RD 614/2001, anexo II, A.2</span></div>';
    h += '<div class="botonera">' + boton('+ Parte de seguridad de hoy', 'nuevoParte', '') + '</div>';
    var partes = o.seguridad.partes;
    if (!partes.length) h += '<div class="tarjeta"><p>Haz un parte cada día de obra: riesgos de ese día, medidas, equipos de protección y las cinco reglas. Se firma y se guarda en PDF.</p></div>';
    partes.slice().reverse().forEach(function (p) {
      var i = partes.indexOf(p), b = 'seguridad.partes.' + i + '.', F = O.FASES[(Number(p.fase) || 1) - 1];
      h += '<details class="tarjeta" data-key="parte-' + esc(p.id) + '"' + (i === partes.length - 1 ? ' open' : '') + ' style="--c:' + F.color + '"><summary><h2>Parte del ' + esc(fechaEs(p.fecha)) + '</h2><div class="fase-linea" id="os-est-' + i + '"></div></summary>';
      h += '<div class="fila2">' + campo('Fecha', b + 'fecha', o, { tipo: 'date', repinta: true }) + campo('Fase', b + 'fase', o, { opciones: O.FASES.map(function (f) { return [f.n, f.n + '. ' + f.nombre]; }), repinta: true }) + '</div>' +
        '<div class="fila2">' + campo('Lugar o zona', b + 'lugar', o, { ph: 'Cocina y baño' }) + campo('Trabajadores', b + 'trabajadores', o, { ph: 'Nombres' }) + '</div>';
      h += campo('Hoy se trabaja sin tensión en la instalación', b + 'sinTension', o, { tipo: 'check', repinta: true });
      if (p.sinTension !== false) h += '<h3>Cinco reglas, comprobadas</h3><div class="marcas">' + O.REGLAS.map(function (r) { return campo('<span>' + r.n + '. ' + esc(r.titulo) + (r.n === 4 ? ' <small class="ref-c">(si puede haber realimentación o tensión inducida)</small>' : '') + '</span>', b + 'reglas.' + r.n, o, { tipo: 'check' }); }).join('') + '</div>';
      h += '<h3>Riesgos de hoy y medidas</h3><div class="marcas riesgos">' + O.RIESGOS.map(function (r) { return campo('<span><b>' + esc(r.riesgo) + '</b><small>' + esc(r.medidas) + '</small></span>', b + 'riesgos.' + r.clave, o, { tipo: 'check' }); }).join('') + '</div>';
      h += '<h3>Equipos de protección que se llevan</h3><div class="marcas dos">' + Object.keys(O.EPIS).map(function (k) { return campo(esc(O.EPIS[k]), b + 'epis.' + k, o, { tipo: 'check' }); }).join('') + '</div>';
      h += '<div id="os-res-' + i + '" class="mini-res"></div>';
      h += '<h3>Al acabar: tensión repuesta en orden</h3><div class="marcas">' + O.REPOSICION.map(function (t, j) { return campo(esc(t), b + 'repuesta.' + j, o, { tipo: 'check' }); }).join('') + '</div>';
      h += campo('Notas (incidencias, coordinación con otros oficios)', b + 'notas', o, { tipo: 'area', filas: 2 });
      h += '<div class="botonera">' + boton('📄 PDF para firmar', 'pdfParte', 'mini', ' data-i="' + i + '"') + boton('✕ Borrar parte', 'borrarParte', 'mini suave', ' data-i="' + i + '"') + '</div></details>';
    });
    h += '<p class="nota">Esta hoja ayuda a preparar el trabajo de cada día. No sustituye a la evaluación de riesgos de la empresa ni, si la obra lo pide, al plan de seguridad y salud.</p>';
    return h;
  };
  REFRESCOS.seguridad = function (o) {
    o.seguridad.partes.forEach(function (p, i) {
      var r = O.revisarParte(p), el = $('os-res-' + i), est = $('os-est-' + i);
      var h = '';
      if (r.faltanReglas.length) h += '<div class="avisos">Faltan reglas por comprobar: ' + r.faltanReglas.join(', ') + '. Hasta entonces la instalación está en tensión.</div>';
      if (r.faltanEpis.length) h += '<div class="avisos">Con esos riesgos hacen falta: ' + r.faltanEpis.map(function (e) { return esc(O.EPIS[e]); }).join(' · ') + '.</div>';
      if (!r.nRiesgos) h += '<p class="nota">Marca los riesgos del trabajo de hoy.</p>';
      if (r.ok) h += '<span class="etq ok">✔ Parte completo</span>';
      if (el) el.innerHTML = h;
      if (est) est.innerHTML = r.ok ? '<span class="etq ok">Completo</span>' : '<span class="etq ojo">Sin completar</span>';
    });
  };

  // ---------- 10. Pedido de material
  function puntosPorEstancia(o) { var op = opViv(o.viv); return (o.viv.estancias || []).map(function (e, i) { return o.replanteo[i] || O.replanteoInicial(e, op); }); }
  function pedido(o) {
    var q = cuadroDe(o);
    return O.pedidoMaterial({ circuitos: q.r.circuitos, estancias: puntosPorEstancia(o), longitudes: o.longitudes, grupos: q.grupos, iga: q.iga, difCalibre: q.difCalibre,
      sobretensiones: !!o.cuadro.sobretensiones, suministro: o.ficha.suministro, di: q.di, hiloMando: !!o.pedido.hiloMando });
  }
  function cantidadPedido(o, l) { var a = o.pedido.ajustes[l.clave]; return a === '' || a == null ? l.n : Number(a); }
  VISTAS.pedido = function (o) {
    if (!(o.viv.estancias || []).length) return '<div class="tarjeta"><p>La obra no tiene estancias: tómalas de «Vivienda» en la ficha.</p></div>';
    var p = pedido(o);
    var h = '<p class="ayuda">Fases 2 a 5. Lista de material sacada del replanteo, de los circuitos y del cuadro. Es una estimación: corrige las cantidades y marca lo que vaya llegando.</p>';
    h += '<div class="tarjeta"><h2>Ajustes</h2>' + campo('La derivación individual lleva hilo de mando (contador sin telegestión)', 'pedido.hiloMando', o, { tipo: 'check', repinta: true }) +
      '<p class="nota">Tubo: longitud de cada circuito (pestaña «Memoria») + ' + 3 + ' m por punto + 10 %. Cable: fase, neutro y protección por cada metro de tubo + 15 %.</p>' + boton('↗ Longitudes de los circuitos', 'ir', 'mini secundario', ' data-a="memoria"') + '</div>';
    var grupo = '';
    h += '<div class="tarjeta"><h2>Material</h2>';
    p.lineas.forEach(function (l) {
      if (l.grupo !== grupo) { grupo = l.grupo; h += '<h3>' + esc(grupo) + '</h3>'; }
      var aj = o.pedido.ajustes[l.clave];
      h += '<div class="ped' + (o.pedido.hecho[l.clave] ? ' hecho' : '') + '"><input type="checkbox" data-o="pedido.hecho.' + esc(l.clave) + '" data-repinta="todo"' + (o.pedido.hecho[l.clave] ? ' checked' : '') + ' aria-label="Recibido">' +
        '<span>' + esc(l.texto) + (l.nota ? '<small>' + esc(l.nota) + '</small>' : '') + '</span><input type="number" min="0" data-o="pedido.ajustes.' + esc(l.clave) + '" data-tipo="num" value="' + esc(aj == null ? '' : aj) + '" placeholder="' + l.n + '"><span class="u">' + esc(l.unidad) + '</span></div>';
    });
    h += '<h3>Otros</h3>';
    o.pedido.extra.forEach(function (x, j) {
      h += '<div class="ped"><input type="checkbox" data-o="pedido.extra.' + j + '.hecho"' + (x.hecho ? ' checked' : '') + ' aria-label="Recibido"><input data-o="pedido.extra.' + j + '.texto" value="' + esc(x.texto) + '" placeholder="Material"><input type="number" min="0" data-o="pedido.extra.' + j + '.n" data-tipo="num" value="' + esc(x.n) + '"><button class="quitar" data-accion="quitarExtra" data-j="' + j + '" aria-label="Quitar">✕</button></div>';
    });
    h += boton('+ Otra línea', 'anadirExtra', 'mini secundario') + '</div>';
    h += '<div id="ope-res" class="resultado"></div><button class="boton grande" data-accion="pdfPedido">📄 Ver y guardar el pedido</button>';
    return h;
  };
  REFRESCOS.pedido = function (o) {
    if (!$('ope-res')) return;
    var p = pedido(o), rec = p.lineas.filter(function (l) { return o.pedido.hecho[l.clave]; }).length;
    var tubo = p.lineas.filter(function (l) { return /^tubo/.test(l.clave); }).reduce(function (a, l) { return a + cantidadPedido(o, l); }, 0);
    var cable = p.lineas.filter(function (l) { return l.grupo === 'Cable 450/750 V'; }).reduce(function (a, l) { return a + cantidadPedido(o, l); }, 0);
    var cp = C.cantidades ? C.cantidades() : null;
    var h = '<div>Pedido</div><div class="grande-res">' + rec + ' de ' + p.lineas.length + ' recibidos</div><p class="nota">Tubo de circuitos: ' + n(tubo) + ' m · cable: ' + n(cable) + ' m · cuadro de ' + p.caja + ' módulos.</p>';
    if (cp && (cp.tubo || cp.cable)) {
      h += '<p class="nota">En el presupuesto: ' + n(cp.tubo || 0) + ' m de tubo y ' + n(cp.cable || 0) + ' m de cable.</p>';
      if (cp.cable && cable > cp.cable * 1.1) h += '<div class="avisos">El pedido lleva más de un 10 % de cable que el presupuesto: revisa el precio de la obra.</div>';
    }
    $('ope-res').innerHTML = h;
  };

  // ---------- 11. Tubos (ITC-BT-21)
  var MONTAJES = [['empotrado', 'Empotrado (Tabla 5)'], ['superficie', 'Fijo en superficie (Tabla 2)'], ['aire', 'Al aire (Tabla 7)'], ['enterrado', 'Enterrado (Tabla 9)']];
  VISTAS.tubos = function (o) {
    var t = o.tubos;
    var h = '<div class="tarjeta"><h2>Diámetro mínimo del tubo</h2>' + campo('Montaje', 'tubos.montaje', o, { opciones: MONTAJES, repinta: true }) + '<h3>Conductores en el tubo</h3>';
    t.grupos.forEach(function (g, j) {
      h += '<div class="fila-tubo">' + campo('N.º', 'tubos.grupos.' + j + '.n', o, { tipo: 'number' }) + campo('Sección (mm²)', 'tubos.grupos.' + j + '.s', o, { opciones: O.SEC_TUBO.map(function (s) { return [s, sec(s)]; }) }) +
        (t.grupos.length > 1 ? '<button class="quitar" data-accion="quitarGrupoTubo" data-j="' + j + '" aria-label="Quitar">✕</button>' : '<span></span>') + '</div>';
    });
    h += boton('+ Conductores de otra sección', 'anadirGrupoTubo', 'mini secundario') + '<div id="ot-res" class="resultado"></div></div>';
    h += '<div class="tarjeta"><h2>Tubos de los circuitos de esta obra</h2><div id="ot-obra"></div></div>';
    return h;
  };
  REFRESCOS.tubos = function (o) {
    var r = O.diametroTubo(o.tubos.montaje, o.tubos.grupos);
    $('ot-res').innerHTML = !r ? 'Pon el número de conductores.' : '<div>Diámetro exterior mínimo</div><div class="grande-res">' + (r.d ? 'Ø' + r.d + ' mm' : 'Sin tubo en la tabla') + '</div>' +
      (r.metodo === 'factor' && r.ocupada ? '<p class="nota">Sección ocupada ≈ ' + n(r.ocupada, 0) + ' mm² · interior necesaria ≥ ' + n(r.necesaria, 0) + ' mm²</p>' : '') + (r.nota ? '<p class="nota">' + esc(r.nota) + '</p>' : '') + '<span class="ref">' + esc(r.ref) + '</span>';
    var q = cuadroDe(o), h = '';
    if (q.r.circuitos.length) {
      h += '<div class="tabla-scroll"><table class="t"><tr><th>Circuito</th><th class="num">mm²</th><th class="num">Tabla 1</th><th class="num">Mín. BT-21</th></tr>';
      q.r.circuitos.forEach(function (c) { var m = O.diametroTubo('empotrado', [{ n: 3, s: c.s }]); h += '<tr><td>' + esc(c.id + ' ' + c.nombre) + '</td><td class="num">' + sec(c.s) + '</td><td class="num">Ø' + c.tubo + '</td><td class="num">Ø' + (m && m.d) + (m && m.d > c.tubo ? ' ✘' : ' ✔') + '</td></tr>'; });
      if (q.di.s) { var s2 = O.SEC_TUBO.filter(function (x) { return x >= 2 * q.di.s; })[0], nc = o.ficha.suministro === 'tri' ? 5 : 3, md = s2 ? O.diametroTubo('empotrado', [{ n: nc, s: s2 }]) : null; h += '<tr><td>Derivación individual (' + nc + ' × ' + sec(q.di.s) + ')</td><td class="num">' + sec(q.di.s) + '</td><td class="num">≥ Ø32</td><td class="num">Ø' + Math.max(32, (md && md.d) || 32) + '</td></tr>'; }
      h += '</table></div><p class="ref">ITC-BT-25, Tabla 1 (tubo de cada circuito) e ITC-BT-21, Tabla 5 (3 conductores empotrados). Derivación individual: Ø ≥ 32 mm y sitio para doblar la sección (ITC-BT-15 ap. 2).</p>';
    } else h = '<p>La obra no tiene estancias.</p>';
    $('ot-obra').innerHTML = h;
  };

  // ---------- 12. Antes de tapar
  VISTAS.tapar = function (o) {
    var est = o.viv.estancias || [], nombres = nombreEstancias(est);
    var h = '<p class="ayuda">Fase 5. Antes de que el albañil tape las rozas: pared por pared, control y fotos con un metro de referencia. El registro sirve al cliente para saber por dónde van los tubos.</p><div id="ota-res" class="resultado"></div>';
    if (!est.length) return h + '<div class="tarjeta"><p>La obra no tiene estancias: tómalas de «Vivienda» en la ficha.</p></div>';
    h += '<div class="tarjeta"><h2>Añadir paredes</h2><div class="fila2"><label>Estancia<select id="ota-est">' + est.map(function (e, i) { return '<option value="' + i + '">' + esc(nombres[i]) + '</option>'; }).join('') + '</select></label>' +
      '<label>Pared<input id="ota-nom" placeholder="Pared de la ventana"></label></div><div class="botonera">' + boton('+ Añadir pared', 'anadirPared', '') + (o.tapar.paredes.length ? '' : boton('Una pared por estancia', 'paredesTodas', 'secundario')) + '</div></div>';
    o.tapar.paredes.forEach(function (p, i) {
      var b = 'tapar.paredes.' + i + '.', ctl = O.controlTapar(p.esBano), st = O.estadoTapar([p]);
      h += '<details class="tarjeta pared" data-key="pared-' + esc(p.id) + '"' + (st.todo ? '' : ' open') + '><summary><h2>' + esc(nombres[p.estancia] || 'Estancia') + ' · ' + esc(p.nombre || 'Pared') + '</h2><div class="fase-linea">' + (st.todo ? '<span class="etq ok">✔ Lista para tapar</span>' : '<span class="etq ojo">Pendiente</span>') + ' · ' + (p.fotos || []).length + ((p.fotos || []).length === 1 ? ' foto' : ' fotos') + '</div></summary>' +
        campo('Nombre de la pared', b + 'nombre', o) + '<div class="marcas">' + ctl.map(function (c) { return campo('<span>' + esc(c.texto) + (c.ref ? ' <small class="ref-c">' + esc(c.ref) + '</small>' : '') + '</span>', b + 'checks.' + c.clave, o, { tipo: 'check', repinta: true }); }).join('') + '</div>' +
        galeria(b + 'fotos', p.fotos, true) + campo('Nota (medidas, cruces, cambios sobre el plano)', b + 'nota', o, { tipo: 'area', filas: 2 }) +
        '<div class="botonera">' + boton('✕ Quitar pared', 'quitarPared', 'mini suave', ' data-i="' + i + '"') + '</div></details>';
    });
    if (o.tapar.paredes.length) h += '<div class="tarjeta"><h2>Visto bueno para tapar</h2><div class="fila2">' + campo('Fecha', 'tapar.vb.fecha', o, { tipo: 'date' }) + campo('Quién da el visto bueno', 'tapar.vb.por', o) + '</div>' +
      '<div class="botonera">' + boton('↗ Marcar el control de la fase 5', 'taparFase5', 'mini secundario') + '</div></div>';
    h += '<button class="boton grande" data-accion="pdfTapar">📄 Ver y guardar el registro antes de tapar</button>';
    return h;
  };
  REFRESCOS.tapar = function (o) {
    if (!$('ota-res')) return;
    var st = O.estadoTapar(o.tapar.paredes);
    $('ota-res').innerHTML = '<div>Antes de tapar</div><div class="grande-res">' + (st.total ? st.listas + ' de ' + st.total + ' paredes listas' : 'Sin paredes') + '</div>' +
      (st.sinFotos ? '<p class="nota">' + st.sinFotos + (st.sinFotos === 1 ? ' pared sin fotos.' : ' paredes sin fotos.') + '</p>' : '') + (st.todo ? '<span class="etq ok">✔ Se puede tapar</span>' : '');
  };


  // ============================================================ TANDA 3 · cuadro y baño
  // ---------- 13. Cuadro general
  function rotuloDef(p) { return p.tipo === 'pia' ? p.circuito.id + ' ' + p.circuito.nombre : p.tipo === 'dif' ? p.texto : p.tipo === 'iga' ? 'General ' + p.sub.toLowerCase() : 'Sobretensiones'; }
  function montaje(o) { var q = cuadroDe(o); return O.montajeCuadro({ iga: q.iga, sobretensiones: !!o.cuadro.sobretensiones, grupos: q.grupos, porFila: o.cuadro2.porFila, suministro: o.ficha.suministro, difCalibre: q.difCalibre }); }
  function dibujoCuadro(m, o, imprimir) {
    var u = imprimir ? 'mm' : 'px', k = imprimir ? 9 : 34;
    var h = '<div class="cuadro-dib' + (imprimir ? ' imp' : '') + '">';
    m.filas.forEach(function (f) {
      var usados = 0;
      h += '<div class="carril">';
      f.forEach(function (p) { usados += p.mod; h += '<div class="mod" style="width:' + (p.mod * k) + u + ';--c:' + p.color + '"><b>' + esc(p.texto) + '</b><small>' + esc(o.rotulos[p.clave] || rotuloDef(p)) + '</small></div>'; });
      for (var i = usados; i < m.porFila; i++) h += '<div class="mod libre" style="width:' + k + u + '"></div>';
      h += '</div>';
    });
    return h + '</div>';
  }
  VISTAS.cuadro = function (o) {
    var q = cuadroDe(o);
    if (!q.r.circuitos.length) return '<div class="tarjeta"><p>La obra no tiene estancias: tómalas de «Vivienda» en la ficha.</p></div>';
    var m = montaje(o);
    var h = '<p class="ayuda">Fase 7. Montaje del cuadro con el reparto del unifilar, rótulos para imprimir, calibres frente a la sección y poder de corte.</p>';
    h += '<div class="tarjeta"><h2>Montaje</h2>' + campo('Módulos por fila de la caja', 'cuadro2.porFila', o, { opciones: [[12, '12 módulos'], [18, '18 módulos'], [24, '24 módulos']], repinta: true }) +
      '<div class="lienzo">' + dibujoCuadro(m, o) + '</div><p class="nota">' + m.ocupados + ' módulos ocupados en ' + m.nFilas + (m.nFilas === 1 ? ' fila' : ' filas') + ' de ' + m.porFila + ' · reserva ' + m.reserva + '. Cada diferencial va seguido de sus automáticos. Envolvente IP30 e IK07 como mínimo (ITC-BT-17 ap. 1.2).</p></div>';
    h += '<div class="tarjeta"><h2>Rótulos</h2><p class="nota">Lo que se imprime debajo de cada aparato. Escribe qué alimenta en esta vivienda (por ejemplo, «C2 Tomas salón y dormitorios»).</p>';
    m.filas.forEach(function (f) { f.forEach(function (p) { h += '<label>' + esc(p.texto) + '<input data-o="rotulos.' + esc(p.clave) + '" value="' + esc(o.rotulos[p.clave] || '') + '" placeholder="' + esc(rotuloDef(p)) + '"></label>'; }); });
    h += '</div>';
    h += '<div class="tarjeta"><h2>Poder de corte</h2><div class="fila2">' + campo('Cortocircuito en el origen (kA, dato de la distribuidora)', 'cuadro2.iccOrigen', o, { tipo: 'number', ph: 'p. ej. 6' }) +
      campo('Poder de corte del IGA (kA)', 'cuadro2.pcIga', o, { opciones: [[4.5, '4,5 kA'], [6, '6 kA'], [10, '10 kA']] }) + '</div>' +
      campo('Poder de corte de los automáticos (kA)', 'cuadro2.pcPia', o, { opciones: [[4.5, '4,5 kA'], [6, '6 kA'], [10, '10 kA']] }) + '<div id="oc-pc" class="mini-res"></div></div>';
    h += '<div class="tarjeta"><h2>Calibre frente a la sección</h2><div id="oc-iz"></div></div>';
    h += '<div class="tarjeta"><h2>Placa del instalador</h2><p class="nota">Fija y con letras indelebles: nombre o marca, fecha de la instalación e intensidad del IGA (ITC-BT-26 ap. 5). Sale en el PDF, junto a los rótulos.</p>' + campo('Fecha de la instalación', 'cuadro2.fecha', o, { tipo: 'date' }) + '</div>';
    h += '<button class="boton grande" data-accion="pdfCuadro">📄 Ver y guardar el cuadro con sus rótulos</button>';
    return h;
  };
  REFRESCOS.cuadro = function (o) {
    if (!$('oc-pc')) return;
    var q = cuadroDe(o), ic = O.iccCuadro({ iccOrigen: o.cuadro2.iccOrigen, longitud: q.di.longitud, s: q.di.s, material: q.di.material });
    var pc = O.comprobarPoderCorte(ic ? ic.icc : null, o.cuadro2.pcIga, o.cuadro2.pcPia);
    $('oc-pc').innerHTML = (ic ? 'Cortocircuito estimado en el cuadro: <b>' + n(ic.icc, 1) + ' kA</b> (derivación de ' + sec(q.di.s || 0) + ' mm² y ' + n(q.di.longitud || 0) + ' m).<br>' : 'Sin dato de origen: solo se comprueba el mínimo de 4,5 kA del IGA.<br>') +
      'IGA: ' + (pc.okIga ? '<span class="etq ok">✔ ' + n(Number(o.cuadro2.pcIga), 1) + ' kA ≥ ' + n(pc.igaMin, 1) + ' kA</span>' : '<span class="etq mal">✘ hace falta ≥ ' + n(pc.igaMin, 1) + ' kA</span>') +
      (pc.okPia == null ? '' : ' · Automáticos y diferenciales: ' + (pc.okPia ? '<span class="etq ok">✔</span>' : '<span class="etq mal">✘ deben resistir ' + n(ic.icc, 1) + ' kA</span>')) +
      '<span class="ref">ITC-BT-17 ap. 1.3. Estimación con la resistencia del cable a 20 °C (del lado de la seguridad); el dato de origen lo da la distribuidora.</span>';
    var cal = O.calculosCircuitos(q.r.circuitos, o.longitudes);
    var h = '<div class="tabla-scroll"><table class="t"><tr><th>Circuito</th><th class="num">mm²</th><th class="num">Automático</th><th class="num">Iz cable</th><th></th></tr>';
    cal.forEach(function (c) { h += '<tr><td>' + esc(c.id + ' ' + c.nombre) + '</td><td class="num">' + sec(c.s) + '</td><td class="num">' + (c.pia ? c.pia + ' A' : 'BT-52') + '</td><td class="num">' + (c.iz ? n(c.iz) + ' A' : '—') + '</td><td>' + (c.pia && c.iz ? (c.pia <= c.iz ? '<span class="ok">✔</span>' : '<span class="mal">✘</span>') : '') + '</td></tr>'; });
    $('oc-iz').innerHTML = h + '</table></div><p class="ref">In ≤ Iz (Guía BT-22). Iz: ITC-BT-19, Tabla 1, cobre PVC empotrado bajo tubo (método B1), 40 °C.</p>';
  };

  // ---------- 14. Baño (ITC-BT-27)
  var TIPOS_BANO = [['plato', 'Ducha con plato'], ['banera', 'Bañera'], ['sinPlatoFijo', 'Ducha sin plato, rociador fijo'], ['sinPlatoMovil', 'Ducha sin plato, difusor móvil']];
  function claseDe(p) { var m = (p.mecanismo || '').toLowerCase(); return /base|toma/.test(m) ? 'base' : /interruptor|conmutador|pulsador/.test(m) ? 'interruptor' : /punto de luz|luminaria/.test(m) ? 'luminaria' : 'base'; }
  function banoDe(o, i) {
    if (!o.banos[i]) {
      var op = opViv(o.viv), pts = o.replanteo[i] || O.replanteoInicial(o.viv.estancias[i], op);
      o.banos[i] = { tipo: 'plato', techo: 2.5, elementos: pts.map(function (p) { var c = claseDe(p); return { que: p.circuito + ' ' + p.mecanismo, clase: c, d: '', h: c === 'luminaria' ? 2.5 : c === 'interruptor' ? 1.1 : '', dentro: false }; }), equi: {} };
    }
    return o.banos[i];
  }
  function svgBano(b) {
    var sin = b.tipo === 'sinPlatoMovil' || b.tipo === 'sinPlatoFijo', R1 = b.tipo === 'sinPlatoMovil' ? 1.2 : b.tipo === 'sinPlatoFijo' ? 0.6 : 0;
    var techo = Number(b.techo) || 2.5, tope = Math.min(techo, 3), X0 = sin ? 0 : 0.9, W = 340, H = 210, xs = W / (X0 + R1 + 3.4), ys = (H - 30) / 3.1;
    var X = function (m) { return 30 + (m + X0) * xs; }, Y = function (m) { return H - 20 - m * ys; };
    var s = '<svg viewBox="0 0 ' + (W + 40) + ' ' + H + '" width="100%" class="svg-bano" font-family="Calibri, Arial, sans-serif" font-size="12">';
    function rect(x1, x2, y1, y2, col, t) { s += '<rect x="' + X(x1) + '" y="' + Y(y2) + '" width="' + (X(x2) - X(x1)) + '" height="' + (Y(y1) - Y(y2)) + '" fill="' + col + '" stroke="#fff"/>' + (t ? '<text x="' + ((X(x1) + X(x2)) / 2) + '" y="' + (Y(y2) + 14) + '" text-anchor="middle" fill="#333">' + t + '</text>' : ''); }
    var i1 = sin ? 0 : -X0, f1 = sin ? R1 : 0;
    rect(i1, f1, 0, 2.25, '#F6B3C4', 'V1'); rect(f1, f1 + 0.6, 0, 2.25, '#FBD3A5', 'V2'); rect(f1 + 0.6, f1 + 3.0, 0, 2.25, '#FFF1B3', 'V3');
    if (tope > 2.25) { rect(i1, f1, 2.25, tope, '#FBD3A5', 'V2'); rect(f1, f1 + 3.0, 2.25, tope, '#FFF1B3', 'V3'); }
    if (!sin) s += '<rect x="' + X(-X0 + 0.05) + '" y="' + Y(b.tipo === 'banera' ? 0.55 : 0.12) + '" width="' + (X(-0.05) - X(-X0 + 0.05)) + '" height="' + (Y(0) - Y(b.tipo === 'banera' ? 0.55 : 0.12)) + '" fill="#9CC8F0" stroke="#2F7DE1"/><text x="' + X(-X0 / 2) + '" y="' + (Y(0) - 4) + '" text-anchor="middle" fill="#1F5C99">V0</text>';
    else s += '<rect x="' + X(0) + '" y="' + Y(0.05) + '" width="' + (X(R1) - X(0)) + '" height="' + (Y(0) - Y(0.05)) + '" fill="#9CC8F0"/><text x="' + X(0) + '" y="' + (Y(0) + 12) + '" fill="#1F5C99">toma de agua</text>';
    s += '<line x1="' + X(-X0) + '" y1="' + Y(0) + '" x2="' + X(f1 + 3.3) + '" y2="' + Y(0) + '" stroke="#333"/><line x1="' + X(-X0) + '" y1="' + Y(techo > 3.05 ? 3.05 : techo) + '" x2="' + X(f1 + 3.3) + '" y2="' + Y(techo > 3.05 ? 3.05 : techo) + '" stroke="#999" stroke-dasharray="4 3"/>';
    s += '<text x="' + X(f1 + 3.0) + '" y="' + (Y(2.25) - 3) + '" text-anchor="end" fill="#555">2,25 m</text><text x="' + X(f1 + 0.6) + '" y="' + (Y(0) + 12) + '" text-anchor="middle" fill="#555">0,6</text><text x="' + X(f1 + 3.0) + '" y="' + (Y(0) + 12) + '" text-anchor="middle" fill="#555">3,0 m</text>';
    (b.elementos || []).forEach(function (e, k) {
      var d = Number(e.d), hh = Number(e.h); if (e.d === '' || e.h === '' || isNaN(d) || isNaN(hh)) return;
      var x = e.dentro && !sin ? -X0 / 2 : d, v = O.volumenBano({ tipo: b.tipo, d: e.d, h: e.h, techo: b.techo, dentro: e.dentro }), ok = O.permitidoBano(e.clase, v && v.vol).ok;
      s += '<circle cx="' + X(Math.min(x, f1 + 3.25)) + '" cy="' + Y(Math.min(hh, 3.05)) + '" r="6" fill="' + (ok === false ? '#D6334A' : '#23A566') + '" stroke="#fff" stroke-width="1.5"/><text x="' + X(Math.min(x, f1 + 3.25)) + '" y="' + (Y(Math.min(hh, 3.05)) + 3.5) + '" text-anchor="middle" fill="#fff" font-weight="700">' + (k + 1) + '</text>';
    });
    return s + '</svg>';
  }
  function filasBano(b) {
    return (b.elementos || []).map(function (e) {
      var v = O.volumenBano({ tipo: b.tipo, d: e.d, h: e.h, techo: b.techo, dentro: e.dentro });
      return { e: e, v: v, p: v ? O.permitidoBano(e.clase, v.vol) : null };
    });
  }
  VISTAS.bano = function (o) {
    var est = o.viv.estancias || [], nombres = nombreEstancias(est), idx = [];
    est.forEach(function (e, i) { if (e.tipo === 'bano') idx.push(i); });
    var h = '<p class="ayuda">Fase 8. Volúmenes del baño (ITC-BT-27): dónde puede ir cada mecanismo y qué protección necesita. Mide en horizontal desde el borde de la bañera o del plato (o desde la toma de agua si la ducha no tiene plato), por el camino más corto sin atravesar paredes; las mamparas no cuentan.</p>';
    if (!idx.length) return h + '<div class="tarjeta"><p>La obra no tiene baños.</p></div>';
    idx.forEach(function (i) {
      var b = banoDe(o, i), base = 'banos.' + i + '.';
      h += '<div class="tarjeta"><h2>' + esc(nombres[i]) + '</h2><div class="fila2">' + campo('Bañera o ducha', base + 'tipo', o, { opciones: TIPOS_BANO, repinta: true }) + campo('Altura del techo (m)', base + 'techo', o, { tipo: 'number', repinta: true }) + '</div>' +
        '<div class="lienzo" id="ob-svg-' + i + '"></div><h3>Mecanismos y aparatos</h3>';
      b.elementos.forEach(function (e, k) {
        var eb = base + 'elementos.' + k + '.';
        h += '<div class="el-bano"><span class="num-el">' + (k + 1) + '</span>' + campo('Qué es', eb + 'que', o) + campo('Tipo', eb + 'clase', o, { opciones: O.CLASES_BANO, repinta: true }) +
          campo('Distancia (m)', eb + 'd', o, { tipo: 'number', repinta: true }) + campo('Altura (m)', eb + 'h', o, { tipo: 'number', repinta: true }) +
          (b.tipo === 'plato' || b.tipo === 'banera' ? campo('Encima de la bañera o plato', eb + 'dentro', o, { tipo: 'check', repinta: true }) : '') +
          '<div class="mini-res" id="ob-r-' + i + '-' + k + '"></div><button class="quitar" data-accion="quitarElBano" data-i="' + i + '" data-k="' + k + '" aria-label="Quitar">✕</button></div>';
      });
      h += boton('+ Mecanismo o aparato', 'anadirElBano', 'mini secundario', ' data-i="' + i + '"');
      h += '<h3>Conexión equipotencial suplementaria</h3><div class="marcas">' + O.EQUIPOTENCIAL.map(function (t, j) { return campo(esc(t), base + 'equi.' + j, o, { tipo: 'check' }); }).join('') + '</div><span class="ref">ITC-BT-27 ap. 2.2: une el conductor de protección con estas partes de los volúmenes 0 a 3.</span></div>';
    });
    h += '<div class="tarjeta"><h2>Qué se exige en cada volumen</h2><div class="tabla-scroll"><table class="t"><tr><th>Vol.</th><th>Protección</th><th>Mecanismos</th><th>Otros aparatos fijos</th></tr>' +
      [0, 1, 2, 3].map(function (v) { var r = O.REQ_VOLUMEN[v]; return '<tr><td>' + v + '</td><td>' + esc(r.ip) + '</td><td>' + esc(r.mecanismos) + '</td><td>' + esc(r.aparatos) + '</td></tr>'; }).join('') + '</table></div><span class="ref">ITC-BT-27 ap. 2.3, Tabla 1</span></div>';
    h += '<button class="boton grande" data-accion="pdfBano">📄 Ver y guardar la hoja del baño</button>';
    return h;
  };
  REFRESCOS.bano = function (o) {
    Object.keys(o.banos).forEach(function (i) {
      var b = o.banos[i], el = $('ob-svg-' + i); if (!el) return;
      el.innerHTML = svgBano(b);
      filasBano(b).forEach(function (f, k) {
        var r = $('ob-r-' + i + '-' + k); if (!r) return;
        r.innerHTML = !f.v ? 'Pon distancia y altura.' : '<b>' + (f.v.vol == null ? 'Fuera de los volúmenes' : 'Volumen ' + f.v.vol) + '</b> · ' + (f.p.ok === false ? '<span class="etq mal">✘ ' + esc(f.p.texto) + '</span>' : '<span class="etq ok">✔ ' + esc(f.p.texto) + '</span>') +
          (f.v.vol != null ? ' · ' + esc(O.REQ_VOLUMEN[f.v.vol].ip) : '') + (f.v.interpretado ? '<span class="ref">Por encima de 2,25 m sobre el volumen 3: tomado como volumen 3 (del lado de la seguridad).</span>' : '');
      });
    });
  };


  // ============================================================ TANDA 4 · verificar y entregar
  OB.equipos = OB.equipos || [];
  function equiposCaducados() { return OB.equipos.filter(function (e) { return O.estadoEquipo(e, hoy).estado === 'caducado'; }); }
  function textoEquipos() {
    return OB.equipos.filter(function (e) { return O.estadoEquipo(e, hoy).estado !== 'caducado'; })
      .map(function (e) { return [e.tipo, e.modelo, e.serie ? 'n.º ' + e.serie : '', e.ultima ? 'calibrado ' + fechaEs(e.ultima) : ''].filter(Boolean).join(' '); }).join('; ');
  }
  function verifDeObra(o) {
    var q = cuadroDe(o), emp = empresa(), f = o.ficha, p = (o.viv.estancias || []).length ? pedido(o) : null;
    return {
      verif: { circuitos: q.r.circuitos.map(function (c) { var L = o.longitudes[c.id]; return { nombre: c.id + ' · ' + c.nombre, seccion: c.s, longitud: L === '' || L == null ? (O.LONG_DEF[c.tipo] || 15) : L, cont: '', aisT: '', aisC: '' }; }),
        difs: q.grupos.map(function (g, i) { return { nombre: 'ID' + (i + 1) + ' (' + g.circuitos.map(function (c) { return c.id; }).join(', ') + ')', idn: 30 }; }), visual: {}, otras: {} },
      campos: { 'k-dir': [f.direccion, f.municipio].filter(Boolean).join(', '), 'k-titular': f.cliente, 'k-fecha': hoy, 'k-inst': emp.inst, 'k-emp': [emp.nombre, emp.hab].filter(Boolean).join(' · '),
        'k-equipo': textoEquipos(), 'k-esquema': f.esquema, 'k-tipo': 'bt', 'k-long': p ? p.metrosTubo : 0, 'k-ra': '', 'k-idn': 30, 'k-ul': '50', 'k-pararrayos': !!o.visita.pararrayos, 'k-obs': '' }
    };
  }
  function fasesSinHacer(o) { return O.FASES.filter(function (f) { return f.n < 10 && fase(o, f.n).estado !== 'hecha'; }).map(function (f) { return f.n; }); }

  // ---------- 15. Entrega
  VISTAS.entrega = function (o) {
    var h = '<p class="ayuda">Fases 9 y 10. Verificaciones de la obra, datos para el certificado, acta de entrega, manual para el cliente y garantía.</p><div id="oe-res" class="resultado"></div>';
    h += '<div class="tarjeta"><h2>Verificaciones (fase 9)</h2><div id="oe-verif" class="mini-res"></div><div class="botonera">' +
      boton('↗ Preparar «Verificar» con esta obra', 'prepVerif', '') + boton('↙ Guardar aquí la hoja de «Verificar»', 'guardarVerif', 'secundario') +
      (o.verif ? boton('↗ Volver a abrirla en «Verificar»', 'abrirVerif', 'suave') + boton('📄 PDF guardado', 'pdfVerifObra', 'suave') : '') + '</div>' +
      '<p class="nota">«Preparar» pone en «Verificar» la dirección, el titular, los circuitos con sus longitudes, los diferenciales del cuadro y los equipos de medida en vigor. Mide allí y, al terminar, guarda la hoja en la obra.</p></div>';
    h += '<div class="tarjeta"><h2>Datos para el certificado (CIE)</h2><p class="nota">Resumen con los datos que pide el certificado. Cada Comunidad Autónoma tiene su modelo y su tramitación: pásalos al impreso o a la sede electrónica.</p>' +
      '<div class="fila2">' + campo('Fecha de fin de la instalación', 'entrega.fechaFin', o, { tipo: 'date' }) + campo('N.º de expediente o registro (si lo hay)', 'entrega.expediente', o) + '</div>' +
      boton('📄 Ver y guardar los datos para el CIE', 'pdfCIE', 'mini') + '</div>';
    h += '<div class="tarjeta"><h2>Acta de entrega</h2>' + campo('Fecha de entrega', 'entrega.fecha', o, { tipo: 'date' }) + '<h3>Se entrega</h3><div class="marcas">' +
      O.DOCS_ENTREGA.map(function (t, j) { return campo(esc(t), 'entrega.docs.' + j, o, { tipo: 'check' }); }).join('') + '</div>' +
      campo('Observaciones o trabajos pendientes acordados', 'entrega.obs', o, { tipo: 'area', filas: 2 }) + boton('📄 Ver y guardar el acta', 'pdfActa', 'mini') + '</div>';
    h += '<div class="tarjeta"><h2>Manual de la instalación</h2><p class="nota">Para el cliente: su cuadro con los rótulos, qué hacer si salta algo, cómo probar los diferenciales, el baño, y por dónde van los tubos.</p>' +
      campo('Teléfono de contacto para averías', 'entrega.telefono', o, { tipo: 'tel', ph: empresa().tel }) + boton('📄 Ver y guardar el manual', 'pdfManual', 'mini') + '</div>';
    h += '<div class="tarjeta"><h2>Garantía</h2><div class="fila2">' + campo('Plazo (meses)', 'entrega.garantiaMeses', o, { tipo: 'number' }) + campo('Desde', 'entrega.garantiaDesde', o, { tipo: 'date', ph: '' }) + '</div>' +
      campo('Qué cubre y qué no', 'entrega.garantiaTexto', o, { tipo: 'area', filas: 4 }) + boton('📄 Ver y guardar la garantía', 'pdfGarantia', 'mini') +
      '<p class="nota">Es la garantía que da tu empresa. No limita los derechos que la ley reconozca al cliente.</p></div>';
    return h;
  };
  REFRESCOS.entrega = function (o) {
    if (!$('oe-res')) return;
    var cad = equiposCaducados(), lista = O.listoParaEntregar({ verif: o.verif, equiposCaducados: cad.length, fasesSinHacer: fasesSinHacer(o) });
    $('oe-res').innerHTML = '<div>Entrega</div><div class="grande-res">' + (lista.ok ? '✔ Lista para entregar' : '… ' + lista.faltan.length + (lista.faltan.length === 1 ? ' cosa pendiente' : ' cosas pendientes')) + '</div>' +
      (lista.faltan.length ? '<ul class="lista">' + lista.faltan.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '');
    var v = o.verif;
    $('oe-verif').innerHTML = !v ? 'Todavía no hay una hoja guardada en esta obra.' : 'Hoja guardada el ' + esc(fechaEs(v.fecha)) + ': ' + (v.malos.length ? '<span class="etq mal">✘ ' + v.malos.length + ' sin cumplir</span> ' + v.malos.map(esc).join(' · ') : v.pend ? '<span class="etq ojo">faltan ' + v.pend + ' medidas</span>' : '<span class="etq ok">✔ Todo cumple</span>') +
      ' · tierra ' + (v.tierra && v.tierra.ra != null ? n(v.tierra.ra, 1) + ' Ω' : '—') + ' · inspección visual ' + v.vis + '/' + v.visTotal + (cad.length ? '<div class="avisos">Calibración caducada: ' + cad.map(function (e) { return esc(e.tipo); }).join(', ') + '.</div>' : '');
  };

  // ---------- 16. Equipos de medida
  VISTAS.equipos = function () {
    var h = '<p class="ayuda">Tus equipos de medida y su calibración (sirve para todas las obras). La empresa instaladora debe tenerlos (ITC-BT-03, apéndice I, ap. 2.1.2); la periodicidad de calibración la marca el fabricante o tu procedimiento.</p><div id="oq-res" class="resultado"></div>';
    OB.equipos.forEach(function (e, i) {
      var st = O.estadoEquipo(e, hoy), b = 'equipos.' + i + '.';
      h += '<div class="tarjeta equipo est-' + st.estado + '"><h2>' + esc(e.tipo || 'Equipo') + '</h2><span class="etq ' + (st.estado === 'vigente' ? 'ok' : st.estado === 'caducado' ? 'mal' : 'ojo') + '">' + esc(st.texto) + '</span>' + (st.proxima ? ' <span class="nota">próxima: ' + esc(fechaEs(st.proxima)) + '</span>' : '') +
        '<label>Tipo<select data-g-eq="' + i + '" data-c="tipo">' + O.EQUIPOS_MINIMOS.concat(['Comprobador multifunción', 'Otro']).map(function (t) { return '<option' + (t === e.tipo ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>' +
        '<div class="fila2"><label>Marca y modelo<input data-g-eq="' + i + '" data-c="modelo" value="' + esc(e.modelo || '') + '"></label><label>N.º de serie<input data-g-eq="' + i + '" data-c="serie" value="' + esc(e.serie || '') + '"></label></div>' +
        '<div class="fila2"><label>Última calibración<input type="date" data-g-eq="' + i + '" data-c="ultima" value="' + esc(e.ultima || '') + '"></label><label>Cada (meses)<input type="number" min="1" data-g-eq="' + i + '" data-c="meses" value="' + esc(e.meses || 12) + '"></label></div>' +
        '<label>Certificado o laboratorio<input data-g-eq="' + i + '" data-c="cert" value="' + esc(e.cert || '') + '"></label>' + boton('✕ Quitar', 'quitarEquipo', 'mini suave', ' data-i="' + i + '"') + '</div>';
    });
    h += '<div class="botonera">' + boton('+ Equipo', 'anadirEquipo', '') + (OB.equipos.length ? '' : boton('Poner la lista de equipos mínimos', 'equiposMinimos', 'secundario')) + '</div>';
    return h;
  };
  REFRESCOS.equipos = function () {
    if (!$('oq-res')) return;
    var e = OB.equipos.map(function (x) { return O.estadoEquipo(x, hoy).estado; });
    var c = function (k) { return e.filter(function (x) { return x === k; }).length; };
    $('oq-res').innerHTML = '<div>Calibración</div><div class="grande-res">' + (OB.equipos.length ? c('vigente') + ' de ' + OB.equipos.length + ' en vigor' : 'Sin equipos') + '</div>' +
      (c('caducado') ? '<p class="mal">' + c('caducado') + (c('caducado') === 1 ? ' caducado: no lo uses' : ' caducados: no los uses') + ' para el certificado.</p>' : '') + (c('pronto') ? '<p class="nota">' + c('pronto') + ' caducan en menos de 30 días.</p>' : '') + (c('sin') ? '<p class="nota">' + c('sin') + ' sin fecha.</p>' : '');
  };
  cuerpo.addEventListener('change', function (ev) {
    var i = ev.target.dataset.gEq; if (i == null) return;
    OB.equipos[i][ev.target.dataset.c] = ev.target.value; guardar(); pintar();
  });

  // ---------- 17. Consulta rápida de ITC
  var consultaITC = '';
  VISTAS.itc = function () {
    return '<div class="tarjeta"><h2>Consulta rápida del REBT</h2><label>Busca por número o por palabras<input id="oi-q" type="search" value="' + esc(consultaITC) + '" placeholder="27, baño, tubos, caída, diferencial…"></label>' +
      '<p class="nota">Las 52 instrucciones técnicas complementarias (RD 842/2002) y los datos que usa esta caja, con su apartado. Para el texto completo, el BOE consolidado (BOE-A-2002-18099).</p></div><div id="oi-res"></div>';
  };
  REFRESCOS.itc = function () {
    var q = $('oi-q'); if (!q) return;
    q.oninput = function () { consultaITC = q.value; pintarITC(); };
    pintarITC();
  };
  function pintarITC() {
    var r = O.buscarITC(consultaITC);
    $('oi-res').innerHTML = (r.length ? r.map(function (x) {
      return '<div class="tarjeta itc' + (x.datos.length ? '' : ' sin-datos') + '"><h3><span class="num-itc">ITC-BT-' + (x.n < 10 ? '0' : '') + x.n + '</span> ' + esc(x.titulo) + '</h3>' +
        (x.datos.length ? '<ul class="lista">' + x.datos.map(function (d) { return '<li>' + esc(d[1]) + (d[2] ? ' <span class="ref-c">' + esc(d[2]) + '</span>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    }).join('') : '<p class="nota">Nada con esas palabras.</p>');
  }

  // ------------------------------------------------------------ acciones
  var ACCIONES = {
    volverObras: function () { OB.sub = 'ficha'; guardar(); pintar(); },
    ir: function (b) { var a = b.dataset.a; if (a.indexOf('tab:') === 0) C.irA(a.slice(4)); else irSub(a); },
    tomarViv: function (b, o) {
      if ((o.viv.estancias || []).length && !confirm('¿Cambiar las estancias de esta obra por las de la pestaña «Vivienda»? El replanteo se rehace con los mínimos.')) return;
      o.viv = C.viviendaActual(); o.ficha.superficie = o.viv.superficie; o.replanteo = {}; guardar(); pintar();
    },
    llevarViv: function (b, o) { C.cargarVivienda(o.viv); C.irA('vivienda'); },
    pasarDatos: function (b, o) {
      var f = o.ficha, dir = [f.direccion, f.municipio].filter(Boolean).join(', ');
      C.poner('b-cli', f.cliente); C.poner('b-cli-nif', f.nif); C.poner('b-cli-dir', dir); C.poner('b-cli-tel', [f.telefono, f.correo].filter(Boolean).join(' · '));
      C.poner('k-dir', dir); C.poner('k-titular', f.cliente); C.guardar(); C.recalcular();
      alert('Hecho: cliente y dirección pasados a «Presupuesto» y a «Verificar».');
    },
    repartir: function (b, o) { o.plan.jornadas = O.repartirJornadas(Number(b.dataset.j)); guardar(); pintar(); },
    planPartida: function (b, o) { o.plan = { jornadas: O.FASES.map(function (f) { return f.jornadas; }), esperas: O.FASES.map(function (f) { return f.espera; }) }; guardar(); pintar(); },
    anadirDiario: function (b, o) {
      if (!borrador.texto.trim() && !borrador.fotos.length && !Number(borrador.hOf)) { alert('Escribe algo, pon horas o añade una foto.'); return; }
      o.diario.push({ id: 'd' + Date.now().toString(36), fecha: borrador.fecha || hoy, fase: Number(borrador.fase) || 1, hOf: Number(borrador.hOf) || 0, hAy: Number(borrador.hAy) || 0, texto: borrador.texto, fotos: borrador.fotos });
      var f = fase(o, Number(borrador.fase) || 1); if (f.estado === 'pendiente') f.estado = 'curso';
      borrador = { fecha: hoy, fase: borrador.fase, hOf: 8, hAy: 8, texto: '', fotos: [] }; guardar(); pintar();
    },
    borrarDiario: function (b, o) {
      var d = o.diario.filter(function (x) { return x.id === b.dataset.id; })[0]; if (!d || !confirm('¿Borrar esta entrada del diario y sus fotos?')) return;
      (d.fotos || []).forEach(function (id) { borrarFoto(id).catch(function () {}); });
      o.diario.splice(o.diario.indexOf(d), 1); guardar(); pintar();
    },
    necViv: function (b, o) {
      NEC.forEach(function (x) { o.viv[x[0]] = !!o.visita.nec[x[0]]; });
      guardar(); C.cargarVivienda(o.viv); o.replanteo = {}; guardar(); pintar(); alert('Necesidades pasadas a la obra y a «Vivienda». El replanteo se ha rehecho con los nuevos mínimos.');
    },
    descDef: function (b, o) { o.memoria.descripcion = descripcionDef(o); guardar(); pintar(); },
    recDef: function (b, o) { o.memoria.receptores = receptoresDef(o); guardar(); pintar(); },
    anadirPunto: function (b, o) { o.replanteo[b.dataset.i].push({ circuito: 'C2', mecanismo: 'Base 16 A 2p+T', n: 1, altura: '30 cm', nota: '' }); guardar(); pintar(); },
    quitarPunto: function (b, o) { o.replanteo[b.dataset.i].splice(Number(b.dataset.j), 1); guardar(); pintar(); },
    minimosEst: function (b, o) { var i = Number(b.dataset.i); if (!confirm('¿Volver a los mínimos en esta estancia?')) return; o.replanteo[i] = O.replanteoInicial(o.viv.estancias[i], opViv(o.viv)); guardar(); pintar(); },
    pdfPlanning: function (b, o) { doc(o, 'Planning de obra', docPlanning(o)); },
    pdfDiario: function (b, o) { doc(o, 'Diario de obra', docDiario(o)); },
    pdfVisita: function (b, o) { doc(o, 'Informe de la visita', docVisita(o)); },
    pdfUnifilar: function (b, o) { doc(o, 'Esquema unifilar', docUnifilar(o)); },
    pdfMemoria: function (b, o) { doc(o, 'Memoria técnica (borrador)', docMemoria(o)); },
    pdfReplanteo: function (b, o) { doc(o, 'Hoja de replanteo', docReplanteo(o)); },
    nuevoParte: function (b, o) { o.seguridad.partes.push(nuevoParte(o)); guardar(); pintar(); },
    borrarParte: function (b, o) { if (!confirm('¿Borrar este parte de seguridad?')) return; o.seguridad.partes.splice(Number(b.dataset.i), 1); guardar(); pintar(); },
    pdfParte: function (b, o) { doc(o, 'Parte de seguridad', docParte(o, o.seguridad.partes[Number(b.dataset.i)])); },
    anadirExtra: function (b, o) { o.pedido.extra.push({ texto: '', n: 1, hecho: false }); guardar(); pintar(); },
    quitarExtra: function (b, o) { o.pedido.extra.splice(Number(b.dataset.j), 1); guardar(); pintar(); },
    pdfPedido: function (b, o) { doc(o, 'Pedido de material', docPedido(o)); },
    anadirGrupoTubo: function (b, o) { o.tubos.grupos.push({ n: 3, s: 1.5 }); guardar(); pintar(); },
    quitarGrupoTubo: function (b, o) { o.tubos.grupos.splice(Number(b.dataset.j), 1); guardar(); pintar(); },
    anadirPared: function (b, o) {
      var i = Number($('ota-est').value), e = o.viv.estancias[i];
      var cuantas = o.tapar.paredes.filter(function (p) { return p.estancia === i; }).length;
      o.tapar.paredes.push({ id: 'w' + Date.now().toString(36), estancia: i, nombre: $('ota-nom').value.trim() || 'Pared ' + (cuantas + 1), esBano: e.tipo === 'bano', checks: {}, fotos: [], nota: '' });
      guardar(); pintar();
    },
    paredesTodas: function (b, o) {
      (o.viv.estancias || []).forEach(function (e, i) { o.tapar.paredes.push({ id: 'w' + Date.now().toString(36) + i, estancia: i, nombre: 'Pared 1', esBano: e.tipo === 'bano', checks: {}, fotos: [], nota: '' }); });
      guardar(); pintar();
    },
    quitarPared: function (b, o) {
      var p = o.tapar.paredes[Number(b.dataset.i)]; if (!p || !confirm('¿Quitar esta pared y sus fotos?')) return;
      (p.fotos || []).forEach(function (id) { borrarFoto(id).catch(function () {}); });
      o.tapar.paredes.splice(Number(b.dataset.i), 1); guardar(); pintar();
    },
    taparFase5: function (b, o) {
      var ps = o.tapar.paredes, todas = function (k) { return ps.length && ps.every(function (p) { return p.checks && p.checks[k]; }); };
      var st = O.estadoTapar(ps), f = fase(o, 5);
      f.checks[0] = !!todas('diametro'); f.checks[1] = !!todas('guia'); f.checks[2] = ps.length > 0 && st.sinFotos === 0; f.checks[3] = st.todo && !!o.tapar.vb.fecha;
      if (f.estado === 'pendiente') f.estado = 'curso';
      guardar(); alert('Control de la fase 5 actualizado: ' + [f.checks[0], f.checks[1], f.checks[2], f.checks[3]].filter(Boolean).length + ' de 4 puntos.' + (f.checks[3] ? '' : ' Falta tener todas las paredes listas y la fecha del visto bueno.'));
    },
    pdfTapar: function (b, o) { doc(o, 'Registro antes de tapar', docTapar(o)); },
    pdfCuadro: function (b, o) { doc(o, 'Cuadro general', docCuadro(o)); },
    anadirElBano: function (b, o) { o.banos[b.dataset.i].elementos.push({ que: '', clase: 'base', d: '', h: '', dentro: false }); guardar(); pintar(); },
    quitarElBano: function (b, o) { o.banos[b.dataset.i].elementos.splice(Number(b.dataset.k), 1); guardar(); pintar(); },
    pdfBano: function (b, o) { doc(o, 'Baño: volúmenes', docBano(o)); },
    prepVerif: function (b, o) {
      var act = C.verif();
      var hay = act.verif.circuitos.some(function (c) { return c.cont !== '' || c.aisT !== '' || c.aisC !== ''; }) || act.verif.difs.some(function (d) { return d.t1 || d.mitad; });
      if (hay && !confirm('«Verificar» tiene medidas de otra hoja. ¿Cambiarlas por los datos de esta obra? (Si son de otra obra, guárdalas antes en ella.)')) return;
      if (equiposCaducados().length) alert('Ojo: hay equipos con la calibración caducada. No se ponen en la hoja.');
      C.cargarVerif(verifDeObra(o)); C.irA('verificaciones');
    },
    guardarVerif: function (b, o) {
      var v = C.verif(); v.fecha = hoy;
      if (o.verif && !confirm('¿Cambiar la hoja guardada el ' + fechaEs(o.verif.fecha) + ' por la de «Verificar»?')) return;
      o.verif = v; var f = fase(o, 9);
      f.checks[0] = !v.pend && !v.malos.length; f.checks[1] = !v.malos.length && !v.pend; if (f.estado === 'pendiente') f.estado = 'curso';
      guardar(); pintar();
    },
    abrirVerif: function (b, o) { if (!confirm('¿Cargar en «Verificar» la hoja guardada en esta obra? Se sustituye la que haya allí.')) return; C.cargarVerif(o.verif); C.irA('verificaciones'); },
    pdfVerifObra: function (b, o) { C.mostrarDocumento(o.verif.documento, 'Verificaciones ' + (o.ficha.nombre || '')); },
    pdfCIE: function (b, o) { doc(o, 'Datos para el CIE', docCIE(o)); },
    pdfActa: function (b, o) { doc(o, 'Acta de entrega', docActa(o)); },
    pdfManual: function (b, o) { doc(o, 'Manual de la instalación', docManual(o)); },
    pdfGarantia: function (b, o) { doc(o, 'Garantía', docGarantia(o)); },
    anadirEquipo: function () { OB.equipos.push({ tipo: O.EQUIPOS_MINIMOS[0], modelo: '', serie: '', ultima: '', meses: 12, cert: '' }); guardar(); pintar(); },
    equiposMinimos: function () { O.EQUIPOS_MINIMOS.forEach(function (t) { OB.equipos.push({ tipo: t, modelo: '', serie: '', ultima: '', meses: 12, cert: '' }); }); guardar(); pintar(); },
    quitarEquipo: function (b) { if (!confirm('¿Quitar este equipo?')) return; OB.equipos.splice(Number(b.dataset.i), 1); guardar(); pintar(); }
  };

  // ------------------------------------------------------------ documentos
  function empresa() { var c = C.campos(); return { nombre: c['b-emp'] || '', nif: c['b-emp-nif'] || '', hab: c['b-emp-hab'] || '', tel: c['b-emp-tel'] || '', inst: c['k-inst'] || '' }; }
  function cabeceraDoc(o, titulo, sub) {
    var f = o.ficha;
    return '<div class="doc"><h1>' + esc(titulo) + '</h1><p class="sub">' + esc(sub || f.nombre || '') + '</p>' +
      '<table class="datos"><tr><td>Obra: ' + hueco(f.nombre, 24) + '</td><td>Cliente: ' + hueco(f.cliente, 24) + '</td></tr>' +
      '<tr><td>Dirección: ' + hueco([f.direccion, f.municipio].filter(Boolean).join(', '), 30) + '</td><td>Fecha: ' + esc(fechaEs(hoy)) + '</td></tr></table>';
  }
  function pieDoc(t) { return '<div class="pie"><span>' + esc(t) + ' · Instalación eléctrica</span><span>' + esc(fechaEs(hoy)) + '</span></div></div>'; }
  function firmas(a, b) { return '<div class="bloque" style="margin-top:14px"><table class="firma"><tr><td>' + a + '</td><td>' + b + '</td></tr><tr><td class="hueco"></td><td class="hueco"></td></tr></table></div>'; }
  function doc(o, titulo, html) {
    C.mostrarDocumento(html, (titulo + ' ' + (o.ficha.nombre || '')).trim());
    pintarFotos($('vd-contenido')); pintarFotos($('imprimir'));
  }
  function fotosDoc(ids) { return ids && ids.length ? '<div class="doc-fotos">' + ids.map(function (id) { return '<img data-foto="' + esc(id) + '" alt="">'; }).join('') + '</div>' : ''; }

  function docPlanning(o) {
    var p = plan(o), h = cabeceraDoc(o, 'Planning de obra');
    if (!p) return h + '<p>Falta la fecha de inicio.</p>' + pieDoc('Planning');
    h += '<p>Inicio: <b>' + esc(fechaCorta(p.fases[0].inicio)) + '</b> · Fin previsto: <b>' + esc(fechaCorta(p.fin)) + '</b> · ' + n(p.jornadasObra, 1) + ' jornadas en obra. Sin sábados, domingos ni festivos.</p>';
    h += '<table><tr><th>Fase</th><th class="der">Jornadas</th><th>Empieza</th><th>Termina</th></tr>';
    p.fases.forEach(function (f, i) { h += '<tr><td>' + O.FASES[i].n + '. ' + esc(O.FASES[i].nombre) + (O.FASES[i].oficina ? ' (oficina)' : '') + '</td><td class="der">' + n(f.jornadas) + '</td><td>' + esc(fechaCorta(f.inicio)) + '</td><td>' + esc(fechaCorta(f.fin)) + '</td></tr>'; });
    h += '</table><div class="bloque">' + gantt(p) + '</div><p class="ref">Duraciones estimadas. Las esperas dependen de otros oficios (albañil, pintor, cocina).</p>';
    return h + pieDoc('Planning');
  }
  function docDiario(o) {
    var h = cabeceraDoc(o, 'Diario de obra'), hd = O.horasDiario(o.diario, o.plan.jornadas);
    var lista = (o.diario || []).slice().sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
    h += '<table><tr><th>Fecha</th><th>Fase</th><th class="der">Oficial</th><th class="der">Ayudante</th><th>Trabajos</th></tr>';
    lista.forEach(function (d) { h += '<tr><td>' + esc(fechaEs(d.fecha)) + '</td><td>' + d.fase + '. ' + esc(O.FASES[d.fase - 1].nombre) + '</td><td class="der">' + n(d.hOf || 0, 1) + ' h</td><td class="der">' + n(d.hAy || 0, 1) + ' h</td><td>' + esc(d.texto).replace(/\n/g, '<br>') + fotosDoc(d.fotos) + '</td></tr>'; });
    h += '<tr class="total"><td colspan="2">Total</td><td class="der">' + n(hd.total.oficial, 1) + ' h</td><td class="der">' + n(hd.total.ayudante, 1) + ' h</td><td>Previstas: ' + n(hd.total.previstas, 1) + ' h por persona</td></tr></table>';
    return h + pieDoc('Diario de obra');
  }
  function docVisita(o) {
    var v = o.visita, h = cabeceraDoc(o, 'Informe de la visita', 'Estudio previo de la instalación eléctrica');
    var f = o.ficha;
    h += '<p>Potencia prevista: <b>' + n(Number(f.potencia) || 0) + ' W</b> · ' + (f.suministro === 'tri' ? 'trifásico' : 'monofásico') + ' · potencia contratada: ' + (f.potContratada ? n(Number(f.potContratada)) + ' kW' : '____') + (f.cups ? ' · CUPS ' + esc(f.cups) : '') + '</p>';
    var ET = { bien: '<span class="ok">✔ Bien</span>', revisar: '⚠ Revisar', mal: '<span class="mal">✘ Mal o no existe</span>', na: 'No aplica', '': '—' };
    ITEMS.forEach(function (it) {
      var x = v.items[it[0]] || {};
      h += '<div class="bloque"><h2>' + esc(it[1]) + ' · ' + ET[x.estado || ''] + '</h2>';
      if (it[0] === 'di' && Number(v.diL)) { var d = O.comprobarDI({ potencia: f.potencia, longitud: v.diL, linea: v.diLinea, sistema: f.suministro, material: v.diMat, sExistente: v.diS }); h += '<p>Existente: ' + (v.diS ? sec(Number(v.diS)) + ' mm²' : '____') + ' · longitud ' + n(Number(v.diL)) + ' m · necesaria: <b>' + (d.necesaria != null ? sec(d.necesaria) + ' mm²' : '—') + '</b> ' + (d.ok == null ? '' : d.ok ? '<span class="ok">✔ vale</span>' : '<span class="mal">✘ cambiar</span>') + ' <span class="ref">' + esc(d.ref) + '</span></p>'; }
      if (it[0] === 'tierra' && v.tierraR !== '') { var t = O.comprobarTierra(v.tierraR, 30, v.pararrayos); h += '<p>R medida: ' + n(t.R, 1) + ' Ω · máximo ' + n(t.max, 0) + ' Ω ' + (t.ok ? '<span class="ok">✔</span>' : '<span class="mal">✘</span>') + ' · recomendado ≤ ' + t.practico + ' Ω <span class="ref">' + esc(t.ref) + '</span></p>'; }
      if (it[0] === 'cuadro' && v.igaExist) h += '<p>IGA existente: ' + esc(v.igaExist) + ' A · necesario: ' + O.escalonDe(f.potencia).iga + ' A</p>';
      if (x.nota) h += '<p>' + esc(x.nota).replace(/\n/g, '<br>') + '</p>';
      h += fotosDoc(x.fotos) + '</div>';
    });
    var nec = NEC.filter(function (x) { return v.nec[x[0]]; }).map(function (x) { return x[1]; });
    h += '<div class="bloque"><h2>Necesidades del cliente</h2><p>' + (nec.length ? nec.map(esc).join(' · ') : 'Las básicas.') + '</p>' + (v.obs ? '<p>' + esc(v.obs).replace(/\n/g, '<br>') + '</p>' : '') + '</div>';
    return h + firmas('El instalador (firma)', 'El cliente (enterado)') + pieDoc('Informe de la visita');
  }
  function docUnifilar(o) {
    var q = cuadroDe(o), h = cabeceraDoc(o, 'Esquema unifilar');
    h += '<div class="bloque">' + O.unifilarSVG(datosUnifilar(o)) + '</div>';
    h += '<div class="bloque"><h2>Cuadro general</h2><table><tr><th>Dispositivo</th><th>Características</th></tr><tr><td>Interruptor general automático</td><td>' + q.iga + ' A, ' + (o.ficha.suministro === 'tri' ? '4P' : '2P') + ', poder de corte ≥ 4.500 A (ITC-BT-17 ap. 1.3)</td></tr>' +
      (o.cuadro.sobretensiones ? '<tr><td>Protector contra sobretensiones</td><td>Transitorias y permanentes (ITC-BT-23)</td></tr>' : '') +
      q.grupos.map(function (g, i) { return '<tr><td>Diferencial ' + (i + 1) + '</td><td>' + q.difCalibre + ' A, 30 mA · ' + g.circuitos.map(function (c) { return c.id; }).join(', ') + '</td></tr>'; }).join('') + '</table></div>';
    return h + pieDoc('Esquema unifilar');
  }
  function docMemoria(o) {
    var f = o.ficha, r = vivienda(o), q = cuadroDe(o), emp = empresa(), cal = O.calculosCircuitos(r.circuitos, o.longitudes), docu = O.documentacion(f.vivienda, f.potencia);
    var h = '<div class="doc"><h1>Memoria Técnica de Diseño · borrador</h1><p class="sub">Datos para pasar al modelo oficial de la Comunidad Autónoma (ITC-BT-04 ap. 2.2)</p>';
    h += '<div class="bloque"><h2>1. Titular</h2><table class="datos"><tr><td>Nombre: ' + hueco(f.cliente) + '</td><td>NIF: ' + hueco(f.nif) + '</td></tr><tr><td>Teléfono: ' + hueco(f.telefono) + '</td><td>Correo: ' + hueco(f.correo) + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>2. Quien firma la memoria</h2><table class="datos"><tr><td>Empresa instaladora: ' + hueco(emp.nombre) + '</td><td>NIF: ' + hueco(emp.nif) + '</td></tr><tr><td>Instalador autorizado: ' + hueco(emp.inst) + '</td><td>N.º de habilitación: ' + hueco(emp.hab) + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>3. Emplazamiento y uso</h2><table><tr><td>Emplazamiento</td><td>' + hueco([f.direccion, f.municipio].filter(Boolean).join(', '), 30) + '</td></tr><tr><td>Uso</td><td>Vivienda ' + (f.vivienda === 'unifamiliar' ? 'unifamiliar' : 'en edificio') + ' · ' + n(Number(o.viv.superficie) || 0) + ' m² útiles</td></tr>' +
      '<tr><td>Tipo de obra</td><td>' + { reforma: 'Reforma integral', nueva: 'Instalación nueva', ampliacion: 'Ampliación o modificación' }[f.tipo] + '</td></tr><tr><td>Documentación</td><td>' + esc(docu.doc) + ' (' + esc(docu.ref) + ')</td></tr>' +
      '<tr><td>Grado de electrificación</td><td>' + (r.elevada ? 'Elevado' : 'Básico') + (r.motivos.length ? ' (' + r.motivos.map(esc).join('; ') + ')' : '') + ' · ITC-BT-10 ap. 2.1 e ITC-BT-25</td></tr>' +
      '<tr><td>Potencia prevista</td><td>' + n(Number(f.potencia) || 0) + ' W · IGA ' + q.iga + ' A · ' + (f.suministro === 'tri' ? 'trifásico 400/230 V' : 'monofásico 230 V') + ' · esquema ' + esc(f.esquema) + '</td></tr></table></div>';
    var rec = String(o.memoria.receptores || receptoresDef(o)).split('\n').filter(function (x) { return x.trim(); });
    h += '<div class="bloque"><h2>4. Receptores previstos</h2><ul>' + rec.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="bloque"><h2>5. Cálculos justificativos</h2>';
    if (q.di.s) {
      var dchk = q.di.longitud ? O.comprobarDI({ potencia: f.potencia, longitud: q.di.longitud, linea: o.visita.diLinea, sistema: f.suministro, material: q.di.material, sExistente: q.di.s }) : null;
      h += '<p><b>Derivación individual:</b> ' + sec(q.di.s) + ' mm² ' + (q.di.material === 'al' ? 'Al' : 'Cu') + (q.di.longitud ? ', ' + n(q.di.longitud) + ' m' : '') + (dchk ? '; I = ' + n(dchk.calculo.Ib, 1) + ' A; caída máxima ' + n(dchk.calculo.pct) + ' %; sección necesaria ' + sec(dchk.necesaria) + ' mm² ' + (dchk.ok ? '<span class="ok">✔</span>' : '<span class="mal">✘</span>') : '') + ' <span class="ref">(ITC-BT-15 ap. 3)</span></p>';
    }
    h += '<table><tr><th>Circuito</th><th class="der">I cálculo</th><th class="der">PIA</th><th class="der">mm²</th><th class="der">Tubo</th><th class="der">L</th><th class="der">Caída</th></tr>';
    cal.forEach(function (c) { h += '<tr><td>' + esc(c.id + ' ' + c.nombre) + '</td><td class="der">' + (c.I != null ? n(c.I, 2) + ' A' : '—') + '</td><td class="der">' + (c.pia ? c.pia + ' A' : 'BT-52') + '</td><td class="der">' + sec(c.s) + '</td><td class="der">Ø' + (c.tubo || '') + '</td><td class="der">' + n(c.L) + ' m</td><td class="der">' + (c.cdt != null ? n(c.cdt, 2) + ' % ' + (c.ok ? '<span class="ok">✔</span>' : '<span class="mal">✘</span>') : '—') + '</td></tr>'; });
    var sobre = cal.filter(function (c) { return c.I != null && c.pia && c.I > c.pia + 1e-9; });
    if (sobre.length) h += '<tr><td colspan="7" class="ref">' + sobre.map(function (c) { return esc(c.id); }).join(', ') + ': la intensidad calculada supera el automático; cada base con fusible o automático de 16 A, o circuitos independientes (ITC-BT-25, Tabla 1, nota 8).</td></tr>';
    h += '</table><p class="ref">I = n·Ia·Fs·Fu (ITC-BT-25 ap. 3, Tabla 1). Caída con la intensidad del automático hasta el punto más alejado, γ = 48 m/Ω·mm², límite del 3 % (ITC-BT-19 ap. 2.2.2 y Guía, Anexo 2). Cobre 450/750 V bajo tubo (ITC-BT-19, Tabla 1, método B1).</p></div>';
    h += '<div class="bloque"><h2>6. Memoria descriptiva</h2><p>' + esc(o.memoria.descripcion || descripcionDef(o)) + '</p></div>';
    h += '<div class="bloque"><h2>7. Esquema unifilar</h2>' + O.unifilarSVG(datosUnifilar(o)) + '</div>';
    h += '<div class="bloque"><h2>8. Croquis del trazado: puntos por estancia</h2>' + tablaPuntos(o) + '<p class="ref">Ver la hoja de replanteo firmada para la situación de cada punto.</p></div>';
    return h + firmas('El instalador autorizado (firma)', 'Fecha') + pieDoc('Memoria Técnica de Diseño · borrador');
  }
  function tablaPuntos(o) {
    var est = o.viv.estancias || [], nombres = nombreEstancias(est), op = opViv(o.viv);
    var h = '<table><tr><th>Estancia</th><th>Circ.</th><th>Mecanismo</th><th class="der">N.º</th><th>Altura</th></tr>';
    est.forEach(function (e, i) {
      var pts = o.replanteo[i] || O.replanteoInicial(e, op);
      pts.forEach(function (p, j) { h += '<tr><td>' + (j === 0 ? esc(nombres[i]) : '') + '</td><td>' + esc(p.circuito) + '</td><td>' + esc(p.mecanismo) + '</td><td class="der">' + esc(p.n) + '</td><td>' + esc(p.altura) + '</td></tr>'; });
    });
    return h + '</table>';
  }
  function docReplanteo(o) {
    var est = o.viv.estancias || [], op = opViv(o.viv), nombres = nombreEstancias(est);
    var h = cabeceraDoc(o, 'Hoja de replanteo', 'Situación de puntos de luz, mecanismos y tomas');
    h += tablaPuntos(o);
    var faltan = []; est.forEach(function (e, i) { var c = O.comprobarReplanteo(e, o.replanteo[i] || O.replanteoInicial(e, op), op); if (!c.ok) faltan.push(nombres[i]); });
    h += '<p>' + (faltan.length ? '<span class="mal">✘ Por debajo del mínimo de la ITC-BT-25 (Tabla 2): ' + faltan.map(esc).join(', ') + '.</span>' : '<span class="ok">✔ Cumple los mínimos de la ITC-BT-25 (Tabla 2) en todas las estancias.</span>') + '</p>';
    h += '<p class="ref">Cuadro entre 1,4 y 2 m (ITC-BT-17 ap. 1.1). Tomas de baño fuera de los volúmenes 0, 1 y 2 (ITC-BT-27). Las demás alturas son las habituales y las acuerda el cliente.</p>';
    h += '<p>El cliente ha recorrido la vivienda con el instalador y da su conformidad a la situación de los puntos. Los cambios posteriores se presupuestan aparte.</p>';
    return h + firmas('El instalador (firma)', 'Conforme el cliente (firma y fecha)') + pieDoc('Hoja de replanteo');
  }

  function docParte(o, p) {
    var h = cabeceraDoc(o, 'Parte de seguridad del día', 'Trabajos de instalación eléctrica · RD 614/2001'), F = O.FASES[(Number(p.fase) || 1) - 1];
    h += '<table class="datos"><tr><td>Fecha: ' + esc(fechaEs(p.fecha)) + '</td><td>Fase: ' + F.n + '. ' + esc(F.nombre) + '</td></tr><tr><td>Zona: ' + hueco(p.lugar, 24) + '</td><td>Trabajadores: ' + hueco(p.trabajadores, 24) + '</td></tr></table>';
    if (p.sinTension !== false) h += '<div class="bloque"><h2>Trabajo sin tensión: cinco reglas</h2><table>' + O.REGLAS.map(function (r) { return '<tr><td>' + (p.reglas[r.n] ? '<span class="ok">☑</span>' : '☐') + '</td><td><b>' + r.n + '. ' + esc(r.titulo) + '</b> · ' + esc(r.texto) + '</td></tr>'; }).join('') + '</table><p class="ref">RD 614/2001, anexo II, A.1</p></div>';
    else h += '<p>Hoy no se trabaja en la instalación eléctrica sin tensión (rozas, tubos u otros trabajos sin contacto con partes activas).</p>';
    var rs = O.RIESGOS.filter(function (r) { return p.riesgos[r.clave]; });
    h += '<div class="bloque"><h2>Riesgos y medidas</h2><table><tr><th>Riesgo</th><th>Medidas</th><th>Protección</th></tr>' + (rs.map(function (r) { return '<tr><td>' + esc(r.riesgo) + '</td><td>' + esc(r.medidas) + '</td><td>' + r.epis.map(function (e) { return esc(O.EPIS[e]); }).join(', ') + '</td></tr>'; }).join('') || '<tr><td colspan="3">Sin riesgos marcados.</td></tr>') + '</table></div>';
    var es = Object.keys(O.EPIS).filter(function (k) { return p.epis[k]; });
    h += '<div class="bloque"><h2>Equipos de protección comprobados</h2><p>' + (es.map(function (k) { return esc(O.EPIS[k]); }).join(' · ') || '—') + '</p></div>';
    h += '<div class="bloque"><h2>Reposición de la tensión</h2><table>' + O.REPOSICION.map(function (t, j) { return '<tr><td>' + (p.repuesta[j] ? '<span class="ok">☑</span>' : '☐') + '</td><td>' + esc(t) + '</td></tr>'; }).join('') + '</table><p class="ref">RD 614/2001, anexo II, A.2</p></div>';
    if (p.notas) h += '<p>' + esc(p.notas).replace(/\n/g, '<br>') + '</p>';
    h += '<p class="ref">Ayuda para preparar el trabajo del día. No sustituye a la evaluación de riesgos de la empresa ni al plan de seguridad y salud cuando la obra lo exija.</p>';
    return h + firmas('Responsable de los trabajos (firma)', 'Trabajadores (enterados, firma)') + pieDoc('Parte de seguridad');
  }
  function docPedido(o) {
    var p = pedido(o), emp = empresa(), h = cabeceraDoc(o, 'Pedido de material', 'Instalación eléctrica · ' + (o.ficha.nombre || ''));
    if (emp.nombre || emp.tel) h += '<p>Empresa: ' + esc(emp.nombre) + (emp.tel ? ' · ' + esc(emp.tel) : '') + '</p>';
    var grupo = '';
    h += '<table><tr><th>Material</th><th class="der">Cantidad</th><th>Ud.</th><th>✓</th></tr>';
    p.lineas.forEach(function (l) {
      if (l.grupo !== grupo) { grupo = l.grupo; h += '<tr class="grupo"><td colspan="4"><b>' + esc(grupo) + '</b></td></tr>'; }
      var c = cantidadPedido(o, l); if (!c) return;
      h += '<tr><td>' + esc(l.texto) + '</td><td class="der">' + n(c) + '</td><td>' + esc(l.unidad) + '</td><td>' + (o.pedido.hecho[l.clave] ? '☑' : '☐') + '</td></tr>';
    });
    var ex = o.pedido.extra.filter(function (x) { return x.texto && Number(x.n); });
    if (ex.length) { h += '<tr class="grupo"><td colspan="4"><b>Otros</b></td></tr>'; ex.forEach(function (x) { h += '<tr><td>' + esc(x.texto) + '</td><td class="der">' + n(Number(x.n)) + '</td><td>ud</td><td>' + (x.hecho ? '☑' : '☐') + '</td></tr>'; }); }
    h += '</table><p class="ref">Cantidades estimadas a partir del replanteo y de los circuitos (ITC-BT-25, Tabla 1). Colores según la ITC-BT-19 ap. 2.2.4.</p>';
    return h + pieDoc('Pedido de material');
  }
  function docTapar(o) {
    var est = o.viv.estancias || [], nombres = nombreEstancias(est), st = O.estadoTapar(o.tapar.paredes);
    var h = cabeceraDoc(o, 'Registro antes de tapar', 'Situación de tubos y cajas antes de cerrar las rozas');
    h += '<p>' + (st.todo ? '<span class="ok">✔ Todas las paredes revisadas y fotografiadas.</span>' : '<span class="mal">' + (st.total - st.listas) + ' de ' + st.total + ' paredes sin completar.</span>') + '</p>';
    o.tapar.paredes.forEach(function (p) {
      var ctl = O.controlTapar(p.esBano);
      h += '<div class="bloque pared-doc"><h2>' + esc(nombres[p.estancia] || 'Estancia') + ' · ' + esc(p.nombre || 'Pared') + '</h2><p class="checks">' + ctl.map(function (c) { return (p.checks[c.clave] ? '<span class="ok">☑</span> ' : '☐ ') + esc(c.texto); }).join('<br>') + '</p>' +
        (p.nota ? '<p>' + esc(p.nota).replace(/\n/g, '<br>') + '</p>' : '') + fotosDoc(p.fotos) + '</div>';
    });
    h += '<p class="ref">Recubrimiento de 1 cm (ITC-BT-21 ap. 2.3). Separación de 3 cm con otras canalizaciones (ITC-BT-20 ap. 2.1.1). Guarde este registro: muestra por dónde van los tubos para no perforarlos.</p>';
    h += '<p>Visto bueno para tapar: ' + (o.tapar.vb.fecha ? esc(fechaEs(o.tapar.vb.fecha)) : '____') + ' · ' + hueco(o.tapar.vb.por, 20) + '</p>';
    return h + firmas('El instalador (firma)', 'Responsable de la obra o cliente (firma)') + pieDoc('Registro antes de tapar');
  }

  function docCuadro(o) {
    var q = cuadroDe(o), m = montaje(o), emp = empresa(), h = cabeceraDoc(o, 'Cuadro general de mando y protección');
    h += '<div class="bloque"><h2>Montaje (' + m.ocupados + ' módulos, filas de ' + m.porFila + ')</h2>' + dibujoCuadro(m, o, true) + '</div>';
    h += '<div class="bloque"><h2>Aparatos</h2><table><tr><th>Aparato</th><th>Características</th><th>Rótulo</th></tr>';
    m.filas.forEach(function (f) { f.forEach(function (p) { h += '<tr><td>' + esc(p.texto) + '</td><td>' + esc(p.tipo === 'pia' ? (p.circuito.pia ? p.circuito.pia + ' A · ' : '') + sec(p.circuito.s) + ' mm²' : p.tipo === 'iga' ? q.iga + ' A, poder de corte ' + n(Number(o.cuadro2.pcIga), 1) + ' kA' : p.tipo === 'dif' ? p.sub + ', 30 mA' : 'Transitorias y permanentes') + '</td><td>' + esc(o.rotulos[p.clave] || rotuloDef(p)) + '</td></tr>'; }); });
    h += '</table><p class="ref">IGA de 4.500 A de poder de corte como mínimo (ITC-BT-17 ap. 1.3). Un diferencial por cada cinco circuitos (ITC-BT-25 ap. 2.3.2).</p></div>';
    h += '<div class="bloque"><h2>Rótulos para recortar (18 mm por módulo)</h2><div class="rotulos">';
    var tiras = [[]], mt = 0;
    m.filas.forEach(function (f, fi) {
      if (fi && tiras[tiras.length - 1].length) { tiras.push([]); mt = 0; }
      f.forEach(function (p) { if (mt + p.mod > 10) { tiras.push([]); mt = 0; } tiras[tiras.length - 1].push(p); mt += p.mod; });
    });
    tiras.forEach(function (t) { h += '<div class="tira">' + t.map(function (p) { return '<span style="width:' + (p.mod * 18) + 'mm;border-top:2mm solid ' + p.color + '"><b>' + esc(p.texto) + '</b>' + esc(o.rotulos[p.clave] || rotuloDef(p)) + '</span>'; }).join('') + '</div>'; });
    h += '</div></div>';
    h += '<div class="bloque"><h2>Placa del instalador</h2><div class="placa"><b>' + esc(emp.nombre || '________________') + '</b><br>Instalación: ' + (o.cuadro2.fecha ? esc(fechaEs(o.cuadro2.fecha)) : '__/__/____') + ' · Interruptor general: ' + q.iga + ' A' + (emp.hab ? '<br>N.º de habilitación: ' + esc(emp.hab) : '') + '</div><p class="ref">ITC-BT-26 ap. 5: nombre o marca, fecha e intensidad del IGA, con caracteres indelebles.</p></div>';
    return h + pieDoc('Cuadro general');
  }
  function docBano(o) {
    var est = o.viv.estancias || [], nombres = nombreEstancias(est), h = cabeceraDoc(o, 'Baño: volúmenes y mecanismos', 'ITC-BT-27');
    var TB = {}; TIPOS_BANO.forEach(function (t) { TB[t[0]] = t[1]; });
    var CL = {}; O.CLASES_BANO.forEach(function (c) { CL[c[0]] = c[1]; });
    Object.keys(o.banos).forEach(function (i) {
      var b = o.banos[i]; if (!est[i]) return;
      h += '<div class="bloque"><h2>' + esc(nombres[i]) + ' · ' + esc(TB[b.tipo]) + '</h2>' + svgBano(b);
      h += '<table><tr><th>N.º</th><th>Qué es</th><th class="der">Distancia</th><th class="der">Altura</th><th>Volumen</th><th>Resultado</th></tr>';
      filasBano(b).forEach(function (f, k) { h += '<tr><td>' + (k + 1) + '</td><td>' + esc(f.e.que || CL[f.e.clase]) + '</td><td class="der">' + (f.e.dentro ? 'encima' : f.e.d !== '' ? n(Number(f.e.d), 2) + ' m' : '—') + '</td><td class="der">' + (f.e.h !== '' ? n(Number(f.e.h), 2) + ' m' : '—') + '</td><td>' + (!f.v ? '—' : f.v.vol == null ? 'Fuera' : f.v.vol) + '</td><td>' + (!f.p ? '' : f.p.ok === false ? '<span class="mal">✘ ' + esc(f.p.texto) + '</span>' : '<span class="ok">✔</span> ' + esc(f.p.texto)) + '</td></tr>'; });
      h += '</table><p><b>Equipotencial suplementaria:</b> ' + (O.EQUIPOTENCIAL.filter(function (t, j) { return b.equi[j]; }).map(esc).join(' · ') || 'sin marcar') + '</p></div>';
    });
    h += '<p class="ref">Volúmenes: ITC-BT-27 ap. 2.1 (2,25 m de altura; 0,6 m el volumen 2 y 2,4 m más el volumen 3). Requisitos: Tabla 1. Equipotencial: ap. 2.2.</p>';
    return h + firmas('El instalador (firma)', 'Fecha') + pieDoc('Baño: volúmenes');
  }

  function docCIE(o) {
    var f = o.ficha, q = cuadroDe(o), emp = empresa(), v = o.verif, docu = O.documentacion(f.vivienda, f.potencia);
    var h = '<div class="doc"><h1>Datos para el Certificado de Instalación Eléctrica</h1><p class="sub">Resumen para pasar al modelo oficial de la Comunidad Autónoma · no es el certificado</p>';
    h += '<div class="bloque"><h2>Titular y emplazamiento</h2><table class="datos"><tr><td>Titular: ' + hueco(f.cliente, 24) + '</td><td>NIF: ' + hueco(f.nif) + '</td></tr><tr><td colspan="2">Emplazamiento: ' + hueco([f.direccion, f.municipio].filter(Boolean).join(', '), 40) + '</td></tr>' +
      '<tr><td>CUPS: ' + hueco(f.cups, 22) + '</td><td>Expediente: ' + hueco(o.entrega.expediente) + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>Empresa instaladora</h2><table class="datos"><tr><td>Empresa: ' + hueco(emp.nombre, 24) + '</td><td>NIF: ' + hueco(emp.nif) + '</td></tr><tr><td>Instalador autorizado: ' + hueco(emp.inst, 20) + '</td><td>N.º de habilitación: ' + hueco(emp.hab) + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>Instalación</h2><table><tr><td>Uso</td><td>Vivienda ' + (f.vivienda === 'unifamiliar' ? 'unifamiliar' : 'en edificio') + ' · ' + n(Number(o.viv.superficie) || 0) + ' m²</td></tr><tr><td>Tipo de obra</td><td>' + { reforma: 'Reforma', nueva: 'Nueva', ampliacion: 'Ampliación o modificación' }[f.tipo] + '</td></tr>' +
      '<tr><td>Documentación técnica</td><td>' + esc(docu.doc) + '</td></tr><tr><td>Potencia prevista</td><td>' + n(Number(f.potencia) || 0) + ' W · ' + (f.suministro === 'tri' ? 'trifásica 400/230 V' : 'monofásica 230 V') + '</td></tr>' +
      '<tr><td>Interruptor general</td><td>' + q.iga + ' A</td></tr><tr><td>Derivación individual</td><td>' + (q.di.s ? sec(q.di.s) + ' mm² ' + (q.di.material === 'al' ? 'Al' : 'Cu') + (q.di.longitud ? ', ' + n(q.di.longitud) + ' m' : '') : '____') + '</td></tr>' +
      '<tr><td>Esquema de conexión a tierra</td><td>' + esc(f.esquema) + '</td></tr><tr><td>Circuitos</td><td>' + q.r.circuitos.map(function (c) { return esc(c.id) + ' ' + (c.pia ? c.pia + ' A' : '') + ' ' + sec(c.s) + ' mm²'; }).join(' · ') + '</td></tr>' +
      '<tr><td>Diferenciales</td><td>' + q.grupos.length + ' × ' + q.difCalibre + ' A, 30 mA</td></tr><tr><td>Fecha de fin</td><td>' + (o.entrega.fechaFin ? esc(fechaEs(o.entrega.fechaFin)) : '____') + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>Verificaciones</h2>' + (v ? '<table><tr><td>Resistencia de tierra</td><td>' + (v.tierra.ra != null ? n(v.tierra.ra, 1) + ' Ω (máximo ' + n(v.tierra.max, 0) + ' Ω)' : '____') + '</td></tr><tr><td>Aislamiento mínimo exigido</td><td>' + n(v.aislamiento.min) + ' MΩ a ' + v.aislamiento.ensayo + ' V</td></tr>' +
      '<tr><td>Resultado</td><td>' + (v.malos.length ? '<span class="mal">✘ ' + v.malos.map(esc).join(', ') + '</span>' : v.pend ? 'Faltan ' + v.pend + ' medidas' : '<span class="ok">✔ Todo cumple</span>') + ' (hoja del ' + esc(fechaEs(v.fecha)) + ')</td></tr><tr><td>Equipos de medida</td><td>' + esc(v.campos['k-equipo'] || '') + '</td></tr></table>' : '<p>Sin hoja de verificaciones guardada en la obra.</p>') + '</div>';
    h += '<p class="ref">Documentación y puesta en servicio: ITC-BT-04. Verificaciones: ITC-BT-05 y Guía, Anexo 4.</p>';
    return h + pieDoc('Datos para el CIE');
  }
  function docActa(o) {
    var e = o.entrega, h = cabeceraDoc(o, 'Acta de entrega de la instalación eléctrica');
    h += '<p>En la fecha indicada, la empresa instaladora entrega al titular la instalación eléctrica de la vivienda, terminada y probada' + (o.verif && !o.verif.malos.length && !o.verif.pend ? ', con todas las verificaciones superadas' : '') + '.</p>';
    h += '<div class="bloque"><h2>Documentación y elementos entregados</h2><table>' + O.DOCS_ENTREGA.map(function (t, j) { return '<tr><td>' + (e.docs[j] ? '<span class="ok">☑</span>' : '☐') + '</td><td>' + esc(t) + '</td></tr>'; }).join('') + '</table></div>';
    h += '<div class="bloque"><h2>Observaciones</h2><p>' + (e.obs ? esc(e.obs).replace(/\n/g, '<br>') : 'Ninguna.') + '</p></div>';
    h += '<p>Fecha de entrega: <b>' + (e.fecha ? esc(fechaEs(e.fecha)) : '____') + '</b>. Desde esta fecha corre el plazo de garantía.</p>';
    return h + firmas('La empresa instaladora (firma)', 'Recibe el titular (firma)') + pieDoc('Acta de entrega');
  }
  function docManual(o) {
    var f = o.ficha, q = cuadroDe(o), m = montaje(o), emp = empresa(), tel = o.entrega.telefono || emp.tel;
    var h = '<div class="doc"><h1>Manual de su instalación eléctrica</h1><p class="sub">' + esc([f.direccion, f.municipio].filter(Boolean).join(', ') || f.nombre || '') + '</p>';
    h += '<div class="bloque"><h2>Su instalación</h2><table><tr><td>Potencia prevista</td><td>' + n(Number(f.potencia) || 0) + ' W · interruptor general de ' + q.iga + ' A</td></tr>' + (f.potContratada ? '<tr><td>Potencia contratada</td><td>' + n(Number(f.potContratada)) + ' kW (si conecta más a la vez, salta el limitador)</td></tr>' : '') +
      '<tr><td>Circuitos</td><td>' + q.r.circuitos.length + ' circuitos y ' + q.grupos.length + ' diferenciales de 30 mA</td></tr><tr><td>Empresa instaladora</td><td>' + esc(emp.nombre || '____') + (tel ? ' · ' + esc(tel) : '') + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>Su cuadro</h2>' + dibujoCuadro(m, o, true) + '<table><tr><th>Aparato</th><th>Qué alimenta</th></tr>' + m.filas.map(function (fl) { return fl.map(function (p) { return '<tr><td>' + esc(p.texto) + '</td><td>' + esc(o.rotulos[p.clave] || rotuloDef(p)) + '</td></tr>'; }).join(''); }).join('') + '</table></div>';
    h += '<div class="bloque"><h2>Si se va la luz</h2><ul><li><b>Salta un automático</b> (C1, C2…): hay demasiados aparatos a la vez en ese circuito o uno averiado. Desconecte alguno y súbalo.</li>' +
      '<li><b>Salta un diferencial</b> (ID): hay una fuga a tierra. Baje los automáticos que cuelgan de él, suba el diferencial y vaya subiendo los automáticos uno a uno: el que lo hace saltar es el circuito con el problema. Desenchufe los aparatos de ese circuito y pruebe de nuevo.</li>' +
      '<li><b>Salta el general</b> o el limitador de la compañía: demasiada potencia a la vez. Apague el horno, la vitrocerámica o el aire y vuelva a subirlo.</li>' +
      '<li>Si vuelve a saltar sin motivo, <b>no lo fuerce</b>: llame a la empresa instaladora.</li></ul></div>';
    h += '<div class="bloque"><h2>Cuidados</h2><ul><li>Pulse de vez en cuando el botón de prueba «T» de cada diferencial: debe saltar. Muchos fabricantes recomiendan hacerlo una vez al mes.</li>' +
      '<li>En el baño, no use aparatos enchufados cerca de la bañera o la ducha.</li><li>No use ladrones ni alargadores para aparatos de mucha potencia (estufas, hornos, aire).</li>' +
      '<li>Antes de taladrar una pared, mire el registro de fotos antes de tapar: los tubos van en recto, en horizontal cerca del techo o del suelo y en vertical cerca de las esquinas y de los mecanismos.</li>' +
      '<li>Cualquier ampliación o cambio debe hacerlo una empresa instaladora habilitada.</li></ul></div>';
    return h + pieDoc('Manual de la instalación');
  }
  function docGarantia(o) {
    var e = o.entrega, emp = empresa(), desde = e.garantiaDesde || e.fecha, meses = Number(e.garantiaMeses) || 12;
    var hasta = desde ? O.sumarMeses(desde, meses) : null;
    var h = cabeceraDoc(o, 'Garantía de la instalación eléctrica');
    h += '<p><b>' + esc(emp.nombre || 'La empresa instaladora') + '</b> garantiza la instalación eléctrica realizada en la vivienda indicada durante <b>' + meses + ' meses</b>' + (desde ? ', desde el ' + esc(fechaEs(desde)) + ' hasta el ' + esc(fechaEs(hasta)) : ', desde la fecha de entrega') + '.</p>';
    h += '<div class="bloque"><h2>Condiciones</h2><p>' + esc(e.garantiaTexto || '').replace(/\n/g, '<br>') + '</p></div>';
    h += '<p class="ref">Esta garantía se suma a los derechos que la ley reconozca al titular.</p>';
    return h + firmas('La empresa instaladora (firma y sello)', 'El titular (enterado)') + pieDoc('Garantía');
  }

  // ------------------------------------------------------------ copia de seguridad (en «Fuentes y ajustes»)
  function exportar() {
    var ids = []; OB.obras.forEach(function (o) { ids = ids.concat(fotosDeObra(o)); });
    var fotos = {};
    Promise.all(ids.map(function (id) {
      return leerFoto(id).then(function (b) { if (!b) return; return new Promise(function (ok) { var fr = new FileReader(); fr.onload = function () { fotos[id] = fr.result; ok(); }; fr.readAsDataURL(b); }); });
    })).catch(function () {}).then(function () {
      var datos = { app: 'caja-instalador', version: 1, fecha: hoy, principal: C.estadoCompleto(), obras: OB, fotos: fotos };
      var blob = new Blob([JSON.stringify(datos)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'caja-instalador-copia-' + hoy + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    });
  }
  function importar(file) {
    var fr = new FileReader();
    fr.onload = function () {
      var d; try { d = JSON.parse(fr.result); } catch (e) { alert('El archivo no es una copia de la Caja del instalador.'); return; }
      if (!d || d.app !== 'caja-instalador') { alert('El archivo no es una copia de la Caja del instalador.'); return; }
      if (!confirm('¿Recuperar la copia del ' + fechaEs(d.fecha) + '? Se añaden sus obras (las que ya tengas con el mismo nombre interno se sustituyen) y se recuperan precios y hojas.')) return;
      var fotos = d.fotos || {};
      Promise.all(Object.keys(fotos).map(function (id) { return fetch(fotos[id]).then(function (r) { return r.blob(); }).then(function (b) { return tx('readwrite', function (s) { s.put(b, id); }); }); })).catch(function () {}).then(function () {
        (d.obras && d.obras.obras || []).forEach(function (o) { OB.obras = OB.obras.filter(function (x) { return x.id !== o.id; }); OB.obras.push(o); });
        if (!OB.activa && OB.obras[0]) OB.activa = OB.obras[0].id;
        ((d.obras && d.obras.equipos) || []).forEach(function (e) { if (!OB.equipos.some(function (x) { return x.tipo === e.tipo && x.serie === e.serie && x.modelo === e.modelo; })) OB.equipos.push(e); });
        guardar(); if (d.principal) C.restaurarEstado(d.principal);
        alert('Copia recuperada.'); location.reload();
      });
    };
    fr.readAsText(file);
  }
  $('f-exportar').addEventListener('click', exportar);
  $('f-importar').addEventListener('change', function () { if (this.files[0]) importar(this.files[0]); this.value = ''; });

  C.alIr(function (nombre) { if (nombre === 'obras') pintar(); });
  if (!OB.activa && OB.obras[0]) OB.activa = OB.obras[0].id;
  pintar();
})();
