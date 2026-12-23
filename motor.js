/* Caja de herramientas del instalador · motor de cálculo
 * Tablas y criterios del REBT (RD 842/2002) y de las Guías Técnicas de Aplicación del Ministerio.
 * Cada dato lleva su referencia. Lo que no se ha podido confirmar con fuente oficial va marcado
 * con «sinConfirmar» (ver FUENTES.md).
 * Funciona en el navegador (window.Motor) y en Node (require('./motor.js')) para las pruebas.
 */
(function (raiz) {
  'use strict';
  var _ = null;

  // ---------------------------------------------------------------- secciones normalizadas
  var SECCIONES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];

  // ---------------------------------------------------------------- intensidades admisibles
  // ITC-BT-19, Tabla 1 (BOE): intensidades admisibles (A) al aire 40 °C, cobre. Columnas 1 a 11.
  var BOE_COL = {
    1: [11, 15, 20, 25, 34, 45, 59, _, _, _, _, _, _, _, _, _],
    2: [11.5, 16, 21, 27, 37, 49, 64, 77, 94, _, _, _, _, _, _, _],
    3: [13, 17.5, 23, 30, 40, 54, 70, 86, 103, _, _, _, _, _, _, _],
    4: [13.5, 18.5, 24, 32, 44, 59, 77, 96, 117, 149, 180, 208, 236, 268, 315, 360],
    5: [15, 21, 27, 36, 50, 66, 84, 104, 125, 160, 194, 225, 260, 297, 350, 404],
    6: [16, 22, 30, 37, 52, 70, 88, 110, 133, 171, 207, 240, 278, 317, 374, 423],
    7: [_, _, _, _, _, _, 96, 119, 145, 188, 230, 267, 310, 354, 419, 484],
    8: [18, 25, 34, 44, 60, 80, 106, 131, 159, 202, 245, 284, 338, 386, 455, 524],
    9: [21, 29, 38, 49, 68, 91, 116, 144, 175, 224, 271, 314, 363, 415, 490, 565],
    10: [24, 33, 45, 57, 76, 105, 123, 154, 188, 244, 296, 348, 404, 464, 552, 640],
    11: [_, _, _, _, _, _, 166, 206, 250, 321, 391, 455, 525, 601, 711, 821]
  };
  // Columna de la Tabla 1 según método, aislamiento y conductores cargados (3x trifásico, 2x monofásico).
  // En el BOE el método «A» es el A1 de la norma y el «B» es el B1.
  var BOE_MAPA = {
    A1: { pvc3: 2, pvc2: 3, xlpe3: 5, xlpe2: 6 },
    A2: { pvc3: 1, pvc2: 2, xlpe3: 4, xlpe2: 5 },
    B1: { pvc3: 4, pvc2: 5, xlpe3: 8, xlpe2: 9 },
    B2: { pvc3: 3, pvc2: 4, xlpe3: 6, xlpe2: 8 },
    C: { pvc3: 5, pvc2: 6, xlpe3: 8, xlpe2: 9 },
    E: { pvc3: 6, pvc2: 8, xlpe3: 9, xlpe2: 10 },
    F: { pvc3: 7, xlpe3: 10 },
    G: { pvc3: 9, xlpe3: 11 }
  };
  // Nota 1) de la Tabla 1: «A partir de 25 mm² de sección» (F con XLPE y G con PVC).
  var BOE_DESDE_25 = { 'F|xlpe3': true, 'G|pvc3': true };

  // Guía BT-19 (feb-09, rev. 2), Tabla A: UNE 20460-5-523:2004, Tabla A.52-1 bis, cobre, 40 °C. Columnas 2 a 13.
  var GUIA_COL = {
    2: [11, 15, 20, 25, 34, 45, 59, _, _, _, _, _, _, _, _, _],
    3: [11.5, 16, 21, 27, 37, 49, 64, 77, 94, _, _, _, _, _, _, _],
    4: [13, 17.5, 23, 30, 40, 54, 70, 86, 103, _, _, _, _, _, _, _],
    5: [13.5, 18.5, 24, 32, 44, 59, 77, 96, 117, 149, 180, 208, 236, 268, 315, 361],
    6: [15, 21, 27, 36, 50, 66, 84, 104, 125, 160, 194, 225, 260, 297, 350, 401],
    7: [16, 22, 30, 37, 52, 70, 88, 110, 133, 171, 207, 240, 278, 317, 374, 430],
    8: [16.5, 23, 31, 40, 54, 73, 95, 119, 145, 185, 224, 260, 299, 341, 401, 461],
    9: [19, 26, 34, 44, 60, 81, 103, 127, 155, 199, 241, 280, 322, 368, 435, 500],
    10: [20, 26.5, 36, 46, 65, 87, 110, 137, 167, 214, 259, 301, 343, 391, 468, 538],
    11: [21, 29, 38, 49, 68, 91, 116, 144, 175, 224, 271, 314, 363, 415, 490, 563],
    12: [24, 33, 45, 57, 76, 105, 123, 154, 188, 244, 296, 348, 404, 464, 552, 638],
    13: [_, _, _, _, _, _, 140, 174, 210, 269, 327, 380, 438, 500, 590, 678]
  };
  var GUIA_MAPA = {
    A1: { pvc3: 3, pvc2: 4, xlpe3: 6, xlpe2: 7 },
    A2: { pvc3: 2, pvc2: 3, xlpe3: 5, xlpe2: 6 },
    B1: { pvc3: 5, pvc2: 6, xlpe3: 8, xlpe2: 10 },
    B2: { pvc3: 4, pvc2: 5, xlpe3: 7, xlpe2: 8 },
    C: { pvc3: 6, pvc2: 8, xlpe3: 9, xlpe2: 11 },
    E: { pvc3: 7, pvc2: 9, xlpe3: 10, xlpe2: 12 },
    F: { pvc3: 8, pvc2: 10, xlpe3: 11, xlpe2: 13 }
  };

  // Guía BT-14 (sep-03, rev. 1), Tablas A y B: cables unipolares XLPE, 3 conductores cargados.
  // «En tubo»: método B, columna 8, 40 °C. «Enterrado bajo tubo»: ITC-BT-07 con factor 0,8, terreno a 25 °C.
  var BT14_CU_ENT = [_, _, _, _, 77, 100, 128, 152, 184, 224, 268, 304, 340, 384, 440, _];
  // Aluminio en tubo (método B): la guía da 372 A para 240 mm², valor que no encaja con la serie
  // (posible errata), así que se deja fuera: hasta 185 mm².
  var BT14_AL_B = [_, _, _, _, _, 65, 82, 102, 124, 158, 192, 223, 258, 294, _, _];
  var BT14_AL_ENT = [_, _, _, _, _, 78, 100, 120, 144, 186, 208, 236, 264, 300, 344, _];

  var METODOS = {
    A1: { nombre: 'A1 · Unipolares en tubo empotrado en pared aislante', boe: 'A' },
    A2: { nombre: 'A2 · Multiconductor en tubo empotrado en pared aislante', boe: 'A2' },
    B1: { nombre: 'B1 · Unipolares en tubo empotrado en obra o en superficie (y canaletas)', boe: 'B' },
    B2: { nombre: 'B2 · Multiconductor en tubo empotrado en obra o en superficie', boe: 'B2' },
    C: { nombre: 'C · Multiconductor directamente sobre la pared o bandeja no perforada', boe: 'C' },
    E: { nombre: 'E · Multiconductor al aire, a 0,3·D de la pared o en bandeja perforada', boe: 'E' },
    F: { nombre: 'F · Unipolares en contacto, a D de la pared o en bandeja perforada', boe: 'F' },
    G: { nombre: 'G · Unipolares separados (solo tabla del BOE)', boe: 'G' },
    ENT: { nombre: 'Enterrado bajo tubo (Guía BT-14, XLPE)', boe: '' }
  };

  var REF_BOE = 'ITC-BT-19, Tabla 1 (BOE)';
  var REF_GUIA = 'Guía BT-19, Tabla A (UNE 20460-5-523:2004)';

  function indiceSeccion(s) { return SECCIONES.indexOf(Number(s)); }

  /** Intensidad admisible de tabla, sin factores. o = {tabla, material, aislamiento, metodo, cargados, seccion} */
  function izTabla(o) {
    var i = indiceSeccion(o.seccion);
    if (i < 0) return { valor: null, motivo: 'Sección no normalizada' };
    var clave = o.aislamiento + (o.cargados === 2 ? '2' : '3');
    var notas = [];
    if (o.metodo === 'ENT') {
      if (o.aislamiento !== 'xlpe') return { valor: null, motivo: 'Enterrado: la guía solo da valores para XLPE' };
      var t = o.material === 'al' ? BT14_AL_ENT : BT14_CU_ENT;
      if (o.cargados === 2) notas.push('La guía da 3 conductores cargados; se usa ese valor en monofásico (del lado de la seguridad).');
      return { valor: t[i], ref: 'Guía BT-14, Tabla ' + (o.material === 'al' ? 'B' : 'A') + ' (enterrado bajo tubo, terreno a 25 °C)', notas: notas, enterrado: true, motivo: t[i] == null ? 'Sin valor para esta sección' : '' };
    }
    if (o.material === 'al') {
      if (o.metodo !== 'B1' || o.aislamiento !== 'xlpe') return { valor: null, motivo: 'Aluminio: solo hay dato oficial para unipolares XLPE en tubo (B1) o enterrados' };
      if (o.cargados === 2) notas.push('La guía da 3 conductores cargados; se usa ese valor en monofásico (del lado de la seguridad).');
      return { valor: BT14_AL_B[i], ref: 'Guía BT-14, Tabla B (aluminio, método B, columna 8)', notas: notas, motivo: BT14_AL_B[i] == null ? 'Sin valor oficial para esta sección' : '' };
    }
    if (o.tabla === 'guia') {
      var mg = GUIA_MAPA[o.metodo];
      var cg = mg && mg[clave];
      if (!cg) return { valor: null, motivo: 'Esta combinación no figura en la Tabla A de la guía' };
      var vg = GUIA_COL[cg][i];
      return { valor: vg, columna: cg, ref: REF_GUIA + ', columna ' + cg, notas: notas, motivo: vg == null ? 'Sin valor para esta sección' : '' };
    }
    var mb = BOE_MAPA[o.metodo];
    var cb = mb && mb[clave];
    if (!cb) return { valor: null, motivo: 'Esta combinación no figura en la Tabla 1 del BOE' };
    if (BOE_DESDE_25[o.metodo + '|' + clave] && Number(o.seccion) < 25) return { valor: null, motivo: 'Tabla 1, nota 1): solo a partir de 25 mm²' };
    var vb = BOE_COL[cb][i];
    return { valor: vb, columna: cb, ref: REF_BOE + ', columna ' + cb, notas: notas, motivo: vb == null ? 'Sin valor para esta sección' : '' };
  }

  // ---------------------------------------------------------------- factores de corrección
  var TMAX = { pvc: 70, xlpe: 90 }; // temperatura máxima del conductor (Guía Anexo 2, apartado 1)

  /** Factor por temperatura ambiente. Referencia 40 °C al aire y 25 °C enterrado (Guía BT-14 y Anexo 2).
   * Se calcula con la regla física de la norma: k = raíz((Tmáx − T) / (Tmáx − Tref)). SIN CONFIRMAR con tabla oficial. */
  function factorTemperatura(aislamiento, t, enterrado) {
    var tmax = TMAX[aislamiento], tref = enterrado ? 25 : 40;
    if (t == null || t === '' || isNaN(t)) return 1;
    if (t >= tmax) return 0;
    return Math.sqrt((tmax - t) / (tmax - tref));
  }

  // Guía BT-19, Tabla E (UNE 20460-5-523:2004, Tabla A.52-3): agrupamiento de circuitos.
  var AGRUP_N = [1, 2, 3, 4, 6, 9, 12, 16, 20];
  var AGRUP = {
    1: { nombre: 'Empotrados o embutidos', f: [1, 0.8, 0.7, 0.7, 0.55, 0.5, 0.45, 0.4, 0.4] },
    2: { nombre: 'Capa única sobre pared, suelo o superficie sin perforar', f: [1, 0.85, 0.8, 0.75, 0.7, 0.7] },
    3: { nombre: 'Capa única fijada bajo techo', f: [0.95, 0.8, 0.7, 0.7, 0.65, 0.6] },
    4: { nombre: 'Capa única en bandeja perforada', f: [1, 0.9, 0.8, 0.75, 0.75, 0.7] },
    5: { nombre: 'Capa única en bandeja de escalera o abrazaderas', f: [1, 0.85, 0.8, 0.8, 0.8, 0.8] }
  };
  /** Factor por agrupamiento. Si el número no está en la tabla se toma la columna siguiente (más desfavorable). */
  function factorAgrupamiento(disposicion, n) {
    n = Math.max(1, Math.round(Number(n) || 1));
    var fila = AGRUP[disposicion];
    if (!fila) return { valor: 1, nota: '' };
    var k = 0;
    while (k < AGRUP_N.length - 1 && AGRUP_N[k] < n) k++;
    var nota = '';
    if (AGRUP_N[k] !== n && n <= 20) nota = n + ' circuitos no figura en la tabla: se toma la columna de ' + AGRUP_N[k] + '.';
    if (n > 20) nota = 'Más de 20 circuitos: se toma la columna de 20.';
    if (k >= fila.f.length) { k = fila.f.length - 1; nota = 'Sin reducción adicional para más de 9 circuitos (Tabla E).'; }
    return { valor: fila.f[k], nota: nota };
  }

  // ---------------------------------------------------------------- caída de tensión
  // Guía Anexo 2 (feb-2026, rev. 2), Tabla 3: conductividad γ (m/Ω·mm²).
  var GAMMA = { cu: { 20: 56, 70: 48, 90: 44 }, al: { 20: 35, 70: 30, 90: 28 } };
  // Guía Anexo 2, Tabla 2: resistividad a 20 °C (Ω·mm²/m).
  var RHO20 = { cu: 0.018, al: 0.029 };

  var LINEAS = {
    viv: { nombre: 'Circuito interior de vivienda', pct: 3, ref: 'ITC-BT-19 ap. 2.2.2 e ITC-BT-25 ap. 3' },
    alum: { nombre: 'Otras instalaciones · alumbrado', pct: 3, ref: 'ITC-BT-19 ap. 2.2.2' },
    fuerza: { nombre: 'Otras instalaciones · demás usos', pct: 5, ref: 'ITC-BT-19 ap. 2.2.2' },
    trafoA: { nombre: 'Industria con transformador propio · alumbrado', pct: 4.5, ref: 'ITC-BT-19 ap. 2.2.2' },
    trafoF: { nombre: 'Industria con transformador propio · demás usos', pct: 6.5, ref: 'ITC-BT-19 ap. 2.2.2' },
    di15: { nombre: 'Derivación individual · un único usuario, sin LGA', pct: 1.5, ref: 'ITC-BT-15 ap. 3 b)', min: 6, refMin: 'ITC-BT-15 ap. 3 (mínimo 6 mm²)' },
    di1: { nombre: 'Derivación individual · contadores totalmente concentrados', pct: 1, ref: 'ITC-BT-15 ap. 3 b)', min: 6, refMin: 'ITC-BT-15 ap. 3 (mínimo 6 mm²)' },
    di05: { nombre: 'Derivación individual · contadores en más de un lugar', pct: 0.5, ref: 'ITC-BT-15 ap. 3 b)', min: 6, refMin: 'ITC-BT-15 ap. 3 (mínimo 6 mm²)' },
    lga05: { nombre: 'LGA · contadores totalmente centralizados', pct: 0.5, ref: 'ITC-BT-14 ap. 3', minCu: 10, minAl: 16, refMin: 'ITC-BT-14 ap. 3 (mínimo 10 mm² Cu o 16 mm² Al)' },
    lga1: { nombre: 'LGA · centralizaciones parciales', pct: 1, ref: 'ITC-BT-14 ap. 3', minCu: 10, minAl: 16, refMin: 'ITC-BT-14 ap. 3 (mínimo 10 mm² Cu o 16 mm² Al)' },
    libre: { nombre: 'Otro límite (lo escribo yo)', pct: null, ref: 'Límite indicado por el usuario' }
  };

  function potenciaDe(sistema, U, I, cos) { return (sistema === 'tri' ? Math.sqrt(3) : 1) * U * I * cos; }
  function intensidadDe(sistema, U, P, cos) { return P / ((sistema === 'tri' ? Math.sqrt(3) : 1) * U * cos); }

  /** Sección exacta por caída de tensión (Guía Anexo 2, fórmulas [15] y [16]). */
  function seccionPorCaida(sistema, P, L, gamma, e, U) {
    return (sistema === 'tri' ? 1 : 2) * P * L / (gamma * e * U);
  }
  /** Caída en % para una sección dada (mismas fórmulas despejadas). */
  function caidaPct(sistema, P, L, gamma, S, U) {
    var e = (sistema === 'tri' ? 1 : 2) * P * L / (gamma * S * U);
    return 100 * e / U;
  }

  /** Cálculo completo de sección.
   * e = {sistema, tension, material, aislamiento, metodo, tabla, tempAmb, agrupDisp, agrupN,
   *      modo:'potencia'|'intensidad', potencia, intensidad, cos, longitud, linea, pctLibre, circuitoViv} */
  function calcularSeccion(e) {
    var avisos = [];
    var sistema = e.sistema === 'tri' ? 'tri' : 'mono';
    var U = Number(e.tension) || (sistema === 'tri' ? 400 : 230);
    var cos = Math.min(1, Math.max(0.1, Number(e.cos) || 1));
    var cargados = sistema === 'tri' ? 3 : 2;
    var material = e.material === 'al' ? 'al' : 'cu';
    var aisl = e.aislamiento === 'xlpe' ? 'xlpe' : 'pvc';
    var L = Number(e.longitud) || 0;
    var Ib, P;
    if (e.modo === 'intensidad') { Ib = Number(e.intensidad) || 0; P = potenciaDe(sistema, U, Ib, cos); }
    else { P = Number(e.potencia) || 0; Ib = intensidadDe(sistema, U, P, cos); }

    var linea = LINEAS[e.linea] || LINEAS.viv;
    var pct = linea.pct == null ? Number(e.pctLibre) : linea.pct;
    if (!(pct > 0)) { pct = 3; avisos.push('Límite de caída no válido: se usa el 3 %.'); }
    var eV = pct / 100 * U;
    var tServ = TMAX[aisl];
    var gamma = GAMMA[material][tServ];

    var enterrado = e.metodo === 'ENT';
    var ft = factorTemperatura(aisl, e.tempAmb === '' || e.tempAmb == null ? (enterrado ? 25 : 40) : Number(e.tempAmb), enterrado);
    var fa = factorAgrupamiento(e.agrupDisp, e.agrupN);
    var fTotal = ft * fa.valor;

    // Sección mínima reglamentaria
    var sMin = material === 'al' ? 16 : 1.5, refMin = material === 'al' ? 'Primera sección con dato oficial de aluminio' : 'Sección normalizada más pequeña';
    if (linea.min) { sMin = Math.max(sMin, linea.min); refMin = linea.refMin; }
    if (linea.minCu && material === 'cu') { sMin = Math.max(sMin, linea.minCu); refMin = linea.refMin; }
    if (linea.minAl && material === 'al') { sMin = Math.max(sMin, linea.minAl); refMin = linea.refMin; }
    if (e.circuitoViv && CIRCUITOS[e.circuitoViv]) {
      var c = CIRCUITOS[e.circuitoViv];
      if (c.s > sMin) { sMin = c.s; refMin = 'ITC-BT-25, Tabla 1 (' + e.circuitoViv + ': ' + fmtNum(c.s) + ' mm²)'; }
    }

    var filas = [];
    var sInt = null, sCdt = null, izNotas = [], izRef = '';
    var sCdtCalc = L > 0 && P > 0 ? seccionPorCaida(sistema, P, L, gamma, eV, U) : 0;
    SECCIONES.forEach(function (s) {
      var t = izTabla({ tabla: e.tabla, material: material, aislamiento: aisl, metodo: e.metodo, cargados: cargados, seccion: s });
      var izc = t.valor == null ? null : t.valor * fTotal;
      if (t.ref) izRef = t.ref;
      if (t.notas && t.notas.length) izNotas = t.notas;
      var cdt = L > 0 && P > 0 ? caidaPct(sistema, P, L, gamma, s, U) : 0;
      filas.push({ seccion: s, izTabla: t.valor, iz: izc, cdt: cdt, motivo: t.motivo });
      if (sInt == null && izc != null && izc >= Ib) sInt = s;
      if (sCdt == null && s >= sCdtCalc - 1e-9 && (material === 'cu' || s >= 16)) sCdt = s;
    });
    if (sInt == null) avisos.push('Ninguna sección de la tabla aguanta ' + fmtNum(Ib, 1) + ' A con este método: cambia el método o reparte la carga.');
    if (sCdt == null) avisos.push('Por caída de tensión haría falta más de 300 mm²: acorta la línea o sube la tensión.');
    if (ft === 0) avisos.push('La temperatura ambiente alcanza la máxima del aislamiento.');

    var candidatos = [sMin, sInt, sCdt].filter(function (x) { return x != null; });
    var sFinal = null, manda = '';
    if (sInt != null && sCdt != null) {
      sFinal = Math.max.apply(null, candidatos);
      // que la elegida tenga valor en la tabla
      var k = indiceSeccion(sFinal);
      while (k < filas.length && filas[k].iz == null) k++;
      sFinal = k < filas.length ? filas[k].seccion : null;
      if (sFinal === sCdt && sCdt >= (sInt || 0) && sCdt > sMin) manda = 'caida';
      else if (sFinal === sInt && sInt > sMin) manda = 'intensidad';
      else if (sFinal === sMin) manda = 'minima';
      else manda = 'tabla';
      if (sCdt === sInt && sFinal === sCdt && sCdt > sMin) manda = 'ambas';
    }
    var filaFinal = sFinal == null ? null : filas[indiceSeccion(sFinal)];
    return {
      Ib: Ib, P: P, U: U, cos: cos, sistema: sistema, cargados: cargados, L: L,
      pct: pct, eV: eV, refCaida: linea.ref, lineaNombre: linea.nombre,
      gamma: gamma, tServ: tServ, refGamma: 'Guía Anexo 2, Tabla 3 (γ a ' + tServ + ' °C)',
      ft: ft, fa: fa.valor, faNota: fa.nota, fTotal: fTotal,
      sCdtCalc: sCdtCalc, sCdt: sCdt, sInt: sInt, sMin: sMin, refMin: refMin,
      sFinal: sFinal, manda: manda, izFinal: filaFinal && filaFinal.iz, cdtFinal: filaFinal && filaFinal.cdt,
      izRef: izRef, izNotas: izNotas, filas: filas, avisos: avisos
    };
  }

  // ---------------------------------------------------------------- protecciones
  var CALIBRES = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
  var CALIBRES_FUSIBLE = [2, 4, 6, 10, 16, 20, 25, 32, 35, 40, 50, 63, 80, 100, 125, 160, 200, 250];
  // Guía BT-22 (oct-05, rev. 1), ap. 433: I2 según el tipo de dispositivo.
  var DISPOSITIVOS = {
    pia: { nombre: 'Magnetotérmico doméstico (UNE-EN 60898 o 61009)', k2: function () { return 1.45; }, ref: 'Guía BT-22: I2 = 1,45·In' },
    ind: { nombre: 'Automático industrial (UNE-EN 60947-2)', k2: function () { return 1.30; }, ref: 'Guía BT-22: I2 = 1,30·In' },
    gG: { nombre: 'Fusible gG', k2: function (In) { return In >= 16 ? 1.6 : (In > 4 ? 1.9 : 2.1); }, ref: 'Guía BT-22: If = 1,60·In (In ≥ 16 A); 1,90·In (4 < In < 16 A); 2,10·In (In ≤ 4 A)' }
  };

  /** Condiciones de la Guía BT-22, ap. 433: 1) IB ≤ In ≤ Iz; 2) I2 ≤ 1,45·Iz. */
  function comprobarProteccion(o) {
    var d = DISPOSITIVOS[o.dispositivo] || DISPOSITIVOS.pia;
    var lista = (o.dispositivo === 'gG' ? CALIBRES_FUSIBLE : CALIBRES).map(function (In) {
      var I2 = d.k2(In) * In;
      var c1 = o.ib <= In + 1e-9 && In <= o.iz + 1e-9;
      var c2 = I2 <= 1.45 * o.iz + 1e-9;
      return { In: In, I2: I2, c1: c1, c2: c2, ok: c1 && c2 };
    });
    var rec = null;
    for (var i = 0; i < lista.length; i++) if (lista[i].ok) { rec = lista[i].In; break; }
    return { lista: lista, recomendado: rec, ref: d.ref, dispositivo: d.nombre };
  }

  // ---------------------------------------------------------------- vivienda (ITC-BT-25 y ITC-BT-10)
  // ITC-BT-25, Tabla 1: características eléctricas de los circuitos (230 V).
  var CIRCUITOS = {
    C1: { nombre: 'Iluminación', p: 200, fs: 0.75, fu: 0.5, toma: 'Punto de luz', pia: 10, max: 30, s: 1.5, tubo: 16 },
    C2: { nombre: 'Tomas de uso general y frigorífico', p: 3450, fs: 0.2, fu: 0.25, toma: 'Base 16 A 2p+T', pia: 16, max: 20, s: 2.5, tubo: 20 },
    C3: { nombre: 'Cocina y horno', p: 5400, fs: 0.5, fu: 0.75, toma: 'Base 25 A 2p+T', pia: 25, max: 2, s: 6, tubo: 25 },
    C4: { nombre: 'Lavadora, lavavajillas y termo', p: 3450, fs: 0.66, fu: 0.75, toma: 'Base 16 A 2p+T combinadas con fusibles o automáticos de 16 A', pia: 20, max: 3, s: 4, tubo: 20, nota: 'Nota (6): cada toma puede ir con 2,5 mm² desde una caja de derivación del circuito de 4 mm².' },
    C5: { nombre: 'Baño y bases auxiliares de cocina', p: 3450, fs: 0.4, fu: 0.5, toma: 'Base 16 A 2p+T', pia: 16, max: 6, s: 2.5, tubo: 20 },
    C8: { nombre: 'Calefacción', pmax: 5750, pia: 25, s: 6, tubo: 25, nota: 'Nota (2): potencia máxima por circuito 5.750 W.' },
    C9: { nombre: 'Aire acondicionado', pmax: 5750, pia: 25, s: 6, tubo: 25, nota: 'Nota (2): potencia máxima por circuito 5.750 W.' },
    C10: { nombre: 'Secadora', p: 3450, fs: 1, fu: 0.75, toma: 'Base 16 A 2p+T', pia: 16, max: 1, s: 2.5, tubo: 20 },
    C11: { nombre: 'Automatización, gestión de la energía y seguridad', pmax: 2300, pia: 10, s: 1.5, tubo: 16, nota: 'Nota (4): potencia máxima por circuito 2.300 W.' },
    C13: { nombre: 'Recarga del vehículo eléctrico', fs: 1, fu: 1, pia: null, max: 3, s: 2.5, tubo: 20, nota: 'Potencia, bases y calibre según la ITC-BT-52; diferencial exclusivo.' }
  };

  /** I = n · Ia · Fs · Fu (ITC-BT-25 ap. 3), con Ia = P / 230 V. */
  function intensidadCircuito(id, n) {
    var c = CIRCUITOS[id];
    if (!c || c.p == null) return null;
    return n * (c.p / 230) * c.fs * c.fu;
  }

  var ESTANCIAS = {
    acceso: 'Acceso', vestibulo: 'Vestíbulo', salon: 'Salón o sala de estar', dormitorio: 'Dormitorio',
    bano: 'Baño', pasillo: 'Pasillo o distribuidor', cocina: 'Cocina', terraza: 'Terraza o vestidor', garaje: 'Garaje unifamiliar y otros'
  };

  function lucesPorSuperficie(S) { return Number(S) > 10 ? 2 : 1; }

  /** Puntos mínimos por estancia (ITC-BT-25, Tabla 2). op = {calefaccion, aire, secadora, ve} */
  function puntosEstancia(est, op) {
    op = op || {};
    var S = Number(est.superficie) || 0, Lg = Number(est.longitud) || 0;
    var r = [];
    function add(c, mec, n, crit) { if (n > 0) r.push({ circuito: c, mecanismo: mec, n: n, criterio: crit || '' }); }
    var nl = lucesPorSuperficie(S);
    switch (est.tipo) {
      case 'acceso': add('C1', 'Pulsador de timbre', 1); break;
      case 'vestibulo': add('C1', 'Punto de luz', 1); add('C1', 'Interruptor 10 A', 1); add('C2', 'Base 16 A 2p+T', 1); break;
      case 'salon':
        add('C1', 'Punto de luz', nl, 'Hasta 10 m² (dos si S > 10 m²)'); add('C1', 'Interruptor 10 A', nl, 'Uno por cada punto de luz');
        add('C2', 'Base 16 A 2p+T', Math.max(3, Math.ceil(S / 6)), 'Una por cada 6 m², redondeado al entero superior (mínimo 3)');
        if (op.calefaccion) add('C8', 'Toma de calefacción', nl, 'Hasta 10 m² (dos si S > 10 m²)');
        if (op.aire) add('C9', 'Toma de aire acondicionado', nl, 'Hasta 10 m² (dos si S > 10 m²)');
        break;
      case 'dormitorio':
        add('C1', 'Punto de luz', nl, 'Hasta 10 m² (dos si S > 10 m²)'); add('C1', 'Interruptor 10 A', nl, 'Uno por cada punto de luz');
        add('C2', 'Base 16 A 2p+T', Math.max(3, Math.ceil(S / 6)), 'Una por cada 6 m², redondeado al entero superior (mínimo 3)');
        if (op.calefaccion) add('C8', 'Toma de calefacción', 1);
        if (op.aire) add('C9', 'Toma de aire acondicionado', 1);
        break;
      case 'bano':
        add('C1', 'Punto de luz', 1); add('C1', 'Interruptor 10 A', 1); add('C5', 'Base 16 A 2p+T', 1);
        if (op.calefaccion) add('C8', 'Toma de calefacción', 1);
        break;
      case 'pasillo':
        add('C1', 'Punto de luz', Math.max(1, Math.ceil(Lg / 5)), 'Uno cada 5 m de longitud');
        add('C1', 'Interruptor/conmutador 10 A', Math.max(1, Number(est.accesos) || 1), 'Uno en cada acceso');
        add('C2', 'Base 16 A 2p+T', Lg > 5 ? 2 : 1, 'Hasta 5 m (dos si L > 5 m)');
        if (op.calefaccion) add('C8', 'Toma de calefacción', 1);
        break;
      case 'cocina':
        add('C1', 'Punto de luz', nl, 'Hasta 10 m² (dos si S > 10 m²)'); add('C1', 'Interruptor 10 A', nl, 'Uno por cada punto de luz');
        add('C2', 'Base 16 A 2p+T', 2, 'Extractor y frigorífico'); add('C3', 'Base 25 A 2p+T', 1, 'Cocina/horno');
        add('C4', 'Base 16 A 2p+T', 3, 'Lavadora, lavavajillas y termo'); add('C5', 'Base 16 A 2p+T', 3, 'Encima del plano de trabajo, fuera de 0,5 m del fregadero y la placa');
        if (op.calefaccion) add('C8', 'Toma de calefacción', 1);
        if (op.secadora) add('C10', 'Base 16 A 2p+T', 1, 'Secadora');
        break;
      case 'terraza':
        add('C1', 'Punto de luz', nl, 'Hasta 10 m² (dos si S > 10 m²)'); add('C1', 'Interruptor 10 A', nl, 'Uno por cada punto de luz'); break;
      case 'garaje':
        add('C1', 'Punto de luz', nl, 'Hasta 10 m² (dos si S > 10 m²)'); add('C1', 'Interruptor 10 A', nl, 'Uno por cada punto de luz');
        add('C2', 'Base 16 A 2p+T', nl, 'Hasta 10 m² (dos si S > 10 m²)');
        if (op.ve) add('C13', 'Base de recarga (ITC-BT-52)', 1);
        break;
    }
    return r;
  }

  // Guía BT-25 (jul-12, rev. 2), Tabla A: escalones de potencia en monofásico.
  var ESCALONES = [{ p: 5750, iga: 25 }, { p: 7360, iga: 32 }, { p: 9200, iga: 40 }, { p: 11500, iga: 50 }, { p: 14490, iga: 63 }];

  /** Vivienda completa. v = {superficie, estancias:[...], calefaccion, potCalefaccion, aire, potAire, secadora, automatizacion, ve, masElectro} */
  function calcularVivienda(v) {
    var op = { calefaccion: !!v.calefaccion, aire: !!v.aire, secadora: !!v.secadora, ve: !!v.ve };
    var porEstancia = (v.estancias || []).map(function (e) { return { estancia: e, puntos: puntosEstancia(e, op) }; });
    var tomas = { C1: 0, C2: 0, C3: 0, C4: 0, C5: 0, C8: 0, C9: 0, C10: 0, C13: 0 };
    porEstancia.forEach(function (pe) {
      pe.puntos.forEach(function (p) {
        if (p.circuito === 'C1') { if (/luz/i.test(p.mecanismo)) tomas.C1 += p.n; }
        else tomas[p.circuito] = (tomas[p.circuito] || 0) + p.n;
      });
    });
    var S = Number(v.superficie) || 0;
    var circuitos = [];
    function reparte(id, n, extraId, motivoExtra) {
      var c = CIRCUITOS[id];
      if (n <= 0) return;
      var k = Math.max(1, Math.ceil(n / c.max));
      var base = Math.floor(n / k), resto = n % k;
      for (var i = 0; i < k; i++) {
        var ni = base + (i < resto ? 1 : 0);
        circuitos.push({ id: i === 0 ? id : extraId, tipo: id, n: ni, I: intensidadCircuito(id, ni), pia: c.pia, s: c.s, tubo: c.tubo, nombre: c.nombre + (i === 0 ? '' : ' (adicional)'), motivo: i === 0 ? '' : motivoExtra });
      }
    }
    reparte('C1', tomas.C1, 'C6', 'C6: un C1 adicional por cada 30 puntos de luz');
    if (S > 160 && tomas.C2 <= 20) {
      var mitad = Math.ceil(tomas.C2 / 2);
      circuitos.push({ id: 'C2', tipo: 'C2', n: mitad, I: intensidadCircuito('C2', mitad), pia: 16, s: 2.5, tubo: 20, nombre: CIRCUITOS.C2.nombre, motivo: '' });
      circuitos.push({ id: 'C7', tipo: 'C2', n: tomas.C2 - mitad, I: intensidadCircuito('C2', tomas.C2 - mitad), pia: 16, s: 2.5, tubo: 20, nombre: CIRCUITOS.C2.nombre + ' (adicional)', motivo: 'C7: superficie útil mayor de 160 m²' });
    } else reparte('C2', tomas.C2, 'C7', 'C7: un C2 adicional por cada 20 tomas');
    reparte('C3', tomas.C3, 'C12', 'C12: circuito adicional del tipo C3');
    reparte('C4', tomas.C4, 'C12', 'C12: circuito adicional del tipo C4');
    reparte('C5', tomas.C5, 'C12', 'C12: circuito adicional del tipo C5 (más de 6 tomas)');
    function porPotencia(id, P) {
      var c = CIRCUITOS[id];
      var k = Math.max(1, Math.ceil((Number(P) || 0) / c.pmax));
      for (var i = 0; i < k; i++) circuitos.push({ id: id, tipo: id, n: null, I: null, pia: c.pia, s: c.s, tubo: c.tubo, nombre: c.nombre + (k > 1 ? ' (' + (i + 1) + ' de ' + k + ')' : ''), motivo: k > 1 ? 'Más de 5.750 W: se reparte en ' + k + ' circuitos' : '' });
    }
    if (v.calefaccion) porPotencia('C8', v.potCalefaccion);
    if (v.aire) porPotencia('C9', v.potAire);
    if (v.secadora) circuitos.push({ id: 'C10', tipo: 'C10', n: 1, I: intensidadCircuito('C10', 1), pia: 16, s: 2.5, tubo: 20, nombre: CIRCUITOS.C10.nombre, motivo: '' });
    if (v.automatizacion) circuitos.push({ id: 'C11', tipo: 'C11', n: null, I: null, pia: 10, s: 1.5, tubo: 16, nombre: CIRCUITOS.C11.nombre, motivo: '' });
    if (v.ve) circuitos.push({ id: 'C13', tipo: 'C13', n: tomas.C13 || 1, I: null, pia: null, s: 2.5, tubo: 20, nombre: CIRCUITOS.C13.nombre, motivo: 'Según ITC-BT-52' });

    // Grado de electrificación (ITC-BT-10 ap. 2.1 e ITC-BT-25 ap. 2.3.2)
    var motivos = [];
    if (S > 160) motivos.push('Superficie útil mayor de 160 m²');
    if (v.calefaccion) motivos.push('Calefacción eléctrica (C8)');
    if (v.aire) motivos.push('Aire acondicionado (C9)');
    if (v.secadora) motivos.push('Secadora independiente (C10)');
    if (v.automatizacion) motivos.push('Automatización y gestión de la energía (C11)');
    if (v.ve) motivos.push('Recarga de vehículo eléctrico en vivienda unifamiliar (C13)');
    if (v.masElectro) motivos.push('Más electrodomésticos de los de uso básico');
    circuitos.forEach(function (c) { if ((c.id === 'C6' || c.id === 'C7' || c.id === 'C12') && motivos.indexOf(c.motivo) < 0) motivos.push(c.motivo); });
    var elevada = motivos.length > 0;
    var potMin = elevada ? 9200 : 5750;
    var escalon = ESCALONES.filter(function (x) { return x.p >= potMin; })[0];
    var nSinVE = circuitos.filter(function (c) { return c.id !== 'C13'; }).length;
    var diferenciales = Math.ceil(nSinVE / 5) + (v.ve ? 1 : 0);
    return {
      porEstancia: porEstancia, tomas: tomas, circuitos: circuitos, elevada: elevada, motivos: motivos,
      potenciaMinima: potMin, igaMinimo: escalon.iga, diferenciales: diferenciales,
      refs: {
        grado: 'ITC-BT-10 ap. 2.1 e ITC-BT-25 ap. 2.3.2', potencia: 'ITC-BT-10 ap. 2.2 (mín. 5.750 W; 9.200 W en elevada)',
        escalones: 'Guía BT-25, Tabla A', circuitos: 'ITC-BT-25, Tabla 1', puntos: 'ITC-BT-25, Tabla 2',
        diferenciales: 'ITC-BT-25 ap. 2.3.2 (uno por cada cinco circuitos; C13 con diferencial exclusivo)'
      }
    };
  }

  // ITC-BT-10, Tabla 1: coeficiente de simultaneidad según el número de viviendas.
  var COEF_SIMULT = [0, 1, 2, 3, 3.8, 4.6, 5.4, 6.2, 7, 7.8, 8.5, 9.2, 9.9, 10.6, 11.3, 11.9, 12.5, 13.1, 13.7, 14.3, 14.8, 15.3];
  function coefSimultaneidad(n, nocturna) {
    n = Math.max(0, Math.round(Number(n) || 0));
    if (nocturna) return n;
    if (n <= 21) return COEF_SIMULT[n];
    return 15.3 + (n - 21) * 0.5;
  }
  /** Previsión de un edificio de viviendas (ITC-BT-10 ap. 3). */
  function previsionEdificio(o) {
    var n = Number(o.viviendas) || 0, media = Number(o.potenciaMedia) || 0;
    var coef = coefSimultaneidad(n, o.nocturna);
    var pViv = media * coef;
    var pSG = Number(o.serviciosGenerales) || 0;
    var pLoc = (o.locales || []).reduce(function (a, m2) { m2 = Number(m2) || 0; return a + (m2 > 0 ? Math.max(100 * m2, 3450) : 0); }, 0);
    var g = Number(o.garaje) || 0;
    var pGar = g > 0 ? Math.max((o.ventForzada ? 20 : 10) * g, 3450) : 0;
    return {
      coef: coef, pViviendas: pViv, pServicios: pSG, pLocales: pLoc, pGaraje: pGar, total: pViv + pSG + pLoc + pGar,
      refs: { coef: 'ITC-BT-10, Tabla 1', servicios: 'ITC-BT-10 ap. 3.2 (simultaneidad 1)', locales: 'ITC-BT-10 ap. 3.3 (100 W/m², mínimo 3.450 W por local)', garaje: 'ITC-BT-10 ap. 3.4 (10 W/m² natural, 20 W/m² forzada, mínimo 3.450 W)' }
    };
  }

  // ---------------------------------------------------------------- verificaciones
  // ITC-BT-19 ap. 2.9, Tabla 3.
  var AISLAMIENTO = {
    mbt: { nombre: 'MBTS o MBTP', ensayo: 250, min: 0.25 },
    bt: { nombre: 'Hasta 500 V (no MBTS/MBTP)', ensayo: 500, min: 0.5 },
    mt: { nombre: 'Más de 500 V', ensayo: 1000, min: 1.0 }
  };
  /** Mínimo de aislamiento; si el conjunto pasa de 100 m y no se puede fraccionar, mínimo / longitud en hm. */
  function aislamientoMinimo(tipo, longitudTotal, fraccionable) {
    var a = AISLAMIENTO[tipo] || AISLAMIENTO.bt;
    var L = Number(longitudTotal) || 0, min = a.min, nota = '';
    if (L > 100 && !fraccionable) { min = a.min / (L / 100); nota = 'Más de 100 m sin fraccionar: mínimo dividido por ' + fmtNum(L / 100, 2) + ' hm.'; }
    else if (L > 100) nota = 'Más de 100 m: mide por tramos de unos 100 m; cada tramo, el mínimo de la tabla.';
    return { ensayo: a.ensayo, min: min, nota: nota, ref: 'ITC-BT-19 ap. 2.9, Tabla 3' };
  }
  /** Resistencia de tierra máxima: RA · Ia ≤ U (ITC-BT-24 ap. 4.1.2; U = 50 V, o 24 V en local conductor, ITC-BT-18 ap. 9). */
  function tierraMaxima(idnMA, ul) { return (Number(ul) || 50) / ((Number(idnMA) || 30) / 1000); }
  /** Prueba de diferencial de tipo general (Guía Anexo 4, ap. 2.8 b). */
  function evaluarDiferencial(d) {
    var res = [];
    if (d.mitad != null && d.mitad !== '') res.push({ prueba: '½·IΔn: no debe disparar', ok: d.mitad === 'no' });
    if (d.t1 != null && d.t1 !== '') res.push({ prueba: 'IΔn: dispara en menos de 200 ms', ok: Number(d.t1) < 200 });
    if (d.t2 != null && d.t2 !== '') res.push({ prueba: '2·IΔn: dispara en menos de 150 ms', ok: Number(d.t2) < 150 });
    if (d.t5 != null && d.t5 !== '') res.push({ prueba: '5·IΔn: dispara en menos de 40 ms', ok: Number(d.t5) < 40 });
    return { pruebas: res, ok: res.length ? res.every(function (r) { return r.ok; }) : null, ref: 'Guía Anexo 4 ap. 2.8 b) (diferenciales de tipo general; los selectivos S tienen otros límites)' };
  }
  /** Resistencia esperada de un conductor de protección (orientativa, Guía Anexo 2, Tabla 2: ρ20 del cobre). */
  function continuidadEsperada(L, S, material) { return (RHO20[material] || RHO20.cu) * (Number(L) || 0) / (Number(S) || 1); }

  // ---------------------------------------------------------------- presupuesto
  /** p = {partidas:[{id,grupo,nombre,unidad,material,horas}], oficial, ayudante, pequenoPct, fijos:[{nombre, importe}]},
   *  cant = {id: cantidad}, iva = 10|21 */
  function calcularPresupuesto(p, cant, iva) {
    var lineas = [], mat = 0, horas = 0;
    (p.partidas || []).forEach(function (x) {
      var q = Number(cant[x.id]) || 0;
      if (q <= 0) return;
      var m = q * (Number(x.material) || 0), h = q * (Number(x.horas) || 0);
      lineas.push({ id: x.id, grupo: x.grupo, nombre: x.nombre, unidad: x.unidad, cantidad: q, material: m, horas: h });
      mat += m; horas += h;
    });
    var pequeno = mat * (Number(p.pequenoPct) || 0) / 100;
    var materiales = r2(mat + pequeno);
    var horasR = Math.round(horas * 2) / 2; // a la media hora
    var oficial = r2(horasR * (Number(p.oficial) || 0));
    var ayudante = r2(horasR * (Number(p.ayudante) || 0));
    var fijos = (p.fijos || []).filter(function (f) { return Number(f.importe) > 0; }).map(function (f) { return { nombre: f.nombre, importe: r2(Number(f.importe)) }; });
    var totFijos = fijos.reduce(function (a, f) { return a + f.importe; }, 0);
    var manoObra = r2(oficial + ayudante + totFijos);
    var base = r2(materiales + manoObra);
    var cuota = r2(base * iva / 100);
    var otroIva = iva === 10 ? 21 : 10;
    var pctMat = base > 0 ? 100 * materiales / base : 0;
    return {
      lineas: lineas, materialesSinPequeno: r2(mat), pequeno: r2(pequeno), materiales: materiales,
      horas: horasR, jornadas: horasR / 8, oficial: oficial, ayudante: ayudante, fijos: fijos, manoObra: manoObra,
      base: base, iva: iva, cuota: cuota, total: r2(base + cuota),
      otroIva: otroIva, totalOtroIva: r2(base + r2(base * otroIva / 100)),
      pctMateriales: pctMat, materialesOk10: pctMat <= 40 + 1e-9,
      refIva: 'Ley 37/1992 del IVA, art. 91.Uno.2.10.º'
    };
  }

  // ---------------------------------------------------------------- utilidades
  function r2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  /** Número con coma decimal y punto de miles (2.110,00). */
  function fmtNum(x, dec) {
    if (x == null || isNaN(x)) return '—';
    dec = dec == null ? (Number.isInteger(x) ? 0 : 'auto') : dec;
    var neg = x < 0; x = Math.abs(x);
    var limpiar = false;
    if (dec === 'auto') { dec = 2; limpiar = true; }
    var s = x.toFixed(dec).split('.');
    if (limpiar && s[1]) { s[1] = s[1].replace(/0+$/, ''); }
    var ent = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + ent + (s[1] ? ',' + s[1] : '');
  }
  function fmtEuro(x) { return fmtNum(x, 2) + ' €'; }
  /** Sección con coma: 2,5 · 1,5 · 16 */
  function fmtSec(s) { return s == null ? '—' : fmtNum(s, Number.isInteger(s) ? 0 : 1); }

  var Motor = {
    SECCIONES: SECCIONES, METODOS: METODOS, AGRUP: AGRUP, GAMMA: GAMMA, LINEAS: LINEAS, CALIBRES: CALIBRES,
    DISPOSITIVOS: DISPOSITIVOS, CIRCUITOS: CIRCUITOS, ESTANCIAS: ESTANCIAS, ESCALONES: ESCALONES, AISLAMIENTO: AISLAMIENTO,
    izTabla: izTabla, factorTemperatura: factorTemperatura, factorAgrupamiento: factorAgrupamiento,
    seccionPorCaida: seccionPorCaida, caidaPct: caidaPct, intensidadDe: intensidadDe, potenciaDe: potenciaDe,
    calcularSeccion: calcularSeccion, comprobarProteccion: comprobarProteccion,
    intensidadCircuito: intensidadCircuito, puntosEstancia: puntosEstancia, calcularVivienda: calcularVivienda,
    coefSimultaneidad: coefSimultaneidad, previsionEdificio: previsionEdificio,
    aislamientoMinimo: aislamientoMinimo, tierraMaxima: tierraMaxima, evaluarDiferencial: evaluarDiferencial,
    continuidadEsperada: continuidadEsperada, calcularPresupuesto: calcularPresupuesto,
    fmtNum: fmtNum, fmtEuro: fmtEuro, fmtSec: fmtSec, r2: r2
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Motor;
  else raiz.Motor = Motor;
})(this);
