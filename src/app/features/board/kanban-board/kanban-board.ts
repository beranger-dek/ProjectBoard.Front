import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DragDropModule } from '@openng/optimus-ui/dragdrop';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { DrawerModule } from '@openng/optimus-ui/drawer';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { DatePickerModule } from '@openng/optimus-ui/datepicker';
import { SelectModule } from '@openng/optimus-ui/select';
import { MultiSelectModule } from '@openng/optimus-ui/multiselect';
import { TeamMember } from '../../../core/models/team-member.model';
import { TEAM_MEMBERS } from '../../../core/data/team.data';
import { CardColorPreset, CARD_COLOR_PRESETS } from '../../../core/data/card-colors.data';
import { Card, Column, Priority } from '../../../core/models/board.model';
import { BoardService } from '../../../core/services/board.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmPopupModule } from '@openng/optimus-ui/confirmpopup';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageService, ConfirmationService } from '@openng/optimus-ui/api';

type EditableField = 'title' | 'description' | 'dueDate' | 'priority' | null;

@Component({
  selector: 'app-kanban-board',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DragDropModule, ButtonModule, InputTextModule,
    DrawerModule, TextareaModule, DatePickerModule, SelectModule, MultiSelectModule,
    ToastModule, ConfirmPopupModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './kanban-board.html',
  styleUrl: './kanban-board.css',
})
export class KanbanBoard implements OnInit {
  private nextId = 1;
  private nextColumnNum = 1;
  readonly MAX_COLUMNS = 5;

  team: TeamMember[] = TEAM_MEMBERS;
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
  openAssigneePickerCardId: number | null = null;

  detailDrawerVisible = false;
  editingCard: Card | null = null;
  editingField: EditableField = null;

  editingColumnId: string | null = null;
  showAddColumnInput = false;
  newColumnTitle = '';

  // --- Filter state ---
  searchText = '';
  filterAssigneeIds: string[] = [];
  filterPriority: Priority | 'all' = 'all';

  constructor(private board: BoardService, private auth: AuthService, private confirmationService: ConfirmationService) { }

  private get userEmail(): string {
    return this.auth.currentUser()?.email ?? 'anonymous';
  }

  get canAddColumn(): boolean {
    return this.columns.length < this.MAX_COLUMNS;
  }

  get hasActiveFilters(): boolean {
    return !!this.searchText.trim() || this.filterAssigneeIds.length > 0 || this.filterPriority !== 'all';
  }

  ngOnInit() {
    const saved = this.board.load(this.userEmail);
    if (saved && saved.length) {
      this.columns = saved;
      this.nextId = this.computeNextId(saved);
    } else {
      this.columns = this.seedColumns();
      this.persist();
    }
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

  private seedColumns(): Column[] {
    return [
      {
        id: 'todo',
        title: 'To Do',
        cards: [
          this.makeCard('Design login screen', ['u1'], 'medium'),
          this.makeCard('Set up CI pipeline', [], 'low'),
        ],
        newCardTitle: '',
        showInput: false,
      },
      {
        id: 'inprogress',
        title: 'In Progress',
        cards: [this.makeCard('Build kanban board', ['u2', 'u4'], 'high')],
        newCardTitle: '',
        showInput: false,
      },
      {
        id: 'done',
        title: 'Done',
        cards: [this.makeCard('Project kickoff', ['u3'], 'medium')],
        newCardTitle: '',
        showInput: false,
      },
    ];
  }

  private persist() {
    this.board.save(this.columns, this.userEmail);
  }

  private genId(): number {
    return this.nextId++;
  }

  private makeCard(title: string, assigneeIds: string[], priority: Priority): Card {
    return {
      id: this.genId(),
      title,
      description: '',
      dueDate: null,
      priority,
      assigneeIds,
      colorId: 'none',
    };
  }

  dragStart(card: Card, column: Column) {
    this.draggedCard = card;
    this.draggedFromColumn = column;
  }

  dragEnd() {
    this.draggedCard = null;
    this.draggedFromColumn = null;
    this.dragOverColumnId = null;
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
      this.draggedFromColumn.cards = this.draggedFromColumn.cards.filter(
        (c) => c.id !== this.draggedCard!.id
      );
      targetColumn.cards.push(this.draggedCard);
      this.persist();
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
  }

  deleteCard(column: Column, card: Card) {
    column.cards = column.cards.filter((c) => c.id !== card.id);
    this.persist();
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
    if (card.assigneeIds.includes(memberId)) {
      card.assigneeIds = card.assigneeIds.filter((id) => id !== memberId);
    } else {
      card.assigneeIds = [...card.assigneeIds, memberId];
    }
    this.persist();
  }

  toggleAssigneePicker(card: Card) {
    this.openAssigneePickerCardId = this.openAssigneePickerCardId === card.id ? null : card.id;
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
    this.editingColumnId = column.id;
  }

  stopEditColumnTitle() {
    this.editingColumnId = null;
    this.persist();
  }

  toggleAddColumn() {
    if (!this.canAddColumn) return;
    this.showAddColumnInput = !this.showAddColumnInput;
    this.newColumnTitle = '';
  }

  addColumn() {
    if (!this.canAddColumn) return;

    const title = this.newColumnTitle.trim();
    if (!title) return;

    const id = `col-${Date.now()}-${this.nextColumnNum++}`;
    this.columns.push({
      id,
      title,
      cards: [],
      newCardTitle: '',
      showInput: false,
    });

    this.newColumnTitle = '';
    this.showAddColumnInput = false;
    this.persist();
  }

  deleteColumn(column: Column, event: Event) {
    if (column.cards.length === 0) {
      this.columns = this.columns.filter((c) => c.id !== column.id);
      this.persist();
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
      accept: () => {
        this.columns = this.columns.filter((c) => c.id !== column.id);
        this.persist();
      },
    });
  }

  // --- Filtering ---

  getFilteredCards(column: Column): Card[] {
    const text = this.searchText.trim().toLowerCase();

    return column.cards.filter((card) => {
      const matchesText =
        !text ||
        card.title.toLowerCase().includes(text) ||
        card.description.toLowerCase().includes(text);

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
}