<?php

use Slim\App;
use App\Controllers\RutaController;
use App\Controllers\ProgramacionController;

return function (App $app) {
    $rutaController = new RutaController();
    $programacionController = new ProgramacionController();

    // Rutas
    $app->get('/rutas', [$rutaController, 'index']);
    $app->get('/rutas/{id}', [$rutaController, 'show']);
    $app->post('/rutas', [$rutaController, 'store']);
    $app->put('/rutas/{id}', [$rutaController, 'update']);
    $app->delete('/rutas/{id}', [$rutaController, 'destroy']);

    // Programación de viajes
    $app->get('/programaciones', [$programacionController, 'index']);
    $app->get('/programaciones/{id}', [$programacionController, 'show']);
    $app->post('/programaciones', [$programacionController, 'store']);
    $app->put('/programaciones/{id}', [$programacionController, 'update']);
    $app->delete('/programaciones/{id}', [$programacionController, 'destroy']);
};