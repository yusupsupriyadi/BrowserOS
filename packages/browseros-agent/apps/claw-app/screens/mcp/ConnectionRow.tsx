import { CircleCheck, FileText, Unplug } from 'lucide-react'
import type { ReactNode } from 'react'
import { RowMenu } from '@/components/actions/RowMenu'
import { HarnessIcon } from '@/components/harness/HarnessIcon'
import type { Harness } from '@/components/harness/harness.types'
import { StatefulButton } from '@/components/motion/button/stateful'
import { cn } from '@/lib/utils'
import type { ConnectionState } from '@/modules/api/connections.hooks'
import { toastApiError, toastSuccess } from '@/modules/toast/toast'

interface ConnectionRowProps {
  state: ConnectionState
  isPending: boolean
  errorMessage: string | null
  onConnect: () => void
  onDisconnect: () => void
}

/** One AI agent: whether it can use GoatBrowser, and the one thing to do about it. */
export function ConnectionRow({
  state,
  isPending,
  errorMessage,
  onConnect,
  onDisconnect,
}: ConnectionRowProps) {
  const name = state.harness as Harness
  const configPath = state.configPath

  return (
    <AgentRow
      logo={<HarnessIcon harness={name} className="size-[13px]" />}
      name={name}
      sub={state.installed ? 'Ready to use' : 'Not connected'}
      error={errorMessage}
      action={
        state.installed ? (
          <span className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-[13px] text-green-ink leading-5">
              <CircleCheck aria-hidden className="size-3.5" />
              Connected
            </span>
            <RowMenu
              label={name}
              actions={[
                ...(configPath
                  ? [
                      {
                        id: 'settings-file',
                        label: 'Settings file',
                        ariaLabel: `Copy where ${name}’s settings file is`,
                        icon: <FileText className="size-4" />,
                        onClick: () => void copySettingsFile(configPath),
                      },
                    ]
                  : []),
                {
                  id: 'disconnect',
                  label: 'Disconnect',
                  ariaLabel: `Disconnect ${name}`,
                  icon: <Unplug className="size-4" />,
                  disabled: isPending,
                  onClick: onDisconnect,
                },
              ]}
            />
          </span>
        ) : (
          <StatefulButton
            state={isPending ? 'loading' : 'idle'}
            loadingText="Connecting"
            disabled={isPending}
            onClick={onConnect}
            aria-label={`Connect ${name}`}
          >
            Connect
          </StatefulButton>
        )
      }
    />
  )
}

/**
 * One agent as a plain row (design page 07, "Agent"): its 13px mark, the name,
 * whether it is connected in a muted line, and the action at the right end.
 * The row bleeds 12px past the column so its hover fill frames the text.
 */
export function AgentRow({
  logo,
  name,
  sub,
  action,
  error,
  className,
}: {
  logo: ReactNode
  name: string
  sub: string
  action: ReactNode
  error?: string | null
  className?: string
}) {
  return (
    <li
      className={cn(
        '-mx-3 grid min-h-14 grid-cols-[13px_minmax(0,1fr)] items-center gap-x-[11px] gap-y-2 rounded-md px-3 py-2 transition-colors hover:bg-muted sm:grid-cols-[13px_minmax(0,1fr)_auto]',
        className,
      )}
    >
      <span aria-hidden className="grid size-[13px] place-items-center">
        {logo}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-[14px] text-foreground leading-[21px]">
          {name}
        </span>
        <span className="text-[13px] text-muted-foreground leading-5">
          {sub}
        </span>
      </span>
      <span className="col-start-2 justify-self-start sm:col-start-auto sm:justify-self-end">
        {action}
      </span>
      {error ? (
        <p
          role="alert"
          className="col-span-full text-[13px] text-red-ink leading-5 sm:col-start-2"
        >
          {error}
        </p>
      ) : null}
    </li>
  )
}

async function copySettingsFile(path: string) {
  try {
    await navigator.clipboard.writeText(path)
  } catch (error) {
    toastApiError('Couldn’t copy that', error)
    return
  }
  toastSuccess('Copied to clipboard', path)
}
