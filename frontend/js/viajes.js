let listaProgramaciones = [];
let listaRutas = [];
let listaConductores = [];
let listaVehiculos = [];
let listaSeguimientos = [];

document.addEventListener('DOMContentLoaded', async () => {
    const usuario = verificarAutenticacion();
    if (!usuario) return;

    configurarEventosViajes();
    await cargarTodoSeguimiento();

    // Si viene ?programacion_id=X desde Dashboard o Rutas, preseleccionarlo
    const params = new URLSearchParams(window.location.search);
    const progId = params.get('programacion_id');
    if (progId) {
        const sel = document.getElementById('seg_programacion_id');
        const filtroSel = document.getElementById('filtro-seg-programacion');
        if (sel) sel.value = progId;
        if (filtroSel) {
            filtroSel.value = progId;
            filtrarSeguimientos();
        }
    }
});

function configurarEventosViajes() {
    document.getElementById('form-seguimiento').addEventListener('submit', registrarSeguimientoManual);
    document.getElementById('btn-iniciar-rapido').addEventListener('click', () => accionRapidaViaje('iniciar'));
    document.getElementById('btn-finalizar-rapido').addEventListener('click', () => accionRapidaViaje('finalizar'));

    document.getElementById('filtro-seg-programacion').addEventListener('change', filtrarSeguimientos);
    document.getElementById('filtro-seg-estado').addEventListener('change', filtrarSeguimientos);
    document.getElementById('btn-limpiar-seg').addEventListener('click', () => {
        document.getElementById('filtro-seg-programacion').value = '';
        document.getElementById('filtro-seg-estado').value = '';
        filtrarSeguimientos();
    });
}

async function cargarTodoSeguimiento() {
    try {
        const [resSeg, resProg, resRutas, resCond, resVeh] = await Promise.all([
            apiRequest('viajes', '/seguimientos'),
            apiRequest('rutas', '/programaciones').catch(() => ({ programaciones: [] })),
            apiRequest('rutas', '/rutas').catch(() => ({ rutas: [] })),
            apiRequest('conductores', '/conductores').catch(() => ({ conductores: [] })),
            apiRequest('vehiculos', '/vehiculos').catch(() => ({ vehiculos: [] }))
        ]);

        listaSeguimientos = resSeg.seguimientos || resSeg.data || [];
        listaProgramaciones = resProg.programaciones || resProg.data || [];
        listaRutas = resRutas.rutas || resRutas.data || [];
        listaConductores = resCond.conductores || resCond.data || [];
        listaVehiculos = resVeh.vehiculos || resVeh.data || [];

        poblarSelectoresViajes();
        filtrarSeguimientos();
    } catch (err) {
        mostrarAlerta('viajes-alert', `Error al cargar seguimiento operativo: ${err.message}`, 'error');
    }
}

function obtenerDescripcionProgramacion(progId) {
    const prog = listaProgramaciones.find(p => Number(p.id) === Number(progId));
    if (!prog) return `Viaje #${progId}`;

    const ruta = listaRutas.find(r => Number(r.id) === Number(prog.ruta_id));
    const veh = listaVehiculos.find(v => Number(v.id) === Number(prog.vehiculo_id));
    const rutaTxt = ruta ? `${ruta.ciudad_origen} – ${ruta.ciudad_destino}` : `Ruta #${prog.ruta_id}`;
    const placaTxt = veh ? ` [${veh.placa}]` : '';
    return `#${prog.id} · ${rutaTxt}${placaTxt} (${prog.fecha_salida || ''})`;
}

function poblarSelectoresViajes() {
    const selForm = document.getElementById('seg_programacion_id');
    const selFiltro = document.getElementById('filtro-seg-programacion');

    const valorActualForm = selForm.value;
    const valorActualFiltro = selFiltro.value;

    const opciones = listaProgramaciones.map(p =>
        `<option value="${p.id}">${obtenerDescripcionProgramacion(p.id)} - [${(p.estado || 'programado').toUpperCase()}]</option>`
    ).join('');

    selForm.innerHTML = '<option value="">Seleccione un viaje programado...</option>' + opciones;
    selFiltro.innerHTML = '<option value="">Todos los viajes</option>' + opciones;

    if (valorActualForm) selForm.value = valorActualForm;
    if (valorActualFiltro) selFiltro.value = valorActualFiltro;
}

