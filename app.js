/* Caja del instalador · interfaz. Todo se guarda en localStorage de este dispositivo. */
(function () {
  'use strict';
  var M = window.Motor;
  var VERSION = '1.2 · 23-dic-2026';
  var CLAVE = 'caja-instalador-v1';
  var $ = function (id) { return document.getElementById(id); };
  var n = M.fmtNum, eur = M.fmtEuro, sec = M.fmtSec;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opciones(sel, pares) { sel.innerHTML = pares.map(function (p) { return '<option value="' + esc(p[0]) + '">' + esc(p[1]) + '</option>'; }).join(''); }
  function num(id) { var v = parseFloat(String($(id).value).replace(',', '.')); return isNaN(v) ? 0 : v; }
  function val(id) { return $(id).value; }
  function marcado(id) { return $(id).checked; }
  function etq(ok, si, no) { return ok == null ? '<span class="etq ojo">sin medir</span>' : (ok ? '<span class="etq ok">✔ ' + (si || 'Cumple') + '</span>' : '<span class="etq mal">✘ ' + (no || 'No cumple') + '</span>'); }

  // ------------------------------------------------------------ estado
  var E;
  try { E = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { E = {}; }
  E.campos = E.campos || {};
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch (e) { /* sin espacio */ } }

  // ------------------------------------------------------------ datos por defecto del presupuesto (23-dic)
  var PARTIDAS_DEF = [
    { id: 'luz', grupo: 'Puntos', nombre: 'Punto de luz sencillo', unidad: 'ud', material: 9, horas: 0.6 },
    { id: 'conm', grupo: 'Puntos', nombre: 'Punto de luz conmutado', unidad: 'ud', material: 16, horas: 0.9 },
    { id: 'cruce', grupo: 'Puntos', nombre: 'Punto de luz con cruzamiento', unidad: 'ud', material: 22, horas: 1.1 },
    { id: 't16', grupo: 'Puntos', nombre: 'Toma de corriente 16 A 2p+T', unidad: 'ud', material: 9, horas: 0.5 },
    { id: 't25', grupo: 'Puntos', nombre: 'Toma de 25 A 2p+T (cocina)', unidad: 'ud', material: 14, horas: 0.8 },
    { id: 'timbre', grupo: 'Puntos', nombre: 'Pulsador y timbre', unidad: 'ud', material: 14, horas: 0.4 },
    { id: 'circ', grupo: 'Cuadro', nombre: 'Circuito: automático y conexión en cuadro', unidad: 'ud', material: 16, horas: 0.8 },
    { id: 'dif', grupo: 'Cuadro', nombre: 'Interruptor diferencial 40 A 30 mA', unidad: 'ud', material: 45, horas: 0.5 },
    { id: 'cuadro', grupo: 'Cuadro', nombre: 'Cuadro con IGA y protector de sobretensiones', unidad: 'ud', material: 160, horas: 4 },
    { id: 'tierra', grupo: 'Cuadro', nombre: 'Toma de tierra y equipotencialidad de baños', unidad: 'ud', material: 90, horas: 3 },
    { id: 'cable', grupo: 'Metros', nombre: 'Cable (metros de conductor, 1,5 a 6 mm²)', unidad: 'm', material: 0.5, horas: 0.008 },
    { id: 'tubo', grupo: 'Metros', nombre: 'Roza, tubo corrugado y cajas', unidad: 'm', material: 0.5, horas: 0.065 },
    { id: 'di', grupo: 'Metros', nombre: 'Derivación individual en tubo', unidad: 'm', material: 6.5, horas: 0.2 }
  ];
  var FIJOS_DEF = [
    { nombre: 'Estudio, memoria técnica, certificado y entrega', importe: 560 },
    { nombre: 'Tasas de registro (estimadas)', importe: 100 },
    { nombre: 'Medios auxiliares y gestión de residuos', importe: 150 }
  ];
  var CANT_EJEMPLO = { luz: 18, conm: 4, cruce: 1, t16: 38, t25: 1, timbre: 1, circ: 9, dif: 2, cuadro: 1, tierra: 1, cable: 1300, tubo: 450, di: 0 };
  var ALCANCE_DEF = 'Renovación completa de la instalación eléctrica de una vivienda de unos 90 m² (3 dormitorios, salón, cocina y 2 baños), con electrificación elevada (mínimo 9.200 W), conforme al Reglamento Electrotécnico para Baja Tensión (RD 842/2002).';
  var NOINC_DEF = ['Tapado de rozas, yeso, alicatado y pintura.', 'Luminarias, electrodomésticos y equipos de aire acondicionado.', 'Telecomunicaciones, videoportero, domótica y punto de recarga de vehículo.', 'Derechos de la distribuidora, licencia de obra y reparación de defectos ocultos.'].join('\n');
  var COND_DEF = ['Carácter estimado: los importes se confirmarán tras la visita, según metros, número de puntos, tipo de tabique y estado de la vivienda.', 'Validez: 30 días desde la fecha del presupuesto.', 'Forma de pago: 40 % a la aceptación, 40 % al terminar el cableado y 20 % a la entrega del certificado.', 'Modificaciones: los puntos o circuitos añadidos se presupuestan aparte y se aprueban antes de ejecutarlos.'].join('\n');
  function preciosDef() { return { partidas: JSON.parse(JSON.stringify(PARTIDAS_DEF)), oficial: 28, ayudante: 20, pequenoPct: 6, fijos: JSON.parse(JSON.stringify(FIJOS_DEF)) }; }
  if (!E.precios) E.precios = preciosDef();
  if (!E.cantidades) E.cantidades = JSON.parse(JSON.stringify(CANT_EJEMPLO));
  if (E.campos['b-alcance'] == null) E.campos['b-alcance'] = ALCANCE_DEF;
  if (E.campos['b-noinc'] == null) E.campos['b-noinc'] = NOINC_DEF;
  if (E.campos['b-cond'] == null) E.campos['b-cond'] = COND_DEF;

  var VISUAL = [
    'Cuadro con IGA, diferenciales y automáticos según el diseño (ITC-BT-17 e ITC-BT-25)',
    'Secciones y calibres según la Tabla 1 de la ITC-BT-25',
    'Colores: azul neutro, verde-amarillo protección, marrón/negro/gris fases (ITC-BT-19 ap. 2.2.4)',
    'Conductor de protección en todos los circuitos y puntos de luz (ITC-BT-25, Tabla 1 nota 9)',
    'Baños: volúmenes respetados y equipotencialidad hecha (ITC-BT-27)',
    'Tubos con el diámetro exigido (ITC-BT-21 e ITC-BT-25, Tabla 1)',
    'Bases de toma de corriente con toma de tierra (ITC-BT-19 ap. 2.10)',
    'Cuadro rotulado e identificación de circuitos',
    'Protección contra sobretensiones cuando proceda (ITC-BT-23)'
  ];
  var OTRAS = ['Polaridad correcta en las bases', 'Botón de prueba de cada diferencial', 'Funcionamiento de mecanismos y puntos de luz', 'Funcionamiento del interruptor general (IGA)', 'Secuencia de fases (si es trifásica)'];
  E.verif = E.verif || { circuitos: [], difs: [{ nombre: 'Diferencial 1', idn: 30 }], visual: {}, otras: {} };

  // ------------------------------------------------------------ pestañas
  function irA(nombre) {
    document.querySelectorAll('.modulo').forEach(function (m) { m.classList.toggle('activo', m.id === 'm-' + nombre); });
    document.querySelectorAll('#pestanas button').forEach(function (b) { b.classList.toggle('activa', b.dataset.ir === nombre); });
    var col = { obras: '#0FA3B1', secciones: '#2F7DE1', protecciones: '#F08A24', vivienda: '#23A566', presupuesto: '#8A5CD6', verificaciones: '#E0457B', fuentes: '#5B6B7F' }[nombre];
    document.querySelector('meta[name=theme-color]').setAttribute('content', col || '#2F7DE1');
    E.tab = nombre; guardar(); window.scrollTo(0, 0);
    alIrA.forEach(function (f) { try { f(nombre); } catch (e) { /* nada */ } });
  }
  var alIrA = [];
  document.querySelectorAll('[data-ir]').forEach(function (b) { b.addEventListener('click', function () { irA(b.dataset.ir); }); });

  // ------------------------------------------------------------ desplegables
  var pLineas = Object.keys(M.LINEAS).map(function (k) { return [k, M.LINEAS[k].nombre + (M.LINEAS[k].pct ? ' (' + n(M.LINEAS[k].pct) + ' %)' : '')]; });
  opciones($('s-linea'), pLineas);
  $('s-circ').innerHTML += Object.keys(M.CIRCUITOS).map(function (k) { return '<option value="' + k + '">' + k + ' · ' + esc(M.CIRCUITOS[k].nombre) + '</option>'; }).join('');
  var pMet = Object.keys(M.METODOS).map(function (k) { return [k, M.METODOS[k].nombre]; });
  opciones($('s-metodo'), pMet); opciones($('p-metodo'), pMet);
  var pAg = [['0', 'Sin agrupamiento']].concat(Object.keys(M.AGRUP).map(function (k) { return [k, M.AGRUP[k].nombre]; }));
  opciones($('s-agdisp'), pAg); opciones($('p-agdisp'), pAg);
  opciones($('p-seccion'), M.SECCIONES.map(function (s) { return [s, sec(s) + ' mm²']; }));
  opciones($('p-disp'), Object.keys(M.DISPOSITIVOS).map(function (k) { return [k, M.DISPOSITIVOS[k].nombre]; }));
  opciones($('k-tipo'), Object.keys(M.AISLAMIENTO).map(function (k) { return [k, M.AISLAMIENTO[k].nombre]; }));
  $('s-metodo').value = 'B1'; $('p-metodo').value = 'B1'; $('p-seccion').value = '2.5'; $('k-tipo').value = 'bt';
  $('f-version').textContent = VERSION;

  // ------------------------------------------------------------ campos guardados
  var hoy = new Date().toISOString().slice(0, 10);
  document.querySelectorAll('[data-g]').forEach(function (el) {
    var v = E.campos[el.id];
    if (v != null) { if (el.type === 'checkbox') el.checked = !!v; else el.value = v; }
    else if (el.type === 'date') el.value = hoy;
    var ev = (el.tagName === 'SELECT' || el.type === 'checkbox') ? 'change' : 'input';
    el.addEventListener(ev, function () {
      E.campos[el.id] = el.type === 'checkbox' ? el.checked : el.value;
      guardar(); recalcular(el.id);
    });
  });
  function poner(id, v) { var el = $(id); if (el.type === 'checkbox') el.checked = !!v; else el.value = v; E.campos[id] = v; }

  // ------------------------------------------------------------ 1. SECCIONES
  function entradaSeccion() {
    return {
      linea: val('s-linea'), pctLibre: num('s-pct'), circuitoViv: val('s-circ'), sistema: val('s-sistema'), tension: num('s-tension'),
      modo: val('s-modo'), potencia: num('s-potencia'), intensidad: num('s-intensidad'), cos: num('s-cos'), longitud: num('s-longitud'),
      material: val('s-material'), aislamiento: val('s-aisl'), metodo: val('s-metodo'), tabla: val('s-tabla'),
      tempAmb: $('s-temp').value === '' ? '' : num('s-temp'), agrupDisp: val('s-agdisp'), agrupN: num('s-agn')
    };
  }
  var ultimaSeccion = null;
  var MANDA = { caida: 'Manda la caída de tensión', intensidad: 'Manda la intensidad admisible', minima: 'Manda la sección mínima reglamentaria', ambas: 'Mandan intensidad y caída a la vez', tabla: 'Primera sección con valor en la tabla' };
  function pintarSeccion(origen) {
    $('s-pct-l').hidden = val('s-linea') !== 'libre';
    $('s-pot-l').hidden = val('s-modo') !== 'potencia';
    $('s-int-l').hidden = val('s-modo') !== 'intensidad';
    var c = M.CIRCUITOS[val('s-circ')];
    $('s-circ-nota').innerHTML = c ? 'ITC-BT-25, Tabla 1: ' + esc(val('s-circ')) + ' · automático ' + (c.pia ? c.pia + ' A' : 'según ITC-BT-52') + ' · mínimo ' + sec(c.s) + ' mm² · tubo ' + c.tubo + ' mm. La caída se calcula con la intensidad del automático y hasta el punto más alejado (ITC-BT-25 ap. 3).' + (c.nota ? ' ' + esc(c.nota) : '') : '';
    var e = entradaSeccion();
    var r = M.calcularSeccion(e);
    ultimaSeccion = { e: e, r: r };
    var h = '';
    if (r.sFinal != null) {
      h += '<div>Sección necesaria</div><div class="grande-res">' + sec(r.sFinal) + ' mm² ' + (e.material === 'al' ? 'Al' : 'Cu') + '</div>';
      h += '<div><span class="etq ok">' + MANDA[r.manda] + '</span></div>';
    } else h += '<div class="grande-res mal">Sin solución en la tabla</div>';
    h += '<div class="chips">';
    h += '<div class="chip' + (r.manda === 'intensidad' || r.manda === 'ambas' ? ' manda' : '') + '">Por intensidad<b>' + sec(r.sInt) + ' mm²</b>I<sub>z</sub> ≥ I<sub>B</sub> = ' + n(r.Ib, 1) + ' A<span class="ref">' + esc(r.izRef) + '</span></div>';
    h += '<div class="chip' + (r.manda === 'caida' || r.manda === 'ambas' ? ' manda' : '') + '">Por caída de tensión<b>' + sec(r.sCdt) + ' mm²</b>calculada ' + n(r.sCdtCalc, 2) + ' mm² (≤ ' + n(r.pct) + ' % = ' + n(r.eV, 2) + ' V)<span class="ref">' + esc(r.refCaida) + ' · Guía Anexo 2, fórmula ' + (r.sistema === 'tri' ? '[15]' : '[16]') + '</span></div>';
    h += '<div class="chip' + (r.manda === 'minima' ? ' manda' : '') + '">Mínima<b>' + sec(r.sMin) + ' mm²</b><span class="ref">' + esc(r.refMin) + '</span></div>';
    h += '</div>';
    if (r.sFinal != null) {
      h += '<p>Con ' + sec(r.sFinal) + ' mm²: I<sub>z</sub> = <b>' + n(r.izFinal, 1) + ' A</b> y caída de <b>' + n(r.cdtFinal, 2) + ' %</b> en ' + n(r.L) + ' m.</p>';
    }
    h += '<p class="nota">I<sub>B</sub> = ' + (r.sistema === 'tri' ? 'P / (√3·U·cos φ)' : 'P / (U·cos φ)') + ' = ' + n(r.Ib, 2) + ' A · P = ' + n(Math.round(r.P)) + ' W · ' +
      'S = ' + (r.sistema === 'tri' ? '' : '2·') + 'P·L / (γ·e·U) con γ = ' + r.gamma + ' m/Ω·mm² (' + esc(r.refGamma) + ').<br>' +
      'Factores: temperatura ' + n(r.ft, 3) + ' · agrupamiento ' + n(r.fa, 2) + (r.faNota ? ' (' + esc(r.faNota) + ')' : '') + ' → I<sub>z</sub> = I<sub>tabla</sub> × ' + n(r.fTotal, 3) + '.' +
      (r.ft !== 1 ? ' <span class="etq ojo">Factor de temperatura calculado, sin tabla oficial</span>' : '') + '</p>';
    if (r.izNotas.length || r.avisos.length) h += '<div class="avisos">' + r.izNotas.concat(r.avisos).map(esc).join('<br>') + '</div>';
    // tabla de secciones
    var desde = Math.max(0, M.SECCIONES.indexOf(r.sMin) - 1), hasta = Math.min(M.SECCIONES.length - 1, Math.max(M.SECCIONES.indexOf(r.sFinal == null ? 300 : r.sFinal) + 2, desde + 4));
    h += '<div class="tabla-scroll"><table class="t"><tr><th>mm²</th><th class="num">I<sub>z</sub> tabla</th><th class="num">I<sub>z</sub> corregida</th><th class="num">Caída</th></tr>';
    r.filas.slice(desde, hasta + 1).forEach(function (f) {
      var okI = f.iz != null && f.iz >= r.Ib, okC = f.cdt <= r.pct + 1e-9;
      h += '<tr class="' + (f.seccion === r.sFinal ? 'marcada' : '') + '"><td>' + sec(f.seccion) + '</td><td class="num">' + (f.izTabla == null ? '—' : n(f.izTabla)) + '</td><td class="num ' + (f.iz == null ? '' : okI ? 'ok' : 'mal') + '">' + (f.iz == null ? '—' : n(f.iz, 1)) + '</td><td class="num ' + (okC ? 'ok' : 'mal') + '">' + n(f.cdt, 2) + ' %</td></tr>';
    });
    h += '</table></div>';
    h += '<p class="nota">La caída puede compensarse entre la derivación individual y la instalación interior siempre que la suma no pase de la suma de los límites (ITC-BT-19 ap. 2.2.2).</p>';
    $('s-res').innerHTML = h;
  }
  function alCambiarSeccion(id) {
    if (id === 's-circ') {
      var c = M.CIRCUITOS[val('s-circ')];
      if (c) {
        poner('s-linea', 'viv'); poner('s-sistema', 'mono'); poner('s-tension', 230); poner('s-cos', 1);
        if (c.pia) { poner('s-modo', 'intensidad'); poner('s-intensidad', c.pia); }
        guardar();
      }
    }
    if (id === 's-sistema') { poner('s-tension', val('s-sistema') === 'tri' ? 400 : 230); guardar(); }
    if (id === 's-material' && val('s-material') === 'al') {
      poner('s-aisl', 'xlpe'); if (val('s-metodo') !== 'ENT') poner('s-metodo', 'B1'); poner('s-tabla', 'guia'); guardar();
    }
  }

  // ------------------------------------------------------------ 2. PROTECCIONES
  function pintarProteccion() {
    var manual = val('p-izmodo') === 'manual';
    $('p-manual').hidden = !manual; $('p-calc').hidden = manual;
    var iz, izTxt;
    if (manual) { iz = num('p-iz'); izTxt = 'I<sub>z</sub> escrita: <b>' + n(iz, 1) + ' A</b>'; }
    else {
      var enterrado = val('p-metodo') === 'ENT';
      var t = M.izTabla({ tabla: val('p-tabla'), material: val('p-material'), aislamiento: val('p-aisl'), metodo: val('p-metodo'), cargados: val('p-sistema') === 'tri' ? 3 : 2, seccion: parseFloat(val('p-seccion')) });
      if (t.valor == null) { $('p-res').innerHTML = '<div class="avisos">' + esc(t.motivo) + '</div>'; return; }
      var ft = M.factorTemperatura(val('p-aisl'), $('p-temp').value === '' ? (enterrado ? 25 : 40) : num('p-temp'), enterrado);
      var fa = M.factorAgrupamiento(val('p-agdisp'), num('p-agn'));
      iz = t.valor * ft * fa.valor;
      izTxt = 'I<sub>z</sub> = ' + n(t.valor) + ' A × ' + n(ft * fa.valor, 3) + ' = <b>' + n(iz, 1) + ' A</b><span class="ref">' + esc(t.ref) + (ft !== 1 ? ' · factor de temperatura calculado, sin tabla oficial' : '') + (fa.nota ? ' · ' + esc(fa.nota) : '') + '</span>' + (t.notas && t.notas.length ? '<div class="avisos">' + t.notas.map(esc).join('<br>') + '</div>' : '');
    }
    var ib = num('p-ib');
    var r = M.comprobarProteccion({ ib: ib, iz: iz, dispositivo: val('p-disp') });
    var h = '<div>Calibre recomendado</div><div class="grande-res">' + (r.recomendado ? r.recomendado + ' A' : 'Ninguno') + '</div>';
    if (!r.recomendado) h += '<div class="avisos">Ningún calibre cumple: ' + (ib > iz ? 'la intensidad de cálculo supera la admisible del cable; sube la sección.' : 'sube la sección o cambia el dispositivo.') + '</div>';
    h += '<p>' + izTxt + '</p>';
    var validos = r.lista.filter(function (x) { return x.ok; }).map(function (x) { return x.In + ' A'; });
    h += '<p>Calibres que cumplen: <b>' + (validos.length ? validos.join(', ') : 'ninguno') + '</b></p>';
    h += '<div class="tabla-scroll"><table class="t"><tr><th class="num">I<sub>n</sub></th><th class="num">I<sub>2</sub></th><th>I<sub>B</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub></th><th>I<sub>2</sub> ≤ 1,45·I<sub>z</sub></th></tr>';
    r.lista.filter(function (x) { return x.In >= ib * 0.5 && x.In <= Math.max(iz, ib) * 1.6; }).forEach(function (x) {
      h += '<tr class="' + (x.In === r.recomendado ? 'marcada' : '') + '"><td class="num">' + x.In + ' A</td><td class="num">' + n(x.I2, 1) + ' A</td><td class="' + (x.c1 ? 'ok' : 'mal') + '">' + (x.c1 ? '✔' : '✘') + '</td><td class="' + (x.c2 ? 'ok' : 'mal') + '">' + (x.c2 ? '✔' : '✘') + ' ≤ ' + n(1.45 * iz, 1) + '</td></tr>';
    });
    h += '</table></div><p class="nota">Guía BT-22 ap. 433: 1) I<sub>B</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub>; 2) I<sub>2</sub> ≤ 1,45·I<sub>z</sub>. ' + esc(r.ref) + '. Comprueba también el poder de corte frente a la corriente de cortocircuito en ese punto (ITC-BT-25 ap. 3).</p>';
    $('p-res').innerHTML = h;
  }
  $('p-traer').addEventListener('click', function () {
    if (!ultimaSeccion) return;
    var e = ultimaSeccion.e, r = ultimaSeccion.r;
    poner('p-izmodo', 'calc'); poner('p-material', e.material); poner('p-aisl', e.aislamiento); poner('p-metodo', e.metodo); poner('p-tabla', e.tabla);
    poner('p-sistema', e.sistema); poner('p-temp', $('s-temp').value); poner('p-agdisp', e.agrupDisp); poner('p-agn', e.agrupN || 1);
    if (r.sFinal != null) poner('p-seccion', String(r.sFinal));
    poner('p-ib', Math.round(r.Ib * 10) / 10);
    guardar(); pintarProteccion();
  });

  // ------------------------------------------------------------ 3. VIVIENDA
  var EJEMPLO_EST = [
    { tipo: 'acceso' }, { tipo: 'vestibulo' }, { tipo: 'salon', superficie: 22 }, { tipo: 'dormitorio', superficie: 13 },
    { tipo: 'dormitorio', superficie: 10 }, { tipo: 'dormitorio', superficie: 9 }, { tipo: 'cocina', superficie: 10 },
    { tipo: 'bano' }, { tipo: 'bano' }, { tipo: 'pasillo', longitud: 7, accesos: 2 }, { tipo: 'terraza', superficie: 5 }
  ];
  if (!E.estancias) E.estancias = JSON.parse(JSON.stringify(EJEMPLO_EST));
  $('v-anadir').innerHTML = Object.keys(M.ESTANCIAS).map(function (k) { return '<button class="boton mini secundario" data-est="' + k + '">+ ' + esc(M.ESTANCIAS[k]) + '</button>'; }).join('');
  $('v-anadir').addEventListener('click', function (ev) {
    var t = ev.target.dataset.est; if (!t) return;
    var nueva = { tipo: t };
    if (t === 'pasillo') { nueva.longitud = 5; nueva.accesos = 2; } else if (['salon', 'dormitorio', 'cocina', 'terraza', 'garaje'].indexOf(t) >= 0) nueva.superficie = 10;
    E.estancias.push(nueva); guardar(); pintarEstancias(); pintarVivienda();
  });
  $('v-ejemplo').addEventListener('click', function () {
    E.estancias = JSON.parse(JSON.stringify(EJEMPLO_EST));
    poner('v-sup', 90); poner('v-aire', true); poner('v-secadora', true); poner('v-calef', false); poner('v-auto', false); poner('v-ve', false); poner('v-mas', false);
    guardar(); pintarEstancias(); pintarVivienda();
  });
  $('v-vaciar').addEventListener('click', function () { if (confirm('¿Quitar todas las estancias?')) { E.estancias = []; guardar(); pintarEstancias(); pintarVivienda(); } });
  function pintarEstancias() {
    var cuenta = {};
    $('v-estancias').innerHTML = E.estancias.map(function (e, i) {
      cuenta[e.tipo] = (cuenta[e.tipo] || 0) + 1;
      var nombre = M.ESTANCIAS[e.tipo] + (['dormitorio', 'bano'].indexOf(e.tipo) >= 0 ? ' ' + cuenta[e.tipo] : '');
      var campos = '';
      if (e.tipo === 'pasillo') campos = '<div class="dos"><label>Largo (m)<input type="number" min="0" step="0.5" data-i="' + i + '" data-c="longitud" value="' + esc(e.longitud) + '"></label><label>Accesos<input type="number" min="1" data-i="' + i + '" data-c="accesos" value="' + esc(e.accesos) + '"></label></div>';
      else if (['salon', 'dormitorio', 'cocina', 'terraza', 'garaje'].indexOf(e.tipo) >= 0) campos = '<label>m²<input type="number" min="0" step="0.5" data-i="' + i + '" data-c="superficie" value="' + esc(e.superficie) + '"></label>';
      else campos = '<span></span>';
      return '<div class="estancia"><div class="nombre">' + esc(nombre) + '</div>' + campos + '<button class="quitar" data-q="' + i + '" aria-label="Quitar">✕</button></div>';
    }).join('') || '<p class="nota">Sin estancias. Añádelas con los botones.</p>';
  }
  $('v-estancias').addEventListener('input', function (ev) {
    var i = ev.target.dataset.i; if (i == null) return;
    E.estancias[i][ev.target.dataset.c] = parseFloat(ev.target.value) || 0; guardar(); pintarVivienda();
  });
  $('v-estancias').addEventListener('click', function (ev) {
    var q = ev.target.dataset.q; if (q == null) return;
    E.estancias.splice(Number(q), 1); guardar(); pintarEstancias(); pintarVivienda();
  });
  var ultimaVivienda = null;
  function pintarVivienda() {
    $('v-pcalef-l').hidden = !marcado('v-calef'); $('v-paire-l').hidden = !marcado('v-aire');
    var r = M.calcularVivienda({
      superficie: num('v-sup'), estancias: E.estancias, calefaccion: marcado('v-calef'), potCalefaccion: num('v-pcalef'),
      aire: marcado('v-aire'), potAire: num('v-paire'), secadora: marcado('v-secadora'), automatizacion: marcado('v-auto'), ve: marcado('v-ve'), masElectro: marcado('v-mas')
    });
    ultimaVivienda = r;
    var h = '<div>Grado de electrificación</div><div class="grande-res">' + (r.elevada ? 'Elevado' : 'Básico') + '</div>';
    h += '<p class="nota">' + (r.motivos.length ? 'Por: ' + r.motivos.map(esc).join(' · ') : 'Ningún motivo para pasar a elevado.') + '<span class="ref">' + r.refs.grado + '</span></p>';
    h += '<div class="chips"><div class="chip">Potencia mínima a prever<b>' + n(r.potenciaMinima) + ' W</b><span class="ref">' + r.refs.potencia + '</span></div>' +
      '<div class="chip">Interruptor general mínimo<b>' + r.igaMinimo + ' A</b><span class="ref">' + r.refs.escalones + '</span></div>' +
      '<div class="chip">Circuitos<b>' + r.circuitos.length + '</b><span class="ref">' + r.refs.circuitos + '</span></div>' +
      '<div class="chip">Diferenciales 30 mA, mínimo<b>' + r.diferenciales + '</b><span class="ref">' + r.refs.diferenciales + '</span></div></div>';
    h += '<p class="nota">Escalones (Guía BT-25, Tabla A): ' + M.ESCALONES.map(function (x) { return n(x.p) + ' W → ' + x.iga + ' A'; }).join(' · ') + '. El IGA fija la potencia prevista (ITC-BT-10 ap. 2.2).</p>';
    h += '<h3>Circuitos (ITC-BT-25, Tabla 1)</h3><div class="tabla-scroll"><table class="t"><tr><th>Circ.</th><th>Uso</th><th class="num">Ptos.</th><th class="num">I = n·Ia·Fs·Fu</th><th class="num">PIA</th><th class="num">mm²</th><th class="num">Tubo</th></tr>';
    r.circuitos.forEach(function (c) {
      var okI = c.I == null || c.pia == null || c.I <= c.pia + 1e-9;
      var claseI = okI ? '' : 'mal', notaC4 = '';
      if (!okI && c.tipo === 'C4') { claseI = 'ojo'; notaC4 = 'Supera los ' + c.pia + ' A: cada base con fusible o automático de 16 A, o mejor 2 o 3 circuitos independientes de 16 A (ITC-BT-25 Tabla 1 nota 8; Guía BT-25). No obliga a pasar a elevada ni a otro diferencial.'; }
      h += '<tr><td><b>' + c.id + '</b></td><td>' + esc(c.nombre) + (c.motivo ? '<span class="ref">' + esc(c.motivo) + '</span>' : '') + (notaC4 ? '<span class="ref etq ojo" style="display:block;white-space:normal">' + notaC4 + '</span>' : '') + '</td><td class="num">' + (c.n == null ? '—' : c.n) + '</td><td class="num ' + claseI + '">' + (c.I == null ? '—' : n(c.I, 2) + ' A') + '</td><td class="num">' + (c.pia ? c.pia + ' A' : 'BT-52') + '</td><td class="num">' + sec(c.s) + '</td><td class="num">' + c.tubo + '</td></tr>';
    });
    h += '</table></div><p class="nota">Ia = potencia por toma / 230 V. Fs y Fu de la Tabla 1. Máximo de puntos por circuito: C1 30, C2 20, C3 2, C4 3, C5 6, C10 1.</p>';
    h += '<details><summary><b>Puntos mínimos por estancia (ITC-BT-25, Tabla 2)</b></summary><div class="tabla-scroll"><table class="t"><tr><th>Estancia</th><th>Circ.</th><th>Mecanismo</th><th class="num">N.º</th></tr>';
    var cuenta = {};
    r.porEstancia.forEach(function (pe) {
      cuenta[pe.estancia.tipo] = (cuenta[pe.estancia.tipo] || 0) + 1;
      pe.puntos.forEach(function (p, j) {
        h += '<tr><td>' + (j === 0 ? esc(M.ESTANCIAS[pe.estancia.tipo]) + (['dormitorio', 'bano'].indexOf(pe.estancia.tipo) >= 0 ? ' ' + cuenta[pe.estancia.tipo] : '') : '') + '</td><td>' + p.circuito + '</td><td>' + esc(p.mecanismo) + (p.criterio ? '<span class="ref">' + esc(p.criterio) + '</span>' : '') + '</td><td class="num">' + p.n + '</td></tr>';
      });
    });
    h += '</table></div><p class="nota">Donde vaya la toma de TV, la base será múltiple y cuenta como una sola (Tabla 2, nota 1).</p></details>';
    $('v-res').innerHTML = h;
  }
  function pintarEdificio() {
    var locales = String(val('e-locales')).split(/[;,\s]+/).map(function (x) { return parseFloat(x.replace(',', '.')); }).filter(function (x) { return x > 0; });
    var r = M.previsionEdificio({ viviendas: num('e-n'), potenciaMedia: num('e-media'), nocturna: marcado('e-noct'), serviciosGenerales: num('e-sg'), locales: locales, garaje: num('e-garaje'), ventForzada: marcado('e-forzada') });
    $('e-res').innerHTML = '<div>Previsión total del edificio</div><div class="grande-res">' + n(Math.round(r.total)) + ' W</div>' +
      '<table class="t"><tr><td>Viviendas: ' + n(num('e-media')) + ' W × ' + n(r.coef, 1) + '<span class="ref">' + r.refs.coef + '</span></td><td class="num">' + n(Math.round(r.pViviendas)) + ' W</td></tr>' +
      '<tr><td>Servicios generales<span class="ref">' + r.refs.servicios + '</span></td><td class="num">' + n(r.pServicios) + ' W</td></tr>' +
      '<tr><td>Locales (' + locales.length + ')<span class="ref">' + r.refs.locales + '</span></td><td class="num">' + n(r.pLocales) + ' W</td></tr>' +
      '<tr><td>Garaje<span class="ref">' + r.refs.garaje + '</span></td><td class="num">' + n(r.pGaraje) + ' W</td></tr></table>';
  }

  // ------------------------------------------------------------ 4. PRESUPUESTO
  function pintarCantidades() {
    var grupo = '', h = '';
    E.precios.partidas.forEach(function (p) {
      if (p.grupo !== grupo) { grupo = p.grupo; h += '<div class="grupo-tit">' + esc(grupo) + '</div>'; }
      h += '<div class="cant"><div class="n">' + esc(p.nombre) + '<small>' + eur(p.material) + '/' + esc(p.unidad) + ' · ' + n(p.horas, 3) + ' h/' + esc(p.unidad) + '</small></div><input type="number" min="0" step="' + (p.unidad === 'm' ? 5 : 1) + '" data-cant="' + p.id + '" value="' + esc(E.cantidades[p.id] || 0) + '"></div>';
    });
    $('b-cantidades').innerHTML = h;
  }
  $('b-cantidades').addEventListener('input', function (ev) { var id = ev.target.dataset.cant; if (!id) return; E.cantidades[id] = parseFloat(ev.target.value) || 0; guardar(); pintarPresupuesto(); });
  function pintarPrecios() {
    $('pr-oficial').value = E.precios.oficial; $('pr-ayudante').value = E.precios.ayudante; $('pr-pequeno').value = E.precios.pequenoPct;
    $('pr-partidas').innerHTML = '<div class="precio cab"><span>Partida</span><span>€/ud mat.</span><span>h/ud</span></div>' + E.precios.partidas.map(function (p, i) {
      return '<div class="precio"><span>' + esc(p.nombre) + ' (' + esc(p.unidad) + ')</span><input type="number" step="0.01" min="0" data-pi="' + i + '" data-pc="material" value="' + p.material + '"><input type="number" step="0.005" min="0" data-pi="' + i + '" data-pc="horas" value="' + p.horas + '"></div>';
    }).join('');
    $('pr-fijos').innerHTML = E.precios.fijos.map(function (f, i) { return '<div class="fijo"><input type="text" data-fi="' + i + '" data-fc="nombre" value="' + esc(f.nombre) + '"><input type="number" step="1" min="0" data-fi="' + i + '" data-fc="importe" value="' + f.importe + '"></div>'; }).join('');
  }
  ['pr-oficial', 'pr-ayudante', 'pr-pequeno'].forEach(function (id) {
    $(id).addEventListener('input', function () { E.precios.oficial = num('pr-oficial'); E.precios.ayudante = num('pr-ayudante'); E.precios.pequenoPct = num('pr-pequeno'); guardar(); pintarPresupuesto(); });
  });
  $('pr-partidas').addEventListener('input', function (ev) { var i = ev.target.dataset.pi; if (i == null) return; E.precios.partidas[i][ev.target.dataset.pc] = parseFloat(ev.target.value) || 0; guardar(); pintarCantidades(); pintarPresupuesto(); });
  $('pr-fijos').addEventListener('input', function (ev) { var i = ev.target.dataset.fi; if (i == null) return; var c = ev.target.dataset.fc; E.precios.fijos[i][c] = c === 'importe' ? (parseFloat(ev.target.value) || 0) : ev.target.value; guardar(); pintarPresupuesto(); });
  $('pr-restaurar').addEventListener('click', function () { if (!confirm('¿Volver a los precios de partida? Se pierden los tuyos.')) return; E.precios = preciosDef(); guardar(); pintarPrecios(); pintarCantidades(); pintarPresupuesto(); });
  $('b-desde-viv').addEventListener('click', function () {
    var r = ultimaVivienda; if (!r) return;
    var t = r.tomas, luces = t.C1, conm = 0;
    E.estancias.forEach(function (e) { if (e.tipo === 'pasillo' && (e.accesos || 1) > 1) conm += 1; });
    var tubo = Math.round(num('v-sup') * 5 / 5) * 5;
    E.cantidades = {
      luz: Math.max(0, luces - conm), conm: conm, cruce: 0, t16: (t.C2 || 0) + (t.C4 || 0) + (t.C5 || 0) + (t.C10 || 0) + (t.C8 || 0) + (t.C9 || 0), t25: t.C3 || 0,
      timbre: E.estancias.filter(function (e) { return e.tipo === 'acceso'; }).length, circ: r.circuitos.length, dif: r.diferenciales, cuadro: 1, tierra: 1,
      tubo: tubo, cable: Math.round(tubo * 2.9 / 10) * 10, di: E.cantidades.di || 0
    };
    guardar(); pintarCantidades(); pintarPresupuesto();
    alert('Puntos y circuitos traídos de «Vivienda». Los metros de tubo y cable son una estimación (5 m de tubo por m² y 2,9 m de cable por metro de tubo): revísalos.');
  });
  var ultimoPres = null;
  function pintarPresupuesto() {
    var iva = Number(val('b-iva')) || 10;
    var r = M.calcularPresupuesto(E.precios, E.cantidades, iva);
    ultimoPres = r;
    var h = '<div>Total con IVA (' + iva + ' %)</div><div class="grande-res">' + eur(r.total) + '</div>';
    h += '<div class="chips"><div class="chip">Materiales<b>' + eur(r.materiales) + '</b>' + n(r.pctMateriales, 1) + ' % de la base</div>' +
      '<div class="chip">Mano de obra y gestiones<b>' + eur(r.manoObra) + '</b>' + n(r.horas, 1) + ' h de cuadrilla · ' + n(r.jornadas, 1) + ' jornadas</div>' +
      '<div class="chip">Base imponible<b>' + eur(r.base) + '</b>IVA ' + iva + ' %: ' + eur(r.cuota) + '</div></div>';
    if (iva === 10 && !r.materialesOk10) h += '<div class="avisos">⚠️ Los materiales son el ' + n(r.pctMateriales, 1) + ' % de la base: pasan del 40 %, así que no cabe el IVA del 10 % (' + esc(r.refIva) + ').</div>';
    $('b-res').innerHTML = h;
    $('b-iva-nota').innerHTML = 'IVA del 10 % (' + esc(r.refIva) + '): destinatario particular que la usa como vivienda (o comunidad de propietarios, o vivienda alquilada como habitual), vivienda terminada hace al menos dos años, materiales que no pasen del 40 % de la base y pago por tarjeta, transferencia, cheque nominativo o ingreso en cuenta. Comprobado en el BOE consolidado el 23-dic-2026.';
  }

  // ------------------------------------------------------------ documentos e impresión
  function lineas(t) { return String(t || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
  function hueco(v, largo) { return v ? esc(v) : '<span style="color:#888">' + '_'.repeat(largo || 24) + '</span>'; }
  function fechaEs(iso) { if (!iso) return ''; var p = iso.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso; }
  function negritaInicial(t) { var i = t.indexOf(':'); return i > 0 && i < 40 ? '<b>' + esc(t.slice(0, i + 1)) + '</b>' + esc(t.slice(i + 1)) : esc(t); }
  function mostrarDocumento(html, titulo) {
    $('vd-contenido').innerHTML = html; $('imprimir').innerHTML = html;
    $('vista-doc').hidden = false; $('vista-doc').dataset.titulo = titulo; window.scrollTo(0, 0);
  }
  $('vd-cerrar').addEventListener('click', function () { $('vista-doc').hidden = true; });
  $('vd-imprimir').addEventListener('click', function () {
    var antes = document.title; document.title = $('vista-doc').dataset.titulo || antes;
    window.print(); setTimeout(function () { document.title = antes; }, 1000);
  });

  function camposActuales() {
    var c = {};
    document.querySelectorAll('[data-g]').forEach(function (el) { c[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
    return c;
  }
  function documentoPresupuesto() {
    var r = ultimoPres; var c = camposActuales();
    var h = '<div class="doc"><h1>' + esc(c['b-titulo'] || 'Presupuesto estimado') + '</h1><p class="sub">' + esc(c['b-sub'] || '') + '</p>';
    h += '<table class="datos"><tr><td><b>Empresa instaladora</b></td><td><b>Cliente</b></td></tr>' +
      '<tr><td>Nombre: ' + hueco(c['b-emp']) + '</td><td>Nombre: ' + hueco(c['b-cli']) + '</td></tr>' +
      '<tr><td>NIF: ' + hueco(c['b-emp-nif']) + '</td><td>NIF: ' + hueco(c['b-cli-nif']) + '</td></tr>' +
      '<tr><td>N.º de habilitación: ' + hueco(c['b-emp-hab'], 18) + '</td><td>Dirección de la obra: ' + hueco(c['b-cli-dir'], 16) + '</td></tr>' +
      '<tr><td>Teléfono / correo: ' + hueco(c['b-emp-tel'], 20) + '</td><td>Teléfono / correo: ' + hueco(c['b-cli-tel'], 18) + '</td></tr>' +
      '<tr><td>N.º de presupuesto: ' + hueco(c['b-npres'], 18) + '</td><td>Fecha: ' + hueco(fechaEs(c['b-fecha'])) + '</td></tr></table>';
    h += '<h2>Alcance de los trabajos</h2><p>' + esc(c['b-alcance'] || '') + '</p><p>Plazo estimado: ' + n(Math.ceil(r.jornadas * 2) / 2, 1) + ' jornadas de trabajo en obra, según la coordinación con otros oficios.</p>';
    h += '<div class="bloque"><h2>Materiales</h2><table><tr><th>Concepto</th><th class="der">Cantidad</th><th class="der">Importe</th></tr>';
    r.lineas.forEach(function (l) { if (l.material > 0) h += '<tr><td>' + esc(l.nombre) + '</td><td class="der">' + n(l.cantidad) + ' ' + esc(l.unidad) + '</td><td class="der">' + eur(l.material) + '</td></tr>'; });
    if (r.pequeno > 0) h += '<tr><td>Pequeño material</td><td></td><td class="der">' + eur(r.pequeno) + '</td></tr>';
    h += '<tr class="total"><td>Total materiales</td><td></td><td class="der">' + eur(r.materiales) + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>Mano de obra y gestiones</h2><table><tr><th>Concepto</th><th class="der">Importe</th></tr>';
    if (r.oficial > 0) h += '<tr><td>Oficial instalador en obra (' + n(r.horas, 1) + ' horas)</td><td class="der">' + eur(r.oficial) + '</td></tr>';
    if (r.ayudante > 0) h += '<tr><td>Ayudante en obra (' + n(r.horas, 1) + ' horas)</td><td class="der">' + eur(r.ayudante) + '</td></tr>';
    r.fijos.forEach(function (f) { h += '<tr><td>' + esc(f.nombre) + '</td><td class="der">' + eur(f.importe) + '</td></tr>'; });
    h += '<tr class="total"><td>Total mano de obra y gestiones</td><td class="der">' + eur(r.manoObra) + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>Resumen</h2><table><tr><td>Base imponible</td><td class="der">' + eur(r.base) + '</td></tr><tr><td>IVA (' + r.iva + ' %)</td><td class="der">' + eur(r.cuota) + '</td></tr><tr class="total"><td>TOTAL</td><td class="der">' + eur(r.total) + '</td></tr></table>';
    var req = 'que el cliente sea un particular que use la vivienda (o una comunidad de propietarios, o que la vivienda se alquile como vivienda habitual), que la vivienda tenga más de dos años, que los materiales no superen el 40 % de la base y que el pago se haga por tarjeta, transferencia, cheque nominativo o ingreso en cuenta';
    h += r.iva === 10 ? '<p>El IVA reducido del 10 % requiere ' + req + '. Si no se cumple, se aplica el 21 % y el total es de <b>' + eur(r.totalOtroIva) + '</b>.</p>'
      : '<p>Si la obra cumple los requisitos del IVA reducido (' + req + '), se aplica el 10 % y el total es de <b>' + eur(r.totalOtroIva) + '</b>.</p>';
    h += '</div>';
    var ni = lineas(c['b-noinc']); if (ni.length) h += '<div class="bloque"><h2>No incluido</h2><ul>' + ni.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    var co = lineas(c['b-cond']); if (co.length) h += '<div class="bloque"><h2>Condiciones</h2><ul>' + co.map(function (x) { return '<li>' + negritaInicial(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="bloque" style="margin-top:14px"><table class="firma"><tr><td>Por la empresa instaladora (firma y sello)</td><td>Conforme el cliente (firma y fecha)</td></tr><tr><td class="hueco"></td><td class="hueco"></td></tr></table></div>';
    h += '<div class="pie"><span>' + esc(c['b-titulo'] || 'Presupuesto estimado') + ' · Instalación eléctrica</span><span>' + esc(fechaEs(c['b-fecha'])) + '</span></div></div>';
    return h;
  }
  $('b-pdf').addEventListener('click', function () { pintarPresupuesto(); mostrarDocumento(documentoPresupuesto(), ('Presupuesto ' + val('b-npres') + ' ' + val('b-cli')).trim()); });

  // ------------------------------------------------------------ 5. VERIFICACIONES
  $('k-visual').innerHTML = VISUAL.map(function (t, i) { return '<label class="marca-l"><input type="checkbox" data-vis="' + i + '"' + (E.verif.visual[i] ? ' checked' : '') + '> ' + esc(t) + '</label>'; }).join('');
  $('k-otras').innerHTML = OTRAS.map(function (t, i) { return '<label class="marca-l"><input type="checkbox" data-otr="' + i + '"' + (E.verif.otras[i] ? ' checked' : '') + '> ' + esc(t) + '</label>'; }).join('');
  $('k-visual').addEventListener('change', function (ev) { var i = ev.target.dataset.vis; if (i == null) return; E.verif.visual[i] = ev.target.checked; guardar(); pintarResumenVerif(); });
  $('k-otras').addEventListener('change', function (ev) { var i = ev.target.dataset.otr; if (i == null) return; E.verif.otras[i] = ev.target.checked; guardar(); pintarResumenVerif(); });

  function evalTierra() {
    var ra = $('k-ra').value === '' ? null : num('k-ra');
    var idn = num('k-idn') || 30, ul = Number(val('k-ul')) || 50;
    var max = M.tierraMaxima(idn, ul), practico = marcado('k-pararrayos') ? 15 : 37;
    return { ra: ra, idn: idn, ul: ul, max: max, practico: practico, ok: ra == null ? null : ra <= max, okPractico: ra == null ? null : ra <= practico };
  }
  function pintarTierra() {
    var t = evalTierra();
    $('k-tierra-res').innerHTML = 'Máximo reglamentario: R<sub>A</sub> ≤ ' + t.ul + ' V / ' + n(t.idn / 1000, 3) + ' A = <b>' + n(t.max, 0) + ' Ω</b> ' + etq(t.ok) +
      '<span class="ref">ITC-BT-24 ap. 4.1.2 (R<sub>A</sub>·I<sub>a</sub> ≤ U) e ITC-BT-18 ap. 9 (50 V; 24 V en local conductor)</span>' +
      'Valor práctico recomendado: ≤ ' + t.practico + ' Ω ' + (t.okPractico == null ? '' : t.okPractico ? '<span class="etq ok">✔</span>' : '<span class="etq ojo">por encima: mejora la toma</span>') +
      '<span class="ref">Guía BT-26 ap. 3 (37 Ω sin pararrayos, 15 Ω con pararrayos). Orientativo.</span>';
  }
  function minAislamiento() { return M.aislamientoMinimo(val('k-tipo'), num('k-long'), marcado('k-frac')); }
  function evalCircuito(c, am) {
    var aT = c.aisT === '' || c.aisT == null ? null : Number(c.aisT) >= am.min;
    var aC = c.aisC === '' || c.aisC == null ? null : Number(c.aisC) >= am.min;
    var esperado = M.continuidadEsperada(c.longitud, c.seccion, 'cu');
    var cont = c.cont === '' || c.cont == null ? null : Number(c.cont);
    var okCont = cont == null ? null : cont <= 2 * esperado + 0.1;
    var partes = [aT, aC].filter(function (x) { return x != null; });
    return { aT: aT, aC: aC, esperado: esperado, okCont: okCont, ok: partes.length ? partes.every(Boolean) && okCont !== false : null };
  }
  function pintarCircuitosVerif() {
    var am = minAislamiento();
    $('k-ais-nota').innerHTML = 'Aislamiento: ensayo a <b>' + am.ensayo + ' V c.c.</b> y mínimo <b>' + n(am.min) + ' MΩ</b>' + (am.nota ? ' · ' + esc(am.nota) : '') + '<span class="ref">' + am.ref + '</span>';
    $('k-circuitos').innerHTML = E.verif.circuitos.map(function (c, i) {
      var ev = evalCircuito(c, am);
      return '<div class="medida ' + (ev.ok == null ? '' : ev.ok ? 'ok' : 'mal') + '"><div class="cab"><input type="text" data-ci="' + i + '" data-cc="nombre" value="' + esc(c.nombre) + '"><button class="boton mini suave" data-cq="' + i + '">✕</button></div>' +
        '<div class="fila3"><label>mm²<input type="number" step="0.5" data-ci="' + i + '" data-cc="seccion" value="' + esc(c.seccion) + '"></label><label>Largo hasta el punto más lejano (m)<input type="number" data-ci="' + i + '" data-cc="longitud" value="' + esc(c.longitud) + '"></label><label>Continuidad PE (Ω)<input type="number" step="0.01" data-ci="' + i + '" data-cc="cont" value="' + esc(c.cont) + '"></label></div>' +
        '<div class="fila2"><label>Aislamiento a tierra (MΩ)<input type="number" step="0.01" data-ci="' + i + '" data-cc="aisT" value="' + esc(c.aisT) + '"></label><label>Aislamiento entre conductores (MΩ)<input type="number" step="0.01" data-ci="' + i + '" data-cc="aisC" value="' + esc(c.aisC) + '"></label></div>' +
        '<div class="estado">Aislamiento ' + etq(ev.aT == null && ev.aC == null ? null : (ev.aT !== false && ev.aC !== false)) + ' · Continuidad: esperado ≈ ' + n(ev.esperado, 2) + ' Ω ' + (ev.okCont == null ? '' : ev.okCont ? '<span class="etq ok">✔ coherente</span>' : '<span class="etq ojo">alta: revisa empalmes</span>') + '</div></div>';
    }).join('') || '<p class="nota">Añade los circuitos o tráelos de «Vivienda».</p>';
  }
  $('k-circuitos').addEventListener('change', function (ev) {
    var i = ev.target.dataset.ci; if (i == null) return; var c = ev.target.dataset.cc;
    E.verif.circuitos[i][c] = c === 'nombre' ? ev.target.value : ev.target.value; guardar(); pintarCircuitosVerif(); pintarResumenVerif();
  });
  $('k-circuitos').addEventListener('click', function (ev) { var q = ev.target.dataset.cq; if (q == null) return; E.verif.circuitos.splice(Number(q), 1); guardar(); pintarCircuitosVerif(); pintarResumenVerif(); });
  $('k-add-circ').addEventListener('click', function () { E.verif.circuitos.push({ nombre: 'C' + (E.verif.circuitos.length + 1), seccion: 2.5, longitud: 15, cont: '', aisT: '', aisC: '' }); guardar(); pintarCircuitosVerif(); });
  $('k-desde-viv').addEventListener('click', function () {
    if (!ultimaVivienda) return;
    E.verif.circuitos = ultimaVivienda.circuitos.map(function (c) { return { nombre: c.id + ' · ' + c.nombre, seccion: c.s, longitud: 15, cont: '', aisT: '', aisC: '' }; });
    var nd = ultimaVivienda.diferenciales;
    E.verif.difs = []; for (var i = 0; i < nd; i++) E.verif.difs.push({ nombre: 'Diferencial ' + (i + 1), idn: 30 });
    guardar(); pintarCircuitosVerif(); pintarDifs(); pintarResumenVerif();
  });

  function evalDif(d) {
    var r = M.evaluarDiferencial({ mitad: d.mitad, t1: d.t1, t2: d.t2, t5: d.t5 });
    if (d.fuga !== '' && d.fuga != null) r.pruebas.push({ prueba: 'Fuga ≤ ½·IΔn (' + n((Number(d.idn) || 30) / 2, 1) + ' mA)', ok: Number(d.fuga) <= (Number(d.idn) || 30) / 2 });
    r.ok = r.pruebas.length ? r.pruebas.every(function (p) { return p.ok; }) : null;
    return r;
  }
  function pintarDifs() {
    $('k-difs').innerHTML = E.verif.difs.map(function (d, i) {
      var r = evalDif(d);
      return '<div class="medida ' + (r.ok == null ? '' : r.ok ? 'ok' : 'mal') + '"><div class="cab"><input type="text" data-di="' + i + '" data-dc="nombre" value="' + esc(d.nombre) + '"><button class="boton mini suave" data-dq="' + i + '">✕</button></div>' +
        '<div class="fila3"><label>I<sub>Δn</sub> (mA)<input type="number" data-di="' + i + '" data-dc="idn" value="' + esc(d.idn) + '"></label><label>½·I<sub>Δn</sub><select data-di="' + i + '" data-dc="mitad"><option value=""' + (!d.mitad ? ' selected' : '') + '>—</option><option value="no"' + (d.mitad === 'no' ? ' selected' : '') + '>No dispara</option><option value="si"' + (d.mitad === 'si' ? ' selected' : '') + '>Dispara</option></select></label><label>Fuga (mA)<input type="number" step="0.1" data-di="' + i + '" data-dc="fuga" value="' + esc(d.fuga) + '"></label></div>' +
        '<div class="fila3"><label>t a I<sub>Δn</sub> (ms)<input type="number" data-di="' + i + '" data-dc="t1" value="' + esc(d.t1) + '"></label><label>t a 2·I<sub>Δn</sub> (ms)<input type="number" data-di="' + i + '" data-dc="t2" value="' + esc(d.t2) + '"></label><label>t a 5·I<sub>Δn</sub> (ms)<input type="number" data-di="' + i + '" data-dc="t5" value="' + esc(d.t5) + '"></label></div>' +
        '<div class="estado">' + (r.pruebas.length ? r.pruebas.map(function (p) { return (p.ok ? '<span class="ok">✔</span> ' : '<span class="mal">✘</span> ') + esc(p.prueba); }).join('<br>') : '<span class="etq ojo">sin medir</span>') + '<span class="ref">' + esc(r.ref) + ' · fuga: Guía Anexo 4 ap. 2.6</span></div></div>';
    }).join('');
  }
  $('k-difs').addEventListener('change', function (ev) { var i = ev.target.dataset.di; if (i == null) return; E.verif.difs[i][ev.target.dataset.dc] = ev.target.value; guardar(); pintarDifs(); pintarResumenVerif(); });
  $('k-difs').addEventListener('click', function (ev) { var q = ev.target.dataset.dq; if (q == null) return; E.verif.difs.splice(Number(q), 1); guardar(); pintarDifs(); pintarResumenVerif(); });
  $('k-add-dif').addEventListener('click', function () { E.verif.difs.push({ nombre: 'Diferencial ' + (E.verif.difs.length + 1), idn: 30 }); guardar(); pintarDifs(); });
  $('k-nueva').addEventListener('click', function () {
    if (!confirm('¿Empezar una hoja nueva? Se borran las medidas de esta.')) return;
    E.verif = { circuitos: [], difs: [{ nombre: 'Diferencial 1', idn: 30 }], visual: {}, otras: {} };
    ['k-dir', 'k-titular', 'k-ra', 'k-obs'].forEach(function (id) { poner(id, ''); });
    poner('k-fecha', hoy); guardar(); location.reload();
  });
  function pintarResumenVerif() {
    var am = minAislamiento(), t = evalTierra();
    var malos = [], pend = 0;
    E.verif.circuitos.forEach(function (c) { var e = evalCircuito(c, am); if (e.ok === false) malos.push(c.nombre); if (e.ok == null) pend++; });
    E.verif.difs.forEach(function (d) { var e = evalDif(d); if (e.ok === false) malos.push(d.nombre); if (e.ok == null) pend++; });
    if (t.ok === false) malos.push('Puesta a tierra'); if (t.ok == null) pend++;
    var vis = VISUAL.filter(function (x, i) { return E.verif.visual[i]; }).length;
    $('k-resumen').innerHTML = '<div>Estado de la hoja</div><div class="grande-res">' + (malos.length ? '✘ ' + malos.length + ' sin cumplir' : pend ? '… faltan ' + pend + ' medidas' : '✔ Todo cumple') + '</div>' +
      (malos.length ? '<p class="mal">' + malos.map(esc).join(' · ') + '</p>' : '') + '<p class="nota">Inspección visual: ' + vis + ' de ' + VISUAL.length + ' puntos marcados.</p>';
  }
  function documentoVerificaciones() {
    var c = camposActuales(), am = minAislamiento(), t = evalTierra();
    function si(ok) { return ok == null ? '—' : ok ? '<span class="ok">✔ Cumple</span>' : '<span class="mal">✘ No cumple</span>'; }
    var h = '<div class="doc"><h1>Hoja de verificaciones</h1><p class="sub">Instalación eléctrica de baja tensión · Base para el Certificado de Instalación Eléctrica</p>';
    h += '<table class="datos"><tr><td>Dirección: ' + hueco(c['k-dir'], 30) + '</td><td>Fecha: ' + hueco(fechaEs(c['k-fecha'])) + '</td></tr>' +
      '<tr><td>Titular: ' + hueco(c['k-titular'], 30) + '</td><td>Esquema: ' + esc(c['k-esquema'] || 'TT') + ' · ' + esc(M.AISLAMIENTO[val('k-tipo')].nombre) + '</td></tr>' +
      '<tr><td>Instalador autorizado: ' + hueco(c['k-inst'], 20) + '</td><td>Empresa / habilitación: ' + hueco(c['k-emp'], 18) + '</td></tr>' +
      '<tr><td colspan="2">Equipo de medida: ' + hueco(c['k-equipo'], 50) + '</td></tr></table>';
    h += '<div class="bloque"><h2>1. Inspección visual</h2><table>' + VISUAL.map(function (x, i) { return '<tr><td>' + esc(x) + '</td><td class="der">' + (E.verif.visual[i] ? '<span class="ok">✔</span>' : '☐') + '</td></tr>'; }).join('') + '</table></div>';
    h += '<div class="bloque"><h2>2. Resistencia de puesta a tierra</h2><table><tr><th>Medida</th><th>Criterio</th><th class="der">Resultado</th></tr><tr><td>R<sub>A</sub> = ' + (t.ra == null ? '______ Ω' : n(t.ra, 1) + ' Ω') + '</td><td>R<sub>A</sub> ≤ ' + t.ul + ' V / ' + n(t.idn) + ' mA = ' + n(t.max, 0) + ' Ω <span class="ref">(ITC-BT-24 ap. 4.1.2; ITC-BT-18 ap. 9)</span><br>Recomendado ≤ ' + t.practico + ' Ω <span class="ref">(Guía BT-26)</span></td><td class="der">' + si(t.ok) + '</td></tr></table></div>';
    h += '<div class="bloque"><h2>3. Continuidad y aislamiento por circuito</h2><p class="ref">Aislamiento: ensayo a ' + am.ensayo + ' V c.c., mínimo ' + n(am.min) + ' MΩ (ITC-BT-19 ap. 2.9, Tabla 3). ' + esc(am.nota) + ' Continuidad: valor esperado ρ·L/S, orientativo.</p>';
    h += '<table><tr><th>Circuito</th><th class="der">mm²</th><th class="der">Cont. PE (Ω)</th><th class="der">Ais. tierra (MΩ)</th><th class="der">Ais. conductores (MΩ)</th><th class="der">Resultado</th></tr>';
    (E.verif.circuitos.length ? E.verif.circuitos : [{ nombre: '' }, { nombre: '' }, { nombre: '' }]).forEach(function (ci) {
      var e = ci.nombre ? evalCircuito(ci, am) : { ok: null };
      h += '<tr><td>' + (esc(ci.nombre) || '&nbsp;') + '</td><td class="der">' + (ci.seccion ? sec(Number(ci.seccion)) : '') + '</td><td class="der">' + esc(ci.cont || '') + '</td><td class="der">' + esc(ci.aisT || '') + '</td><td class="der">' + esc(ci.aisC || '') + '</td><td class="der">' + si(e.ok) + '</td></tr>';
    });
    h += '</table></div>';
    h += '<div class="bloque"><h2>4. Interruptores diferenciales</h2><p class="ref">Tipo general: a ½·IΔn no dispara; a IΔn &lt; 200 ms; a 2·IΔn &lt; 150 ms; a 5·IΔn &lt; 40 ms (Guía Anexo 4 ap. 2.8). Fuga ≤ ½·IΔn (ap. 2.6).</p><table><tr><th>Diferencial</th><th class="der">IΔn</th><th class="der">½·IΔn</th><th class="der">t IΔn</th><th class="der">t 2·IΔn</th><th class="der">t 5·IΔn</th><th class="der">Fuga</th><th class="der">Resultado</th></tr>';
    E.verif.difs.forEach(function (d) {
      var e = evalDif(d);
      h += '<tr><td>' + esc(d.nombre) + '</td><td class="der">' + esc(d.idn) + ' mA</td><td class="der">' + (d.mitad === 'no' ? 'no dispara' : d.mitad === 'si' ? 'dispara' : '') + '</td><td class="der">' + (d.t1 ? esc(d.t1) + ' ms' : '') + '</td><td class="der">' + (d.t2 ? esc(d.t2) + ' ms' : '') + '</td><td class="der">' + (d.t5 ? esc(d.t5) + ' ms' : '') + '</td><td class="der">' + (d.fuga ? esc(d.fuga) + ' mA' : '') + '</td><td class="der">' + si(e.ok) + '</td></tr>';
    });
    h += '</table></div>';
    h += '<div class="bloque"><h2>5. Otras comprobaciones</h2><table>' + OTRAS.map(function (x, i) { return '<tr><td>' + esc(x) + '</td><td class="der">' + (E.verif.otras[i] ? '<span class="ok">✔</span>' : '☐') + '</td></tr>'; }).join('') + '</table>';
    if (c['k-obs']) h += '<p><b>Observaciones:</b> ' + esc(c['k-obs']) + '</p>';
    h += '</div><div class="bloque" style="margin-top:14px"><table class="firma"><tr><td>El instalador autorizado (firma)</td><td>Fecha</td></tr><tr><td class="hueco"></td><td class="hueco"></td></tr></table></div>';
    h += '<div class="pie"><span>Hoja de verificaciones · REBT (RD 842/2002)</span><span>' + esc(fechaEs(c['k-fecha'])) + '</span></div></div>';
    return h;
  }
  $('k-pdf').addEventListener('click', function () { mostrarDocumento(documentoVerificaciones(), ('Verificaciones ' + val('k-dir')).trim()); });

  // ------------------------------------------------------------ fuentes y ajustes
  $('f-borrar').addEventListener('click', function () {
    if (!confirm('¿Borrar todos los datos guardados en este móvil (obras y sus fotos, precios, presupuestos y hojas)? No se puede deshacer.')) return;
    localStorage.removeItem(CLAVE); localStorage.removeItem('caja-instalador-obras-v1');
    try { if (window.indexedDB) indexedDB.deleteDatabase('caja-instalador-fotos'); } catch (e) { /* nada */ }
    location.reload();
  });

  // ------------------------------------------------------------ recálculo
  function recalcular(id) {
    id = id || '';
    if (/^s-/.test(id)) alCambiarSeccion(id);
    if (!id || /^s-/.test(id)) pintarSeccion();
    if (!id || /^p-/.test(id)) pintarProteccion();
    if (!id || /^v-/.test(id)) pintarVivienda();
    if (!id || /^e-/.test(id)) pintarEdificio();
    if (!id || /^b-/.test(id)) pintarPresupuesto();
    if (!id || /^k-/.test(id)) { pintarTierra(); pintarCircuitosVerif(); pintarResumenVerif(); }
  }
  pintarEstancias(); pintarCantidades(); pintarPrecios(); pintarDifs();
  recalcular();

  // ------------------------------------------------------------ lo que usa el apartado «Obras» (obras.js)
  function copia(x) { return JSON.parse(JSON.stringify(x)); }
  window.Caja = {
    esc: esc, fechaEs: fechaEs, hueco: hueco, mostrarDocumento: mostrarDocumento, irA: irA, poner: poner, guardar: guardar, recalcular: recalcular,
    campos: camposActuales, alIr: function (f) { alIrA.push(f); },
    viviendaActual: function () {
      return { superficie: num('v-sup'), estancias: copia(E.estancias || []), calefaccion: marcado('v-calef'), potCalefaccion: num('v-pcalef'), aire: marcado('v-aire'), potAire: num('v-paire'),
        secadora: marcado('v-secadora'), automatizacion: marcado('v-auto'), ve: marcado('v-ve'), masElectro: marcado('v-mas') };
    },
    cargarVivienda: function (v) {
      E.estancias = copia(v.estancias || []); poner('v-sup', v.superficie || 0);
      poner('v-calef', !!v.calefaccion); poner('v-pcalef', v.potCalefaccion || 4000); poner('v-aire', !!v.aire); poner('v-paire', v.potAire || 3500);
      poner('v-secadora', !!v.secadora); poner('v-auto', !!v.automatizacion); poner('v-ve', !!v.ve); poner('v-mas', !!v.masElectro);
      guardar(); pintarEstancias(); pintarVivienda();
    },
    cantidades: function () { return E.cantidades; },
    /** Estado de la hoja de «Verificar»: medidas, campos y resumen, para guardarla en una obra. */
    verif: function () {
      var am = minAislamiento(), t = evalTierra(), malos = [], pend = 0, campos = {};
      E.verif.circuitos.forEach(function (c) { var e = evalCircuito(c, am); if (e.ok === false) malos.push(c.nombre); if (e.ok == null) pend++; });
      E.verif.difs.forEach(function (d) { var e = evalDif(d); if (e.ok === false) malos.push(d.nombre); if (e.ok == null) pend++; });
      if (t.ok === false) malos.push('Puesta a tierra'); if (t.ok == null) pend++;
      document.querySelectorAll('#m-verificaciones [id^="k-"][data-g]').forEach(function (el) { campos[el.id] = el.type === 'checkbox' ? el.checked : el.value; });
      return { verif: copia(E.verif), campos: campos, malos: malos, pend: pend, vis: VISUAL.filter(function (x, i) { return E.verif.visual[i]; }).length, visTotal: VISUAL.length,
        otras: OTRAS.filter(function (x, i) { return E.verif.otras[i]; }).length, otrasTotal: OTRAS.length, tierra: t, aislamiento: am, documento: documentoVerificaciones() };
    },
    cargarVerif: function (v) {
      E.verif = copia(v.verif || { circuitos: [], difs: [], visual: {}, otras: {} });
      Object.keys(v.campos || {}).forEach(function (id) { if ($(id)) poner(id, v.campos[id]); });
      document.querySelectorAll('#k-visual [data-vis]').forEach(function (el) { el.checked = !!E.verif.visual[el.dataset.vis]; });
      document.querySelectorAll('#k-otras [data-otr]').forEach(function (el) { el.checked = !!E.verif.otras[el.dataset.otr]; });
      guardar(); pintarTierra(); pintarCircuitosVerif(); pintarDifs(); pintarResumenVerif();
    },
    jornadasPresupuesto: function () { return ultimoPres ? ultimoPres.jornadas : null; },
    estadoCompleto: function () { return copia(E); },
    restaurarEstado: function (e) { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch (er) { /* sin espacio */ } }
  };
  irA(E.tab || 'secciones');

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* sin conexión de servicio */ });
  }
})();
