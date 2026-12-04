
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

    if (!/^[a-zA-Z0-9]+$/.test(value)) {
        eUser.textContent = "El usuario solo puede contener letras y números.";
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

function handleLogin(event) {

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

    setTimeout(() => {

        submitBtn.disabled = false;
        submitBtn.textContent = originalText;

        loginMessage.textContent =
            "La autenticación todavía no está conectada al Backend.";

    }, 1000);

}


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
