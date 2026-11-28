<?php

namespace App\Presentation\Repositories;

use App\Models\Usuario;

class AuthRepository
{
    public function buscarPorUsuarioOCorreo(string $identificador): ?Usuario
    {
        return Usuario::where('usuario', $identificador)
            ->orWhere('correo', $identificador)
            ->first();
    }

    public function buscarPorToken(string $token): ?Usuario
    {
        return Usuario::where('token', $token)->first();
    }

    public function buscarSesionActivaPorToken(string $token): ?Usuario
    {
        return Usuario::where('token', $token)
            ->where('sesion_activa', true)
            ->where('estado', 'activo')
            ->first();
    }

    public function guardarSesion(Usuario $usuario, string $token): bool
    {
        $usuario->token = $token;
        $usuario->sesion_activa = true;
        return $usuario->save();
    }

    public function cerrarSesion(Usuario $usuario): bool
    {
        $usuario->token = null;
        $usuario->sesion_activa = false;
        return $usuario->save();
    }
}