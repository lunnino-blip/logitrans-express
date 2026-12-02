<?php

use Slim\Factory\AppFactory;
use App\Middlewares\CorsMiddleware;
use App\Middlewares\AuthMiddleware;

require __DIR__ . '/../vendor/autoload.php';
require __DIR__ . '/../app/global/database_config.php';
require __DIR__ . '/../app/Middlewares/cors.php';
require __DIR__ . '/../app/Middlewares/auth.php';

$app = AppFactory::create();
$app->addBodyParsingMiddleware();
$app->add(new AuthMiddleware());
$app->add(new CorsMiddleware());

$routes = require __DIR__ . '/../app/Presentation/Routers/endpoints.php';
$routes($app);

$app->options('/{routes:.+}', function ($request, $response) {
    return $response;
});

$app->run();
