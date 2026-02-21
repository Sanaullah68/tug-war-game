<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

class GameController extends Controller
{
    public function getQuestions(Request $request)
    {
        $grade = max(1, min(5, (int) $request->query('grade', 1)));
        $count = max(1, min(50, (int) $request->query('count', 10)));

        $questions = [];
        for ($i = 1; $i <= $count; $i++) {
            $question = $this->generateQuestion($grade);
            $questions[] = [
                'id' => $i,
                'text' => $question['text'],
                'answer' => $question['answer'],
            ];
        }

        return response()->json([
            'grade' => $grade,
            'count' => $count,
            'questions' => $questions,
        ]);
    }

    private function generateQuestion(int $grade): array
    {
        if ($grade === 1) {
            return $this->generateAddSub(0, 10, 0, 10);
        }

        if ($grade === 2) {
            return $this->generateAddSub(1, 20, 1, 20);
        }

        if ($grade === 3) {
            $op = $this->pickOp(['+', '-', '*']);
            if ($op === '*') {
                return $this->buildMultiplication(1, 10, 1, 10);
            }

            return $this->buildAddOrSub($op, 10, 99, 1, 50);
        }

        if ($grade === 4) {
            $op = $this->pickOp(['+', '-', '*', '/']);
            if ($op === '*') {
                return $this->buildMultiplication(1, 20, 1, 20);
            }
            if ($op === '/') {
                return $this->buildDivision(2, 9, 2, 12);
            }

            return $this->buildAddOrSub($op, 20, 200, 1, 100);
        }

        $op = $this->pickOp(['+', '-', '*', '/']);
        if ($op === '*') {
            return $this->buildMultiplication(10, 20, 10, 20);
        }
        if ($op === '/') {
            return $this->buildDivision(2, 12, 5, 20);
        }

        return $this->buildAddOrSub($op, 50, 500, 10, 200);
    }

    private function generateAddSub(int $aMin, int $aMax, int $bMin, int $bMax): array
    {
        $op = $this->pickOp(['+', '-']);

        return $this->buildAddOrSub($op, $aMin, $aMax, $bMin, $bMax);
    }

    private function buildAddOrSub(string $op, int $aMin, int $aMax, int $bMin, int $bMax): array
    {
        $a = random_int($aMin, $aMax);
        $b = random_int($bMin, $bMax);

        if ($op === '-') {
            if ($b > $a) {
                [$a, $b] = [$b, $a];
            }

            return [
                'text' => "{$a} - {$b}",
                'answer' => $a - $b,
            ];
        }

        return [
            'text' => "{$a} + {$b}",
            'answer' => $a + $b,
        ];
    }

    private function buildMultiplication(int $aMin, int $aMax, int $bMin, int $bMax): array
    {
        $a = random_int($aMin, $aMax);
        $b = random_int($bMin, $bMax);

        return [
            'text' => "{$a} * {$b}",
            'answer' => $a * $b,
        ];
    }

    private function buildDivision(int $divisorMin, int $divisorMax, int $answerMin, int $answerMax): array
    {
        $divisor = random_int($divisorMin, $divisorMax);
        $answer = random_int($answerMin, $answerMax);
        $dividend = $divisor * $answer;

        return [
            'text' => "{$dividend} / {$divisor}",
            'answer' => $answer,
        ];
    }

    private function pickOp(array $ops): string
    {
        return $ops[array_rand($ops)];
    }
}
