import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { ConfirmPopupModule } from '@openng/optimus-ui/confirmpopup';
import { MessageService } from '@openng/optimus-ui/api';
import { ConfirmationService } from '@openng/optimus-ui/api';
import { Board } from '../../../core/models/board.model';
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
  boards: Board[] = [];
  showCreateInput = false;
  newBoardName = '';

  editingBoardId: string | null = null;
  editingBoardName = '';

  constructor(
    private board: BoardService,
    private auth: AuthService,
    private router: Router,
    private confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {}

  private get userEmail(): string {
    return this.auth.currentUser()?.email ?? 'anonymous';
  }

  ngOnInit() {
    this.refresh();
  }

  private refresh() {
    this.boards = this.board.loadAll(this.userEmail);
  }

  openBoard(b: Board) {
    this.router.navigate(['/boards', b.id]);
  }

  toggleCreate() {
    this.showCreateInput = !this.showCreateInput;
    this.newBoardName = '';
  }

  createBoard() {
    const name = this.newBoardName.trim();
    if (!name) return;
    const created = this.board.createBoard(this.userEmail, name);
    this.newBoardName = '';
    this.showCreateInput = false;
    this.messageService.add({
      severity: 'success',
      summary: 'Board created',
      detail: `"${name}" is ready`,
      life: 2000,
    });

    this.router.navigate(['/boards', created.id]);
  }

  deleteBoard(b: Board, event: Event) {
    event.stopPropagation();

    this.confirmationService.confirm({
      target: event.target as EventTarget,
      message: `Delete board "${b.name}"? This can't be undone.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-sm',
      accept: () => {
        this.board.deleteBoard(this.userEmail, b.id);
        this.refresh();
        this.messageService.add({
          severity: 'warn',
          summary: 'Board deleted',
          detail: `"${b.name}" was removed`,
          life: 2000,
        });
      },
    });
  }

  startRename(b: Board, event: Event) {
    event.stopPropagation();
    this.editingBoardId = b.id;
    this.editingBoardName = b.name;
  }

  confirmRename(b: Board, event: Event) {
    event.stopPropagation();
    const name = this.editingBoardName.trim();
    if (name) {
      this.board.renameBoard(this.userEmail, b.id, name);
      b.name = name; // reflect immediately without a full reload
    }
    this.editingBoardId = null;
  }

  cancelRename(event: Event) {
    event.stopPropagation();
    this.editingBoardId = null;
  }

  cardCount(b: Board): number {
    return b.columns.reduce((sum, c) => sum + c.cards.length, 0);
  }
}