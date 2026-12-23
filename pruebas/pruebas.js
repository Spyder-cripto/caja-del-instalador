/* Pruebas del motor de cálculo.  Ejecutar:  node pruebas/pruebas.js
 * Casos tomados de la Guía Técnica de Aplicación, Anexo 2 (cálculo de caídas de tensión, feb-2026 rev. 2),
 * de las tablas del REBT y resueltos a mano (la cuenta va en el comentario de cada caso). */
'use strict';
var M = require('../motor.js');
var hechos = 0, fallos = 0;
function cerca(a, b, tol) { return Math.abs(a - b) <= (tol == null ? 0.01 : tol); }
function caso(nombre, fn) {
  try { fn(); hechos++; console.log('  ✔ ' + nombre); }
  catch (e) { fallos++; console.log('  ✘ ' + nombre + '\n      ' + e.message); }
}
function igual(real, esperado, que, tol) {
  var ok = typeof esperado === 'number' && typeof real === 'number' ? cerca(real, esperado, tol) : real === esperado;
  if (!ok) throw new Error((que || 'valor') + ': esperado ' + JSON.stringify(esperado) + ', sale ' + JSON.stringify(real));
}
// Derivación individual o circuito monofásico de cobre PVC, método B (tubo empotrado en obra), tabla del BOE.
function di(potencia, longitud, linea, extra) {
  return M.calcularSeccion(Object.assign({ sistema: 'mono', tension: 230, modo: 'potencia', potencia: potencia, cos: 1, longitud: longitud,
    linea: linea, material: 'cu', aislamiento: 'pvc', metodo: 'B1', tabla: 'boe', tempAmb: 40, agrupDisp: '0', agrupN: 1 }, extra || {}));
}

console.log('\nGuía Anexo 2 · ejemplos resueltos');
caso('Ej. 2: DI 5.750 W, 10 m, 1 % → 4,52 mm² → 6 mm², Iz = 36 A', function () {
  var r = di(5750, 10, 'di1');
  igual(r.sCdtCalc, 4.52, 'sección calculada'); igual(r.sFinal, 6, 'sección'); igual(r.izFinal, 36, 'Iz');
});
caso('Ej. 3: DI 5.750 W, 22 m → 9,96 mm² → 10 mm², Iz = 50 A', function () {
  var r = di(5750, 22, 'di1');
  igual(r.sCdtCalc, 9.96, 'sección calculada'); igual(r.sFinal, 10, 'sección'); igual(r.izFinal, 50, 'Iz'); igual(r.manda, 'caida', 'manda');
});
caso('Ej. 3: circuito C2 a 16 A, 30 m, 3 % → 2,9 mm² → 4 mm², Iz = 27 A', function () {
  var r = M.calcularSeccion({ sistema: 'mono', tension: 230, modo: 'intensidad', intensidad: 16, cos: 1, longitud: 30, linea: 'viv', circuitoViv: 'C2',
    material: 'cu', aislamiento: 'pvc', metodo: 'B1', tabla: 'boe', tempAmb: 40, agrupDisp: '0', agrupN: 1 });
  igual(r.sCdtCalc, 2.90, 'sección calculada'); igual(r.sFinal, 4, 'sección'); igual(r.izFinal, 27, 'Iz');
});
caso('Ej. 4: DI 5.750 W, 35 m → 15,85 mm² → 16 mm², Iz = 66 A', function () {
  var r = di(5750, 35, 'di1');
  igual(r.sCdtCalc, 15.85, 'sección calculada'); igual(r.sFinal, 16, 'sección'); igual(r.izFinal, 66, 'Iz');
});
caso('Ej. 5: DI elevada 9.200 W a 10, 22 y 35 m → 7,2 / 15,9 / 25,3 mm² → 10 / 16 / 35 mm²', function () {
  [[10, 7.2, 10, 50], [22, 15.9, 16, 66], [35, 25.3, 35, 104]].forEach(function (c) {
    var r = di(9200, c[0], 'di1');
    igual(r.sCdtCalc, c[1], 'calculada a ' + c[0] + ' m (la guía trunca a una cifra)', 0.07); igual(r.sFinal, c[2], 'sección a ' + c[0] + ' m'); igual(r.izFinal, c[3], 'Iz a ' + c[0] + ' m');
  });
});