async function accionRapidaViaje(tipo) {
    const progId = document.getElementById('seg_programacion_id').value;
    if (!progId) {
        mostrarAlerta('viajes-alert', 'Selecciona primero un viaje programado de la lista.', 'error');
        return;
    }

    const prog = listaProgramaciones.find(p => Number(p.id) === Number(progId));
    const estadoActual = (prog?.estado || 'programado').toLowerCase();

    if (tipo === 'iniciar') {
        if (estadoActual === 'cancelado') {
            mostrarAlerta('viajes-alert', 'No se puede iniciar un viaje que fue cancelado.', 'error');
            return;
        }

        try {
            await apiRequest('viajes', `/viajes/${progId}/iniciar`, 'POST', {
                observaciones: document.getElementById('seg_observaciones').value.trim() || 'Inicio de ruta autorizado'
            });
            mostrarAlerta('viajes-alert', `Viaje #${progId} iniciado (En tránsito).`, 'success');
            await cargarTodoSeguimiento();
        } catch (err) {
            mostrarAlerta('viajes-alert', err.message, 'error');
        }
    } else if (tipo === 'finalizar') {
        const tieneInicio = estadoActual === 'en_transito' || estadoActual === 'retrasado' ||
            listaSeguimientos.some(s => Number(s.programacion_id) === Number(progId) && (s.estado === 'en_transito' || s.estado === 'retrasado'));

        if (!tieneInicio) {
            mostrarAlerta('viajes-alert', 'No se puede finalizar un viaje que aún no ha sido iniciado.', 'error');
            return;
        }

        try {
            await apiRequest('viajes', `/viajes/${progId}/finalizar`, 'POST', {
                observaciones: document.getElementById('seg_observaciones').value.trim() || 'Viaje finalizado en destino'
            });
            mostrarAlerta('viajes-alert', `Viaje #${progId} finalizado exitosamente.`, 'success');
            await cargarTodoSeguimiento();
        } catch (err) {
            mostrarAlerta('viajes-alert', err.message, 'error');
        }
    }
}

async function registrarSeguimientoManual(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-registrar-seguimiento');

    const progId = parseInt(document.getElementById('seg_programacion_id').value, 10);
    const nuevoEstado = document.getElementById('seg_estado').value;
    const tipoNovedad = document.getElementById('seg_tipo_novedad').value;
    const ubicacion = document.getElementById('seg_ubicacion').value.trim();
    const observaciones = document.getElementById('seg_observaciones').value.trim();

    if (!progId) {
        mostrarAlerta('viajes-alert', 'Debes seleccionar un viaje programado.', 'error');
        return;
    }

    const prog = listaProgramaciones.find(p => Number(p.id) === progId);
    const estadoActual = (prog?.estado || 'programado').toLowerCase();

    if (nuevoEstado === 'en_transito' && estadoActual === 'cancelado') {
        mostrarAlerta('viajes-alert', 'No se permite iniciar un viaje cancelado.', 'error');
        return;
    }

    if (nuevoEstado === 'finalizado') {
        const iniciado = estadoActual === 'en_transito' || estadoActual === 'retrasado' ||
            listaSeguimientos.some(s => Number(s.programacion_id) === progId && (s.estado === 'en_transito' || s.estado === 'retrasado'));
        if (!iniciado) {
            mostrarAlerta('viajes-alert', 'No se permite finalizar un viaje que no ha sido iniciado.', 'error');
            return;
        }
    }

    const payload = {
        programacion_id: progId,
        estado: nuevoEstado,
        tipo_novedad: tipoNovedad,
        ubicacion: ubicacion || 'En ruta',
        observaciones: observaciones
    };

    btn.disabled = true;
    btn.textContent = 'Registrando...';

    try {
        await apiRequest('viajes', '/seguimientos', 'POST', payload);
        mostrarAlerta('viajes-alert', 'Novedad y estado del viaje registrados correctamente.', 'success');
        document.getElementById('seg_ubicacion').value = '';
        document.getElementById('seg_observaciones').value = '';
        await cargarTodoSeguimiento();
    } catch (err) {
        mostrarAlerta('viajes-alert', err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Registrar Seguimiento';
    }
}

function filtrarSeguimientos() {
    const progFiltro = document.getElementById('filtro-seg-programacion').value;
    const estadoFiltro = document.getElementById('filtro-seg-estado').value.toLowerCase();

    const filtrados = listaSeguimientos.filter(s => {
        const okProg = !progFiltro || Number(s.programacion_id) === Number(progFiltro);
        const okEst = !estadoFiltro || (s.estado || '').toLowerCase() === estadoFiltro;
        return okProg && okEst;
    });

    renderizarTablaSeguimientos(filtrados);
}

function renderizarTablaSeguimientos(seguimientos) {
    const tbody = document.getElementById('tabla-seguimientos');
    if (!seguimientos.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--ink-muted);">
                    No hay registros de seguimiento o novedades todavía.
                </td>
            </tr>`;
        return;
    }

    tbody.innerHTML = seguimientos.map(s => {
        const est = (s.estado || 'en_transito').toLowerCase();
        const badgeClass =
            est === 'finalizado' || est === 'programado' ? 'badge-success' :
            est === 'en_transito' ? 'badge-info' :
            est === 'retrasado' ? 'badge-warning' : 'badge-danger';

        const estadoTexto =
            est === 'en_transito' ? 'En tránsito' :
            est === 'retrasado' ? 'Retrasado' :
            est === 'finalizado' ? 'Finalizado' :
            est === 'cancelado' ? 'Cancelado' : 'Programado';

        const fechaRegistro = s.created_at || s.fecha_registro || '-';

        return `
            <tr>
                <td><strong>${obtenerDescripcionProgramacion(s.programacion_id)}</strong></td>
                <td>${s.tipo_novedad || 'Reporte operativo'}</td>
                <td>${s.ubicacion || '-'}</td>
                <td>${s.observaciones || '-'}</td>
                <td><span class="badge ${badgeClass}">${estadoTexto}</span></td>
                <td><small>${fechaRegistro}</small></td>
            </tr>`;
    }).join('');
}