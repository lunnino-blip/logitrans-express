<?php

use Slim\App;
use App\Controllers\AuthController;

return function (App $app) {
    $controller = new AuthController();

    $app->post('/login', [$controller, 'login']);
    $app->post('/logout', [$controller, 'logout']);
    $app->get('/validar', [$controller, 'validar']);
};