/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import {
  BookOpen,
  Briefcase,
  Code,
  Coffee,
  Heart,
  House,
  Leaf,
  type LucideIcon,
  Music,
  Plane,
  ShoppingBag,
  Star,
  User,
} from 'lucide-react'
import type { SpaceIcon } from '@/modules/spaces/spaces.types'

/** The lucide glyph for each space icon a person can pick. */
export const SPACE_ICON_COMPONENTS: Record<SpaceIcon, LucideIcon> = {
  user: User,
  briefcase: Briefcase,
  'book-open': BookOpen,
  house: House,
  star: Star,
  code: Code,
  heart: Heart,
  plane: Plane,
  'shopping-bag': ShoppingBag,
  music: Music,
  leaf: Leaf,
  coffee: Coffee,
}

/** Words for the icon picker, read out by screen readers. */
export const SPACE_ICON_LABELS: Record<SpaceIcon, string> = {
  user: 'Person',
  briefcase: 'Briefcase',
  'book-open': 'Book',
  house: 'House',
  star: 'Star',
  code: 'Code',
  heart: 'Heart',
  plane: 'Plane',
  'shopping-bag': 'Shopping bag',
  music: 'Music',
  leaf: 'Leaf',
  coffee: 'Coffee',
}
