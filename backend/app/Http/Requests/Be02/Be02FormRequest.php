<?php

namespace App\Http\Requests\Be02;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Basis FormRequest BE-02. Otorisasi ditangani middleware (auth:sanctum) dan pengecekan ownership di controller.
 * Format error validasi sengaja TIDAK diubah di sini: ikut handler global Laravel/BE-01 (422 + errors).
 */
abstract class Be02FormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }
}
