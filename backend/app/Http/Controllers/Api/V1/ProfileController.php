<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\ProfileResourceRequest;
use App\Http\Requests\Be02\StoreReadinessAnalysisRequest;
use App\Http\Requests\Be02\StoreUserSkillRequest;
use App\Http\Requests\Be02\SyncPreferencesRequest;
use App\Http\Requests\Be02\SyncSkillsRequest;
use App\Http\Requests\Be02\UpsertProfileRequest;
use App\Models\AnalysisSnapshot;
use App\Models\CareerMatchingRun;
use App\Models\SkillGapAnalysis;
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
        $user = $request->user();
        $row = match ($resource) {
            'educations' => $user->educations()->create($request->validated()),
            'experiences' => $user->experiences()->create($request->validated()),
            'interests' => $user->userInterests()->create($request->validated()),
            default => abort(404),
        };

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

    /** GET /me/skills — daftar skill user dengan detail skill. */
    public function getSkills(Request $request)
    {
        $uid = $request->user()->id;

        return $this->paginated(
            UserSkill::where('user_id', $uid)->with('skill:id,name')->orderBy('id'),
            $request,
            'Skill pengguna berhasil dimuat'
        );
    }

    /** POST /me/skills — tambah satu skill untuk user login. */
    public function storeSkill(StoreUserSkillRequest $request)
    {
        $uid = $request->user()->id;
        $data = $request->validated();

        $row = UserSkill::updateOrCreate(
            ['user_id' => $uid, 'skill_id' => $data['skill_id']],
            ['current_level' => $data['current_level'] ?? null, 'source_type' => $data['source_type'] ?? 'self_report']
        );

        return $this->created($row->load('skill:id,name'), 'Skill berhasil ditambahkan');
    }

    /** PUT /me/skills/{id} — perbarui level skill milik user login. */
    public function updateSkill(UpdateUserSkillRequest $request, int $id)
    {
        $uid = $request->user()->id;
        $data = $request->validated();

        $row = UserSkill::where('user_id', $uid)->where('id', $id)->firstOrFail();
        $row->update($data);

        return $this->ok($row->load('skill:id,name'), 'Skill berhasil diperbarui');
    }

    /** POST /readiness/analyses — kesiapan matching untuk profesi tertentu. */
    public function storeReadinessAnalysis(StoreReadinessAnalysisRequest $request)
    {
        $uid = $request->user()->id;
        $data = $request->validated();
        $occId = $data['occupation_id'];
        $sourceRunId = $data['source_run_id'] ?? null;

        $min = config('careerpath.matching.min_known_skills');
        $known = UserSkill::where('user_id', $uid)->whereNotNull('current_level')->count();

        $missing = [];
        if (! UserProfile::where('user_id', $uid)->exists()) { $missing[] = 'profile'; }
        if ($known < $min) { $missing[] = 'known_skills'; }

        $ready = $known >= $min && empty($missing);

        $payload = [
            'user_id' => $uid,
            'occupation_id' => $occId,
            'source_run_id' => $sourceRunId,
            'ready_for_matching' => $ready,
            'known_skill_count' => $known,
            'required_known_skills' => $min,
            'missing' => $missing,
            'analyzed_at' => now(),
        ];

        $snapshot = AnalysisSnapshot::create([
            'matching_run_id' => $sourceRunId,
            'skill_gap_analysis_id' => null,
            'algorithm_version' => config('careerpath.matching.algorithm_version'),
            'payload' => $payload,
        ]);

        return $this->created([
            'id' => $snapshot->id,
            'ready_for_matching' => $ready,
            'known_skill_count' => $known,
            'required_known_skills' => $min,
            'missing' => $missing,
        ], 'Analisis kesiapan berhasil disimpan');
    }

    /** GET /me/analysis-history — riwayat analisis (matching run + skill gap) user login. */
    public function analysisHistory(Request $request)
    {
        $uid = $request->user()->id;

        $runs = CareerMatchingRun::where('user_id', $uid)
            ->with('results.occupation:id,name,slug')
            ->orderByDesc('id')
            ->get()
            ->map(fn ($r) => [
                'id' => 'run_' . $r->id,
                'type' => 'matching',
                'title' => 'Hasil Matching Karier',
                'occupation_id' => null,
                'score' => null,
                'status' => $r->status,
                'created_at' => $r->created_at,
                'data' => $r->results->map(fn ($res) => [
                    'occupation_id' => $res->occupation_id,
                    'occupation_name' => $res->occupation->name ?? null,
                    'occupation_slug' => $res->occupation->slug ?? null,
                    'score' => $res->score,
                    'relevance_label' => $res->relevance_label,
                    'rank_order' => $res->rank_order,
                ]),
            ]);

        $gaps = SkillGapAnalysis::where('user_id', $uid)
            ->with('occupation:id,name,slug')
            ->orderByDesc('id')
            ->get()
            ->map(fn ($g) => [
                'id' => 'gap_' . $g->id,
                'type' => 'skill_gap',
                'title' => 'Analisis Skill Gap',
                'occupation_id' => $g->occupation_id,
                'occupation_name' => $g->occupation->name ?? null,
                'occupation_slug' => $g->occupation->slug ?? null,
                'score' => null,
                'status' => 'completed',
                'created_at' => $g->created_at,
                'data' => $g->results->map(fn ($res) => [
                    'skill_id' => $res->skill_id,
                    'skill_name' => $res->skill->name ?? null,
                    'current_level' => $res->current_level,
                    'target_level' => $res->target_level,
                    'requirement_type' => $res->requirement_type,
                    'gap_value' => $res->gap_value,
                    'status' => $res->status,
                ]),
            ]);

        $combined = $runs->concat($gaps)->sortByDesc('created_at')->values();

        $per = (int) $request->query('per_page', config('careerpath.pagination.default_per_page'));
        if ($per < 1) {
            $per = config('careerpath.pagination.default_per_page');
        }
        $per = min($per, config('careerpath.pagination.max_per_page'));
        $page = (int) $request->query('page', 1);
        if ($page < 1) {
            $page = 1;
        }

        $offset = ($page - 1) * $per;
        $paged = $combined->slice($offset, $per)->values();

        return $this->ok($paged, 'Riwayat analisis berhasil dimuat', [
            'current_page' => $page,
            'per_page' => $per,
            'total' => $combined->count(),
            'last_page' => max(1, (int) ceil($combined->count() / $per)),
        ]);
    }

    /** GET /me/analysis-history/{id} — detail snapshot analisis. */
    public function analysisSnapshot(Request $request, string $id)
    {
        $uid = $request->user()->id;

        if (str_starts_with($id, 'run_')) {
            $runId = (int) substr($id, 4);
            $run = CareerMatchingRun::where('user_id', $uid)->findOrFail($runId);

            return $this->ok([
                'id' => 'run_' . $run->id,
                'type' => 'matching',
                'title' => 'Hasil Matching Karier',
                'status' => $run->status,
                'created_at' => $run->created_at,
                'data' => $run->results->map(fn ($res) => [
                    'occupation_id' => $res->occupation_id,
                    'occupation_name' => $res->occupation->name ?? null,
                    'occupation_slug' => $res->occupation->slug ?? null,
                    'score' => $res->score,
                    'relevance_label' => $res->relevance_label,
                    'rank_order' => $res->rank_order,
                    'reasons' => $res->reasons,
                    'supporting_skills' => $res->supporting_skills,
                    'gaps' => $res->gaps,
                    'requirement_status' => $res->requirement_status,
                ]),
            ]);
        }

        if (str_starts_with($id, 'gap_')) {
            $gapId = (int) substr($id, 4);
            $gap = SkillGapAnalysis::where('user_id', $uid)->with('results.skill:id,name')->findOrFail($gapId);

            return $this->ok([
                'id' => 'gap_' . $gap->id,
                'type' => 'skill_gap',
                'title' => 'Analisis Skill Gap',
                'occupation_id' => $gap->occupation_id,
                'occupation_name' => $gap->occupation->name ?? null,
                'occupation_slug' => $gap->occupation->slug ?? null,
                'status' => 'completed',
                'created_at' => $gap->created_at,
                'data' => $gap->results->map(fn ($res) => [
                    'skill_id' => $res->skill_id,
                    'skill_name' => $res->skill->name ?? null,
                    'current_level' => $res->current_level,
                    'target_level' => $res->target_level,
                    'requirement_type' => $res->requirement_type,
                    'gap_value' => $res->gap_value,
                    'status' => $res->status,
                ]),
            ]);
        }

        return $this->fail('Snapshot analisis tidak ditemukan', 404);
    }
}