console.log('\nREBT · mínimos y tablas');
caso('DI corta (2 m): manda el mínimo de 6 mm² de la ITC-BT-15', function () {
  var r = di(5750, 2, 'di1');
  igual(r.sFinal, 6, 'sección'); igual(r.manda, 'minima', 'manda');
});
caso('Tabla 1 BOE: 2,5 mm² B monofásico PVC = 21 A; trifásico XLPE = 25 A; E 2x XLPE 16 mm² = 105 A', function () {
  igual(M.izTabla({ tabla: 'boe', material: 'cu', aislamiento: 'pvc', metodo: 'B1', cargados: 2, seccion: 2.5 }).valor, 21, 'B 2xPVC');
  igual(M.izTabla({ tabla: 'boe', material: 'cu', aislamiento: 'xlpe', metodo: 'B1', cargados: 3, seccion: 2.5 }).valor, 25, 'B 3xXLPE');
  igual(M.izTabla({ tabla: 'boe', material: 'cu', aislamiento: 'xlpe', metodo: 'E', cargados: 2, seccion: 16 }).valor, 105, 'E 2xXLPE');
  igual(M.izTabla({ tabla: 'boe', material: 'cu', aislamiento: 'xlpe', metodo: 'F', cargados: 3, seccion: 16 }).valor, null, 'F XLPE < 25 mm² (nota 1)');
});
caso('Guía BT-19 Tabla A: B1 2x XLPE 2,5 mm² = 26,5 A (columna 10); Guía BT-14: Al en tubo 50 mm² = 124 A', function () {
  igual(M.izTabla({ tabla: 'guia', material: 'cu', aislamiento: 'xlpe', metodo: 'B1', cargados: 2, seccion: 2.5 }).valor, 26.5, 'guía');
  igual(M.izTabla({ tabla: 'guia', material: 'al', aislamiento: 'xlpe', metodo: 'B1', cargados: 3, seccion: 50 }).valor, 124, 'aluminio');
});
caso('Trifásico a mano: 20 kW, 400 V, cos 0,9, 50 m, 5 %, Cu XLPE → Ib 32,08 A; S = 20000·50/(44·20·400) = 2,84 → 4 mm²', function () {
  var r = M.calcularSeccion({ sistema: 'tri', tension: 400, modo: 'potencia', potencia: 20000, cos: 0.9, longitud: 50, linea: 'fuerza',
    material: 'cu', aislamiento: 'xlpe', metodo: 'B1', tabla: 'boe', tempAmb: 40, agrupDisp: '0', agrupN: 1 });
  igual(r.Ib, 32.08, 'Ib'); igual(r.sCdtCalc, 2.84, 'S calculada');
  // por intensidad: B 3x XLPE (col. 8): 4 mm² = 34 A ≥ 32,08 → 4 mm²
  igual(r.sInt, 4, 'por intensidad'); igual(r.sFinal, 4, 'sección');
});
caso('Factor de temperatura (regla de la norma): PVC a 30 °C = √(40/30) = 1,155; a 50 °C = √(20/30) = 0,816', function () {
  igual(M.factorTemperatura('pvc', 30, false), 1.155, 'PVC 30', 0.001);
  igual(M.factorTemperatura('pvc', 50, false), 0.816, 'PVC 50', 0.001);
  igual(M.factorTemperatura('xlpe', 40, false), 1, 'XLPE 40');
});
caso('Agrupamiento (Guía BT-19 Tabla E): empotrados 3 circuitos = 0,70; 5 circuitos → columna de 6 = 0,55', function () {
  igual(M.factorAgrupamiento('1', 3).valor, 0.7, '3'); igual(M.factorAgrupamiento('1', 5).valor, 0.55, '5'); igual(M.factorAgrupamiento('4', 12).valor, 0.7, 'bandeja 12');
});

console.log('\nProtecciones (Guía BT-22)');
caso('2,5 mm² con Iz = 21 A e Ib = 15 A: cumplen 16 y 20 A; recomendado 16 A; 25 A no', function () {
  var r = M.comprobarProteccion({ ib: 15, iz: 21, dispositivo: 'pia' });
  var ok = r.lista.filter(function (x) { return x.ok; }).map(function (x) { return x.In; });
  igual(ok.join(','), '16,20', 'calibres'); igual(r.recomendado, 16, 'recomendado');
});
caso('Fusible gG de 16 A: If = 1,6·16 = 25,6 A ≤ 1,45·Iz → con Iz = 17 A no cumple (24,65), con Iz = 18 A sí (26,1)', function () {
  var a = M.comprobarProteccion({ ib: 10, iz: 17, dispositivo: 'gG' }).lista.filter(function (x) { return x.In === 16; })[0];
  var b = M.comprobarProteccion({ ib: 10, iz: 18, dispositivo: 'gG' }).lista.filter(function (x) { return x.In === 16; })[0];
  igual(a.c2, false, 'Iz 17'); igual(b.c2, true, 'Iz 18'); igual(a.I2, 25.6, 'If');
});

