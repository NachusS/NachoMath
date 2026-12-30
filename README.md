# 🦉 NachoMath

Web-app para **practicar cálculo mental** y **entrenar el razonamiento numérico del examen EPSO**, con el mismo diseño y las mismas funciones que la app de escritorio NachoMas.

Es un sitio 100 % estático (HTML + CSS + JS, sin dependencias ni servidor): se publica tal cual en **GitHub Pages**.
Acceso: [https://nachuss.github.io/nachomath/](https://nachuss.github.io/NachoMath/)

## Qué incluye

### 🎮 Operaciones básicas
- Sumar, restar, multiplicar, dividir y modo mixto.
- 12 niveles: los números crecen poco a poco hasta **4 dígitos** (nivel 11).
- Rondas de 10 preguntas y 3 vidas, rachas, puntos, sonidos y confeti.
- Teclado numérico en pantalla o con el teclado del ordenador.
- **Repaso de errores**: los fallos se guardan y se pueden volver a practicar.
- Progreso guardado por **nombre de jugador**, con estadísticas por operación e insignias.

### 🎓 Preparación EPSO · razonamiento numérico
- **Simulacro**: 10 preguntas, 20 minutos, 4 opciones (A–D), sin ayudas, con revisión final.
- **Entrenamiento por tipos** (10 preguntas con explicación paso a paso):
  porcentajes · variación porcentual · porcentaje inverso · proporciones y reparto · conversiones y divisas ·
  velocidad y ritmos · medias · **tablas de datos** · **gráficos de barras** · problemas combinados.
- 5 niveles EPSO que suben con tus aciertos (datos y cálculos más exigentes).
- **Calculadora en pantalla** (botón 🧮).
- Detección de tu **punto débil** y historial de simulacros.
- Las preguntas se generan al azar: nunca se agotan.

> El formato (10 preguntas, 20 min, 4 opciones, tablas y gráficos) es orientativo. Consulta siempre la convocatoria oficial de EPSO para conocer las condiciones y la puntuación mínima vigentes.

### 📱 Otros
- Funciona en móvil y ordenador, e **instalable como app** (PWA) y utilizable sin conexión.
- **Exportar / importar** el progreso (archivo `.json`) para llevarlo a otro dispositivo o navegador.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `nachomath`).
2. Sube **todo el contenido de esta carpeta** a la raíz del repositorio (incluido el archivo oculto `.nojekyll`).
   - Desde la web: *Add file → Upload files*, arrastrando las carpetas y archivos.
   - O desde la terminal:
     ```bash
     git init
     git add .
     git commit -m "NachoMath"
     git branch -M main
     git remote add origin https://github.com/TU_USUARIO/nachomath.git
     git push -u origin main
     ```
3. En el repositorio: **Settings → Pages → Build and deployment → Source: "Deploy from a branch"**,
   rama `main` y carpeta `/ (root)`. Pulsa **Save**.
4. Tras uno o dos minutos la web estará en `https://nachuss.github.io/NachoMath/`.

## Probar en local

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

(Abrir `index.html` con doble clic también funciona; solo el modo sin conexión/instalable requiere `http://` o `https://`.)

## Estructura

```
index.html              página única
css/style.css           diseño
js/app.js               juego, menús, progreso, simulacro, calculadora
js/epso.js              generador de preguntas EPSO (tablas y gráficos SVG incluidos)
sw.js, manifest.webmanifest, icon.svg, icons/   PWA (instalable y sin conexión)
.nojekyll               evita que GitHub procese el sitio con Jekyll
```

## Notas

- El progreso se guarda en el `localStorage` del navegador (por navegador y dispositivo). Si borras los datos del navegador se pierde: usa **Exportar** como copia de seguridad.
- Para añadir más tipos de problemas EPSO basta con crear un generador en `js/epso.js` y añadirlo a la lista `TYPES`.
