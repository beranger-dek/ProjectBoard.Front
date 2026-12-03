import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { MessageService } from '@openng/optimus-ui/api';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';

const AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, InputTextModule],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings implements OnInit {
  avatarColors = AVATAR_COLORS;

  nameDraft = '';
  colorDraft = '';
  savingProfile = false;

  emailNotificationsEnabled = true;
  savingNotifications = false;

  constructor(
    public auth: AuthService,
    public theme: ThemeService,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    const user = this.auth.currentUser();
    if (!user) return;
    this.nameDraft = user.name;
    this.colorDraft = user.avatarColor;
    this.emailNotificationsEnabled = user.emailNotificationsEnabled;
  }

  getInitials(name: string): string {
    return name.split(' ').map((p) => p[0]).join('').toUpperCase();
  }

  async saveProfile() {
    const name = this.nameDraft.trim();
    if (!name) return;

    this.savingProfile = true;
    this.cdr.markForCheck();

    try {
      await this.auth.updateProfile(name, this.colorDraft);
      this.messageService.add({ severity: 'success', summary: 'Profile updated', life: 2000 });
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to update profile', life: 2500 });
    } finally {
      this.savingProfile = false;
      this.cdr.markForCheck();
    }
  }

  async toggleEmailNotifications() {
    const next = !this.emailNotificationsEnabled;
    this.emailNotificationsEnabled = next;
    this.savingNotifications = true;
    this.cdr.markForCheck();

    try {
      await this.auth.updateNotificationPreferences(next);
      this.messageService.add({
        severity: 'success',
        summary: next ? 'Email notifications enabled' : 'Email notifications disabled',
        life: 2000,
      });
    } catch {
      // revert on failure
      this.emailNotificationsEnabled = !next;
      this.messageService.add({ severity: 'error', summary: 'Failed to update notification preferences', life: 2500 });
    } finally {
      this.savingNotifications = false;
      this.cdr.markForCheck();
    }
  }
}
