<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Import\CommitImportBatchRequest;
use App\Http\Requests\Admin\Import\StoreImportBatchRequest;
use App\Http\Requests\Admin\Import\ValidateImportBatchRequest;
use App\Models\ImportBatch;
use App\Services\Admin\Import\ImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminImportController extends Controller
{
    protected ImportService $importService;

    public function __construct(ImportService $importService)
    {
        $this->importService = $importService;
    }

    /**
     * GET /api/admin/imports/template — Unduh template V3 (.xlsx).
     *
     * @return BinaryFileResponse|JsonResponse
     */
    public function template(): BinaryFileResponse|JsonResponse
    {
        try {
            return $this->importService->downloadTemplate();
        } catch (\RuntimeException $e) {
            return response()->json([
                'data' => null,
                'message' => $e->getMessage(),
                'errors' => ['template' => ['phpspreadsheet dependency required']],
                'request_id' => request()->attributes->get('request_id'),
            ], 500);
        }
    }

    /**
     * POST /api/admin/imports — Upload file Excel.
     */
    public function upload(StoreImportBatchRequest $request): JsonResponse
    {
        /** @var UploadedFile $file */
        $file = $request->file('file');

        [$batch, $error] = $this->importService->upload($file, $request->user());

        if ($error) {
            return response()->json([
                'data' => null,
                'message' => 'Gagal mengunggah file.',
                'errors' => ['file' => [$error]],
                'request_id' => request()->attributes->get('request_id'),
            ], 422);
        }

        return response()->json([
            'data' => [
                'batch_id' => $batch->id,
                'status' => $batch->status,
                'original_filename' => $batch->original_filename,
                'file_size' => $batch->file_size,
                'file_hash' => $batch->file_hash,
                'template_version' => $batch->template_version,
                'import_mode' => $batch->import_mode,
                'uploaded_at' => $batch->uploaded_at,
            ],
            'message' => 'File berhasil diunggah. Silakan jalankan validasi sebelum commit.',
            'meta' => null,
            'request_id' => request()->attributes->get('request_id'),
        ], 201);
    }

    /**
     * POST /api/admin/imports/{batchId}/validate — Validasi workbook.
     */
    public function validate(ValidateImportBatchRequest $request, string $batchId): JsonResponse
    {
        $batch = ImportBatch::find($batchId);
        if (! $batch) {
            return response()->json([
                'data' => null,
                'message' => 'Batch impor tidak ditemukan.',
                'errors' => ['batch' => ['Batch ID tidak valid.']],
                'request_id' => request()->attributes->get('request_id'),
            ], 404);
        }

        if ($batch->status !== ImportService::STATUS_UPLOADED) {
            return response()->json([
                'data' => null,
                'message' => 'Batch tidak dapat diverifikasi ulang.',
                'errors' => ['batch' => ['Status batch saat ini: ' . $batch->status]],
                'request_id' => request()->attributes->get('request_id'),
            ], 409);
        }

        try {
            [$canCommit, $error] = $this->importService->validate($batch);

            if ($error) {
                return response()->json([
                    'data' => null,
                    'message' => 'Validasi gagal.',
                    'errors' => ['batch' => [$error]],
                    'request_id' => request()->attributes->get('request_id'),
                ], 422);
            }

            $batch->refresh();

            return response()->json([
                'data' => [
                    'batch_id' => $batch->id,
                    'status' => $batch->status,
                    'can_commit' => $canCommit,
                    'summary' => [
                        'sheet_count' => $batch->sheet_count,
                        'total_rows' => $batch->total_rows,
                        'valid_rows' => $batch->valid_rows,
                        'error_rows' => $batch->error_rows,
                        'warning_rows' => $batch->warning_rows,
                        'duplicate_rows' => $batch->duplicate_rows,
                    ],
                    'validated_at' => $batch->validated_at,
                ],
                'message' => 'Validasi selesai.',
                'meta' => null,
                'request_id' => request()->attributes->get('request_id'),
            ], 200);
        } catch (\RuntimeException $e) {
            return response()->json([
                'data' => null,
                'message' => $e->getMessage(),
                'errors' => ['validation' => ['phpspreadsheet dependency required']],
                'request_id' => request()->attributes->get('request_id'),
            ], 500);
        }
    }

    /**
     * GET /api/admin/imports/{batchId}/preview — Pratinjau batch.
     */
    public function preview(string $batchId): JsonResponse
    {
        $batch = ImportBatch::find($batchId);
        if (! $batch) {
            return response()->json([
                'data' => null,
                'message' => 'Batch impor tidak ditemukan.',
                'errors' => ['batch' => ['Batch ID tidak valid.']],
                'request_id' => request()->attributes->get('request_id'),
            ], 404);
        }

        $preview = $this->importService->preview($batch);

        return response()->json([
            'data' => $preview,
            'message' => 'Pratinjau batch berhasil dimuat.',
            'meta' => null,
            'request_id' => request()->attributes->get('request_id'),
        ], 200);
    }

    /**
     * POST /api/admin/imports/{batchId}/commit — Commit staging ke master tables.
     */
    public function commit(CommitImportBatchRequest $request, string $batchId): JsonResponse
    {
        $batch = ImportBatch::find($batchId);
        if (! $batch) {
            return response()->json([
                'data' => null,
                'message' => 'Batch impor tidak ditemukan.',
                'errors' => ['batch' => ['Batch ID tidak valid.']],
                'request_id' => request()->attributes->get('request_id'),
            ], 404);
        }

        [$success, $error] = $this->importService->commit($batch, $request->user());

        if (! $success) {
            return response()->json([
                'data' => null,
                'message' => 'Gagal commit batch.',
                'errors' => ['batch' => [$error]],
                'request_id' => request()->attributes->get('request_id'),
            ], 409);
        }

        $batch->refresh();

        return response()->json([
            'data' => [
                'batch_id' => $batch->id,
                'status' => $batch->status,
                'committed_counts' => ($batch->validation_summary['committed_counts'] ?? []),
                'committed_at' => $batch->committed_at,
            ],
            'message' => 'Batch berhasil di-commit. Data master disimpan sebagai draft (belum published).',
            'meta' => null,
            'request_id' => request()->attributes->get('request_id'),
        ], 200);
    }

    /**
     * GET /api/admin/imports/{batchId} — Detail batch.
     */
    public function detail(string $batchId): JsonResponse
    {
        $batch = ImportBatch::find($batchId);
        if (! $batch) {
            return response()->json([
                'data' => null,
                'message' => 'Batch impor tidak ditemukan.',
                'errors' => ['batch' => ['Batch ID tidak valid.']],
                'request_id' => request()->attributes->get('request_id'),
            ], 404);
        }

        $detail = $this->importService->detail($batch);

        return response()->json([
            'data' => $detail,
            'message' => 'Detail batch berhasil dimuat.',
            'meta' => null,
            'request_id' => request()->attributes->get('request_id'),
        ], 200);
    }

    /**
     * GET /api/admin/imports — Riwayat impor (pagination).
     */
    public function history(Request $request): JsonResponse
    {
        $query = $this->importService->historyQuery();

        $per = (int) $request->query('per_page', config('careerpath.pagination.default_per_page'));
        if ($per < 1) {
            $per = config('careerpath.pagination.default_per_page');
        }
        $per = min($per, config('careerpath.pagination.max_per_page'));

        $page = (int) $request->query('page', 1);
        if ($page < 1) {
            $page = 1;
        }

        $paginator = $query->forPage($page, $per)->get();

        $total = clone $query;
        $totalCount = $total->count();

        $items = $paginator->map(function ($batch) {
            return [
                'id' => $batch->id,
                'original_filename' => $batch->original_filename,
                'file_size' => $batch->file_size,
                'template_version' => $batch->template_version,
                'import_mode' => $batch->import_mode,
                'status' => $batch->status,
                'total_rows' => $batch->total_rows,
                'valid_rows' => $batch->valid_rows,
                'error_rows' => $batch->error_rows,
                'uploaded_by' => $batch->uploader->name,
                'uploaded_at' => $batch->uploaded_at,
                'committed_at' => $batch->committed_at,
            ];
        })->values()->all();

        return response()->json([
            'data' => $items,
            'message' => 'Riwayat impor berhasil dimuat.',
            'meta' => [
                'current_page' => $page,
                'per_page' => $per,
                'total' => $totalCount,
                'last_page' => max(1, (int) ceil($totalCount / $per)),
            ],
            'request_id' => request()->attributes->get('request_id'),
        ], 200);
    }

    /**
     * GET /api/admin/imports/{batchId}/error-report — Unduh laporan error (.xlsx).
     *
     * @return BinaryFileResponse|JsonResponse
     */
    public function errorReport(string $batchId): BinaryFileResponse|JsonResponse
    {
        $batch = ImportBatch::find($batchId);
        if (! $batch) {
            return response()->json([
                'data' => null,
                'message' => 'Batch impor tidak ditemukan.',
                'errors' => ['batch' => ['Batch ID tidak valid.']],
                'request_id' => request()->attributes->get('request_id'),
            ], 404);
        }

        $hasErrors = $batch->validationErrors()->exists();
        if (! $hasErrors) {
            return response()->json([
                'data' => null,
                'message' => 'Tidak ada error report untuk batch ini.',
                'errors' => ['batch' => ['Tidak ada validation error.']],
                'request_id' => request()->attributes->get('request_id'),
            ], 404);
        }

        try {
            return $this->importService->generateErrorReport($batch);
        } catch (\RuntimeException $e) {
            return response()->json([
                'data' => null,
                'message' => $e->getMessage(),
                'errors' => ['error_report' => ['phpspreadsheet dependency required']],
                'request_id' => request()->attributes->get('request_id'),
            ], 500);
        }
    }
}
