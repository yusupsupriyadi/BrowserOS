/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu'
import type { SpacesActions } from '@/modules/spaces/spaces.actions'
import {
  SPACE_COLORS,
  type Space,
  type SpaceColor,
} from '@/modules/spaces/spaces.types'

const NONE = 'none'

const COLOR_LABELS: Record<SpaceColor | typeof NONE, string> = {
  none: 'No colour',
  moss: 'Moss',
  sky: 'Sky',
  plum: 'Plum',
  rose: 'Rose',
  amber: 'Amber',
  teal: 'Teal',
  slate: 'Slate',
}

/**
 * The window colour picker in a space's menu: a swatch grid like the icon
 * grid above it, so it fits the narrow sidebar without a submenu.
 */
export function SpaceColorItems({
  space,
  actions,
}: {
  space: Space
  actions: SpacesActions
}) {
  const options = [NONE, ...Object.keys(SPACE_COLORS)] as (
    | SpaceColor
    | typeof NONE
  )[]
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Window colour</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={space.color ?? NONE}
        onValueChange={(value) =>
          void actions.setSpaceColor(
            space.id,
            value === NONE ? null : (value as SpaceColor),
          )
        }
        className="grid grid-cols-8 gap-0.5 px-1 pb-1"
      >
        {options.map((option) => (
          <DropdownMenuRadioItem
            key={option}
            value={option}
            aria-label={COLOR_LABELS[option]}
            title={COLOR_LABELS[option]}
            className="size-7 justify-center p-0 data-checked:bg-accent-tint [&>[data-slot=dropdown-menu-radio-item-indicator]]:hidden"
          >
            <span
              aria-hidden
              className="size-4 rounded-full border border-border"
              style={{
                background:
                  option === NONE ? 'transparent' : SPACE_COLORS[option],
              }}
            />
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuGroup>
  )
}
