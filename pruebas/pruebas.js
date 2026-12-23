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

console.log('\n' + hechos + ' casos bien, ' + fallos + ' fallos.');
process.exit(fallos ? 1 : 0);
