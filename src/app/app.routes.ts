import { Routes } from '@angular/router';

import { authMatchGuard } from './core/guards/auth.guard';
import { allRolesGuard } from './core/guards/role.guard';
import { adminOnlyGuard } from './core/guards/role.guard';

export const routes: Routes = [
    {
        path: 'auth',
        loadChildren: () => import('./auth/auth.module').then((m) => m.AuthModule)
    },
    {
        path: 'students',
        canMatch: [authMatchGuard, allRolesGuard],
        loadChildren: () => import('./students/students.module').then((m) => m.StudentsModule)
    },
    {
        path: 'classes',
        canMatch: [authMatchGuard, allRolesGuard],
        loadChildren: () => import('./classes/classes.module').then((m) => m.ClassesModule)
    },
    {
        path: 'courses',
        canMatch: [authMatchGuard, allRolesGuard],
        loadChildren: () => import('./courses/courses.module').then((m) => m.CoursesModule)
    },
    {
        path: 'chat',
        loadComponent: () => import('./chat/chat.component').then(m => m.ChatComponent)
    },
    {
        path: 'chat/:otherUserId',
        loadComponent: () => import('./chat/chat.component').then(m => m.ChatComponent)
    },
    {
        path: 'unauthorized',
        loadComponent: () => import('./shared/components/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
    },
    {
        path: 'admin/add-user',
        canMatch: [authMatchGuard, adminOnlyGuard],
        loadComponent: () => import('./admin/add-user/add-user.component').then(m => m.AddUserComponent)
    },
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'auth'
    },
    {
        path: '**',
        redirectTo: 'auth'
    }
];
