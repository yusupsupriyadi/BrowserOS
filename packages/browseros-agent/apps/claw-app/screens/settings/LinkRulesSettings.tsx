/**
 * @license
 * Copyright 2026 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '@/components/motion/button/base'
import { Input } from '@/components/motion/input'
import { useSpacesStore } from '@/components/spaces/use-spaces'
import { isGoatBrowser } from '@/modules/command-bar/browser-os'
import {
  displayHost,
  LINK_RULES_KEY,
  type LinkRule,
  normalizeHost,
  parseRules,
} from '@/modules/link-rules/link-rules.model'
import { SettingRow, SettingsSection } from './settings.components'

const RULES_ID = 'link-rules'

function useLinkRules(): [LinkRule[], (rules: LinkRule[]) => void] {
  const [rules, setRules] = useState<LinkRule[]>([])
  useEffect(() => {
    let alive = true
    void chrome.storage.local.get(LINK_RULES_KEY).then((stored) => {
      if (alive) setRules(parseRules(stored[LINK_RULES_KEY]))
    })
    const onChanged = (
      changes: Record<string, chrome.storage.StorageChange>,
      area: string,
    ) => {
      if (area === 'local' && changes[LINK_RULES_KEY]) {
        setRules(parseRules(changes[LINK_RULES_KEY].newValue))
      }
    }
    chrome.storage.onChanged.addListener(onChanged)
    return () => {
      alive = false
      chrome.storage.onChanged.removeListener(onChanged)
    }
  }, [])
  const save = (next: LinkRule[]) =>
    void chrome.storage.local.set({ [LINK_RULES_KEY]: next })
  return [rules, save]
}

/**
 * Air Traffic Control: links from other apps whose site has a rule open in
 * that rule's space; every other link opens in a quick-link window.
 */
export function LinkRulesSettings() {
  return isGoatBrowser() ? <LinkRulesSection /> : null
}

function LinkRulesSection() {
  const { state } = useSpacesStore()
  const [rules, saveRules] = useLinkRules()
  const [host, setHost] = useState('')
  const [spaceId, setSpaceId] = useState('')
  const spaces = state?.spaces ?? []
  const chosenSpace = spaceId || spaces[0]?.id || ''
  const normalized = normalizeHost(host)
  const duplicate = rules.some((rule) => rule.host === normalized)
  const problem = !host.trim()
    ? null
    : !normalized?.includes('.')
      ? 'Type a site, such as github.com.'
      : duplicate
        ? 'This site already has a rule.'
        : null

  const add = () => {
    if (!normalized || problem || !chosenSpace) return
    saveRules([
      ...rules,
      { id: crypto.randomUUID(), host: normalized, spaceId: chosenSpace },
    ])
    setHost('')
  }

  return (
    <SettingsSection title="Links from other apps">
      <SettingRow
        id={RULES_ID}
        title="Open sites in a space"
        description="A link from another app opens in a small window, unless its site has a rule here; then it opens as a tab in that space."
      >
        {rules.length > 0 ? (
          <ul aria-label="Link rules" className="flex max-w-[640px] flex-col">
            {rules.map((rule) => {
              const space = spaces.find((s) => s.id === rule.spaceId)
              return (
                <li
                  key={rule.id}
                  className="flex h-9 items-center gap-3 text-[13px]"
                >
                  <span className="min-w-0 flex-1 truncate text-foreground">
                    {displayHost(rule.host)}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {space ? `opens in ${space.name}` : 'space deleted'}
                  </span>
                  <Button
                    variant="ghost"
                    aria-label={`Remove the rule for ${rule.host}`}
                    onClick={() =>
                      saveRules(rules.filter((r) => r.id !== rule.id))
                    }
                  >
                    <X aria-hidden className="size-3.5" />
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : null}
        <form
          className="flex max-w-[640px] flex-wrap items-start gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            add()
          }}
        >
          <div className="flex min-w-[200px] flex-1 flex-col gap-1">
            <label
              htmlFor="link-rule-host"
              className="text-[12px] text-muted-foreground"
            >
              Site
            </label>
            <Input
              id="link-rule-host"
              value={host}
              placeholder="github.com"
              onChange={setHost}
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? 'link-rule-problem' : undefined}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label
              htmlFor="link-rule-space"
              className="text-[12px] text-muted-foreground"
            >
              Space
            </label>
            <select
              id="link-rule-space"
              value={chosenSpace}
              onChange={(event) => setSpaceId(event.target.value)}
              className="h-9 cursor-pointer rounded-md border border-border bg-card px-2 text-[13px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {spaces.map((space) => (
                <option key={space.id} value={space.id}>
                  {space.name}
                </option>
              ))}
            </select>
          </div>
          <Button
            type="submit"
            variant="secondary"
            className="mt-5"
            disabled={!normalized || !!problem || !chosenSpace}
          >
            Add rule
          </Button>
          {problem ? (
            <p
              id="link-rule-problem"
              className="w-full text-[13px] text-red-ink leading-5"
            >
              {problem}
            </p>
          ) : null}
        </form>
      </SettingRow>
    </SettingsSection>
  )
}
