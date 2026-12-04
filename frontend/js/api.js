const API_URLS = {
    auth: 'http://127.0.0.1:8001',
    conductores: 'http://127.0.0.1:8002',
    vehiculos: 'http://127.0.0.1:8003',
    rutas: 'http://127.0.0.1:8004',
    viajes: 'http://127.0.0.1:8005'
};

function getToken() {
    return localStorage.getItem('lt_token') || '';
}

function getUsuarioActual() {
    try {
        return JSON.parse(localStorage.getItem('lt_usuario') || 'null');
    } catch {
        return null;
    }
}

function guardarSesion(token, usuario) {
    localStorage.setItem('lt_token', token);
    localStorage.setItem('lt_usuario', JSON.stringify(usuario));
}

function cerrarSesionLocal() {
    localStorage.removeItem('lt_token');
    localStorage.removeItem('lt_usuario');
    window.location.href = 'index.html';
}

async function apiRequest(servicio, endpoint, method = 'GET', body = null) {
    const baseUrl = API_URLS[servicio];
    if (!baseUrl) {
        throw new Error(`Microservicio desconocido: ${servicio}`);
    }

    const headers = { 'Accept': 'application/json' };
    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const options = { method, headers };
    if (body !== null) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${baseUrl}${endpoint}`, options);
    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && servicio !== 'auth') {
        cerrarSesionLocal();
        throw new Error('Sesión expirada. Redirigiendo al login...');
    }

    if (!response.ok) {
        throw new Error(data.error || data.mensaje || `Error HTTP ${response.status}`);
    }

    return data;
}

function mostrarAlerta(elementoId, mensaje, tipo = 'success') {
    const el = document.getElementById(elementoId);
    if (!el) return;
    el.textContent = mensaje;
    el.className = `alert alert-${tipo} show`;
    setTimeout(() => {
        el.classList.remove('show');
    }, 4500);
}

function verificarAutenticacion() {
    const token = getToken();
    const usuario = getUsuarioActual();

    if (!token || !usuario) {
        window.location.href = 'index.html';
        return null;
    }

    const nombreCompleto = usuario.nombre || usuario.usuario || 'Operador';
    const nombreEl = document.getElementById('user-display-name');
    const avatarEl = document.getElementById('user-avatar-initials');

    if (nombreEl) nombreEl.textContent = nombreCompleto;
    if (avatarEl) {
        avatarEl.textContent = nombreCompleto
            .split(' ')
            .map(p => p[0])
            .join('')
            .substring(0, 2)
            .toUpperCase();
    }

    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
        btnLogout.addEventListener('click', async () => {
            try {
                await apiRequest('auth', '/logout', 'POST');
            } catch (_) {}
            cerrarSesionLocal();
        });
    }

    return usuario;
}