console.log('\nVivienda (ITC-BT-25 e ITC-BT-10)');
caso('C2 con 20 tomas: I = 20 · 3450/230 · 0,2 · 0,25 = 15 A (≤ 16 A)', function () { igual(M.intensidadCircuito('C2', 20), 15, 'I'); });
caso('C1 con 30 puntos: I = 30 · 200/230 · 0,75 · 0,5 = 9,78 A (≤ 10 A)', function () { igual(M.intensidadCircuito('C1', 30), 9.78, 'I'); });
caso('Salón de 22 m²: 2 puntos de luz y máx(3, ⌈22/6⌉) = 4 bases', function () {
  var p = M.puntosEstancia({ tipo: 'salon', superficie: 22 }, {});
  igual(p.filter(function (x) { return x.mecanismo === 'Punto de luz'; })[0].n, 2, 'luces');
  igual(p.filter(function (x) { return x.circuito === 'C2'; })[0].n, 4, 'bases');
});
caso('Piso de 90 m² con aire y secadora: elevado, 9.200 W, IGA 40 A, 7 circuitos y 2 diferenciales', function () {
  var r = M.calcularVivienda({ superficie: 90, aire: true, potAire: 3500, secadora: true, estancias: [
    { tipo: 'acceso' }, { tipo: 'vestibulo' }, { tipo: 'salon', superficie: 22 }, { tipo: 'dormitorio', superficie: 13 }, { tipo: 'dormitorio', superficie: 10 },
    { tipo: 'dormitorio', superficie: 9 }, { tipo: 'cocina', superficie: 10 }, { tipo: 'bano' }, { tipo: 'bano' }, { tipo: 'pasillo', longitud: 7, accesos: 2 }, { tipo: 'terraza', superficie: 5 }] });
  // luces: 1+2+2+1+1+1+2+2+1 = 13; C2: 1+4+3+3+3+2+2 = 18; C5: 2+3 = 5
  igual(r.elevada, true, 'grado'); igual(r.potenciaMinima, 9200, 'potencia'); igual(r.igaMinimo, 40, 'IGA');
  igual(r.tomas.C1, 13, 'luces'); igual(r.tomas.C2, 18, 'tomas C2'); igual(r.tomas.C5, 5, 'tomas C5');
  igual(r.circuitos.length, 7, 'circuitos'); igual(r.diferenciales, 2, 'diferenciales');
});
caso('Vivienda sin extras de 70 m²: básica, 5.750 W, IGA 25 A', function () {
  var r = M.calcularVivienda({ superficie: 70, estancias: [{ tipo: 'salon', superficie: 18 }, { tipo: 'cocina', superficie: 8 }, { tipo: 'bano' }] });
  igual(r.elevada, false, 'grado'); igual(r.potenciaMinima, 5750, 'potencia'); igual(r.igaMinimo, 25, 'IGA');
});
caso('Edificio: 10 viviendas de 9.200 W → 8,5 · 9.200 = 78.200 W; local 100 m² = 10.000 W; garaje 400 m² forzada = 8.000 W', function () {
  var r = M.previsionEdificio({ viviendas: 10, potenciaMedia: 9200, serviciosGenerales: 0, locales: [100], garaje: 400, ventForzada: true });
  igual(r.pViviendas, 78200, 'viviendas'); igual(r.pLocales, 10000, 'locales'); igual(r.pGaraje, 8000, 'garaje'); igual(r.total, 96200, 'total');
});
caso('Simultaneidad: 25 viviendas = 15,3 + 4 · 0,5 = 17,3; local de 20 m² = mínimo 3.450 W', function () {
  igual(M.coefSimultaneidad(25), 17.3, 'coef'); igual(M.previsionEdificio({ viviendas: 0, locales: [20] }).pLocales, 3450, 'local mínimo');
});

console.log('\nVerificaciones');
caso('Aislamiento ≤ 500 V: ensayo 500 V, mínimo 0,5 MΩ; 250 m sin fraccionar → 0,5 / 2,5 = 0,2 MΩ', function () {
  var a = M.aislamientoMinimo('bt', 80, false); igual(a.ensayo, 500, 'ensayo'); igual(a.min, 0.5, 'mínimo');
  igual(M.aislamientoMinimo('bt', 250, false).min, 0.2, 'mínimo 250 m');
});
caso('Tierra: RA ≤ 50 V / 0,03 A = 1.666,7 Ω; con 24 V = 800 Ω', function () {
  igual(M.tierraMaxima(30, 50), 1666.67, '50 V', 0.01); igual(M.tierraMaxima(30, 24), 800, '24 V');
});
caso('Diferencial: 180 ms a IΔn y 30 ms a 5·IΔn cumple; 210 ms a IΔn no cumple', function () {
  igual(M.evaluarDiferencial({ mitad: 'no', t1: 180, t5: 30 }).ok, true, 'bueno');
  igual(M.evaluarDiferencial({ mitad: 'no', t1: 210, t5: 30 }).ok, false, 'lento');
});

