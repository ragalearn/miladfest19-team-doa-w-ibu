<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $this->updateValues([
            'formal' => 'Formal',
            'relevant' => 'Relevant',
            'alternative' => 'Alternative',
        ]);
    }

    public function down(): void
    {
        $this->updateValues([
            'Formal' => 'formal',
            'Relevant' => 'relevant',
            'Alternative' => 'alternative',
        ]);
    }

    private function updateValues(array $map): void
    {
        foreach ($map as $from => $to) {
            DB::table('occupation_educations')
                ->where('relationship_type', $from)
                ->update(['relationship_type' => $to]);
        }
    }
};
