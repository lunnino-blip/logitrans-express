<?php

namespace App\Presentation\Repositories;

use App\Models\SeguimientoViaje;
use Illuminate\Database\Eloquent\Collection;

class SeguimientoRepository
{
    public function obtenerTodos(?string $estado = null, ?int $programacionId = null): Collection
    {
        $query = SeguimientoViaje::orderBy('id', 'desc');
        if ($estado) {
            $query->where('estado', $estado);
        }
        if ($programacionId !== null) {
            $query->where('programacion_viaje_id', $programacionId);
        }
        return $query->get();
    }

    public function buscarPorId(int $id): ?SeguimientoViaje
    {
        return SeguimientoViaje::find($id);
    }

    public function crear(array $datos): SeguimientoViaje
    {
        return SeguimientoViaje::create($datos);
    }

    public function actualizar(SeguimientoViaje $seguimiento, array $datos): bool
    {
        return $seguimiento->update($datos);
    }

    public function eliminar(SeguimientoViaje $seguimiento): bool
    {
        return $seguimiento->delete();
    }
}