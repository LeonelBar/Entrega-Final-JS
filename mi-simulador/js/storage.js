const CLAVE_STORAGE_CATALOGO = "superArcade_catalogo_final";
const CLAVE_STORAGE_CARRITO = "superArcade_carrito_final";

function guardarCatalogoStorage(lista) {
    localStorage.setItem(CLAVE_STORAGE_CATALOGO, JSON.stringify(lista));
}

function leerCatalogoStorage() {
    const dato = localStorage.getItem(CLAVE_STORAGE_CATALOGO);
    return dato ? JSON.parse(dato) : null;
}

function guardarCarritoStorage(carrito) {
    localStorage.setItem(CLAVE_STORAGE_CARRITO, JSON.stringify(carrito));
}

function leerCarritoStorage() {
    const dato = localStorage.getItem(CLAVE_STORAGE_CARRITO);
    return dato ? JSON.parse(dato) : [];
}

function borrarClaveStorage(clave) {
    localStorage.removeItem(clave);
}

function vaciarStorageSuperArcade() {
    localStorage.removeItem(CLAVE_STORAGE_CATALOGO);
    localStorage.removeItem(CLAVE_STORAGE_CARRITO);
}