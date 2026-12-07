/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Check, Hand, HandHelping } from 'lucide-react'
import { useState } from 'react'
import { GoatMark } from '@/components/brand/GoatMark'
import type {
  DescribedStep,
  NeoRun as NeoRunRecord,
} from '@/lib/step-sentences'
import { cn } from '@/lib/utils'
import { ultrafastTime } from '@/screens/audit/audit.helpers'
import {
  offsetFromTakeover,
  offsetLabel,
  type RailItem,
  runLastIndex,
} from './task-detail.helpers'

/** A run with more steps than this folds to one row until opened. */
export const FOLD_AFTER = 6

/** Goals longer than this are clamped to two lines with Show all. */
const LONG_GOAL = 70

interface NeoRunProps {
  run: Extract<RailItem, { kind: 'run' }>
  steps: readonly DescribedStep[]
  activeIndex: number
  /** The run's ending is the chosen row. */
  endChosen: boolean
  /** The agent's name, for "handed the page back to Claude". */
  agent: string
  startedAt: number
  /** Nothing follows the run in the list. */
  last: boolean
  onSelect: (step: DescribedStep) => void
  onSelectEnd: () => void
}

/**
 * GoatBrowser's run in the step list: the takeover with its goal, the steps it took timed
 * from the takeover, and how the run ended, in the same one-line rows as the other steps.
 */
export function NeoRun({
  run,
  steps,
  activeIndex,
  endChosen,
  agent,
  startedAt,
  last,
  onSelect,
  onSelectEnd,
}: NeoRunProps) {
  const [opened, setOpened] = useState(false)
  const takeover = steps[run.takeover]
  const record = takeover?.neoRun
  if (!takeover || !record) return null

  const foldable = run.steps.length > FOLD_AFTER
  const playingInside = run.steps.includes(activeIndex)
  const open = !foldable || opened || playingInside
  const nextStep = steps[runLastIndex(run) + 1]

  return (
    <>
      <Takeover
        step={takeover}
        index={run.takeover}
        current={!endChosen && activeIndex === run.takeover}
        startedAt={startedAt}
        onSelect={onSelect}
      />
      {open
        ? run.steps.map((index) => {
            const step = steps[index]
            if (!step) return null
            const current = !endChosen && index === activeIndex
            return (
              <NeoStep
                key={step.dispatchIds[0] ?? index}
                step={step}
                index={index}
                current={current}
                played={index <= activeIndex}
                onSelect={onSelect}
              />
            )
          })
        : null}
      {foldable && (!open || (opened && !playingInside)) ? (
        <FoldRow
          open={open}
          count={run.steps.length}
          durationMs={record.durationMs}
          onToggle={() => setOpened(!opened)}
        />
      ) : null}
      {record.outcome ? (
        <RunEnd
          record={record}
          outcome={record.outcome}
          chosen={endChosen}
          agent={agent}
          carriedOnAt={
            nextStep ? offsetLabel(nextStep.firstAt, startedAt) : undefined
          }
          last={last}
          onSelect={onSelectEnd}
        />
      ) : null}
    </>
  )
}

/** Where neo took over: its mark, the goal it was given, and when. */
function Takeover({
  step,
  index,
  current,
  startedAt,
  onSelect,
}: {
  step: DescribedStep
  index: number
  current: boolean
  startedAt: number
  onSelect: (step: DescribedStep) => void
}) {
  const [goalOpen, setGoalOpen] = useState(false)
  const goal = step.neoRun?.goal
  return (
    <li className="relative">
      <div
        className={cn(
          '-mx-2 grid grid-cols-[14px_minmax(0,1fr)_auto] items-start gap-3 rounded-md px-2 py-2 transition-colors duration-200',
          current ? 'bg-muted' : 'hover:bg-muted/60',
        )}
      >
        <button
          type="button"
          aria-label="Play from where GoatBrowser took over"
          onClick={() => onSelect(step)}
          className="mt-[3px] grid size-3.5 cursor-pointer place-items-center rounded-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <GoatMark size={14} />
        </button>
        <div className="min-w-0">
          <button
            type="button"
            data-step-index={index}
            aria-current={current ? 'step' : undefined}
            onClick={() => onSelect(step)}
            className="block cursor-pointer text-left text-[13px] text-foreground leading-5 outline-none focus-visible:underline"
          >
            GoatBrowser took over the clicking
          </button>
          {goal ? (
            <p
              className={cn(
                'mt-0.5 text-[13px] text-muted-foreground leading-5',
                !goalOpen && 'line-clamp-2',
              )}
            >
              “{goal}”
            </p>
          ) : null}
          {goal && goal.length > LONG_GOAL ? (
            <button
              type="button"
              onClick={() => setGoalOpen(!goalOpen)}
              className="mt-0.5 cursor-pointer text-[13px] text-accent-ink leading-5 hover:underline"
            >
              {goalOpen ? 'Show less' : 'Show all'}
            </button>
          ) : null}
        </div>
        <span className="text-[13px] text-muted-foreground tabular-nums leading-5">
          {offsetLabel(step.firstAt, startedAt)}
        </span>
      </div>
    </li>
  )
}

