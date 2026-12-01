<?php

namespace App\Controllers;

use App\Presentation\Repositories\ProgramacionRepository;
use App\Presentation\Repositories\RutaRepository;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class ProgramacionController
{
    private ProgramacionRepository $repository;
    private RutaRepository $rutaRepository;

    public function __construct()
    {
        $this->repository = new ProgramacionRepository();
        $this->rutaRepository = new RutaRepository();
    }

    private function jsonResponse(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data, JSON_UNESCAPED_UNICODE));
        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withStatus($status);
    }

    // GET /programaciones
    public function index(Request $request, Response $response): Response
    {
        $params = $request->getQueryParams();
        $programaciones = $this->repository->obtenerTodas($params['estado'] ?? null);

        return $this->jsonResponse($response, ['programaciones' => $programaciones], 200);
    }

    // GET /programaciones/{id}
    public function show(Request $request, Response $response, array $args): Response
    {
        $programacion = $this->repository->buscarPorId((int)$args['id']);
        if (!$programacion) {
            return $this->jsonResponse($response, ['error' => 'Programación de viaje no encontrada.'], 404);
        }

        return $this->jsonResponse($response, ['programacion' => $programacion], 200);
    }

    // POST /programaciones
    public function store(Request $request, Response $response): Response
    {
        $body = json_decode((string)$request->getBody(), true) ?? [];

        $rutaId = (int)($body['ruta_id'] ?? 0);
        $conductorId = (int)($body['conductor_id'] ?? 0);
        $vehiculoId = (int)($body['vehiculo_id'] ?? 0);
        $fechaSalida = trim($body['fecha_salida'] ?? '');
        $horaSalida = trim($body['hora_salida'] ?? '');
        $carga = trim($body['carga_descripcion'] ?? '');
        $estado = trim($body['estado'] ?? 'programado');

        if ($rutaId <= 0 || $conductorId <= 0 || $vehiculoId <= 0 || $fechaSalida === '' || $horaSalida === '') {
            return $this->jsonResponse($response, [
                'error' => 'Ruta, conductor, vehículo, fecha y hora de salida son obligatorios.'
            ], 400);
        }

        if (!$this->rutaRepository->buscarPorId($rutaId)) {
            return $this->jsonResponse($response, ['error' => 'La ruta seleccionada no existe.'], 404);
        }

        $programacion = $this->repository->crear([
            'ruta_id'           => $rutaId,
            'conductor_id'      => $conductorId,
            'vehiculo_id'       => $vehiculoId,
            'fecha_salida'      => $fechaSalida,
            'hora_salida'       => $horaSalida,
            'carga_descripcion' => $carga,
            'estado'            => $estado
        ]);

        return $this->jsonResponse($response, [
            'mensaje'      => 'Viaje programado exitosamente.',
            'programacion' => $programacion
        ], 201);
    }

    // PUT /programaciones/{id}
    public function update(Request $request, Response $response, array $args): Response
    {
        $programacion = $this->repository->buscarPorId((int)$args['id']);
        if (!$programacion) {
            return $this->jsonResponse($response, ['error' => 'Programación de viaje no encontrada.'], 404);
        }

        $body = json_decode((string)$request->getBody(), true) ?? [];
        $datos = array_filter([
            'ruta_id'           => isset($body['ruta_id']) ? (int)$body['ruta_id'] : null,
            'conductor_id'      => isset($body['conductor_id']) ? (int)$body['conductor_id'] : null,
            'vehiculo_id'       => isset($body['vehiculo_id']) ? (int)$body['vehiculo_id'] : null,
            'fecha_salida'      => isset($body['fecha_salida']) ? trim($body['fecha_salida']) : null,
            'hora_salida'       => isset($body['hora_salida']) ? trim($body['hora_salida']) : null,
            'carga_descripcion' => isset($body['carga_descripcion']) ? trim($body['carga_descripcion']) : null,
            'estado'            => isset($body['estado']) ? trim($body['estado']) : null,
        ], fn($v) => $v !== null);

        $this->repository->actualizar($programacion, $datos);

        return $this->jsonResponse($response, [
            'mensaje'      => 'Programación actualizada correctamente.',
            'programacion' => $programacion->fresh()->load('ruta')
        ], 200);
    }

    // DELETE /programaciones/{id}
    public function destroy(Request $request, Response $response, array $args): Response
    {
        $programacion = $this->repository->buscarPorId((int)$args['id']);
        if (!$programacion) {
            return $this->jsonResponse($response, ['error' => 'Programación de viaje no encontrada.'], 404);
        }

        $this->repository->eliminar($programacion);

        return $this->jsonResponse($response, ['mensaje' => 'Programación eliminada correctamente.'], 200);
    }
}