import assert from "node:assert/strict";
import { test } from "node:test";

const storage = new Map();
globalThis.sessionStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
};

function element() {
    return {
        hidden: false,
        disabled: false,
        value: "",
        textContent: "",
        type: "password",
        classList: { add() {}, remove() {}, toggle() {} },
        setAttribute() {},
        addEventListener(type, handler) { this[type] = handler; },
        querySelector() { return element(); },
        reset() {}
    };
}

function setup(ids) {
    const elements = Object.fromEntries(ids.map(id => [id, element()]));
    const redirects = [];
    globalThis.document = {
        cookie: "",
        getElementById: id => elements[id],
        body: { classList: { toggle() {} } }
    };
    globalThis.location = {
        protocol: "http:",
        hostname: "127.0.0.1",
        replace: url => redirects.push(url)
    };
    return { elements, redirects };
}

function response(data, status = 200) {
    return new Response(JSON.stringify(data), { status });
}

async function settle() {
    await new Promise(resolve => setImmediate(resolve));
}

test("index valida sesión y permisos sin abrir un dashboard sin asignaciones aprobadas", async () => {
    const { elements, redirects } = setup(["indexStatus", "indexLogout"]);
    const calls = [];
    globalThis.fetch = async url => {
        calls.push(new URL(url).pathname);
        if (url.endsWith("/session")) {
            return response({ success: true, user: { id_rol: 17, requiere_cambio_password: false } });
        }
        return response({
            success: true,
            permissions: Array.from({ length: 31 }, (_, index) => ({ id_permiso: index + 100 }))
        });
    };
    await import("./../js/views/index.js?pending");
    await settle();
    assert.deepEqual(calls, ["/api/auth/session", "/api/auth/permissions"]);
    assert.deepEqual(redirects, []);
    assert.match(elements.indexStatus.textContent, /asignación aprobada/);
    assert.equal(elements.indexLogout.hidden, false);
});

test("index devuelve al login una sesión inexistente o con cambio obligatorio", async () => {
    for (const [scenario, result] of [
        ["missing", response({ success: false }, 401)],
        ["password", response({ success: true, user: { requiere_cambio_password: true } })]
    ]) {
        const { redirects } = setup(["indexStatus", "indexLogout"]);
        let calls = 0;
        globalThis.fetch = async () => { calls += 1; return result; };
        await import(`../js/views/index.js?${scenario}`);
        await settle();
        assert.equal(calls, 1);
        assert.equal(new URL(redirects[0]).pathname.endsWith("/pages/login.html"), true);
    }
});

test("index informa los errores de permisos sin redirigir como si hubiera acceso", async () => {
    const { elements, redirects } = setup(["indexStatus", "indexLogout"]);
    globalThis.fetch = async url => url.endsWith("/session")
        ? response({ success: true, user: { id_rol: 17, requiere_cambio_password: false } })
        : response({ success: false }, 403);
    await import("../js/views/index.js?permission-error");
    await settle();
    assert.deepEqual(redirects, []);
    assert.match(elements.indexStatus.textContent, /rechazada/);
    assert.equal(elements.indexLogout.hidden, false);
});

test("index dirige cada rol autenticado a su dashboard cuando recibe permisos", async () => {
    for (const [role, destination] of [
        ["Propietario", "index-propietario.html"],
        ["Administrador", "index-admin.html"],
        ["Vendedor", "index-vendedor.html"]
    ]) {
        const { redirects } = setup(["indexStatus", "indexLogout"]);
        globalThis.fetch = async url => url.endsWith("/session")
            ? response({ success: true, user: { nombre_rol: role, requiere_cambio_password: false } })
            : response({
                success: true,
                permissions: Array.from({ length: role === "Propietario" ? 31 : 1 },
                    (_, index) => ({ nombre: `synthetic.${index}` }))
            });
        await import(`../js/views/index.js?role=${role}`);
        await settle();
        assert.equal(new URL(redirects[0]).pathname.endsWith(`/pages/dashboards/${destination}`), true);
    }
});

