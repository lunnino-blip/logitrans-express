<?php

namespace App\Presentation\Repositories;

use App\Models\Ruta;
use Illuminate\Database\Eloquent\Collection;

class RutaRepository
{
    public function obtenerTodas(?string $estado = null): Collection
    {
        $query = Ruta::orderBy('id', 'desc');
        if ($estado) {
            $query->where('estado', $estado);
        }
        return $query->get();
    }

    public function buscarPorId(int $id): ?Ruta
    {
        return Ruta::find($id);
    }

    public function crear(array $datos): Ruta
    {
        return Ruta::create($datos);
    }

    public function actualizar(Ruta $ruta, array $datos): bool
    {
        return $ruta->update($datos);
    }

    public function eliminar(Ruta $ruta): bool
    {
        return $ruta->delete();
    }
}