import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { Invite } from '../models/invite.model';

@Injectable({ providedIn: 'root' })
export class InviteService {
  pendingCount = signal(0);

  constructor(private http: HttpClient, private auth: AuthService) {}

  private authHeaders() {
    return { Authorization: `Bearer ${this.auth.getToken()}` };
  }

  async createInvite(boardId: string, email: string): Promise<void> {
    await firstValueFrom(
      this.http.post(`${environment.apiUrl}/boards/${boardId}/invites`, { email }, { headers: this.authHeaders() })
    );
  }

  async getMyInvites(): Promise<Invite[]> {
    const raw = await firstValueFrom(
      this.http.get<any[]>(`${environment.apiUrl}/invites`, { headers: this.authHeaders() })
    );
    const invites = raw.map((i) => ({
      id: i.id,
      boardId: i.boardId,
      boardName: i.boardName,
      invitedByName: i.invitedByName,
      createdAt: new Date(i.createdAt).getTime(),
    }));
    this.pendingCount.set(invites.length);
    return invites;
  }

  async respondToInvite(inviteId: string, accept: boolean): Promise<void> {
    await firstValueFrom(
      this.http.post(`${environment.apiUrl}/invites/${inviteId}/respond`, { accept }, { headers: this.authHeaders() })
    );
    this.pendingCount.update((n) => Math.max(0, n - 1));
  }
}