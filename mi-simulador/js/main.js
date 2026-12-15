const RUTA_CATALOGO_JSON = "./data/catalogo.json";
const RUTA_PORTADA_DEFECTO = "assets/port.jpg";
const COTIZACION_REFERENCIA_ARS = 1450;

class Juego {
    constructor(id, nombre, precio, stock, imagen = RUTA_PORTADA_DEFECTO) {
        this.id = id;
        this.nombre = nombre;
        this.precio = Number(precio);
        this.stock = Number(stock);
        this.imagen = imagen;
    }

    tieneStock(cantidadSolicitada = 1) {
        return this.stock >= cantidadSolicitada;
    }

    venderUnidad(cantidadSolicitada = 1) {
        if (this.tieneStock(cantidadSolicitada)) {
            this.stock -= cantidadSolicitada;
            return true;
        }
        return false;
    }

    mostrarInfo() {
        return `${this.nombre} - Precio: $${this.precio} (Stock: ${this.stock})`;
    }
}

let catalogoSuperArcade = [];
let carritoCompras = [];

const formJuego = document.querySelector("#form-juego");
const inputNombre = document.getElementById("input-nombre");
const inputPrecio = document.getElementById("input-precio");
const inputStock = document.getElementById("input-stock");
const inputBuscar = document.querySelector("#input-buscar");
const contenedor = document.querySelector("#contenedor");
const contenedorCarrito = document.querySelector("#contenedor-carrito");
const estadoCarga = document.getElementById("estado-carga");
const feedbackVisual = document.getElementById("feedback-visual");
const avisoComplementario = document.getElementById("aviso-complementario");
const cantidadCarritoTexto = document.getElementById("cantidad-carrito");
const totalCarritoTexto = document.getElementById("total-carrito");
const btnConfirmarCompra = document.getElementById("btn-confirmar-compra");
const btnVaciarCarrito = document.getElementById("btn-vaciar-carrito");
const btnRecargarJson = document.getElementById("btn-recargar-json");
const btnVaciarStorage = document.getElementById("btn-vaciar-storage");

function notificarToast(texto, tipo = "info") {
    const colores = {
        exito: "linear-gradient(135deg, #059669, #10b981)",
        error: "linear-gradient(135deg, #be123c, #f43f5e)",
        info: "linear-gradient(135deg, #1d4ed8, #0284c7)"
    };

    if (typeof Toastify === "function") {
        Toastify({
            text: texto,
            duration: 3000,
            gravity: "top",
            position: "right",
            stopOnFocus: true,
            style: {
                background: colores[tipo] ?? colores.info,
                borderRadius: "8px",
                fontWeight: "bold"
            }
        }).showToast();
    }
}

function mostrarFeedback(mensaje, esAlerta = false, tipoToast = null) {
    feedbackVisual?.classList.toggle("alerta", esAlerta);
    if (feedbackVisual) {
        feedbackVisual.textContent = mensaje ?? "Acción completada.";
    }

    const tipoFinal = tipoToast ?? (esAlerta ? "error" : "info");
    if (mensaje) {
        notificarToast(mensaje, tipoFinal);
    }
}

function setEstadoCarga(texto) {
    if (estadoCarga) {
        estadoCarga.textContent = texto ?? "";
    }
}

function mostrarAvisoComplementario(mensaje) {
    const destino = avisoComplementario ?? feedbackVisual;
    if (destino) {
        destino.textContent = mensaje;
    }
}

function rehidratarCatalogo(datos) {
    const listaSegura = Array.isArray(datos) ? datos : [];

    return listaSegura.map((item) => {
        const { id, nombre, precio, stock, imagen } = item ?? {};
        return new Juego(
            id,
            nombre ?? "Sin título",
            precio ?? 0,
            stock ?? 0,
            imagen || RUTA_PORTADA_DEFECTO
        );
    });
}

async function obtenerCatalogoDesdeJson(ruta = RUTA_CATALOGO_JSON) {
    const respuesta = await fetch(ruta);
    if (!respuesta.ok) {
        throw new Error(`Error HTTP ${respuesta.status} al leer ${ruta}`);
    }

    const datos = await respuesta.json();
    if (!Array.isArray(datos)) {
        throw new Error("El formato del JSON no corresponde a un listado de juegos.");
    }

    return rehidratarCatalogo(datos);
}

