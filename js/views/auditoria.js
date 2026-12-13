import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { initProtectedPage } from "../components/sessionGuard.js";
import { listAudit } from "../services/commerceService.js";

function initAuditoria() {
    initSidebar();
    initNotifications();

    const filterForm = document.querySelector("#auditFilters");
    const statusMessages = [...document.querySelectorAll("[data-audit-state]")];
    const pendingMessage = document.querySelector('[data-audit-state="pending"]');
    const tableRegion = document.querySelector(".audit-table-scroll");
    const recordsBody = document.querySelector("#auditRecordsBody");
    const userIdInput = document.querySelector("#auditUser");
    const totalCount = document.querySelector("#auditTotalCount");
    const recordCount = document.querySelector("#auditRecordCount");
    const previousPage = document.querySelector("#auditPreviousPage");
    const nextPage = document.querySelector("#auditNextPage");
    const pageIndicator = document.querySelector("#auditPageIndicator");

    if (
        !filterForm ||
        statusMessages.length !== 4 ||
        !pendingMessage ||
        !tableRegion ||
        !recordsBody ||
        !userIdInput ||
        !totalCount ||
        !recordCount ||
        !previousPage ||
        !nextPage ||
        !pageIndicator
    ) {
        console.error("VERTIGO: No se encontró la estructura requerida del módulo Auditoría.");
        return;
    }

    function showState(state) {
        statusMessages.forEach(message => {
            message.hidden = message.dataset.auditState !== state;
        });
        tableRegion.setAttribute("aria-busy", String(state === "loading"));
    }

    const pageSize = 25;
    let activePage = 1;
    let requestId = 0;

    async function loadAudit() {
        const currentRequest = ++requestId;
        const rawUserId = userIdInput.value.trim();
        if (rawUserId && !/^[1-9]\d*$/.test(rawUserId)) {
            const errorMessage = document.querySelector('[data-audit-state="error"]');
            if (errorMessage) errorMessage.textContent = "El ID de usuario debe ser un entero positivo.";
            showState("error");
            return;
        }
        showState("loading");
        try {
            const result = await listAudit({
                page: activePage,
                pageSize,
                userId: rawUserId || undefined
            });
            if (currentRequest !== requestId) return;
            const pageCount = Math.ceil(result.total / pageSize);
            activePage = Math.min(activePage, Math.max(pageCount, 1));
            if (pageCount > 0 && result.page !== activePage) return loadAudit();
            totalCount.textContent = String(result.total);
            recordCount.textContent = `${result.total} registros`;
            pageIndicator.textContent = pageCount ? `${activePage} / ${pageCount}` : "—";
            previousPage.disabled = activePage <= 1 || pageCount === 0;
            nextPage.disabled = activePage >= pageCount || pageCount === 0;
            recordsBody.replaceChildren();
            if (!result.data.length) {
                const row = document.createElement("tr");
                const cell = document.createElement("td");
                cell.colSpan = 6;
                cell.className = "audit-empty-cell";
                cell.textContent = "No hay registros para los filtros seleccionados.";
                row.append(cell);
                recordsBody.append(row);
                showState("empty");
                return;
            }
            result.data.forEach(record => {
                const row = document.createElement("tr");
                [
                    record.id_auditoria,
                    record.fecha_hora ? new Date(record.fecha_hora).toLocaleString() : "—",
                    record.id_usuario,
                    record.tabla_afectada,
                    record.accion,
                    record.descripcion
                ].forEach(value => {
                    const cell = document.createElement("td");
                    cell.textContent = value ?? "—";
                    row.append(cell);
                });
                recordsBody.append(row);
            });
            showState("complete");
        } catch (error) {
            if (currentRequest !== requestId) return;
            totalCount.textContent = "—";
            recordCount.textContent = "No disponible";
            pageIndicator.textContent = "—";
            previousPage.disabled = true;
            nextPage.disabled = true;
            recordsBody.replaceChildren();
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 6;
            cell.className = "audit-empty-cell";
            cell.textContent = "No fue posible consultar los registros.";
            row.append(cell);
            recordsBody.append(row);
            const errorMessage = document.querySelector('[data-audit-state="error"]');
            if (errorMessage) errorMessage.textContent = error.message;
            showState("error");
        }
    }

    filterForm.addEventListener("submit", event => {
        event.preventDefault();
        activePage = 1;
        loadAudit();
    });

    filterForm.addEventListener("reset", () => {
        activePage = 1;
        setTimeout(loadAudit, 0);
    });

    showState("pending");
    previousPage.addEventListener("click", () => {
        if (activePage > 1) {
            activePage -= 1;
            loadAudit();
        }
    });
    nextPage.addEventListener("click", () => {
        activePage += 1;
        loadAudit();
    });
    loadAudit();
}

initProtectedPage(initAuditoria);
