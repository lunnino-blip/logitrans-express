<?php

namespace App\Controllers;

use App\Presentation\Repositories\VehiculoRepository;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class VehiculoController
{
    private VehiculoRepository $repository;

    public function __construct()
    {
        $this->repository = new VehiculoRepository();
    }

    private function jsonResponse(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data, JSON_UNESCAPED_UNICODE));
        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withStatus($status);
    }

    // GET /vehiculos
    public function index(Request $request, Response $response): Response
    {
        $params = $request->getQueryParams();
        $estado = $params['estado'] ?? null;
        $vehiculos = $this->repository->obtenerTodos($estado);

        return $this->jsonResponse($response, [
            'vehiculos' => $vehiculos
        ], 200);
    }

    // GET /vehiculos/{id}
    public function show(Request $request, Response $response, array $args): Response
    {
        $vehiculo = $this->repository->buscarPorId((int)$args['id']);

        if (!$vehiculo) {
            return $this->jsonResponse($response, [
                'error' => 'Vehículo no encontrado.'
            ], 404);
        }

        return $this->jsonResponse($response, [
            'vehiculo' => $vehiculo
        ], 200);
    }

    // POST /vehiculos
    public function store(Request $request, Response $response): Response
    {
        $body = json_decode((string)$request->getBody(), true) ?? [];

        $placa = strtoupper(trim($body['placa'] ?? ''));
        $marca = trim($body['marca'] ?? '');
        $modelo = trim($body['modelo'] ?? '');
        $capacidad = trim((string)($body['capacidad_carga'] ?? ''));
        $tipo = trim($body['tipo_vehiculo'] ?? '');
        $estado = trim($body['estado'] ?? 'disponible');

        if ($placa === '' || $marca === '' || $modelo === '' || $capacidad === '' || $tipo === '') {
            return $this->jsonResponse($response, [
                'error' => 'Placa, marca, modelo, capacidad de carga y tipo de vehículo son obligatorios.'
            ], 400);
        }

        if ($this->repository->buscarPorPlaca($placa)) {
            return $this->jsonResponse($response, [
                'error' => 'Ya existe un vehículo registrado con esa placa.'
            ], 409);
        }

        $vehiculo = $this->repository->crear([
            'placa'           => $placa,
            'marca'           => $marca,
            'modelo'          => $modelo,
            'capacidad_carga' => $capacidad,
            'tipo_vehiculo'   => $tipo,
            'estado'          => $estado
        ]);

        return $this->jsonResponse($response, [
            'mensaje'  => 'Vehículo registrado exitosamente.',
            'vehiculo' => $vehiculo
        ], 201);
    }

    // PUT /vehiculos/{id}
    public function update(Request $request, Response $response, array $args): Response
    {
        $id = (int)$args['id'];
        $vehiculo = $this->repository->buscarPorId($id);

        if (!$vehiculo) {
            return $this->jsonResponse($response, [
                'error' => 'Vehículo no encontrado.'
            ], 404);
        }

        $body = json_decode((string)$request->getBody(), true) ?? [];

        if (isset($body['placa']) && trim($body['placa']) !== '') {
            $placa = strtoupper(trim($body['placa']));
            if ($this->repository->buscarPorPlaca($placa, $id)) {
                return $this->jsonResponse($response, [
                    'error' => 'Otro vehículo ya posee esa placa.'
                ], 409);
            }
        }

        $datos = array_filter([
            'placa'           => isset($body['placa']) ? strtoupper(trim($body['placa'])) : null,
            'marca'           => isset($body['marca']) ? trim($body['marca']) : null,
            'modelo'          => isset($body['modelo']) ? trim($body['modelo']) : null,
            'capacidad_carga' => isset($body['capacidad_carga']) ? trim((string)$body['capacidad_carga']) : null,
            'tipo_vehiculo'   => isset($body['tipo_vehiculo']) ? trim($body['tipo_vehiculo']) : null,
            'estado'          => isset($body['estado']) ? trim($body['estado']) : null,
        ], fn($v) => $v !== null);

        $this->repository->actualizar($vehiculo, $datos);

        return $this->jsonResponse($response, [
            'mensaje'  => 'Vehículo actualizado correctamente.',
            'vehiculo' => $vehiculo->fresh()
        ], 200);
    }

    // DELETE /vehiculos/{id}
    public function destroy(Request $request, Response $response, array $args): Response
    {
        $vehiculo = $this->repository->buscarPorId((int)$args['id']);

        if (!$vehiculo) {
            return $this->jsonResponse($response, [
                'error' => 'Vehículo no encontrado.'
            ], 404);
        }

        $this->repository->eliminar($vehiculo);

        return $this->jsonResponse($response, [
            'mensaje' => 'Vehículo eliminado correctamente.'
        ], 200);
    }
}