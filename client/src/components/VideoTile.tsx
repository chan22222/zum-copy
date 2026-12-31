import { useEffect, useRef, useState } from 'react'
import type { MediaState } from '../types'
import { ExpandIcon, MicOffIcon, VolumeIcon } from './icons'
import Slider from './Slider'

interface Props {
  name: string
  stream: MediaStream | null
  media: MediaState
  isSelf: boolean
  /** strip: 가로 줄용(고정 폭), rail: 세로 줄용(가로형 비율) */
  variant?: 'grid' | 'stage' | 'strip' | 'rail' | 'full'
  volume?: number
  onVolumeChange?: (volume: number) => void
  onDoubleClick?: () => void
  onFullscreen?: () => void
}

const FRAME_CLASS: Record<NonNullable<Props['variant']>, string> = {
  grid: 'h-full w-full',
  // 공유 중인 화면 표시. 영상이 덮지 않도록 가상 요소로 맨 위에 그린다
  stage:
    'h-full w-full after:pointer-events-none after:absolute after:inset-0 after:outline-2 after:-outline-offset-2 after:outline-primary',
  strip: 'h-full w-44 shrink-0',
  rail: 'aspect-video w-full shrink-0',
  full: 'h-full w-full',
}

const HAS_HOVER = window.matchMedia('(hover: hover)').matches
// iOS 는 웹에서 소리 크기를 바꾸지 못하게 막아 두어 조절 막대가 있어도 듣지 않는다
const CAN_SET_VOLUME = !(
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
)

export default function VideoTile({
  name,
  stream,
  media,
  isSelf,
  variant = 'grid',
  volume,
  onVolumeChange,
  onDoubleClick,
  onFullscreen,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [volumeOpen, setVolumeOpen] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (video && video.srcObject !== stream) {
      video.srcObject = stream
    }
    if (video && stream) {
      video.play().catch(() => {
        /* muted 자동재생은 항상 허용되지만 방어적으로 무시 */
      })
    }
  }, [stream])

  const hasVideo = (media.video || media.screen) && stream !== null
  const initial = (name.trim().charAt(0) || '?').toUpperCase()
  const avatarClass =
    variant === 'strip' || variant === 'rail'
      ? 'h-10 w-10 text-base'
      : variant === 'grid'
        ? 'h-16 w-16 text-2xl'
        : 'h-24 w-24 text-4xl'
  const volumeSlider = onVolumeChange && CAN_SET_VOLUME && (
    <Slider
      value={volume ?? 1}
      max={1}
      onChange={onVolumeChange}
      label={`${name} 소리 크기`}
      className={variant === 'strip' || variant === 'rail' ? 'w-12' : 'w-20'}
    />
  )
  const fitClass = media.screen || variant === 'full' ? 'object-contain' : 'object-cover'

  return (
    <div
      className={`group relative flex items-center justify-center overflow-hidden bg-surface ${FRAME_CLASS[variant]}`}
      onDoubleClick={onDoubleClick}
      title={onDoubleClick ? '더블클릭: 전체화면' : undefined}
    >
      {/* 소리는 PeerAudio(audio 요소)에서 재생하고 video는 화면 표시 전용(muted).
          video 요소는 영상 프레임이 없으면 재생을 시작하지 않아, 여기로 소리를
          내보내면 카메라가 꺼진 상대의 오디오까지 막힌다. */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`absolute inset-0 h-full w-full ${fitClass} ${
          isSelf && !media.screen ? '-scale-x-100' : ''
        } ${hasVideo ? 'opacity-100' : 'opacity-0'}`}
      />
      {!hasVideo && (
        <div
          className={`flex items-center justify-center bg-raised font-semibold text-muted ${avatarClass}`}
        >
          {initial}
        </div>
      )}
      <div
        className={`absolute bottom-0 left-0 flex h-7 items-center gap-1.5 bg-black/75 px-2.5 text-xs text-white ${
          onFullscreen ? 'max-w-[calc(100%-2.25rem)]' : 'max-w-full'
        }`}
      >
        {!media.audio && <MicOffIcon className="h-3.5 w-3.5 shrink-0 text-danger" />}
        <span title={name} className="truncate">
          {name}
        </span>
      </div>
      {media.screen && (
        <span className="absolute top-0 left-0 bg-primary px-2.5 py-1 text-xs font-semibold text-ink">
          화면 공유 중
        </span>
      )}
      {/* 터치 기기는 hover 로 볼륨을 꺼낼 수 없어, 이름과 겹치지 않는 위쪽에 여닫는 버튼을 둔다.
          전체화면에서는 위쪽에 채팅과 닫기 버튼이 있어 아래에 둔다 */}
      {volumeSlider && !HAS_HOVER && (
        <div
          className={`absolute right-0 flex h-8 ${variant === 'full' ? 'bottom-0' : 'top-0'}`}
          onDoubleClick={(event) => event.stopPropagation()}
        >
          {volumeOpen && <div className="flex items-center bg-raised px-2.5">{volumeSlider}</div>}
          <button
            type="button"
            onClick={() => setVolumeOpen((open) => !open)}
            aria-label={`${name} 소리 크기 조절`}
            aria-expanded={volumeOpen}
            className={`flex w-8 items-center justify-center transition-colors focus-visible:-outline-offset-2! ${
              volumeOpen ? 'bg-primary text-ink' : 'bg-black/75 text-white'
            }`}
          >
            <VolumeIcon className="h-4 w-4" />
          </button>
        </div>
      )}
      {((volumeSlider && HAS_HOVER) || onFullscreen) && (
        <div
          className="absolute right-0 bottom-0 flex items-center"
          onDoubleClick={(event) => event.stopPropagation()}
        >
          {volumeSlider && HAS_HOVER && (
            <div className="flex h-7 items-center gap-2 bg-raised px-2.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
              <VolumeIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
              {volumeSlider}
            </div>
          )}
          {onFullscreen && (
            <button
              type="button"
              onClick={onFullscreen}
              aria-label={`${name} 전체화면`}
              title="전체화면"
              className="flex h-7 w-7 items-center justify-center bg-black/75 text-white transition-colors hover:bg-primary hover:text-ink focus-visible:-outline-offset-2!"
            >
              <ExpandIcon className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
