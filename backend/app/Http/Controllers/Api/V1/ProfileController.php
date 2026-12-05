<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\UserEducation;
use App\Models\UserExperience;
use App\Models\UserInterest;
use App\Models\UserProfile;
use App\Models\UserSkill;
use App\Models\UserWorkPreference;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** BE02-00 | Profil, pendidikan, skill, pengalaman, minat, preferensi. Semua data dibatasi ke user login. */
class ProfileController extends Controller
{
    use BE02ApiResponse;

    private function levelRule(): array
    {
        $r = config('careerpath.skill_levels');

        return ['nullable', 'integer', 'between:'.$r['min'].','.$r['max']];
    }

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

    public function upsertProfile(Request $request)
    {
        $data = $request->validate([
            'education_status' => 'nullable|string|max:100',
            'field_of_study' => 'nullable|string|max:150',
            'age_range' => 'nullable|string|max:20',
            'location' => 'nullable|string|max:150',
        ]);
        $profile = UserProfile::updateOrCreate(['user_id' => $request->user()->id], $data);

        return $this->ok($profile, 'Profil disimpan');
    }

    /** PUT /me/skills — bulk upsert. current_level boleh null (= unknown, BUKAN 0). */
    public function syncSkills(Request $request)
    {
        $data = $request->validate([
            'skills' => 'required|array|max:200',
            'skills.*.skill_id' => 'required|integer|exists:skills,id',
            'skills.*.current_level' => $this->levelRule(),
        ]);
        $uid = $request->user()->id;
        foreach ($data['skills'] as $row) {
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

    public function syncPreferences(Request $request)
    {
        $data = $request->validate(['preferences' => 'required|array|max:30', 'preferences.*' => 'string|max:50']);
        $uid = $request->user()->id;
        UserWorkPreference::where('user_id', $uid)->delete();
        foreach (array_unique($data['preferences']) as $code) {
            UserWorkPreference::create(['user_id' => $uid, 'preference_code' => $code]);
        }

        return $this->ok(UserWorkPreference::where('user_id', $uid)->pluck('preference_code'), 'Preferensi disimpan');
    }

    /** CRUD sederhana untuk educations | experiences | interests. */
    private function map(string $resource): array
    {
        return match ($resource) {
            'educations' => [UserEducation::class, [
                'education_level' => 'required|string|max:100', 'program_name' => 'nullable|string|max:150',
                'institution' => 'nullable|string|max:150', 'qualification' => 'nullable|string|max:150',
            ]],
            'experiences' => [UserExperience::class, [
                'type' => ['required', Rule::in(['job', 'internship', 'project', 'practice', 'organization'])],
                'title' => 'required|string|max:200', 'description' => 'nullable|string|max:3000',
                'started_at' => 'nullable|date', 'ended_at' => 'nullable|date|after_or_equal:started_at',
            ]],
            'interests' => [UserInterest::class, [
                'occupation_id' => 'nullable|integer|exists:occupations,id', 'category_code' => 'nullable|string|max:50',
                'notes' => 'nullable|string|max:255',
            ]],
            default => abort(404),
        };
    }

    public function index(Request $request, string $resource)
    {
        [$model] = $this->map($resource);

        return $this->ok($model::where('user_id', $request->user()->id)->get());
    }

    public function store(Request $request, string $resource)
    {
        [$model, $rules] = $this->map($resource);
        $row = $model::create($request->validate($rules) + ['user_id' => $request->user()->id]);

        return $this->created($row);
    }

    public function update(Request $request, string $resource, int $id)
    {
        [$model, $rules] = $this->map($resource);
        $row = $model::where('user_id', $request->user()->id)->findOrFail($id); // ownership
        $row->update($request->validate($rules));

        return $this->ok($row, 'Data diperbarui');
    }

    public function destroy(Request $request, string $resource, int $id)
    {
        [$model] = $this->map($resource);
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
