export type Priority = 'low' | 'medium' | 'high';

export interface Card {
  id: number;
  title: string;
  description: string;
  dueDate: Date | null;
  priority: Priority;
  assigneeIds: string[];
  colorId: string;
}

export interface Column {
  id: string;
  title: string;
  cards: Card[];
  newCardTitle: string;
  showInput: boolean;
}