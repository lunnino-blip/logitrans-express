document.addEventListener('DOMContentLoaded', async () => {
    const usuario = verificarAutenticacion();
    if (!usuario) return;

    await cargarResumenOperativo();
});

async function cargarResumenOperativo() {
    try {
        const [resCond, resVeh, resRutas, resProg, resSeg] = await Promise.all([
            apiRequest('conductores', '/conductores').catch(() => ({ conductores: [] })),
            apiRequest('vehiculos', '/vehiculos').catch(() => ({ vehiculos: [] })),
            apiRequest('rutas', '/rutas').catch(() => ({ rutas: [] })),
            apiRequest('rutas', '/programaciones').catch(() => ({ programaciones: [] })),
            apiRequest('viajes', '/seguimientos').catch(() => ({ seguimientos: [] }))
        ]);

        const conductores = resCond.conductores || [];
        const vehiculos = resVeh.vehiculos || [];
        const rutas = resRutas.rutas || [];
        const programaciones = resProg.programaciones || [];
        const seguimientos = resSeg.seguimientos || [];

        const totalViajes = programaciones.length;
        const enTransito = seguimientos.filter(s => s.estado === 'en_transito').length;
        const finalizados = seguimientos.filter(s => s.estado === 'finalizado').length;
        const retrasados = seguimientos.filter(s => s.estado === 'retrasado').length;

        const condDisponibles = conductores.filter(c => (c.estado || '').toLowerCase() === 'disponible').length;
        const vehDisponibles = vehiculos.filter(v => (v.estado || '').toLowerCase() === 'disponible').length;

        // Valores numéricos reales
        document.getElementById('kpi-viajes').textContent = String(totalViajes).padStart(2, '0');
        document.getElementById('kpi-transito').textContent = String(enTransito).padStart(2, '0');
        document.getElementById('kpi-conductores').textContent = String(conductores.length).padStart(2, '0');
        document.getElementById('kpi-vehiculos').textContent = String(vehiculos.length).padStart(2, '0');

        // Porcentajes reales calculados desde los registros activos
        const pctViajes = totalViajes > 0 ? Math.round(((enTransito + finalizados) / totalViajes) * 100) : 0;
        const pctTransito = totalViajes > 0 ? Math.round((enTransito / totalViajes) * 100) : 0;
        const pctCond = conductores.length > 0 ? Math.round((condDisponibles / conductores.length) * 100) : 0;
        const pctVeh = vehiculos.length > 0 ? Math.round((vehDisponibles / vehiculos.length) * 100) : 0;

        document.getElementById('kpi-viajes-pct').textContent = `${pctViajes}%`;
        document.getElementById('kpi-transito-pct').textContent = `${pctTransito}%`;
        document.getElementById('kpi-conductores-pct').textContent = `${pctCond}% disp.`;
        document.getElementById('kpi-vehiculos-pct').textContent = `${pctVeh}% disp.`;

        // Actualizar anillo "Estado del día"
        actualizarEstadoDia(totalViajes, enTransito, finalizados, retrasados);

        // Renderizar tabla de próximos viajes
        renderizarProximosViajes(programaciones, rutas, conductores);
    } catch (err) {
        mostrarAlerta('dashboard-alert', `Error al cargar el resumen operativo: ${err.message}`, 'error');
    }
}

function actualizarEstadoDia(totalViajes, enTransito, finalizados, retrasados) {
    const porcentaje = totalViajes > 0
        ? Math.round(((enTransito + finalizados) / totalViajes) * 100)
        : 0;

    const ring = document.getElementById('estado-dia-ring');
    const pctEl = document.getElementById('estado-dia-pct');
    const subEl = document.getElementById('estado-dia-sub');
    const tituloEl = document.getElementById('estado-dia-titulo');
    const descEl = document.getElementById('estado-dia-desc');

    if (ring) {
        ring.style.background = `conic-gradient(#810100 0% ${porcentaje}%, #E3C4C2 ${porcentaje}% 100%)`;
    }
    if (pctEl) pctEl.textContent = `${porcentaje}%`;

    if (totalViajes === 0) {
        if (subEl) subEl.innerHTML = 'Sin viajes<br>activos';
        if (tituloEl) tituloEl.textContent = 'En espera de operación';
        if (descEl) descEl.textContent = 'No hay viajes programados aún.';
    } else if (retrasados > 0) {
        if (subEl) subEl.innerHTML = 'Operación<br>con novedad';
        if (tituloEl) tituloEl.textContent = `${retrasados} viaje(s) retrasado(s)`;
        if (descEl) descEl.textContent = 'Revisa el módulo de seguimiento.';
    } else {
        if (subEl) subEl.innerHTML = 'Operación<br>en curso';
        if (tituloEl) tituloEl.textContent = 'Todo en orden';
        if (descEl) descEl.textContent = 'Sin novedades importantes.';
    }
}

function renderizarProximosViajes(programaciones, rutas, conductores) {
    const tbody = document.getElementById('tabla-proximos-viajes');
    if (!tbody) return;

    if (!programaciones.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--ink-muted);">
                    No hay viajes programados registrados todavía.
                </td>
            </tr>`;
        return;
    }

    const mapaRutas = {};
    rutas.forEach(r => {
        mapaRutas[r.id] = `${r.ciudad_origen} – ${r.ciudad_destino}`;
    });

    const mapaConductores = {};
    conductores.forEach(c => {
        mapaConductores[c.id] = `${c.nombres || c.nombre || ''} ${c.apellidos || ''}`.trim();
    });

    tbody.innerHTML = programaciones.slice(0, 6).map(p => {
        const rutaNombre = mapaRutas[p.ruta_id] || `Ruta #${p.ruta_id}`;
        const conductorNombre = mapaConductores[p.conductor_id] || `Conductor #${p.conductor_id}`;
        const badgeClass = obtenerClaseBadge(p.estado);
        const estadoTexto = formatearEstado(p.estado);

        return `
            <tr>
                <td><strong>${rutaNombre}</strong></td>
                <td>${p.hora_salida || '-'}</td>
                <td>${p.fecha_salida || '-'}</td>
                <td>${conductorNombre}</td>
                <td><span class="badge ${badgeClass}">${estadoTexto}</span></td>
                <td>
                    <a href="viajes.html?programacion_id=${p.id}" class="btn btn-primary btn-sm">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                        Ver
                    </a>
                </td>
            </tr>`;
    }).join('');
}

function obtenerClaseBadge(estado) {
    switch ((estado || '').toLowerCase()) {
        case 'en_transito':
        case 'finalizado':
        case 'programado':
            return 'badge-success';
        case 'retrasado':
            return 'badge-warning';
        case 'cancelado':
            return 'badge-danger';
        default:
            return 'badge-info';
    }
}

function formatearEstado(estado) {
    const mapa = {
        programado: 'Programado',
        en_transito: 'En tránsito',
        retrasado: 'Retrasado',
        finalizado: 'Finalizado',
        cancelado: 'Cancelado'
    };
    return mapa[estado] || estado || 'Programado';
}