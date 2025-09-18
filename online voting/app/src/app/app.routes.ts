import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./components/landing/landing.component').then(m => m.LandingComponent) },
  { path: 'login', loadComponent: () => import('./components/auth/login/login.component').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./components/auth/register/register.component').then(m => m.RegisterComponent) },
  { path: 'admin', loadComponent: () => import('./components/admin/admin.component').then(m => m.AdminComponent) },
  { path: 'admin/audit-log', loadComponent: () => import('./components/admin/audit-log/audit-log.component').then(m => m.AuditLogComponent) },
  { path: 'admin/candidates', loadComponent: () => import('./components/admin/candidate/candidate.component').then(m => m.CandidateComponent) },
  { path: 'admin/elections', loadComponent: () => import('./components/admin/election/election.component').then(m => m.ElectionComponent) },
  { path: 'admin/otp-verification', loadComponent: () => import('./components/admin/otp-verification/otp-verification.component').then(m => m.OtpVerificationComponent) },
  { path: 'admin/vote', loadComponent: () => import('./components/admin/vote/vote.component').then(m => m.VoteComponent) },
  { path: 'admin/voter', loadComponent: () => import('./components/admin/voter/voter.component').then(m => m.VoterComponent) },
  { path: 'user', redirectTo: '/user/dashboard', pathMatch: 'full' },
  { path: 'user/dashboard', loadComponent: () => import('./components/user/userdashboard/userdashboard.component').then(m => m.UserdashboardComponent) },
  { path: 'user/profile', loadComponent: () => import('./components/user/userprofile/userprofile.component').then(m => m.UserprofileComponent) },
  { path: 'user/history', loadComponent: () => import('./components/user/uservotinghistory/uservotinghistory.component').then(m => m.UservotinghistoryComponent) },
  { path: 'user/notifications', loadComponent: () => import('./components/user/usernotifications/usernotifications.component').then(m => m.UsernotificationsComponent) },
  { path: 'user/settings', loadComponent: () => import('./components/user/usersettings/usersettings.component').then(m => m.UsersettingsComponent) },
  { path: 'user/vote', loadComponent: () => import('./components/user/uservote/uservote.component').then(m => m.UservoteComponent) },
  { path: '**', redirectTo: '/login' }
];
