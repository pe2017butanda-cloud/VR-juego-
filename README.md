# 3.7 Desarrollo de Escenarios VR

**Instituto Tecnológico de Pachuca**
Ingeniería en Sistemas Computacionales
Graficación – 3er Seguimiento

**Docente:** Luis Alejandro Santana Valadez

**Equipo:**
- Pablo Ernesto Butanda López – 23200987
- Mario Alberto Silva López – 23200900

**Fecha:** 02/12/2026

---

## Red Dead Redemption: Atardecer en el Oeste

### Descripción del proyecto
Videojuego 3D que corre en el navegador y se puede jugar en PC o en realidad virtual con Meta Quest 3 (WebXR). Está ambientado en el pueblo de Armadillo, del primer Red Dead Redemption. El jugador sobrevive a oleadas de forajidos que van aumentando en dificultad.

### Tecnologías
- **three.js (0.160):** gráficos 3D, luces, sombras y WebXR.
- **cannon-es:** física y colisiones con edificios y objetos.
- **JavaScript (módulos ES):** lógica del juego, IA de enemigos y controles.
- **Texturas y cielo procedurales:** se generan por código (madera, tejas, piedra, carteles, cielo y nubes), sin depender de imágenes externas.

### Características principales
- **Escenario:** pueblo de Armadillo con saloon, casas con porches, letreros, faroles, barriles, pozo, bancas, árboles secos, cactus, rocas y mesetas.
- **Ciclo día/noche:** el tiempo avanza solo, del amanecer al atardecer y a la noche. Cambian el cielo, el sol y la luna, las estrellas, la niebla y las luces del pueblo. El HUD muestra la hora del juego.
- **Enemigos:** tres tipos (bandidos, fusileros y brutos), cada uno con su propio diseño y armas. Se mueven por el pueblo esquivando edificios (búsqueda de rutas) y apuntan al jugador.
- **Dificultad progresiva:** el nivel sube con el puntaje. Los enemigos ganan vida, velocidad, puntería y cadencia de disparo. Los brutos son los más resistentes.
- **Disparo a la cabeza:** un tiro a la cabeza mata de inmediato a cualquier enemigo. Los disparos al cuerpo hacen daño normal.
- **Interfaz:** barra de vida de los enemigos, puntaje, nivel, menú de pausa y pantalla de derrota con opciones.

### Controles en VR (Meta Quest 3)
| Control | Acción |
|---|---|
| Stick izquierdo | Moverse |
| Stick derecho | Mover la cámara con libertad (horizontal y vertical) |
| Pulsar stick derecho | Centrar la vista |
| Gatillo | Disparar |
| Botón Y | Pausa |

### Cómo ejecutarlo
1. Abrir la carpeta del proyecto con un servidor local (por ejemplo, Live Server en VS Code).
2. Abrir `index.html` en el navegador para jugar en PC.
3. En Meta Quest 3, abrir la misma dirección en el navegador del visor y pulsar **Enter VR**.

### Estructura
- `index.html`: página principal y tabla de controles.
- `js/main.js`: motor del juego, física, jugador y bucle principal.
- `js/town.js`: construcción del pueblo, terreno y entorno.
- `js/atmosphere.js`: cielo y ciclo día/noche.
- `js/vr.js`: modo VR, enemigos, armas, IA y HUD.
