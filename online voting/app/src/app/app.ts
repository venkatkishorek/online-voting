import { Component, signal, computed, OnInit, effect } from '@angular/core';
import { RouterOutlet, RouterModule, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { VotingService } from './services/voting.service';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterModule, CommonModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('Online Voting & Polling System');

  public readonly isAuthenticated$ = computed(() => this.authService.isAuthenticated$());
  public readonly currentUser$ = computed(() => this.authService.currentUser$());
  public readonly isAdmin$ = computed(() => this.currentUser$()?.role === 'admin');
  public readonly isUser$ = computed(() => this.currentUser$()?.role === 'user');

  constructor(
    public votingService: VotingService,
    public authService: AuthService,
    private router: Router
  ) {
    // Redirect based on user role after authentication
    effect(() => {
      const isAuth = this.isAuthenticated$();
      if (isAuth) {
        const user = this.currentUser$();
        if (user) {
          if (user.role === 'admin') {
            this.router.navigate(['/admin']);
          } else if (user.role === 'user') {
            this.router.navigate(['/user']);
          }
        }
      }
    });
  }

  ngOnInit(): void {
    // Initial redirect if already authenticated
    if (this.isAuthenticated$()) {
      const user = this.currentUser$();
      if (user) {
        if (user.role === 'admin') {
          this.router.navigate(['/admin']);
        } else if (user.role === 'user') {
          this.router.navigate(['/user']);
        }
      }
    }
  }
}
