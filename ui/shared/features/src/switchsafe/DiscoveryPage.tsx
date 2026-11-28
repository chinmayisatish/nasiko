import { Link } from '@tanstack/react-router'
import { Bookmark, Check, Compass, Cpu, Layers, RotateCcw, Sparkles, Terminal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { cn } from '@nasiko/ui/lib/utils'
import { Button } from '@nasiko/ui/primitives/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@nasiko/ui/primitives/select'
import { useSwitchSafeCatalog } from './api'
import { Panel, ProvenanceBadge, SwitchSafeShell } from './SwitchSafeShell'
import type { CatalogKind } from './types'

export function SwitchSafeDiscoveryPage() {
  const { data: catalog = [], isLoading } = useSwitchSafeCatalog()
  const [kind, setKind] = useState<CatalogKind>('model')
  const [search, setSearch] = useState('')
  const [providerFilter, setProviderFilter] = useState('all')
  const [languageFilter, setLanguageFilter] = useState('all')
  const [selectedIds, setSelectedIds] = useState<string[]>(['claude-opus-4-6', 'claude-3-5-sonnet'])
  const [bookmarked, setBookmarked] = useState<string[]>([])

  const providers = useMemo(
    () => Array.from(new Set(catalog.map((c) => c.provider))).sort(),
    [catalog],
  )
  const languages = useMemo(
    () => Array.from(new Set(catalog.flatMap((c) => c.supported_languages))).sort(),
    [catalog],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return catalog.filter((item) => {
      if (item.kind !== kind) return false
      if (providerFilter !== 'all' && item.provider !== providerFilter) return false
      if (languageFilter !== 'all' && !item.supported_languages.includes(languageFilter)) return false
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.provider.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [catalog, kind, providerFilter, languageFilter, search])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 5 ? [...prev, id] : prev,
    )
  }

  const toggleBookmark = (id: string) => {
    setBookmarked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  return (
    <SwitchSafeShell
      title="AI Discovery"
      subtitle="Explore verified AI models, coding agents, and platforms with transparent pricing and compatibility."
      provenance="catalog"
      searchQuery={search}
      onSearchChange={setSearch}
      actions={
        <Link
          to="/switchsafe/compare"
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-r from-red-600 to-rose-700 px-3.5 text-xs font-semibold text-white shadow-sm shadow-red-950/50 transition hover:brightness-110"
        >
          Compare Selected ({selectedIds.length})
        </Link>
      }
    >
      {/* Category Tabs + Filters */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-white/10 bg-[#121218] p-1">
          {(
            [
              { id: 'model', label: 'AI Models', icon: Cpu },
              { id: 'agent', label: 'Coding Agents', icon: Terminal },
              { id: 'platform', label: 'Platforms', icon: Layers },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            return (
              <Button
                key={tab.id}
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setKind(tab.id)}
                className={cn(
                  'h-8 gap-1.5 rounded-lg px-3 text-xs font-medium',
                  kind === tab.id
                    ? 'bg-red-600 text-white hover:bg-red-600 hover:text-white'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </Button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={providerFilter} onValueChange={setProviderFilter}>
            <SelectTrigger
              aria-label="Filter by provider"
              className="h-8 w-36 rounded-lg border-white/10 bg-[#14141b] text-xs text-zinc-200"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Providers</SelectItem>
              {providers.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={languageFilter} onValueChange={setLanguageFilter}>
            <SelectTrigger
              aria-label="Filter by language"
              className="h-8 w-36 rounded-lg border-white/10 bg-[#14141b] text-xs text-zinc-200"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Languages</SelectItem>
              {languages.map((l) => (
                <SelectItem key={l} value={l}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setProviderFilter('all')
              setLanguageFilter('all')
              setSearch('')
            }}
            className="h-8 gap-1 rounded-lg border-white/10 bg-white/5 px-2.5 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </Button>
        </div>
      </div>

      {/* Main Layout: Cards + Quick Insights */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          {isLoading ? (
            <Panel className="py-12 text-center text-sm text-zinc-400">
              Loading verified catalog…
            </Panel>
          ) : filtered.length === 0 ? (
            <Panel className="py-12 text-center text-sm text-zinc-400">
              No entries match your filters.
            </Panel>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((item) => {
                const isSelected = selectedIds.includes(item.id)
                const isSaved = bookmarked.includes(item.id)
                return (
                  <Panel
                    key={item.id}
                    className={cn(
                      'flex flex-col justify-between gap-3 transition hover:border-red-500/40',
                      isSelected && 'border-red-500/60 bg-red-950/15',
                    )}
                  >
                    <div>
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-medium tracking-wider text-red-400 uppercase">
                            {item.provider} · {item.version}
                          </span>
                          <h3 className="text-sm font-semibold text-white">{item.name}</h3>
                        </div>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => toggleBookmark(item.id)}
                          aria-label={`Bookmark ${item.name}`}
                          className={cn(
                            'h-7 w-7 rounded-md',
                            isSaved ? 'text-red-400' : 'text-zinc-500 hover:text-zinc-200',
                          )}
                        >
                          <Bookmark className="h-4 w-4" />
                        </Button>
                      </div>

                      <p className="mb-3 text-xs leading-relaxed text-zinc-400">
                        {item.description}
                      </p>

                      <div className="mb-3 flex flex-wrap gap-1">
                        {item.capabilities.map((cap) => (
                          <span
                            key={cap}
                            className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-300"
                          >
                            {cap}
                          </span>
                        ))}
                      </div>

                      <div className="text-[11px] text-zinc-500">
                        Compatible: {item.compatible_agents.slice(0, 3).join(', ')}
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-3">
                      <div className="mb-2.5 flex items-center justify-between text-xs tabular-nums">
                        <span className="text-zinc-400">
                          {item.input_price_per_1m !== null
                            ? `$${item.input_price_per_1m}/1M in · $${item.output_price_per_1m}/1M out`
                            : item.context_window
                              ? `${(item.context_window / 1000).toFixed(0)}k context`
                              : 'Environment'}
                        </span>
                        {item.quality_score !== null ? (
                          <span className="font-semibold text-emerald-400">
                            {item.quality_score.toFixed(1)}%
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <ProvenanceBadge provenance={item.provenance} />
                        {item.kind === 'model' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => toggleSelect(item.id)}
                            className={cn(
                              'h-7 gap-1 rounded-md px-2.5 text-xs font-medium',
                              isSelected
                                ? 'border-red-500 bg-red-600 text-white hover:bg-red-600 hover:text-white'
                                : 'border-white/15 bg-white/5 text-zinc-300 hover:border-red-500/40 hover:bg-white/10',
                            )}
                          >
                            {isSelected ? <Check className="h-3 w-3" /> : null}
                            {isSelected ? 'Selected' : 'Compare'}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </Panel>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Insights Sidebar */}
        <div className="space-y-4">
          <Panel>
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-red-400" />
              <h2 className="text-sm font-semibold text-white">Quick Insights</h2>
            </div>
            <div className="space-y-3 text-xs">
              <div className="rounded-lg border border-white/5 bg-black/30 p-3">
                <div className="text-zinc-400">Best for Complex Coding</div>
                <div className="mt-0.5 font-semibold text-white">Claude Opus 4.6</div>
                <div className="text-[11px] text-emerald-400">96.2% catalog score</div>
              </div>
              <div className="rounded-lg border border-white/5 bg-black/30 p-3">
                <div className="text-zinc-400">Most Cost-Efficient</div>
                <div className="mt-0.5 font-semibold text-white">Gemini 2.5 Flash</div>
                <div className="text-[11px] text-emerald-400">$0.30 / 1M input tokens</div>
              </div>
              <div className="rounded-lg border border-white/5 bg-black/30 p-3">
                <div className="text-zinc-400">Best Balanced Choice</div>
                <div className="mt-0.5 font-semibold text-white">Claude 3.5 Sonnet</div>
                <div className="text-[11px] text-amber-300">High quality · 40% lower cost</div>
              </div>
            </div>
          </Panel>

          <Panel className="border-red-500/25 bg-gradient-to-b from-red-950/20 to-[#0e0e13]">
            <div className="mb-2 flex items-center gap-2">
              <Compass className="h-4 w-4 text-red-400" />
              <h2 className="text-sm font-semibold text-white">Need a Recommendation?</h2>
            </div>
            <p className="text-xs text-zinc-400">
              Describe your language, task type, and budget in the AI Model Finder for an
              evidence-backed ranking.
            </p>
            <Link
              to="/switchsafe/compare"
              className="mt-3 inline-flex w-full items-center justify-center rounded-lg border border-red-500/40 bg-red-600/20 py-2 text-xs font-medium text-red-200 transition hover:bg-red-600/30"
            >
              Open AI Model Finder
            </Link>
          </Panel>
        </div>
      </div>
    </SwitchSafeShell>
  )
}
