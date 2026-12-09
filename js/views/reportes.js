import { initSidebar } from "../components/sidebar.js";
import { initNotifications } from "../components/header.js";
import { getVerifiedRole, initProtectedPage } from "../components/sessionGuard.js";

const reportTypes = [
    {
        id: "ventas",
        description: "Reporte de ventas por período.",
        visualizations: ["Tendencia de ventas por día", "Ventas por categoría"]
    },
    {
        id: "compras",
        description: "Reporte de compras y proveedores.",
        visualizations: ["Reporte de compras y proveedores", "Visualización pendiente de definición"]
    },
    {
        id: "inventario",
        description: "Entradas, salidas y existencias.",
        visualizations: ["Entradas, salidas y existencias", "Visualización pendiente de definición"]
    },
    {
        id: "productos",
        description: "Productos más vendidos y rotación.",
        visualizations: ["Productos más vendidos", "Rotación de productos"]
    },
    {
        id: "categorias",
        description: "Ventas por categoría.",
        visualizations: ["Ventas por categoría", "Visualización pendiente de definición"]
    },
    {
        id: "financiero",
        description: "Ingresos, costos y utilidad.",
        visualizations: ["Resumen financiero del período", "Indicadores financieros pendientes de definición"]
    }
];

const reportRoleContexts = {
    propietario: {
        label: "Propietario",
        dashboardHref: "../dashboards/index-propietario.html",
        canViewReports: true,
        description: "El acceso efectivo depende de la autorización del Backend."
    },
    administrador: {
        label: "Administrador",
        dashboardHref: "../dashboards/index-admin.html",
        canViewReports: true,
        description: "Se presenta el contexto de reportes administrativos, sin atribuir permisos exclusivos del Propietario. La autorización efectiva depende del Backend."
    },
    vendedor: {
        label: "Vendedor",
        dashboardHref: "../dashboards/index-vendedor.html",
        canViewReports: false,
        description: "Los reportes administrativos no están disponibles en la navegación visual del rol Vendedor."
    }
};

