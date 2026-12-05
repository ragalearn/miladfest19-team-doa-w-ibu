<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\GuideIndexRequest;
use App\Models\LearningResource;
use App\Models\SkillDevelopmentGuide;

/** BE02-03 | Panduan pengembangan skill + sumber belajar (hanya Published). */
class GuideController extends Controller
{
    use BE02ApiResponse;

    public function index(GuideIndexRequest $request)
    {
        $skillId = $request->validated()['skill_id'];
        $pub = config('careerpath.published_status');

        return $this->ok([
            'guides' => SkillDevelopmentGuide::where('skill_id', $skillId)->where('publication_status', $pub)->orderBy('sequence_order')->get(),
            'resources' => LearningResource::where('skill_id', $skillId)->where('publication_status', $pub)->get(),
        ]);
    }
}
