export type Priority = 'low' | 'medium' | 'high';

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: number;
}

export interface Card {
  id: string;
  title: string;
  description: string;
  dueDate: Date | null;
  priority: Priority;
  assigneeIds: string[];
  colorId: string;
  comments: Comment[];
}

export interface Column {
  id: string;
  title: string;
  isFixed: boolean;
  cards: Card[];
  newCardTitle: string;
  showInput: boolean;
}

export interface ActivityEntry {
  id: string;
  message: string;
  authorName: string;
  createdAt: number;
}

export interface Board {
  id: string;
  name: string;
  columns: Column[];
  activity: ActivityEntry[];
  createdAt: number;
}

export interface BoardSummary {
  id: string;
  name: string;
  columnCount: number;
  cardCount: number;
  createdAt: number;
}