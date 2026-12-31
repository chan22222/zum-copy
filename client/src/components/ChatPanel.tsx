import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ChatMessage } from '../types'
import { CloseIcon } from './icons'

interface Props {
  messages: ChatMessage[]
  selfId: string | null
  onSend: (text: string) => void
  onClose: () => void
  /** 전체화면 위에 완전 투명 배경 + 텍스트 외곽선으로 띄우는 모드 */
  overlay?: boolean
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

export default function ChatPanel({ messages, selfId, onSend, onClose, overlay = false }: Props) {
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.trim()) return
    onSend(draft)
    setDraft('')
  }

  // 오버레이 모드: 배경은 완전 투명, 텍스트는 외곽선으로 가독성 확보
  const outline = overlay ? 'text-outline' : ''
  const bodyText = overlay ? 'font-medium text-white text-outline' : 'text-[#dddddd]'
  const subText = overlay ? 'font-semibold text-white/90 text-outline' : 'text-muted'

  return (
    <aside
      className={
        overlay
          ? 'absolute inset-y-0 right-0 z-20 flex w-80 max-w-[85vw] flex-col pt-14 sm:pt-0'
          : 'absolute inset-y-0 right-0 z-20 flex w-full flex-col bg-rail sm:static sm:w-64 md:w-80'
      }
    >
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className={`text-sm font-semibold ${outline}`}>채팅</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="채팅 닫기"
          className={`p-1 transition-colors ${
            overlay
              ? 'bg-black/75 text-white hover:bg-primary hover:text-ink'
              : 'text-muted hover:bg-raised hover:text-white'
          }`}
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      </div>

      <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className={`pt-4 text-center text-xs ${subText}`}>
            아직 메시지가 없습니다. 첫 메시지를 보내 보세요.
          </p>
        )}
        {messages.map((msg) =>
          msg.system ? (
            <p key={msg.id} className={`text-center text-xs ${subText}`}>
              {msg.text}
            </p>
          ) : (
            <div key={msg.id}>
              <div className="flex items-baseline gap-2">
                <span
                  className={`text-sm font-semibold ${
                    msg.peerId === selfId ? 'text-primary' : 'text-white'
                  } ${outline}`}
                >
                  {msg.name}
                </span>
                <time className={`text-xs tabular-nums ${subText}`}>{formatTime(msg.ts)}</time>
              </div>
              <p className={`mt-0.5 text-sm leading-relaxed break-words whitespace-pre-wrap ${bodyText}`}>
                {msg.text}
              </p>
            </div>
          ),
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="flex gap-2">
          <label htmlFor="chat-input" className="sr-only">
            메시지 입력
          </label>
          <input
            id="chat-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="메시지 보내기"
            maxLength={2000}
            autoComplete="off"
            className={`h-11 min-w-0 flex-1 px-3 text-base sm:text-sm ${
              overlay ? 'bg-black/75 placeholder:text-white/80' : 'bg-raised placeholder:text-muted'
            }`}
          />
          <button
            type="submit"
            className="bg-primary px-4 text-sm font-semibold text-ink transition-colors hover:bg-white"
          >
            전송
          </button>
        </div>
      </form>
    </aside>
  )
}
