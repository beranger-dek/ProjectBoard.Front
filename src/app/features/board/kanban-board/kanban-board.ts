import { Component, OnInit, HostListener, ElementRef } from '@angular/core';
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
import { ConfirmationService } from '@openng/optimus-ui/api';
import { TeamMember } from '../../../core/models/team-member.model';
import { TEAM_MEMBERS } from '../../../core/data/team.data';
import { CardColorPreset, CARD_COLOR_PRESETS } from '../../../core/data/card-colors.data';
import { Card, Column, Priority, Comment, ActivityEntry } from '../../../core/models/board.model';
import { BoardService } from '../../../core/services/board.service';
import { AuthService } from '../../../core/services/auth.service';
import { MessageService } from '@openng/optimus-ui/api';
import card from '@openng/optimus-ui-themes/lara/card';

type EditableField = 'title' | 'description' | 'dueDate' | 'priority' | null;

const DONE_COLUMN_ID = 'done';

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
  private nextId = 1;
  private nextColumnNum = 1;
  readonly MAX_COLUMNS = 4; // applies to non-Done columns only; Done is fixed and separate

  boardId = '';
  boardName = '';

  team: TeamMember[] = [];
  private readonly AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];
  colorPresets = CARD_COLOR_PRESETS;

  private colorForEmail(email: string): string {
    let hash = 0;
    for (let i = 0; i < email.length; i++) {
      hash = email.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % this.AVATAR_COLORS.length;
    return this.AVATAR_COLORS[index];
  }

  private buildTeam(): TeamMember[] {
    const registeredUsers = this.auth.getAllUsers().map((u) => ({
      id: `user:${u.email}`,
      name: u.name,
      color: this.colorForEmail(u.email),
    }));
    const placeholderNames = new Set(TEAM_MEMBERS.map((m) => m.name.toLowerCase()));
    const dedupedRegistered = registeredUsers.filter((u) => !placeholderNames.has(u.name.toLowerCase()));

    return [...TEAM_MEMBERS, ...dedupedRegistered];
  }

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
  openAssigneePickerCardId: number | null = null;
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

  constructor(
    private board: BoardService,
    private auth: AuthService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService,
    private route: ActivatedRoute,
    private router: Router,
    private elementRef: ElementRef
  ) { }


  private get userName(): string {
    return this.auth.currentUser()?.name ?? 'Unknown';
  }

  private logActivity(message: string) {
    const entry = this.board.logActivity(this.userEmail, this.boardId, message, this.userName);
    if (entry) {
      this.activityLog.unshift(entry);
    }
  }

  toggleActivityPanel() {
    this.showActivityPanel = !this.showActivityPanel;
  }

  private get userEmail(): string {
    return this.auth.currentUser()?.email ?? 'anonymous';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (this.openAssigneePickerCardId === null) return;

    const target = event.target as HTMLElement;
    const clickedInsideWrapper = target.closest('.assignee-wrapper');

    if (!clickedInsideWrapper) {
      this.openAssigneePickerCardId = null;
    }
  }

  // Columns other than the fixed "Done" column — these are the ones the 4-column cap and management apply to
  get regularColumns(): Column[] {
    return this.columns.filter((c) => c.id !== DONE_COLUMN_ID);
  }

  get doneColumn(): Column | undefined {
    return this.columns.find((c) => c.id === DONE_COLUMN_ID);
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

  ngOnInit() {
    this.team = this.buildTeam();

    this.boardId = this.route.snapshot.paramMap.get('boardId') ?? '';
    const data = this.board.getBoard(this.userEmail, this.boardId);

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

    this.nextId = this.computeNextId(this.columns);
    this.nextCommentId = this.computeNextCommentId(this.columns);
  }

  private computeNextCommentId(columns: Column[]): number {
    let max = 0;
    for (const col of columns) {
      for (const card of col.cards) {
        for (const comment of card.comments ?? []) {
          if (comment.id > max) max = comment.id;
        }
      }
    }
    return max + 1;
  }

  private computeNextId(columns: Column[]): number {
    let max = 0;
    for (const col of columns) {
      for (const card of col.cards) {
        if (card.id > max) max = card.id;
      }
    }
    return max + 1;
  }

  private persist() {
    this.board.updateBoardColumns(this.userEmail, this.boardId, this.columns);
  }

  private genId(): number {
    return this.nextId++;
  }
  private nextCommentId = 1;

  private makeCard(title: string, assigneeIds: string[], priority: Priority): Card {
    return {
      id: this.genId(),
      title,
      description: '',
      dueDate: null,
      priority,
      assigneeIds,
      colorId: 'none',
      comments: [],
    };
  }

  dragOverCardId: number | null = null;

  cardDragEnter(card: Card, event: Event) {
    event.stopPropagation(); // don't also trigger the column's own dragEnter highlight
    if (!this.draggedCard || this.draggedCard.id === card.id) return;
    this.dragOverCardId = card.id;
  }

  cardDragLeave(event: Event) {
    event.stopPropagation();
    this.dragOverCardId = null;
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
  }

  dragEnter(column: Column) {
    this.dragOverColumnId = column.id;
  }

  dragLeave() {
    this.dragOverColumnId = null;
  }

  drop(targetColumn: Column) {
    if (!this.draggedCard || !this.draggedFromColumn) return;
    if (this.draggedFromColumn.id !== targetColumn.id) {
      const card = this.draggedCard;
      const fromTitle = this.draggedFromColumn.title;
      this.draggedFromColumn.cards = this.draggedFromColumn.cards.filter((c) => c.id !== card.id);
      targetColumn.cards.push(card);
      this.persist();

      this.logActivity(`moved "${card.title}" from ${fromTitle} to ${targetColumn.title}`);

      this.messageService.add({
        severity: targetColumn.id === 'done' ? 'success' : 'info',
        summary: targetColumn.id === 'done' ? 'Task completed' : 'Task moved',
        detail: `"${card.title}" moved to ${targetColumn.title}`,
        life: 2500,
      });
    }
    this.dragOverColumnId = null;
  }

  toggleAddCard(column: Column) {
    column.showInput = !column.showInput;
    column.newCardTitle = '';
  }

  addCard(column: Column) {
    const title = column.newCardTitle.trim();
    if (!title) return;
    column.cards.push(this.makeCard(title, [], 'medium'));
    column.newCardTitle = '';
    column.showInput = false;
    this.persist();

    this.logActivity(`added "${title}" to ${column.title}`);

    this.messageService.add({
      severity: 'success',
      summary: 'Card added',
      detail: `"${title}" added to ${column.title}`,
      life: 2000,
    });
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
      accept: () => {
        column.cards = column.cards.filter((c) => c.id !== card.id);
        this.persist();
        this.logActivity(`deleted "${card.title}" from ${column.title}`);
      },
    });
  }

  dropOnCard(targetCard: Card, targetColumn: Column, event: Event) {
    event.stopPropagation();
    this.dragOverCardId = null;

    if (!this.draggedCard || !this.draggedFromColumn) return;
    if (this.draggedCard.id === targetCard.id) return;
    const card = this.draggedCard;
    const sourceColumn = this.draggedFromColumn;

    // Remove from source column
    sourceColumn.cards = sourceColumn.cards.filter((c) => c.id !== card.id);

    // Insert at the target card's position in the target column
    const targetIndex = targetColumn.cards.findIndex((c) => c.id === targetCard.id);
    targetColumn.cards.splice(targetIndex, 0, card);

    this.persist();

    if (sourceColumn.id !== targetColumn.id) {
      this.logActivity(`moved "${card.title}" from ${sourceColumn.title} to ${targetColumn.title}`);
      this.messageService.add({
        severity: targetColumn.id === 'done' ? 'success' : 'info',
        summary: targetColumn.id === 'done' ? 'Task completed' : 'Task moved',
        detail: `"${card.title}" moved to ${targetColumn.title}`,
        life: 2500,
      });
    } else {
      this.logActivity(`reordered "${card.title}" in ${targetColumn.title}`);
    }

    this.dragOverColumnId = null;
  }

  startEditBoardName() {
    this.boardNameDraft = this.boardName;
    this.editingBoardName = true;
  }

  confirmEditBoardName() {
    const name = this.boardNameDraft.trim();
    if (name) {
      this.boardName = name;
      this.board.renameBoard(this.userEmail, this.boardId, name);
    }
    this.editingBoardName = false;
  }

  getAssignees(card: Card): TeamMember[] {
    return card.assigneeIds
      .map((id) => this.team.find((m) => m.id === id))
      .filter((m): m is TeamMember => !!m);
  }

  getInitials(name: string): string {
    return name.split(' ').map((p) => p[0]).join('').toUpperCase();
  }

  isAssigned(card: Card, memberId: string): boolean {
    return card.assigneeIds.includes(memberId);
  }

  toggleAssignee(card: Card, memberId: string) {
    const wasAssigned = card.assigneeIds.includes(memberId);
    if (wasAssigned) {
      card.assigneeIds = card.assigneeIds.filter((id) => id !== memberId);
    } else {
      card.assigneeIds = [...card.assigneeIds, memberId];
    }
    this.persist();

    const member = this.team.find((m) => m.id === memberId);
    if (member) {
      this.logActivity(
        wasAssigned
          ? `unassigned ${member.name} from "${card.title}"`
          : `assigned ${member.name} to "${card.title}"`
      );

      this.messageService.add({
        severity: 'info',
        summary: wasAssigned ? 'Unassigned' : 'Assigned',
        detail: wasAssigned
          ? `${member.name} removed from "${card.title}"`
          : `${member.name} assigned to "${card.title}"`,
        life: 2000,
      });
    }
  }
  toggleAssigneePicker(card: Card, event: MouseEvent) {
    event.stopPropagation();

    if (this.openAssigneePickerCardId === card.id) {
      this.openAssigneePickerCardId = null;
      return;
    }

    const button = event.currentTarget as HTMLElement;
    const rect = button.getBoundingClientRect();

    this.assigneePickerPosition = {
      top: rect.bottom + 6,
      left: rect.right - 200,
    };

    this.openAssigneePickerCardId = card.id;
  }

  getColorPreset(card: Card): CardColorPreset {
    return this.colorPresets.find((c) => c.id === card.colorId) ?? this.colorPresets[0];
  }

  setCardColor(card: Card, colorId: string) {
    card.colorId = colorId;
    this.persist();
  }

  openDetail(card: Card) {
    this.editingCard = card;
    this.editingField = null;
    this.detailDrawerVisible = true;
  }

  closeDetail() {
    this.detailDrawerVisible = false;
    this.editingCard = null;
    this.editingField = null;
  }

  startEdit(field: EditableField) {
    this.editingField = field;
  }

  stopEdit() {
    this.editingField = null;
    this.persist();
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
    if (column.id === DONE_COLUMN_ID) return; // Done's title is fixed
    this.editingColumnId = column.id;
  }

  stopEditColumnTitle() {
    this.editingColumnId = null;
    this.persist();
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
  }

  addColumn() {
    if (!this.canAddColumn) return;

    const title = this.newColumnTitle.trim();
    if (!title) return;

    const id = `col-${Date.now()}-${this.nextColumnNum++}`;
    const doneIndex = this.columns.findIndex((c) => c.id === 'done');
    const newColumn: Column = { id, title, cards: [], newCardTitle: '', showInput: false };

    if (doneIndex === -1) {
      this.columns.push(newColumn);
    } else {
      this.columns.splice(doneIndex, 0, newColumn);
    }

    this.newColumnTitle = '';
    this.showAddColumnInput = false;
    this.persist();

    this.logActivity(`created column "${title}"`);

    this.messageService.add({
      severity: 'success',
      summary: 'Column added',
      detail: `"${title}" column created`,
      life: 2000,
    });
  }


  deleteColumn(column: Column, event: Event) {
    if (column.id === 'done') return;

    const doDelete = () => {
      this.columns = this.columns.filter((c) => c.id !== column.id);
      this.persist();
      this.logActivity(`deleted column "${column.title}"`);
      this.messageService.add({
        severity: 'warn',
        summary: 'Column deleted',
        detail: `"${column.title}" was removed`,
        life: 2000,
      });
    };

    if (column.cards.length === 0) {
      doDelete();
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
  }

  // --- Comments ---

  newCommentText = '';

  addComment(card: Card) {
    const text = this.newCommentText.trim();
    if (!text) return;

    const authorName = this.userName;

    card.comments.push({
      id: this.nextCommentId++,
      authorName,
      text,
      createdAt: Date.now(),
    });

    this.newCommentText = '';
    this.persist();
    this.logActivity(`commented on "${card.title}"`);
  }

  deleteComment(card: Card, comment: Comment) {
    card.comments = card.comments.filter((c) => c.id !== comment.id);
    this.persist();
  }
}