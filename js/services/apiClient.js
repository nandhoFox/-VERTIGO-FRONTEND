import { getApiOrigin } from "../config/api.js";

const csrfStorageKey = "vertigo.csrf";
let sessionCsrfToken = null;
let csrfStorageAvailable = true;

function readCsrfToken() {
    const apiOrigin = new URL(getApiOrigin());
    if (apiOrigin.hostname === location.hostname) {
        const cookieName = apiOrigin.protocol === "https:" ? "__Host-vertigo_csrf" : "vertigo_csrf_dev";
        const prefix = `${cookieName}=`;
        const cookie = document.cookie.split("; ").find(value => value.startsWith(prefix));
        if (cookie) return cookie.slice(prefix.length);
    }
    if (sessionCsrfToken) return sessionCsrfToken;
    try {
        return sessionStorage.getItem(csrfStorageKey);
    } catch {
        csrfStorageAvailable = false;
        throw new Error("El almacenamiento de esta pestaña no está disponible para el token CSRF.");
    }
}

export function rememberCsrfToken(token) {
    sessionCsrfToken = token;
    try {
        sessionStorage.setItem(csrfStorageKey, token);
    } catch {
        csrfStorageAvailable = false;
    }
}

export function clearSessionCsrf() {
    sessionCsrfToken = null;
    try {
        sessionStorage.removeItem(csrfStorageKey);
    } catch {
        csrfStorageAvailable = false;
    }
}

export function canPersistCsrf() {
    return csrfStorageAvailable;
}

export async function apiFetch(path, { method = "GET", headers, body, csrfToken } = {}) {
    if (typeof path !== "string" || !path.startsWith("/api/") || path.includes("\\") || path.includes("#")) {
        throw new TypeError("La ruta de la API debe comenzar con /api/.");
    }
    if (typeof method !== "string" || !["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"].includes(method.toUpperCase())) {
        throw new TypeError("El método HTTP no está admitido.");
    }

    const origin = getApiOrigin();
    const url = new URL(path, origin);
    if (url.origin !== origin || !url.pathname.startsWith("/api/")) {
        throw new TypeError("La ruta de la API no es válida.");
    }
    const requestMethod = method.toUpperCase();
    const requestHeaders = new Headers(headers);
    if (requestHeaders.has("X-CSRF-Token")) {
        throw new TypeError("El token CSRF debe proporcionarse mediante la opción csrfToken.");
    }
    const unsafe = requestMethod !== "GET" && requestMethod !== "HEAD";
    const sessionToken = unsafe && csrfToken === undefined;
    if (unsafe) {
        const token = sessionToken ? readCsrfToken() : csrfToken;
        if (typeof token !== "string" || !token) {
            throw new Error("El token CSRF de esta pestaña no está disponible. Vuelve a la pestaña donde iniciaste sesión.");
        }
        requestHeaders.set("X-CSRF-Token", token);
    }

    const response = await fetch(url.href, {
        method: requestMethod,
        credentials: "include",
        cache: "no-store",
        redirect: "error",
        headers: requestHeaders,
        body
    });
    if (sessionToken && response.status === 401) clearSessionCsrf();
    return response;
}
