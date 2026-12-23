# Caja del instalador

Web para el móvil, sin conexión (PWA), para el día a día del instalador eléctrico.

**Obras**: lleva una obra de principio a fin por las 10 fases del plan de obra: ficha de la obra, estado y control de cada fase, planning por medias jornadas, diario con horas y fotos, hoja de visita (derivación individual, tierra y cuadro existentes), esquema unifilar automático, borrador de la Memoria Técnica de Diseño y hoja de replanteo para firmar. Todo con PDF.

Además, por fases:
- **Montaje (fases 2 a 6)**: pedido de material con lo que va llegando, parte de seguridad diario con las cinco reglas (RD 614/2001), diámetro de tubos (ITC-BT-21) y registro «antes de tapar» con control y fotos de cada pared.
- **Cuadro y baño (fases 7 y 8)**: montaje del cuadro en filas, rótulos para imprimir, placa del instalador, calibre frente a sección y poder de corte; volúmenes del baño (ITC-BT-27) con lo que se permite en cada punto.
- **Verificar y entregar (fases 9 y 10)**: la hoja de «Verificar» se prepara con los datos de la obra y se guarda en ella; datos para el CIE, acta de entrega, manual para el cliente y garantía.
- **Para todas las obras**: control de calibración de los equipos de medida (ITC-BT-03) y consulta rápida de las 52 ITC.

Y cinco calculadoras que las obras aprovechan:

1. **Secciones**: sección por intensidad admisible y por caída de tensión, y cuál manda (monofásico o trifásico, cobre o aluminio, método, temperatura y agrupamiento).
2. **Protecciones**: calibre del automático o fusible con IB ≤ In ≤ Iz e I2 ≤ 1,45·Iz.
3. **Vivienda**: grado de electrificación, circuitos C1 a C13, puntos mínimos por estancia y previsión de un edificio.
4. **Presupuesto**: puntos, circuitos y metros → materiales, mano de obra e IVA, con PDF para el cliente. Precios editables.
5. **Verificar**: hoja de verificaciones para rellenar en obra y sacar en PDF, como base para el CIE.

Cada cifra reglamentaria lleva su referencia. Las fuentes están en [FUENTES.md](FUENTES.md).

## Privacidad

Todo se guarda en el almacenamiento del navegador del propio móvil (las fotos, en IndexedDB). No hay servidor ni envíos. En «Fuentes y ajustes» se puede guardar y recuperar una copia en un archivo.

## Cómo probarla en el ordenador

```powershell
python -m http.server 8800 --bind 127.0.0.1 --directory .
```

Y abrir http://127.0.0.1:8800. Para instalarla en el móvil hay que publicarla en una dirección https (por ejemplo, GitHub Pages) y elegir «Añadir a pantalla de inicio».

## Pruebas

```powershell
node pruebas/pruebas.js
```

50 casos: los ejemplos resueltos del Anexo 2 de la guía, valores de tabla, casos hechos a mano y el motor de obras (planning, reparto en diferenciales, derivación individual, replanteo, memoria, unifilar, tubos, pedido, seguridad, antes de tapar, cuadro, cortocircuito, volúmenes del baño, calibración, consulta del REBT y entrega).

## Archivos

- `index.html`, `estilos.css`, `app.js`: la interfaz.
- `motor.js`: tablas y cálculos (lo usan la web y las pruebas).
- `motor-obras.js` y `obras.js`: el apartado «Obras» (cálculos y pantalla).
- `sw.js`, `manifest.webmanifest`, `iconos/`: lo que la hace instalable y sin conexión.
- `herramientas/iconos.py`: dibuja los iconos.
