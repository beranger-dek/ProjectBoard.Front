export type Priority = 'low' | 'medium' | 'high';

export interface Comment {
  id: number;
  authorName: string;
  text: string;
  createdAt: number; // epoch ms
}

export interface Card {
  id: number;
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
  cards: Card[];
  newCardTitle: string;
  showInput: boolean;
}

export interface Board {
  id: string;
  name: string;
  columns: Column[];
  createdAt: number;
  activity: ActivityEntry[];
}

export interface ActivityEntry {
  id: number;
  message: string;
  authorName: string;
  createdAt: number;
}