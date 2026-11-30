<?php

namespace App\Presentation\Repositories;

use App\Models\Vehiculo;
use Illuminate\Database\Eloquent\Collection;

class VehiculoRepository
{
    public function obtenerTodos(?string $estado = null): Collection
    {
        $query = Vehiculo::orderBy('id', 'desc');
        if ($estado) {
            $query->where('estado', $estado);
        }
        return $query->get();
    }

    public function buscarPorId(int $id): ?Vehiculo
    {
        return Vehiculo::find($id);
    }

    public function buscarPorPlaca(string $placa, ?int $excluirId = null): ?Vehiculo
    {
        $query = Vehiculo::where('placa', strtoupper($placa));
        if ($excluirId !== null) {
            $query->where('id', '!=', $excluirId);
        }
        return $query->first();
    }

    public function crear(array $datos): Vehiculo
    {
        return Vehiculo::create($datos);
    }

    public function actualizar(Vehiculo $vehiculo, array $datos): bool
    {
        return $vehiculo->update($datos);
    }

    public function eliminar(Vehiculo $vehiculo): bool
    {
        return $vehiculo->delete();
    }
}