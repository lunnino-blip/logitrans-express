let listaConductores = [];

document.addEventListener('DOMContentLoaded', async () => {
    const usuario = verificarAutenticacion();
    if (!usuario) return;

    configurarEventosConductores();
    await cargarConductores();
});

function configurarEventosConductores() {
    const form = document.getElementById('form-conductor');
    const btnCancelar = document.getElementById('btn-cancelar-edicion');
    const filtroBusqueda = document.getElementById('filtro-busqueda');
    const filtroEstado = document.getElementById('filtro-estado');
    const btnLimpiar = document.getElementById('btn-limpiar-filtros');

    form.addEventListener('submit', guardarConductor);
    btnCancelar.addEventListener('click', resetearFormularioConductor);

    filtroBusqueda.addEventListener('input', aplicarFiltrosConductores);
    filtroEstado.addEventListener('change', aplicarFiltrosConductores);
    btnLimpiar.addEventListener('click', () => {
        filtroBusqueda.value = '';
        filtroEstado.value = '';
        aplicarFiltrosConductores();
    });
}

async function cargarConductores() {
    try {
        const res = await apiRequest('conductores', '/conductores');
        listaConductores = res.conductores || res.data || [];
        aplicarFiltrosConductores();
    } catch (err) {
        mostrarAlerta('conductores-alert', `Error al consultar conductores: ${err.message}`, 'error');
    }
}

function aplicarFiltrosConductores() {
    const texto = document.getElementById('filtro-busqueda').value.trim().toLowerCase();
    const estado = document.getElementById('filtro-estado').value.toLowerCase();

    const filtrados = listaConductores.filter(c => {
        const doc = String(c.documento || c.documento_identificacion || '').toLowerCase();
        const lic = String(c.numero_licencia || c.licencia || '').toLowerCase();
        const nom = `${c.nombres || c.nombre || ''} ${c.apellidos || ''}`.toLowerCase();
        const est = String(c.estado || '').toLowerCase();

        const coincideTexto = !texto || doc.includes(texto) || lic.includes(texto) || nom.includes(texto);
        const coincideEstado = !estado || est === estado;
        return coincideTexto && coincideEstado;
    });

    renderizarTablaConductores(filtrados);
}

