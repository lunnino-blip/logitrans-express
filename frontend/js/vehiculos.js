let listaVehiculos = [];

document.addEventListener('DOMContentLoaded', async () => {
    const usuario = verificarAutenticacion();
    if (!usuario) return;

    configurarEventosVehiculos();
    await cargarVehiculos();
});

function configurarEventosVehiculos() {
    const form = document.getElementById('form-vehiculo');
    const btnCancelar = document.getElementById('btn-cancelar-edicion');
    const filtroPlaca = document.getElementById('filtro-placa');
    const filtroTipo = document.getElementById('filtro-tipo');
    const filtroEstado = document.getElementById('filtro-estado');
    const btnLimpiar = document.getElementById('btn-limpiar-filtros');

    form.addEventListener('submit', guardarVehiculo);
    btnCancelar.addEventListener('click', resetearFormularioVehiculo);

    filtroPlaca.addEventListener('input', aplicarFiltrosVehiculos);
    filtroTipo.addEventListener('change', aplicarFiltrosVehiculos);
    filtroEstado.addEventListener('change', aplicarFiltrosVehiculos);
    btnLimpiar.addEventListener('click', () => {
        filtroPlaca.value = '';
        filtroTipo.value = '';
        filtroEstado.value = '';
        aplicarFiltrosVehiculos();
    });
}

async function cargarVehiculos() {
    try {
        const res = await apiRequest('vehiculos', '/vehiculos');
        listaVehiculos = res.vehiculos || res.data || [];
        aplicarFiltrosVehiculos();
    } catch (err) {
        mostrarAlerta('vehiculos-alert', `Error al consultar vehículos: ${err.message}`, 'error');
    }
}

function aplicarFiltrosVehiculos() {
    const texto = document.getElementById('filtro-placa').value.trim().toLowerCase();
    const tipo = document.getElementById('filtro-tipo').value.toLowerCase();
    const estado = document.getElementById('filtro-estado').value.toLowerCase();

    const filtrados = listaVehiculos.filter(v => {
        const placa = String(v.placa || '').toLowerCase();
        const marca = String(v.marca || '').toLowerCase();
        const tipoVeh = String(v.tipo_vehiculo || v.tipo || '').toLowerCase();
        const est = String(v.estado || '').toLowerCase();

        const coincideTexto = !texto || placa.includes(texto) || marca.includes(texto);
        const coincideTipo = !tipo || tipoVeh === tipo;
        const coincideEstado = !estado || est === estado;
        return coincideTexto && coincideTipo && coincideEstado;
    });

    renderizarTablaVehiculos(filtrados);
}

