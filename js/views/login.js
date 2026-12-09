import {
    canPersistCsrf,
    changePassword,
    clearSessionCsrf,
    getPermissions,
    getSession,
    login,
    logout
} from "../services/authService.js";
import { dashboardForSession } from "../config/access.js";

/* referencias del DOM */

const loginForm = document.getElementById("loginForm");

const usuario = document.getElementById("usuario");
const password = document.getElementById("password");

const fUser = document.getElementById("fUser");
const fPass = document.getElementById("fPass");

const eUser = document.getElementById("eUser");
const ePass = document.getElementById("ePass");

const loginMessage = document.getElementById("loginMessage");
const submitBtn = document.getElementById("submitBtn");

const eyeBtn = document.getElementById("eyeBtn");
const eyeIcon = document.getElementById("eyeIcon");

const themeBtn = document.getElementById("themeBtn");
const themeIcon = document.getElementById("themeIcon");
const sessionPanel = document.getElementById("sessionPanel");
const sessionStatus = document.getElementById("sessionStatus");
const sessionMessage = document.getElementById("sessionMessage");
const changePasswordForm = document.getElementById("changePasswordForm");
const currentPassword = document.getElementById("currentPassword");
const newPassword = document.getElementById("newPassword");
const logoutBtn = document.getElementById("logoutBtn");
const logoutAllBtn = document.getElementById("logoutAllBtn");


/* estado del formulario */

let formSubmitted = false;


/* mostrar y ocultar contraseña */

function togglePassword() {

    const isHidden = password.type === "password";

    password.type = isHidden ? "text" : "password";

    eyeIcon.setAttribute(
        "src",
        isHidden
            ? "../assets/img/icons/ojo.svg"
            : "../assets/img/icons/ojo-cerrado.svg"
    );

    eyeBtn.setAttribute(
        "aria-label",
        isHidden ? "Ocultar contraseña" : "Mostrar contraseña"
    );

    eyeBtn.setAttribute("aria-pressed", String(isHidden));
}


/* cambio de tema */

function toggleTheme() {

    const isLight = document.body.classList.toggle("light");

    themeIcon.setAttribute(
        "src",
        isLight
            ? "../assets/img/icons/sol.svg"
            : "../assets/img/icons/luna.svg"
    );

}


/* validacion del usuario */

function validateUser() {

    const value = usuario.value;

    if (value.trim() === "") {
        eUser.textContent = "Ingresa tu usuario.";
        fUser.classList.add("has-error");
        return false;
    }

    if (value.length > 255) {
        eUser.textContent = "El usuario no puede superar 255 caracteres.";
        fUser.classList.add("has-error");
        return false;
    }

    eUser.textContent = "";
    fUser.classList.remove("has-error");

    return true;
}


/* validacion de contraseña */

function validatePassword() {

    if (password.value === "") {
        ePass.textContent = "Ingresa tu contraseña.";
        fPass.classList.add("has-error");
        return false;
    }

    ePass.textContent = "";
    fPass.classList.remove("has-error");

    return true;
}


/* limpiar mensajes generales */

function clearGeneralMessage() {

    loginMessage.textContent = "";

}


/* validar formulario */

function validateForm() {

    const userIsValid = validateUser();
    const passwordIsValid = validatePassword();

    return userIsValid && passwordIsValid;

}


/* envio del formulario */

