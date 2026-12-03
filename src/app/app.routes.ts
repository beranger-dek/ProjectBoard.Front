import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth-guard';

export const routes: Routes = [
    { 
        path: '',
         loadComponent: () => import('./features/landing/landing').then(m => m.Landing)
    },
    {
        path: 'register',
        loadComponent: () => import("./features/auth/register/register.component").then(f => f.RegisterComponent),
        title: "ProjectBoard | Register",
        canActivate: [guestGuard]
    },
    {
        path: 'login',
        loadComponent: () => import("./features/auth/login/login.component").then(f => f.LoginComponent),
        title: "ProjectBoard | Login",
        canActivate: [guestGuard]
    },
    {
        path: 'boards',
        loadComponent: () => import("./features/board/board-list/board-list").then(f => f.BoardList),
        title: "ProjectBoard | Board List",
        canActivate: [authGuard],
    },
    {
        path: 'boards/:boardId',
        loadComponent: () => import("./features/board/kanban-board/kanban-board").then(f => f.KanbanBoard),
        title: "ProjectBoard | Board",
        canActivate: [authGuard],
    },
    {
        path: 'mailbox',
        loadComponent: () => import('./features/mailbox/mailbox').then(m => m.Mailbox),
        title: "ProjectBoard | Mailbox",
        canActivate: [authGuard],
    },
    {
        path: 'settings',
        loadComponent: () => import('./features/settings/settings').then(m => m.Settings),
        title: "ProjectBoard | Settings",
        canActivate: [authGuard],
    },
    {
        path: 'calendar',
        loadComponent: () => import('./features/calendar/calendar').then(m => m.Calendar),
        title: "ProjectBoard | My Tasks",
        canActivate: [authGuard],
    },
];