async function inicializarCatalogo(forzarDesdeJson = false) {
    setEstadoCarga("Cargando productos…");
    mostrarFeedback("Cargando productos desde ./data/catalogo.json...", false, "info");

    try {
        const guardadoLocal = leerCatalogoStorage();

        if (guardadoLocal && !forzarDesdeJson) {
            catalogoSuperArcade = rehidratarCatalogo(guardadoLocal);
        } else {
            catalogoSuperArcade = await obtenerCatalogoDesdeJson(RUTA_CATALOGO_JSON);
            guardarCatalogoStorage(catalogoSuperArcade);
        }

        carritoCompras = leerCarritoStorage();
        actualizarVistaActual();
        mostrarFeedback("Productos cargados con éxito", false, "exito");
    } catch (error) {
        mostrarFeedback(
            `No se pudieron cargar los productos (${error?.message ?? "error de red"}).`,
            true,
            "error"
        );
    } finally {
        setEstadoCarga("");
    }
}

function calcularTotalCarrito() {
    return carritoCompras.reduce((acum, { precio, cantidad }) => acum + precio * cantidad, 0);
}

function calcularUnidadesCarrito() {
    return carritoCompras.reduce((acum, { cantidad }) => acum + cantidad, 0);
}

function actualizarResumenCarrito() {
    const total = calcularTotalCarrito();
    const unidades = calcularUnidadesCarrito();

    if (cantidadCarritoTexto) {
        cantidadCarritoTexto.textContent = String(unidades);
    }
    if (totalCarritoTexto) {
        totalCarritoTexto.textContent = `$${total.toLocaleString("es-AR")}`;
    }
}

function renderizarCatalogo(listaJuegos) {
    if (!contenedor) return;

    if (listaJuegos.length === 0) {
        contenedor.innerHTML = `<p>No se encontraron juegos con ese criterio.</p>`;
        return;
    }

    contenedor.innerHTML = listaJuegos
        .map(({ id, nombre, precio, stock, imagen }) => {
            const claseStock = stock === 0 ? "sin-stock" : "";
            const etiquetaStock = stock > 0 ? `Stock: ${stock}` : "Sin stock";
            const portada = imagen || RUTA_PORTADA_DEFECTO;
            const sinDisponibilidad = stock === 0 ? "disabled" : "";

            return `
            <article class="tarjeta-juego ${claseStock}" data-id="${id}">
                <img
                    src="${portada}"
                    alt="Portada de ${nombre}"
                    class="portada-juego"
                    onerror="this.onerror=null; this.src='${RUTA_PORTADA_DEFECTO}';"
                />
                <h3>${nombre}</h3>
                <p>Precio: $${precio.toLocaleString("es-AR")}</p>
                <p>${etiquetaStock}</p>
                <div class="acciones-tarjeta">
                    <button type="button" class="btn btn-agregar-carrito" data-id="${id}" ${sinDisponibilidad}>
                        Agregar al carrito
                    </button>
                    <button type="button" class="btn-eliminar" data-id="${id}">Eliminar</button>
                </div>
            </article>
        `;
        })
        .join("");

    asociarEventosTarjetas();
}

function renderizarCarrito() {
    if (!contenedorCarrito) return;

    if (carritoCompras.length === 0) {
        contenedorCarrito.innerHTML = `<p>El carrito está vacío. Agregá un juego para comprar.</p>`;
        return;
    }

    contenedorCarrito.innerHTML = carritoCompras
        .map(({ id, nombre, precio, cantidad }) => {
            const subtotal = precio * cantidad;
            return `
            <div class="item-carrito" data-id="${id}">
                <p class="item-carrito-titulo">${nombre}</p>
                <p class="item-carrito-detalle">
                    $${precio.toLocaleString("es-AR")} x ${cantidad} = $${subtotal.toLocaleString("es-AR")}
                </p>
                <div class="controles-cantidad">
                    <button type="button" class="btn btn-mini btn-sumar" data-id="${id}">+</button>
                    <button type="button" class="btn btn-mini btn-secundario btn-restar" data-id="${id}">-</button>
                    <button type="button" class="btn btn-mini btn-peligro btn-quitar-item" data-id="${id}">Quitar</button>
                </div>
            </div>
        `;
        })
        .join("");

    asociarEventosCarrito();
}

