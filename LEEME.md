# Caja del instalador

Web para el móvil, sin conexión (PWA), con cinco herramientas para el día a día del instalador eléctrico:

1. **Secciones**: sección por intensidad admisible y por caída de tensión, y cuál manda (monofásico o trifásico, cobre o aluminio, método, temperatura y agrupamiento).
2. **Protecciones**: calibre del automático o fusible con IB ≤ In ≤ Iz e I2 ≤ 1,45·Iz.
3. **Vivienda**: grado de electrificación, circuitos C1 a C13, puntos mínimos por estancia y previsión de un edificio.
4. **Presupuesto**: puntos, circuitos y metros → materiales, mano de obra e IVA, con PDF para el cliente. Precios editables.
5. **Verificar**: hoja de verificaciones para rellenar en obra y sacar en PDF, como base para el CIE.

Cada cifra reglamentaria lleva su referencia. Las fuentes están en [FUENTES.md](FUENTES.md).

## Privacidad

Todo se guarda en el almacenamiento del navegador del propio móvil. No hay servidor ni envíos.

## Cómo probarla en el ordenador

```powershell
python -m http.server 8800 --bind 127.0.0.1 --directory .
```

Y abrir http://127.0.0.1:8800. Para instalarla en el móvil hay que publicarla en una dirección https (por ejemplo, GitHub Pages) y elegir «Añadir a pantalla de inicio».

## Pruebas

```powershell
node pruebas/pruebas.js
```

25 casos: los ejemplos resueltos del Anexo 2 de la guía, valores de tabla y casos hechos a mano.

## Archivos

- `index.html`, `estilos.css`, `app.js`: la interfaz.
- `motor.js`: tablas y cálculos (lo usan la web y las pruebas).
- `sw.js`, `manifest.webmanifest`, `iconos/`: lo que la hace instalable y sin conexión.
- `herramientas/iconos.py`: dibuja los iconos.
