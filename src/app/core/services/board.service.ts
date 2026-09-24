import { Injectable } from '@angular/core';
import { Board, Column } from '../models/board.model';

@Injectable({ providedIn: 'root' })
export class BoardService {
  private readonly PREFIX = 'mock_boards';
  private readonly LEGACY_KEY_PREFIX = 'mock_board'; // old single-board key, for one-time migration

  private key(userEmail: string): string {
    return `${this.PREFIX}:${userEmail}`;
  }

  loadAll(userEmail: string): Board[] {
    const raw = localStorage.getItem(this.key(userEmail));

    if (!raw) {
      return this.migrateLegacyBoard(userEmail);
    }

    try {
      const parsed: Board[] = JSON.parse(raw);
      this.reviveDates(parsed);
      return parsed;
    } catch {
      return [];
    }
  }

  private reviveDates(boards: Board[]) {
    for (const board of boards) {
      for (const column of board.columns) {
        for (const card of column.cards) {
          card.dueDate = card.dueDate ? new Date(card.dueDate as unknown as string) : null;
        }
      }
    }
  }

  // If someone has data from before multi-board support, wrap it into a single
  // board named "My Board" instead of silently losing it.
  private migrateLegacyBoard(userEmail: string): Board[] {
    const legacyRaw = localStorage.getItem(`${this.LEGACY_KEY_PREFIX}:${userEmail}`);
    if (!legacyRaw) return [];

    try {
      const legacyColumns: Column[] = JSON.parse(legacyRaw);
      const migrated: Board = {
        id: `board-${Date.now()}`,
        name: 'My Board',
        columns: legacyColumns,
        createdAt: Date.now(),
      };
      this.reviveDates([migrated]);
      this.saveAll([migrated], userEmail);
      localStorage.removeItem(`${this.LEGACY_KEY_PREFIX}:${userEmail}`);
      return [migrated];
    } catch {
      return [];
    }
  }

  saveAll(boards: Board[], userEmail: string) {
    localStorage.setItem(this.key(userEmail), JSON.stringify(boards));
  }

  getBoard(userEmail: string, boardId: string): Board | null {
    return this.loadAll(userEmail).find((b) => b.id === boardId) ?? null;
  }

  createBoard(userEmail: string, name: string): Board {
    const boards = this.loadAll(userEmail);
    const board: Board = {
      id: `board-${Date.now()}`,
      name,
      columns: this.defaultColumns(),
      createdAt: Date.now(),
    };
    boards.push(board);
    this.saveAll(boards, userEmail);
    return board;
  }

  renameBoard(userEmail: string, boardId: string, name: string) {
    const boards = this.loadAll(userEmail);
    const board = boards.find((b) => b.id === boardId);
    if (board) {
      board.name = name;
      this.saveAll(boards, userEmail);
    }
  }

  deleteBoard(userEmail: string, boardId: string) {
    const boards = this.loadAll(userEmail).filter((b) => b.id !== boardId);
    this.saveAll(boards, userEmail);
  }

  updateBoardColumns(userEmail: string, boardId: string, columns: Column[]) {
    const boards = this.loadAll(userEmail);
    const board = boards.find((b) => b.id === boardId);
    if (board) {
      board.columns = columns;
      this.saveAll(boards, userEmail);
    }
  }

  private defaultColumns(): Column[] {
    return [
      { id: 'todo', title: 'To Do', cards: [], newCardTitle: '', showInput: false },
      { id: 'inprogress', title: 'In Progress', cards: [], newCardTitle: '', showInput: false },
      { id: 'done', title: 'Done', cards: [], newCardTitle: '', showInput: false },
    ];
  }
}