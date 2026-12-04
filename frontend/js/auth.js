document.addEventListener('DOMContentLoaded', () => {
    if (getToken() && getUsuarioActual()) {
        window.location.href = 'dashboard.html';
        return;
    }

    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('btn-login');
        const usuario = document.getElementById('usuario').value.trim();
        const contrasena = document.getElementById('contrasena').value;

        btn.disabled = true;
        btn.textContent = 'Verificando credenciales...';

        try {
            const res = await apiRequest('auth', '/login', 'POST', { usuario, contrasena });
            guardarSesion(res.token, res.usuario);
            btn.textContent = '¡Bienvenido! Cargando panel...';
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 350);
        } catch (err) {
            mostrarAlerta('login-alert', err.message, 'error');
            btn.disabled = false;
            btn.textContent = 'Iniciar Sesión';
        }
    });
});