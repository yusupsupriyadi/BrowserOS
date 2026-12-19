import { ExternalLink } from 'lucide-react'
import { SectionHeading } from '@/components/layout/SectionHeading'
import { TEXT_LINK_CLASS } from '@/components/layout/text-link'
import { SiteBadge } from '@/components/skills/SiteBadge'
import type { VisitedPage } from './task-detail.helpers'

/**
 * The web pages a task went to (design page 07, "Pages it visited"): each as
 * a line with its icon, title and address, a rule between them, and Open as a
 * violet word at the right end.
 */
export function PagesVisited({ pages }: { pages: VisitedPage[] }) {
  if (pages.length === 0) return null
  return (
    <section aria-labelledby="pages-title" className="flex flex-col gap-1.5">
      <SectionHeading id="pages-title" title="Pages it visited" />
      <ul className="flex flex-col divide-y divide-border">
        {pages.map((page) => (
          <li key={page.url} className="flex items-center gap-3 py-2.5">
            <SiteBadge
              site={page.url}
              className="size-4 rounded-full border-0 bg-transparent"
            />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[14px] text-foreground leading-[21px]">
                {page.title}
              </span>
              <span className="truncate text-[13px] text-muted-foreground leading-5">
                {page.url.replace(/^https?:\/\/(www\.)?/, '')}
              </span>
            </span>
            <a
              href={page.url}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open ${page.title} in a new tab`}
              className={`${TEXT_LINK_CLASS} shrink-0`}
            >
              Open
              <ExternalLink aria-hidden className="size-3.5" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
