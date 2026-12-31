import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRoom } from '../hooks/useRoom'
import type { MediaState } from '../types'
import ChatPanel from './ChatPanel'
import ControlBar from './ControlBar'
import { ChatIcon, CloseIcon, LinkIcon } from './icons'
import PeerAudio from './PeerAudio'
import VideoTile from './VideoTile'

interface Props {
  roomId: string
  userName: string
  onLeave: () => void
}

interface Tile {
  id: string
  name: string
  stream: MediaStream | null
  media: MediaState
  isSelf: boolean
}

const canShareScreen =
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia

export default function Room({ roomId, userName, onLeave }: Props) {
  const room = useRoom(roomId, userName)
  const [chatOpen, setChatOpen] = useState(() => window.innerWidth >= 1024)
  const [copied, setCopied] = useState(false)
  const [unread, setUnread] = useState(0)
  const [volumes, setVolumes] = useState<Record<string, number>>({})
  const [fsTileId, setFsTileId] = useState<string | null>(null)
  const [fsChatOpen, setFsChatOpen] = useState(true)
  const [isPortraitTouch, setIsPortraitTouch] = useState(false)
  const [rotateHintDismissed, setRotateHintDismissed] = useState(false)
  const seenCountRef = useRef(0)
  const copiedTimerRef = useRef<number | undefined>(undefined)
  const fsRef = useRef<HTMLDivElement>(null)

  // 전체화면에서는 그 안의 채팅이 보이는지가 기준이다
  const chatVisible = fsTileId ? fsChatOpen : chatOpen
  useEffect(() => {
    if (chatVisible) {
      seenCountRef.current = room.messages.length
      setUnread(0)
    } else {
      setUnread(room.messages.length - seenCountRef.current)
    }
  }, [room.messages, chatVisible])

  useEffect(() => () => window.clearTimeout(copiedTimerRef.current), [])

  // 방향 잠금이 안 되는 모바일(iOS 등)에서 세로로 들고 있으면 가로 전환 안내
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    const query = window.matchMedia('(orientation: portrait)')
    const update = () => setIsPortraitTouch(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // 화면 공유 시 참가자 썸네일 줄 위치:
  // 큰 화면(≥1280px)과 모바일 가로는 왼쪽 세로 배치(공유 화면 높이 확보),
  // 모바일 세로와 1024 같은 중간 크기는 아래 가로 배치(가로 폭 확보)
  const [stripSide, setStripSide] = useState(false)
  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)')
    const portraitQuery = window.matchMedia('(orientation: portrait)')
    const wide = window.matchMedia('(min-width: 1280px)')
    const update = () =>
      setStripSide(wide.matches || (coarse.matches && !portraitQuery.matches))
    update()
    coarse.addEventListener('change', update)
    portraitQuery.addEventListener('change', update)
    wide.addEventListener('change', update)
    return () => {
      coarse.removeEventListener('change', update)
      portraitQuery.removeEventListener('change', update)
      wide.removeEventListener('change', update)
    }
  }, [])

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}${window.location.pathname}?room=${roomId}`,
      )
      setCopied(true)
      window.clearTimeout(copiedTimerRef.current)
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard 사용 불가 환경 */
    }
  }

  const setPeerVolume = useCallback((id: string, volume: number) => {
    setVolumes((prev) => ({ ...prev, [id]: volume }))
  }, [])

  const tiles = useMemo<Tile[]>(
    () => [
      {
        id: 'self',
        name: `${userName} (나)`,
        stream: room.localStream,
        media: room.media,
        isSelf: true,
      },
      ...room.peers.map((peer) => ({
        id: peer.id,
        name: peer.name,
        stream: room.remoteStreams.get(peer.id) ?? null,
        media: peer.media,
        isSelf: false,
      })),
    ],
    [userName, room.localStream, room.media, room.peers, room.remoteStreams],
  )

  // 화면 공유 중인 참가자가 있으면 그 화면을 스테이지로 크게 표시
  const stage = tiles.find((tile) => tile.media.screen) ?? null
  const strip = stage ? tiles.filter((tile) => tile.id !== stage.id) : []
  const fsTile = fsTileId ? (tiles.find((tile) => tile.id === fsTileId) ?? null) : null

  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {
        /* 이미 종료된 경우 */
      })
    }
    setFsTileId(null)
  }, [])

  // 더블클릭으로 대상이 지정되면 브라우저 전체화면 요청
  // (거부되더라도 fixed 오버레이로 확대 표시는 유지된다)
  useEffect(() => {
    if (!fsTileId) return
    const el = fsRef.current
    if (el && document.fullscreenElement !== el) {
      el.requestFullscreen().catch(() => {
        /* iOS 등 미지원 환경 */
      })
    }
  }, [fsTileId])

  // Esc 등 브라우저 쪽에서 전체화면이 풀리면 상태도 되돌린다
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFsTileId(null)
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // 전체화면으로 보던 참가자가 나가면 종료
  useEffect(() => {
    if (fsTileId && !tiles.some((tile) => tile.id === fsTileId)) exitFullscreen()
  }, [fsTileId, tiles, exitFullscreen])

  const renderTile = (tile: Tile, variant: 'grid' | 'stage' | 'strip' | 'rail' | 'full') => (
    <VideoTile
      key={tile.id}
      name={tile.name}
      stream={tile.stream}
      media={tile.media}
      isSelf={tile.isSelf}
      variant={variant}
      volume={volumes[tile.id] ?? 1}
      onVolumeChange={tile.isSelf ? undefined : (volume) => setPeerVolume(tile.id, volume)}
      onDoubleClick={variant === 'full' ? undefined : () => setFsTileId(tile.id)}
      onFullscreen={variant === 'full' ? undefined : () => setFsTileId(tile.id)}
    />
  )

  return (
    <div className="flex h-full flex-col">
      {/* 원격 오디오는 타일과 분리해 항상 재생 — 영상 프레임이 없어도 소리가 나온다 */}
      {room.peers.map((peer) => {
        const stream = room.remoteStreams.get(peer.id)
        return stream ? (
          <PeerAudio key={peer.id} stream={stream} volume={volumes[peer.id] ?? 1} />
        ) : null
      })}

      <header className="flex h-14 shrink-0 items-center gap-2 bg-rail px-4">
        <span className="mr-2 hidden font-display text-lg font-bold whitespace-nowrap sm:inline">Virtual Meeting</span>
        <span title={roomId} className="min-w-0 truncate text-sm text-muted">
          {roomId}
        </span>
        <button
          type="button"
          onClick={copyInvite}
          className="flex h-8 shrink-0 items-center gap-1.5 bg-raised px-3 text-sm transition-colors hover:bg-primary hover:text-ink"
        >
          <LinkIcon className="h-3.5 w-3.5" />
          {copied ? '복사됨!' : '초대 링크 복사'}
        </button>
        <span className="ml-auto shrink-0 text-sm text-muted">{tiles.length}명 참여 중</span>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <main className="flex min-w-0 flex-1 flex-col">
          {stage ? (
            stripSide ? (
              <div className="flex min-h-0 flex-1 gap-2 p-2">
                {strip.length > 0 && (
                  <div className="flex w-28 shrink-0 flex-col gap-2 overflow-y-auto sm:w-40">
                    {strip.map((tile) => renderTile(tile, 'rail'))}
                  </div>
                )}
                <div className="min-h-0 min-w-0 flex-1">{renderTile(stage, 'stage')}</div>
              </div>
            ) : (
              <>
                <div className="min-h-0 flex-1 p-2">{renderTile(stage, 'stage')}</div>
                {strip.length > 0 && (
                  <div className="flex h-28 shrink-0 gap-2 overflow-x-auto px-2 pb-2">
                    {strip.map((tile) => renderTile(tile, 'strip'))}
                  </div>
                )}
              </>
            )
          ) : (
            <div className="grid min-h-0 flex-1 auto-rows-[minmax(9rem,1fr)] grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-2 overflow-y-auto p-2">
              {tiles.map((tile) => renderTile(tile, 'grid'))}
            </div>
          )}

          <ControlBar
            media={room.media}
            chatOpen={chatOpen}
            unread={unread}
            canShareScreen={canShareScreen}
            micGain={room.micGain}
            cameras={room.cameras}
            cameraId={room.cameraId}
            onMicGainChange={room.setMicGain}
            onRefreshCameras={room.refreshCameras}
            onSelectCamera={(deviceId) => void room.selectCamera(deviceId)}
            onToggleMic={() => void room.toggleMic()}
            onToggleCamera={() => void room.toggleCamera()}
            onToggleScreen={() => void room.toggleScreen()}
            onToggleChat={() => setChatOpen((open) => !open)}
            onLeave={onLeave}
          />
        </main>

        {chatOpen && (
          <ChatPanel
            messages={room.messages}
            selfId={room.selfId}
            onSend={room.sendMessage}
            onClose={() => setChatOpen(false)}
          />
        )}

        {isPortraitTouch && !rotateHintDismissed && (
          <div className="absolute top-11 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 bg-raised px-3 py-2 text-xs whitespace-nowrap">
            화면을 가로로 돌리면 더 잘 보여요
            <button
              type="button"
              onClick={() => setRotateHintDismissed(true)}
              aria-label="안내 닫기"
              className="text-muted transition-colors hover:text-white"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {room.notice && (
          <div
            role="status"
            className="absolute bottom-24 left-1/2 z-30 w-max max-w-[calc(100%-1rem)] -translate-x-1/2 bg-raised px-4 py-2.5 text-sm break-keep text-warning"
          >
            {room.notice}
          </div>
        )}

        {room.status !== 'connected' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/85 px-4">
            <div className="flex flex-col items-center gap-4 bg-raised px-5 py-4 text-sm">
              <p className="break-keep">
                {room.status === 'connecting'
                  ? '서버에 연결하는 중…'
                  : '서버에 연결할 수 없습니다. 자동으로 다시 시도합니다.'}
              </p>
              {/* 이 안내가 아래 조작 바를 덮으므로 나가는 길을 여기에도 둔다 */}
              <button
                type="button"
                onClick={onLeave}
                className="h-9 bg-danger px-4 font-semibold text-ink transition-colors hover:bg-white"
              >
                나가기
              </button>
            </div>
          </div>
        )}
      </div>

      {fsTile && (
        <div ref={fsRef} className="fixed inset-0 z-50 bg-background">
          <div
            className="h-full w-full"
            onDoubleClick={exitFullscreen}
            title="더블클릭: 전체화면 종료"
          >
            {renderTile(fsTile, 'full')}
          </div>

          <div
            className={`absolute top-4 right-4 z-30 flex gap-2 transition-all ${
              fsChatOpen ? 'sm:right-[21rem]' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => setFsChatOpen((open) => !open)}
              aria-label={fsChatOpen ? '채팅 숨기기' : '채팅 표시'}
              aria-pressed={fsChatOpen}
              title={fsChatOpen ? '채팅 숨기기' : '채팅 표시'}
              className={`flex h-10 w-10 items-center justify-center transition-colors ${
                fsChatOpen
                  ? 'bg-primary text-ink hover:bg-white'
                  : 'bg-black/75 text-white hover:bg-lifted'
              }`}
            >
              <ChatIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={exitFullscreen}
              aria-label="전체화면 종료"
              title="전체화면 종료"
              className="flex h-10 w-10 items-center justify-center bg-black/75 text-white transition-colors hover:bg-lifted"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          {fsChatOpen && (
            <ChatPanel
              overlay
              messages={room.messages}
              selfId={room.selfId}
              onSend={room.sendMessage}
              onClose={() => setFsChatOpen(false)}
            />
          )}
        </div>
      )}
    </div>
  )
}
