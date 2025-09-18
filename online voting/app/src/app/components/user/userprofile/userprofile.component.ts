import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../../services/voting.service';

interface UserProfile {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  dateOfBirth: string;
  profileImage: string;
  bio: string;
  preferences: {
    notifications: boolean;
    emailUpdates: boolean;
    smsUpdates: boolean;
  };
  createdAt: Date;
  lastUpdated: Date;
}

@Component({
  selector: 'app-userprofile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './userprofile.component.html',
  styleUrls: ['./userprofile.component.css']
})
export class UserprofileComponent implements OnInit {
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());
  
  // Profile form signals
  public isEditing = signal(false);
  public isLoading = signal(false);
  public showSuccessMessage = signal(false);
  public showErrorMessage = signal(false);
  public message = signal('');
  
  // Profile data signals
  public profile = signal<UserProfile>({
    id: '',
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    dateOfBirth: '',
    profileImage: '',
    bio: '',
    preferences: {
      notifications: true,
      emailUpdates: true,
      smsUpdates: false
    },
    createdAt: new Date(),
    lastUpdated: new Date()
  });

  // Form validation signals
  public formErrors = signal<{[key: string]: string}>({});

  constructor(private votingService: VotingService) {}

  ngOnInit(): void {
    this.loadUserProfile();
  }

  private loadUserProfile(): void {
    const user = this.currentUser$();
    if (user) {
      this.profile.set({
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        zipCode: user.zipCode || '',
        dateOfBirth: user.dateOfBirth || '',
        profileImage: user.profileImage || '',
        bio: user.bio || '',
        preferences: {
          notifications: user.preferences?.notifications ?? true,
          emailUpdates: user.preferences?.emailUpdates ?? true,
          smsUpdates: user.preferences?.smsUpdates ?? false
        },
        createdAt: user.createdAt,
        lastUpdated: user.lastUpdated || new Date()
      });
    }
  }

  public startEditing(): void {
    this.isEditing.set(true);
    this.formErrors.set({});
  }

  public cancelEditing(): void {
    this.isEditing.set(false);
    this.loadUserProfile(); // Reset to original data
    this.formErrors.set({});
  }

  public saveProfile(): void {
    if (this.validateForm()) {
      this.isLoading.set(true);
      
      // Simulate API call
      setTimeout(() => {
        try {
          // Update profile with new data
          const updatedProfile = {
            ...this.profile(),
            lastUpdated: new Date()
          };
          
          this.profile.set(updatedProfile);
          this.isEditing.set(false);
          this.showSuccessMessage.set(true);
          this.message.set('Profile updated successfully!');
          
          // Hide success message after 3 seconds
          setTimeout(() => {
            this.showSuccessMessage.set(false);
          }, 3000);
          
        } catch (error) {
          this.showErrorMessage.set(true);
          this.message.set('Failed to update profile. Please try again.');
          
          // Hide error message after 5 seconds
          setTimeout(() => {
            this.showErrorMessage.set(false);
          }, 5000);
        } finally {
          this.isLoading.set(false);
        }
      }, 1000);
    }
  }

  private validateForm(): boolean {
    const errors: {[key: string]: string} = {};
    const profile = this.profile();

    // Required field validations
    if (!profile.firstName.trim()) {
      errors['firstName'] = 'First name is required';
    }
    
    if (!profile.lastName.trim()) {
      errors['lastName'] = 'Last name is required';
    }
    
    if (!profile.email.trim()) {
      errors['email'] = 'Email is required';
    } else if (!this.isValidEmail(profile.email)) {
      errors['email'] = 'Please enter a valid email address';
    }
    
    if (profile.phone && !this.isValidPhone(profile.phone)) {
      errors['phone'] = 'Please enter a valid phone number';
    }
    
    if (profile.zipCode && !this.isValidZipCode(profile.zipCode)) {
      errors['zipCode'] = 'Please enter a valid ZIP code';
    }

    this.formErrors.set(errors);
    return Object.keys(errors).length === 0;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isValidPhone(phone: string): boolean {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
  }

  private isValidZipCode(zipCode: string): boolean {
    const zipRegex = /^\d{5}(-\d{4})?$/;
    return zipRegex.test(zipCode);
  }

  public onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.showErrorMessage.set(true);
        this.message.set('Please select a valid image file.');
        setTimeout(() => this.showErrorMessage.set(false), 3000);
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.showErrorMessage.set(true);
        this.message.set('Image size must be less than 5MB.');
        setTimeout(() => this.showErrorMessage.set(false), 3000);
        return;
      }
      
      // Convert to base64 for preview
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        this.profile.update(p => ({ ...p, profileImage: result }));
      };
      reader.readAsDataURL(file);
    }
  }

  public removeProfileImage(): void {
    this.profile.update(p => ({ ...p, profileImage: '' }));
  }

  public getFullName(): string {
    const profile = this.profile();
    return `${profile.firstName} ${profile.lastName}`.trim() || profile.username;
  }

  public getInitials(): string {
    const profile = this.profile();
    const first = profile.firstName.charAt(0).toUpperCase();
    const last = profile.lastName.charAt(0).toUpperCase();
    return first + last;
  }

  public getMemberSince(): string {
    const profile = this.profile();
    return new Date(profile.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long'
    });
  }

  public getLastUpdated(): string {
    const profile = this.profile();
    return new Date(profile.lastUpdated).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  public hasError(field: string): boolean {
    return !!this.formErrors()[field];
  }

  public getError(field: string): string {
    return this.formErrors()[field] || '';
  }
}
