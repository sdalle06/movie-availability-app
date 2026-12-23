import { Injectable, computed, signal } from '@angular/core';

/** localStorage key. Kept unchanged so existing users keep their selection. */
export const STORAGE_KEY = 'selectedPlatforms';

/**
 * Popular streaming services, in display order. Used both as the first-run
 * default selection and as the "popular" subset shown in the selector.
 */
export const DEFAULT_PLATFORM_IDS: readonly number[] = [
  8,    // Netflix
  119,  // Amazon Prime Video
  337,  // Disney+
  350,  // Apple TV+
  283,  // Crunchyroll
  1899, // Max
];

/**
 * Single source of truth for the user's selected streaming platforms,
 * persisted to localStorage (same pattern as WatchlistService).
 */
@Injectable({ providedIn: 'root' })
export class PlatformPreferencesService {
  private readonly _selected = signal<number[]>(this.load());

  /** Reactive list of selected provider IDs. A new array on every change. */
  readonly selected = this._selected.asReadonly();
  readonly count = computed(() => this._selected().length);

  private load(): number[] {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // First run: start with the popular providers selected.
      return this.writeDefaults();
    }
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return this.writeDefaults();
      }
      return parsed.filter((id): id is number => typeof id === 'number' && Number.isFinite(id));
    } catch {
      return this.writeDefaults();
    }
  }

  private writeDefaults(): number[] {
    const defaults = [...DEFAULT_PLATFORM_IDS];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
    return defaults;
  }

  private persist(ids: number[]): void {
    this._selected.set(ids);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  }

  isSelected(id: number): boolean {
    return this._selected().includes(id);
  }

  /** Replaces the whole selection (duplicates removed, order preserved). */
  set(ids: number[]): void {
    this.persist(Array.from(new Set(ids)));
  }

  toggle(id: number): void {
    const current = this._selected();
    this.persist(current.includes(id) ? current.filter(p => p !== id) : [...current, id]);
  }

  clear(): void {
    this.persist([]);
  }
}
