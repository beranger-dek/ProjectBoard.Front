import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { BoardService } from '../../../core/services/board.service';
import { BoardSummary } from '../../../core/models/board.model';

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

  constructor(
    private board: BoardService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.refresh();
    this.updateActiveFromUrl();

    this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(async () => {
      this.updateActiveFromUrl();
      await this.refresh(); // picks up newly created/deleted boards after navigating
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