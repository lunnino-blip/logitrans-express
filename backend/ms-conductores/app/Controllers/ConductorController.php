<?php

namespace App\Controllers;

use App\Presentation\Repositories\ConductorRepository;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class ConductorController
{
    private ConductorRepository $repository;

    public function __construct()
    {
        $this->repository = new ConductorRepository();
    }

    private function jsonResponse(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data, JSON_UNESCAPED_UNICODE));
        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withStatus($status);
    }

    // GET /conductores
    public function index(Request $request, Response $response): Response
    {
        $params = $request->getQueryParams();
        $estado = $params['estado'] ?? null;
        $conductores = $this->repository->obtenerTodos($estado);

        return $this->jsonResponse($response, [
            'conductores' => $conductores
        ], 200);
    }

    // GET /conductores/{id}
    public function show(Request $request, Response $response, array $args): Response
    {
        $conductor = $this->repository->buscarPorId((int)$args['id']);

        if (!$conductor) {
            return $this->jsonResponse($response, [
                'error' => 'Conductor no encontrado.'
            ], 404);
        }

        return $this->jsonResponse($response, [
            'conductor' => $conductor
        ], 200);
    }

    // POST /conductores
    public function store(Request $request, Response $response): Response
    {
        $body = json_decode((string)$request->getBody(), true) ?? [];

        $nombre = trim($body['nombre'] ?? '');
        $documento = trim($body['documento'] ?? '');
        $licencia = trim($body['licencia'] ?? '');
        $categoria = trim($body['categoria_licencia'] ?? '');
        $telefono = trim($body['telefono'] ?? '');
        $estado = trim($body['estado'] ?? 'activo');

        if ($nombre === '' || $documento === '' || $licencia === '' || $categoria === '') {
            return $this->jsonResponse($response, [
                'error' => 'Nombre, documento, licencia y categoría de licencia son obligatorios.'
            ], 400);
        }

        if ($this->repository->buscarPorDocumento($documento)) {
            return $this->jsonResponse($response, [
                'error' => 'Ya existe un conductor registrado con ese número de documento.'
            ], 409);
        }

        $conductor = $this->repository->crear([
            'nombre'             => $nombre,
            'documento'          => $documento,
            'licencia'           => $licencia,
            'categoria_licencia' => $categoria,
            'telefono'           => $telefono,
            'estado'             => $estado
        ]);

        return $this->jsonResponse($response, [
            'mensaje'   => 'Conductor registrado exitosamente.',
            'conductor' => $conductor
        ], 201);
    }

    // PUT /conductores/{id}
    public function update(Request $request, Response $response, array $args): Response
    {
        $id = (int)$args['id'];
        $conductor = $this->repository->buscarPorId($id);

        if (!$conductor) {
            return $this->jsonResponse($response, [
                'error' => 'Conductor no encontrado.'
            ], 404);
        }

        $body = json_decode((string)$request->getBody(), true) ?? [];

        if (isset($body['documento']) && trim($body['documento']) !== '') {
            $doc = trim($body['documento']);
            if ($this->repository->buscarPorDocumento($doc, $id)) {
                return $this->jsonResponse($response, [
                    'error' => 'Otro conductor ya posee ese número de documento.'
                ], 409);
            }
        }

        $datos = array_filter([
            'nombre'             => isset($body['nombre']) ? trim($body['nombre']) : null,
            'documento'          => isset($body['documento']) ? trim($body['documento']) : null,
            'licencia'           => isset($body['licencia']) ? trim($body['licencia']) : null,
            'categoria_licencia' => isset($body['categoria_licencia']) ? trim($body['categoria_licencia']) : null,
            'telefono'           => isset($body['telefono']) ? trim($body['telefono']) : null,
            'estado'             => isset($body['estado']) ? trim($body['estado']) : null,
        ], fn($v) => $v !== null);

        $this->repository->actualizar($conductor, $datos);

        return $this->jsonResponse($response, [
            'mensaje'   => 'Conductor actualizado correctamente.',
            'conductor' => $conductor->fresh()
        ], 200);
    }

    // DELETE /conductores/{id}
    public function destroy(Request $request, Response $response, array $args): Response
    {
        $conductor = $this->repository->buscarPorId((int)$args['id']);

        if (!$conductor) {
            return $this->jsonResponse($response, [
                'error' => 'Conductor no encontrado.'
            ], 404);
        }

        $this->repository->eliminar($conductor);

        return $this->jsonResponse($response, [
            'mensaje' => 'Conductor eliminado correctamente.'
        ], 200);
    }
}