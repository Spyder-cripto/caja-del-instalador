# Fuentes de la Caja del instalador

Comprobadas el 23-dic-2026 sobre los documentos oficiales (no escritas de memoria).

## Documentos consultados

| Documento | Edición | De dónde |
|---|---|---|
| REBT, RD 842/2002, texto consolidado | BOE-A-2002-18099 | boe.es/buscar/pdf/2002/BOE-A-2002-18099-consolidado.pdf |
| Guía BT-14 (LGA) | sep-03, rev. 1 | industria.gob.es, guías técnicas de baja tensión |
| Guía BT-19 (instalaciones interiores) | feb-09, rev. 2 | ídem |
| Guía BT-22 (sobreintensidades) | oct-05, rev. 1 | ídem |
| Guía BT-25 (viviendas, circuitos) | jul-12, rev. 2 | ídem |
| Guía BT-26 (viviendas, prescripciones) | sep-03, rev. 1 | ídem |
| Guía, Anexo 2 (caídas de tensión) | feb-2026, rev. 2 | ídem |
| Guía, Anexo 4 (verificaciones) | sep-03, rev. 1 | ídem |
| Ley 37/1992 del IVA, art. 91.Uno.2.10.º | consolidada | boe.es (BOE-A-1992-28740) |

## Dónde se usa cada cifra

| Dato | Referencia |
|---|---|
| Intensidades admisibles, cobre, 40 °C (columnas 1 a 11) | ITC-BT-19, Tabla 1 (BOE) |
| Intensidades admisibles, cobre, 2004 (columnas 2 a 13) | Guía BT-19, Tabla A (UNE 20460-5-523:2004, A.52-1 bis) |
| Aluminio en tubo y enterrado; cobre enterrado bajo tubo | Guía BT-14, Tablas A y B |
| Factores de agrupamiento | Guía BT-19, Tabla E |
| Caída: 3 % vivienda; 3 % alumbrado y 5 % otros; 4,5/6,5 % con trafo propio | ITC-BT-19 ap. 2.2.2 |
| Caída en DI: 0,5 / 1 / 1,5 %; DI mínimo 6 mm² | ITC-BT-15 ap. 3 |
| Caída en LGA: 0,5 / 1 %; mínimo 10 mm² Cu o 16 mm² Al | ITC-BT-14 ap. 3 |
| Fórmulas de sección y conductividades γ (48 y 44 Cu; 30 y 28 Al) | Guía Anexo 2, fórmulas [15] y [16], Tabla 3 |
| IB ≤ In ≤ Iz e I2 ≤ 1,45·Iz; I2 de PIA, automático industrial y fusible gG | Guía BT-22 ap. 433 |
| Grados de electrificación; 5.750 W y 9.200 W | ITC-BT-10 ap. 2 |
| Escalones de potencia e IGA (25, 32, 40, 50, 63 A) | Guía BT-25, Tabla A |
| Circuitos C1 a C13, Fs, Fu, PIA, secciones, tubos | ITC-BT-25, Tabla 1 y ap. 2.3 |
| Puntos mínimos por estancia | ITC-BT-25, Tabla 2 |
| Un diferencial por cada cinco circuitos | ITC-BT-25 ap. 2.3.2 |
| Coeficiente de simultaneidad de viviendas; locales y garajes | ITC-BT-10, Tabla 1 y ap. 3 |
| Aislamiento: 250 V/0,25 MΩ; 500 V/0,5 MΩ; 1.000 V/1 MΩ; regla de los 100 m | ITC-BT-19 ap. 2.9, Tabla 3 |
| RA·Ia ≤ U; 50 V, o 24 V en local conductor | ITC-BT-24 ap. 4.1.2 e ITC-BT-18 ap. 9 |
| Diferencial: ½·IΔn no dispara; < 200 / 150 / 40 ms; fuga ≤ ½·IΔn | Guía Anexo 4 ap. 2.8 b) y 2.6 |
| Tierra práctica 37 Ω (15 Ω con pararrayos) | Guía BT-26 ap. 3 |
| IVA del 10 %: requisitos y materiales ≤ 40 % de la base | Ley 37/1992, art. 91.Uno.2.10.º |

## Sin confirmar con una tabla oficial (marcado también en la app)

- **Factor por temperatura**: se calcula con la regla de la norma, k = √((Tmáx − T)/(Tmáx − Tref)), Tref 40 °C al aire y 25 °C enterrado. Las guías no publican la tabla de factores.
- **Aluminio**: solo hay dato oficial para unipolares XLPE en tubo (método B, 16 a 185 mm²) y enterrados bajo tubo. En monofásico se usa el valor de 3 conductores cargados (del lado de la seguridad). La guía da 372 A para 240 mm² en tubo, valor que no encaja con la serie; no se usa.
- **Agrupamiento** con 5, 7, 8, 10… circuitos: se toma la columna siguiente de la tabla.
- **Continuidad**: el REBT no fija un valor en viviendas; la app enseña ρ·L/S como orientación.
- **C13 (recarga de vehículo)**: potencia, bases y calibre según la ITC-BT-52, que la app no calcula.
- **Precios del presupuesto**: estimados, calibrados con el presupuesto del 23-dic.

## Detalles de las tablas

- La Guía Anexo 2 escribe «25,3 mm²» en el ejemplo 5 (35 m); la cuenta exacta es 25,36. La prueba lo admite.
- En la Tabla 1 del BOE, el método «A» es el A1 de la norma y el «B» es el B1.
- Con 3 tomas, el C4 da 22,3 A frente a un automático de 20 A. La propia tabla lo resuelve con la nota (8) (fusible o automático de 16 A en cada base, o circuitos independientes), y la Guía BT-25 recomienda los circuitos independientes. La app lo muestra como aviso.
