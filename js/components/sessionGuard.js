import { clearSessionCsrf, getPermissions, getSession } from "../services/authService.js";
import { canAccessPage, dashboardForSession, pageIdForUrl, roleForSession } from "../config/access.js";
import { initNavigation } from "./navigation.js";

const loginUrl = new URL("../../pages/login.html", import.meta.url);
let verifiedContext = null;

function goToLogin(reason) {
    const url = new URL(loginUrl);
    url.searchParams.set("reason", reason);
    location.replace(url.href);
}

async function guardPage() {
    try {
        const user = await getSession();
        if (user.requiere_cambio_password) {
            goToLogin("password");
            return null;
        }
        const permissions = await getPermissions();
        const pageId = pageIdForUrl(location.href);
        const role = roleForSession(user);
        const dashboard = dashboardForSession(user, permissions);
        if (!dashboard) {
            goToLogin("access");
            return null;
        }
        if (!canAccessPage(user, permissions, pageId)) {
            location.replace(dashboard);
            return null;
        }
        verifiedContext = { user, permissions, role, pageId };
        return verifiedContext;
    } catch (error) {
        if (error.status === 401) {
            clearSessionCsrf();
            goToLogin("session");
        } else {
            goToLogin("connection");
        }
        return null;
    }
}

const accessReady = guardPage();

export function getVerifiedRole() {
    return verifiedContext ? verifiedContext.role : null;
}

export function initProtectedPage(init) {
    void accessReady.then(async context => {
        if (!context) return;
        if (document.readyState === "loading") {
            await new Promise(resolve => document.addEventListener("DOMContentLoaded", resolve, { once: true }));
        }
        try {
            init();
            initNavigation(context);
            document.body.hidden = false;
        } catch (error) {
            console.error("VERTIGO: No se pudo inicializar la vista protegida.", error);
            goToLogin("connection");
        }
    });
}
