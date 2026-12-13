import {
    apiFetch,
    canPersistCsrf,
    clearSessionCsrf,
    rememberCsrfToken
} from "./apiClient.js";

export { canPersistCsrf, clearSessionCsrf };

export const LOGOUT_SIGNAL_KEY = "vertigo.logout";

export class AuthError extends Error {
    constructor(message, status = 0, code = "") {
        super(message);
        this.status = status;
        this.code = code;
    }
}

async function request(path, { method = "GET", body, csrfToken } = {}) {
    const headers = {};
    if (body !== undefined) headers["Content-Type"] = "application/json";

    let response;
    try {
        response = await apiFetch(`/api/auth${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            csrfToken
        });
    } catch (error) {
        throw new AuthError(error.message || "No fue posible conectar con el backend.");
    }

    let data;
    try {
        data = await response.json();
    } catch {
        if (response.status === 429) throw new AuthError("Demasiados intentos. Inténtalo más tarde.", 429);
        throw new AuthError("El backend devolvió una respuesta inesperada.", response.status);
    }
    if (!response.ok) {
        if (response.status === 403) {
            const message = method === "GET"
                ? "La solicitud fue rechazada por el backend."
                : "La solicitud fue rechazada por el backend. Verifica el origen y el token CSRF de esta pestaña.";
            throw new AuthError(message, 403);
        }
        throw new AuthError("La solicitud no pudo completarse.", response.status, data.code || "");
    }
    if (!data || data.success !== true) throw new AuthError("El backend devolvió una respuesta inesperada.");
    return data;
}

export async function getSession() {
    const data = await request("/session");
    if (!data.user || typeof data.user.requiere_cambio_password !== "boolean") {
        throw new AuthError("El backend devolvió una sesión inválida.");
    }
    return data.user;
}

export async function getPermissions() {
    const data = await request("/permissions");
    if (!Array.isArray(data.permissions)) throw new AuthError("El backend devolvió permisos inválidos.");
    return data.permissions;
}

export async function login(usuario, password) {
    const preauth = await request("/csrf");
    if (typeof preauth.csrfToken !== "string" || !preauth.csrfToken) {
        throw new AuthError("El backend no devolvió el token CSRF.");
    }
    const data = await request("/login", {
        method: "POST",
        body: { usuario, password },
        csrfToken: preauth.csrfToken
    });
    if (typeof data.csrfToken !== "string" || !data.csrfToken) {
        throw new AuthError("El backend no devolvió el token CSRF de sesión.");
    }
    rememberCsrfToken(data.csrfToken);
}

async function authenticatedPost(path, body) {
    return request(path, { method: "POST", body });
}

export async function changePassword(currentPassword, newPassword) {
    await authenticatedPost("/change-password", { currentPassword, newPassword });
}

export async function logout(all = false) {
    await authenticatedPost(all ? "/logout-all" : "/logout");
    clearSessionCsrf();
    if (typeof window !== "undefined") {
        try {
            window.localStorage.setItem(LOGOUT_SIGNAL_KEY, "logout");
            window.localStorage.removeItem(LOGOUT_SIGNAL_KEY);
        } catch (error) {
            console.warn("VERTIGO: No se pudo comunicar el cierre de sesión a otras pestañas.", error);
        }
    }
}
