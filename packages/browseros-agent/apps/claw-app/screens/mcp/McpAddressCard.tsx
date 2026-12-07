import { Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SectionHeading } from '@/components/layout/SectionHeading'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import { Skeleton } from '@/components/ui/skeleton'
import { toastApiError } from '@/modules/toast/toast'

const COPIED_FOR_MS = 1600

interface McpAddressCardProps {
  /** Endpoint URL from the page; null while it resolves. */
  endpointUrl: string | null
}

/**
 * GoatBrowser's MCP address, for any agent that asks for a server URL: the
 * address in mono on a muted strip, with Copy as a word at its right end
 * (design page 07, "Connected agents").
 */
export function McpAddressCard({ endpointUrl }: McpAddressCardProps) {
  return (
    <section
      aria-labelledby="mcp-address-heading"
      className="flex flex-col gap-1.5"
    >
      <SectionHeading
        id="mcp-address-heading"
        title="GoatBrowser’s MCP address"
      />
      {endpointUrl ? (
        <div className="flex min-h-11 items-center gap-2 rounded-md bg-muted px-3 py-2">
          <Link2
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground"
          />
          <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground leading-5">
            {endpointUrl}
          </code>
          <CopyWord text={endpointUrl} />
        </div>
      ) : (
        <Skeleton
          role="status"
          aria-label="Finding the address"
          className="h-11 rounded-md"
        />
      )}
    </section>
  )
}

/** "Copy" that says "Copied" in place for a moment, so no toast is needed. */
function CopyWord({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), COPIED_FOR_MS)
    return () => window.clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
    } catch (error) {
      toastApiError('Could not copy that', error)
      return
    }
    setCopied(true)
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={
        copied
          ? 'Copied GoatBrowser’s MCP address'
          : 'Copy GoatBrowser’s MCP address'
      }
      className={`${TEXT_LINK_CLASS} shrink-0 px-1`}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}