console.log('\nPresupuesto');
caso('Ejemplo de 90 m²: materiales 2.095,62 €, 90,5 h, base 7.249,62 €, IVA 10 % → 7.974,58 €', function () {
  var precios = { partidas: [
    { id: 'luz', material: 9, horas: 0.6 }, { id: 'conm', material: 16, horas: 0.9 }, { id: 'cruce', material: 22, horas: 1.1 },
    { id: 't16', material: 9, horas: 0.5 }, { id: 't25', material: 14, horas: 0.8 }, { id: 'timbre', material: 14, horas: 0.4 },
    { id: 'circ', material: 16, horas: 0.8 }, { id: 'dif', material: 45, horas: 0.5 }, { id: 'cuadro', material: 160, horas: 4 },
    { id: 'tierra', material: 90, horas: 3 }, { id: 'cable', material: 0.5, horas: 0.008 }, { id: 'tubo', material: 0.5, horas: 0.065 }],
    oficial: 28, ayudante: 20, pequenoPct: 6, fijos: [{ nombre: 'a', importe: 560 }, { nombre: 'b', importe: 100 }, { nombre: 'c', importe: 150 }] };
  var cant = { luz: 18, conm: 4, cruce: 1, t16: 38, t25: 1, timbre: 1, circ: 9, dif: 2, cuadro: 1, tierra: 1, cable: 1300, tubo: 450 };
  var r = M.calcularPresupuesto(precios, cant, 10);
  // material: 162+64+22+342+14+14+144+90+160+90+650+225 = 1.977 ; +6 % = 2.095,62
  igual(r.materiales, 2095.62, 'materiales');
  // horas: 10,8+3,6+1,1+19+0,8+0,4+7,2+1+4+3+10,4+29,25 = 90,55 → 90,5 h ; 90,5·48 = 4.344 ; +810 = 5.154
  igual(r.horas, 90.5, 'horas'); igual(r.manoObra, 5154, 'mano de obra');
  igual(r.base, 7249.62, 'base'); igual(r.total, 7974.58, 'total 10 %'); igual(r.totalOtroIva, 8772.04, 'total 21 %');
  igual(r.materialesOk10, true, 'materiales ≤ 40 %');
});
caso('Formato español: 2.110 → «2.110,00 €»; 1.5 → «1,5»', function () { igual(M.fmtEuro(2110), '2.110,00 €'); igual(M.fmtSec(1.5), '1,5'); });

