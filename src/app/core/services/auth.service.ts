import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';

interface StoredUser {
  email: string;
  password: string; // plain text ok, this is a mock only
  name: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly USERS_KEY = 'mock_users';
  private readonly SESSION_KEY = 'mock_session';

  currentUser = signal<{ email: string; name: string } | null>(this.loadSession());

  constructor(private router: Router) {}

  private loadSession() {
    const raw = localStorage.getItem(this.SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  private getUsers(): StoredUser[] {
    const raw = localStorage.getItem(this.USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  getAllUsers(): { email: string; name: string }[] {
    return this.getUsers().map((u) => ({ email: u.email, name: u.name }));
  }

  private saveUsers(users: StoredUser[]) {
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
  }

  register(name: string, email: string, password: string): Promise<void> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = this.getUsers();
        if (users.some(u => u.email === email)) {
          reject(new Error('An account with this email already exists.'));
          return;
        }
        users.push({ name, email, password });
        this.saveUsers(users);
        resolve();
      }, 600); // fake network delay
    });
  }

  login(email: string, password: string): Promise<void> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const users = this.getUsers();
        const match = users.find(u => u.email === email && u.password === password);
        if (!match) {
          reject(new Error('Invalid email or password.'));
          return;
        }
        const session = { email: match.email, name: match.name };
        localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
        this.currentUser.set(session);
        resolve();
      }, 600);
    });
  }

  logout() {
    localStorage.removeItem(this.SESSION_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }
}