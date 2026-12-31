import { useState } from 'react'
import type { CameraOption } from '../hooks/useRoom'
import type { MediaState } from '../types'
import {
  CameraIcon,
  CameraOffIcon,
  ChatIcon,
  ChevronUpIcon,
  MicIcon,
  MicOffIcon,
  MonitorIcon,
  PhoneOffIcon,
} from './icons'
import Slider from './Slider'

interface Props {
  media: MediaState
  chatOpen: boolean
  unread: number
  canShareScreen: boolean
  micGain: number
  cameras: CameraOption[]
  cameraId: string | null
  onMicGainChange: (value: number) => void
  onRefreshCameras: () => Promise<void>
  onSelectCamera: (deviceId: string) => void
  onToggleMic: () => void
  onToggleCamera: () => void
  onToggleScreen: () => void
  onToggleChat: () => void
  onLeave: () => void
}

const buttonBase = 'flex h-11 w-11 items-center justify-center transition-colors focus-visible:z-10'
const onClass = 'bg-raised text-white hover:bg-lifted'
const offClass = 'bg-danger/20 text-danger hover:bg-danger/30'
const activeClass = 'bg-primary text-ink hover:bg-white'
// 좁은 화면에서는 버튼이 아니라 바 가운데에 맞춰야 메뉴가 화면 밖으로 나가지 않는다
const menuClass = 'absolute bottom-14 left-1/2 mb-1 -translate-x-1/2 bg-raised'

export default function ControlBar({
  media,
  chatOpen,
  unread,
  canShareScreen,
  micGain,
  cameras,
  cameraId,
  onMicGainChange,
  onRefreshCameras,
  onSelectCamera,
  onToggleMic,
  onToggleCamera,
  onToggleScreen,
  onToggleChat,
  onLeave,
}: Props) {
  const [menu, setMenu] = useState<'mic' | 'camera' | null>(null)

  const toggleMicMenu = () => setMenu((current) => (current === 'mic' ? null : 'mic'))

  // 입장 직후에 읽은 목록은 비어 있을 수 있어, 메뉴를 열 때 다시 읽고 나서 보여 준다
  const toggleCameraMenu = async () => {
    if (menu === 'camera') {
      setMenu(null)
      return
    }
    await onRefreshCameras()
    setMenu('camera')
  }

  return (
    <div className="flex justify-center bg-rail px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <div className="relative flex items-center gap-1 md:gap-2">
        {/* 마이크 + 입력 볼륨 메뉴 */}
        <div className="flex items-center gap-px lg:relative">
          <button
            type="button"
            onClick={onToggleMic}
            aria-label={media.audio ? '마이크 끄기' : '마이크 켜기'}
            aria-pressed={media.audio}
            title={media.audio ? '마이크 끄기' : '마이크 켜기'}
            className={`${buttonBase} ${media.audio ? onClass : offClass}`}
          >
            {media.audio ? <MicIcon className="h-5 w-5" /> : <MicOffIcon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={toggleMicMenu}
            aria-label="마이크 옵션"
            aria-expanded={menu === 'mic'}
            title="마이크 입력 볼륨"
            className={`flex h-11 w-6 items-center justify-center transition-colors focus-visible:z-10 ${media.audio ? onClass : offClass}`}
          >
            <ChevronUpIcon className="h-3.5 w-3.5" />
          </button>
          {menu === 'mic' && (
            <div className={`${menuClass} w-60 px-4 py-3`}>
              <div className="mb-2 flex items-center justify-between text-sm text-muted">
                <label htmlFor="mic-gain">마이크 입력 볼륨</label>
                <span className="font-semibold text-white tabular-nums">{Math.round(micGain * 100)}%</span>
              </div>
              <Slider
                id="mic-gain"
                value={micGain}
                max={2}
                onChange={onMicGainChange}
                label="마이크 입력 볼륨"
              />
            </div>
          )}
        </div>

        {/* 카메라 + 장치 선택 메뉴 */}
        <div className="flex items-center gap-px lg:relative">
          <button
            type="button"
            onClick={onToggleCamera}
            aria-label={media.video ? '카메라 끄기' : '카메라 켜기'}
            aria-pressed={media.video}
            title={media.video ? '카메라 끄기' : '카메라 켜기'}
            className={`${buttonBase} ${media.video ? onClass : offClass}`}
          >
            {media.video ? (
              <CameraIcon className="h-5 w-5" />
            ) : (
              <CameraOffIcon className="h-5 w-5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => void toggleCameraMenu()}
            aria-label="카메라 선택"
            aria-expanded={menu === 'camera'}
            title="카메라 선택"
            className={`flex h-11 w-6 items-center justify-center transition-colors focus-visible:z-10 ${media.video ? onClass : offClass}`}
          >
            <ChevronUpIcon className="h-3.5 w-3.5" />
          </button>
          {menu === 'camera' && (
            <div className={`${menuClass} w-64 py-2`}>
              <p className="px-4 pt-1 pb-1.5 text-sm text-muted">카메라 선택</p>
              {cameras.length === 0 && (
                <p className="px-4 pb-1.5 text-sm">사용 가능한 카메라가 없습니다.</p>
              )}
              {cameras.map((camera) => (
                <button
                  key={camera.deviceId}
                  type="button"
                  onClick={() => {
                    onSelectCamera(camera.deviceId)
                    setMenu(null)
                  }}
                  className={`block w-full truncate px-4 py-2 text-left text-sm transition-colors hover:bg-lifted focus-visible:-outline-offset-2! ${
                    camera.deviceId === cameraId ? 'text-primary' : 'text-white'
                  }`}
                >
                  {camera.deviceId === cameraId ? '✓ ' : ''}
                  {camera.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {canShareScreen && (
          <button
            type="button"
            onClick={onToggleScreen}
            aria-label={media.screen ? '화면 공유 중지' : '화면 공유 시작'}
            aria-pressed={media.screen}
            title={media.screen ? '화면 공유 중지' : '화면 공유 시작'}
            className={`${buttonBase} ${media.screen ? activeClass : onClass}`}
          >
            <MonitorIcon className="h-5 w-5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleChat}
          aria-label={chatOpen ? '채팅 닫기' : '채팅 열기'}
          aria-pressed={chatOpen}
          title={chatOpen ? '채팅 닫기' : '채팅 열기'}
          className={`relative ml-2 ${buttonBase} ${chatOpen ? activeClass : onClass}`}
        >
          <ChatIcon className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute top-0 right-0 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[11px] font-bold text-ink">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onLeave}
          aria-label="통화 나가기"
          className="flex h-11 items-center gap-2 bg-danger px-4 text-sm font-semibold text-ink transition-colors hover:bg-white sm:px-5"
        >
          <PhoneOffIcon className="h-5 w-5" />
          <span className="hidden whitespace-nowrap sm:inline">나가기</span>
        </button>
      </div>
    </div>
  )
}