// ------------------------------------------------------------ apartado «Obras» (motor-obras.js)
var O = require('../motor-obras.js');
console.log('\nObras · planning, cuadro, visita, replanteo y memoria');
caso('Planning: inicio lun 4-ene-2027, festivo 6/1 → fin lun 8-feb tarde', function () {
  // F1 2 j: lun 4 y mar 5. Espera 3 j: jue 7, vie 8 y lun 11 (el 6 es festivo). F2 0,5 j: mar 12 mañana; F3: mar 12 tarde;
  // F4 2,5 j: mié 13 → vie 15 mañana; F5 2 j: vie 15 tarde → mar 19 mañana; … F10: lun 8-feb tarde.
  var p = O.planificar(O.FASES, '2027-01-04', '6/1');
  igual(p.fases[0].inicio.fecha, '2027-01-04', 'F1 empieza'); igual(p.fases[0].fin.fecha, '2027-01-05', 'F1 termina'); igual(p.fases[0].fin.tarde, true, 'F1 tarde');
  igual(p.fases[1].inicio.fecha, '2027-01-12', 'F2 tras la espera'); igual(p.fases[2].inicio.tarde, true, 'F3 por la tarde');
  igual(p.fases[4].inicio.fecha, '2027-01-15', 'F5'); igual(p.fases[4].fin.fecha, '2027-01-19', 'F5 termina');
  igual(p.fin.fecha, '2027-02-08', 'fin'); igual(p.fin.tarde, true, 'fin por la tarde'); igual(p.jornadasObra, 11.5, 'jornadas en obra');
});
caso('Festivos: «6/1, 19/3/2027» → 01-06 (todos los años) y 2027-03-19', function () {
  var f = O.leerFestivos('6/1, 19/3/2027'); igual(f[0], '01-06'); igual(f[1], '2027-03-19');
});
caso('Repartir jornadas: 11,5 = plan de partida; 15 suman 15 en obra', function () {
  var a = O.repartirJornadas(11.5); igual(a.join(','), O.FASES.map(function (f) { return f.jornadas; }).join(','), 'plan');
  var b = O.repartirJornadas(15); igual(b.slice(1, 9).reduce(function (s, x) { return s + x; }, 0), 15, 'suma'); igual(b[0], 2, 'oficina igual');
});
caso('Reparto en diferenciales: piso de 90 m² → 2 ID, alumbrado y tomas separados', function () {
  var est = [{ tipo: 'acceso' }, { tipo: 'vestibulo' }, { tipo: 'salon', superficie: 22 }, { tipo: 'dormitorio', superficie: 13 }, { tipo: 'dormitorio', superficie: 10 },
    { tipo: 'dormitorio', superficie: 9 }, { tipo: 'cocina', superficie: 10 }, { tipo: 'bano' }, { tipo: 'bano' }, { tipo: 'pasillo', longitud: 7, accesos: 2 }, { tipo: 'terraza', superficie: 5 }];
  var v = M.calcularVivienda({ superficie: 90, estancias: est, aire: true, potAire: 3500, secadora: true });
  var g = O.repartoDiferenciales(v.circuitos, v.diferenciales);
  igual(g.length, 2, 'grupos');
  var donde = function (id) { return g.findIndex(function (x) { return x.circuitos.some(function (c) { return c.id === id; }); }); };
  igual(donde('C1') !== donde('C2'), true, 'C1 y C2 separados');
  igual(g.every(function (x) { return x.circuitos.length <= 5; }), true, 'máximo 5');
});
caso('Reparto: 11 circuitos con 2 ID pedidos → 3 ID; C13 exclusivo', function () {
  var cs = []; for (var i = 1; i <= 11; i++) cs.push({ id: 'C' + i, tipo: 'C' + i, pia: 16 });
  cs.push({ id: 'C13', tipo: 'C13', pia: null });
  var g = O.repartoDiferenciales(cs, 2);
  igual(g.length, 4, '3 + exclusivo'); igual(g[3].exclusivo, true, 'C13 aparte'); igual(g[3].circuitos[0].id, 'C13');
});
caso('DI 9.200 W, 15 m, contadores concentrados (1 %) → 16 mm²; la de 6 mm² no vale', function () {
  // I = 40 A; S = 2·9200·15/(48·2,3·230) = 10,87 mm² → 16 mm²
  var d = O.comprobarDI({ potencia: 9200, longitud: 15, linea: 'di1', sExistente: 6 });
  igual(d.calculo.sCdtCalc, 10.87, 'calculada'); igual(d.necesaria, 16, 'necesaria'); igual(d.ok, false, 'existente');
  igual(O.comprobarDI({ potencia: 5750, longitud: 10, linea: 'di1', sExistente: 6 }).ok, true, 'Anexo 2, ej. 2');
});
caso('Tierra 45 Ω con 30 mA: cumple (≤ 1.667 Ω) pero pasa del práctico de 37 Ω', function () {
  var t = O.comprobarTierra(45, 30, false); igual(t.max, 1666.67, 'máximo', 0.01); igual(t.ok, true); igual(t.okPractico, false);
  igual(O.comprobarTierra(20, 30, true).okPractico, false, 'con pararrayos 15 Ω');
});
caso('Documentación (ITC-BT-04): unifamiliar 60 kW → proyecto; 50 kW y piso → MTD', function () {
  igual(O.documentacion('unifamiliar', 60000).doc, 'Proyecto'); igual(O.documentacion('unifamiliar', 50000).doc.indexOf('MTD') > 0, true);
  igual(O.documentacion('piso', 120000).doc.indexOf('MTD') > 0, true);
  igual(O.escalonDe(9200).iga, 40, '9.200 W'); igual(O.escalonDe(9300).iga, 50, '9.300 W');
});
caso('Replanteo de un salón de 22 m² con aire: faltan tomas si solo hay 3', function () {
  // Tabla 2: 2 puntos de luz y 2 interruptores (S > 10), ⌈22/6⌉ = 4 tomas, 2 tomas de aire.
  var e = { tipo: 'salon', superficie: 22 }, op = { aire: true };
  var ini = O.replanteoInicial(e, op);
  igual(O.comprobarReplanteo(e, ini, op).ok, true, 'mínimos');
  ini.filter(function (p) { return p.circuito === 'C2'; })[0].n = 3;
  var c = O.comprobarReplanteo(e, ini, op); igual(c.ok, false); igual(c.faltan.length, 1); igual(c.faltan[0].minimo, 4);
  igual(O.alturaHabitual({ mecanismo: 'Punto de luz', circuito: 'C1' }), 'Techo');
});
caso('Memoria: caída del C1 (10 A, 1,5 mm²) a 20 m = 2,42 %; a 40 m = 4,83 % y no cumple', function () {
  // e = 2·L·I/(γ·S) = 2·20·10/(48·1,5) = 5,556 V → 2,415 % de 230 V
  var c = [{ id: 'C1', tipo: 'C1', pia: 10, s: 1.5, tubo: 16, nombre: 'Iluminación', I: 4.24 }];
  var a = O.calculosCircuitos(c, { C1: 20 })[0]; igual(a.cdt, 2.42, 'caída', 0.01); igual(a.ok, true);
  var b = O.calculosCircuitos(c, { C1: 40 })[0]; igual(b.cdt, 4.83, 'caída', 0.01); igual(b.ok, false); igual(b.sNecesaria, 2.5, 'sección necesaria');
});
caso('Unifilar: dibuja IGA, diferenciales y cada circuito; el protector solo si se marca', function () {
  var d = { iga: 40, di: { s: 16, longitud: 15 }, sobretensiones: true, diferenciales: [{ calibre: 40, idn: 30, circuitos: [{ id: 'C1', nombre: 'Iluminación', pia: 10, s: 1.5, tubo: 16 }] }] };
  var s = O.unifilarSVG(d);
  igual(s.indexOf('IGA 40 A') > 0, true, 'IGA'); igual(s.indexOf('ID 40 A · 30 mA') > 0, true, 'diferencial'); igual(s.indexOf('>C1<') > 0, true, 'C1');
  igual(s.indexOf('sobretensiones') > 0, true, 'protector'); d.sobretensiones = false; igual(O.unifilarSVG(d).indexOf('Protector de sobretensiones') < 0, true, 'sin protector');
});
caso('Diario: horas por fase frente a lo previsto (jornadas × 8 h)', function () {
  var h = O.horasDiario([{ fase: 4, hOf: 8, hAy: 8 }, { fase: 4, hOf: 9, hAy: 9 }, { fase: 5, hOf: 4, hAy: 0 }]);
  igual(h.filas[3].oficial, 17, 'fase 4'); igual(h.filas[3].previstas, 20, 'previstas 2,5 j'); igual(h.filas[3].desvio, -3); igual(h.total.ayudante, 17);
});

