import { Component, OnInit, HostListener, ElementRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DragDropModule } from '@openng/optimus-ui/dragdrop';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { DrawerModule } from '@openng/optimus-ui/drawer';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { SelectModule } from '@openng/optimus-ui/select';
import { MultiSelectModule } from '@openng/optimus-ui/multiselect';
import { ConfirmPopupModule } from '@openng/optimus-ui/confirmpopup';
import { ConfirmationService, MessageService } from '@openng/optimus-ui/api';
import { TeamMember } from '../../../core/models/team-member.model';
import { CARD_COLOR_PRESETS } from '../../../core/data/card-colors.data';
import { Card, Column, Priority, Comment, ActivityEntry } from '../../../core/models/board.model';
import { BoardService } from '../../../core/services/board.service';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { InviteService } from '../../../core/services/invite.service';

type EditableField = 'title' | 'description' | 'dueDate' | 'priority' | null;

@Component({
  selector: 'app-kanban-board',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterLink, DragDropModule, ButtonModule, InputTextModule,
    DrawerModule, TextareaModule, DatePickerModule, SelectModule, MultiSelectModule,
    ConfirmPopupModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './kanban-board.html',
  styleUrl: './kanban-board.css',
})
export class KanbanBoard implements OnInit {
  readonly MAX_COLUMNS = 4;

  boardId = '';
  boardName = '';

