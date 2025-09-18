import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { RegisterCredentials } from '../../../models/auth.model';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent implements OnInit {
  public credentials = signal<RegisterCredentials>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'user'
  });

  public isLoading = signal(false);
  public errorMessage = signal('');
  public showPassword = signal(false);
  public showConfirmPassword = signal(false);
  public validationErrors = signal<Record<string, string>>({});

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Redirect if already authenticated
    if (this.authService.isAuthenticated$()) {
      this.router.navigate(['/user/dashboard']);
    }
  }

  onUsernameChange(value: string): void {
    this.credentials.update(creds => ({ ...creds, username: value }));
    this.validateField('username', value);
  }

  onEmailChange(value: string): void {
    this.credentials.update(creds => ({ ...creds, email: value }));
    this.validateField('email', value);
  }

  onPasswordChange(value: string): void {
    this.credentials.update(creds => ({ ...creds, password: value }));
    this.validateField('password', value);
    this.validateConfirmPassword();
  }

  onConfirmPasswordChange(value: string): void {
    this.credentials.update(creds => ({ ...creds, confirmPassword: value }));
    this.validateConfirmPassword();
  }

  onRoleChange(value: 'admin' | 'user'): void {
    this.credentials.update(creds => ({ ...creds, role: value }));
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(show => !show);
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword.update(show => !show);
  }

  onSubmit(): void {
    const creds = this.credentials();
    
    // Clear previous errors
    this.errorMessage.set('');
    this.validationErrors.set({});

    // Validate all fields
    const usernameValidation = this.authService.validateUsername(creds.username);
    const emailValidation = this.authService.validateEmail(creds.email);
    const passwordValidation = this.authService.validatePassword(creds.password);

    let hasErrors = false;
    const errors: Record<string, string> = {};

    if (!usernameValidation.isValid) {
      errors['username'] = usernameValidation.message;
      hasErrors = true;
    }

    if (!emailValidation) {
      errors['email'] = 'Please enter a valid email address';
      hasErrors = true;
    }

    if (!passwordValidation.isValid) {
      errors['password'] = passwordValidation.message;
      hasErrors = true;
    }

    if (creds.password !== creds.confirmPassword) {
      errors['confirmPassword'] = 'Passwords do not match';
      hasErrors = true;
    }

    if (hasErrors) {
      this.validationErrors.set(errors);
      return;
    }

    this.isLoading.set(true);

    // Simulate API delay
    setTimeout(() => {
      const response = this.authService.register(creds);
      
      if (response.success) {
        // Registration successful → navigate to login page
        this.router.navigate(['/login']);
      } else {
        this.errorMessage.set(response.message);
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  goToDashboard(): void {
    this.router.navigate(['/user/dashboard']);
  }

  private validateField(field: string, value: string): void {
    const errors = { ...this.validationErrors() };
    
    switch (field) {
      case 'username':
        const usernameValidation = this.authService.validateUsername(value);
        if (usernameValidation.isValid) {
          delete errors['username'];
        } else {
          errors['username'] = usernameValidation.message;
        }
        break;
      case 'email':
        if (this.authService.validateEmail(value)) {
          delete errors['email'];
        } else {
          errors['email'] = 'Please enter a valid email address';
        }
        break;
      case 'password':
        const passwordValidation = this.authService.validatePassword(value);
        if (passwordValidation.isValid) {
          delete errors['password'];
        } else {
          errors['password'] = passwordValidation.message;
        }
        break;
    }
    
    this.validationErrors.set(errors);
  }

  private validateConfirmPassword(): void {
    const creds = this.credentials();
    const errors = { ...this.validationErrors() };
    
    if (creds.password !== creds.confirmPassword) {
      errors['confirmPassword'] = 'Passwords do not match';
    } else {
      delete errors['confirmPassword'];
    }
    
    this.validationErrors.set(errors);
  }
}
