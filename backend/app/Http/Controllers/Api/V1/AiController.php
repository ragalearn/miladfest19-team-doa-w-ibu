<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Concerns\BE02ApiResponse;
use App\Http\Controllers\Controller;
use App\Http\Requests\Be02\StoreAiConversationRequest;
use App\Http\Requests\Be02\StoreAiMessageRequest;
use App\Models\AiConversation;
use App\Models\AiMessage;
use Illuminate\Http\Request;

/**
 * BE02-05 | Asisten AI. Provider belum terintegrasi (API-OD-09) => SELALU mode 'fallback'
 * dan diberi label jujur. Jangan ubah label ini menjadi 'live' sebelum provider terpasang & teruji.
 */
class AiController extends Controller
{
    use BE02ApiResponse;

    private function mode(): string
    {
        return 'fallback'; // TODO(API-OD-09): 'live' hanya jika provider benar-benar terintegrasi
    }

    public function index(Request $request)
    {
        return $this->paginated(AiConversation::where('user_id', $request->user()->id)->orderByDesc('id'), $request);
    }

    public function store(StoreAiConversationRequest $request)
    {
        $data = $request->validated();
        $c = AiConversation::create(['user_id' => $request->user()->id, 'title' => $data['title'] ?? null, 'mode' => $this->mode()]);

        return $this->created($c);
    }

    public function show(Request $request, int $id)
    {
        $c = AiConversation::where('user_id', $request->user()->id)->findOrFail($id);

        return $this->ok($c->load('messages'));
    }

    public function message(StoreAiMessageRequest $request, int $id)
    {
        $content = $request->validated()['content'];
        $c = AiConversation::where('user_id', $request->user()->id)->findOrFail($id);
        $mode = $this->mode();
        AiMessage::create(['conversation_id' => $c->id, 'role' => 'user', 'content' => $content, 'provider_mode' => $mode]);
        $reply = AiMessage::create([
            'conversation_id' => $c->id, 'role' => 'assistant', 'provider_mode' => $mode,
            'content' => 'Mode fallback (AI belum aktif): jawaban otomatis. Gunakan fitur Matching, Skill Gap, dan Roadmap untuk analisis berbasis data CareerPath.',
        ]);

        return $this->created(['mode' => $mode, 'ai_active' => false, 'reply' => $reply]);
    }
}
