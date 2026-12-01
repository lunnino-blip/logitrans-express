<?php

namespace App\Presentation\Repositories;

use App\Models\ProgramacionViaje;
use Illuminate\Database\Eloquent\Collection;

class ProgramacionRepository
{
    public function obtenerTodas(?string $estado = null): Collection
    {
        $query = ProgramacionViaje::with('ruta')->orderBy('id', 'desc');
        if ($estado) {
            $query->where('estado', $estado);
        }
        return $query->get();
    }

    public function buscarPorId(int $id): ?ProgramacionViaje
    {
        return ProgramacionViaje::with('ruta')->find($id);
    }

    public function crear(array $datos): ProgramacionViaje
    {
        $programacion = ProgramacionViaje::create($datos);
        return $programacion->load('ruta');
    }

    public function actualizar(ProgramacionViaje $programacion, array $datos): bool
    {
        return $programacion->update($datos);
    }

    public function eliminar(ProgramacionViaje $programacion): bool
    {
        return $programacion->delete();
    }
}