function renderizarTablaVehiculos(vehiculos) {
    const tbody = document.getElementById('tabla-vehiculos');
    if (!vehiculos.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--ink-muted);">
                    No se encontraron vehículos con los filtros seleccionados.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = vehiculos.map(v => {
        const tipo = v.tipo_vehiculo || v.tipo || '-';
        const cap = v.capacidad_carga || v.capacidad || '0';
        const estadoActual = (v.estado || 'disponible').toLowerCase();

        const badgeClass =
            estadoActual === 'disponible' ? 'badge-success' :
            estadoActual === 'en_ruta' ? 'badge-info' :
            estadoActual === 'mantenimiento' ? 'badge-warning' : 'badge-danger';

        const estadoTexto =
            estadoActual === 'disponible' ? 'Disponible' :
            estadoActual === 'en_ruta' ? 'En ruta' :
            estadoActual === 'mantenimiento' ? 'Mantenimiento' : 'Inactivo';

        return `
            <tr>
                <td><strong>${(v.placa || '').toUpperCase()}</strong></td>
                <td>${tipo}</td>
                <td>${v.marca || '-'} · ${v.modelo || '-'}</td>
                <td>${cap} Ton</td>
                <td><span class="badge ${badgeClass}">${estadoTexto}</span></td>
                <td>
                    <div class="actions-cell">
                        <button type="button" class="btn btn-outline btn-sm" onclick="editarVehiculo(${v.id})">Editar</button>
                        <select class="btn btn-secondary btn-sm" style="padding: 4px 8px;" onchange="cambiarEstadoVehiculo(${v.id}, this.value)" title="Cambiar estado">
                            <option value="disponible" ${estadoActual === 'disponible' ? 'selected' : ''}>Disponible</option>
                            <option value="en_ruta" ${estadoActual === 'en_ruta' ? 'selected' : ''}>En ruta</option>
                            <option value="mantenimiento" ${estadoActual === 'mantenimiento' ? 'selected' : ''}>Mantenimiento</option>
                            <option value="inactivo" ${estadoActual === 'inactivo' ? 'selected' : ''}>Inactivo</option>
                        </select>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

async function guardarVehiculo(e) {
    e.preventDefault();
    const id = document.getElementById('vehiculo-id').value;
    const btn = document.getElementById('btn-guardar-vehiculo');

    const capacidad = parseFloat(document.getElementById('capacidad_carga').value);
    if (isNaN(capacidad) || capacidad <= 0) {
        mostrarAlerta('vehiculos-alert', 'La capacidad de carga debe ser mayor a cero.', 'error');
        return;
    }

    const payload = {
        placa: document.getElementById('placa').value.trim().toUpperCase(),
        tipo_vehiculo: document.getElementById('tipo_vehiculo').value,
        capacidad_carga: capacidad,
        marca: document.getElementById('marca').value.trim(),
        modelo: document.getElementById('modelo').value.trim(),
        estado: document.getElementById('estado').value
    };

    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
        if (id) {
            await apiRequest('vehiculos', `/vehiculos/${id}`, 'PUT', payload);
            mostrarAlerta('vehiculos-alert', 'Vehículo actualizado correctamente.', 'success');
        } else {
            await apiRequest('vehiculos', '/vehiculos', 'POST', payload);
            mostrarAlerta('vehiculos-alert', 'Vehículo registrado correctamente.', 'success');
        }

        resetearFormularioVehiculo();
        await cargarVehiculos();
    } catch (err) {
        mostrarAlerta('vehiculos-alert', err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = id ? 'Actualizar Vehículo' : 'Guardar Vehículo';
    }
}

window.editarVehiculo = function (id) {
    const v = listaVehiculos.find(item => Number(item.id) === Number(id));
    if (!v) return;

    document.getElementById('vehiculo-id').value = v.id;
    document.getElementById('placa').value = v.placa || '';
    document.getElementById('tipo_vehiculo').value = v.tipo_vehiculo || v.tipo || '';
    document.getElementById('capacidad_carga').value = v.capacidad_carga || v.capacidad || '';
    document.getElementById('marca').value = v.marca || '';
    document.getElementById('modelo').value = v.modelo || '';
    document.getElementById('estado').value = (v.estado || 'disponible').toLowerCase();

    document.getElementById('form-vehiculo-titulo').textContent = `Editando Vehículo ${v.placa}`;
    document.getElementById('btn-guardar-vehiculo').textContent = 'Actualizar Vehículo';
    document.getElementById('btn-cancelar-edicion').style.display = 'inline-flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.cambiarEstadoVehiculo = async function (id, nuevoEstado) {
    try {
        await apiRequest('vehiculos', `/vehiculos/${id}`, 'PUT', { estado: nuevoEstado });
        mostrarAlerta('vehiculos-alert', `Estado del vehículo actualizado a "${nuevoEstado}".`, 'success');
        await cargarVehiculos();
    } catch (err) {
        mostrarAlerta('vehiculos-alert', err.message, 'error');
        await cargarVehiculos();
    }
};

function resetearFormularioVehiculo() {
    document.getElementById('form-vehiculo').reset();
    document.getElementById('vehiculo-id').value = '';
    document.getElementById('form-vehiculo-titulo').textContent = 'Registrar Nuevo Vehículo';
    document.getElementById('btn-guardar-vehiculo').textContent = 'Guardar Vehículo';
    document.getElementById('btn-cancelar-edicion').style.display = 'none';
}