import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

interface ApiUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

interface AuthResult {
  token: string;
  user: { id: string; name: string; email: string; avatarColor: string };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private readonly SESSION_KEY = 'auth_session';

  currentUser = signal<{ id: string; email: string; name: string; avatarColor: string } | null>(this.loadSession());

  constructor(private http: HttpClient, private router: Router) {}

  async getAllUsers(): Promise<{ id: string; email: string; name: string; avatarColor: string }[]> {
    const token = this.getToken();
    const users = await firstValueFrom(
      this.http.get<ApiUser[]>(`${environment.apiUrl}/users`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    );
    return users.map((u) => ({ id: u.id, email: u.email, name: u.name, avatarColor: u.avatarColor }));
  }

  private loadSession() {
    const raw = localStorage.getItem(this.SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  async register(name: string, email: string, password: string): Promise<void> {
    const result = await firstValueFrom(
      this.http.post<AuthResult>(`${environment.apiUrl}/auth/register`, { name, email, password })
    );
    this.persistSession(result);
  }

  async login(email: string, password: string): Promise<void> {
    const result = await firstValueFrom(
      this.http.post<AuthResult>(`${environment.apiUrl}/auth/login`, { email, password })
    );
    this.persistSession(result);
  }

  async updateProfile(name: string, avatarColor: string): Promise<void> {
    await firstValueFrom(
      this.http.patch(
        `${environment.apiUrl}/users/me`,
        { name, avatarColor },
        { headers: { Authorization: `Bearer ${this.getToken()}` } }
      )
    );

    const current = this.currentUser();
    if (current) {
      const updated = { ...current, name, avatarColor };
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(updated));
      this.currentUser.set(updated);
    }
  }

  private persistSession(result: AuthResult) {
    localStorage.setItem(this.TOKEN_KEY, result.token);
    const session = {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      avatarColor: result.user.avatarColor,
    };
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
    this.currentUser.set(session);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  logout() {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.SESSION_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/']);
  }
}