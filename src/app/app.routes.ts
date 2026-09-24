import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth-guard';

export const routes: Routes = [
    {
        path: '', 
        redirectTo: 'login',
        pathMatch: 'full',
    },
    {
        path: 'register',
        loadComponent: () => import("./features/auth/register/register.component").then(f => f.RegisterComponent),
        title: "ProjectBoard | Inscription",
        canActivate: [guestGuard]
    },
    {
        path: 'login',
        loadComponent: () => import("./features/auth/login/login.component").then(f => f.LoginComponent),
        title: "ProjectBoard | Login",
        canActivate: [guestGuard]
    },
    {
        path: 'dashboard',
        loadComponent: () => import("./features/dashboard/dashboard.component").then(f => f.DashboardComponent),
        title: "ProjectBoard | Dashboard",
        canActivate: [authGuard],
    }
];
