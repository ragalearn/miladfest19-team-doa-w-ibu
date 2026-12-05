<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\ProfileResourceRequest;
use App\Http\Requests\Be02\SyncPreferencesRequest;
use App\Http\Requests\Be02\SyncSkillsRequest;
use App\Http\Requests\Be02\UpsertProfileRequest;
use App\Models\UserEducation;
use App\Models\UserExperience;
use App\Models\UserInterest;
use App\Models\UserProfile;
use App\Models\UserSkill;
use App\Models\UserWorkPreference;
use Illuminate\Http\Request;

/** BE02-00 | Profil, pendidikan, skill, pengalaman, minat, preferensi. Semua data dibatasi ke user login. */
class ProfileController extends Controller
{
    use BE02ApiResponse;

    public function show(Request $request)
    {
        $uid = $request->user()->id;

        return $this->ok([
            'profile' => UserProfile::where('user_id', $uid)->first(),
            'educations' => UserEducation::where('user_id', $uid)->get(),
            'skills' => UserSkill::where('user_id', $uid)->with('skill:id,name')->get(),
            'experiences' => UserExperience::where('user_id', $uid)->get(),
            'interests' => UserInterest::where('user_id', $uid)->get(),
            'work_preferences' => UserWorkPreference::where('user_id', $uid)->pluck('preference_code'),
        ]);
    }

    public function upsertProfile(UpsertProfileRequest $request)
    {
        $profile = UserProfile::updateOrCreate(['user_id' => $request->user()->id], $request->validated());

        return $this->ok($profile, 'Profil disimpan');
    }

    /** PUT /me/skills — bulk upsert. current_level boleh null (= unknown, BUKAN 0). */
    public function syncSkills(SyncSkillsRequest $request)
    {
        $uid = $request->user()->id;
        foreach ($request->validated()['skills'] as $row) {
            UserSkill::updateOrCreate(
                ['user_id' => $uid, 'skill_id' => $row['skill_id']],
                ['current_level' => $row['current_level'] ?? null]
            );
        }

        return $this->ok(UserSkill::where('user_id', $uid)->get(), 'Skill disimpan');
    }

    public function deleteSkill(Request $request, int $skillId)
    {
        UserSkill::where('user_id', $request->user()->id)->where('skill_id', $skillId)->delete();

        return $this->ok(null, 'Skill dihapus');
    }

    public function syncPreferences(SyncPreferencesRequest $request)
    {
        $uid = $request->user()->id;
        UserWorkPreference::where('user_id', $uid)->delete();
        foreach (array_unique($request->validated()['preferences']) as $code) {
            UserWorkPreference::create(['user_id' => $uid, 'preference_code' => $code]);
        }

        return $this->ok(UserWorkPreference::where('user_id', $uid)->pluck('preference_code'), 'Preferensi disimpan');
    }

    /** CRUD sederhana untuk educations | experiences | interests (aturan validasi ada di ProfileResourceRequest). */
    private function modelFor(string $resource): string
    {
        return match ($resource) {
            'educations' => UserEducation::class,
            'experiences' => UserExperience::class,
            'interests' => UserInterest::class,
            default => abort(404),
        };
    }

    public function index(Request $request, string $resource)
    {
        $model = $this->modelFor($resource);

        return $this->paginated($model::where('user_id', $request->user()->id)->orderBy('id'), $request);
    }

    public function store(ProfileResourceRequest $request, string $resource)
    {
        $model = $this->modelFor($resource);
        $row = $model::create($request->validated() + ['user_id' => $request->user()->id]);

        return $this->created($row);
    }

    public function update(ProfileResourceRequest $request, string $resource, int $id)
    {
        $model = $this->modelFor($resource);
        $row = $model::where('user_id', $request->user()->id)->findOrFail($id); // ownership
        $row->update($request->validated());

        return $this->ok($row, 'Data diperbarui');
    }

    public function destroy(Request $request, string $resource, int $id)
    {
        $model = $this->modelFor($resource);
        $model::where('user_id', $request->user()->id)->findOrFail($id)->delete();

        return $this->ok(null, 'Data dihapus');
    }

    /** Readiness dihitung saat diminta (tidak dipersistenkan). Batas dari config (API-OD-06, provisional). */
    public function readiness(Request $request)
    {
        $uid = $request->user()->id;
        $known = UserSkill::where('user_id', $uid)->whereNotNull('current_level')->count();
        $min = config('careerpath.matching.min_known_skills');
        $missing = [];
        if (! UserProfile::where('user_id', $uid)->exists()) { $missing[] = 'profile'; }
        if ($known < $min) { $missing[] = 'known_skills'; }

        return $this->ok([
            'ready_for_matching' => $known >= $min,
            'known_skill_count' => $known,
            'required_known_skills' => $min,
            'missing' => $missing,
        ]);
    }
}