console.log('\nObras · seguridad y montaje (tanda 2)');
caso('Tubos, ITC-BT-21: empotrado 3×1,5 → Ø16; 3×6 → Ø25; 5×16 → Ø40; superficie 5×2,5 → Ø20', function () {
  igual(O.diametroTubo('empotrado', [{ n: 3, s: 1.5 }]).d, 16, 'Tabla 5'); igual(O.diametroTubo('empotrado', [{ n: 3, s: 6 }]).d, 25);
  igual(O.diametroTubo('empotrado', [{ n: 5, s: 16 }]).d, 40); igual(O.diametroTubo('superficie', [{ n: 5, s: 2.5 }]).d, 20, 'Tabla 2');
  igual(O.diametroTubo('aire', [{ n: 3, s: 10 }]).d, 25, 'Tabla 7'); igual(O.diametroTubo('enterrado', [{ n: 3, s: 16 }]).d, 63, 'Tabla 9 (≤ 6)');
  igual(O.diametroTubo('enterrado', [{ n: 8, s: 4 }]).d, 40, 'Tabla 9 (8)'); igual(O.diametroTubo('empotrado', [{ n: 5, s: 185 }]).d, null, 'fuera de tabla');
});
caso('Tubos con secciones distintas: 3 veces la ocupada (empotrado), 4 enterrado', function () {
  var a = O.diametroTubo('empotrado', [{ n: 3, s: 2.5 }, { n: 3, s: 1.5 }]); igual(a.metodo, 'factor'); igual(a.k, 3);
  var b = O.diametroTubo('enterrado', [{ n: 3, s: 2.5 }, { n: 3, s: 1.5 }]); igual(b.k, 4); igual(b.d >= a.d, true, 'enterrado más grueso');
});
caso('Pedido: un circuito C1 de 20 m con 4 puntos → 40 m de tubo Ø16 y 40 m de cada color', function () {
  // tubo = (20 + 3·4)·1,10 = 35,2 → 40 m (de 5 en 5 hacia arriba); cable = 32·1,15 = 36,8 → 40 m
  var c = [{ id: 'C1', tipo: 'C1', pia: 10, s: 1.5, tubo: 16 }];
  var p = O.pedidoMaterial({ circuitos: c, estancias: [[{ circuito: 'C1', mecanismo: 'Punto de luz', n: 2 }, { circuito: 'C1', mecanismo: 'Interruptor 10 A', n: 2 }]], longitudes: { C1: 20 },
    grupos: [{ circuitos: c }], iga: 25, difCalibre: 40, sobretensiones: false, suministro: 'mono' });
  var l = function (k) { return p.lineas.filter(function (x) { return x.clave === k; })[0]; };
  igual(l('tubo16').n, 40, 'tubo'); igual(l('cF1.5').n, 40, 'fase'); igual(l('cN1.5').n, 40, 'neutro'); igual(l('cP1.5').n, 40, 'protección');
  igual(l('cajaMec').n, 2, 'cajas'); igual(l('portal').n, 2, 'puntos de luz'); igual(l('pia10').n, 1); igual(l('dif').n, 1);
  igual(l('cR1.5') ? l('cR1.5').n : l('cR15').n, 10, 'retornos 2·3·1,15 = 6,9 → 10');
  igual(p.nmod, 5, 'módulos'); igual(p.caja, 12, 'caja');
});
caso('Pedido: DI de 16 mm² en 15 m → 3 × 17 m y tubo Ø40 (sitio para 35 mm²)', function () {
  var p = O.pedidoMaterial({ circuitos: [], estancias: [], grupos: [], suministro: 'mono', di: { s: 16, longitud: 15, material: 'cu' }, hiloMando: true });
  var l = function (k) { return p.lineas.filter(function (x) { return x.clave === k; })[0]; };
  igual(l('diC').n, 51); igual(l('diM').n, 17, 'hilo de mando'); igual(l('diT').texto.indexOf('Ø40') >= 0, true, 'tubo');
});
caso('Parte de seguridad: sin la regla 5 o sin gafas al hacer rozas, no está completo', function () {
  var p = { reglas: { 1: 1, 2: 1, 3: 1 }, riesgos: { rozas: 1 }, epis: { gafas: 1, guantesMec: 1, detector: 1 } };
  igual(O.revisarParte(p).faltanReglas.join(), '5'); p.reglas[5] = 1; igual(O.revisarParte(p).ok, true, 'la 4.ª no se exige siempre');
  delete p.epis.gafas; igual(O.revisarParte(p).faltanEpis.join(), 'gafas');
  igual(O.revisarParte({ sinTension: false, riesgos: { polvo: 1 }, epis: { mascarilla: 1 } }).ok, true, 'sin tensión no aplica');
  igual(O.REGLAS.length, 5); igual(O.REPOSICION.length, 4);
});
caso('Antes de tapar: lista con todo marcado y una foto; el baño pide además los volúmenes', function () {
  var todo = {}; O.CONTROL_TAPAR.forEach(function (c) { todo[c.clave] = true; });
  var e = O.estadoTapar([{ checks: todo, fotos: ['a'] }, { checks: todo, fotos: [] }, { esBano: true, checks: todo, fotos: ['b'] }]);
  igual(e.total, 3); igual(e.listas, 1); igual(e.sinFotos, 1); igual(e.pendientes[1].faltan.join(), 'volumen'); igual(e.todo, false);
});

