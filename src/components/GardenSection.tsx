import { useMemo, useState } from 'react';
import { Heart, Search, Shuffle, X } from 'lucide-react';
import {
  FLOWER_CATEGORIES,
  FLOWERS,
  type FlowerCategory,
  type FlowerSpec,
} from '../data/flowers';
import { FlowerSwatch } from './FlowerSwatch';

const INITIAL_BATCH = 24;
const LOAD_STEP = 24;

interface GardenSectionProps {
  selectedId: string;
  favoriteIds: string[];
  onSelect: (flower: FlowerSpec) => void;
  onToggleFavorite: (id: string) => void;
  onShuffle: () => void;
}

export function GardenSection({
  selectedId,
  favoriteIds,
  onSelect,
  onToggleFavorite,
  onShuffle,
}: GardenSectionProps) {
  const [category, setCategory] = useState<FlowerCategory>('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);

  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const filteredFlowers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return FLOWERS.filter((flower) => {
      if (category === 'favorites' && !favoriteSet.has(flower.id)) {
        return false;
      }
      if (
        category !== 'all' &&
        category !== 'favorites' &&
        flower.category !== category
      ) {
        return false;
      }
      if (!normalized) return true;
      return (
        flower.name.toLowerCase().includes(normalized) ||
        flower.familyLabel.toLowerCase().includes(normalized) ||
        flower.palette.label.toLowerCase().includes(normalized)
      );
    });
  }, [category, favoriteSet, query]);

  const displayedFlowers = useMemo(
    () => filteredFlowers.slice(0, visibleCount),
    [filteredFlowers, visibleCount],
  );

  const remaining = Math.max(0, filteredFlowers.length - displayedFlowers.length);

  return (
    <section
      id="garden"
      className="w-full max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24 border-t border-dark-outline-variant/60"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <p className="font-mono text-[12px] leading-4 text-dark-on-surface-variant mb-2">
            Botanical Archive · {FLOWERS.length} 3D Specimens
          </p>
          <h2 className="font-display text-[30px] leading-[36px] sm:text-[40px] sm:leading-[46px] tracking-[-0.3px] font-medium text-dark-on-surface text-balance">
            Explore the full 3D flower garden
          </h2>
          <p className="font-body text-[15px] leading-[24px] text-dark-on-surface-variant mt-3">
            Select any bloom below to flip it directly onto the live 3D stage. Every flower pairs one of 12 sculpted petal silhouettes with 26 nocturnal color palettes in solo or twin poise.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onShuffle}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant font-label text-[13px] font-medium text-dark-on-surface hover:border-dark-outline transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
          >
            <Shuffle className="w-4 h-4 text-dark-tertiary" aria-hidden="true" />
            Random Bloom
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
          role="tablist"
          aria-label="Filter garden by flower family"
        >
          {FLOWER_CATEGORIES.map((cat) => {
            const active = category === cat.key;
            const label =
              cat.key === 'favorites' && favoriteIds.length > 0
                ? `${cat.label} (${favoriteIds.length})`
                : cat.label;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCategory(cat.key);
                  setVisibleCount(INITIAL_BATCH);
                }}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg font-label text-[12px] leading-4 font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary ${
                  active
                    ? 'bg-dark-tertiary-container text-dark-on-tertiary-container border border-dark-tertiary'
                    : 'bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant hover:text-dark-on-surface'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="relative flex items-center w-full md:w-[300px] shrink-0">
          <Search
            className="w-4 h-4 text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(INITIAL_BATCH);
            }}
            placeholder="Search name or color..."
            aria-label="Search garden flowers"
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant font-body text-[14px] text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-dark-tertiary"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setVisibleCount(INITIAL_BATCH);
              }}
              aria-label="Clear garden search"
              className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-lg text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {filteredFlowers.length === 0 ? (
        <div className="py-16 px-6 rounded-xl border border-dark-outline-variant/60 bg-dark-surface-container-low flex flex-col items-center justify-center text-center gap-2">
          <p className="font-headline text-[20px] text-dark-on-surface">
            {category === 'favorites' ? 'No saved blooms yet' : 'No matching blooms'}
          </p>
          <p className="font-body text-[14px] text-dark-on-surface-variant max-w-sm">
            {category === 'favorites'
              ? 'Save any flower by tapping its heart icon and it will appear here.'
              : 'Try searching for lotus, sakura, sapphire, rose, or peach.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
              setVisibleCount(INITIAL_BATCH);
            }}
            className="mt-3 min-h-[44px] px-5 py-2 rounded-lg bg-dark-surface-container border border-dark-outline-variant font-label text-[13px] font-medium text-dark-on-surface hover:border-dark-outline cursor-pointer"
          >
            Show all {FLOWERS.length} flowers
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {displayedFlowers.map((flower) => {
              const isSelected = flower.id === selectedId;
              const isFav = favoriteSet.has(flower.id);
              return (
                <article
                  key={flower.id}
                  className={`group relative rounded-xl border transition-colors duration-150 ${
                    isSelected
                      ? 'bg-dark-surface-container-high border-dark-tertiary'
                      : 'bg-dark-surface-container-low border-dark-outline-variant/75 hover:border-dark-outline'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(flower)}
                    aria-pressed={isSelected}
                    aria-label={`Load ${flower.name} on the 3D stage`}
                    className="w-full p-2.5 flex flex-col text-left gap-2 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
                  >
                    <FlowerSwatch flower={flower} />
                    <div className="px-0.5 min-w-0">
                      <h3 className="font-label text-[13px] leading-[17px] font-medium text-dark-on-surface truncate">
                        {flower.name}
                      </h3>
                      <p className="font-mono text-[11px] leading-4 text-dark-on-surface-variant tabular-nums truncate">
                        {flower.familyLabel} · {flower.hasTwin ? 'Twin' : 'Solo'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(flower.id);
                    }}
                    aria-label={
                      isFav
                        ? `Remove ${flower.name} from saved`
                        : `Save ${flower.name}`
                    }
                    aria-pressed={isFav}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-dark-surface-container-lowest/85 flex items-center justify-center text-dark-on-surface-variant hover:text-dark-tertiary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        isFav ? 'fill-dark-tertiary text-dark-tertiary' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </article>
              );
            })}
          </div>

          {remaining > 0 && (
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + LOAD_STEP)}
                className="min-h-[44px] px-6 py-2.5 rounded-lg bg-dark-surface-container-low border border-dark-outline-variant font-label text-[13px] font-medium text-dark-on-surface hover:border-dark-outline transition-colors cursor-pointer whitespace-nowrap"
              >
                Show 24 more blooms ({remaining} left)
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredFlowers.length)}
                className="min-h-[44px] px-5 py-2.5 rounded-lg text-dark-on-surface-variant hover:text-dark-on-surface font-label text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                View all {filteredFlowers.length}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
