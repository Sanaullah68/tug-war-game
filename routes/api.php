<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\GameController;

Route::get('/questions', [GameController::class, 'getQuestions']);
