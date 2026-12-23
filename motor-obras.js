/* Caja del instalador · motor del apartado «Obras» (sin interfaz, se prueba con Node).
   Fases del plan de obra del 23-dic, planning por medias jornadas, reparto de circuitos en diferenciales,
   esquema unifilar en SVG, comprobaciones de la visita y del replanteo, y cálculos para la memoria técnica. */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./motor.js'));
  else raiz.MotorObras = fabrica(raiz.Motor);
})(this, function (M) {
  'use strict';

  // ------------------------------------------------------------ las 10 fases (plan de obra del 23-dic)
  var FASES = [
    { n: 1, nombre: 'Estudio previo', jornadas: 2, espera: 0, oficina: true, color: '#2F7DE1',
      control: ['Previsión de cargas y secciones calculadas', 'Plano y unifilar revisados con el cliente', 'Presupuesto aceptado por escrito', 'Estado de la derivación individual y de la tierra comprobado'] },
    { n: 2, nombre: 'Replanteo', jornadas: 0.5, espera: 3, color: '#0FA3B1',
      control: ['Todos los puntos marcados e identificados con su circuito', 'Mínimos por estancia cumplidos (ITC-BT-25, Tabla 2)', 'Ningún mecanismo detrás de puertas o muebles altos', 'Plano firmado por el cliente'] },
    { n: 3, nombre: 'Preparación y desmontaje', jornadas: 0.5, espera: 0, color: '#E0457B',
      control: ['Ausencia de tensión comprobada en cada línea', 'Cuadro provisional con diferencial probado', 'Ningún conductor con tensión sin proteger'] },
    { n: 4, nombre: 'Rozas y cajas', jornadas: 2.5, espera: 0, color: '#F08A24',
      control: ['Sin daños en pilares, vigas ni otras instalaciones', 'Profundidad suficiente para cubrir el tubo al menos 1 cm (ITC-BT-21 ap. 2.3)', 'Cajas a la misma altura y niveladas'] },
    { n: 5, nombre: 'Canalizaciones y toma de tierra', jornadas: 2, espera: 0, color: '#B7791F',
      control: ['Diámetros correctos y tubos sin aplastamientos', 'Guía pasada por los tramos dudosos', 'Fotografías archivadas', 'Visto bueno para tapar'] },
    { n: 6, nombre: 'Cableado y conexiones', jornadas: 2.5, espera: 3, color: '#23A566',
      control: ['Secciones correctas en cada circuito', 'Continuidad de todos los conductores, incluido el de protección', 'Sin empalmes dentro de los tubos', 'Aislamiento sin daños'] },
    { n: 7, nombre: 'Cuadro general', jornadas: 1, espera: 0, color: '#8A5CD6',
      control: ['Calibre de cada automático acorde con la sección', 'Apriete revisado', 'Rótulos correctos', 'Espacio de reserva para ampliaciones'] },
    { n: 8, nombre: 'Mecanismos y acabados', jornadas: 2, espera: 5, color: '#D6334A',
      control: ['Todos los mecanismos firmes, nivelados y sin daños', 'Polaridad y tierra correctas en las bases', 'Acabados sin manchas ni huecos'] },
    { n: 9, nombre: 'Verificaciones', jornadas: 0.5, espera: 0, color: '#1F9D55',
      control: ['Todos los ensayos superados y anotados', 'Sin defectos pendientes'] },
    { n: 10, nombre: 'Legalización y entrega', jornadas: 0.5, espera: 0, oficina: true, color: '#5B6B7F',
      control: ['CIE registrado', 'Cliente informado', 'Documentación entregada'] }
  ];
  var ESTADOS = { pendiente: 'Pendiente', curso: 'En curso', hecha: 'Hecha' };
  var HORAS_JORNADA = 8;

  function r2(x) { return Math.round(x * 100) / 100; }
  function iso(d) { var m = d.getMonth() + 1, dd = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd; }
  function deIso(s) { var p = String(s || '').split('-'); return p.length === 3 ? new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12) : null; }

  /** Festivos escritos como «dd/mm» o «dd/mm/aaaa», separados por comas o espacios. Devuelve fechas ISO o «mm-dd» (todos los años). */
  function leerFestivos(texto, anyo) {
    return String(texto || '').split(/[,;\s]+/).map(function (t) {
      var p = t.split(/[\/.-]/).map(Number);
      if (p.length < 2 || !p[0] || !p[1]) return null;
      var mm = (p[1] < 10 ? '0' : '') + p[1], dd = (p[0] < 10 ? '0' : '') + p[0];
      return p.length >= 3 && p[2] ? (p[2] < 100 ? 2000 + p[2] : p[2]) + '-' + mm + '-' + dd : mm + '-' + dd;
    }).filter(Boolean);
  }
  function laborable(d, festivos) {
    var w = d.getDay(); if (w === 0 || w === 6) return false;
    var f = iso(d); return festivos.indexOf(f) < 0 && festivos.indexOf(f.slice(5)) < 0;
  }

  /**
   * Planning por medias jornadas laborables (lunes a viernes, sin festivos).
   * fases: [{jornadas, espera}] (espera = jornadas laborables de espera ANTES de la fase: aceptación, albañil, pintura…)
   * Devuelve, por fase, el primer y el último medio día ocupado: {fecha, tarde}.
   */
  function planificar(fases, inicio, festivosTexto) {
    var d0 = deIso(inicio); if (!d0) return null;
    var festivos = leerFestivos(festivosTexto);
    var slots = [];
    var d = new Date(d0.getTime());
    function slot(k) {
      var guarda = 0;
      while (slots.length <= k && guarda++ < 5000) {
        if (laborable(d, festivos)) { slots.push({ fecha: iso(d), tarde: false }); slots.push({ fecha: iso(d), tarde: true }); }
        d.setDate(d.getDate() + 1);
      }
      return slots[k];
    }
    var cursor = 0, res = [], enObra = 0;
    fases.forEach(function (f, i) {
      var j = Math.max(0, Math.round((Number(f.jornadas) || 0) * 2)), e = Math.max(0, Math.round((Number(f.espera) || 0) * 2));
      cursor += e;
      if (j === 0) { res.push({ n: i + 1, jornadas: 0, inicio: null, fin: null, desde: cursor, hasta: cursor }); return; }
      var a = slot(cursor), b = slot(cursor + j - 1);
      res.push({ n: i + 1, jornadas: j / 2, inicio: a, fin: b, desde: cursor, hasta: cursor + j });
      if (!FASES[i] || !FASES[i].oficina) enObra += j / 2;
      cursor += j;
    });
    var ult = res.filter(function (x) { return x.fin; }).pop();
    return { fases: res, fin: ult ? ult.fin : null, mediosDias: cursor, jornadasObra: enObra, festivos: festivos };
  }

  /** Reparte las jornadas en obra (fases 2 a 9) en proporción al plan de partida. */
  function repartirJornadas(total) {
    var base = FASES.filter(function (f) { return !f.oficina; });
    var suma = base.reduce(function (s, f) { return s + f.jornadas; }, 0);
    var res = FASES.map(function (f) { return f.oficina ? f.jornadas : Math.max(0.5, Math.round(f.jornadas / suma * total * 2) / 2); });
    // ajuste para que la suma en obra sea exactamente total (redondeado a media jornada)
    var objetivo = Math.round(total * 2) / 2, guarda = 0;
    function enObra() { return res.reduce(function (s, x, i) { return s + (FASES[i].oficina ? 0 : x); }, 0); }
    while (Math.abs(enObra() - objetivo) > 1e-9 && guarda++ < 100) {
      var dif = objetivo - enObra(), paso = dif > 0 ? 0.5 : -0.5;
      // toca la fase más larga (o la que más puede bajar)
      var idx = -1, mejor = -1;
      res.forEach(function (x, i) { if (FASES[i].oficina) return; if (paso < 0 && x <= 0.5) return; if (x > mejor) { mejor = x; idx = i; } });
      if (idx < 0) break;
      res[idx] += paso;
    }
    return res;
  }

  /** Horas del diario por fase y comparación con lo previsto (jornadas × 8 h por persona). */
  function horasDiario(diario, jornadas) {
    var por = {};
    FASES.forEach(function (f) { por[f.n] = { oficial: 0, ayudante: 0 }; });
    (diario || []).forEach(function (d) {
      var k = Number(d.fase) || 0; if (!por[k]) por[k] = { oficial: 0, ayudante: 0 };
      por[k].oficial += Number(d.hOf) || 0; por[k].ayudante += Number(d.hAy) || 0;
    });
    var tot = { oficial: 0, ayudante: 0, previstas: 0 };
    var filas = FASES.map(function (f, i) {
      var prev = (jornadas && jornadas[i] != null ? Number(jornadas[i]) : f.jornadas) * HORAS_JORNADA;
      var h = por[f.n];
      tot.oficial += h.oficial; tot.ayudante += h.ayudante; tot.previstas += prev;
      return { n: f.n, nombre: f.nombre, oficial: h.oficial, ayudante: h.ayudante, previstas: prev, desvio: h.oficial - prev };
    });
    return { filas: filas, total: tot };
  }

  // ------------------------------------------------------------ visita: derivación individual, tierra y documentación
  /** Sección de la derivación individual necesaria frente a la existente. linea: di05 | di1 | di15 (ITC-BT-15 ap. 3). */
  function comprobarDI(e) {
    var r = M.calcularSeccion({
      linea: e.linea || 'di1', sistema: e.sistema || 'mono', tension: e.sistema === 'tri' ? 400 : 230, modo: 'potencia', potencia: Number(e.potencia) || 0,
      cos: 1, longitud: Number(e.longitud) || 0, material: e.material || 'cu', aislamiento: e.aislamiento || 'pvc', metodo: 'B1', tabla: 'boe', tempAmb: 40, agrupDisp: '0', agrupN: 1
    });
    var sx = Number(e.sExistente) || 0;
    return { necesaria: r.sFinal, existente: sx || null, ok: sx ? (r.sFinal != null && sx >= r.sFinal) : null, calculo: r,
      ref: 'ITC-BT-15 ap. 3: mínimo 6 mm² Cu y caída máxima según la centralización de contadores; intensidad por ITC-BT-19 Tabla 1 (método B1).' };
  }
  function comprobarTierra(R, idn, pararrayos) {
    var max = M.tierraMaxima(idn || 30, 50), practico = pararrayos ? 15 : 37;
    var v = R === '' || R == null ? null : Number(R);
    return { R: v, max: max, practico: practico, ok: v == null ? null : v <= max, okPractico: v == null ? null : v <= practico,
      ref: 'ITC-BT-24 ap. 4.1.2 (R·IΔn ≤ 50 V); valor práctico de la Guía BT-26 (37 Ω sin pararrayos, 15 Ω con pararrayos)' };
  }
  function escalonDe(potencia) {
    var p = Number(potencia) || 0;
    return M.ESCALONES.filter(function (x) { return x.p >= p; })[0] || M.ESCALONES[M.ESCALONES.length - 1];
  }
  /** ¿Proyecto o Memoria Técnica de Diseño? (ITC-BT-04 ap. 3.1). Vivienda unifamiliar: proyecto si P > 50 kW. */
  function documentacion(tipoVivienda, potencia) {
    var kw = (Number(potencia) || 0) / 1000;
    if (tipoVivienda === 'unifamiliar' && kw > 50) return { doc: 'Proyecto', motivo: 'Vivienda unifamiliar de más de 50 kW', ref: 'ITC-BT-04 ap. 3.1, grupo i)' };
    return { doc: 'Memoria Técnica de Diseño (MTD)', motivo: tipoVivienda === 'unifamiliar' ? 'Vivienda unifamiliar de 50 kW o menos' : 'Vivienda en edificio (el límite de 100 kW por caja general de protección es para el edificio entero)', ref: 'ITC-BT-04 ap. 2.2 y 3.1' };
  }

  // ------------------------------------------------------------ cuadro: reparto en diferenciales
  /**
   * Reparte los circuitos en n diferenciales: como máximo 5 circuitos por diferencial (ITC-BT-25 ap. 2.3.2),
   * alumbrado (C1) y tomas generales (C2) en diferenciales distintos para no quedarse sin todo a la vez,
   * C13 con diferencial exclusivo, y el resto equilibrando la suma de calibres.
   */
  function repartoDiferenciales(circuitos, nDif) {
    var lista = (circuitos || []).slice();
    var ve = lista.filter(function (c) { return c.tipo === 'C13' || c.id === 'C13'; });
    var resto = lista.filter(function (c) { return ve.indexOf(c) < 0; });
    var n = Math.max(1, Number(nDif) || 1, Math.ceil(resto.length / 5));
    var grupos = []; for (var i = 0; i < n; i++) grupos.push({ circuitos: [], suma: 0 });
    function meter(g, c) { g.circuitos.push(c); g.suma += Number(c.pia) || 0; }
    var c1 = resto.filter(function (c) { return c.id === 'C1'; })[0], c2 = resto.filter(function (c) { return c.id === 'C2'; })[0];
    if (c1) meter(grupos[0], c1);
    if (c2) meter(grupos[n > 1 ? 1 : 0], c2);
    resto.filter(function (c) { return c !== c1 && c !== c2; })
      .sort(function (a, b) { return (Number(b.pia) || 0) - (Number(a.pia) || 0); })
      .forEach(function (c) {
        var libres = grupos.filter(function (g) { return g.circuitos.length < 5; });
        var g = (libres.length ? libres : grupos).slice().sort(function (a, b) { return a.suma - b.suma || a.circuitos.length - b.circuitos.length; })[0];
        meter(g, c);
      });
    // orden de presentación: por número de circuito
    function num(c) { return parseInt(String(c.id).replace(/\D/g, ''), 10) || 99; }
    grupos.forEach(function (g) { g.circuitos.sort(function (a, b) { return num(a) - num(b); }); });
    grupos = grupos.filter(function (g) { return g.circuitos.length; });
    if (ve.length) grupos.push({ circuitos: ve, suma: 0, exclusivo: true });
    return grupos;
  }

  // ------------------------------------------------------------ esquema unifilar (SVG)
  function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fsec(s) { return M.fmtSec ? M.fmtSec(s) : String(s).replace('.', ','); }
  /**
   * d = { titulo, suministro: 'mono'|'tri', iga, poderCorte, di: {s, longitud, material}, sobretensiones,
   *       diferenciales: [{ calibre, idn, circuitos: [{id, nombre, pia, s, tubo}] }] }
   */
  function unifilarSVG(d) {
    var difs = d.diferenciales || [];
    var col = 68, margen = 40;
    var ncir = difs.reduce(function (s, g) { return s + g.circuitos.length; }, 0);
    var anchoCir = ncir * col + difs.length * 26;
    var W = Math.max(720, margen * 2 + 140 + anchoCir), H = 640;
    var fases = d.suministro === 'tri' ? '3F+N+PE' : 'F+N+PE';
    var s = [];
    s.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="100%" font-family="Calibri, Arial, sans-serif" font-size="12" class="unifilar">');
    s.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#fff"/>');
    s.push('<text x="' + margen + '" y="26" font-size="17" font-weight="700" fill="#1F5C99">' + x(d.titulo || 'Esquema unifilar') + '</text>');
    s.push('<text x="' + margen + '" y="44" fill="#445566">' + x((d.suministro === 'tri' ? 'Trifásico 400/230 V' : 'Monofásico 230 V') + ' · ' + fases + ' · esquema ' + (d.esquema || 'TT')) + '</text>');
    // cadena principal en horizontal: CGP → contador → DI → IGA → (sobretensiones) → embarrado
    var y = 100;
    function caja(cx, cy, w, h, t1, t2, color) {
      s.push('<rect x="' + (cx - w / 2) + '" y="' + (cy - h / 2) + '" width="' + w + '" height="' + h + '" rx="6" fill="' + (color || '#EAF2FB') + '" stroke="#1F5C99"/>');
      s.push('<text x="' + cx + '" y="' + (cy - (t2 ? 3 : -4)) + '" text-anchor="middle" font-weight="700">' + x(t1) + '</text>');
      if (t2) s.push('<text x="' + cx + '" y="' + (cy + 12) + '" text-anchor="middle" font-size="10.5">' + x(t2) + '</text>');
    }
    function linea(x1, y1, x2, y2, extra) { s.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#1E2A38" stroke-width="1.6"' + (extra || '') + '/>'); }
    // interruptor dibujado en horizontal (para el IGA)
    function interruptorH(x0, yy, largo, tipo) {
      var a = x0 + largo * 0.35, b = x0 + largo * 0.65;
      linea(x0, yy, a, yy); linea(b, yy, x0 + largo, yy);
      linea(a, yy, b - 2, yy - 13);
      if (tipo !== 'sec') { s.push('<path d="M' + (b - 4) + ' ' + (yy - 4) + ' l8 8 M' + (b + 4) + ' ' + (yy - 4) + ' l-8 8" stroke="#1E2A38" stroke-width="1.4"/>'); }
    }
    var cx = margen + 40;
    caja(cx, y, 76, 40, 'CGP', 'fusibles');
    linea(cx + 38, y, cx + 72, y);
    caja(cx + 112, y, 76, 40, 'Contador', d.suministro === 'tri' ? 'trifásico' : 'monofásico');
    var diX1 = cx + 150, diX2 = cx + 300;
    linea(diX1, y, diX2, y);
    var di = d.di || {};
    s.push('<text x="' + ((diX1 + diX2) / 2) + '" y="' + (y - 8) + '" text-anchor="middle" font-size="11">Derivación individual</text>');
    s.push('<text x="' + ((diX1 + diX2) / 2) + '" y="' + (y + 16) + '" text-anchor="middle" font-size="10.5">' + x((di.s ? (d.suministro === 'tri' ? '4×' : '2×') + fsec(di.s) + ' + TT ' + fsec(di.s) + ' mm² ' + (di.material === 'al' ? 'Al' : 'Cu') : 'sección: ____') + (di.longitud ? ' · ' + String(di.longitud).replace('.', ',') + ' m' : '')) + '</text>');
    var igaX = diX2;
    interruptorH(igaX, y, 70);
    s.push('<text x="' + (igaX + 35) + '" y="' + (y - 22) + '" text-anchor="middle" font-weight="700">IGA ' + x(d.iga || '__') + ' A</text>');
    s.push('<text x="' + (igaX + 35) + '" y="' + (y + 18) + '" text-anchor="middle" font-size="10.5">' + (d.suministro === 'tri' ? '4P' : '2P') + ' · ≥ ' + x(d.poderCorte || '4,5') + ' kA</text>');
    var busX0 = igaX + 70;
    var busY = 170;
    linea(busX0, y, busX0 + 20, y); linea(busX0 + 20, y, busX0 + 20, busY);
    // sobretensiones
    if (d.sobretensiones) {
      var sx0 = busX0 + 20;
      linea(sx0, y, sx0 + 90, y);
      s.push('<rect x="' + (sx0 + 90) + '" y="' + (y - 14) + '" width="34" height="28" fill="#FFF6DB" stroke="#B7791F"/>');
      s.push('<path d="M' + (sx0 + 101) + ' ' + (y - 8) + ' l8 0 l-6 8 l8 0 l-6 8" fill="none" stroke="#B7791F" stroke-width="1.4"/>');
      linea(sx0 + 124, y, sx0 + 140, y); linea(sx0 + 140, y, sx0 + 140, y + 14);
      tierra(sx0 + 140, y + 14);
      s.push('<text x="' + (sx0 + 107) + '" y="' + (y - 22) + '" text-anchor="middle" font-size="10.5">Protector de sobretensiones</text>');
    }
    function tierra(tx, ty) {
      s.push('<path d="M' + (tx - 9) + ' ' + ty + ' h18 M' + (tx - 6) + ' ' + (ty + 4) + ' h12 M' + (tx - 3) + ' ' + (ty + 8) + ' h6" stroke="#1E2A38" stroke-width="1.6"/>');
    }
    // embarrado y diferenciales
    var x0 = margen + 30;
    var xIni = x0, posiciones = [];
    difs.forEach(function (g) {
      var w = g.circuitos.length * col;
      posiciones.push({ x: xIni, w: w, centro: xIni + w / 2 });
      xIni += w + 26;
    });
    var busA = Math.min(busX0 + 20, posiciones.length ? posiciones[0].centro : busX0 + 20), busB = Math.max(busX0 + 20, posiciones.length ? posiciones[posiciones.length - 1].centro : busX0 + 20);
    s.push('<line x1="' + busA + '" y1="' + busY + '" x2="' + busB + '" y2="' + busY + '" stroke="#1E2A38" stroke-width="3"/>');
    // interruptor en vertical
    function interruptorV(xx, y0, largo, tipo) {
      var a = y0 + largo * 0.35, b = y0 + largo * 0.65;
      linea(xx, y0, xx, a); linea(xx, b, xx, y0 + largo);
      linea(xx, b, xx - 13, a + 2);
      if (tipo === 'pia') s.push('<path d="M' + (xx - 4) + ' ' + (a - 4) + ' l8 8 M' + (xx + 4) + ' ' + (a - 4) + ' l-8 8" stroke="#1E2A38" stroke-width="1.4"/>');
      if (tipo === 'dif') s.push('<ellipse cx="' + xx + '" cy="' + (y0 + largo - 9) + '" rx="10" ry="5" fill="none" stroke="#E0457B" stroke-width="1.6"/>');
    }
    difs.forEach(function (g, i) {
      var p = posiciones[i];
      var yd = busY;
      interruptorV(p.centro, yd, 60, 'dif');
      s.push('<text x="' + (p.centro + 14) + '" y="' + (yd + 26) + '" font-weight="700" font-size="11.5">ID ' + x(g.calibre || 40) + ' A · ' + x(g.idn || 30) + ' mA</text>');
      s.push('<text x="' + (p.centro + 14) + '" y="' + (yd + 40) + '" font-size="10.5">' + (g.exclusivo ? 'exclusivo C13' : (d.suministro === 'tri' ? '4P' : '2P')) + '</text>');
      var subY = yd + 76;
      linea(p.centro, yd + 60, p.centro, subY);
      var cx1 = p.x + col / 2, cx2 = p.x + p.w - col / 2;
      s.push('<line x1="' + Math.min(cx1, p.centro) + '" y1="' + subY + '" x2="' + Math.max(cx2, p.centro) + '" y2="' + subY + '" stroke="#1E2A38" stroke-width="2.4"/>');
      g.circuitos.forEach(function (c, j) {
        var xx = p.x + col / 2 + j * col;
        interruptorV(xx, subY, 58, 'pia');
        s.push('<text x="' + (xx + 6) + '" y="' + (subY + 26) + '" font-weight="700" font-size="11">' + x(c.pia ? c.pia + ' A' : 'BT-52') + '</text>');
        linea(xx, subY + 58, xx, subY + 92);
        s.push('<path d="M' + (xx - 5) + ' ' + (subY + 72) + ' l10 -6 M' + (xx - 5) + ' ' + (subY + 78) + ' l10 -6 M' + (xx - 5) + ' ' + (subY + 84) + ' l10 -6" stroke="#1E2A38" stroke-width="1.2"/>');
        var ty = subY + 102;
        s.push('<text transform="translate(' + (xx + 4) + ' ' + ty + ') rotate(90)" font-size="11.5"><tspan font-weight="700">' + x(c.id) + '</tspan> ' + x(c.nombre) + '</text>');
        s.push('<text transform="translate(' + (xx - 10) + ' ' + ty + ') rotate(90)" font-size="10.5" fill="#445566">' + x('2×' + fsec(c.s) + ' + TT ' + fsec(c.s) + ' mm² · tubo Ø' + c.tubo) + '</text>');
      });
    });
    // barra de tierra
    var bx = W - margen - 150, by = H - 46;
    s.push('<rect x="' + bx + '" y="' + (by - 12) + '" width="120" height="10" fill="#E6F7EE" stroke="#1F9D55"/>');
    s.push('<line x1="' + (bx + 60) + '" y1="' + (by - 2) + '" x2="' + (bx + 60) + '" y2="' + (by + 8) + '" stroke="#1E2A38" stroke-width="1.6"/>');
    tierra(bx + 60, by + 8);
    s.push('<text x="' + (bx - 8) + '" y="' + (by - 3) + '" text-anchor="end" font-size="10.5">Barra de tierra: conductor de protección en todos los circuitos</text>');
    s.push('<text x="' + margen + '" y="' + (H - 12) + '" font-size="10" fill="#667788">Secciones y calibres: ITC-BT-25, Tabla 1 · IGA: ITC-BT-17 ap. 1.3 (poder de corte ≥ 4.500 A) · Diferenciales: ITC-BT-25 ap. 2.3.2</text>');
    s.push('</svg>');
    return s.join('');
  }

  // ------------------------------------------------------------ replanteo
  /** Alturas habituales (no las fija el REBT, salvo el cuadro: ITC-BT-17 ap. 1.1, entre 1,4 y 2 m). */
  function alturaHabitual(p, tipoEstancia) {
    var m = String(p.mecanismo || '').toLowerCase();
    if (m.indexOf('punto de luz') >= 0) return 'Techo';
    if (m.indexOf('interruptor') >= 0 || m.indexOf('conmutador') >= 0 || m.indexOf('pulsador') >= 0) return '110 cm';
    if (p.circuito === 'C9') return '220 cm';
    if (p.circuito === 'C5' && tipoEstancia === 'cocina') return '110 cm (encimera)';
    if (p.circuito === 'C5' && tipoEstancia === 'bano') return '110 cm, fuera del volumen 2';
    if (p.circuito === 'C3') return '30 cm (bajo horno)';
    if (p.circuito === 'C4') return '30 cm (bajo encimera)';
    return '30 cm';
  }
  /** Compara lo previsto con los mínimos de la ITC-BT-25 Tabla 2, por circuito y mecanismo. */
  function comprobarReplanteo(estancia, previstos, op) {
    var minimos = M.puntosEstancia(estancia, op || {});
    var filas = minimos.map(function (m) {
      var prev = (previstos || []).filter(function (p) { return p.circuito === m.circuito && p.mecanismo === m.mecanismo; })
        .reduce(function (s, p) { return s + (Number(p.n) || 0); }, 0);
      return { circuito: m.circuito, mecanismo: m.mecanismo, minimo: m.n, previsto: prev, ok: prev >= m.n, criterio: m.criterio };
    });
    return { filas: filas, ok: filas.every(function (f) { return f.ok; }), faltan: filas.filter(function (f) { return !f.ok; }) };
  }
  function replanteoInicial(estancia, op) {
    return M.puntosEstancia(estancia, op || {}).map(function (p) { return { circuito: p.circuito, mecanismo: p.mecanismo, n: p.n, altura: alturaHabitual(p, estancia.tipo), nota: '' }; });
  }

  // ------------------------------------------------------------ cálculos justificativos para la memoria
  var LONG_DEF = { C1: 20, C2: 20, C3: 10, C4: 12, C5: 12, C6: 20, C7: 20, C8: 15, C9: 15, C10: 12, C11: 15, C12: 12, C13: 20 };
  /** Para cada circuito: caída de tensión con la sección de la Tabla 1 y la intensidad del automático (ITC-BT-25 ap. 3). */
  function calculosCircuitos(circuitos, longitudes) {
    return (circuitos || []).map(function (c) {
      var L = longitudes && longitudes[c.id] != null ? Number(longitudes[c.id]) : (LONG_DEF[c.tipo] || 15);
      if (!c.pia) return { id: c.id, nombre: c.nombre, pia: null, s: c.s, L: L, cdt: null, ok: null, nota: 'Según ITC-BT-52' };
      var r = M.calcularSeccion({ linea: 'viv', sistema: 'mono', tension: 230, modo: 'intensidad', intensidad: c.pia, cos: 1, longitud: L, material: 'cu', aislamiento: 'pvc', metodo: 'B1', tabla: 'boe', tempAmb: 40, agrupDisp: '0', agrupN: 1 });
      var fila = r.filas.filter(function (f) { return f.seccion === c.s; })[0];
      var cdt = fila ? fila.cdt : null;
      return { id: c.id, nombre: c.nombre, pia: c.pia, s: c.s, tubo: c.tubo, L: L, I: c.I, cdt: cdt, iz: fila ? fila.iz : null,
        ok: cdt != null && cdt <= 3 + 1e-9 && (fila.iz == null || fila.iz >= c.pia), sNecesaria: r.sFinal };
    });
  }

  // ============================================================ TANDA 2 · seguridad y montaje (fases 3 a 6)

  // ------------------------------------------------------------ diámetro de tubos (ITC-BT-21)
  var SEC_TUBO = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240];
  var TUBOS = {
    // Tabla 2: fijos en superficie (1 a 5 conductores). Más de 5 o secciones distintas: 2,5 veces la sección ocupada.
    superficie: { tabla: 'Tabla 2', ap: '1.2.1', k: 2.5, max: 5, d: [
      [12, 12, 16, 16, 16], [12, 12, 16, 16, 20], [12, 16, 20, 20, 20], [12, 16, 20, 20, 25], [16, 20, 25, 32, 32], [16, 25, 32, 32, 32], [20, 32, 32, 40, 40],
      [25, 32, 40, 40, 50], [25, 40, 50, 50, 50], [32, 40, 50, 63, 63], [32, 50, 63, 63, 75], [40, 50, 63, 75, 75], [40, 63, 75, 75, null], [50, 63, 75, null, null], [50, 75, null, null, null]] },
    // Tabla 5: empotrados (1 a 5 conductores). Más de 5 o secciones distintas: 3 veces.
    empotrado: { tabla: 'Tabla 5', ap: '1.2.2', k: 3, max: 5, d: [
      [12, 12, 16, 16, 20], [12, 16, 20, 20, 20], [12, 16, 20, 20, 25], [12, 16, 25, 25, 25], [16, 25, 25, 32, 32], [20, 25, 32, 32, 40], [25, 32, 40, 40, 50],
      [25, 40, 40, 50, 50], [32, 40, 50, 50, 63], [32, 50, 63, 63, 63], [40, 50, 63, 75, 75], [40, 63, 75, 75, null], [50, 63, 75, null, null], [50, 75, null, null, null], [63, 75, null, null, null]] },
    // Tabla 7: al aire (1,5 a 16 mm², 1 a 5 conductores). Más de 5 o secciones distintas: 4 veces.
    aire: { tabla: 'Tabla 7', ap: '1.2.3', k: 4, max: 5, d: [
      [12, 12, 16, 16, 20], [12, 16, 20, 20, 20], [12, 16, 20, 20, 25], [12, 16, 25, 25, 25], [16, 25, 25, 32, 32], [20, 25, 32, 32, 40]] },
    // Tabla 9: enterrados (columnas ≤ 6, 7, 8, 9 y 10 conductores). Más de 10 o secciones distintas: 4 veces.
    enterrado: { tabla: 'Tabla 9', ap: '1.2.4', k: 4, max: 10, enterrado: true, d: [
      [25, 32, 32, 32, 32], [32, 32, 40, 40, 40], [40, 40, 40, 40, 50], [50, 50, 50, 63, 63], [63, 63, 63, 75, 75], [63, 75, 75, 75, 90], [90, 90, 90, 110, 110],
      [90, 110, 110, 110, 125], [110, 110, 125, 125, 140], [125, 125, 140, 160, 160], [140, 140, 160, 160, 180], [160, 160, 180, 180, 200], [180, 180, 200, 200, 225],
      [180, 200, 225, 225, 250], [225, 225, 250, 250, null]] }
  };
  // Orientativos (no están en el REBT): diámetro exterior de cables unipolares 450/750 V y diámetro interior de tubos corrugados.
  var D_CABLE = { 1.5: 3.0, 2.5: 3.6, 4: 4.2, 6: 4.8, 10: 6.1, 16: 7.3, 25: 9.0, 35: 10.3, 50: 12.1, 70: 14.0, 95: 16.0, 120: 17.6, 150: 19.8, 185: 22.0, 240: 25.0 };
  var D_INT = { 12: 7.5, 16: 10.7, 20: 14.1, 25: 18.3, 32: 24.3, 40: 31.2, 50: 39.6, 63: 52.6, 75: 62.5, 90: 76, 110: 93, 125: 106, 140: 119, 160: 136, 180: 153, 200: 170, 225: 191, 250: 213 };
  var D_NOM = [12, 16, 20, 25, 32, 40, 50, 63, 75, 90, 110, 125, 140, 160, 180, 200, 225, 250];

  /**
   * Diámetro exterior mínimo del tubo. grupos = [{n, s}] (n conductores de s mm²).
   * Un solo tipo de conductor y hasta 5 (10 enterrados): la tabla directamente.
   * Si no: sección interior ≥ k veces la ocupada, con diámetros orientativos de cable y de tubo.
   */
  function diametroTubo(montaje, grupos) {
    var T = TUBOS[montaje]; if (!T) return null;
    grupos = (grupos || []).filter(function (g) { return Number(g.n) > 0 && Number(g.s) > 0; }).map(function (g) { return { n: Number(g.n), s: Number(g.s) }; });
    if (!grupos.length) return null;
    var ref = 'ITC-BT-21 ap. ' + T.ap + ', ' + T.tabla;
    var ntot = grupos.reduce(function (a, g) { return a + g.n; }, 0);
    if (grupos.length === 1 && ntot <= T.max) {
      var i = SEC_TUBO.indexOf(grupos[0].s);
      if (i < 0 || i >= T.d.length) return { d: null, metodo: 'tabla', ref: ref, nota: 'Sección fuera de la ' + T.tabla + '.' };
      var col = T.enterrado ? Math.max(0, ntot - 6) : ntot - 1;
      var d = T.d[i][col];
      return { d: d, metodo: 'tabla', ref: ref, nota: d == null ? 'La ' + T.tabla + ' no da tubo para tantos conductores de esa sección: repártelos en más tubos.' : '' };
    }
    var ocupada = 0, sinDato = false;
    grupos.forEach(function (g) { var dc = D_CABLE[g.s]; if (!dc) sinDato = true; else ocupada += g.n * Math.PI * dc * dc / 4; });
    if (sinDato) return { d: null, metodo: 'factor', ref: ref, nota: 'Sin diámetro orientativo para esa sección.' };
    var necesaria = T.k * ocupada;
    var dmin = T.enterrado ? 25 : 12;
    var dd = D_NOM.filter(function (x) { return x >= dmin && Math.PI * D_INT[x] * D_INT[x] / 4 >= necesaria; })[0] || null;
    return { d: dd, metodo: 'factor', k: T.k, ocupada: r2(ocupada), necesaria: r2(necesaria), ref: ref,
      nota: 'Más de ' + T.max + ' conductores o secciones distintas: sección interior ≥ ' + String(T.k).replace('.', ',') + ' veces la ocupada. Diámetros de cable y de tubo orientativos: comprueba el catálogo.' };
  }

  // ------------------------------------------------------------ pedido de material
  function redondea(x, paso) { return Math.ceil((x - 1e-9) / paso) * paso; }
  var CAJAS_CUADRO = [12, 18, 24, 36, 48, 54, 72];
  /**
   * Lista de material de la obra (estimación). d = {
   *   circuitos: [{id, tipo, pia, s, tubo}], estancias: [[{circuito, mecanismo, n}]] (puntos del replanteo por estancia),
   *   longitudes: {C1: m}, grupos: [{circuitos, exclusivo}], iga, difCalibre, sobretensiones, suministro, di: {s, longitud, material}, hiloMando }
   * Tubo por circuito = longitud hasta el punto más alejado + 3 m por punto; cable = 3 conductores (fase, neutro y protección) × tubo + 15 %.
   */
  var M_PUNTO = 3, MERMA_TUBO = 1.10, MERMA_CABLE = 1.15;
  function pedidoMaterial(d) {
    var L = [], porCirc = {}, mecs = {}, cajasMec = 0, puntosLuz = 0, cajasReg = 0, retornos = 0;
    function add(clave, grupo, texto, n, unidad, nota) { if (n > 0) L.push({ clave: clave, grupo: grupo, texto: texto, n: n, unidad: unidad || 'ud', nota: nota || '' }); }
    (d.estancias || []).forEach(function (pts) {
      var circs = {};
      (pts || []).forEach(function (p) {
        var k = Number(p.n) || 0; if (!k) return;
        porCirc[p.circuito] = (porCirc[p.circuito] || 0) + k; circs[p.circuito] = 1;
        if (/punto de luz/i.test(p.mecanismo)) puntosLuz += k; else { cajasMec += k; mecs[p.mecanismo] = (mecs[p.mecanismo] || 0) + k; }
        if (/interruptor|conmutador|pulsador|cruzamiento/i.test(p.mecanismo)) retornos += k * (/conmutador|cruzamiento/i.test(p.mecanismo) ? 2 : 1);
      });
      cajasReg += Object.keys(circs).length;
    });
    // tubo y cable por circuito
    var tubos = {}, cables = {};
    (d.circuitos || []).forEach(function (c) {
      var lon = d.longitudes && d.longitudes[c.id] != null && d.longitudes[c.id] !== '' ? Number(d.longitudes[c.id]) : (LONG_DEF[c.tipo] || 15);
      var mt = (lon + M_PUNTO * (porCirc[c.id] || 1)) * MERMA_TUBO;
      tubos[c.tubo || 20] = (tubos[c.tubo || 20] || 0) + mt;
      var s = c.s || 2.5; cables[s] = (cables[s] || 0) + mt / MERMA_TUBO * MERMA_CABLE;
    });
    Object.keys(tubos).map(Number).sort(function (a, b) { return a - b; }).forEach(function (t) {
      add('tubo' + t, 'Tubos y cajas', 'Tubo corrugado Ø' + t + ' mm', redondea(tubos[t], 5), 'm', 'ITC-BT-21, Tabla 5 (empotrado)');
    });
    add('cajaMec', 'Tubos y cajas', 'Caja de mecanismo universal empotrable', cajasMec, 'ud');
    add('cajaReg', 'Tubos y cajas', 'Caja de registro empotrable (p. ej. 100×100 mm)', cajasReg, 'ud', 'Una por estancia y circuito');
    Object.keys(cables).map(Number).sort(function (a, b) { return a - b; }).forEach(function (s) {
      var m = redondea(cables[s], 5), ss = String(s).replace('.', ',');
      add('cF' + s, 'Cable 450/750 V', 'Cable ' + ss + ' mm² marrón o negro (fase)', m, 'm', 'ITC-BT-19 ap. 2.2.4');
      add('cN' + s, 'Cable 450/750 V', 'Cable ' + ss + ' mm² azul claro (neutro)', m, 'm', 'ITC-BT-19 ap. 2.2.4');
      add('cP' + s, 'Cable 450/750 V', 'Cable ' + ss + ' mm² verde-amarillo (protección)', m, 'm', 'ITC-BT-19 ap. 2.2.4');
    });
    add('cR15', 'Cable 450/750 V', 'Cable 1,5 mm² gris o negro (retornos de interruptores)', redondea(retornos * M_PUNTO * MERMA_CABLE, 5), 'm');
    // derivación individual
    if (d.di && d.di.s) {
      var nc = d.suministro === 'tri' ? 5 : 3, ldi = Number(d.di.longitud) || 0, sdi = String(d.di.s).replace('.', ',');
      if (ldi) {
        add('diC', 'Derivación individual', nc + ' × ' + sdi + ' mm² ' + (d.di.material === 'al' ? 'Al' : 'Cu') + ' (fase' + (nc === 5 ? 's' : '') + ', neutro y protección)', redondea(ldi * 1.1, 1) * nc, 'm', 'ITC-BT-15');
        if (d.hiloMando) add('diM', 'Derivación individual', 'Hilo de mando 1,5 mm² rojo', redondea(ldi * 1.1, 1), 'm', 'ITC-BT-15 ap. 2 (no hace falta con contador con telegestión, ITC-BT-16)');
        var s2 = SEC_TUBO.filter(function (x) { return x >= 2 * d.di.s; })[0];
        var dt = s2 ? diametroTubo('empotrado', [{ n: nc, s: s2 }]).d : null;
        add('diT', 'Derivación individual', 'Tubo Ø' + Math.max(32, dt || 32) + ' mm para la derivación individual', redondea(ldi * 1.1, 1), 'm', 'Ø ≥ 32 mm y sitio para ampliar un 100 % la sección (ITC-BT-15 ap. 2)');
      }
    }
    // cuadro
    var ncirc = (d.circuitos || []).length, grupos = d.grupos || [];
    var nmod = 2 + (d.sobretensiones ? 2 : 0) + grupos.length * 2 + ncirc * (d.suministro === 'tri' ? 2 : 1);
    var caja = CAJAS_CUADRO.filter(function (m) { return m >= nmod * 1.2; })[0] || CAJAS_CUADRO[CAJAS_CUADRO.length - 1];
    add('cuadro', 'Cuadro', 'Caja de cuadro empotrable de ' + caja + ' módulos (' + nmod + ' ocupados + reserva)', 1, 'ud');
    if (d.iga) add('iga', 'Cuadro', 'Interruptor general automático ' + d.iga + ' A ' + (d.suministro === 'tri' ? '4P' : '2P') + ', poder de corte ≥ 4.500 A', 1, 'ud', 'ITC-BT-17 ap. 1.3');
    if (d.sobretensiones) add('sobret', 'Cuadro', 'Protector contra sobretensiones transitorias y permanentes', 1, 'ud', 'ITC-BT-23');
    var normales = grupos.filter(function (g) { return !g.exclusivo; }).length, excl = grupos.length - normales;
    add('dif', 'Cuadro', 'Interruptor diferencial ' + (d.difCalibre || 40) + ' A 30 mA ' + (d.suministro === 'tri' ? '4P' : '2P'), normales, 'ud', 'ITC-BT-25 ap. 2.3.2');
    add('difVE', 'Cuadro', 'Interruptor diferencial 30 mA clase A para la recarga del vehículo', excl, 'ud', 'ITC-BT-52');
    var pias = {};
    (d.circuitos || []).forEach(function (c) { if (c.pia) pias[c.pia] = (pias[c.pia] || 0) + 1; });
    Object.keys(pias).map(Number).sort(function (a, b) { return a - b; }).forEach(function (a) { add('pia' + a, 'Cuadro', 'Interruptor automático ' + (d.suministro === 'tri' ? '' : '1P+N ') + a + ' A', pias[a], 'ud', 'ITC-BT-25, Tabla 1'); });
    add('peines', 'Cuadro', 'Peine de conexión y bornas de tierra y neutro', 1, 'juego');
    // mecanismos
    Object.keys(mecs).sort().forEach(function (m) { add('mec:' + m, 'Mecanismos', m, mecs[m], 'ud'); });
    add('portal', 'Mecanismos', 'Portalámparas o regleta para punto de luz', puntosLuz, 'ud');
    add('marcos', 'Mecanismos', 'Marcos (contar según la serie elegida)', cajasMec, 'ud', 'Uno por mecanismo si van sueltos');
    add('bornas', 'Pequeño material', 'Bornas de conexión rápida', cajasReg * 4 + puntosLuz, 'ud', 'Aproximado');
    return { lineas: L, nmod: nmod, caja: caja, metrosTubo: Object.keys(tubos).reduce(function (a, t) { return a + redondea(tubos[t], 5); }, 0),
      metrosCable: L.filter(function (l) { return l.grupo === 'Cable 450/750 V'; }).reduce(function (a, l) { return a + l.n; }, 0) };
  }

  // ------------------------------------------------------------ seguridad (RD 614/2001)
  var REGLAS = [
    { n: 1, titulo: 'Desconectar', texto: 'Aislar la parte donde se trabaja de todas las fuentes de alimentación. Descargar condensadores si los hay.' },
    { n: 2, titulo: 'Prevenir cualquier posible realimentación', texto: 'Bloquear el mecanismo de corte (candado o pinza) y poner la señal de «Prohibido maniobrar».' },
    { n: 3, titulo: 'Verificar la ausencia de tensión', texto: 'En todos los conductores activos, en la zona de trabajo o lo más cerca posible. Comprobar el detector antes y después.' },
    { n: 4, titulo: 'Poner a tierra y en cortocircuito', texto: 'En baja tensión, cuando la instalación pueda ponerse en tensión por inducción u otras razones (por ejemplo, un grupo o placas solares).' },
    { n: 5, titulo: 'Proteger los elementos próximos en tensión y señalizar la zona de trabajo', texto: 'Pantallas o capuchones aislantes en lo que siga con tensión (CGP, contadores) y zona delimitada.' }
  ];
  var REPOSICION = ['Retirar protecciones y señales de la zona de trabajo', 'Retirar la puesta a tierra y en cortocircuito, si se puso', 'Desbloquear y quitar la señal de los dispositivos de corte', 'Cerrar los circuitos para dar tensión'];
  var EPIS = {
    guantes: 'Guantes aislantes (clase adecuada a la tensión)', gafas: 'Gafas o pantalla facial', calzado: 'Calzado de seguridad', casco: 'Casco',
    oidos: 'Protección auditiva', mascarilla: 'Mascarilla FFP2 o FFP3', herramienta: 'Herramienta aislada de 1.000 V', detector: 'Detector de tensión comprobado',
    guantesMec: 'Guantes contra cortes', arnes: 'Arnés y punto de anclaje', banqueta: 'Alfombra o banqueta aislante'
  };
  var RIESGOS = [
    { clave: 'contacto', riesgo: 'Contacto eléctrico directo o indirecto', medidas: 'Trabajar sin tensión con las cinco reglas; cuadro provisional con diferencial de 30 mA probado.', epis: ['guantes', 'herramienta', 'detector'] },
    { clave: 'proximidad', riesgo: 'Trabajo cerca de partes en tensión (CGP, contadores, acometida)', medidas: 'Pantallas o capuchones aislantes; solo trabajadores autorizados; zona delimitada.', epis: ['guantes', 'gafas', 'banqueta', 'herramienta'] },
    { clave: 'arco', riesgo: 'Arco eléctrico al maniobrar el cuadro', medidas: 'Maniobrar sin carga; no abrir fusibles con carga; ropa que no arda.', epis: ['gafas', 'guantes'] },
    { clave: 'caidaAltura', riesgo: 'Caída a distinto nivel (escalera, andamio)', medidas: 'Escalera en buen estado, apoyada y con zapatas; no trabajar desde los últimos peldaños.', epis: ['calzado', 'arnes'] },
    { clave: 'caidaMismo', riesgo: 'Caída al mismo nivel', medidas: 'Zona ordenada; cables y escombro recogidos; buena iluminación.', epis: ['calzado'] },
    { clave: 'rozas', riesgo: 'Proyección de partículas al hacer rozas', medidas: 'Rozadora con aspiración; nadie delante del disco.', epis: ['gafas', 'guantesMec'] },
    { clave: 'polvo', riesgo: 'Polvo (sílice) al cortar ladrillo u hormigón', medidas: 'Aspiración en la herramienta, humedecer y ventilar.', epis: ['mascarilla'] },
    { clave: 'ruido', riesgo: 'Ruido de rozadora y taladro', medidas: 'Turnos cortos; herramienta en buen estado.', epis: ['oidos'] },
    { clave: 'cortes', riesgo: 'Golpes y cortes con herramientas', medidas: 'Herramienta adecuada y afilada; cúter con hoja retráctil.', epis: ['guantesMec'] },
    { clave: 'cargas', riesgo: 'Sobreesfuerzos (bobinas, escaleras, material)', medidas: 'Cargas entre dos; carro para las bobinas.', epis: [] },
    { clave: 'objetos', riesgo: 'Caída de objetos (techos, falsos techos)', medidas: 'Zona despejada debajo; herramientas atadas en altura.', epis: ['casco'] },
    { clave: 'otros', riesgo: 'Otros oficios en la obra a la vez', medidas: 'Coordinarse con el responsable de la obra; avisar antes de cortar la corriente.', epis: [] }
  ];
  /** Revisa un parte del día: reglas marcadas, EPI que piden los riesgos marcados y los que faltan. */
  function revisarParte(p) {
    p = p || {};
    var reglas = p.reglas || {}, riesgos = p.riesgos || {}, epis = p.epis || {};
    var sinTension = p.sinTension !== false;
    var faltanReglas = sinTension ? REGLAS.filter(function (r) { return r.n !== 4 && !reglas[r.n]; }).map(function (r) { return r.n; }) : [];
    var pedidos = {};
    RIESGOS.forEach(function (r) { if (riesgos[r.clave]) r.epis.forEach(function (e) { pedidos[e] = 1; }); });
    if (sinTension) { pedidos.detector = 1; }
    var faltanEpis = Object.keys(pedidos).filter(function (e) { return !epis[e]; });
    var nRiesgos = RIESGOS.filter(function (r) { return riesgos[r.clave]; }).length;
    return { faltanReglas: faltanReglas, episPedidos: Object.keys(pedidos), faltanEpis: faltanEpis, nRiesgos: nRiesgos,
      ok: !faltanReglas.length && !faltanEpis.length && nRiesgos > 0 };
  }

  // ------------------------------------------------------------ antes de tapar (fase 5)
  var CONTROL_TAPAR = [
    { clave: 'diametro', texto: 'Tubos del diámetro previsto, sin aplastar ni curvas cerradas', ref: 'ITC-BT-21, Tabla 5' },
    { clave: 'recubre', texto: 'Roza con fondo para 1 cm de recubrimiento (0,5 cm en los ángulos)', ref: 'ITC-BT-21 ap. 2.3' },
    { clave: 'trazado', texto: 'Trazado recto: horizontales a ≤ 50 cm de suelo o techo, verticales a ≤ 20 cm de las esquinas', ref: 'ITC-BT-21 ap. 2.3 (conveniente)' },
    { clave: 'separa', texto: '3 cm de separación con agua, gas y otras canalizaciones; nada pegado a conductos calientes', ref: 'ITC-BT-20 ap. 2.1.1' },
    { clave: 'cajas', texto: 'Cajas firmes, niveladas y enrasadas con el acabado', ref: '' },
    { clave: 'guia', texto: 'Guía pasada o tubos comprobados de caja a caja', ref: '' },
    { clave: 'foto', texto: 'Foto de toda la pared con metro de referencia (altura y distancia a esquina)', ref: '' }
  ];
  var CONTROL_TAPAR_BANO = { clave: 'volumen', texto: 'Ninguna caja ni tubo de otros circuitos en los volúmenes 0, 1 y 2 del baño', ref: 'ITC-BT-27 ap. 2' };
  function controlTapar(esBano) { return esBano ? CONTROL_TAPAR.concat([CONTROL_TAPAR_BANO]) : CONTROL_TAPAR.slice(); }
  /** paredes = [{esBano, checks, fotos, lista}] → cuántas están listas para tapar. Una pared está lista con todo marcado y al menos una foto. */
  function estadoTapar(paredes) {
    var r = { total: 0, listas: 0, sinFotos: 0, pendientes: [] };
    (paredes || []).forEach(function (p, i) {
      r.total++;
      var ctl = controlTapar(p.esBano), ch = p.checks || {};
      var faltan = ctl.filter(function (c) { return !ch[c.clave]; }).map(function (c) { return c.clave; });
      var fotos = (p.fotos || []).length;
      if (!fotos) r.sinFotos++;
      if (!faltan.length && fotos) r.listas++; else r.pendientes.push({ i: i, faltan: faltan, fotos: fotos });
    });
    r.todo = r.total > 0 && r.listas === r.total;
    return r;
  }

  // ============================================================ TANDA 3 · cuadro y baño (fases 7 y 8)

  // ------------------------------------------------------------ cuadro: montaje en filas, rótulos y poder de corte
  var COL_DIF = ['#E0457B', '#2F7DE1', '#F08A24', '#23A566', '#8A5CD6', '#0FA3B1'];
  /**
   * Dispositivos del cuadro en orden de montaje y repartidos en filas de «porFila» módulos.
   * Cada diferencial va seguido de sus automáticos; un grupo no se parte entre filas si cabe entero en una.
   */
  function montajeCuadro(d) {
    var tri = d.suministro === 'tri', porFila = Number(d.porFila) || 12, piezas = [];
    piezas.push([{ clave: 'iga', tipo: 'iga', texto: 'IGA ' + d.iga + ' A', sub: 'General', mod: tri ? 4 : 2, color: '#1F5C99' }]);
    if (d.sobretensiones) piezas[0].push({ clave: 'sob', tipo: 'sob', texto: 'Sobretens.', sub: 'Protector', mod: tri ? 4 : 2, color: '#B7791F' });
    (d.grupos || []).forEach(function (g, i) {
      var col = COL_DIF[i % COL_DIF.length];
      var grupo = [{ clave: 'id' + (i + 1), tipo: 'dif', texto: 'ID' + (i + 1) + ' ' + (g.exclusivo ? '30 mA A' : '30 mA'), sub: (d.difCalibre || 40) + ' A', mod: tri && !g.exclusivo ? 4 : 2, color: col }];
      g.circuitos.forEach(function (c) { grupo.push({ clave: c.id, tipo: 'pia', texto: c.id + ' ' + (c.pia ? c.pia + ' A' : ''), sub: c.nombre, mod: tri ? 1 : 1, color: col, circuito: c }); });
      piezas.push(grupo);
    });
    var filas = [[]], usados = 0;
    piezas.forEach(function (grupo) {
      var m = grupo.reduce(function (a, p) { return a + p.mod; }, 0);
      if (usados && usados + m > porFila && m <= porFila) { filas.push([]); usados = 0; }
      grupo.forEach(function (p) {
        if (usados + p.mod > porFila) { filas.push([]); usados = 0; }
        filas[filas.length - 1].push(p); usados += p.mod;
      });
    });
    var ocupados = piezas.reduce(function (a, g) { return a + g.reduce(function (b, p) { return b + p.mod; }, 0); }, 0);
    return { filas: filas, ocupados: ocupados, porFila: porFila, nFilas: filas.length, total: filas.length * porFila, reserva: filas.length * porFila - ocupados };
  }
  /**
   * Cortocircuito orientativo en el cuadro: la de origen (dato de la distribuidora, en kA) reducida por la resistencia
   * a 20 °C de la ida y vuelta de la derivación individual. Solo resistencia del cable, del lado de la seguridad.
   */
  function iccCuadro(d) {
    var icc0 = Number(d.iccOrigen) || 0, L = Number(d.longitud) || 0, S = Number(d.s) || 0;
    if (!icc0) return null;
    var g20 = d.material === 'al' ? 35 : 56, U0 = 230;
    var R = L && S ? 2 * L / (g20 * S) : 0;
    var icc = U0 / (U0 / (icc0 * 1000) + R) / 1000;
    return { icc: r2(icc), R: Math.round(R * 10000) / 10000 };
  }
  function comprobarPoderCorte(icc, pcIga, pcPia) {
    var r = { igaMin: Math.max(4.5, icc || 0), ref: 'ITC-BT-17 ap. 1.3' };
    r.okIga = Number(pcIga) >= r.igaMin - 1e-9;
    r.okPia = icc == null ? null : Number(pcPia) >= icc - 1e-9;
    return r;
  }

  // ------------------------------------------------------------ baño: volúmenes (ITC-BT-27)
  /**
   * Volumen de un punto del baño. b = { tipo: 'banera'|'plato'|'sinPlatoMovil'|'sinPlatoFijo', d: distancia horizontal (m) al borde
   * de la bañera o plato (o a la toma de agua o al rociador si es ducha sin plato), h: altura sobre el suelo (m), techo (m), dentro: dentro de la bañera o plato }.
   * Distancias por el camino más corto sin atravesar paredes fijas (las mamparas y los falsos techos no cuentan).
   */
  function volumenBano(b) {
    var d = Number(b.d), h = Number(b.h), techo = Number(b.techo) || 2.5;
    if (b.d === '' || b.d == null || isNaN(d) || b.h === '' || b.h == null || isNaN(h)) return null;
    var sinPlato = b.tipo === 'sinPlatoMovil' || b.tipo === 'sinPlatoFijo';
    var R1 = b.tipo === 'sinPlatoMovil' ? 1.2 : b.tipo === 'sinPlatoFijo' ? 0.6 : 0;
    var e = sinPlato ? d - R1 : (b.dentro ? -1 : d);
    var tope = Math.min(techo, 3);
    if (e < 0) {
      if (sinPlato && h <= 0.05) return { vol: 0, e: e };
      if (!sinPlato && b.dentro && h <= (Number(b.borde) || 0.5)) return { vol: 0, e: e };
      if (h <= 2.25) return { vol: 1, e: e };
      return h <= tope ? { vol: 2, e: e, alto: true } : { vol: null, e: e };
    }
    if (e < 0.6) { if (h <= 2.25) return { vol: 2, e: e }; return h <= tope ? { vol: 3, e: e, alto: true } : { vol: null, e: e }; }
    if (e < 3.0) { if (h <= 2.25) return { vol: 3, e: e }; return h <= tope ? { vol: 3, e: e, alto: true, interpretado: true } : { vol: null, e: e }; }
    return { vol: null, e: e };
  }
  var REQ_VOLUMEN = {
    0: { ip: 'IPX7', cableado: 'Solo el necesario para los aparatos fijos de este volumen', mecanismos: 'No permitidos', aparatos: 'Solo aparatos hechos para el volumen 0' },
    1: { ip: 'IPX4 (IPX2 por encima del difusor fijo más alto)', cableado: 'Solo el necesario para los aparatos fijos de los volúmenes 0 y 1', mecanismos: 'No permitidos, salvo interruptores de circuitos MBTS a 12 V ca o 30 V cc con la fuente fuera de los volúmenes 0, 1 y 2',
      aparatos: 'MBTS ≤ 12 V ca o 30 V cc; calentadores de agua, bombas de ducha y equipos de hidromasaje con diferencial ≤ 30 mA' },
    2: { ip: 'IPX4 (IPX2 por encima del difusor fijo más alto)', cableado: 'Solo el necesario para los aparatos fijos de los volúmenes 0, 1 y 2 y la parte del volumen 3 bajo la bañera o ducha',
      mecanismos: 'No permitidos, salvo interruptores o bases de circuitos MBTS con la fuente fuera de los volúmenes 0, 1 y 2, y bloques para afeitadoras (UNE-EN 60742 o 61558-2-5)',
      aparatos: 'Los del volumen 1, y luminarias, ventiladores y calefactores con diferencial ≤ 30 mA' },
    3: { ip: 'Sin exigencia en viviendas (IPX5 en baños comunes con chorros de limpieza)', cableado: 'Solo el necesario para los aparatos fijos de los volúmenes 0 a 3',
      mecanismos: 'Bases e interruptores permitidos con transformador de aislamiento, MBTS o diferencial ≤ 30 mA', aparatos: 'Permitidos con transformador de aislamiento, MBTS o diferencial ≤ 30 mA' }
  };
  var CLASES_BANO = [['base', 'Base de enchufe'], ['interruptor', 'Interruptor'], ['luminaria', 'Luminaria'], ['calentador', 'Termo o calentador de agua'], ['ventilador', 'Extractor, ventilador o calefactor'], ['afeitadora', 'Bloque para afeitadora']];
  /** ¿Se puede poner esa clase de aparato en ese volumen? ok: true, false o 'cond' (con condición). */
  function permitidoBano(clase, vol) {
    if (vol == null) return { ok: true, texto: 'Fuera de los volúmenes: reglas generales' };
    var T = {
      base: [false, false, false, 'cond'], interruptor: [false, false, false, 'cond'], luminaria: [false, false, 'cond', 'cond'],
      calentador: [false, 'cond', 'cond', 'cond'], ventilador: [false, false, 'cond', 'cond'], afeitadora: [false, false, 'cond', 'cond']
    }[clase] || [false, false, false, 'cond'];
    var ok = T[vol];
    var cond = { base: 'con diferencial ≤ 30 mA (el C5 lo lleva), MBTS o transformador de aislamiento', interruptor: 'con diferencial ≤ 30 mA, MBTS o transformador de aislamiento',
      luminaria: 'con diferencial ≤ 30 mA' + (vol === 2 ? ' e IPX4' : ''), calentador: 'con diferencial ≤ 30 mA' + (vol < 3 ? ' e IPX4' : ''), ventilador: 'con diferencial ≤ 30 mA' + (vol === 2 ? ' e IPX4' : ''),
      afeitadora: 'que cumpla la UNE-EN 60742 o la UNE-EN 61558-2-5' }[clase];
    var no = vol === 1 && (clase === 'luminaria' || clase === 'ventilador') ? 'Solo a MBTS de 12 V ca o 30 V cc' : vol >= 1 && (clase === 'base' || clase === 'interruptor') ? 'No, salvo MBTS con la fuente fuera de los volúmenes 0, 1 y 2' : 'No permitido';
    return { ok: ok, texto: ok === 'cond' ? 'Sí, ' + cond : no };
  }
  var EQUIPOTENCIAL = ['Tuberías metálicas de agua, gas y desagües', 'Tuberías metálicas de calefacción y aire acondicionado', 'Partes metálicas accesibles de la estructura', 'Bañera o plato metálicos (salvo aislados ≥ 100 kΩ)', 'Partes conductoras de aparatos de clase I y tomas de corriente de los volúmenes 1, 2 y 3'];

  // ============================================================ TANDA 4 · verificar y entregar (fases 9 y 10)

  // ------------------------------------------------------------ equipos de medida y su calibración
  // Equipos mínimos de la categoría básica (ITC-BT-03, apéndice I, ap. 2.1.2).
  var EQUIPOS_MINIMOS = ['Telurómetro', 'Medidor de aislamiento', 'Multímetro o tenaza', 'Medidor de corrientes de fuga (resolución ≤ 1 mA)', 'Detector de tensión',
    'Analizador registrador de potencia y energía trifásico', 'Verificador de diferenciales (característica intensidad-tiempo)', 'Verificador de continuidad de conductores',
    'Medidor de impedancia de bucle (resolución ≤ 0,1 Ω)', 'Luxómetro para alumbrado de emergencia'];
  function sumarMeses(isoFecha, meses) {
    var d = deIso(isoFecha); if (!d) return null;
    var dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + Number(meses));
    var ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(dia, ult));
    return iso(d);
  }
  /** Estado de calibración: vigente, pronto (≤ 30 días), caducado o sin fecha. La periodicidad la fija el fabricante o la propia empresa. */
  function estadoEquipo(eq, hoyIso) {
    if (!eq || !eq.ultima) return { estado: 'sin', texto: 'Sin fecha de calibración', proxima: null, dias: null };
    var prox = sumarMeses(eq.ultima, Number(eq.meses) || 12);
    var dias = Math.round((deIso(prox) - deIso(hoyIso)) / 864e5);
    var estado = dias < 0 ? 'caducado' : dias <= 30 ? 'pronto' : 'vigente';
    return { estado: estado, proxima: prox, dias: dias, texto: estado === 'caducado' ? 'Caducada hace ' + (-dias) + ' días' : estado === 'pronto' ? 'Caduca en ' + dias + ' días' : 'Vigente' };
  }

  // ------------------------------------------------------------ consulta rápida del REBT
  var ITC = [
    [1, 'Terminología'], [2, 'Normas de referencia'], [3, 'Empresas instaladoras en baja tensión'], [4, 'Documentación y puesta en servicio de las instalaciones'], [5, 'Verificaciones e inspecciones'],
    [6, 'Redes aéreas para distribución'], [7, 'Redes subterráneas para distribución'], [8, 'Sistemas de conexión del neutro y de las masas en redes de distribución'], [9, 'Instalaciones de alumbrado exterior'],
    [10, 'Previsión de cargas para suministros en baja tensión'], [11, 'Redes de distribución. Acometidas'], [12, 'Instalaciones de enlace. Esquemas'], [13, 'Instalaciones de enlace. Cajas generales de protección'],
    [14, 'Instalaciones de enlace. Línea general de alimentación'], [15, 'Instalaciones de enlace. Derivaciones individuales'], [16, 'Instalaciones de enlace. Contadores: ubicación y sistemas de instalación'],
    [17, 'Instalaciones de enlace. Dispositivos generales e individuales de mando y protección. Interruptor de control de potencia'], [18, 'Instalaciones de puesta a tierra'],
    [19, 'Instalaciones interiores o receptoras. Prescripciones generales'], [20, 'Instalaciones interiores o receptoras. Sistemas de instalación'], [21, 'Instalaciones interiores o receptoras. Tubos y canales protectoras'],
    [22, 'Instalaciones interiores o receptoras. Protección contra sobreintensidades'], [23, 'Instalaciones interiores o receptoras. Protección contra sobretensiones'], [24, 'Instalaciones interiores o receptoras. Protección contra los contactos directos e indirectos'],
    [25, 'Instalaciones interiores en viviendas. Número de circuitos y características'], [26, 'Instalaciones interiores en viviendas. Prescripciones generales de instalación'], [27, 'Instalaciones interiores en viviendas. Locales que contienen una bañera o ducha'],
    [28, 'Instalaciones en locales de pública concurrencia'], [29, 'Locales con riesgo de incendio o explosión'], [30, 'Instalaciones en locales de características especiales'], [31, 'Piscinas y fuentes'],
    [32, 'Máquinas de elevación y transporte'], [33, 'Instalaciones provisionales y temporales de obras'], [34, 'Ferias y stands'], [35, 'Establecimientos agrícolas y hortícolas'], [36, 'Instalaciones a muy baja tensión'],
    [37, 'Instalaciones a tensiones especiales'], [38, 'Quirófanos y salas de intervención'], [39, 'Cercas eléctricas para ganado'], [40, 'Instalaciones generadoras de baja tensión'], [41, 'Caravanas y parques de caravanas'],
    [42, 'Puertos y marinas para barcos de recreo'], [43, 'Instalación de receptores. Prescripciones generales'], [44, 'Receptores para alumbrado'], [45, 'Aparatos de caldeo'], [46, 'Cables y folios radiantes en viviendas'],
    [47, 'Motores'], [48, 'Transformadores y autotransformadores. Reactancias y rectificadores. Condensadores'], [49, 'Instalaciones eléctricas en muebles'], [50, 'Locales que contienen radiadores para saunas'],
    [51, 'Sistemas de automatización, gestión técnica de la energía y seguridad para viviendas y edificios'], [52, 'Infraestructura para la recarga de vehículos eléctricos']
  ];
  // Datos que usa esta aplicación, comprobados en el BOE (ver FUENTES.md).
  var DATOS_ITC = [
    [3, 'Equipos mínimos de la empresa instaladora (telurómetro, aislamiento, diferenciales, continuidad, bucle, fugas, detector, analizador, luxómetro)', 'apéndice I, ap. 2.1.2'],
    [4, 'Memoria Técnica de Diseño: contenido', 'ap. 2.2'], [4, 'Proyecto: vivienda unifamiliar de más de 50 kW; edificios de viviendas de más de 100 kW por CGP', 'ap. 3.1'],
    [10, 'Electrificación básica 5.750 W y elevada 9.200 W; cuándo es elevada', 'ap. 2'], [10, 'Simultaneidad de viviendas en un edificio', 'Tabla 1'],
    [14, 'Caída de tensión en la LGA: 0,5 % o 1 %; mínimo 10 mm² Cu o 16 mm² Al', 'ap. 3'],
    [15, 'Derivación individual: caída 0,5 / 1 / 1,5 %; mínimo 6 mm²; hilo de mando 1,5 mm² rojo', 'ap. 3'], [15, 'Tubo de la derivación individual: Ø ≥ 32 mm y sitio para ampliar la sección un 100 %', 'ap. 2'],
    [16, 'Sin hilo de mando con contadores con telegestión', ''],
    [17, 'Cuadro: dispositivos entre 1,4 y 2 m en viviendas; envolvente IP30 e IK07', 'ap. 1.1 y 1.2'], [17, 'IGA con poder de corte de 4.500 A como mínimo; el resto, según la Icc del punto', 'ap. 1.3'],
    [19, 'Caída de tensión: 3 % en viviendas; 3 % alumbrado y 5 % otros usos', 'ap. 2.2.2'], [19, 'Colores: azul claro neutro, verde-amarillo protección, marrón o negro fase (gris la tercera)', 'ap. 2.2.4'],
    [19, 'Aislamiento: 250 V / 0,25 MΩ; 500 V / 0,5 MΩ; 1.000 V / 1 MΩ', 'ap. 2.9, Tabla 3'], [19, 'Intensidades admisibles de los cables', 'Tabla 1'],
    [20, 'Separación de 3 cm con canalizaciones no eléctricas', 'ap. 2.1.1'],
    [21, 'Diámetro de tubos: superficie (Tabla 2), empotrados (Tabla 5), al aire (Tabla 7), enterrados (Tabla 9)', 'ap. 1.2'], [21, 'Roza con 1 cm de recubrimiento (0,5 cm en ángulos); recorridos a 50 cm del suelo o techo y 20 cm de esquinas', 'ap. 2.3'],
    [22, 'IB ≤ In ≤ Iz e I2 ≤ 1,45·Iz', 'Guía BT-22'], [23, 'Protector contra sobretensiones', ''],
    [24, 'Tierra: RA·Ia ≤ 50 V (24 V en local conductor)', 'ap. 4.1.2'],
    [25, 'Circuitos C1 a C13: calibres, secciones y tubos', 'Tabla 1'], [25, 'Puntos mínimos por estancia', 'Tabla 2'], [25, 'Un diferencial por cada cinco circuitos', 'ap. 2.3.2'],
    [26, 'Placa del instalador en el cuadro: nombre, fecha e IGA', 'ap. 5'], [26, 'Tierra práctica 37 Ω (15 Ω con pararrayos)', 'Guía BT-26'],
    [27, 'Volúmenes del baño: 2,25 m; volumen 2 a 0,6 m; volumen 3 a 2,4 m más', 'ap. 2.1'], [27, 'IP y aparatos permitidos por volumen', 'ap. 2.3, Tabla 1'], [27, 'Conexión equipotencial suplementaria', 'ap. 2.2'],
    [52, 'Recarga de vehículo: diferencial de clase A', '']
  ];
  function sinTildes(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  /** Busca por número («27», «itc-bt-27»), por palabras del título o por los datos clave. */
  function buscarITC(q) {
    var t = sinTildes(q).trim(), num = (t.match(/(\d{1,2})/) || [])[1];
    var palabras = t.replace(/itc|bt|-/g, ' ').split(/\s+/).filter(function (w) { return w && !/^\d+$/.test(w); });
    return ITC.map(function (x) {
      var datos = DATOS_ITC.filter(function (d) { return d[0] === x[0]; });
      var texto = sinTildes(x[1] + ' ' + datos.map(function (d) { return d[1]; }).join(' '));
      var porNum = num && Number(num) === x[0];
      var porTexto = palabras.length && palabras.every(function (w) { return texto.indexOf(w) >= 0; });
      return (porNum || porTexto || !t) ? { n: x[0], titulo: x[1], datos: datos, exacto: !!porNum } : null;
    }).filter(Boolean).sort(function (a, b) { return t ? (b.exacto - a.exacto) || (b.datos.length - a.datos.length) || (a.n - b.n) : a.n - b.n; });
  }

  // ------------------------------------------------------------ entrega
  var DOCS_ENTREGA = ['Certificado de Instalación Eléctrica (CIE) registrado', 'Memoria Técnica de Diseño', 'Esquema unifilar', 'Manual de la instalación', 'Registro de fotos antes de tapar', 'Garantía', 'Llaves del cuadro o de registros, si las hay'];
  /** Resumen del estado de la obra para la entrega. */
  function listoParaEntregar(d) {
    var faltan = [];
    if (!d.verif) faltan.push('Guardar en la obra la hoja de verificaciones');
    else { if (d.verif.malos && d.verif.malos.length) faltan.push('Verificaciones sin cumplir: ' + d.verif.malos.join(', ')); if (d.verif.pend) faltan.push('Faltan ' + d.verif.pend + ' medidas'); }
    if (d.equiposCaducados) faltan.push('Hay equipos de medida con la calibración caducada');
    if (d.fasesSinHacer && d.fasesSinHacer.length) faltan.push('Fases sin terminar: ' + d.fasesSinHacer.join(', '));
    return { ok: !faltan.length, faltan: faltan };
  }

  return {
    FASES: FASES, ESTADOS: ESTADOS, HORAS_JORNADA: HORAS_JORNADA, LONG_DEF: LONG_DEF,
    iso: iso, deIso: deIso, leerFestivos: leerFestivos, planificar: planificar, repartirJornadas: repartirJornadas, horasDiario: horasDiario,
    comprobarDI: comprobarDI, comprobarTierra: comprobarTierra, escalonDe: escalonDe, documentacion: documentacion,
    repartoDiferenciales: repartoDiferenciales, unifilarSVG: unifilarSVG,
    alturaHabitual: alturaHabitual, comprobarReplanteo: comprobarReplanteo, replanteoInicial: replanteoInicial, calculosCircuitos: calculosCircuitos,
    TUBOS: TUBOS, SEC_TUBO: SEC_TUBO, diametroTubo: diametroTubo, pedidoMaterial: pedidoMaterial,
    REGLAS: REGLAS, REPOSICION: REPOSICION, EPIS: EPIS, RIESGOS: RIESGOS, revisarParte: revisarParte,
    CONTROL_TAPAR: CONTROL_TAPAR, controlTapar: controlTapar, estadoTapar: estadoTapar,
    montajeCuadro: montajeCuadro, iccCuadro: iccCuadro, comprobarPoderCorte: comprobarPoderCorte,
    volumenBano: volumenBano, REQ_VOLUMEN: REQ_VOLUMEN, CLASES_BANO: CLASES_BANO, permitidoBano: permitidoBano, EQUIPOTENCIAL: EQUIPOTENCIAL,
    EQUIPOS_MINIMOS: EQUIPOS_MINIMOS, sumarMeses: sumarMeses, estadoEquipo: estadoEquipo, ITC: ITC, DATOS_ITC: DATOS_ITC, buscarITC: buscarITC,
    DOCS_ENTREGA: DOCS_ENTREGA, listoParaEntregar: listoParaEntregar
  };
});
