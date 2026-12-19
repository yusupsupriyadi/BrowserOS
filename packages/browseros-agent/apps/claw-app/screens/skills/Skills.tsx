/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import type { Skill } from '@browseros/claw-api'
import {
  ChevronRight,
  Globe,
  Lightbulb,
  MessageCircleQuestion,
  Plus,
  RefreshCw,
  Search,
  TriangleAlert,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { NavLink } from 'react-router'
import { GoatMark } from '@/components/brand/GoatMark'
import { CopyButton } from '@/components/copy/CopyButton'
import { useCopyText } from '@/components/copy/copy.hooks'
import { Favicon } from '@/components/favicon/Favicon'
import type { Harness } from '@/components/harness/harness.types'
import { Page } from '@/components/layout/Page'
import { PageHeader } from '@/components/layout/PageHeader'
import { StateNote } from '@/components/layout/StateNote'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import { useUpgradeToasts } from '@/components/skills/NowUltrafast'
import { AgentFaces, PasteHint } from '@/components/skills/PasteHint'
import { SkillActions } from '@/components/skills/SkillActions'
import { SkillFormDialog } from '@/components/skills/SkillFormDialog'
import {
  CopiedLine,
  CopyCueContent,
  SkillPhrase,
} from '@/components/skills/SkillPhrase'
import { UltrafastState } from '@/components/skills/UltrafastState'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { AnalyticsEvent, track } from '@/modules/analytics/events'
import { useSkillsScreenData } from './skills.data'
import {
  awaitsFirstRun,
  cardStats,
  matchesQuery,
  SAVE_PHRASE,
  skillAgents,
  skillCommand,
  skillSites,
  ultrafastMark,
} from './skills.helpers'

/** A list longer than this gets a search box; it stays while a search is active. */
const SEARCH_FROM = 6

/** Things you ask for often, as rows: a click copies the phrase that runs one again. */
export function Skills() {
  const { skills, connected, isLoading, isError } = useSkillsScreenData()
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  useUpgradeToasts(skills)
  const empty = !isLoading && !isError && skills.length === 0
  const shown = skills.filter((skill) => matchesQuery(skill, query))

  return (
    <Page>
      <PageHeader
        title="Skills"
        lede={
          empty
            ? undefined
            : 'Click a skill to copy it, then paste it into your AI agent.'
        }
        actions={
          empty ? undefined : (
            <MakeByHandLink onClick={() => setCreating(true)} />
          )
        }
      />

      {isError ? (
        <StateNote
          tone="error"
          icon={<TriangleAlert />}
          title="Couldn’t load your skills"
          hint="Check that GoatBrowser is running, then open this page again."
        />
      ) : isLoading ? (
        <RowsSkeleton />
      ) : empty ? (
        <EmptySkills agents={connected} onMake={() => setCreating(true)} />
      ) : (
        <div className="-mt-2 flex flex-col gap-8">
          {skills.length > SEARCH_FROM || query.trim() ? (
            <SkillSearch
              query={query}
              onQuery={setQuery}
              shown={shown.length}
              total={skills.length}
            />
          ) : null}
          {shown.length ? (
            <ul className="flex flex-col">
              {shown.map((skill) => (
                <SkillRow
                  key={skill.name}
                  skill={skill}
                  agents={skillAgents(skill, connected)}
                />
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-muted-foreground">
              No skills match “{query.trim()}”.
            </p>
          )}
          <SaveTip />
        </div>
      )}

      <SkillFormDialog
        mode="create"
        open={creating}
        onOpenChange={setCreating}
      />
    </Page>
  )
}

// ---------------------------------------------------------------------------

/** The page's one quiet action, a violet link with a plus (design "Tautan"). */
function MakeByHandLink({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={TEXT_LINK_CLASS}>
      <Plus aria-hidden className="size-3.5" />
      Make one by hand
    </button>
  )
}

function SkillSearch({
  query,
  onQuery,
  shown,
  total,
}: {
  query: string
  onQuery: (query: string) => void
  shown: number
  total: number
}) {
  return (
    <div className="flex items-center gap-3">
      <label className="relative w-full sm:w-[280px]">
        <span className="sr-only">Find a skill</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          defaultValue={query}
          onInput={(event) => onQuery(event.currentTarget.value)}
          placeholder="Find a skill or a site"
          className="h-8 w-full rounded-md border border-input bg-transparent pr-3 pl-[34px] text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </label>
      <span
        aria-live="polite"
        className="shrink-0 text-[13px] text-muted-foreground"
      >
        {query.trim() ? `${shown} of ${total} skills` : `${total} skills`}
      </span>
    </div>
  )
}

/** One quiet tip under the list, so the skills stay the first thing on the page. */
function SaveTip() {
  return (
    <div className="flex flex-col gap-2 text-[13px] text-muted-foreground leading-5">
      <p className="flex items-center gap-2">
        <Lightbulb aria-hidden className="size-4 shrink-0" />
        Want another skill? Finish a task, then tell your agent
      </p>
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pl-6">
        <code className="rounded-sm bg-muted px-2.5 py-[5px] font-mono text-[13px] text-foreground">
          {SAVE_PHRASE}
        </code>
        <CopyButton
          text={SAVE_PHRASE}
          what="the phrase"
          variant="ghost"
          size="sm"
          className="h-8 px-2 font-normal text-[13px] text-accent-ink"
        />
      </p>
    </div>
  )
}

/**
 * One skill as a row (design page 08, "Skills"): its site, the task it does, the phrase that runs
 * it, and how often it ran. The whole row copies the phrase, through a button stretched over it.
 * The menu and Details sit above that button only because they are positioned and come after it
 * in the DOM, with no z-index: SkillActions renders its edit dialog in place, so a stacking
 * context (or a transform) around it would trap or re-anchor that dialog. After a copy the footer
 * swaps its stats for the paste hint in the same fixed slot, so the list never moves.
 */
function SkillRow({ skill, agents }: { skill: Skill; agents: Harness[] }) {
  const { copied, shown, copy } = useCopyText()
  // A hand-edited SKILL.md can carry a blank description; the name keeps the row titled.
  const title = skill.description.trim() || skill.name
  const sites = skillSites(skill.site)
  const favicon = sites.length === 1 ? sites[0] : undefined
  return (
    <li className="group/skill relative flex flex-col border-border border-b py-4 first:pt-0 has-[[data-copy]:focus-visible]:outline-2 has-[[data-copy]:focus-visible]:outline-ring has-[[data-copy]:focus-visible]:outline-offset-4">
      <button
        type="button"
        data-copy
        aria-label={`Copy skill: ${title}`}
        onClick={async () => {
          if (await copy(skillCommand(skill.name))) {
            track(AnalyticsEvent.SkillCopied, { surface: 'card' })
          }
        }}
        className="absolute inset-0 cursor-pointer outline-none"
      />
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden
          className="grid size-4 shrink-0 place-items-center overflow-hidden rounded-full text-muted-foreground"
        >
          {favicon ? (
            <Favicon site={favicon} className="size-4" />
          ) : (
            <Globe className="size-4" />
          )}
        </span>
        <span className="truncate text-[13px] text-muted-foreground leading-5">
          {sites.length > 0 ? sites.join(', ') : 'Any website'}
        </span>
        <SkillActions
          skill={skill}
          withOpen
          menuClassName="relative -my-1.5 -mr-1.5 ml-auto"
        />
      </div>
      <h3
        title={title}
        className="mt-1.5 line-clamp-2 font-semibold text-[14px] text-foreground leading-[21px]"
      >
        {title}
      </h3>
      <div
        className={cn(
          'mt-[9px] flex min-h-10 items-center gap-3 rounded-md py-2 pr-3 pl-3 transition-colors duration-200',
          copied
            ? 'bg-accent-tint ring-1 ring-primary/40'
            : 'bg-muted group-hover/skill:bg-accent-tint',
        )}
      >
        <SkillPhrase
          name={skill.name}
          className="flex-1 text-[13px] leading-5"
        />
        <span
          aria-hidden
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 text-[13px] text-accent-ink leading-5',
            copied && 'animate-copy-pop',
          )}
        >
          <CopyCueContent copied={copied} />
        </span>
      </div>
      <div className="pointer-events-none relative mt-3 h-5">
        <div
          className={cn(
            'absolute inset-0 flex items-center justify-between gap-2 transition-[opacity,translate] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]',
            copied && '-translate-y-2 opacity-0',
          )}
        >
          <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
            <CardStatsLine skill={skill} />
          </span>
          <NavLink
            to={`/skills/${encodeURIComponent(skill.name)}`}
            tabIndex={copied ? -1 : undefined}
            className={cn(
              'relative -mr-1 inline-flex shrink-0 items-center gap-0.5 rounded-sm py-0.5 pr-1 pl-1.5 text-[13px] text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
              !copied && 'pointer-events-auto',
            )}
          >
            Details
            <ChevronRight aria-hidden className="size-3.5" />
          </NavLink>
        </div>
        <div
          aria-live="polite"
          className={cn(
            'absolute inset-0 flex items-center transition-[opacity,translate] duration-350 ease-[cubic-bezier(0.16,1,0.3,1)]',
            !copied && 'translate-y-2 opacity-0',
          )}
        >
          {shown ? <PasteHint agents={agents} className="w-full" /> : null}
        </div>
      </div>
    </li>
  )
}

/** A choice the skill still needs, or its ultrafast state, speed and runs. */
function CardStatsLine({ skill }: { skill: Skill }) {
  const stats = cardStats(skill)
  if (stats.choice) {
    return (
      <span className="flex items-center gap-1.5 text-amber-ink">
        {stats.choice === 'Asks again' ? (
          <RefreshCw aria-hidden className="size-3.5" />
        ) : (
          <MessageCircleQuestion aria-hidden className="size-3.5" />
        )}
        {stats.choice}
      </span>
    )
  }
  const marked = ultrafastMark(skill.ultrafast, awaitsFirstRun(skill)) !== null
  return (
    <>
      <UltrafastState
        ultrafast={skill.ultrafast}
        afterFirstRun={awaitsFirstRun(skill)}
        wordmarkClassName="text-[13px]"
      >
        {stats.speed ? <span>{stats.speed}</span> : null}
      </UltrafastState>
      {marked && stats.uses ? (
        <span aria-hidden className="h-3 w-px shrink-0 bg-border-strong" />
      ) : null}
      {stats.uses ? (
        <span className="truncate whitespace-nowrap">{stats.uses}</span>
      ) : null}
    </>
  )
}

/** No skills yet: what a skill is, and the two steps to the first one (design "Skills · kosong"). */
function EmptySkills({
  agents,
  onMake,
}: {
  agents: Harness[]
  onMake: () => void
}) {
  const { copied, copy } = useCopyText()
  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-col items-center pt-2 text-center">
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-xl bg-accent-tint text-primary"
      >
        <GoatMark size={32} />
      </span>
      <h2 className="mt-5 font-bold text-[20px] text-foreground leading-7 tracking-[-0.3px]">
        No skills yet
      </h2>
      <p className="mt-1.5 text-[14px] text-muted-foreground leading-[21px]">
        A skill is a task GoatBrowser has learned, so any of your AI agents can
        run it again from one line.
      </p>
      <div className="mt-7 flex w-full flex-col gap-3 text-left">
        <EmptyStep number={1}>Finish a task with your AI agent</EmptyStep>
        <EmptyStep number={2}>Then tell it</EmptyStep>
        <button
          type="button"
          aria-label={`Copy ${SAVE_PHRASE}`}
          onClick={() => void copy(SAVE_PHRASE)}
          className={cn(
            'group/phrase flex min-h-10 w-full cursor-pointer items-center gap-3 rounded-md py-2 pr-3 pl-3 text-left outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring',
            copied
              ? 'bg-accent-tint ring-1 ring-primary/40'
              : 'bg-muted hover:bg-accent-tint',
          )}
        >
          <span className="flex-1 font-mono text-[13px] text-foreground leading-5">
            {SAVE_PHRASE}
          </span>
          <span
            aria-hidden
            className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-accent-ink leading-5"
          >
            <CopyCueContent copied={copied} />
          </span>
        </button>
        <div className="flex flex-wrap items-center gap-3 text-[13px] leading-5">
          <CopiedLine
            copied={copied}
            before="Works in any of your connected agents"
            after="Copied. Paste it after your next task"
          />
          <AgentFaces agents={agents} limit={7} />
        </div>
      </div>
      <p className="mt-6 flex items-center gap-2 text-[13px] text-muted-foreground leading-5">
        Or
        <MakeByHandLink onClick={onMake} />
      </p>
    </section>
  )
}

function EmptyStep({
  number,
  children,
}: {
  number: number
  children: ReactNode
}) {
  return (
    <p className="flex items-center gap-2.5 font-semibold text-[14px] text-foreground leading-[21px]">
      <span className="grid size-5 shrink-0 place-items-center rounded-sm bg-muted font-semibold text-[12px] text-foreground">
        {number}
      </span>
      {children}
    </p>
  )
}

/** Rows the shape of a skill row, so the list does not jump on load. */
function RowsSkeleton() {
  return (
    <div className="-mt-2 flex flex-col" aria-hidden>
      {['s1', 's2', 's3'].map((id) => (
        <div
          key={id}
          className="flex flex-col gap-2.5 border-border border-b py-4 first:pt-0"
        >
          <div className="flex items-center gap-2">
            <Skeleton className="size-4 rounded-full" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-10 rounded-md" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  )
}
