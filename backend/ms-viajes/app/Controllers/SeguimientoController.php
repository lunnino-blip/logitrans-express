<?php

namespace App\Controllers;

use App\Presentation\Repositories\SeguimientoRepository;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class SeguimientoController
{
    private SeguimientoRepository $repository;
    private array $estadosPermitidos = [
        'programado',
        'en_transito',
        'retrasado',
        'finalizado',
        'cancelado'
    ];

    public function __construct()
    {
        $this->repository = new SeguimientoRepository();
    }

    private function jsonResponse(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data, JSON_UNESCAPED_UNICODE));
        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withStatus($status);
    }

    // GET /seguimientos
    public function index(Request $request, Response $response): Response
    {
        $params = $request->getQueryParams();
        $estado = $params['estado'] ?? null;
        $programacionId = isset($params['programacion_viaje_id']) ? (int)$params['programacion_viaje_id'] : null;

        $seguimientos = $this->repository->obtenerTodos($estado, $programacionId);

        return $this->jsonResponse($response, [
            'seguimientos' => $seguimientos
        ], 200);
    }

    // GET /seguimientos/{id}
    public function show(Request $request, Response $response, array $args): Response
    {
        $seguimiento = $this->repository->buscarPorId((int)$args['id']);

        if (!$seguimiento) {
            return $this->jsonResponse($response, [
                'error' => 'Registro de seguimiento no encontrado.'
            ], 404);
        }

        return $this->jsonResponse($response, [
            'seguimiento' => $seguimiento
        ], 200);
    }

    // POST /seguimientos
    public function store(Request $request, Response $response): Response
    {
        $body = json_decode((string)$request->getBody(), true) ?? [];

        $programacionId = (int)($body['programacion_viaje_id'] ?? 0);
        $fecha = trim($body['fecha'] ?? '');
        $hora = trim($body['hora'] ?? '');
        $estado = trim($body['estado'] ?? 'programado');
        $novedad = trim($body['novedad'] ?? '');

        if ($programacionId <= 0 || $fecha === '' || $hora === '') {
            return $this->jsonResponse($response, [
                'error' => 'La programación de viaje, fecha y hora son obligatorias.'
            ], 400);
        }

        if (!in_array($estado, $this->estadosPermitidos, true)) {
            return $this->jsonResponse($response, [
                'error' => 'Estado no válido. Valores permitidos: programado, en_transito, retrasado, finalizado, cancelado.'
            ], 400);
        }

        $seguimiento = $this->repository->crear([
            'programacion_viaje_id' => $programacionId,
            'fecha'                 => $fecha,
            'hora'                  => $hora,
            'estado'                => $estado,
            'novedad'               => $novedad
        ]);

        return $this->jsonResponse($response, [
            'mensaje'     => 'Seguimiento de viaje registrado exitosamente.',
            'seguimiento' => $seguimiento
        ], 201);
    }

    // PUT /seguimientos/{id}
    public function update(Request $request, Response $response, array $args): Response
    {
        $seguimiento = $this->repository->buscarPorId((int)$args['id']);

        if (!$seguimiento) {
            return $this->jsonResponse($response, [
                'error' => 'Registro de seguimiento no encontrado.'
            ], 404);
        }

        $body = json_decode((string)$request->getBody(), true) ?? [];

        if (isset($body['estado']) && !in_array(trim($body['estado']), $this->estadosPermitidos, true)) {
            return $this->jsonResponse($response, [
                'error' => 'Estado no válido. Valores permitidos: programado, en_transito, retrasado, finalizado, cancelado.'
            ], 400);
        }

        $datos = array_filter([
            'programacion_viaje_id' => isset($body['programacion_viaje_id']) ? (int)$body['programacion_viaje_id'] : null,
            'fecha'                 => isset($body['fecha']) ? trim($body['fecha']) : null,
            'hora'                  => isset($body['hora']) ? trim($body['hora']) : null,
            'estado'                => isset($body['estado']) ? trim($body['estado']) : null,
            'novedad'               => isset($body['novedad']) ? trim($body['novedad']) : null,
        ], fn($v) => $v !== null);

        $this->repository->actualizar($seguimiento, $datos);

        return $this->jsonResponse($response, [
            'mensaje'     => 'Seguimiento actualizado correctamente.',
            'seguimiento' => $seguimiento->fresh()
        ], 200);
    }

    // DELETE /seguimientos/{id}
    public function destroy(Request $request, Response $response, array $args): Response
    {
        $seguimiento = $this->repository->buscarPorId((int)$args['id']);

        if (!$seguimiento) {
            return $this->jsonResponse($response, [
                'error' => 'Registro de seguimiento no encontrado.'
            ], 404);
        }

        $this->repository->eliminar($seguimiento);

        return $this->jsonResponse($response, [
            'mensaje' => 'Registro de seguimiento eliminado correctamente.'
        ], 200);
    }
}