function agregarAlCarrito(idSeleccionado) {
    const juegoEncontrado = catalogoSuperArcade.find(({ id }) => id === idSeleccionado);
    if (!juegoEncontrado) return;

    const itemExistente = carritoCompras.find(({ id }) => id === idSeleccionado);
    const cantidadActual = itemExistente ? itemExistente.cantidad : 0;

    if (!juegoEncontrado.tieneStock(cantidadActual + 1)) {
        mostrarFeedback(
            `No hay más stock disponible de "${juegoEncontrado.nombre}".`,
            true,
            "error"
        );
        return;
    }

    if (itemExistente) {
        carritoCompras = carritoCompras.map((item) =>
            item.id === idSeleccionado ? { ...item, cantidad: item.cantidad + 1 } : item
        );
    } else {
        const { id, nombre, precio } = juegoEncontrado;
        carritoCompras = [...carritoCompras, { id, nombre, precio, cantidad: 1 }];
    }

    guardarCarritoStorage(carritoCompras);
    actualizarVistaActual();
    mostrarFeedback(`"${juegoEncontrado.nombre}" agregado al carrito.`, false, "exito");
}

function cambiarCantidadCarrito(idJuego, variacion) {
    const juegoCatalogo = catalogoSuperArcade.find(({ id }) => id === idJuego);
    const itemCarrito = carritoCompras.find(({ id }) => id === idJuego);
    if (!itemCarrito) return;

    const nuevaCantidad = itemCarrito.cantidad + variacion;

    if (nuevaCantidad <= 0) {
        carritoCompras = carritoCompras.filter(({ id }) => id !== idJuego);
        guardarCarritoStorage(carritoCompras);
        actualizarVistaActual();
        mostrarFeedback(`Se quitó "${itemCarrito.nombre}" del carrito.`, false, "info");
        return;
    }

    if (variacion > 0 && juegoCatalogo && !juegoCatalogo.tieneStock(nuevaCantidad)) {
        mostrarFeedback(
            `Stock máximo alcanzado para "${itemCarrito.nombre}" (${juegoCatalogo.stock}).`,
            true,
            "error"
        );
        return;
    }

    carritoCompras = carritoCompras.map((item) =>
        item.id === idJuego ? { ...item, cantidad: nuevaCantidad } : item
    );

    guardarCarritoStorage(carritoCompras);
    actualizarVistaActual();
}

function confirmarCompra() {
    if (carritoCompras.length === 0) {
        mostrarFeedback("Agregá al menos un juego al carrito antes de confirmar la compra.", true, "error");
        return;
    }

    try {
        carritoCompras.forEach(({ id, nombre, cantidad }) => {
            const juegoReal = catalogoSuperArcade.find((juego) => juego.id === id);
            if (!juegoReal || !juegoReal.venderUnidad(cantidad)) {
                throw new Error(`Stock insuficiente para "${nombre}".`);
            }
        });

        const totalPagado = calcularTotalCarrito();
        carritoCompras = [];
        guardarCatalogoStorage(catalogoSuperArcade);
        guardarCarritoStorage(carritoCompras);
        actualizarVistaActual();

        mostrarFeedback(
            `¡Compra confirmada por $${totalPagado.toLocaleString("es-AR")}! Stock actualizado.`,
            false,
            "exito"
        );
    } catch (error) {
        mostrarFeedback(
            `No se pudo confirmar la compra (${error?.message ?? "verificá el stock"}).`,
            true,
            "error"
        );
    }
}

function asociarEventosTarjetas() {
    const botonesAgregar = contenedor.querySelectorAll(".btn-agregar-carrito");
    botonesAgregar.forEach((boton) => {
        boton.addEventListener("click", () => {
            const idSeleccionado = Number(boton.dataset.id);
            agregarAlCarrito(idSeleccionado);
        });
    });

    const botonesEliminar = contenedor.querySelectorAll(".btn-eliminar");
    botonesEliminar.forEach((boton) => {
        boton.addEventListener("click", () => {
            const idEliminar = Number(boton.dataset.id);
            const juegoObjetivo = catalogoSuperArcade.find(({ id }) => id === idEliminar);

            catalogoSuperArcade = catalogoSuperArcade.filter(({ id }) => id !== idEliminar);
            carritoCompras = carritoCompras.filter(({ id }) => id !== idEliminar);
            guardarCatalogoStorage(catalogoSuperArcade);
            guardarCarritoStorage(carritoCompras);
            actualizarVistaActual();

            if (juegoObjetivo) {
                mostrarFeedback(
                    `Se eliminó "${juegoObjetivo.nombre}" del catálogo.`,
                    false,
                    "info"
                );
            }
        });
    });
}

