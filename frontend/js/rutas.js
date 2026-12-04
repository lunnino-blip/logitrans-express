let listaRutas = [];
let listaConductores = [];
let listaVehiculos = [];
let listaProgramaciones = [];

document.addEventListener('DOMContentLoaded', async () => {
    const usuario = verificarAutenticacion();
    if (!usuario) return;

    if (window.location.hash === '#programacion') {
        document.getElementById('nav-rutas')?.classList.remove('active');
        document.getElementById('nav-viajes')?.classList.add('active');
    }

    configurarEventosRutas();
    await cargarDatosCompletos();
});

function configurarEventosRutas() {
    document.getElementById('form-ruta').addEventListener('submit', guardarRuta);
    document.getElementById('btn-cancelar-ruta').addEventListener('click', resetearFormularioRuta);
    document.getElementById('filtro-ciudad-ruta').addEventListener('input', filtrarRutas);

    document.getElementById('form-programacion').addEventListener('submit', guardarProgramacion);
    document.getElementById('btn-cancelar-prog').addEventListener('click', resetearFormularioProgramacion);

    document.getElementById('filtro-prog-texto').addEventListener('input', filtrarProgramaciones);
    document.getElementById('filtro-prog-fecha').addEventListener('change', filtrarProgramaciones);
    document.getElementById('filtro-prog-estado').addEventListener('change', filtrarProgramaciones);
    document.getElementById('btn-limpiar-prog').addEventListener('click', () => {
        document.getElementById('filtro-prog-texto').value = '';
        document.getElementById('filtro-prog-fecha').value = '';
        document.getElementById('filtro-prog-estado').value = '';
        filtrarProgramaciones();
    });
}

async function cargarDatosCompletos() {
    try {
        const [resRutas, resCond, resVeh, resProg] = await Promise.all([
            apiRequest('rutas', '/rutas'),
            apiRequest('conductores', '/conductores').catch(() => ({ conductores: [] })),
            apiRequest('vehiculos', '/vehiculos').catch(() => ({ vehiculos: [] })),
            apiRequest('rutas', '/programaciones').catch(() => ({ programaciones: [] }))
        ]);

        listaRutas = resRutas.rutas || resRutas.data || [];
        listaConductores = resCond.conductores || resCond.data || [];
        listaVehiculos = resVeh.vehiculos || resVeh.data || [];
        listaProgramaciones = resProg.programaciones || resProg.data || [];

        poblarSelectoresProgramacion();
        filtrarRutas();
        filtrarProgramaciones();
    } catch (err) {
        mostrarAlerta('rutas-alert', `Error al cargar datos: ${err.message}`, 'error');
    }
}

function poblarSelectoresProgramacion(conductorActualId = null, vehiculoActualId = null) {
    const selRuta = document.getElementById('prog_ruta_id');
    const selCond = document.getElementById('prog_conductor_id');
    const selVeh = document.getElementById('prog_vehiculo_id');

    selRuta.innerHTML = '<option value="">Seleccione una ruta...</option>' +
        listaRutas.map(r => `<option value="${r.id}">${r.ciudad_origen} &rarr; ${r.ciudad_destino} (${r.distancia_km || r.distancia} km)</option>`).join('');

    // Solo conductores disponibles (o el actual si se está reprogramando)
    const condDisponibles = listaConductores.filter(c =>
        (c.estado || '').toLowerCase() === 'disponible' || Number(c.id) === Number(conductorActualId)
    );
    selCond.innerHTML = '<option value="">Seleccione conductor disponible...</option>' +
        condDisponibles.map(c => {
            const nom = `${c.nombres || c.nombre || ''} ${c.apellidos || ''}`.trim();
            return `<option value="${c.id}">${nom} (${c.documento || ''})</option>`;
        }).join('');

    // Solo vehículos disponibles (bloqueando mantenimiento e inactivos)
    const vehDisponibles = listaVehiculos.filter(v =>
        (v.estado || '').toLowerCase() === 'disponible' || Number(v.id) === Number(vehiculoActualId)
    );
    selVeh.innerHTML = '<option value="">Seleccione vehículo disponible...</option>' +
        vehDisponibles.map(v => `<option value="${v.id}">${v.placa} - ${v.tipo_vehiculo || v.tipo || ''} (${v.capacidad_carga || v.capacidad} Ton)</option>`).join('');
}

/* ================= CRUD RUTAS ================= */
function filtrarRutas() {
    const q = document.getElementById('filtro-ciudad-ruta').value.trim().toLowerCase();
    const filtradas = listaRutas.filter(r =>
        !q ||
        String(r.ciudad_origen || '').toLowerCase().includes(q) ||
        String(r.ciudad_destino || '').toLowerCase().includes(q)
    );
    renderizarTablaRutas(filtradas);
}

