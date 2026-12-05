<?php

namespace App\Presentation\Repositories;

use App\Models\Conductor;
use Illuminate\Database\Eloquent\Collection;

class ConductorRepository
{
    public function obtenerTodos(?string $estado = null): Collection
    {
        $query = Conductor::orderBy('id', 'desc');
        if ($estado) {
            $query->where('estado', $estado);
        }
        return $query->get();
    }

    public function buscarPorId(int $id): ?Conductor
    {
        return Conductor::find($id);
    }

    public function buscarPorDocumento(string $documento, ?int $excluirId = null): ?Conductor
    {
        $query = Conductor::where('documento', $documento);
        if ($excluirId !== null) {
            $query->where('id', '!=', $excluirId);
        }
        return $query->first();
    }

    public function crear(array $datos): Conductor
    {
        return Conductor::create($datos);
    }

    public function actualizar(Conductor $conductor, array $datos): bool
    {
        return $conductor->update($datos);
    }

    public function eliminar(Conductor $conductor): bool
    {
        return $conductor->delete();
    }
}