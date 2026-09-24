import { Injectable } from '@angular/core';
import { Column } from '../models/board.model';

@Injectable({ providedIn: 'root' })
export class BoardService {
  private readonly PREFIX = 'mock_board';

  private key(userEmail: string): string {
    return `${this.PREFIX}:${userEmail}`;
  }

  load(userEmail: string): Column[] | null {
    const raw = localStorage.getItem(this.key(userEmail));
    if (!raw) return null;

    try {
      const parsed: Column[] = JSON.parse(raw);
      for (const column of parsed) {
        for (const card of column.cards) {
          card.dueDate = card.dueDate ? new Date(card.dueDate) : null;
        }
      }
      return parsed;
    } catch {
      return null;
    }
  }

  save(columns: Column[], userEmail: string) {
    localStorage.setItem(this.key(userEmail), JSON.stringify(columns));
  }

  clear(userEmail: string) {
    localStorage.removeItem(this.key(userEmail));
  }
}