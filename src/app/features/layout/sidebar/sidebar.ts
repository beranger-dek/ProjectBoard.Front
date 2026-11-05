import { Component, OnInit, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { BoardService } from '../../../core/services/board.service';
import { BoardSummary } from '../../../core/models/board.model';
import { UiService } from '../../../core/services/ui.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar implements OnInit {
  boards: BoardSummary[] = [];
  activeBoardId: string | null = null;

  private destroyRef = inject(DestroyRef);

  constructor(
    private board: BoardService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    public ui: UiService
  ) {}

  async ngOnInit() {
    await this.refresh();
    this.updateActiveFromUrl();

    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(async () => {
        this.updateActiveFromUrl();
        await this.refresh();
        this.ui.closeSidebar();
      });
  }

  private async refresh() {
    this.boards = await this.board.loadAll();
    this.cdr.markForCheck();
  }

  private updateActiveFromUrl() {
    const match = this.router.url.match(/\/boards\/([a-f0-9-]+)/i);
    this.activeBoardId = match ? match[1] : null;
    this.cdr.markForCheck();
  }
}