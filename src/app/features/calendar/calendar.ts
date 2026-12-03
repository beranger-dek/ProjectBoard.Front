import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService, UpcomingCard } from '../../core/services/auth.service';

interface CalendarDay {
  date: Date;
  inMonth: boolean;
  isToday: boolean;
  cards: UpcomingCard[];
}

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './calendar.html',
  styleUrl: './calendar.css',
})
export class Calendar implements OnInit {
  loading = true;
  cards: UpcomingCard[] = [];

  viewMonth = this.startOfMonth(new Date());
  weeks: CalendarDay[][] = [];

  selectedDate: Date | null = null;
  selectedDayCards: UpcomingCard[] = [];

  readonly weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  constructor(
    private auth: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.refresh();
  }

  private async refresh() {
    this.loading = true;
    this.cdr.markForCheck();
    try {
      this.cards = await this.auth.getUpcomingCards();
    } catch {
      this.cards = [];
    }
    this.buildGrid();
    this.loading = false;
    this.cdr.markForCheck();
  }

  get monthLabel(): string {
    return this.viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  prevMonth() {
    const d = new Date(this.viewMonth);
    d.setMonth(d.getMonth() - 1);
    this.viewMonth = d;
    this.selectedDate = null;
    this.selectedDayCards = [];
    this.buildGrid();
  }

  nextMonth() {
    const d = new Date(this.viewMonth);
    d.setMonth(d.getMonth() + 1);
    this.viewMonth = d;
    this.selectedDate = null;
    this.selectedDayCards = [];
    this.buildGrid();
  }

  goToday() {
    this.viewMonth = this.startOfMonth(new Date());
    this.buildGrid();
    this.selectDay(new Date());
  }

  selectDay(date: Date) {
    this.selectedDate = date;
    this.selectedDayCards = this.cardsForDay(date);
    this.cdr.markForCheck();
  }

  openCard(card: UpcomingCard) {
    this.router.navigate(['/boards', card.boardId]);
  }

  trackByCard(_index: number, card: UpcomingCard): string {
    return card.cardId;
  }

  private cardsForDay(date: Date): UpcomingCard[] {
    return this.cards
      .filter((c) => this.isSameDay(c.dueDate, date))
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  }

  private isSameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  private startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  private buildGrid() {
    const year = this.viewMonth.getFullYear();
    const month = this.viewMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);

    // Monday-first offset: JS getDay() is 0=Sun..6=Sat
    const jsDay = firstOfMonth.getDay();
    const offset = (jsDay + 6) % 7;

    const gridStart = new Date(year, month, 1 - offset);
    const today = new Date();

    const days: CalendarDay[] = [];
    for (let i = 0; i < 42; i++) {
      const date = new Date(gridStart);
      date.setDate(gridStart.getDate() + i);
      days.push({
        date,
        inMonth: date.getMonth() === month,
        isToday: this.isSameDay(date, today),
        cards: this.cardsForDay(date),
      });
    }

    this.weeks = [];
    for (let w = 0; w < 6; w++) {
      this.weeks.push(days.slice(w * 7, w * 7 + 7));
    }
  }
}