function renderizarTablaRutas(rutas) {
    const tbody = document.getElementById('tabla-rutas');
    if (!rutas.length) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--ink-muted);">No hay rutas registradas.</td></tr>`;
        return;
    }

    tbody.innerHTML = rutas.map(r => `
        <tr>
            <td><strong>${r.ciudad_origen}</strong></td>
            <td><strong>${r.ciudad_destino}</strong></td>
            <td>${r.distancia_km || r.distancia} km</td>
            <td>${r.tiempo_estimado}</td>
            <td>${r.observaciones || '-'}</td>
            <td>
                <button type="button" class="btn btn-outline btn-sm" onclick="editarRuta(${r.id})">Editar</button>
            </td>
        </tr>
    `).join('');
}

async function guardarRuta(e) {
    e.preventDefault();
    const id = document.getElementById('ruta-id').value;
    const btn = document.getElementById('btn-guardar-ruta');

    const distancia = parseFloat(document.getElementById('distancia_km').value);
    if (isNaN(distancia) || distancia <= 0) {
        mostrarAlerta('rutas-alert', 'La distancia debe ser mayor a cero.', 'error');
        return;
    }

    const payload = {
        ciudad_origen: document.getElementById('ciudad_origen').value.trim(),
        ciudad_destino: document.getElementById('ciudad_destino').value.trim(),
        distancia_km: distancia,
        tiempo_estimado: document.getElementById('tiempo_estimado').value.trim(),
        observaciones: document.getElementById('observaciones_ruta').value.trim()
    };

    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
        if (id) {
            await apiRequest('rutas', `/rutas/${id}`, 'PUT', payload);
            mostrarAlerta('rutas-alert', 'Ruta actualizada correctamente.', 'success');
        } else {
            await apiRequest('rutas', '/rutas', 'POST', payload);
            mostrarAlerta('rutas-alert', 'Ruta creada correctamente.', 'success');
        }
        resetearFormularioRuta();
        await cargarDatosCompletos();
    } catch (err) {
        mostrarAlerta('rutas-alert', err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = id ? 'Actualizar Ruta' : 'Guardar Ruta';
    }
}