test("login muestra el cambio obligatorio solo cuando la sesión lo exige", async () => {
    const ids = [
        "loginForm", "usuario", "password", "fUser", "fPass", "eUser", "ePass",
        "loginMessage", "submitBtn", "eyeBtn", "eyeIcon", "themeBtn", "themeIcon",
        "sessionPanel", "sessionStatus", "sessionMessage", "changePasswordForm",
        "currentPassword", "newPassword", "logoutBtn", "logoutAllBtn"
    ];
    for (const required of [true, false]) {
        const { elements, redirects } = setup(ids);
        elements.sessionPanel.hidden = true;
        elements.changePasswordForm.hidden = true;
        globalThis.fetch = async () => response({
            success: true,
            user: { id_rol: 17, requiere_cambio_password: required }
        });
        await import(`../js/views/login.js?password=${required}`);
        await settle();
        assert.equal(elements.changePasswordForm.hidden, !required);
        if (required) assert.deepEqual(redirects, []);
        else assert.equal(new URL(redirects[0]).pathname.endsWith("/index.html"), true);
    }
});

test("login válido consulta la sesión antes de enviar al index", async () => {
    const ids = [
        "loginForm", "usuario", "password", "fUser", "fPass", "eUser", "ePass",
        "loginMessage", "submitBtn", "eyeBtn", "eyeIcon", "themeBtn", "themeIcon",
        "sessionPanel", "sessionStatus", "sessionMessage", "changePasswordForm",
        "currentPassword", "newPassword", "logoutBtn", "logoutAllBtn"
    ];
    const { elements, redirects } = setup(ids);
    elements.sessionPanel.hidden = true;
    let authenticated = false;
    const calls = [];
    globalThis.fetch = async url => {
        const path = new URL(url).pathname;
        calls.push(path);
        if (path.endsWith("/csrf")) return response({ success: true, csrfToken: "synthetic-preauth" });
        if (path.endsWith("/login")) {
            authenticated = true;
            return response({ success: true, csrfToken: "synthetic-session" });
        }
        if (!authenticated) return response({ success: false }, 401);
        return response({ success: true, user: { id_rol: 17, requiere_cambio_password: false } });
    };
    await import("../js/views/login.js?submit");
    await settle();
    elements.usuario.value = "synthetic-user";
    elements.password.value = "synthetic-password";
    await elements.loginForm.submit({ preventDefault() {} });
    assert.deepEqual(calls, ["/api/auth/session", "/api/auth/csrf", "/api/auth/login", "/api/auth/session"]);
    assert.equal(new URL(redirects[0]).pathname.endsWith("/index.html"), true);
    assert.equal(elements.changePasswordForm.hidden, true);
});

test("login con credenciales inválidas no redirige ni conserva sesión", async () => {
    const ids = [
        "loginForm", "usuario", "password", "fUser", "fPass", "eUser", "ePass",
        "loginMessage", "submitBtn", "eyeBtn", "eyeIcon", "themeBtn", "themeIcon",
        "sessionPanel", "sessionStatus", "sessionMessage", "changePasswordForm",
        "currentPassword", "newPassword", "logoutBtn", "logoutAllBtn"
    ];
    const { elements, redirects } = setup(ids);
    elements.sessionPanel.hidden = true;
    globalThis.fetch = async url => url.endsWith("/csrf")
        ? response({ success: true, csrfToken: "synthetic-preauth" })
        : response({ success: false }, 401);
    await import("../js/views/login.js?invalid");
    await settle();
    elements.usuario.value = "synthetic-user";
    elements.password.value = "incorrect";
    await elements.loginForm.submit({ preventDefault() {} });
    assert.deepEqual(redirects, []);
    assert.equal(elements.sessionPanel.hidden, true);
    assert.equal(elements.changePasswordForm.hidden, true);
    assert.match(elements.loginMessage.textContent, /incorrectos/);
    assert.equal(storage.has("vertigo.csrf"), false);
});
