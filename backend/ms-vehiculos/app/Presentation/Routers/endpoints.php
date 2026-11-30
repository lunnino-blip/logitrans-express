<?php

use Slim\App;
use App\Controllers\VehiculoController;

return function (App $app) {
    $controller = new VehiculoController();

    $app->get('/vehiculos', [$controller, 'index']);
    $app->get('/vehiculos/{id}', [$controller, 'show']);
    $app->post('/vehiculos', [$controller, 'store']);
    $app->put('/vehiculos/{id}', [$controller, 'update']);
    $app->delete('/vehiculos/{id}', [$controller, 'destroy']);
};