window.editarRuta = function (id) {
    const r = listaRutas.find(item => Number(item.id) === Number(id));
    if (!r) return;

    document.getElementById('ruta-id').value = r.id;
    document.getElementById('ciudad_origen').value = r.ciudad_origen || '';
    document.getElementById('ciudad_destino').value = r.ciudad_destino || '';
    document.getElementById('distancia_km').value = r.distancia_km || r.distancia || '';
    document.getElementById('tiempo_estimado').value = r.tiempo_estimado || '';
    document.getElementById('observaciones_ruta').value = r.observaciones || '';

    document.getElementById('form-ruta-titulo').textContent = `Editando Ruta #${r.id}`;
    document.getElementById('btn-guardar-ruta').textContent = 'Actualizar Ruta';
    document.getElementById('btn-cancelar-ruta').style.display = 'inline-flex';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

function resetearFormularioRuta() {
    document.getElementById('form-ruta').reset();
    document.getElementById('ruta-id').value = '';
    document.getElementById('form-ruta-titulo').textContent = 'Registrar Nueva Ruta';
    document.getElementById('btn-guardar-ruta').textContent = 'Guardar Ruta';
    document.getElementById('btn-cancelar-ruta').style.display = 'none';
}

/* ================= PROGRAMACIÓN DE VIAJES ================= */
function filtrarProgramaciones() {
    const texto = document.getElementById('filtro-prog-texto').value.trim().toLowerCase();
    const fecha = document.getElementById('filtro-prog-fecha').value;
    const estado = document.getElementById('filtro-prog-estado').value.toLowerCase();

    const mapaCond = {};
    listaConductores.forEach(c => {
        mapaCond[c.id] = `${c.nombres || c.nombre || ''} ${c.apellidos || ''}`.trim();
    });

    const mapaVeh = {};
    listaVehiculos.forEach(v => {
        mapaVeh[v.id] = v.placa || '';
    });

    const filtradas = listaProgramaciones.filter(p => {
        const nomCond = (mapaCond[p.conductor_id] || '').toLowerCase();
        const placaVeh = (mapaVeh[p.vehiculo_id] || '').toLowerCase();
        const est = (p.estado || 'programado').toLowerCase();

        const okTexto = !texto || nomCond.includes(texto) || placaVeh.includes(texto);
        const okFecha = !fecha || p.fecha_salida === fecha;
        const okEstado = !estado || est === estado;
        return okTexto && okFecha && okEstado;
    });

    renderizarTablaProgramaciones(filtradas);
}

function renderizarTablaProgramaciones(programaciones) {
    const tbody = document.getElementById('tabla-programaciones');
    if (!programaciones.length) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--ink-muted);">No hay viajes programados con esos filtros.</td></tr>`;
        return;
    }

    const mapaRutas = {};
    listaRutas.forEach(r => { mapaRutas[r.id] = `${r.ciudad_origen} – ${r.ciudad_destino}`; });

    const mapaCond = {};
    listaConductores.forEach(c => { mapaCond[c.id] = `${c.nombres || c.nombre || ''} ${c.apellidos || ''}`.trim(); });

    const mapaVeh = {};
    listaVehiculos.forEach(v => { mapaVeh[v.id] = v.placa; });

    tbody.innerHTML = programaciones.map(p => {
        const est = (p.estado || 'programado').toLowerCase();
        const badgeClass =
            est === 'finalizado' || est === 'programado' ? 'badge-success' :
            est === 'en_transito' ? 'badge-info' :
            est === 'retrasado' ? 'badge-warning' : 'badge-danger';

        return `
            <tr>
                <td><strong>${mapaRutas[p.ruta_id] || `Ruta #${p.ruta_id}`}</strong></td>
                <td>${mapaCond[p.conductor_id] || `Conductor #${p.conductor_id}`}</td>
                <td><strong>${mapaVeh[p.vehiculo_id] || `Vehículo #${p.vehiculo_id}`}</strong></td>
                <td>${p.fecha_salida} · ${p.hora_salida}</td>
                <td>${p.fecha_estimada_llegada || '-'}</td>
                <td><span class="badge ${badgeClass}">${est.replace('_', ' ')}</span></td>
                <td>
                    <div class="actions-cell">
                        <button type="button" class="btn btn-outline btn-sm" onclick="reprogramarViaje(${p.id})">Reprogramar</button>
                        <a href="viajes.html?programacion_id=${p.id}" class="btn btn-primary btn-sm">Seguimiento</a>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

async function guardarProgramacion(e) {
    e.preventDefault();
    const id = document.getElementById('prog-id').value;
    const btn = document.getElementById('btn-guardar-prog');

    const conductorId = document.getElementById('prog_conductor_id').value;
    const vehiculoId = document.getElementById('prog_vehiculo_id').value;

    // Validación extra en cliente contra estado inactivo o mantenimiento
    const condObj = listaConductores.find(c => Number(c.id) === Number(conductorId));
    if (condObj && (condObj.estado || '').toLowerCase() === 'inactivo') {
        mostrarAlerta('rutas-alert', 'No se puede asignar un conductor inactivo.', 'error');
        return;
    }

    const vehObj = listaVehiculos.find(v => Number(v.id) === Number(vehiculoId));
    if (vehObj && (vehObj.estado || '').toLowerCase() === 'mantenimiento') {
        mostrarAlerta('rutas-alert', 'No se puede asignar un vehículo en mantenimiento.', 'error');
        return;
    }

    const payload = {
        ruta_id: parseInt(document.getElementById('prog_ruta_id').value, 10),
        conductor_id: parseInt(conductorId, 10),
        vehiculo_id: parseInt(vehiculoId, 10),
        fecha_salida: document.getElementById('fecha_salida').value,
        hora_salida: document.getElementById('hora_salida').value,
        fecha_estimada_llegada: document.getElementById('fecha_estimada_llegada').value,
        observaciones: document.getElementById('observaciones_prog').value.trim()
    };

    btn.disabled = true;
    btn.textContent = 'Procesando...';

    try {
        if (id) {
            await apiRequest('rutas', `/programaciones/${id}`, 'PUT', payload);
            mostrarAlerta('rutas-alert', 'Viaje reprogramado correctamente.', 'success');
        } else {
            await apiRequest('rutas', '/programaciones', 'POST', payload);
            mostrarAlerta('rutas-alert', 'Viaje programado correctamente.', 'success');
        }
        resetearFormularioProgramacion();
        await cargarDatosCompletos();
    } catch (err) {
        mostrarAlerta('rutas-alert', err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = id ? 'Actualizar Programación' : 'Programar Viaje';
    }
}

window.reprogramarViaje = function (id) {
    const p = listaProgramaciones.find(item => Number(item.id) === Number(id));
    if (!p) return;

    poblarSelectoresProgramacion(p.conductor_id, p.vehiculo_id);

    document.getElementById('prog-id').value = p.id;
    document.getElementById('prog_ruta_id').value = p.ruta_id;
    document.getElementById('prog_conductor_id').value = p.conductor_id;
    document.getElementById('prog_vehiculo_id').value = p.vehiculo_id;
    document.getElementById('fecha_salida').value = p.fecha_salida || '';
    document.getElementById('hora_salida').value = p.hora_salida || '';
    document.getElementById('fecha_estimada_llegada').value = p.fecha_estimada_llegada || '';
    document.getElementById('observaciones_prog').value = p.observaciones || '';

    document.getElementById('form-prog-titulo').textContent = `Reprogramando Viaje #${p.id}`;
    document.getElementById('btn-guardar-prog').textContent = 'Actualizar Programación';
    document.getElementById('btn-cancelar-prog').style.display = 'inline-flex';
    document.getElementById('programacion').scrollIntoView({ behavior: 'smooth' });
};

function resetearFormularioProgramacion() {
    document.getElementById('form-programacion').reset();
    document.getElementById('prog-id').value = '';
    poblarSelectoresProgramacion();
    document.getElementById('form-prog-titulo').textContent = 'Programar Nuevo Viaje';
    document.getElementById('btn-guardar-prog').textContent = 'Programar Viaje';
    document.getElementById('btn-cancelar-prog').style.display = 'none';
}