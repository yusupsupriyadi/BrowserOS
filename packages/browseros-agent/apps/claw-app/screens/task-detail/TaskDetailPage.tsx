import { useQueryClient } from '@tanstack/react-query'
import { Lightbulb } from 'lucide-react'
import { type ComponentProps, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { StepLogDialog } from '@/components/audit/StepLogDialog'
import { EmptyState } from '@/components/cockpit/EmptyState'
import { agentIdentity } from '@/components/harness/harness.types'
import { Page } from '@/components/layout/Page'
import { StateNote } from '@/components/layout/StateNote'
import { StatefulButton } from '@/components/motion/button/stateful'
import { Skeleton } from '@/components/ui/skeleton'
import type { DescribedStep } from '@/lib/step-sentences'
import { AnalyticsEvent, track } from '@/modules/analytics/events'
import {
  useAgentSettings,
  useUpdateAgentSettings,
} from '@/modules/api/agent-settings.hooks'
import { toastApiError } from '@/modules/toast/toast'
import { PagesVisited } from './PagesVisited'
import { ReplayTheater } from './ReplayTheater'
import { SnapshotGallery } from './SnapshotGallery'
import { TaskHelpRequest } from './TaskHelpRequest'
import { TaskPageHeader } from './TaskPageHeader'
import { TaskPlayer } from './TaskPlayer'
import { TaskSteps } from './TaskSteps'
import { TechnicalDetails } from './TechnicalDetails'
import { useTaskDetailScreenData } from './task-detail.data'
import {
  actionForStep,
  activeStepIndex,
  dispatchTimes,
  lastActionForStep,
  neoRunMarks,
  railItems,
  runLastIndex,
  snapshotForStep,
} from './task-detail.helpers'

/**
 * One page per task at `/audit/:sessionId`: what it was and how it ended, the
 * recording beside the steps it took in plain sentences, the pages it went to,
 * and technical details for support. Choosing a step moves the player there.
 */
export function TaskDetailPage({ focus }: { focus?: 'player' } = {}) {
  const { sessionId = '' } = useParams()
  // The replay link opens this page at the player, once, not on every poll.
  const focusedRef = useRef(false)
  const data = useTaskDetailScreenData(sessionId)
  const [showHidden, setShowHidden] = useState(false)
  // Without a recording, the step the person picked; null shows the last one.
  const [chosenDispatchId, setChosenDispatchId] = useState<number | null>(null)
  const [fullScreen, setFullScreen] = useState(false)
  // The neo run whose ending was chosen, by its takeover's index in the step list.
  const [chosenRunEnd, setChosenRunEnd] = useState<number | null>(null)

  if (data.isPending) {
    return (
      <Page width="wide">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-72" />
          <Skeleton className="h-7 w-1/2" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_296px]">
          <Skeleton className="aspect-video rounded-[10px]" />
          <div className="flex flex-col gap-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </Page>
    )
  }
  if (data.isError || !data.detail) {
    return (
      <Page width="wide">
        <EmptyState
          title="This task isn’t here"
          hint="It may have been cleaned up, or the link is wrong. Your other tasks are in History."
        />
      </Page>
    )
  }

  const { session, dispatches } = data.detail
  const { replay } = data
  const steps = showHidden ? data.allSteps : data.steps
  const hasRecording = replay.plan.durationSeconds > 0
  // A recording still downloading already drives the steps from the start, so
  // the highlighted step does not jump when playback becomes ready.
  const followsPlayer = hasRecording || replay.recordingState === 'loading'

  const currentDispatchId = replay.state.currentAction?.frame.dispatchId
  const activeIndex = followsPlayer
    ? activeStepIndex(
        steps,
        currentDispatchId != null
          ? (dispatchTimes(dispatches).get(currentDispatchId) ?? null)
          : null,
      )
    : chosenIndex(steps, chosenDispatchId)
  const shownStep = steps[activeIndex]

  const selectStep = (step: DescribedStep) => {
    setChosenRunEnd(null)
    const action = actionForStep(step, replay.plan.actions)
    if (hasRecording && action) replay.selectAction(action)
    else setChosenDispatchId(step.dispatchIds[0] ?? null)
  }

  // A run's ending is the moment neo's last step finished: play from there.
  const selectRunEnd = (takeover: number) => {
    const run = railItems(steps).find(
      (item) => item.kind === 'run' && item.takeover === takeover,
    )
    const lastStep =
      run?.kind === 'run' ? steps[runLastIndex(run)] : steps[takeover]
    if (!lastStep) return
    const action = lastActionForStep(lastStep, replay.plan.actions)
    if (hasRecording && action) {
      replay.seek(Math.max(action.startAt, action.completionAt))
    } else {
      setChosenDispatchId(lastStep.dispatchIds.at(-1) ?? null)
    }
    setChosenRunEnd(takeover)
  }
  // The ending stays chosen while the player sits on the run's last step.
  const runEndShown =
    chosenRunEnd !== null &&
    railItems(steps).some(
      (item) =>
        item.kind === 'run' &&
        item.takeover === chosenRunEnd &&
        runLastIndex(item) === activeIndex,
    )
      ? chosenRunEnd
      : null

  // Before the first step, a loading recording shows the first step's picture.
  const pictureStep = shownStep ?? steps[0]

  // Where neo drove, for both scrubbers.
  const neoMarks = neoRunMarks(steps, replay.plan.actions)

  // One step list, fed once: the page's rail and the full-screen one stay in step.
  const stepList: ComponentProps<typeof TaskSteps> = {
    steps,
    activeIndex,
    startedAt: session.startedAt,
    hiddenCount: data.hiddenCount,
    showHidden,
    onShowHiddenChange: setShowHidden,
    onSelect: selectStep,
    agent: agentIdentity(session.harness, session.label || session.slug).name,
    chosenRunEnd: runEndShown,
    onSelectRunEnd: selectRunEnd,
  }

  return (
    <Page width="wide">
      <TaskPageHeader session={session} lastPageUrl={data.lastPageUrl} />
      <TaskHelpRequest session={session} />
      {session.status === 'failed' && !data.humanHelpEnabled ? (
        <AskForHelpTip />
      ) : null}
      {/* The design's 640 + 24 + 296 split of the 960 column: the player
          sets the row's height and the steps scroll inside it. */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_296px]">
        <TaskPlayer
          ref={(node) => {
            if (!node || focus !== 'player' || focusedRef.current) return
            focusedRef.current = true
            node.scrollIntoView({ block: 'start' })
          }}
          sessionId={sessionId}
          replay={replay}
          step={shownStep}
          snapshotId={
            pictureStep
              ? snapshotForStep(pictureStep, dispatches, data.screenshots)
              : null
          }
          onFullScreen={() => setFullScreen(true)}
          fullScreen={fullScreen}
          neoMarks={neoMarks}
        />
        <TaskSteps {...stepList} />
      </div>
      {hasRecording ? (
        <ReplayTheater
          open={fullScreen}
          onOpenChange={setFullScreen}
          session={session}
          replay={replay}
          steps={<TaskSteps {...stepList} layout="rail" />}
          neoMarks={neoMarks}
        />
      ) : null}
      <PagesVisited pages={data.pages} />
      <SnapshotGallery
        sessionId={sessionId}
        startedAt={session.startedAt}
        screenshots={data.screenshots}
        dispatches={dispatches}
        onPlayFrom={(dispatchId) => {
          const step = data.allSteps.find((candidate) =>
            candidate.dispatchIds.includes(dispatchId),
          )
          if (step) selectStep(step)
          document
            .getElementById('player')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
      />
      <TechnicalDetails session={session} dispatchCount={dispatches.length}>
        <StepLogDialog session={session} dispatches={dispatches} />
      </TechnicalDetails>
    </Page>
  )
}

// ---------------------------------------------------------------------------

function chosenIndex(
  steps: DescribedStep[],
  dispatchId: number | null,
): number {
  if (dispatchId !== null) {
    const index = steps.findIndex((step) =>
      step.dispatchIds.includes(dispatchId),
    )
    if (index !== -1) return index
  }
  return steps.length - 1
}

/** A failed task's one next step: let the agents ask for help next time. */
function AskForHelpTip() {
  const queryClient = useQueryClient()
  const update = useUpdateAgentSettings()

  const turnOn = () =>
    update.mutate(
      { humanHelpEnabled: true },
      {
        onSuccess: (saved) => {
          queryClient.setQueryData(useAgentSettings.getKey(), saved)
          track(AnalyticsEvent.HumanHelpToggled, {
            enabled: saved.humanHelpEnabled,
          })
        },
        onError: (error) =>
          toastApiError('Couldn’t turn that on. Try again in Settings.', error),
      },
    )

  return (
    <StateNote
      icon={<Lightbulb />}
      title="Let your AI agents ask for help"
      hint="Next time they can ask you instead of stopping, for example when a page asks you to sign in."
      action={
        <StatefulButton
          variant="secondary"
          state={
            update.isPending ? 'loading' : update.isSuccess ? 'success' : 'idle'
          }
          loadingText="Turning on"
          successText="Turned on"
          onClick={turnOn}
        >
          Turn on “Ask me when it gets stuck”
        </StatefulButton>
      }
    />
  )
}
