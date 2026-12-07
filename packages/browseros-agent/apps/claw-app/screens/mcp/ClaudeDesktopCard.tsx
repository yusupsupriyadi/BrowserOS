import { CircleCheck, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { SectionHeading } from '@/components/layout/SectionHeading'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import { StatefulButton } from '@/components/motion/button/stateful'
import { GET_CLAUDE_URL } from '@/screens/cockpit/cockpit-onboarding.helpers'
import type { ClaudeSetupState } from './claude-desktop.helpers'
import { useAddToClaude } from './claude-desktop.hooks'
import { InstallExtensionDialog } from './InstallExtensionDialog'

const SUB: Record<ClaudeSetupState, string> = {
  checking: 'Needs a one-time extension.',
  'no-claude': 'Install the Claude desktop app first, then come back here.',
  add: 'Adds GoatBrowser to Claude. You confirm with one click in Claude.',
  update: 'A newer version of GoatBrowser for Claude is ready.',
  waiting: 'Claude is open. Click Install there to finish.',
  stuck: 'Didn’t see Claude ask? Try again, or set it up by hand.',
  connected: 'GoatBrowser is ready to use in Claude.',
}

/**
 * The Claude desktop app takes GoatBrowser as an extension. Adding it hands
 * the extension to Claude, which asks the person to confirm; the step-by-step
 * guide sits beside the action for anyone who prefers to do it by hand. On the
 * page it is a plain section (design page 07): a title, one muted line that
 * says where things stand, and the one thing to do next.
 */
export function ClaudeDesktopCard() {
  const [guideOpen, setGuideOpen] = useState(false)
  const claude = useAddToClaude()
  // The by-hand guide installs into Claude, so it only helps once Claude is
  // there and the extension is not in yet.
  const offerGuide =
    claude.state !== 'checking' &&
    claude.state !== 'no-claude' &&
    claude.state !== 'connected'

  return (
    <section
      aria-labelledby="claude-desktop-heading"
      className="flex flex-col gap-1"
    >
      <SectionHeading id="claude-desktop-heading" title="Claude desktop app" />
      <p className="text-[14px] text-muted-foreground leading-[21px]">
        {SUB[claude.state]}
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 empty:hidden">
        <ClaudeAction
          state={claude.state}
          isOpening={claude.isOpening}
          onAdd={claude.add}
        />
        {offerGuide ? (
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label="Set up the Claude desktop app by hand"
            className={TEXT_LINK_CLASS}
          >
            Set it up by hand
          </button>
        ) : null}
      </div>
      <InstallExtensionDialog open={guideOpen} onOpenChange={setGuideOpen} />
    </section>
  )
}

// ---------------------------------------------------------------------------

function ClaudeAction({
  state,
  isOpening,
  onAdd,
}: {
  state: ClaudeSetupState
  isOpening: boolean
  onAdd: () => void
}) {
  if (state === 'checking') return null
  if (state === 'connected') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px] text-green-ink leading-5">
        <CircleCheck aria-hidden className="size-3.5" />
        Connected
      </span>
    )
  }
  if (state === 'no-claude') {
    return (
      <a
        href={GET_CLAUDE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={TEXT_LINK_CLASS}
      >
        Get Claude
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    )
  }
  if (state === 'waiting') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1.5 text-[13px] text-accent-ink leading-5"
      >
        <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
        Waiting for Claude
      </span>
    )
  }
  return (
    <StatefulButton
      state={isOpening ? 'loading' : 'idle'}
      loadingText="Opening Claude"
      disabled={isOpening}
      onClick={onAdd}
    >
      {state === 'update'
        ? 'Update'
        : state === 'stuck'
          ? 'Try again'
          : 'Add to Claude'}
    </StatefulButton>
  )
}
