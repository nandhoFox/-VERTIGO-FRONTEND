import { clearSessionCsrf, getPermissions, getSession, logout } from "../services/authService.js";
import { dashboardForSession } from "../config/access.js";

const loginUrl = new URL("../../pages/login.html", import.meta.url);
const status = document.getElementById("indexStatus");
const logoutButton = document.getElementById("indexLogout");

function goToLogin() {
    location.replace(loginUrl.href);
}

async function initializeIndex() {
    try {
        const user = await getSession();
        if (user.requiere_cambio_password) {
            goToLogin();
            return;
        }

        logoutButton.hidden = false;
        const permissions = await getPermissions();
        const dashboard = dashboardForSession(user, permissions);
        if (!dashboard) {
            status.textContent =
                "Sesión validada. El acceso a los módulos está pendiente de la asignación aprobada de roles y permisos.";
            return;
        }
        location.replace(dashboard);
    } catch (error) {
        if (error.status === 401) {
            clearSessionCsrf();
            goToLogin();
        } else {
            status.textContent = error.message || "No fue posible validar la sesión y los permisos.";
        }
    }
}

logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
        await logout();
        goToLogin();
    } catch (error) {
        if (error.status === 401) {
            clearSessionCsrf();
            goToLogin();
        } else {
            status.textContent = error.message || "No fue posible cerrar la sesión.";
        }
    } finally {
        logoutButton.disabled = false;
    }
});

void initializeIndex();
