import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { MessageService } from '@openng/optimus-ui/api';
import { InviteService } from '../../core/services/invite.service';
import { Invite } from '../../core/models/invite.model';

@Component({
  selector: 'app-mailbox',
  standalone: true,
  imports: [CommonModule, ButtonModule],
  templateUrl: './mailbox.html',
  styleUrl: './mailbox.css',
})
export class Mailbox implements OnInit {
  invites: Invite[] = [];
  loading = true;

  constructor(
    private inviteService: InviteService,
    private router: Router,
    private messageService: MessageService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.refresh();
  }

  private async refresh() {
    this.loading = true;
    this.invites = await this.inviteService.getMyInvites();
    this.loading = false;
    this.cdr.markForCheck();
  }

  async respond(invite: Invite, accept: boolean) {
    try {
      await this.inviteService.respondToInvite(invite.id, accept);
      this.invites = this.invites.filter((i) => i.id !== invite.id);
      this.cdr.markForCheck();

      if (accept) {
        this.messageService.add({ severity: 'success', summary: 'Invite accepted', detail: `You joined "${invite.boardName}"`, life: 2500 });
      } else {
        this.messageService.add({ severity: 'info', summary: 'Invite declined', life: 2000 });
      }
    } catch {
      this.messageService.add({ severity: 'error', summary: 'Failed to respond to invite', life: 2500 });
      this.cdr.markForCheck();
    }
  }

  openBoard(invite: Invite) {
    this.router.navigate(['/boards', invite.boardId]);
  }
}