import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { MessageService } from '@openng/optimus-ui/api';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { InviteService } from '../../../core/services/invite.service';
import { UiService } from '../../../core/services/ui.service';
import { HostListener } from '@angular/core';

const AVATAR_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ButtonModule, InputTextModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar implements OnInit {
  avatarColors = AVATAR_COLORS;

  profilePopoverOpen = false;
  nameDraft = '';
  colorDraft = '';

  constructor(
    public auth: AuthService,
    public theme: ThemeService,
    public inviteService: InviteService,
    public ui: UiService,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.inviteService.getMyInvites();
  }
  
  @HostListener('document:click')
  onDocumentClick() {
    if (this.profilePopoverOpen) {
      this.profilePopoverOpen = false;
      this.cdr.markForCheck();
    }
  }

  getInitials(name: string): string {
    return name.split(' ').map((p) => p[0]).join('').toUpperCase();
  }

  openProfilePopover(event: Event) {
    event.stopPropagation();
    const user = this.auth.currentUser();
    if (!user) return;
    this.nameDraft = user.name;
    this.colorDraft = user.avatarColor;
    this.profilePopoverOpen = true;
    this.cdr.markForCheck();
  }

  closeProfilePopover() {
    this.profilePopoverOpen = false;
    this.cdr.markForCheck();
  }

  stopClickPropagation(event: Event) {
    event.stopPropagation();
  }

  async saveProfile() {
    const name = this.nameDraft.trim();
    if (!name) return;

    try {
      await this.auth.updateProfile(name, this.colorDraft);
      this.profilePopoverOpen = false;
      this.cdr.markForCheck();
      this.messageService.add({ severity: 'success', summary: 'Profile updated', life: 2000 });
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to update profile', life: 2500 });
      this.cdr.markForCheck();
    }
  }
}