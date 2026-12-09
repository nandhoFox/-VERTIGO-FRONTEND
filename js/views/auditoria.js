import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";

function initAuditoria() {
    initSidebar();
    initNotifications();

    const filterForm = document.querySelector("#auditFilters");
    const statusMessages = [...document.querySelectorAll("[data-audit-state]")];
    const pendingMessage = document.querySelector('[data-audit-state="pending"]');
    const tableRegion = document.querySelector(".audit-table-scroll");

    if (!filterForm || statusMessages.length !== 4 || !pendingMessage || !tableRegion) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Auditoría.");
        return;
    }

    function showState(state) {
        statusMessages.forEach(message => {
            message.hidden = message.dataset.auditState !== state;
        });
        tableRegion.setAttribute("aria-busy", String(state === "loading"));
    }

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        pendingMessage.textContent =
            "Consulta pendiente: no existe una fuente de auditoría aprobada. No se envió ninguna solicitud.";
        showState("pending");
    });

    filterForm.addEventListener("reset", () => {
        pendingMessage.textContent =
            "Filtros limpios. No se consultó una fuente de auditoría ni se cargaron datos de ejemplo.";
        showState("pending");
    });

    pendingMessage.textContent =
        "No se ha consultado una fuente de auditoría; no se envió ninguna solicitud ni se cargaron datos de ejemplo.";
    showState("pending");
}

initProtectedPage(initAuditoria);
