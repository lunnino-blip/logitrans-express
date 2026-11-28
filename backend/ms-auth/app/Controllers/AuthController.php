<?php

namespace App\Controllers;

use App\Presentation\Repositories\AuthRepository;
use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;

class AuthController
{
    private AuthRepository $repository;

    public function __construct()
    {
        $this->repository = new AuthRepository();
    }

    private function jsonResponse(Response $response, array $data, int $status = 200): Response
    {
        $response->getBody()->write(json_encode($data, JSON_UNESCAPED_UNICODE));
        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withStatus($status);
    }

    // POST /login
    public function login(Request $request, Response $response): Response
    {
        $body = json_decode((string)$request->getBody(), true) ?? [];
        $identificador = trim($body['usuario'] ?? $body['correo'] ?? '');
        $contrasena = trim($body['contrasena'] ?? '');

        if ($identificador === '' || $contrasena === '') {
            return $this->jsonResponse($response, [
                'error' => 'Debe ingresar usuario/correo y contraseña.'
            ], 400);
        }

        $usuario = $this->repository->buscarPorUsuarioOCorreo($identificador);

        if (!$usuario || $usuario->contrasena !== $contrasena) {
            return $this->jsonResponse($response, [
                'error' => 'Credenciales incorrectas.'
            ], 401);
        }

        if ($usuario->estado !== 'activo') {
            return $this->jsonResponse($response, [
                'error' => 'El usuario se encuentra inactivo.'
            ], 403);
        }

        $token = bin2hex(random_bytes(32));
        $this->repository->guardarSesion($usuario, $token);

        return $this->jsonResponse($response, [
            'mensaje' => 'Inicio de sesión exitoso.',
            'token'   => $token,
            'usuario' => [
                'id'      => $usuario->id,
                'nombre'  => $usuario->nombre,
                'correo'  => $usuario->correo,
                'usuario' => $usuario->usuario,
                'rol'     => $usuario->rol
            ]
        ], 200);
    }

    // POST /logout
    public function logout(Request $request, Response $response): Response
    {
        $authHeader = $request->getHeaderLine('Authorization');
        $token = str_replace('Bearer ', '', trim($authHeader));

        if ($token === '') {
            $body = json_decode((string)$request->getBody(), true) ?? [];
            $token = trim($body['token'] ?? '');
        }

        if ($token === '') {
            return $this->jsonResponse($response, [
                'error' => 'Token no proporcionado.'
            ], 400);
        }

        $usuario = $this->repository->buscarPorToken($token);

        if (!$usuario) {
            return $this->jsonResponse($response, [
                'error' => 'Sesión no encontrada o token inválido.'
            ], 404);
        }

        $this->repository->cerrarSesion($usuario);

        return $this->jsonResponse($response, [
            'mensaje' => 'Sesión cerrada correctamente.'
        ], 200);
    }

    // GET /validar
    public function validar(Request $request, Response $response): Response
    {
        $authHeader = $request->getHeaderLine('Authorization');
        $token = str_replace('Bearer ', '', trim($authHeader));

        if ($token === '') {
            return $this->jsonResponse($response, [
                'valido' => false,
                'error'  => 'Token requerido.'
            ], 401);
        }

        $usuario = $this->repository->buscarSesionActivaPorToken($token);

        if (!$usuario) {
            return $this->jsonResponse($response, [
                'valido' => false,
                'error'  => 'Token inválido o sesión expirada.'
            ], 401);
        }

        return $this->jsonResponse($response, [
            'valido'  => true,
            'usuario' => [
                'id'     => $usuario->id,
                'nombre' => $usuario->nombre,
                'rol'    => $usuario->rol
            ]
        ], 200);
    }
}