function initReportes() {
    initSidebar();
    initNotifications();

    const role = getVerifiedRole();
    const roleConfig = Object.prototype.hasOwnProperty.call(reportRoleContexts, role)
        ? reportRoleContexts[role]
        : null;
    const brand = document.querySelector("#reportsBrand");
    const dashboardLink = document.querySelector("#reportsDashboardLink");
    const reportLink = document.querySelector("#reportsNavLink");
    const sidebarRole = document.querySelector("#reportsSidebarRole");
    const profileRole = document.querySelector("#reportsProfileRole");
    const heroContext = document.querySelector("#reportsHeroContext");
    const roleLabel = document.querySelector("#reportRoleLabel");
    const roleTitle = document.querySelector("#reportRoleTitle");
    const roleDescription = document.querySelector("#reportRoleDescription");
    const reportContent = document.querySelector("#reportsContent");
    const contextFallback = document.querySelector("#reportContextFallback");
    const contextMessage = document.querySelector("#reportContextMessage");

    if (
        !brand ||
        !dashboardLink ||
        !reportLink ||
        !sidebarRole ||
        !profileRole ||
        !heroContext ||
        !roleLabel ||
        !roleTitle ||
        !roleDescription ||
        !reportContent ||
        !contextFallback ||
        !contextMessage
    ) {
        console.error("VERTIGO: No se encontró la estructura de contexto del módulo Reportes.");
        return;
    }

    const canViewReports = Boolean(roleConfig && roleConfig.canViewReports);
    const visibleRole = roleConfig ? roleConfig.label : "Rol no disponible";

    sidebarRole.textContent = visibleRole;
    profileRole.textContent = visibleRole;
    roleLabel.textContent = visibleRole;
    heroContext.setAttribute("aria-label", `Contexto visual: ${visibleRole}`);
    roleTitle.textContent = `Contexto visual: ${visibleRole}`;
    roleDescription.textContent = roleConfig
        ? roleConfig.description
        : "No se recibió un contexto visual de rol válido. Esta interfaz no autentica ni autoriza.";

    if (roleConfig) {
        brand.href = roleConfig.dashboardHref;
        dashboardLink.href = roleConfig.dashboardHref;
        dashboardLink.removeAttribute("aria-disabled");
        dashboardLink.removeAttribute("tabindex");
    } else {
        brand.removeAttribute("href");
        dashboardLink.removeAttribute("href");
    }

    if (canViewReports) {
        reportLink.href = `./index-reportes.html?role=${encodeURIComponent(role)}`;
        reportLink.classList.add("active");
        reportLink.setAttribute("aria-current", "page");
        reportLink.removeAttribute("aria-disabled");
        reportLink.removeAttribute("tabindex");
    } else {
        reportLink.removeAttribute("href");
        reportLink.classList.remove("active");
        reportLink.removeAttribute("aria-current");
        reportLink.setAttribute("aria-disabled", "true");
        reportLink.tabIndex = -1;
    }

    reportContent.hidden = !canViewReports;
    contextFallback.hidden = canViewReports;

    if (!canViewReports) {
        contextMessage.textContent = role === "vendedor"
            ? "Los reportes administrativos no están disponibles en la navegación visual del rol Vendedor. El parámetro de rol solo adapta la presentación; no autentica ni autoriza."
            : "No se recibió un contexto visual de rol válido. Abre Reportes desde un Dashboard o módulo con contexto. Esta página no autentica ni autoriza.";
        return;
    }

    const form = document.querySelector("#reportFilters");
    const typeSelect = document.querySelector("#reportType");
    const typeCards = [...document.querySelectorAll("[data-report-type]")];
    const context = document.querySelector("#selectedReportContext");
    const feedback = document.querySelector("#reportFeedback");
    const startDate = document.querySelector("#startDate");
    const endDate = document.querySelector("#endDate");
    const trendTitle = document.querySelector("#trendTitle");
    const categoryTitle = document.querySelector("#categoryTitle");

    if (
        !form ||
        !typeSelect ||
        !context ||
        !feedback ||
        !startDate ||
        !endDate ||
        !trendTitle ||
        !categoryTitle
    ) {
        console.error("VERTIGO: No se encontró la estructura del módulo Reportes.");
        return;
    }

    function showFeedback(message, state = "info") {
        feedback.textContent = message;
        feedback.dataset.state = state;
    }

    function clearValidation() {
        startDate.removeAttribute("aria-invalid");
        endDate.removeAttribute("aria-invalid");
    }

    function selectReportType(typeId) {
        const selected = reportTypes.find(report => report.id === typeId);

        if (!selected) {
            showFeedback("Selecciona un tipo de reporte válido.", "error");
            return;
        }

        typeSelect.value = selected.id;
        typeCards.forEach(card => {
            const isSelected = card.dataset.reportType === selected.id;
            card.classList.toggle("is-selected", isSelected);
            card.setAttribute("aria-pressed", String(isSelected));
        });

        context.textContent = `${selected.description} Los resultados requieren integración aprobada.`;
        trendTitle.textContent = selected.visualizations[0];
        categoryTitle.textContent = selected.visualizations[1];
    }

    typeCards.forEach(card => {
        card.addEventListener("click", () => {
            selectReportType(card.dataset.reportType);
        });
    });

    typeSelect.addEventListener("change", () => {
        selectReportType(typeSelect.value);
    });

    form.addEventListener("input", () => {
        clearValidation();
        showFeedback("");
    });

    form.addEventListener("submit", event => {
        event.preventDefault();
        clearValidation();
        showFeedback("");

        if (!startDate.value || !endDate.value) {
            if (!startDate.value) {
                startDate.setAttribute("aria-invalid", "true");
            }
            if (!endDate.value) {
                endDate.setAttribute("aria-invalid", "true");
            }

            showFeedback("Completa la fecha inicial y la fecha final para consultar el período.", "error");
            (startDate.value ? endDate : startDate).focus();
            return;
        }

        if (startDate.valueAsNumber > endDate.valueAsNumber) {
            startDate.setAttribute("aria-invalid", "true");
            endDate.setAttribute("aria-invalid", "true");
            showFeedback("La fecha inicial no puede ser posterior a la fecha final.", "error");
            startDate.focus();
            return;
        }

        showFeedback(
            "Consulta pendiente: todavía no hay una integración aprobada ni datos reales disponibles."
        );
    });

    document.querySelector("#clearFilters").addEventListener("click", () => {
        form.reset();
        clearValidation();
        selectReportType(typeSelect.value);
        showFeedback("");
    });

    document.querySelectorAll("[data-report-action]").forEach(button => {
        button.addEventListener("click", () => {
            const action = button.dataset.reportAction;

            if (action === "excel" || action === "pdf") {
                const format = action === "excel" ? "Excel" : "PDF";
                showFeedback(
                    `Exportación a ${format} pendiente: no hay datos reales disponibles para generar un archivo.`
                );
                return;
            }

            showFeedback(
                "La impresión mostrará el estado actual del reporte; los datos reales siguen pendientes."
            );
            window.print();
        });
    });

    selectReportType(typeSelect.value);
}

initProtectedPage(initReportes);
