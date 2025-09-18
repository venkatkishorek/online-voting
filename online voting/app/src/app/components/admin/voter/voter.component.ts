import { Component, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { User } from '../../../models/auth.model';

@Component({
  selector: 'app-voter',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './voter.component.html',
  styleUrls: ['./voter.component.css']
})
export class VoterComponent implements OnInit {
  public searchTerm = signal('');
  public filterRole = signal<'all' | 'admin' | 'user'>('all');
  public filterStatus = signal<'all' | 'active' | 'inactive'>('all');
  public sortBy = signal<'name' | 'email' | 'createdAt' | 'votes'>('name');
  public sortOrder = signal<'asc' | 'desc'>('asc');
  public selectedVoter = signal<User | null>(null);
  public showVoterForm = signal(false);
  public isEditing = signal(false);
  public isLoading = signal(false);
  public successMessage = signal('');
  public errorMessage = signal('');

  // Form data
  public formData = signal({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'user' as 'admin' | 'user',
    isActive: true
  });

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    // Effect to clear messages when form is reset
    effect(() => {
      this.showVoterForm();
      if (!this.showVoterForm()) {
        this.clearMessages();
      }
    });
  }

  ngOnInit(): void {
    // Check if user is authenticated and is admin
    if (!this.authService.isAuthenticated$()) {
      this.router.navigate(['/login']);
      return;
    }

    const currentUser = this.authService.currentUser$();
    if (!currentUser || currentUser.role !== 'admin') {
      this.router.navigate(['/admin']);
      return;
    }
  }

  // Computed properties
  public readonly allVoters = computed(() => this.authService.users$());
  
  public readonly filteredVoters = computed(() => {
    const voters = this.allVoters();
    const search = this.searchTerm().toLowerCase();
    const role = this.filterRole();
    const status = this.filterStatus();
    const sortBy = this.sortBy();
    const sortOrder = this.sortOrder();
    
    let filtered = voters.filter(voter => {
      const matchesSearch = voter.username.toLowerCase().includes(search) || 
                           voter.email.toLowerCase().includes(search);
      
      const matchesRole = role === 'all' || voter.role === role;
      const matchesStatus = status === 'all' || 
                           (status === 'active' && voter.isActive) ||
                           (status === 'inactive' && !voter.isActive);
      
      return matchesSearch && matchesRole && matchesStatus;
    });

    // Sort the results
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.username;
          bValue = b.username;
          break;
        case 'email':
          aValue = a.email;
          bValue = b.email;
          break;
        case 'createdAt':
          aValue = a.createdAt;
          bValue = b.createdAt;
          break;
        case 'votes':
          aValue = a.hasVoted.length;
          bValue = b.hasVoted.length;
          break;
        default:
          aValue = a.username;
          bValue = b.username;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  });

  public readonly totalVoters = computed(() => this.filteredVoters().length);
  public readonly activeVoters = computed(() => 
    this.filteredVoters().filter(voter => voter.isActive).length
  );
  public readonly adminVoters = computed(() => 
    this.filteredVoters().filter(voter => voter.role === 'admin').length
  );
  public readonly userVoters = computed(() => 
    this.filteredVoters().filter(voter => voter.role === 'user').length
  );

  // Event handlers
  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onFilterRoleChange(value: string): void {
    this.filterRole.set(value as 'all' | 'admin' | 'user');
  }

  onFilterStatusChange(value: string): void {
    this.filterStatus.set(value as 'all' | 'active' | 'inactive');
  }

  onSortByChange(value: string): void {
    this.sortBy.set(value as 'name' | 'email' | 'createdAt' | 'votes');
  }

  onSortOrderChange(value: string): void {
    this.sortOrder.set(value as 'asc' | 'desc');
  }

  onAddVoter(): void {
    this.resetForm();
    this.isEditing.set(false);
    this.showVoterForm.set(true);
    this.selectedVoter.set(null);
  }

  onEditVoter(voter: User): void {
    this.selectedVoter.set(voter);
    this.isEditing.set(true);
    this.showVoterForm.set(true);
    this.populateForm(voter);
  }

  onViewVoter(voter: User): void {
    this.selectedVoter.set(voter);
    this.showVoterForm.set(false);
  }

  onDeleteVoter(voter: User): void {
    if (confirm(`Are you sure you want to delete voter "${voter.username}"?`)) {
      this.isLoading.set(true);
      this.clearMessages();

      // Simulate API delay
      setTimeout(() => {
        const success = this.authService.deleteUser(voter.id);
        
        if (success) {
          this.successMessage.set('Voter deleted successfully!');
          this.selectedVoter.set(null);
        } else {
          this.errorMessage.set('Failed to delete voter. Please try again.');
        }
        
        this.isLoading.set(false);
      }, 1000);
    }
  }

  onToggleVoterStatus(voter: User): void {
    this.isLoading.set(true);
    this.clearMessages();

    // Simulate API delay
    setTimeout(() => {
      const success = this.authService.updateUser(voter.id, { isActive: !voter.isActive });
      
      if (success) {
        this.successMessage.set(`Voter ${voter.isActive ? 'deactivated' : 'activated'} successfully!`);
      } else {
        this.errorMessage.set('Failed to update voter status. Please try again.');
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  onFormFieldChange(field: string, value: any): void {
    this.formData.update(data => ({ ...data, [field]: value }));
    this.clearMessages();
  }

  onSubmitForm(): void {
    const form = this.formData();
    
    // Validation
    if (!form.username.trim()) {
      this.errorMessage.set('Username is required');
      return;
    }

    if (!form.email.trim()) {
      this.errorMessage.set('Email is required');
      return;
    }

    if (!this.authService.validateEmail(form.email)) {
      this.errorMessage.set('Please enter a valid email address');
      return;
    }

    if (!this.isEditing() && !form.password.trim()) {
      this.errorMessage.set('Password is required');
      return;
    }

    if (form.password && form.password !== form.confirmPassword) {
      this.errorMessage.set('Passwords do not match');
      return;
    }

    if (form.password) {
      const passwordValidation = this.authService.validatePassword(form.password);
      if (!passwordValidation.isValid) {
        this.errorMessage.set(passwordValidation.message);
        return;
      }
    }

    const usernameValidation = this.authService.validateUsername(form.username);
    if (!usernameValidation.isValid) {
      this.errorMessage.set(usernameValidation.message);
      return;
    }

    this.isLoading.set(true);
    this.clearMessages();

    // Simulate API delay
    setTimeout(() => {
      if (this.isEditing()) {
        this.updateVoter();
      } else {
        this.createVoter();
      }
    }, 1000);
  }

  onCancelForm(): void {
    this.showVoterForm.set(false);
    this.selectedVoter.set(null);
    this.resetForm();
    this.clearMessages();
  }

  onBackToList(): void {
    this.selectedVoter.set(null);
    this.showVoterForm.set(false);
  }

  // Private methods
  private createVoter(): void {
    const form = this.formData();
    
    // Check if user already exists
    const existingUser = this.authService.users$().find(u => 
      u.email === form.email || u.username === form.username
    );

    if (existingUser) {
      this.errorMessage.set('User with this email or username already exists');
      this.isLoading.set(false);
      return;
    }

    // Create new user using AuthService
    const newUser = this.authService.createUser({
      username: form.username,
      email: form.email,
      password: form.password,
      role: form.role,
      isActive: form.isActive
    });
    
    this.successMessage.set('Voter created successfully!');
    this.showVoterForm.set(false);
    this.resetForm();
    this.isLoading.set(false);
  }

  private updateVoter(): void {
    const form = this.formData();
    const voter = this.selectedVoter();
    
    if (!voter) {
      this.errorMessage.set('No voter selected for update');
      this.isLoading.set(false);
      return;
    }

    // Check if email/username is taken by another user
    const existingUser = this.authService.users$().find(u => 
      u.id !== voter.id && (u.email === form.email || u.username === form.username)
    );

    if (existingUser) {
      this.errorMessage.set('Email or username is already taken by another user');
      this.isLoading.set(false);
      return;
    }

    // Update user
    const updates: Partial<User> = {
      username: form.username,
      email: form.email,
      role: form.role,
      isActive: form.isActive
    };

    if (form.password) {
      updates.password = form.password;
    }

    const success = this.authService.updateUser(voter.id, updates);
    
    if (success) {
      this.successMessage.set('Voter updated successfully!');
      this.showVoterForm.set(false);
      this.resetForm();
    } else {
      this.errorMessage.set('Failed to update voter. Please try again.');
    }
    
    this.isLoading.set(false);
  }

  private populateForm(voter: User): void {
    this.formData.set({
      username: voter.username,
      email: voter.email,
      password: '',
      confirmPassword: '',
      role: voter.role,
      isActive: voter.isActive
    });
  }

  private resetForm(): void {
    this.formData.set({
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'user',
      isActive: true
    });
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  // Helper methods for template
  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }

  getVoterStatus(voter: User): { status: string; color: string; icon: string } {
    if (!voter.isActive) {
      return { status: 'Inactive', color: '#e53e3e', icon: '⏸️' };
    }
    
    return { status: 'Active', color: '#38a169', icon: '🟢' };
  }

  getRoleDisplayName(role: string): string {
    return role === 'admin' ? 'Administrator' : 'Voter';
  }

  getRoleIcon(role: string): string {
    return role === 'admin' ? '👑' : '👤';
  }
}
