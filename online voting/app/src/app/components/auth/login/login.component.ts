import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { LoginCredentials } from '../../../models/auth.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  public credentials = signal<LoginCredentials>({
    email: '',
    password: ''
  });

  public isLoading = signal(false);
  public errorMessage = signal('');
  public showPassword = signal(false);

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Redirect if already authenticated based on role
    if (this.authService.isAuthenticated$()) {
      const user = this.authService.currentUser$();
      if (user) {
        if (user.role === 'admin') {
          this.router.navigate(['/admin']);
        } else if (user.role === 'user') {
          this.router.navigate(['/user']);
        }
      }
    }
  }

  onEmailChange(value: string): void {
    this.credentials.update(creds => ({ ...creds, email: value }));
    this.clearError();
  }

  onPasswordChange(value: string): void {
    this.credentials.update(creds => ({ ...creds, password: value }));
    this.clearError();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(show => !show);
  }

  onSubmit(): void {
    const creds = this.credentials();
    
    // Validation
    if (!creds.email.trim()) {
      this.errorMessage.set('Email is required');
      return;
    }

    if (!creds.password.trim()) {
      this.errorMessage.set('Password is required');
      return;
    }

    if (!this.authService.validateEmail(creds.email)) {
      this.errorMessage.set('Please enter a valid email address');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    // Simulate API delay
    setTimeout(() => {
      const response = this.authService.login(creds);
      
      if (response.success) {
        // Redirect based on user role
        const user = this.authService.currentUser$();
        if (user) {
          if (user.role === 'admin') {
            this.router.navigate(['/admin']);
          } else if (user.role === 'user') {
            this.router.navigate(['/user']);
          }
        }
      } else {
        this.errorMessage.set(response.message);
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }

  goToUserPanel(): void {
    this.router.navigate(['/user']);
  }

  private clearError(): void {
    if (this.errorMessage()) {
      this.errorMessage.set('');
    }
  }

  // Demo credentials for quick testing
  fillDemoCredentials(role: 'admin' | 'user'): void {
    if (role === 'admin') {
      this.credentials.set({
        email: 'admin@voting.com',
        password: 'admin123'
      });
    } else {
      this.credentials.set({
        email: 'user@voting.com',
        password: 'user123'
      });
    }
    this.clearError();
  }
}
