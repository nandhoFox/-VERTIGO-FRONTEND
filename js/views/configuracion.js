import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";

function initConfiguracion() {
    initSidebar();
    initNotifications();

    const readMode = document.querySelector("#businessReadMode");
    const form = document.querySelector("#businessForm");
    const editButton = document.querySelector("#editBusinessButton");
    const cancelButton = document.querySelector("#cancelBusinessEdit");
    const validationSummary = document.querySelector("#businessValidationSummary");
    const saveNotice = document.querySelector("#businessSaveNotice");
    const fieldConfigs = [
        {
            input: document.querySelector("#businessName"),
            error: document.querySelector("#businessNameError"),
            label: "nombre comercial"
        },
        {
            input: document.querySelector("#legalName"),
            error: document.querySelector("#legalNameError"),
            label: "razón social"
        },
        {
            input: document.querySelector("#businessNit"),
            error: document.querySelector("#businessNitError"),
            label: "NIT"
        },
        {
            input: document.querySelector("#businessAddress"),
            error: document.querySelector("#businessAddressError"),
            label: "dirección"
        },
        {
            input: document.querySelector("#businessPhone"),
            error: document.querySelector("#businessPhoneError"),
            label: "teléfono"
        },
        {
            input: document.querySelector("#businessEmail"),
            error: document.querySelector("#businessEmailError"),
            label: "correo electrónico"
        }
    ];

    if (
        !readMode ||
        !form ||
        !editButton ||
        !cancelButton ||
        !validationSummary ||
        !saveNotice ||
        fieldConfigs.some(field => !field.input || !field.error)
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida de Datos del negocio.");
        return;
    }

    function validateField({ input, error, label }) {
        const value = input.value.trim();
        let message = "";

        if (input.required && !value) {
            message = `El campo ${label} es obligatorio.`;
        } else if (input.type === "email" && value && input.validity.typeMismatch) {
            message = "Ingresa un correo electrónico con formato válido.";
        }

        error.textContent = message;
        if (message) {
            input.setAttribute("aria-invalid", "true");
        } else {
            input.removeAttribute("aria-invalid");
        }

        return !message;
    }

    function clearValidation() {
        fieldConfigs.forEach(({ input, error }) => {
            input.removeAttribute("aria-invalid");
            error.textContent = "";
        });
        validationSummary.hidden = true;
        validationSummary.textContent = "";
        saveNotice.hidden = true;
        saveNotice.textContent = "";
    }

    editButton.addEventListener("click", () => {
        form.reset();
        clearValidation();
        readMode.hidden = true;
        form.hidden = false;
        fieldConfigs[0].input.focus();
    });

    fieldConfigs.forEach(field => {
        field.input.addEventListener("input", () => {
            if (field.input.hasAttribute("aria-invalid")) {
                validateField(field);
            }
        });
    });

    form.addEventListener("submit", event => {
        event.preventDefault();
        saveNotice.hidden = true;

        const invalidFields = fieldConfigs.filter(field => !validateField(field));
        if (invalidFields.length) {
            validationSummary.textContent = "Revisa los campos marcados antes de continuar.";
            validationSummary.hidden = false;
            invalidFields[0].input.focus();
            return;
        }

        validationSummary.hidden = true;
        saveNotice.textContent =
            "Los campos son válidos, pero los cambios no se guardaron. La persistencia oficial está pendiente de integración.";
        saveNotice.hidden = false;
    });

    cancelButton.addEventListener("click", () => {
        form.reset();
        clearValidation();
        form.hidden = true;
        readMode.hidden = false;
        document.querySelector("#businessReadStatus").textContent =
            "Edición cancelada. No se guardaron cambios; los datos continúan pendientes de consulta.";
        editButton.focus();
    });
}

initProtectedPage(initConfiguracion);
