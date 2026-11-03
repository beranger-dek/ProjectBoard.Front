import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { ConfirmPopupModule } from '@openng/optimus-ui/confirmpopup';
import { ConfirmationService, MessageService } from '@openng/optimus-ui/api';
import { BoardSummary } from '../../../core/models/board.model';
import { BoardService } from '../../../core/services/board.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-board-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, ConfirmPopupModule],
  providers: [ConfirmationService],
  templateUrl: './board-list.html',
  styleUrl: './board-list.css',
})
export class BoardList implements OnInit {
  boards: BoardSummary[] = [];
  showCreateInput = false;
  newBoardName = '';

  editingBoardId: string | null = null;
  editingBoardName = '';

  constructor(
    private board: BoardService,
    private auth: AuthService,
    private router: Router,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.refresh();
  }

  private async refresh() {
    this.boards = await this.board.loadAll();
    this.cdr.markForCheck();
  }

  openBoard(b: BoardSummary) {
    this.router.navigate(['/boards', b.id]);
  }

  toggleCreate() {
    this.showCreateInput = !this.showCreateInput;
    this.newBoardName = '';
    this.cdr.markForCheck();
  }

  async createBoard() {
    const name = this.newBoardName.trim();
    if (!name) return;

    try {
      const created = await this.board.createBoard(name);
      this.newBoardName = '';
      this.showCreateInput = false;
      this.cdr.markForCheck();
      this.messageService.add({
        severity: 'success',
        summary: 'Board created',
        detail: `"${name}" is ready`,
        life: 2000,
      });
      this.router.navigate(['/boards', created.id]);
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to create board', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  deleteBoard(b: BoardSummary, event: Event) {
    event.stopPropagation();

    this.confirmationService.confirm({
      target: event.target as EventTarget,
      message: `Delete board "${b.name}"? This can't be undone.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-sm',
      accept: async () => {
        try {
          await this.board.deleteBoard(b.id);
          await this.refresh(); // refresh() already calls markForCheck() internally
          this.messageService.add({
            severity: 'warn',
            summary: 'Board deleted',
            detail: `"${b.name}" was removed`,
            life: 2000,
          });
        } catch {
          this.messageService.add({ severity: 'error', summary: 'Failed to delete board', life: 2500 });
          this.cdr.markForCheck();
        }
      },
    });
  }

  startRename(b: BoardSummary, event: Event) {
    event.stopPropagation();
    this.editingBoardId = b.id;
    this.editingBoardName = b.name;
    this.cdr.markForCheck();
  }

  async confirmRename(b: BoardSummary, event: Event) {
    event.stopPropagation();
    const name = this.editingBoardName.trim();
    this.editingBoardId = null;
    this.cdr.markForCheck();

    if (!name || name === b.name) return;

    try {
      await this.board.renameBoard(b.id, name);
      b.name = name;
      this.cdr.markForCheck();
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to rename board', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  cancelRename(event: Event) {
    event.stopPropagation();
    this.editingBoardId = null;
    this.cdr.markForCheck();
  }

  cardCount(b: BoardSummary): number {
    return b.cardCount;
  }
}