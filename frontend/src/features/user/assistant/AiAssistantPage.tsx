import { Send } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ApiClientError, normalizeUnknownError, userApi } from '@/api'
import {
  Breadcrumb,
  Button,
  Card,
  CardContent,
  ErrorState,
  Input,
  LoadingState,
  NoticeBanner,
} from '@/components/ui'
import { ROUTES } from '@/config/routes'
import { useReducedMotionPreference } from '@/hooks/useReducedMotionPreference'
import { cn } from '@/lib/cn'
import type { AiConversationDto, AiMessageDto } from '@/types'

const SUGGESTED_PROMPTS = [
  'Apa skill gap terbesarku?',
  'Jalur pendidikan apa yang dibutuhkan?',
  'Seperti apa lingkungan kerjanya?',
] as const

function isSafeInternalRoute(route: string): boolean {
  return route.startsWith('/') && !route.startsWith('//')
}

function getProviderBannerState(
  latestStatus: string | null | undefined,
): {
  tone: 'info' | 'warning'
  title: string
  description: string
} {
  const normalized = (latestStatus ?? '').trim().toLowerCase()
  if (
    normalized === 'unavailable' ||
    normalized === 'offline' ||
    normalized === 'error'
  ) {
    return {
      tone: 'warning',
      title: 'Layanan AI sedang tidak tersedia',
      description:
        'Asisten tidak dapat tersambung ke provider AI saat ini dan tidak akan mengarang informasi di luar data CareerPath.',
    }
  }
  if (
    normalized.includes('mock') ||
    normalized.includes('fallback') ||
    normalized.includes('simulated') ||
    normalized.includes('stub')
  ) {
    return {
      tone: 'warning',
      title: `Mode simulasi / fallback (${latestStatus})`,
      description:
        'Jawaban berasal dari MockAiAdapter / mode fallback backend berbasis data CareerPath, bukan layanan AI eksternal live.',
    }
  }
  if (
    normalized === 'live' ||
    normalized === 'connected' ||
    normalized === 'ready'
  ) {
    return {
      tone: 'info',
      title: `Provider AI backend aktif (${latestStatus})`,
      description:
        'Kredensial dan pemanggilan provider dikelola sepenuhnya oleh backend menggunakan data CareerPath.',
    }
  }
  return {
    tone: 'info',
    title: 'Konfigurasi provider AI masih OPEN (API-OD-09)',
    description:
      'Status AI live belum dapat diklaim sebelum provider nyata terkonfigurasi. Jawaban hanya berasal dari backend berdasarkan data CareerPath.',
  }
}

