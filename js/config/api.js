const productionApiOrigin = "https://vertigo-backend.onrender.com";

export function getApiOrigin() {
    if (location.protocol === "http:" && location.hostname === "127.0.0.1") {
        return "http://127.0.0.1:3000";
    }

    if (!productionApiOrigin) {
        throw new Error("La dirección HTTPS del backend de producción está pendiente de configuración.");
    }

    const url = new URL(productionApiOrigin);
    if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash) {
        throw new Error("La dirección del backend de producción debe ser un origen HTTPS.");
    }
    return url.origin;
}
