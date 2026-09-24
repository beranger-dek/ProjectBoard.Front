import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from '@openng/optimus-ui/button';
import { AuthService } from '../../core/services/auth.service';
import { KanbanBoard } from '../board/kanban-board/kanban-board';

@Component({
  standalone: true,
  imports: [CommonModule, ButtonModule, KanbanBoard],
  selector: 'app-dashboard.component',
  styleUrl: './dashboard.component.css',
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent {
  constructor(public auth: AuthService) {}
}