export function AiAssistantPage() {
  const [searchParams] = useSearchParams()
  const prefersReducedMotion = useReducedMotionPreference()

  const contextType = searchParams.get('context_type') ?? undefined
  const contextId = searchParams.get('context_id') ?? undefined

  const [reloadNonce, setReloadNonce] = useState(0)
  const [conversationId, setConversationId] = useState<string | number | null>(
    null,
  )
  const [messages, setMessages] = useState<AiMessageDto[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<ApiClientError | null>(null)

  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const listRes = await userApi.getAiConversations(controller.signal)
        if (controller.signal.aborted) {
          return
        }
        const conversations = listRes.data as AiConversationDto[]
        if (conversations.length > 0 && !contextType) {
          const latest = conversations[0]
          const detailRes = await userApi.getAiConversation(
            latest.conversation_id,
            controller.signal,
          )
          if (!controller.signal.aborted) {
            setConversationId(detailRes.data.conversation_id)
            setMessages(detailRes.data.messages ?? [])
          }
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(normalizeUnknownError(error))
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    })()

    return () => controller.abort()
  }, [contextType, reloadNonce])

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadNonce((n) => n + 1)
  }

  const latestProviderStatus = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].sender === 'assistant' && messages[i].provider_status) {
        return messages[i].provider_status
      }
    }
    return null
  }, [messages])

  const bannerState = useMemo(
    () => getProviderBannerState(latestProviderStatus),
    [latestProviderStatus],
  )

  const handleSend = async (rawMessage?: string) => {
    const text = (rawMessage ?? draft).trim()
    if (!text || isSending) {
      return
    }
    setSendError(null)
    setIsSending(true)

    try {
      let activeConvId = conversationId
      if (activeConvId === null) {
        const created = await userApi.createAiConversation({
          context_type: contextType,
          context_id: contextId,
        })
        activeConvId = created.data.conversation_id
        setConversationId(activeConvId)
      }

      const res = await userApi.sendAiMessage(activeConvId, text)
      const assistantContent = res.data.assistant_answer?.content?.trim() ?? ''
      if (!assistantContent) {
        setSendError(
          'Asisten tidak mengembalikan isi jawaban (empty response). Silakan kirim ulang.',
        )
        return
      }

      setMessages((prev) => [
        ...prev,
        res.data.user_message,
        res.data.assistant_answer,
      ])
      if (!rawMessage) {
        setDraft('')
      }
    } catch (error) {
      const normalized = normalizeUnknownError(error)
      setSendError(normalized.message)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: 'easeOut' }}
      className="space-y-6"
    >
      <Breadcrumb
        items={[
          { label: 'Ringkasan', to: ROUTES.APP_HOME },
          { label: 'AI Assistant' },
        ]}
      />

      <header className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          AI Assistant
        </h1>
        <p className="text-sm text-text-muted sm:text-base">
          Tanyakan tentang profesi, skill gap, pengembangan, pendidikan, tempat
          kerja, atau roadmap. Jawaban hanya memakai data CareerPath.
        </p>
      </header>

      <NoticeBanner
        tone={bannerState.tone}
        title={bannerState.title}
        description={bannerState.description}
      />

      {isLoading ? (
        <LoadingState
          title="Menyiapkan AI Assistant..."
          description="Memuat percakapan terautentikasi dari backend."
        />
      ) : loadError ? (
        <ErrorState
          title="Percakapan AI belum dapat dimuat"
          message={loadError.message}
          requestId={loadError.request_id}
          onRetry={handleRetry}
        />
      ) : (
        <Card>
          <CardContent className="space-y-5 pt-6">
            {/* Message thread */}
            <div
              aria-live="polite"
              className="space-y-4 rounded-xl border border-border bg-surface-muted/30 p-4"
            >
              {messages.length === 0 ? (
                <div className="space-y-2 py-4 text-center">
                  <p className="text-sm font-medium text-navy">
                    Belum ada percakapan.
                  </p>
                  <p className="text-xs text-text-muted">
                    Pilih salah satu contoh pertanyaan di bawah atau ketik
                    pertanyaanmu berdasarkan data CareerPath.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.sender === 'user'
                  return (
                    <div
                      key={String(msg.id)}
                      className={cn(
                        'flex flex-col gap-1.5',
                        isUser ? 'items-end' : 'items-start',
                      )}
                    >
                      <span className="text-xs font-semibold text-text-muted">
                        {isUser ? 'Kamu' : 'AI Assistant'}
                      </span>
                      <div
                        className={cn(
                          'max-w-full rounded-xl px-4 py-3 text-sm leading-relaxed sm:max-w-[85%]',
                          isUser
                            ? 'bg-teal-soft text-navy'
                            : 'border border-border bg-surface text-text',
                        )}
                      >
                        <p className="whitespace-pre-line break-words">
                          {msg.content}
                        </p>

                        {!isUser && msg.citations && msg.citations.length > 0 && (
                          <div className="mt-3 space-y-1.5 border-t border-border/70 pt-2.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                              Rujukan konteks
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {msg.citations
                                .filter((ref) => isSafeInternalRoute(ref.route))
                                .map((ref, idx) => (
                                  <Link
                                    key={`${String(msg.id)}-cit-${idx}`}
                                    to={ref.route}
                                    className="inline-flex items-center rounded-md border border-border bg-surface-muted px-2.5 py-1 text-xs font-medium text-teal-strong hover:underline"
                                  >
                                    {ref.label}
                                  </Link>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })
              )}

              {isSending && (
                <p className="text-xs font-medium text-teal-strong">
                  Sedang menyusun jawaban dari data CareerPath...
                </p>
              )}
            </div>

            {sendError && (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-lg border border-danger/30 bg-danger-bg px-4 py-3 text-sm text-danger sm:flex-row sm:items-center sm:justify-between"
              >
                <span>{sendError}</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={isSending || !draft.trim()}
                  onClick={() => {
                    void handleSend()
                  }}
                >
                  Kirim ulang
                </Button>
              </div>
            )}

            {/* Suggested prompt chips */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                Contoh pertanyaan
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isSending}
                    className="w-full justify-start text-left sm:w-auto"
                    onClick={() => {
                      setDraft(prompt)
                    }}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            </div>

            {/* Chat input bar */}
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault()
                void handleSend()
              }}
            >
              <label htmlFor="ai-message-input" className="sr-only">
                Tulis pertanyaanmu tentang data CareerPath
              </label>
              <Input
                id="ai-message-input"
                value={draft}
                disabled={isSending}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Tulis pertanyaan CareerPath..."
                className="flex-1"
              />
              <Button
                type="submit"
                variant="primary"
                isLoading={isSending}
                loadingText="Mengirim..."
                disabled={isSending || !draft.trim()}
                className="w-full shrink-0 sm:w-auto"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Kirim</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <p className="text-xs leading-relaxed text-text-muted">
        AI tidak mengubah skor matching, readiness, skill gap, atau roadmap dan
        tidak membuat klaim di luar data CareerPath. Kebijakan penyimpanan
        percakapan: [PLACEHOLDER — API-OD-09 / DS-OD-09].
      </p>
    </motion.div>
  )
}
