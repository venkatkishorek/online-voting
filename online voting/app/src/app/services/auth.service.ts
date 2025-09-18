import { Injectable, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { User, LoginCredentials, RegisterCredentials, AuthResponse, AuthState } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private users = signal<User[]>([]);
  private currentUser = signal<User | null>(null);
  private isAuthenticated = signal(false);

  // Computed signals
  public readonly users$ = computed(() => this.users());
  public readonly currentUser$ = computed(() => this.currentUser());
  public readonly isAuthenticated$ = computed(() => this.isAuthenticated());
  public readonly authState$ = computed(() => ({
    isAuthenticated: this.isAuthenticated(),
    user: this.currentUser(),
    token: this.getToken()
  }));

  constructor(private router: Router) {
    this.loadDataFromStorage();
    this.initializeDefaultUsers();
  }

  // Authentication methods
  login(credentials: LoginCredentials): AuthResponse {
    const user = this.users().find(u => 
      u.email === credentials.email && 
      u.password === credentials.password &&
      u.isActive
    );

    if (!user) {
      return {
        success: false,
        message: 'Invalid email or password'
      };
    }

    this.currentUser.set(user);
    this.isAuthenticated.set(true);
    this.saveDataToStorage();
    
    return {
      success: true,
      message: 'Login successful',
      user: user
    };
  }

  register(credentials: RegisterCredentials): AuthResponse {
    // Validation
    if (credentials.password !== credentials.confirmPassword) {
      return {
        success: false,
        message: 'Passwords do not match'
      };
    }

    if (credentials.password.length < 6) {
      return {
        success: false,
        message: 'Password must be at least 6 characters long'
      };
    }

    // Check if user already exists
    const existingUser = this.users().find(u => 
      u.email === credentials.email || u.username === credentials.username
    );

    if (existingUser) {
      return {
        success: false,
        message: 'User with this email or username already exists'
      };
    }

    // Create new user
    const newUser: User = {
      id: this.generateId(),
      username: credentials.username,
      email: credentials.email,
      password: credentials.password,
      role: credentials.role,
      createdAt: new Date(),
      isActive: true,
      hasVoted: []
    };

    this.users.update(users => [...users, newUser]);
    this.saveDataToStorage();

    return {
      success: true,
      message: 'Registration successful',
      user: newUser
    };
  }

  logout(): void {
    this.currentUser.set(null);
    this.isAuthenticated.set(false);
    this.saveDataToStorage();
    this.router.navigate(['/login']);
  }

  // User management
  updateUser(userId: string, updates: Partial<User>): boolean {
    const userIndex = this.users().findIndex(u => u.id === userId);
    if (userIndex === -1) return false;

    this.users.update(users => {
      const updatedUsers = [...users];
      updatedUsers[userIndex] = { ...updatedUsers[userIndex], ...updates };
      return updatedUsers;
    });

    // Update current user if it's the same user
    if (this.currentUser()?.id === userId) {
      this.currentUser.set({ ...this.currentUser()!, ...updates });
    }

    this.saveDataToStorage();
    return true;
  }

  deleteUser(userId: string): boolean {
    const userExists = this.users().some(u => u.id === userId);
    if (!userExists) return false;

    this.users.update(users => users.filter(u => u.id !== userId));
    
    // Logout if current user is deleted
    if (this.currentUser()?.id === userId) {
      this.logout();
    }

    this.saveDataToStorage();
    return true;
  }

  // Helper methods
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private getToken(): string | null {
    // In a real app, this would be a JWT token
    return this.isAuthenticated() ? 'mock-jwt-token' : null;
  }

  private loadDataFromStorage(): void {
    try {
      const usersData = localStorage.getItem('voting-users');
      const currentUserData = localStorage.getItem('voting-current-user');
      const isAuthData = localStorage.getItem('voting-is-authenticated');

      if (usersData) {
        const users = JSON.parse(usersData).map((user: any) => ({
          ...user,
          createdAt: new Date(user.createdAt)
        }));
        this.users.set(users);
      }

      if (currentUserData) {
        const user = {
          ...JSON.parse(currentUserData),
          createdAt: new Date(JSON.parse(currentUserData).createdAt)
        };
        this.currentUser.set(user);
      }

      if (isAuthData) {
        this.isAuthenticated.set(JSON.parse(isAuthData));
      }
    } catch (error) {
      console.error('Error loading auth data from storage:', error);
    }
  }

  private saveDataToStorage(): void {
    try {
      localStorage.setItem('voting-users', JSON.stringify(this.users()));
      if (this.currentUser()) {
        localStorage.setItem('voting-current-user', JSON.stringify(this.currentUser()));
      } else {
        localStorage.removeItem('voting-current-user');
      }
      localStorage.setItem('voting-is-authenticated', JSON.stringify(this.isAuthenticated()));
    } catch (error) {
      console.error('Error saving auth data to storage:', error);
    }
  }

  private initializeDefaultUsers(): void {
    if (this.users().length === 0) {
      const defaultUsers: User[] = [
        {
          id: 'admin-1',
          username: 'admin',
          email: 'admin@voting.com',
          password: 'admin123',
          role: 'admin',
          createdAt: new Date(),
          isActive: true,
          hasVoted: []
        },
        {
          id: 'user-1',
          username: 'demo_user',
          email: 'user@voting.com',
          password: 'user123',
          role: 'user',
          createdAt: new Date(),
          isActive: true,
          hasVoted: []
        }
      ];

      this.users.set(defaultUsers);
      this.saveDataToStorage();
    }
  }

  // Validation helpers
  validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  validatePassword(password: string): { isValid: boolean; message: string } {
    if (password.length < 6) {
      return { isValid: false, message: 'Password must be at least 6 characters long' };
    }
    if (password.length > 50) {
      return { isValid: false, message: 'Password must be less than 50 characters' };
    }
    return { isValid: true, message: '' };
  }

  validateUsername(username: string): { isValid: boolean; message: string } {
    if (username.length < 3) {
      return { isValid: false, message: 'Username must be at least 3 characters long' };
    }
    if (username.length > 20) {
      return { isValid: false, message: 'Username must be less than 20 characters' };
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return { isValid: false, message: 'Username can only contain letters, numbers, and underscores' };
    }
    return { isValid: true, message: '' };
  }

  // User management methods
  createUser(userData: Omit<User, 'id' | 'createdAt' | 'hasVoted'>): User {
    const newUser: User = {
      ...userData,
      id: this.generateId(),
      createdAt: new Date(),
      hasVoted: []
    };
    
    this.users.update(users => [...users, newUser]);
    this.saveDataToStorage();
    return newUser;
  }
}