function asociarEventosCarrito() {
    contenedorCarrito.querySelectorAll(".btn-sumar").forEach((boton) => {
        boton.addEventListener("click", () => cambiarCantidadCarrito(Number(boton.dataset.id), 1));
    });

    contenedorCarrito.querySelectorAll(".btn-restar").forEach((boton) => {
        boton.addEventListener("click", () => cambiarCantidadCarrito(Number(boton.dataset.id), -1));
    });

    contenedorCarrito.querySelectorAll(".btn-quitar-item").forEach((boton) => {
        boton.addEventListener("click", () => {
            const idQuitar = Number(boton.dataset.id);
            const itemObjetivo = carritoCompras.find(({ id }) => id === idQuitar);
            carritoCompras = carritoCompras.filter(({ id }) => id !== idQuitar);
            guardarCarritoStorage(carritoCompras);
            actualizarVistaActual();
            if (itemObjetivo) {
                mostrarFeedback(`"${itemObjetivo.nombre}" quitado del carrito.`, false, "info");
            }
        });
    });
}

function actualizarVistaActual() {
    const termino = (inputBuscar?.value ?? "").trim().toLowerCase();
    const listaFiltrada = catalogoSuperArcade.filter(({ nombre }) =>
        nombre.toLowerCase().includes(termino)
    );
    renderizarCatalogo(listaFiltrada);
    renderizarCarrito();
    actualizarResumenCarrito();
}

formJuego?.addEventListener("submit", (evento) => {
    evento.preventDefault();

    try {
        const nombreLimpio = (inputNombre?.value ?? "").trim();
        const precioNum = Number(inputPrecio?.value ?? 0);
        const stockNum = Number(inputStock?.value ?? 0);

        if (!nombreLimpio || Number.isNaN(precioNum) || precioNum <= 0) {
            throw new Error("Ingresá un nombre válido y un precio mayor a 0.");
        }

        const nuevoId =
            catalogoSuperArcade.length > 0
                ? Math.max(...catalogoSuperArcade.map(({ id }) => id)) + 1
                : 1;

        const nuevoJuego = new Juego(nuevoId, nombreLimpio, precioNum, stockNum);
        catalogoSuperArcade = [...catalogoSuperArcade, nuevoJuego];
        guardarCatalogoStorage(catalogoSuperArcade);

        if (inputBuscar) {
            inputBuscar.value = "";
        }
        actualizarVistaActual();
        mostrarFeedback(
            `Se agregó "${nuevoJuego.nombre}" ($${nuevoJuego.precio}) al catálogo.`,
            false,
            "exito"
        );
    } catch (error) {
        mostrarFeedback(
            `No se pudo completar la acción (${error?.message ?? "intentá de nuevo"}).`,
            true,
            "error"
        );
    } finally {
        formJuego.reset();
        if (inputStock) {
            inputStock.value = "5";
        }
        inputNombre?.focus();
    }
});

inputBuscar?.addEventListener("keyup", () => {
    const termino = (inputBuscar?.value ?? "").trim().toLowerCase();
    const filtrados = catalogoSuperArcade.filter(({ nombre }) =>
        nombre.toLowerCase().includes(termino)
    );

    renderizarCatalogo(filtrados);
    if (feedbackVisual) {
        feedbackVisual.classList.remove("alerta");
        feedbackVisual.textContent = termino
            ? `Filtrando por "${(inputBuscar?.value ?? "").trim()}": ${filtrados.length} juego(s).`
            : `Mostrando todo el catálogo (${catalogoSuperArcade.length} juegos).`;
    }
});

btnConfirmarCompra?.addEventListener("click", confirmarCompra);

btnVaciarCarrito?.addEventListener("click", () => {
    borrarClaveStorage(CLAVE_STORAGE_CARRITO);
    carritoCompras = [];
    actualizarVistaActual();
    mostrarFeedback("Carrito vaciado.", false, "info");
});

btnRecargarJson?.addEventListener("click", () => {
    vaciarStorageSuperArcade();
    carritoCompras = [];
    inicializarCatalogo(true);
});

btnVaciarStorage?.addEventListener("click", () => {
    vaciarStorageSuperArcade();
    carritoCompras = [];
    inicializarCatalogo(true);
    mostrarFeedback("Storage vaciado correctamente.", false, "info");
});

setTimeout(() => {
    mostrarAvisoComplementario(
        `🔔 Cotización de referencia hoy: $${COTIZACION_REFERENCIA_ARS} ARS — ¡Catálogo PS2 listo!`
    );
}, 2500);

inicializarCatalogo(false);