console.log('\nObras · cuadro y baño (tanda 3)');
caso('Cuadro: IGA, protector y 2 diferenciales con 7 automáticos = 15 módulos; en filas de 12 caben en 2', function () {
  var g = [{ circuitos: [{ id: 'C1', pia: 10 }, { id: 'C3', pia: 25 }, { id: 'C4', pia: 20 }, { id: 'C10', pia: 16 }] }, { circuitos: [{ id: 'C2', pia: 16 }, { id: 'C5', pia: 16 }, { id: 'C9', pia: 25 }] }];
  var m = O.montajeCuadro({ iga: 40, sobretensiones: true, grupos: g, porFila: 12 });
  igual(m.ocupados, 15); igual(m.nFilas, 2); igual(m.filas[1][0].clave, 'id2', 'el ID2 empieza fila con sus automáticos'); igual(m.reserva, 9);
  igual(O.montajeCuadro({ iga: 40, sobretensiones: true, grupos: g, porFila: 18 }).nFilas, 1);
});
caso('Cortocircuito: 6 kA en origen y DI de 16 mm² y 15 m → 3,2 kA; IGA de 4,5 kA vale', function () {
  // R = 2·15/(56·16) = 0,0335 Ω; Z0 = 230/6000 = 0,0383 Ω; Icc = 230/(0,0383+0,0335) = 3,20 kA
  var c = O.iccCuadro({ iccOrigen: 6, longitud: 15, s: 16 }); igual(c.icc, 3.2, 'Icc', 0.01);
  var p = O.comprobarPoderCorte(c.icc, 4.5, 4.5); igual(p.okIga, true); igual(p.okPia, true);
  igual(O.comprobarPoderCorte(7, 6, 6).okIga, false, '7 kA pide IGA de 10 kA'); igual(O.comprobarPoderCorte(null, 3, 6).okIga, false, 'mínimo 4,5 kA');
});
caso('Baño con plato: 0,4 m → volumen 2 (no se permite la base); 0,9 m → volumen 3; 3,1 m → fuera', function () {
  igual(O.volumenBano({ tipo: 'plato', d: 0.4, h: 1.1 }).vol, 2); igual(O.volumenBano({ tipo: 'plato', d: 0.9, h: 1.1 }).vol, 3); igual(O.volumenBano({ tipo: 'plato', d: 3.1, h: 1 }).vol, null);
  igual(O.volumenBano({ tipo: 'banera', d: 0, h: 1.5, dentro: true }).vol, 1, 'encima de la bañera'); igual(O.volumenBano({ tipo: 'banera', d: 0, h: 0.3, dentro: true }).vol, 0);
  igual(O.permitidoBano('base', 2).ok, false); igual(O.permitidoBano('base', 3).ok, 'cond'); igual(O.permitidoBano('luminaria', 1).ok, false); igual(O.permitidoBano('calentador', 1).ok, 'cond');
});
caso('Baño: techo de 2,8 m; sobre el volumen 1 hasta 2,8 m es volumen 2; ducha sin plato con difusor móvil, 1,2 m', function () {
  igual(O.volumenBano({ tipo: 'plato', d: 0, h: 2.6, techo: 2.8, dentro: true }).vol, 2); igual(O.volumenBano({ tipo: 'plato', d: 0, h: 2.9, techo: 2.8, dentro: true }).vol, null);
  igual(O.volumenBano({ tipo: 'sinPlatoMovil', d: 1.0, h: 1 }).vol, 1); igual(O.volumenBano({ tipo: 'sinPlatoMovil', d: 1.5, h: 1 }).vol, 2); igual(O.volumenBano({ tipo: 'sinPlatoFijo', d: 1.0, h: 1 }).vol, 2);
  igual(O.volumenBano({ tipo: 'sinPlatoMovil', d: 0.5, h: 0.03 }).vol, 0);
});

