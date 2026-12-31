import { useState, type FormEvent } from 'react'

interface Props {
  initialRoom: string
  onJoin: (roomId: string, name: string) => void
}

// 혼동하기 쉬운 글자(l, 1, o, 0)를 뺀 방 코드 알파벳
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

function generateRoomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('')
}

export default function Lobby({ initialRoom, onJoin }: Props) {
  const [name, setName] = useState(() => {
    try {
      return localStorage.getItem('cord:name') ?? ''
    } catch {
      return ''
    }
  })
  const [code, setCode] = useState(initialRoom)
  const [error, setError] = useState<string | null>(null)
  const invited = initialRoom.length > 0

  const join = (roomId: string) => {
    const cleanName = name.trim()
    if (!cleanName) {
      setError('이름을 입력해 주세요.')
      return
    }
    try {
      localStorage.setItem('cord:name', cleanName)
    } catch {
      /* 시크릿 모드 등 저장 불가 환경 */
    }
    onJoin(roomId, cleanName)
  }

  const handleJoinExisting = (event: FormEvent) => {
    event.preventDefault()
    const cleanCode = code.trim().toLowerCase()
    if (!cleanCode) {
      setError('방 코드를 입력해 주세요.')
      return
    }
    join(cleanCode)
  }

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-10">
      <main className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="font-display text-3xl font-bold">Virtual Meeting</h1>
        </div>

        <div className="bg-surface p-6 sm:p-8">
          {invited ? (
            <p className="mb-6 text-sm leading-relaxed break-keep text-muted">
              <span className="bg-raised px-1.5 py-0.5 font-medium break-all text-primary">
                {initialRoom}
              </span>{' '}
              방으로 초대받았습니다. 이름을 입력하면 바로 참여할 수 있어요.
            </p>
          ) : (
            <p className="mb-6 text-sm leading-relaxed text-muted">
              음성 대화, 카메라, 화면 공유, 채팅 서비스
            </p>
          )}

          <form onSubmit={handleJoinExisting} className="space-y-4">
            <div>
              <label htmlFor="lobby-name" className="mb-1.5 block text-sm font-medium text-muted">
                이름
              </label>
              <input
                id="lobby-name"
                type="text"
                value={name}
                maxLength={30}
                onChange={(event) => {
                  setName(event.target.value)
                  setError(null)
                }}
                placeholder="회의에서 표시될 이름"
                autoComplete="name"
                className="w-full bg-raised px-3.5 py-2.5 placeholder:text-muted"
              />
            </div>

            {invited ? (
              <button
                type="button"
                onClick={() => join(initialRoom)}
                className="w-full bg-primary px-4 py-2.5 font-semibold text-ink transition-colors hover:bg-white"
              >
                통화 참여
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => join(generateRoomCode())}
                  className="w-full bg-primary px-4 py-2.5 font-semibold text-ink transition-colors hover:bg-white"
                >
                  새 통화 시작
                </button>

                <p className="mb-1.5 pt-4 text-sm font-medium text-muted">또는 코드로 참여</p>
                <div className="flex gap-2">
                  <label htmlFor="lobby-code" className="sr-only">
                    방 코드
                  </label>
                  <input
                    id="lobby-code"
                    type="text"
                    value={code}
                    maxLength={40}
                    onChange={(event) => {
                      setCode(event.target.value)
                      setError(null)
                    }}
                    placeholder="방 코드 입력"
                    autoComplete="off"
                    spellCheck={false}
                    className="min-w-0 flex-1 bg-raised px-3.5 py-2.5 placeholder:text-muted"
                  />
                  <button
                    type="submit"
                    className="bg-raised px-5 py-2.5 font-medium transition-colors hover:bg-primary hover:text-ink"
                  >
                    참여
                  </button>
                </div>
              </>
            )}

            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
          </form>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-muted">
          설치나 가입 없이 상대에게 초대 링크만 보내세요.
        </p>
        <p className="mt-2 text-center text-xs text-muted/80">powered by chan</p>
      </main>
    </div>
  )
}
