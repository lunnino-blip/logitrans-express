<?php

use Slim\App;
use App\Controllers\ConductorController;

return function (App $app) {
    $controller = new ConductorController();

    $app->get('/conductores', [$controller, 'index']);
    $app->get('/conductores/{id}', [$controller, 'show']);
    $app->post('/conductores', [$controller, 'store']);
    $app->put('/conductores/{id}', [$controller, 'update']);
    $app->delete('/conductores/{id}', [$controller, 'destroy']);
};