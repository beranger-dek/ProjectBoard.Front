import { Component, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { InviteService } from '../../../core/services/invite.service';
import { UiService } from '../../../core/services/ui.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, ButtonModule],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar implements OnInit {
  constructor(
    public auth: AuthService,
    public theme: ThemeService,
    public inviteService: InviteService,
    public ui: UiService
  ) {}

  async ngOnInit() {
    await this.inviteService.getMyInvites();
  }

  getInitials(name: string): string {
    return name.split(' ').map((p) => p[0]).join('').toUpperCase();
  }
}