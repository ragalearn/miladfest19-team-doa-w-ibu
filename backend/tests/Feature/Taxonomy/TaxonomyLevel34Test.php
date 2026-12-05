<?php

namespace Tests\Feature\Taxonomy;

use App\Models\Occupation;
use App\Models\OccupationCategory;
use App\Models\OccupationGroup;
use App\Models\OccupationSkill;
use App\Models\OccupationSubcategory;
use App\Models\Skill;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TaxonomyLevel34Test extends TestCase
{
    use RefreshDatabase;

    private function createChain(): array
    {
        $category = OccupationCategory::create([
            'code' => 'technology',
            'name' => 'Teknologi',
            'description' => 'Bidang teknologi',
            'publication_status' => 'published',
        ]);

        $subcategory = OccupationSubcategory::create([
            'category_id' => $category->id,
            'code' => 'software-engineering',
            'name' => 'Rekayasa Perangkat Lunak',
            'publication_status' => 'published',
        ]);

        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'backend',
            'name' => 'Backend Development',
            'description' => 'Pengembangan backend',
            'publication_status' => 'published',
        ]);

        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'backend-dev',
            'slug' => 'backend-developer',
            'name' => 'Backend Developer',
            'summary' => 'Membangun sistem backend',
            'publication_status' => 'published',
        ]);

        $skill = Skill::create([
            'code' => 'php',
            'name' => 'PHP',
            'description' => 'Bahasa pemrograman PHP',
        ]);

        return [
            'category' => $category,
            'subcategory' => $subcategory,
            'group' => $group,
            'occupation' => $occupation,
            'skill' => $skill,
        ];
    }

    public function test_all_four_tables_can_be_created(): void
    {
        $this->createChain();

        $this->assertDatabaseHas('occupation_categories', ['code' => 'technology']);
        $this->assertDatabaseHas('occupation_subcategories', ['code' => 'software-engineering']);
        $this->assertDatabaseHas('occupation_groups', ['code' => 'backend']);
        $this->assertDatabaseHas('occupations', ['code' => 'backend-dev']);
        $this->assertDatabaseHas('skills', ['code' => 'php']);
        $this->assertDatabaseCount('occupation_skills', 0);
    }

    public function test_category_has_subcategories_relationship(): void
    {
        $data = $this->createChain();

        $this->assertTrue($data['category']->subcategories()->exists());
        $this->assertEquals('software-engineering', $data['category']->subcategories->first()->code);
    }

    public function test_subcategory_has_category_and_occupation_groups(): void
    {
        $data = $this->createChain();

        $this->assertEquals('technology', $data['subcategory']->category->code);
        $this->assertTrue($data['subcategory']->occupationGroups()->exists());
        $this->assertEquals('backend', $data['subcategory']->occupationGroups->first()->code);
    }

    public function test_group_has_subcategory_and_occupations(): void
    {
        $data = $this->createChain();

        $this->assertEquals('software-engineering', $data['group']->subcategory->code);
        $this->assertTrue($data['group']->occupations()->exists());
        $this->assertEquals('Backend Developer', $data['group']->occupations->first()->name);
    }

    public function test_occupation_has_group_and_occupation_skills(): void
    {
        $data = $this->createChain();

        $this->assertEquals('backend', $data['occupation']->group->code);

        $data['occupation']->skills()->attach($data['skill']->id);

        $this->assertTrue($data['occupation']->occupationSkills()->exists());
    }

    public function test_occupation_has_skills_many_to_many_with_pivot(): void
    {
        $data = $this->createChain();

        $data['occupation']->skills()->attach($data['skill']->id, [
            'requirement_type' => 'required',
            'target_level' => 4,
            'priority' => 1,
        ]);

        $this->assertTrue($data['occupation']->skills->contains('id', $data['skill']->id));
        $pivot = $data['occupation']->skills->first()->pivot;
        $this->assertEquals('required', $pivot->requirement_type);
        $this->assertEquals(4, $pivot->target_level);
        $this->assertEquals(1, $pivot->priority);
        $this->assertNotNull($pivot->created_at);
        $this->assertNotNull($pivot->updated_at);
    }

    public function test_skill_has_occupations_many_to_many(): void
    {
        $data = $this->createChain();

        $data['occupation']->skills()->attach($data['skill']->id, [
            'requirement_type' => 'recommended',
            'target_level' => 3,
        ]);

        $this->assertTrue($data['skill']->occupations->contains('id', $data['occupation']->id));
        $pivot = $data['skill']->occupations->first()->pivot;
        $this->assertEquals('recommended', $pivot->requirement_type);
        $this->assertEquals(3, $pivot->target_level);
    }

    public function test_occupation_skill_has_occupation_and_skill_relationships(): void
    {
        $data = $this->createChain();

        $data['occupation']->skills()->attach($data['skill']->id);

        $occupationSkill = OccupationSkill::where('occupation_id', $data['occupation']->id)
            ->where('skill_id', $data['skill']->id)
            ->first();

        $this->assertNotNull($occupationSkill);
        $this->assertEquals('backend-dev', $occupationSkill->occupation->code);
        $this->assertEquals('php', $occupationSkill->skill->code);
    }

    public function test_unique_constraint_on_occupation_skills(): void
    {
        $data = $this->createChain();

        $data['occupation']->skills()->attach($data['skill']->id);

        $this->expectException(\Illuminate\Database\QueryException::class);
        $data['occupation']->skills()->attach($data['skill']->id);
    }

    public function test_foreign_key_delete_behavior_restrict_on_group(): void
    {
        $data = $this->createChain();

        $this->expectException(\Illuminate\Database\QueryException::class);
        $data['group']->delete();
    }

    public function test_foreign_key_delete_behavior_restrict_on_subcategory(): void
    {
        $data = $this->createChain();

        $this->expectException(\Illuminate\Database\QueryException::class);
        $data['subcategory']->delete();
    }

    public function test_foreign_key_delete_behavior_cascade_on_occupation(): void
    {
        $data = $this->createChain();

        $data['occupation']->skills()->attach($data['skill']->id);

        $data['occupation']->delete();

        $this->assertDatabaseMissing('occupation_skills', [
            'occupation_id' => $data['occupation']->id,
        ]);
    }

    public function test_foreign_key_delete_behavior_restrict_on_skill(): void
    {
        $data = $this->createChain();

        $data['occupation']->skills()->attach($data['skill']->id);

        $this->expectException(\Illuminate\Database\QueryException::class);
        $data['skill']->delete();
    }

    public function test_required_parent_relationships(): void
    {
        $this->expectException(\Illuminate\Database\QueryException::class);
        OccupationGroup::create([
            'subcategory_id' => null,
            'code' => 'orphan',
            'name' => 'Orphan Group',
        ]);
    }

    public function test_publication_status_default_on_group_and_occupation(): void
    {
        $subcategory = OccupationSubcategory::create([
            'category_id' => OccupationCategory::create([
                'code' => 'health',
                'name' => 'Kesehatan',
                'publication_status' => 'published',
            ])->id,
            'code' => 'medicine',
            'name' => 'Kedokteran',
            'publication_status' => 'published',
        ]);

        $group = OccupationGroup::create([
            'subcategory_id' => $subcategory->id,
            'code' => 'cardiology',
            'name' => 'Cardiology',
        ]);
        $this->assertEquals('draft', $group->refresh()->publication_status);

        $occupation = Occupation::create([
            'group_id' => $group->id,
            'code' => 'cardiologist',
            'slug' => 'cardiologist',
            'name' => 'Cardiologist',
        ]);
        $this->assertEquals('draft', $occupation->refresh()->publication_status);
    }

    public function test_skills_do_not_have_publication_status_column(): void
    {
        $schema = \Illuminate\Support\Facades\Schema::getColumnListing('skills');
        $this->assertArrayNotHasKey('publication_status', array_flip($schema));
    }
}
