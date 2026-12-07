import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Input } from '@/components/motion/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/motion/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/motion/tabs'
import type { AgentOption } from '@/screens/audit/audit.helpers'
import type { HistoryView } from '@/screens/audit/audit.search-params'

const SEARCH_DEBOUNCE_MS = 250
const ALL_AGENTS = 'all'

interface FilterBarProps {
  search: string
  view: HistoryView
  agentSlug: string | null
  agentOptions: AgentOption[]
  onSearchChange: (search: string) => void
  onViewChange: (view: HistoryView) => void
  onAgentChange: (slug: string | null) => void
}

/** Search, All or Needs a look, and which agent: the only ways to narrow History. */
export function FilterBar({
  search,
  view,
  agentSlug,
  agentOptions,
  onSearchChange,
  onViewChange,
  onAgentChange,
}: FilterBarProps) {
  const [draft, setDraft] = useState(search)
  const [lastSearch, setLastSearch] = useState(search)

  // "Show all tasks" clears the search from outside; follow it.
  if (search !== lastSearch) {
    setLastSearch(search)
    setDraft(search)
  }

  // A debounce timer tied to the typed text. It restarts with the newest
  // callback, so a filter picked while it waits is kept, and it is cleared
  // when the bar goes away so a pending search never rewrites the next URL.
  useEffect(() => {
    const next = draft.trim()
    if (next === search) return
    const timer = window.setTimeout(
      () => onSearchChange(next),
      SEARCH_DEBOUNCE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [draft, search, onSearchChange])

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Input
        type="search"
        aria-label="Search tasks"
        placeholder="Search tasks"
        value={draft}
        onChange={setDraft}
        leftIcon={<Search />}
        className="w-full sm:w-[280px]"
        classNames={{
          field: 'h-8 rounded-md bg-transparent',
          leftIcon: 'left-2.5',
          input: 'pl-[34px] text-[13px]',
        }}
      />
      <Tabs
        value={view}
        onValueChange={(next) =>
          onViewChange(next === 'attention' ? 'attention' : 'all')
        }
      >
        <TabsList aria-label="Which tasks" className="gap-1 bg-transparent p-0">
          <TabsTrigger value="all" className="h-7 px-3 font-normal text-[13px]">
            All
          </TabsTrigger>
          <TabsTrigger
            value="attention"
            className="h-7 px-3 font-normal text-[13px]"
          >
            Needs a look
          </TabsTrigger>
        </TabsList>
      </Tabs>
      {agentOptions.length > 1 || agentSlug ? (
        <Select
          value={agentSlug ?? ALL_AGENTS}
          onValueChange={(next) =>
            onAgentChange(next === ALL_AGENTS ? null : next)
          }
          className="ml-auto w-auto"
        >
          <SelectTrigger>
            <SelectValue placeholder="All agents" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_AGENTS}>All agents</SelectItem>
            {agentOptions.map((agent) => (
              <SelectItem key={agent.slug} value={agent.slug}>
                {agent.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </div>
  )
}
