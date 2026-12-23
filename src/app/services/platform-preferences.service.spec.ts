import { TestBed } from '@angular/core/testing';

import {
  DEFAULT_PLATFORM_IDS,
  PlatformPreferencesService,
  STORAGE_KEY
} from './platform-preferences.service';

/** Creates the service after localStorage has been seeded, so load() sees it. */
function createService(): PlatformPreferencesService {
  TestBed.configureTestingModule({});
  return TestBed.inject(PlatformPreferencesService);
}

describe('PlatformPreferencesService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('selects and saves the default platforms on first run', () => {
    const service = createService();
    expect(service.selected()).toEqual([...DEFAULT_PLATFORM_IDS]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual([...DEFAULT_PLATFORM_IDS]);
  });

  it('defaults include Crunchyroll and exclude Paramount+', () => {
    expect(DEFAULT_PLATFORM_IDS).toContain(283);
    expect(DEFAULT_PLATFORM_IDS).not.toContain(531);
  });

  it('loads an existing selection from localStorage', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([8, 337]));
    expect(createService().selected()).toEqual([8, 337]);
  });

  it('keeps an explicitly empty selection instead of re-applying defaults', () => {
    localStorage.setItem(STORAGE_KEY, '[]');
    expect(createService().selected()).toEqual([]);
  });

  it('recovers from corrupt JSON by restoring defaults', () => {
    localStorage.setItem(STORAGE_KEY, 'broken');
    const service = createService();
    expect(service.selected()).toEqual([...DEFAULT_PLATFORM_IDS]);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual([...DEFAULT_PLATFORM_IDS]);
  });

  it('drops non-numeric entries', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([8, 'x', null, 337]));
    expect(createService().selected()).toEqual([8, 337]);
  });

  it('toggle adds then removes and persists each change', () => {
    localStorage.setItem(STORAGE_KEY, '[]');
    const service = createService();

    service.toggle(8);
    expect(service.selected()).toEqual([8]);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[8]');

    service.toggle(8);
    expect(service.selected()).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[]');
  });

  it('set de-duplicates and persists', () => {
    const service = createService();
    service.set([8, 8, 337]);
    expect(service.selected()).toEqual([8, 337]);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[8,337]');
  });

  it('clear empties and persists', () => {
    const service = createService();
    service.clear();
    expect(service.count()).toBe(0);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('[]');
  });
});
