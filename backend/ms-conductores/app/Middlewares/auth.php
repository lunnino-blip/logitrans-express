<?php

namespace App\Middlewares;

use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface as RequestHandler;
use Slim\Psr7\Response;

class AuthMiddleware
{
    public function __invoke(Request $request, RequestHandler $handler): Response
    {
        if ($request->getMethod() === 'OPTIONS') {
            return $handler->handle($request);
        }

        $authHeader = $request->getHeaderLine('Authorization');
        $token = str_replace('Bearer ', '', trim($authHeader));

        if ($token === '') {
            return $this->unauthorized('Token de autorización requerido.');
        }

        $ch = curl_init('http://127.0.0.1:8001/validar');
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Authorization: Bearer ' . $token,
            'Accept: application/json'
        ]);
        curl_setopt($ch, CURLOPT_TIMEOUT, 5);

        $result = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode !== 200 || !$result) {
            return $this->unauthorized('Token inválido o sesión expirada.');
        }

        $data = json_decode($result, true);
        if (empty($data['valido'])) {
            return $this->unauthorized('Sesión no autorizada.');
        }

        $request = $request->withAttribute('usuario', $data['usuario']);
        return $handler->handle($request);
    }

    private function unauthorized(string $mensaje): Response
    {
        $response = new Response();
        $response->getBody()->write(json_encode(['error' => $mensaje], JSON_UNESCAPED_UNICODE));
        return $response
            ->withHeader('Content-Type', 'application/json')
            ->withStatus(401);
    }
}
