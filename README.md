cat << 'EOF' > README.md
# Simulador de Super-Arcade

Aplicación web interactiva de catálogo y carrito de compras temática retro PlayStation 2, desarrollada con HTML5, CSS3 y JavaScript modular.

## Características principales
- **Catálogo dinámico:** carga inicial desde `data/catalogo.json` mediante `fetch` (`async`/`await`) con respaldo y persistencia en `localStorage`.
- **Gestión de juegos:** alta de nuevos juegos desde el formulario, búsqueda en tiempo real y eliminación de tarjetas.
- **Carrito de compras:** agregado de ítems, ajuste de cantidades, cálculo de unidades y total con `reduce()`, control de stock y confirmación de compra con actualización de stock y `localStorage`.
- **Interfaz:** diseño oscuro (`dark-mode`), portadas completas en el catálogo y panel de carrito integrado sin superponer las tarjetas.

## Estructura del proyecto
- `index.html`: estructura principal de la interfaz.
- `css/style.css`: estilos generales, grilla del catálogo, portadas y carrito.
- `js/storage.js`: manejo de `localStorage` para catálogo y carrito.
- `js/main.js`: clase `Juego`, carga asincrónica, renderizado del DOM y lógica del carrito.
- `data/catalogo.json`: datos iniciales de juegos.
- `assets/`: recursos gráficos y portadas.
EOF
