import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { MovieService } from '../../services/movie.service';
import { DEFAULT_PLATFORM_IDS, PlatformPreferencesService } from '../../services/platform-preferences.service';
import { WatchProvider } from '../../models/tmdb.models';

@Component({
  selector: 'app-platform-selector',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatIconModule,
    MatButtonModule
  ],
  templateUrl: './platform-selector.component.html',
  styleUrls: ['./platform-selector.component.scss']
})
export class PlatformSelectorComponent implements OnInit {
  providers: WatchProvider[] = [];
  allProviders: WatchProvider[] = [];
  popularProviders: WatchProvider[] = [];
  showAllProviders: boolean = false;
  loading = false;
  error = '';

  private destroyRef = inject(DestroyRef);
  private movieService = inject(MovieService);
  private platformPrefs = inject(PlatformPreferencesService);

  /** Popular streaming services (in order of popularity). */
  readonly popularProviderIds: readonly number[] = DEFAULT_PLATFORM_IDS;

  /** Current selection, read from the persisted preferences. */
  get selectedPlatforms(): number[] {
    return this.platformPrefs.selected();
  }

  ngOnInit(): void {
    this.loadProviders();
  }

  loadProviders(): void {
    this.loading = true;
    this.error = '';

    forkJoin({
      global: this.movieService.getWatchProvidersByRegion(),
      france: this.movieService.getWatchProvidersByRegion('FR')
    }).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: ({ global, france }) => {
        // Get only providers available in France
        this.allProviders = france.results
          ? [...france.results].sort((a, b) => a.provider_name.localeCompare(b.provider_name))
          : [];

        // If Amazon Prime Video (ID: 119) doesn't exist in France providers, add it
        const hasPrimeVideo119 = this.allProviders.some(p => p.provider_id === 119);
        if (!hasPrimeVideo119) {
          const globalPrimeVideo = global.results?.find(p => p.provider_id === 119);
          if (globalPrimeVideo) {
            this.allProviders.push(globalPrimeVideo);
          } else {
            this.allProviders.push({
              provider_id: 119,
              provider_name: 'Amazon Prime Video',
              logo_path: '/68MNrwlkpF7WnmNPXLah69CR5cb.jpg'
            });
          }
        }

        // Get popular providers based on our predefined list
        this.popularProviders = this.allProviders
          .filter(provider => this.popularProviderIds.includes(provider.provider_id))
          .sort((a, b) =>
            this.popularProviderIds.indexOf(a.provider_id) - this.popularProviderIds.indexOf(b.provider_id)
          );

        this.providers = this.showAllProviders ? this.allProviders : this.popularProviders;

        // Drop any saved IDs that are no longer offered in France.
        const validIds = new Set(this.allProviders.map(p => p.provider_id));
        const cleaned = this.selectedPlatforms.filter(id => validIds.has(id));
        if (cleaned.length !== this.selectedPlatforms.length) {
          this.platformPrefs.set(cleaned);
        }

        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading providers:', err);
        this.error = 'Failed to load streaming platforms';
        this.loading = false;
      }
    });
  }

  togglePlatform(providerId: number): void {
    this.platformPrefs.toggle(providerId);
  }

  isPlatformSelected(providerId: number): boolean {
    return this.platformPrefs.isSelected(providerId);
  }

  get visibleSelectedCount(): number {
    const visibleIds = new Set(this.providers.map(p => p.provider_id));
    return this.selectedPlatforms.filter(id => visibleIds.has(id)).length;
  }

  clearAll(): void {
    this.platformPrefs.clear();
  }

  toggleShowAllProviders(): void {
    this.showAllProviders = !this.showAllProviders;
    this.providers = this.showAllProviders ? this.allProviders : this.popularProviders;
  }
}
