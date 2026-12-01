<?php

namespace App\Controllers;

use App\Presentation\Repositories\RutaRepository;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class RutaController
{
    private RutaRepository $repository;

    public function __construct()
    {
        $this->repository = new RutaRepository();
    }

    private function jsonResponse(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data, JSON_UNESCAPED_UNICODE));
        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withStatus($status);
    }

    public function index(Request $request, Response $response): Response
    {
        $rutas = $this->repository->obtenerTodas();
        return $this->jsonResponse($response, ['rutas' => $rutas], 200);
    }

    public function show(Request $request, Response $response, array $args): Response
    {
        $ruta = $this->repository->buscarPorId((int)$args['id']);
        if (!$ruta) {
            return $this->jsonResponse($response, ['error' => 'Ruta no encontrada.'], 404);
        }

        return $this->jsonResponse($response, ['ruta' => $ruta], 200);
    }

    public function store(Request $request, Response $response): Response
    {
        $body = json_decode((string)$request->getBody(), true) ?? [];

        $origen = trim($body['ciudad_origen'] ?? $body['origen'] ?? '');
        $destino = trim($body['ciudad_destino'] ?? $body['destino'] ?? '');
        $distancia = $body['distancia'] ?? $body['distancia_km'] ?? null;
        $tiempo = trim($body['tiempo_estimado'] ?? '');
        $observaciones = trim($body['observaciones'] ?? '');

        if ($origen === '' || $destino === '' || $distancia === null || $tiempo === '') {
            return $this->jsonResponse($response, [
                'error' => 'Ciudad origen, ciudad destino, distancia y tiempo estimado son obligatorios.'
            ], 400);
        }

        $ruta = $this->repository->crear([
            'ciudad_origen'   => $origen,
            'ciudad_destino'  => $destino,
            'distancia'       => $distancia,
            'tiempo_estimado' => $tiempo,
            'observaciones'   => $observaciones
        ]);

        return $this->jsonResponse($response, [
            'mensaje' => 'Ruta creada exitosamente.',
            'ruta'    => $ruta
        ], 201);
    }

    public function update(Request $request, Response $response, array $args): Response
    {
        $ruta = $this->repository->buscarPorId((int)$args['id']);
        if (!$ruta) {
            return $this->jsonResponse($response, ['error' => 'Ruta no encontrada.'], 404);
        }

        $body = json_decode((string)$request->getBody(), true) ?? [];
        $origen = $body['ciudad_origen'] ?? $body['origen'] ?? null;
        $destino = $body['ciudad_destino'] ?? $body['destino'] ?? null;
        $distancia = $body['distancia'] ?? $body['distancia_km'] ?? null;

        $datos = array_filter([
            'ciudad_origen'   => $origen !== null ? trim($origen) : null,
            'ciudad_destino'  => $destino !== null ? trim($destino) : null,
            'distancia'       => $distancia,
            'tiempo_estimado' => isset($body['tiempo_estimado']) ? trim($body['tiempo_estimado']) : null,
            'observaciones'   => isset($body['observaciones']) ? trim($body['observaciones']) : null,
        ], fn($v) => $v !== null);

        $this->repository->actualizar($ruta, $datos);

        return $this->jsonResponse($response, [
            'mensaje' => 'Ruta actualizada correctamente.',
            'ruta'    => $ruta->fresh()
        ], 200);
    }

    public function destroy(Request $request, Response $response, array $args): Response
    {
        $ruta = $this->repository->buscarPorId((int)$args['id']);
        if (!$ruta) {
            return $this->jsonResponse($response, ['error' => 'Ruta no encontrada.'], 404);
        }

        $this->repository->eliminar($ruta);

        return $this->jsonResponse($response, ['mensaje' => 'Ruta eliminada correctamente.'], 200);
    }
}