console.log('\nObras · verificar y entregar (tanda 4)');
caso('Calibración: hecha el 15-ene-2026 cada 12 meses → caduca el 15-ene-2027; el 23-dic quedan 23 días', function () {
  var e = O.estadoEquipo({ ultima: '2026-01-15', meses: 12 }, '2026-12-23'); igual(e.proxima, '2027-01-15'); igual(e.dias, 23); igual(e.estado, 'pronto');
  igual(O.estadoEquipo({ ultima: '2025-11-30', meses: 12 }, '2026-12-23').estado, 'caducado'); igual(O.estadoEquipo({ ultima: '' }, '2026-12-23').estado, 'sin');
  igual(O.sumarMeses('2026-01-31', 1), '2026-02-28', 'fin de mes'); igual(O.EQUIPOS_MINIMOS.length, 10, 'ITC-BT-03, apéndice I');
});
caso('Consulta del REBT: 52 ITC; «27» y «baño» dan la ITC-BT-27; «tubos» da la 21', function () {
  igual(O.ITC.length, 52); igual(O.buscarITC('27')[0].n, 27); igual(O.buscarITC('ITC-BT-15')[0].n, 15); igual(O.buscarITC('baño')[0].n, 27);
  igual(O.buscarITC('tubos').some(function (x) { return x.n === 21; }), true); igual(O.buscarITC('').length, 52); igual(O.buscarITC('')[0].n, 1, 'sin buscar, en orden');
});
caso('Entrega: pendiente sin hoja de verificaciones, con fallos o con equipos caducados', function () {
  igual(O.listoParaEntregar({}).ok, false);
  igual(O.listoParaEntregar({ verif: { malos: [], pend: 0 } }).ok, true);
  igual(O.listoParaEntregar({ verif: { malos: ['C2'], pend: 0 } }).faltan.length, 1);
  igual(O.listoParaEntregar({ verif: { malos: [], pend: 0 }, equiposCaducados: 1, fasesSinHacer: [8] }).faltan.length, 2);
});

console.log('\n' + hechos + ' casos bien, ' + fallos + ' fallos.');
process.exit(fallos ? 1 : 0);
