import { Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react'
import { ActionSwapRollIcon } from '@/components/motion/action-swap-roll'
import { Button } from '@/components/motion/button/base'
import { RangeSlider } from '@/components/motion/range-slider'
import { Tabs, TabsList, TabsTrigger } from '@/components/motion/tabs'
import { cn } from '@/lib/utils'
import { formatTime, KIND_STYLE, PLAYBACK_SPEEDS } from './replay.helpers'
import type { ReplayAction } from './session-replay'
import type { Playback } from './use-playback'

const SCRUBBER_STEP = 0.1

interface PlaybackTransportProps {
  playback: Playback
  /** Replayable activity for the whole session, not one tab's recording. */
  totalSeconds: number
  actions: readonly ReplayAction[]
  /** Spans where neo drove the page, drawn as short Signal Blue bars under the track. */
  neoMarks?: readonly { startAt: number; endAt: number }[]
  onSeek: (seconds: number) => void
  /** Shown but inert, while the recording is still loading. */
  disabled?: boolean
  /** Adds the full-screen toggle at the end of the row. */
  onToggleFullScreen?: () => void
  /** This row sits in the full-screen player, so the toggle exits it. */
  fullScreen?: boolean
}

/**
 * Play / pause + scrubber + speed picker for global activity time.
 * Non-action tools render as coloured bookmarks on the scrubber so the user
 * can jump straight to a block or done moment.
 */
export function PlaybackTransport({
  playback,
  totalSeconds,
  actions,
  neoMarks = [],
  onSeek,
  disabled = false,
  onToggleFullScreen,
  fullScreen = false,
}: PlaybackTransportProps) {
  const { time, isPlaying, speed, setSpeed, togglePlay } = playback
  const finished = time >= totalSeconds

  const mode = finished ? 'restart' : isPlaying ? 'pause' : 'play'

  return (
    <div className="flex items-center gap-3">
      <Button
        size="icon"
        variant="ghost"
        onClick={togglePlay}
        disabled={disabled}
        aria-label={
          finished ? 'Restart playback' : isPlaying ? 'Pause' : 'Play'
        }
        className="-ml-2 size-8 shrink-0 rounded-md"
      >
        <ActionSwapRollIcon value={mode}>
          {mode === 'restart' ? (
            <RotateCcw className="size-4" />
          ) : mode === 'pause' ? (
            <Pause className="size-4" />
          ) : (
            <Play className="size-4" />
          )}
        </ActionSwapRollIcon>
      </Button>
      <div className="relative min-w-0 flex-1">
        <RangeSlider
          aria-label="Playback position"
          formatValueText={(value) =>
            `${formatTime(value)} of ${formatTime(totalSeconds)}`
          }
          min={0}
          max={Math.max(totalSeconds, SCRUBBER_STEP)}
          step={SCRUBBER_STEP}
          value={time}
          onValueChange={onSeek}
          disabled={disabled}
          showTicks={false}
          // The design's thin scrubber: a 4px muted track with the played part
          // in violet and a round violet handle, inside the full-height hit area.
          className="h-8 rounded-none bg-transparent [&>div:first-child>div]:rounded-full [&>div:first-child>div]:bg-primary [&>div:first-child]:inset-y-[14px] [&>div:first-child]:rounded-full [&>div:first-child]:bg-muted [&_[role=slider]]:size-3 [&_[role=slider]]:bg-primary [&_[role=slider]]:ring-card"
        />
        {/* Same 10px inset as the slider's handle, so marks line up with time. */}
        <div className="pointer-events-none absolute inset-x-[10px] inset-y-0">
          {neoMarks.map((mark) => {
            const span = Math.max(totalSeconds, SCRUBBER_STEP)
            return (
              <span
                key={`neo-${mark.startAt}`}
                aria-hidden
                data-neo-mark
                style={{
                  left: `${(mark.startAt / span) * 100}%`,
                  width: `${((mark.endAt - mark.startAt) / span) * 100}%`,
                }}
                className="absolute -bottom-[5px] h-[3px] min-w-[3px] rounded-[1px] bg-primary"
              />
            )
          })}
          {actions.map((action) => {
            const { frame } = action
            if (frame.kind === 'action') return null
            const pct =
              totalSeconds === 0 ? 0 : (action.startAt / totalSeconds) * 100
            return (
              <button
                type="button"
                key={frame.dispatchId ?? `bookmark-${action.sourceIndex}`}
                title={frame.caption}
                aria-label={`Jump to ${frame.caption}`}
                onClick={() => onSeek(action.startAt)}
                style={{ left: `${pct}%` }}
                className={cn(
                  'pointer-events-auto absolute top-1/2 z-10 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card shadow-sm',
                  KIND_STYLE[frame.kind].dotClass,
                )}
              />
            )
          })}
        </div>
      </div>
      <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums leading-5">
        {formatTime(time)} / {formatTime(totalSeconds)}
      </span>
      <Tabs
        variant="segment"
        value={String(speed)}
        onValueChange={(value) => {
          const next = Number(value)
          if (Number.isFinite(next)) setSpeed(next)
        }}
      >
        <TabsList
          aria-label="Playback speed"
          className="gap-0.5 bg-transparent p-0"
        >
          {PLAYBACK_SPEEDS.map((s) => (
            <TabsTrigger
              key={s}
              value={String(s)}
              disabled={disabled}
              className="h-[26px] min-w-8 px-1.5 font-normal text-[13px]"
            >
              {s}×
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {onToggleFullScreen ? (
        <Button
          size="icon"
          variant="ghost"
          onClick={onToggleFullScreen}
          disabled={disabled}
          aria-label={fullScreen ? 'Exit full screen' : 'Full screen'}
          className="-mr-2 ml-auto size-8 shrink-0 rounded-md"
        >
          {fullScreen ? (
            <Minimize2 aria-hidden className="size-4" />
          ) : (
            <Maximize2 aria-hidden className="size-4" />
          )}
        </Button>
      ) : null}
    </div>
  )
}
