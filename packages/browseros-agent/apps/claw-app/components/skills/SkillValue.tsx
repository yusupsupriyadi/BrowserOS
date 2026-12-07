/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { cn } from '@/lib/utils'
import type { SkillValue as Value } from '@/screens/skills/skills.helpers'

/** What a skill has done for this person: a few figures once it has run, an invite before. */
export function SkillValue({ value }: { value: Value }) {
  // The invite is a plain section under a divider (design page 08 "Skill
  // detail", "Try it the first time"), with no glyph: the copy box above
  // is the action it points at.
  if (value.kind === 'invite') {
    return (
      <div className="flex flex-col border-border border-t pt-5">
        <span className="font-semibold text-[14px] text-foreground leading-[21px]">
          {value.title}
        </span>
        <span className="text-[13px] text-muted-foreground leading-5">
          {value.body}
        </span>
      </div>
    )
  }
  return (
    <dl
      className="grid border-border border-t pt-5"
      style={{
        gridTemplateColumns: `repeat(${value.tiles.length}, minmax(0, 1fr))`,
      }}
    >
      {value.tiles.map((tile, index) => (
        <div
          key={tile.label}
          className={cn(
            'flex min-w-0 flex-col-reverse gap-0.5',
            index > 0 && 'border-border border-l pl-5',
          )}
        >
          <dt className="text-[13px] text-muted-foreground leading-5">
            {tile.label}
          </dt>
          <dd
            className={cn(
              'whitespace-nowrap font-bold text-[20px] tabular-nums leading-7 tracking-[-0.3px]',
              tile.fast ? 'text-accent-ink' : 'text-foreground',
            )}
          >
            {tile.value}
            {tile.unit ? (
              <small className="ml-0.5 font-medium text-[13px] text-muted-foreground">
                {tile.unit}
              </small>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}
