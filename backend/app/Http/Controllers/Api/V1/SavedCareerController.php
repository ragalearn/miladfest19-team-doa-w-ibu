<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\StoreSavedCareerRequest;
use App\Models\Occupation;
use App\Models\SavedCareer;
use Illuminate\Http\Request;

/** BE02-04 | Saved careers. Unik per (user, occupation); hanya pemilik yang boleh kelola. */
class SavedCareerController extends Controller
{
    use BE02ApiResponse;

    public function index(Request $request)
    {
        return $this->paginated(
            SavedCareer::where('user_id', $request->user()->id)->with('occupation:id,name,slug')->orderByDesc('id'),
            $request
        );
    }

    public function store(StoreSavedCareerRequest $request)
    {
        $data = $request->validated();
        Occupation::where('publication_status', config('careerpath.published_status'))->findOrFail($data['occupation_id']);
        $row = SavedCareer::firstOrCreate(['user_id' => $request->user()->id, 'occupation_id' => $data['occupation_id']]);

        return $this->created($row->load('occupation:id,name,slug'), 'Profesi disimpan');
    }

    public function destroy(Request $request, int $occupationId)
    {
        SavedCareer::where('user_id', $request->user()->id)->where('occupation_id', $occupationId)->delete();

        return $this->ok(null, 'Profesi dihapus dari daftar tersimpan');
    }
}
