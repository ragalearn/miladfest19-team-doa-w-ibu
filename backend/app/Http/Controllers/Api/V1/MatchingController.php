<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\CareerMatchingRun;
use App\Services\MatchingService;
use Illuminate\Http\Request;

/** BE02-02 | Matching. POST selalu membuat run baru (tidak menimpa). */
class MatchingController extends Controller
{
    use BE02ApiResponse;

    public function store(Request $request, MatchingService $service)
    {
        $run = $service->run($request->user());
        if ($run->status === 'insufficient_data') {
            return $this->fail('Data belum cukup untuk matching', 422, [
                'code' => 'insufficient_data',
                'required_known_skills' => config('careerpath.matching.min_known_skills'),
                'run_id' => $run->id,
            ]);
        }

        return $this->created($run->load('results.occupation:id,name,slug'), 'Matching selesai');
    }

    /** Riwayat analisis = daftar run milik user. */
    public function index(Request $request)
    {
        $page = CareerMatchingRun::where('user_id', $request->user()->id)->latest('id')->paginate(15);

        return $this->ok($page->items(), 'Request berhasil', [
            'current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total(),
        ]);
    }

    public function show(Request $request, int $id)
    {
        $run = CareerMatchingRun::where('user_id', $request->user()->id)->findOrFail($id);

        return $this->ok($run->load('results.occupation:id,name,slug'));
    }
}