async function handleLogin(event) {

    event.preventDefault();

    if (submitBtn.disabled) {
        return;
    }

    formSubmitted = true;

    clearGeneralMessage();

    if (!validateForm()) {
        return;
    }

    const originalText = submitBtn.textContent;

    submitBtn.disabled = true;
    submitBtn.textContent = "Validando...";

    try {
        await login(usuario.value.trim(), password.value);
        password.value = "";
        await showSession();
    } catch (error) {
        password.value = "";
        if (!sessionPanel.hidden && error.status !== 401) {
            sessionStatus.textContent = "No fue posible consultar los permisos.";
            sessionMessage.textContent = error.message || "No fue posible validar la sesión.";
        } else if (error.status === 401) {
            sessionPanel.hidden = true;
            loginForm.hidden = false;
            loginMessage.textContent = "Usuario o contraseña incorrectos, o no se pudo mantener la sesión.";
        } else if (error.status === 409 && error.code === "SESSION_LIMIT_REACHED") {
            loginMessage.textContent = "Ya hay dos sesiones activas para esta cuenta.";
        } else if (error.status === 429) {
            loginMessage.textContent = "Demasiados intentos. Inténtalo más tarde.";
        } else {
            loginMessage.textContent = error.message || "No fue posible iniciar sesión.";
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }

}

async function showSession() {
    const user = await getSession();
    loginForm.hidden = true;
    sessionPanel.hidden = false;
    logoutAllBtn.hidden = user.requiere_cambio_password;
    sessionMessage.textContent = "";
    if (!canPersistCsrf()) {
        sessionMessage.textContent = "El token CSRF no se conservará al navegar porque el almacenamiento de esta pestaña está bloqueado.";
    }

    if (user.requiere_cambio_password) {
        sessionStatus.textContent = "Debes cambiar tu contraseña antes de continuar.";
        return;
    }

    sessionStatus.textContent = "Consultando permisos...";
    const permissions = await getPermissions();
    const dashboard = dashboardForSession(user, permissions);
    if (dashboard) {
        location.replace(new URL(dashboard, import.meta.url).href);
        return;
    }
    sessionStatus.textContent =
        "Sesión validada. El acceso a los módulos está pendiente de la asignación aprobada de roles y permisos.";
}

function showLogin(message) {
    clearSessionCsrf();
    sessionPanel.hidden = true;
    loginForm.hidden = false;
    loginMessage.textContent = message;
}

async function initializeSession() {
    submitBtn.disabled = true;
    try {
        await showSession();
    } catch (error) {
        if (error.status === 401) {
            showLogin("Inicia sesión para continuar.");
        } else if (!sessionPanel.hidden) {
            sessionStatus.textContent = "No fue posible consultar los permisos.";
            sessionMessage.textContent = error.message || "No fue posible validar la sesión.";
        } else {
            loginMessage.textContent = error.message || "No fue posible validar la sesión.";
        }
    } finally {
        submitBtn.disabled = false;
    }
}

changePasswordForm.addEventListener("submit", async event => {
    event.preventDefault();
    sessionMessage.textContent = "";
    if (!currentPassword.value || Array.from(newPassword.value).length < 12 ||
        Array.from(newPassword.value).length > 128) {
        sessionMessage.textContent = "Ingresa la contraseña actual y una nueva de 12 a 128 caracteres.";
        return;
    }
    const button = changePasswordForm.querySelector('button[type="submit"]');
    button.disabled = true;
    let changed = false;
    try {
        await changePassword(currentPassword.value, newPassword.value);
        changed = true;
        changePasswordForm.reset();
        await showSession();
        sessionMessage.textContent = canPersistCsrf()
            ? "Contraseña actualizada."
            : "Contraseña actualizada. El token CSRF no se conservará al navegar.";
    } catch (error) {
        changePasswordForm.reset();
        if (error.status === 401) {
            showLogin("Tu sesión terminó. Inicia sesión nuevamente.");
        } else if (changed) {
            sessionStatus.textContent = "Contraseña actualizada; no fue posible consultar los permisos.";
            sessionMessage.textContent = error.message || "No fue posible validar la sesión.";
        } else if (error.status === 400) {
            sessionMessage.textContent = "No se pudo cambiar la contraseña. Verifica los datos y evita reutilizar la actual.";
        } else {
            sessionMessage.textContent = error.message || "No se pudo cambiar la contraseña.";
        }
    } finally {
        button.disabled = false;
    }
});

async function closeSession(all) {
    sessionMessage.textContent = "";
    logoutBtn.disabled = true;
    logoutAllBtn.disabled = true;
    try {
        await logout(all);
        showLogin(all ? "Se cerraron todas las sesiones." : "Sesión cerrada.");
    } catch (error) {
        if (error.status === 401) {
            showLogin("Tu sesión terminó. Inicia sesión nuevamente.");
        } else {
            sessionMessage.textContent = error.message || "No se pudo cerrar la sesión.";
        }
    } finally {
        logoutBtn.disabled = false;
        logoutAllBtn.disabled = false;
    }
}

logoutBtn.addEventListener("click", () => void closeSession(false));
logoutAllBtn.addEventListener("click", () => void closeSession(true));

/* actualizar validaciones al escribir */

function handleUserInput() {

    clearGeneralMessage();

    if (formSubmitted) {
        validateUser();
    }

}


function handlePasswordInput() {

    clearGeneralMessage();

    if (formSubmitted) {
        validatePassword();
    }

}


/* eventos */

eyeBtn.addEventListener("click", togglePassword);

themeBtn.addEventListener("click", toggleTheme);

loginForm.addEventListener("submit", handleLogin);

usuario.addEventListener("input", handleUserInput);

password.addEventListener("input", handlePasswordInput);

void initializeSession();