/** One step neo took: a dot on the blue rail and how long after the takeover it came. */
function NeoStep({
  step,
  index,
  current,
  played,
  onSelect,
}: {
  step: DescribedStep
  index: number
  current: boolean
  played: boolean
  onSelect: (step: DescribedStep) => void
}) {
  return (
    <li className="relative">
      <button
        type="button"
        data-step-index={index}
        aria-current={current ? 'step' : undefined}
        onClick={() => onSelect(step)}
        className={cn(
          '-mx-2 grid w-[calc(100%+1rem)] cursor-pointer grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-2 py-1.5 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring',
          current ? 'bg-muted' : 'hover:bg-muted/60',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'size-1.5 justify-self-center rounded-full',
            played ? 'bg-primary' : 'bg-input',
          )}
        />
        <span className="text-[13px] text-foreground leading-5">
          {step.sentence}
        </span>
        <span className="text-[13px] text-muted-foreground tabular-nums leading-5">
          {offsetFromTakeover(step.neoOffsetMs ?? 0)}
        </span>
      </button>
    </li>
  )
}

/** A long run folded to one row, or the control that folds it again. */
function FoldRow({
  open,
  count,
  durationMs,
  onToggle,
}: {
  open: boolean
  count: number
  durationMs?: number
  onToggle: () => void
}) {
  const took = durationMs != null ? ` in ${ultrafastTime(durationMs)}` : ''
  return (
    <li className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center rounded-md px-2 py-1.5 text-left text-[13px] text-accent-ink leading-5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="grid w-3.5 shrink-0 place-items-center">
          <span aria-hidden className="size-1.5 rounded-full bg-input" />
        </span>
        <span className="ml-3">
          {open
            ? `Fold GoatBrowser’s ${count} steps`
            : `${count} steps by GoatBrowser${took}`}
        </span>
        {open ? null : <span className="ml-auto">Show them</span>}
      </button>
    </li>
  )
}

/** How the run ended, what neo did in it, and when the agent carried on. */
function RunEnd({
  record,
  outcome,
  chosen,
  agent,
  carriedOnAt,
  onSelect,
}: {
  record: NeoRunRecord
  outcome: NonNullable<NeoRunRecord['outcome']>
  chosen: boolean
  agent: string
  carriedOnAt?: string
  /** Nothing follows the run in the list. */
  last: boolean
  onSelect: () => void
}) {
  const ended =
    outcome === 'completed'
      ? 'GoatBrowser finished it'
      : outcome === 'cancelled'
        ? 'GoatBrowser was stopped'
        : `GoatBrowser handed the page back to ${agent}`
  return (
    <li className="relative">
      <button
        type="button"
        aria-current={chosen ? 'step' : undefined}
        onClick={onSelect}
        className={cn(
          '-mx-2 grid w-[calc(100%+1rem)] cursor-pointer grid-cols-[14px_minmax(0,1fr)] items-start gap-3 rounded-md px-2 py-2 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring',
          chosen ? 'bg-muted' : 'hover:bg-muted/60',
        )}
      >
        <RunEndMark outcome={outcome} />
        <span className="@container flex min-w-0 flex-col">
          <span className="text-[13px] text-foreground leading-5">{ended}</span>
          <span className="mt-1.5 grid @[230px]:grid-cols-2 grid-cols-1 gap-x-[18px]">
            <LedgerLine label="Steps" value={String(record.stepCount)} />
            {record.durationMs != null ? (
              <LedgerLine
                label="Time"
                value={ultrafastTime(record.durationMs)}
              />
            ) : null}
            {record.pagesRead != null ? (
              <LedgerLine label="Pages read" value={String(record.pagesRead)} />
            ) : null}
          </span>
          {carriedOnAt ? (
            <span className="mt-1 text-[13px] text-muted-foreground leading-5">
              {agent.charAt(0).toUpperCase() + agent.slice(1)} carried on at{' '}
              {carriedOnAt}
            </span>
          ) : null}
        </span>
      </button>
    </li>
  )
}

// ---------------------------------------------------------------------------

function RunEndMark({
  outcome,
}: {
  outcome: 'completed' | 'handed_back' | 'cancelled'
}) {
  const Icon =
    outcome === 'completed'
      ? Check
      : outcome === 'cancelled'
        ? Hand
        : HandHelping
  return (
    <Icon
      aria-hidden
      className={cn(
        'mt-[3px] size-3.5',
        outcome === 'completed' ? 'text-green-ink' : 'text-muted-foreground',
      )}
      strokeWidth={2}
    />
  )
}

/** "Steps ........ 3": a label, a dotted leader and a figure. */
function LedgerLine({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-baseline gap-1.5 py-0.5">
      <span className="whitespace-nowrap text-[13px] text-muted-foreground">
        {label}
      </span>
      <span
        aria-hidden
        className="min-w-2 flex-1 -translate-y-[3px] border-border border-b border-dotted"
      />
      <span className="whitespace-nowrap text-[13px] text-foreground tabular-nums">
        {value}
      </span>
    </span>
  )
}