function renderizarTablaConductores(conductores) {
    const tbody = document.getElementById('tabla-conductores');
    if (!conductores.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--ink-muted);">
                    No se encontraron conductores con los criterios seleccionados.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = conductores.map(c => {
        const nombreCompleto = `${c.nombres || c.nombre || ''} ${c.apellidos || ''}`.trim();
        const doc = c.documento || c.documento_identificacion || '-';
        const lic = c.numero_licencia || c.licencia || '-';
        const cat = c.categoria_licencia || c.categoria || '';
        const venc = c.fecha_vencimiento_licencia || c.vencimiento_licencia || '-';
        const estadoActual = (c.estado || 'disponible').toLowerCase();

        const badgeClass =
            estadoActual === 'disponible' ? 'badge-success' :
            estadoActual === 'en_ruta' ? 'badge-warning' : 'badge-danger';

        const estadoTexto =
            estadoActual === 'disponible' ? 'Disponible' :
            estadoActual === 'en_ruta' ? 'En ruta' : 'Inactivo';

        return `
            <tr>
                <td><strong>${nombreCompleto}</strong></td>
                <td>${doc}</td>
                <td>
                    <div>${c.telefono || '-'}</div>
                    <small style="color: var(--ink-muted);">${c.correo || c.email || ''}</small>
                </td>
                <td><strong>${lic}</strong> ${cat ? `(${cat})` : ''}</td>
                <td>${venc}</td>
                <td><span class="badge ${badgeClass}">${estadoTexto}</span></td>
                <td>
                    <div class="actions-cell">
                        <button type="button" class="btn btn-outline btn-sm" onclick="editarConductor(${c.id})">Editar</button>
                        <select class="btn btn-secondary btn-sm" style="padding: 4px 8px;" onchange="cambiarEstadoConductor(${c.id}, this.value)" title="Cambiar estado rápido">
                            <option value="disponible" ${estadoActual === 'disponible' ? 'selected' : ''}>Disponible</option>
                            <option value="en_ruta" ${estadoActual === 'en_ruta' ? 'selected' : ''}>En ruta</option>
                            <option value="inactivo" ${estadoActual === 'inactivo' ? 'selected' : ''}>Inactivo</option>
                        </select>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

async function guardarConductor(e) {
    e.preventDefault();
    const id = document.getElementById('conductor-id').value;
    const btn = document.getElementById('btn-guardar-conductor');

    const payload = {
        nombres: document.getElementById('nombres').value.trim(),
        apellidos: document.getElementById('apellidos').value.trim(),
        documento: document.getElementById('documento').value.trim(),
        telefono: document.getElementById('telefono').value.trim(),
        correo: document.getElementById('correo').value.trim(),
        numero_licencia: document.getElementById('numero_licencia').value.trim(),
        categoria_licencia: document.getElementById('categoria_licencia').value,
        fecha_vencimiento_licencia: document.getElementById('fecha_vencimiento_licencia').value,
        estado: document.getElementById('estado').value
    };

    // Validación básica en cliente: fecha de vencimiento no vencida
    const hoy = new Date().toISOString().split('T')[0];
    if (payload.fecha_vencimiento_licencia && payload.fecha_vencimiento_licencia < hoy) {
        mostrarAlerta('conductores-alert', 'La fecha de vencimiento de la licencia no puede estar vencida.', 'error');
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
        if (id) {
            await apiRequest('conductores', `/conductores/${id}`, 'PUT', payload);
            mostrarAlerta('conductores-alert', 'Conductor actualizado correctamente.', 'success');
        } else {
            await apiRequest('conductores', '/conductores', 'POST', payload);
            mostrarAlerta('conductores-alert', 'Conductor registrado correctamente.', 'success');
        }

        resetearFormularioConductor();
        await cargarConductores();
    } catch (err) {
        mostrarAlerta('conductores-alert', err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = id ? 'Actualizar Conductor' : 'Guardar Conductor';
    }
}

window.editarConductor = function (id) {
    const c = listaConductores.find(item => Number(item.id) === Number(id));
    if (!c) return;

    document.getElementById('conductor-id').value = c.id;
    document.getElementById('nombres').value = c.nombres || c.nombre || '';
    document.getElementById('apellidos').value = c.apellidos || '';
    document.getElementById('documento').value = c.documento || c.documento_identificacion || '';
    document.getElementById('telefono').value = c.telefono || '';
    document.getElementById('correo').value = c.correo || c.email || '';
    document.getElementById('numero_licencia').value = c.numero_licencia || c.licencia || '';
    document.getElementById('categoria_licencia').value = c.categoria_licencia || c.categoria || 'C2';
    document.getElementById('fecha_vencimiento_licencia').value = c.fecha_vencimiento_licencia || c.vencimiento_licencia || '';
    document.getElementById('estado').value = (c.estado || 'disponible').toLowerCase();

    document.getElementById('form-conductor-titulo').textContent = `Editando Conductor #${c.id}`;
    document.getElementById('btn-guardar-conductor').textContent = 'Actualizar Conductor';
    document.getElementById('btn-cancelar-edicion').style.display = 'inline-flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.cambiarEstadoConductor = async function (id, nuevoEstado) {
    try {
        await apiRequest('conductores', `/conductores/${id}/estado`, 'PATCH', { estado: nuevoEstado });
        mostrarAlerta('conductores-alert', `Estado actualizado a "${nuevoEstado}".`, 'success');
        await cargarConductores();
    } catch (err) {
        // Fallback por si el endpoint usa PUT /conductores/{id}
        try {
            await apiRequest('conductores', `/conductores/${id}`, 'PUT', { estado: nuevoEstado });
            mostrarAlerta('conductores-alert', `Estado actualizado a "${nuevoEstado}".`, 'success');
            await cargarConductores();
        } catch (err2) {
            mostrarAlerta('conductores-alert', err2.message, 'error');
            await cargarConductores();
        }
    }
};

function resetearFormularioConductor() {
    document.getElementById('form-conductor').reset();
    document.getElementById('conductor-id').value = '';
    document.getElementById('form-conductor-titulo').textContent = 'Registrar Nuevo Conductor';
    document.getElementById('btn-guardar-conductor').textContent = 'Guardar Conductor';
    document.getElementById('btn-cancelar-edicion').style.display = 'none';
}