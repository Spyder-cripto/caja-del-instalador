"""Dibuja los iconos de la PWA: cuadrado redondeado con franjas de colores claros y un rayo."""
from PIL import Image, ImageDraw
import os, sys
dest = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'iconos')
COLS = ['#2F7DE1', '#F08A24', '#23A566', '#8A5CD6', '#E0457B']

def icono(tam, mascara=False):
    s = 4  # supermuestreo
    T = tam * s
    im = Image.new('RGBA', (T, T), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    marco = 0 if mascara else int(T * 0.04)
    radio = 0 if mascara else int(T * 0.22)
    d.rounded_rectangle([marco, marco, T - marco, T - marco], radius=radio, fill='#FFFFFF')
    # franjas diagonales suaves
    capa = Image.new('RGBA', (T, T), (0, 0, 0, 0)); dc = ImageDraw.Draw(capa)
    ancho = T / len(COLS)
    for i, c in enumerate(COLS):
        rgb = tuple(int(c[k:k + 2], 16) for k in (1, 3, 5))
        dc.rectangle([i * ancho, 0, (i + 1) * ancho + 1, T], fill=rgb + (60,))
    m = Image.new('L', (T, T), 0); ImageDraw.Draw(m).rounded_rectangle([marco, marco, T - marco, T - marco], radius=radio, fill=255)
    im.paste(capa, (0, 0), Image.composite(capa, Image.new('RGBA', (T, T)), m).split()[3])
    # círculo amarillo y rayo
    esc = 0.62 if mascara else 0.78
    c0 = T / 2; r = T * 0.30 * esc / 0.78
    d.ellipse([c0 - r, c0 - r, c0 + r, c0 + r], fill='#FFD54A', outline='#1E2A38', width=int(T * 0.02))
    k = r / 0.30 / T  # factor
    pts = [(0.53, 0.18), (0.36, 0.53), (0.49, 0.53), (0.44, 0.82), (0.66, 0.45), (0.52, 0.45), (0.58, 0.18)]
    pts = [(c0 + (x - 0.5) * T * k * 0.62, c0 + (y - 0.5) * T * k * 0.62) for x, y in pts]
    d.polygon(pts, fill='#1E2A38')
    return im.resize((tam, tam), Image.LANCZOS)

icono(192).save(os.path.join(dest, 'icono-192.png'))
icono(512).save(os.path.join(dest, 'icono-512.png'))
icono(512, True).save(os.path.join(dest, 'icono-mascara-512.png'))
print('iconos hechos')
