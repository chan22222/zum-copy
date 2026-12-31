interface Props {
  id?: string
  value: number
  max: number
  label: string
  onChange: (value: number) => void
  className?: string
}

/** 각진 볼륨 슬라이더. 브라우저 기본 모양은 둥글어서 트랙과 채움을 직접 그린다 */
export default function Slider({ id, value, max, label, onChange, className = 'w-full' }: Props) {
  return (
    <span className={`relative flex h-5 items-center ${className}`}>
      <span aria-hidden="true" className="absolute inset-x-0 h-1 bg-white/25">
        <span className="block h-full bg-primary" style={{ width: `${(value / max) * 100}%` }} />
      </span>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        step={0.05}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        className="slider relative h-full w-full"
      />
    </span>
  )
}