  team: TeamMember[] = [];
  private readonly AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];
  colorPresets = CARD_COLOR_PRESETS;

  priorityOptions = [
    { label: 'Low', value: 'low' },
    { label: 'Medium', value: 'medium' },
    { label: 'High', value: 'high' },
  ];

  priorityFilterOptions = [
    { label: 'All priorities', value: 'all' },
    ...this.priorityOptions,
  ];

  columns: Column[] = [];

  draggedCard: Card | null = null;
  draggedFromColumn: Column | null = null;
  dragOverColumnId: string | null = null;
  dragOverCardId: string | null = null;
  openAssigneePickerCardId: string | null = null;
  assigneePickerPosition = { top: 0, left: 0 };

  editingBoardName = false;
  boardNameDraft = '';

  activityLog: ActivityEntry[] = [];
  showActivityPanel = false;

  detailDrawerVisible = false;
  editingCard: Card | null = null;
  editingField: EditableField = null;

  editingColumnId: string | null = null;
  showAddColumnInput = false;
  newColumnTitle = '';

  searchText = '';
  filterAssigneeIds: string[] = [];
  filterPriority: Priority | 'all' = 'all';

  newCommentText = '';

  constructor(
    private board: BoardService,
    private auth: AuthService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private route: ActivatedRoute,
    private router: Router,
    private elementRef: ElementRef,
    private cdr: ChangeDetectorRef,
    public theme: ThemeService,
    private inviteService: InviteService,
  ) { }

  private get userName(): string {
    return this.auth.currentUser()?.name ?? 'Unknown';
  }

  private colorForEmail(email: string): string {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = email.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % this.AVATAR_COLORS.length;
    return this.AVATAR_COLORS[index];
  }

  private async buildTeam(): Promise<TeamMember[]> {
    const members = await this.board.getBoardMembers(this.boardId);
    return members.map((u) => ({
      id: u.id,
      name: u.name,
      color: this.colorForEmail(u.email),
    }));
  }

  showInviteInput = false;
  inviteEmail = '';

  toggleInviteInput() {
    this.showInviteInput = !this.showInviteInput;
    this.inviteEmail = '';
    this.cdr.markForCheck();
  }

  async sendInvite() {
    const email = this.inviteEmail.trim();
    if (!email) return;

    try {
      await this.inviteService.createInvite(this.boardId, email);
      this.inviteEmail = '';
      this.showInviteInput = false;
      this.cdr.markForCheck();
      this.messageService.add({ severity: 'success', summary: 'Invite sent', detail: `Invited ${email}`, life: 2500 });
    } catch (err: any) {
      const message = err?.error?.message ?? 'Failed to send invite';
      this.messageService.add({ severity: 'error', summary: message, life: 3000 });
      this.cdr.markForCheck();
    }
  }

  private logActivityLocally(message: string) {
    const entry: ActivityEntry = {
      id: crypto.randomUUID(),
      message,
      authorName: this.userName,
      createdAt: Date.now(),
    };
    this.activityLog.unshift(entry);
    this.cdr.markForCheck();
  }

  toggleActivityPanel() {
    this.showActivityPanel = !this.showActivityPanel;
    this.cdr.markForCheck();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.openAssigneePickerCardId === null) return;

    const target = event.target as HTMLElement;
    const clickedInsideWrapper = target.closest('.assignee-wrapper');

    if (!clickedInsideWrapper) {
      this.openAssigneePickerCardId = null;
      this.cdr.markForCheck();
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClickForDetailDrawer(event: MouseEvent) {
    if (!this.detailDrawerVisible) return;

    const target = event.target as HTMLElement;
    const clickedInsideDrawer = target.closest(
      '.detail-drawer, .p-drawer, .p-overlay, .p-select-overlay, .p-select-list, .p-datepicker, .p-datepicker-panel, .p-confirmpopup'
    );
    const clickedOnCard = target.closest('.card');

    if (!clickedInsideDrawer && !clickedOnCard) {
      this.closeDetail();
    }
  }

  get regularColumns(): Column[] {
    return this.columns.filter((c) => !c.isFixed);
  }

  get doneColumn(): Column | undefined {
    return this.columns.find((c) => c.isFixed);
  }

  get canAddColumn(): boolean {
    return this.regularColumns.length < this.MAX_COLUMNS;
  }

  get hasActiveFilters(): boolean {
    return !!this.searchText.trim() || this.filterAssigneeIds.length > 0 || this.filterPriority !== 'all';
  }

  get totalTaskCount(): number {
    return this.columns.reduce((sum, c) => sum + c.cards.length, 0);
  }

  get doneTaskCount(): number {
    return this.doneColumn?.cards.length ?? 0;
  }

  get progressPercent(): number {
    if (this.totalTaskCount === 0) return 0;
    return Math.round((this.doneTaskCount / this.totalTaskCount) * 100);
  }

  async ngOnInit() {
    this.route.paramMap.subscribe(async (params) => {
      const newBoardId = params.get('boardId') ?? '';
      if (!newBoardId) {
        this.router.navigate(['/boards']);
        return;
      }

      this.boardId = newBoardId;
      await this.loadBoard();
    });
  }

  private async loadBoard() {
    this.team = await this.buildTeam();

    const data = await this.board.getBoard(this.boardId);

    if (!data) {
      this.router.navigate(['/boards']);
      return;
    }

    this.boardName = data.name;
    this.columns = data.columns;
    this.activityLog = data.activity ?? [];

    for (const column of this.columns) {
      for (const card of column.cards) {
        if (!card.comments) card.comments = [];
      }
    }

    // reset any per-board UI state so it doesn't leak from the previously viewed board
    this.searchText = '';
    this.filterAssigneeIds = [];
    this.filterPriority = 'all';
    this.detailDrawerVisible = false;
    this.editingCard = null;
    this.showActivityPanel = false;
    this.openAssigneePickerCardId = null;

    this.cdr.markForCheck();
  }

  dragStart(card: Card, column: Column) {
    this.draggedCard = card;
    this.draggedFromColumn = column;
  }

  dragEnd() {
    this.draggedCard = null;
    this.draggedFromColumn = null;
    this.dragOverColumnId = null;
    this.dragOverCardId = null;
    this.cdr.markForCheck();
  }

  dragEnter(column: Column) {
    this.dragOverColumnId = column.id;
    this.cdr.markForCheck();
  }

  dragLeave() {
    this.dragOverColumnId = null;
    this.cdr.markForCheck();
  }

  cardDragEnter(card: Card, event: Event) {
    event.stopPropagation();
    if (!this.draggedCard || this.draggedCard.id === card.id) return;
    this.dragOverCardId = card.id;
    this.cdr.markForCheck();
  }

  cardDragLeave(event: Event) {
    event.stopPropagation();
    this.dragOverCardId = null;
    this.cdr.markForCheck();
  }

  async drop(targetColumn: Column) {
    if (!this.draggedCard || !this.draggedFromColumn) return;
    if (this.draggedFromColumn.id !== targetColumn.id) {
      const card = this.draggedCard;
      const sourceColumn = this.draggedFromColumn;
      const targetIndex = targetColumn.cards.length;

      try {
        await this.board.moveCard(this.boardId, card.id, sourceColumn.id, targetColumn.id, targetIndex);
        sourceColumn.cards = sourceColumn.cards.filter((c) => c.id !== card.id);
        targetColumn.cards.push(card);
        this.cdr.markForCheck();

        this.messageService.add({
          severity: targetColumn.isFixed ? 'success' : 'info',
          summary: targetColumn.isFixed ? 'Task completed' : 'Task moved',
          detail: `"${card.title}" moved to ${targetColumn.title}`,
          life: 2500,
        });
      } catch {
        this.messageService.add({ severity: 'error', summary: 'Failed to move card', life: 2500 });
        this.cdr.markForCheck();
      }
    }
    this.dragOverColumnId = null;
    this.cdr.markForCheck();
  }

  async dropOnCard(targetCard: Card, targetColumn: Column, event: Event) {
    event.stopPropagation();
    this.dragOverCardId = null;

    if (!this.draggedCard || !this.draggedFromColumn) return;
    if (this.draggedCard.id === targetCard.id) return;

    const card = this.draggedCard;
    const sourceColumn = this.draggedFromColumn;
    const targetIndex = targetColumn.cards.findIndex((c) => c.id === targetCard.id);

    try {
      await this.board.moveCard(this.boardId, card.id, sourceColumn.id, targetColumn.id, targetIndex);
      sourceColumn.cards = sourceColumn.cards.filter((c) => c.id !== card.id);
      targetColumn.cards.splice(targetIndex, 0, card);
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to move card', life: 2500 });
    }

    this.dragOverColumnId = null;
    this.cdr.markForCheck();
  }

  toggleAddCard(column: Column) {
    column.showInput = !column.showInput;
    column.newCardTitle = '';
    this.cdr.markForCheck();
  }

  async addCard(column: Column) {
    const title = column.newCardTitle.trim();
    if (!title) return;

    const colorId = this.pickRandomColorId();

    try {
      const id = await this.board.addCard(this.boardId, column.id, title);
      column.cards.push({
        id, title, description: '', dueDate: null, priority: 'medium',
        assigneeIds: [], colorId, comments: [],
      });
      column.newCardTitle = '';
      column.showInput = false;
      this.cdr.markForCheck();

      await this.board.updateCard(this.boardId, column.id, id, { colorId }); // persist the random color

      this.messageService.add({ severity: 'success', summary: 'Card added', detail: `"${title}" added to ${column.title}`, life: 2000 });
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to add card', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  deleteCard(column: Column, card: Card, event: Event) {
    event.stopPropagation();

    this.confirmationService.confirm({
      target: event.target as EventTarget,
      message: `Delete "${card.title}"?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-sm',
      accept: async () => {
        try {
          await this.board.deleteCard(this.boardId, column.id, card.id);
          column.cards = column.cards.filter((c) => c.id !== card.id);
          this.cdr.markForCheck();
        } catch {
          this.messageService.add({ severity: 'error', summary: 'Failed to delete card', life: 2500 });
          this.cdr.markForCheck();
        }
      },
    });
  }

  clearBoard(event: Event) {
    const totalCards = this.totalTaskCount;
    if (totalCards === 0) return;

    this.confirmationService.confirm({
      target: event.target as EventTarget,
      message: `Delete all ${totalCards} card(s) on this board? This can't be undone.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Clear board',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-sm',
      accept: async () => {
        try {
          for (const column of this.columns) {
            for (const card of [...column.cards]) {
              await this.board.deleteCard(this.boardId, column.id, card.id);
            }
            column.cards = [];
          }
          this.cdr.markForCheck();
          this.messageService.add({ severity: 'warn', summary: 'Board cleared', detail: 'All cards were removed', life: 2500 });
        } catch {
          this.messageService.add({ severity: 'error', summary: 'Failed to clear board', life: 2500 });
          this.cdr.markForCheck();
        }
      },
    });
  }

  get isBoardEmpty(): boolean {
    return this.regularColumns.length === 0;
  }

  startEditBoardName() {
    this.boardNameDraft = this.boardName;
    this.editingBoardName = true;
    this.cdr.markForCheck();
  }

  async confirmEditBoardName() {
    const name = this.boardNameDraft.trim();
    this.editingBoardName = false;
    this.cdr.markForCheck();

    if (!name || name === this.boardName) return;

    try {
      await this.board.renameBoard(this.boardId, name);
      this.boardName = name;
      this.cdr.markForCheck();
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to rename board', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  getAssignees(card: Card): TeamMember[] {
    return card.assigneeIds
      .map((id) => this.team.find((m) => m.id === id))
      .filter((m): m is TeamMember => !!m);
  }

  getInitials(name: string): string {
    return name.split(' ').map((p) => p[0]).join('').toUpperCase();
  }

  get boardMembers(): TeamMember[] {
    return this.team;
  }

  isAssigned(card: Card, memberId: string): boolean {
    return card.assigneeIds.includes(memberId);
  }

  async toggleAssignee(card: Card, memberId: string) {
    const column = this.columns.find((c) => c.cards.some((cd) => cd.id === card.id));
    if (!column) return;

    const wasAssigned = card.assigneeIds.includes(memberId);
    const member = this.team.find((m) => m.id === memberId);

    try {
      if (wasAssigned) {
        await this.board.unassignUser(this.boardId, column.id, card.id, memberId);
        card.assigneeIds = card.assigneeIds.filter((id) => id !== memberId);
      } else {
        await this.board.assignUser(this.boardId, column.id, card.id, memberId);
        card.assigneeIds = [...card.assigneeIds, memberId];
      }
      this.cdr.markForCheck();

      if (member) {
        this.messageService.add({
          severity: 'info',
          summary: wasAssigned ? 'Unassigned' : 'Assigned',
          detail: wasAssigned ? `${member.name} removed from "${card.title}"` : `${member.name} assigned to "${card.title}"`,
          life: 2000,
        });
      }
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to update assignment', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  toggleAssigneePicker(card: Card, event: MouseEvent) {
    event.stopPropagation();

    if (this.openAssigneePickerCardId === card.id) {
      this.openAssigneePickerCardId = null;
      this.cdr.markForCheck();
      return;
    }

    const button = event.currentTarget as HTMLElement;
    const rect = button.getBoundingClientRect();

    this.assigneePickerPosition = {
      top: rect.bottom + 6,
      left: rect.right - 200,
    };

    this.openAssigneePickerCardId = card.id;
    this.cdr.markForCheck();
  }

  getCardBackground(card: Card): string {
    const preset = this.colorPresets.find((c) => c.id === card.colorId) ?? this.colorPresets[0];
    return this.theme.isDark() ? preset.backgroundDark : preset.background;
  }

  private pickRandomColorId(): string {
    const randomIndex = Math.floor(Math.random() * this.colorPresets.length);
    return this.colorPresets[randomIndex].id;
  }

  getCardTextColor(card: Card): string {
    const preset = this.colorPresets.find((c) => c.id === card.colorId) ?? this.colorPresets[0];
    return this.theme.isDark() ? preset.textDark : preset.text;
  }

  async setCardColor(card: Card, colorId: string) {
    card.colorId = colorId;
    this.cdr.markForCheck();

    const column = this.columns.find((c) => c.cards.some((cd) => cd.id === card.id));
    if (!column) return;

    try {
      await this.board.updateCard(this.boardId, column.id, card.id, { colorId });
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to save color', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  getPriorityChipStyle(card: Card): { background: string; color: string; border: string } {
    const bg = this.getCardBackground(card);
    const accent = this.getCardTextColor(card);

    switch (card.priority) {
      case 'low':
        return {
          background: `color-mix(in srgb, ${bg} 35%, transparent)`,
          color: accent,
          border: `1px solid color-mix(in srgb, ${accent} 50%, transparent)`,
        };
      case 'medium':
        return {
          background: bg,
          color: accent,
          border: `1px solid ${accent}`,
        };
      case 'high':
        return {
          background: accent,
          color: bg,
          border: `1px solid ${accent}`,
        };
    }
  }

  openDetail(card: Card) {
    this.editingCard = card;
    this.editingField = null;
    this.detailDrawerVisible = true;
    this.cdr.markForCheck();
  }

  closeDetail() {
    this.detailDrawerVisible = false;
    this.editingCard = null;
    this.editingField = null;
    this.cdr.markForCheck();
  }

  startEdit(field: EditableField) {
    this.editingField = field;
    this.cdr.markForCheck();
  }

  async stopEdit() {
    const field = this.editingField;
    const card = this.editingCard;
    this.editingField = null;
    this.cdr.markForCheck();

    if (!field || !card) return;

    const column = this.columns.find((c) => c.cards.some((cd) => cd.id === card.id));
    if (!column) return;

    try {
      if (field === 'title') await this.board.updateCard(this.boardId, column.id, card.id, { title: card.title });
      if (field === 'description') await this.board.updateCard(this.boardId, column.id, card.id, { description: card.description });
      if (field === 'dueDate') await this.board.updateCard(this.boardId, column.id, card.id, { dueDate: card.dueDate });
      if (field === 'priority') await this.board.updateCard(this.boardId, column.id, card.id, { priority: card.priority });
      this.cdr.markForCheck();
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to save change', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  isOverdue(card: Card): boolean {
    if (!card.dueDate) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return card.dueDate < today;
  }

  priorityLabel(priority: Priority): string {
    return this.priorityOptions.find((p) => p.value === priority)?.label ?? priority;
  }

  startEditColumnTitle(column: Column) {
    if (column.isFixed) return;
    this.editingColumnId = column.id;
    this.cdr.markForCheck();
  }

  async stopEditColumnTitle() {
    if (!this.editingColumnId) return;
    const column = this.columns.find((c) => c.id === this.editingColumnId);
    this.editingColumnId = null;
    this.cdr.markForCheck();
    if (!column) return;

    try {
      await this.board.renameColumn(this.boardId, column.id, column.title);
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to rename column', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  toggleAddColumn() {
    if (!this.canAddColumn) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Column limit reached',
        detail: `Max ${this.MAX_COLUMNS} columns (not counting Done)`,
        life: 2500,
      });
      return;
    }
    this.showAddColumnInput = !this.showAddColumnInput;
    this.newColumnTitle = '';
    this.cdr.markForCheck();
  }

  async addColumn() {
    if (!this.canAddColumn) return;
    const title = this.newColumnTitle.trim();
    if (!title) return;

    try {
      const id = await this.board.addColumn(this.boardId, title);
      const doneIndex = this.columns.findIndex((c) => c.isFixed);
      const newColumn: Column = { id, title, isFixed: false, cards: [], newCardTitle: '', showInput: false };

      if (doneIndex === -1) {
        this.columns.push(newColumn);
      } else {
        this.columns.splice(doneIndex, 0, newColumn);
      }

      this.newColumnTitle = '';
      this.showAddColumnInput = false;
      this.cdr.markForCheck();
      this.messageService.add({ severity: 'success', summary: 'Column added', detail: `"${title}" column created`, life: 2000 });
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to add column', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  async deleteColumn(column: Column, event: Event) {
    if (column.isFixed) return;

    const doDelete = async () => {
      try {
        await this.board.deleteColumn(this.boardId, column.id);
        this.columns = this.columns.filter((c) => c.id !== column.id);
        this.cdr.markForCheck();
        this.messageService.add({ severity: 'warn', summary: 'Column deleted', detail: `"${column.title}" was removed`, life: 2000 });
      } catch {
        this.messageService.add({ severity: 'error', summary: 'Failed to delete column', life: 2500 });
        this.cdr.markForCheck();
      }
    };

    if (column.cards.length === 0) {
      await doDelete();
      return;
    }

    this.confirmationService.confirm({
      target: event.target as EventTarget,
      message: `"${column.title}" still has ${column.cards.length} card(s). Delete anyway?`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Delete',
      rejectLabel: 'Cancel',
      acceptButtonStyleClass: 'p-button-danger p-button-sm',
      rejectButtonStyleClass: 'p-button-text p-button-sm',
      accept: doDelete,
    });
  }

  getFilteredCards(column: Column): Card[] {
    const text = this.searchText.trim().toLowerCase();

    return column.cards.filter((card) => {
      const matchesText =
        !text ||
        card.title.toLowerCase().includes(text) ||
        card.description.toLowerCase().includes(text) ||
        column.title.toLowerCase().includes(text) ||
        this.getAssignees(card).some((a) => a.name.toLowerCase().includes(text));

      const matchesAssignee =
        this.filterAssigneeIds.length === 0 ||
        card.assigneeIds.some((id) => this.filterAssigneeIds.includes(id));

      const matchesPriority =
        this.filterPriority === 'all' || card.priority === this.filterPriority;

      return matchesText && matchesAssignee && matchesPriority;
    });
  }

  clearFilters() {
    this.searchText = '';
    this.filterAssigneeIds = [];
    this.filterPriority = 'all';
    this.cdr.markForCheck();
  }

  editingDueDateCardId: string | null = null;

  startEditDueDateOnCard(card: Card, event: Event) {
    event.stopPropagation(); // don't also open the detail drawer
    this.editingDueDateCardId = card.id;
    this.cdr.markForCheck();
  }

  async updateDueDateOnCard(card: Card) {
    const column = this.columns.find((c) => c.cards.some((cd) => cd.id === card.id));
    this.editingDueDateCardId = null;
    this.cdr.markForCheck();

    if (!column) return;

    try {
      await this.board.updateCard(this.boardId, column.id, card.id, { dueDate: card.dueDate });
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to update due date', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  // --- Comments ---
  async addComment(card: Card) {
    const text = this.newCommentText.trim();
    if (!text) return;

    const column = this.columns.find((c) => c.cards.some((cd) => cd.id === card.id));
    if (!column) return;

    try {
      const id = await this.board.addComment(this.boardId, column.id, card.id, text);
      card.comments.push({
        id,
        authorName: this.userName,
        text,
        createdAt: Date.now(),
      });
      this.newCommentText = '';
      this.cdr.markForCheck();
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to post comment', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  async deleteComment(card: Card, comment: Comment) {
    const column = this.columns.find((c) => c.cards.some((cd) => cd.id === card.id));
    if (!column) return;

    try {
      await this.board.deleteComment(this.boardId, column.id, card.id, comment.id);
      card.comments = card.comments.filter((c) => c.id !== comment.id);
      this.cdr.markForCheck();
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to delete comment', life: 2500 });
      this.cdr.markForCheck();
    }
  }
}