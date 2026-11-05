import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Board, BoardSummary } from '../models/board.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class BoardService {
  constructor(private http: HttpClient, private auth: AuthService) { }

  private authHeaders() {
    return { Authorization: `Bearer ${this.auth.getToken()}` };
  }

  async loadAll(): Promise<BoardSummary[]> {
    const raw = await firstValueFrom(
      this.http.get<any[]>(`${environment.apiUrl}/boards`, { headers: this.authHeaders() })
    );
    return raw.map((b) => ({
      id: b.id,
      name: b.name,
      columnCount: b.columnCount,
      cardCount: b.cardCount,
      createdAt: new Date(b.createdAt).getTime(),
    }));
  }

  async getBoard(boardId: string): Promise<Board | null> {
    try {
      const raw = await firstValueFrom(
        this.http.get<any>(`${environment.apiUrl}/boards/${boardId}`, { headers: this.authHeaders() })
      );

      return {
        id: raw.id,
        name: raw.name,
        createdAt: Date.now(),
        columns: raw.columns.map((c: any) => ({
          id: c.id,
          title: c.title,
          isFixed: c.isFixed,
          newCardTitle: '',
          showInput: false,
          cards: c.cards.map((card: any) => ({
            id: card.id,
            title: card.title,
            description: card.description,
            dueDate: card.dueDate ? new Date(card.dueDate) : null,
            priority: card.priority.toLowerCase(),
            colorId: card.colorId,
            assigneeIds: card.assigneeIds,
            comments: card.comments.map((cm: any) => ({
              id: cm.id,
              authorId: cm.authorId,
              authorName: cm.authorName,
              text: cm.text,
              createdAt: new Date(cm.createdAt).getTime(),
            })),
          })),
        })),
        activity: raw.activity.map((a: any) => ({
          id: a.id,
          message: a.message,
          authorName: a.authorName,
          createdAt: new Date(a.createdAt).getTime(),
        })),
      };
    } catch {
      return null;
    }
  }

  async getBoardMembers(boardId: string): Promise<{ id: string; name: string; email: string; avatarColor: string }[]> {
    return firstValueFrom(
      this.http.get<{ id: string; name: string; email: string; avatarColor: string }[]>(
        `${environment.apiUrl}/boards/${boardId}/members`,
        { headers: this.authHeaders() }
      )
    );
  }

  async createBoard(name: string): Promise<{ id: string }> {
    return firstValueFrom(
      this.http.post<{ id: string }>(`${environment.apiUrl}/boards`, { name }, { headers: this.authHeaders() })
    );
  }

  async deleteBoard(boardId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${environment.apiUrl}/boards/${boardId}`, { headers: this.authHeaders() })
    );
  }

  async renameBoard(boardId: string, name: string): Promise<void> {
    await firstValueFrom(
      this.http.put(`${environment.apiUrl}/boards/${boardId}`, { name }, { headers: this.authHeaders() })
    );
  }

  async addColumn(boardId: string, title: string): Promise<string> {
    const res = await firstValueFrom(
      this.http.post<{ id: string }>(`${environment.apiUrl}/boards/${boardId}/columns`, { title }, { headers: this.authHeaders() })
    );
    return res.id;
  }

  async renameColumn(boardId: string, columnId: string, title: string): Promise<void> {
    await firstValueFrom(
      this.http.put(`${environment.apiUrl}/boards/${boardId}/columns/${columnId}`, { title }, { headers: this.authHeaders() })
    );
  }

  async deleteColumn(boardId: string, columnId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${environment.apiUrl}/boards/${boardId}/columns/${columnId}`, { headers: this.authHeaders() })
    );
  }

  async addCard(boardId: string, columnId: string, title: string): Promise<string> {
    const res = await firstValueFrom(
      this.http.post<{ id: string }>(`${environment.apiUrl}/boards/${boardId}/columns/${columnId}/cards`, { title }, { headers: this.authHeaders() })
    );
    return res.id;
  }

  async deleteCard(boardId: string, columnId: string, cardId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${environment.apiUrl}/boards/${boardId}/columns/${columnId}/cards/${cardId}`, { headers: this.authHeaders() })
    );
  }

  async moveCard(boardId: string, cardId: string, sourceColumnId: string, targetColumnId: string, targetIndex: number): Promise<void> {
    await firstValueFrom(
      this.http.post(`${environment.apiUrl}/boards/${boardId}/cards/${cardId}/move`,
        { sourceColumnId, targetColumnId, targetIndex },
        { headers: this.authHeaders() })
    );
  }

  async updateCard(boardId: string, columnId: string, cardId: string, updates: {
    title?: string; description?: string; dueDate?: Date | null; priority?: string; colorId?: string;
  }): Promise<void> {
    const body: any = { ...updates };
    if ('dueDate' in updates) {
      body.dueDateProvided = true;
    }
    await firstValueFrom(
      this.http.patch(`${environment.apiUrl}/boards/${boardId}/columns/${columnId}/cards/${cardId}`, body, { headers: this.authHeaders() })
    );
  }

  async addComment(boardId: string, columnId: string, cardId: string, text: string): Promise<string> {
    const res = await firstValueFrom(
      this.http.post<{ id: string }>(
        `${environment.apiUrl}/boards/${boardId}/columns/${columnId}/cards/${cardId}/comments`,
        { text },
        { headers: this.authHeaders() }
      )
    );
    return res.id;
  }

  async deleteComment(boardId: string, columnId: string, cardId: string, commentId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(
        `${environment.apiUrl}/boards/${boardId}/columns/${columnId}/cards/${cardId}/comments/${commentId}`,
        { headers: this.authHeaders() }
      )
    );
  }

  async assignUser(boardId: string, columnId: string, cardId: string, userId: string): Promise<void> {
    await firstValueFrom(
      this.http.post(`${environment.apiUrl}/boards/${boardId}/columns/${columnId}/cards/${cardId}/assignees`, { userId }, { headers: this.authHeaders() })
    );
  }

  async unassignUser(boardId: string, columnId: string, cardId: string, userId: string): Promise<void> {
    await firstValueFrom(
      this.http.delete(`${environment.apiUrl}/boards/${boardId}/columns/${columnId}/cards/${cardId}/assignees/${userId}`, { headers: this.authHeaders() })
    );
  }
}