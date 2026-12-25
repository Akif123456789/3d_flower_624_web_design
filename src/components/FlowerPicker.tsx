import { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Search, Shuffle, X } from 'lucide-react';
import {
  FLOWER_CATEGORIES,
  FLOWERS,
  type FlowerCategory,
  type FlowerSpec,
} from '../data/flowers';
import { FlowerSwatch } from './FlowerSwatch';

const PAGE_BATCH = 60;

interface FlowerPickerProps {
  open: boolean;
  selectedId: string;
  favoriteIds: string[];
  onClose: () => void;
  onSelect: (flower: FlowerSpec) => void;
  onToggleFavorite: (id: string) => void;
  onShuffle: () => void;
}

export function FlowerPicker({
  open,
  selectedId,
  favoriteIds,
  onClose,
  onSelect,
  onToggleFavorite,
  onShuffle,
}: FlowerPickerProps) {
  const [category, setCategory] = useState<FlowerCategory>('all');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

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

  const hasMore = visibleCount < filteredFlowers.length;

  useEffect(() => {
    if (!open || !hasMore || !loadMoreRef.current) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(filteredFlowers.length, prev + PAGE_BATCH));
        }
      },
      { root: scrollContainerRef.current, rootMargin: '240px' },
    );
    observer.observe(loadMoreRef.current);

    return () => observer.disconnect();
  }, [open, hasMore, filteredFlowers.length, displayedFlowers.length]);

  const resetPaging = () => {
    setVisibleCount(PAGE_BATCH);
    scrollContainerRef.current?.scrollTo({ top: 0 });
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-label="Choose a stardust flower"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="anim-sheet-up w-full max-w-2xl h-[86dvh] sm:h-[82dvh] bg-dark-surface-container-low border-t sm:border border-dark-outline-variant rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden"
      >
        <div className="pt-2.5 pb-1 sm:hidden flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-dark-outline-variant" aria-hidden="true" />
        </div>

        <div className="px-4 sm:px-5 pt-2 pb-3 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-headline text-[20px] leading-[26px] font-medium text-dark-on-surface whitespace-nowrap">
              Flower Garden
            </h2>
            <p className="font-mono text-[12px] leading-4 text-dark-on-surface-variant tabular-nums">
              {filteredFlowers.length} of {FLOWERS.length} blooms
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onShuffle}
              aria-label="Pick a random flower"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
            >
              <Shuffle className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close flower garden"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface hover:border-dark-outline transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
            >
              <X className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 pb-3 flex flex-col gap-3 shrink-0 border-b border-dark-outline-variant/60">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-dark-on-surface-variant absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPaging();
              }}
              placeholder="Search lotus, rose, sapphire, peach..."
              aria-label="Search flowers"
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-dark-surface-container-lowest border border-dark-outline-variant font-body text-[14px] text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-dark-tertiary"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  resetPaging();
                }}
                aria-label="Clear search"
                className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-full text-dark-on-surface-variant hover:text-dark-on-surface cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
            role="tablist"
            aria-label="Flower families"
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
                    resetPaging();
                  }}
                  className={`min-h-[40px] px-3.5 py-2 rounded-full font-label text-[12px] leading-4 font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary ${
                    active
                      ? 'bg-dark-tertiary-container text-dark-on-tertiary-container border border-dark-tertiary'
                      : 'bg-dark-surface-container text-dark-on-surface-variant border border-dark-outline-variant hover:text-dark-on-surface'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-4 sm:px-5 py-4"
        >
          {filteredFlowers.length === 0 ? (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center gap-2 px-4">
              <p className="font-headline text-[18px] text-dark-on-surface">
                {category === 'favorites'
                  ? 'No saved blooms yet'
                  : 'No matching flowers'}
              </p>
              <p className="font-body text-[14px] text-dark-on-surface-variant max-w-[260px]">
                {category === 'favorites'
                  ? 'Tap the heart on any flower to keep your favorites right here.'
                  : 'Try another color or flower name, or clear your search.'}
              </p>
              {(query || category === 'favorites') && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    resetPaging();
                  }}
                  className="mt-2 min-h-[44px] px-4 py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant font-label text-[13px] font-medium text-dark-on-surface hover:border-dark-outline cursor-pointer"
                >
                  Show all {FLOWERS.length} flowers
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 pb-4">
                {displayedFlowers.map((flower) => {
                  const isSelected = flower.id === selectedId;
                  const isFav = favoriteSet.has(flower.id);
                  return (
                    <div
                      key={flower.id}
                      className={`relative rounded-xl border transition-colors duration-150 ${
                        isSelected
                          ? 'bg-dark-surface-container-high border-dark-tertiary'
                          : 'bg-dark-surface-container border-dark-outline-variant/80 hover:border-dark-outline'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelect(flower)}
                        aria-pressed={isSelected}
                        aria-label={`Select ${flower.name}`}
                        className="w-full p-2 flex flex-col items-center text-center gap-1.5 cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
                      >
                        <FlowerSwatch flower={flower} />
                        <span className="font-label text-[11px] leading-[14px] font-medium text-dark-on-surface line-clamp-2 min-h-[28px] flex items-center justify-center">
                          {flower.name}
                        </span>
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
                        className="absolute top-1 right-1 w-8 h-8 rounded-full bg-dark-surface-container-lowest/80 flex items-center justify-center text-dark-on-surface-variant hover:text-dark-tertiary transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-tertiary"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            isFav ? 'fill-dark-tertiary text-dark-tertiary' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              {hasMore && (
                <div ref={loadMoreRef} className="py-4 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) =>
                        Math.min(filteredFlowers.length, prev + PAGE_BATCH),
                      )
                    }
                    className="min-h-[44px] px-5 py-2 rounded-full bg-dark-surface-container border border-dark-outline-variant font-label text-[12px] font-medium text-dark-on-surface hover:border-dark-outline cursor-pointer"
                  >
                    Load more ({filteredFlowers.length - displayedFlowers.length} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
