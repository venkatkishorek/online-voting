import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { OtpService } from '../../../services/otp.service';
import { OTPRequest, OTPVerification } from '../../../models/otp.model';

@Component({
  selector: 'app-otp-verification',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './otp-verification.component.html',
  styleUrls: ['./otp-verification.component.css']
})
export class OtpVerificationComponent implements OnInit {
  public email = signal('');
  public otp = signal('');
  public purpose = signal<'login' | 'registration' | 'password-reset' | 'vote-verification'>('login');
  public isLoading = signal(false);
  public errorMessage = signal('');
  public successMessage = signal('');
  public showOTPForm = signal(false);
  public otpId = signal('');
  public timeRemaining = signal(0);
  public attemptsRemaining = signal(0);
  public canResend = signal(false);

  private countdownInterval: any;

  constructor(
    private otpService: OtpService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Clean up expired OTPs on component init
    this.otpService.cleanupExpiredOTPs();
  }

  ngOnDestroy(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  // Computed properties
  public readonly isEmailValid = computed(() => {
    const email = this.email();
    return email.trim() !== '' && this.validateEmail(email);
  });

  public readonly isOTPValid = computed(() => {
    const otp = this.otp();
    return otp.length === 6 && /^\d+$/.test(otp);
  });

  public readonly canGenerateOTP = computed(() => {
    return this.isEmailValid() && !this.isLoading();
  });

  public readonly canVerifyOTP = computed(() => {
    return this.isOTPValid() && this.showOTPForm() && !this.isLoading();
  });

  // Event handlers
  onEmailChange(value: string): void {
    this.email.set(value);
    this.clearMessages();
  }

  onOTPChange(value: string): void {
    // Only allow digits and limit to 6 characters
    const digitsOnly = value.replace(/\D/g, '').slice(0, 6);
    this.otp.set(digitsOnly);
    this.clearMessages();
  }

  onPurposeChange(value: string): void {
    this.purpose.set(value as any);
    this.clearMessages();
  }

  onGenerateOTP(): void {
    if (!this.canGenerateOTP()) return;

    this.isLoading.set(true);
    this.clearMessages();

    const request: OTPRequest = {
      email: this.email().trim(),
      purpose: this.purpose()
    };

    // Simulate API delay
    setTimeout(() => {
      const response = this.otpService.generateOTP(request);
      
      if (response.success) {
        this.successMessage.set(response.message);
        this.showOTPForm.set(true);
        this.otpId.set(response.otpId || '');
        this.startCountdown();
        this.updateOTPStatus();
      } else {
        this.errorMessage.set(response.message);
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  onVerifyOTP(): void {
    if (!this.canVerifyOTP()) return;

    this.isLoading.set(true);
    this.clearMessages();

    const verification: OTPVerification = {
      email: this.email().trim(),
      otp: this.otp(),
      purpose: this.purpose()
    };

    // Simulate API delay
    setTimeout(() => {
      const response = this.otpService.verifyOTP(verification);
      
      if (response.success && response.isValid) {
        this.successMessage.set(response.message);
        this.handleSuccessfulVerification();
      } else {
        this.errorMessage.set(response.message);
        this.updateOTPStatus();
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  onResendOTP(): void {
    if (!this.canResend()) return;

    this.isLoading.set(true);
    this.clearMessages();

    // Simulate API delay
    setTimeout(() => {
      const response = this.otpService.resendOTP(this.email().trim(), this.purpose());
      
      if (response.success) {
        this.successMessage.set(response.message);
        this.otpId.set(response.otpId || '');
        this.startCountdown();
        this.updateOTPStatus();
      } else {
        this.errorMessage.set(response.message);
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  onResetForm(): void {
    this.email.set('');
    this.otp.set('');
    this.purpose.set('login');
    this.showOTPForm.set(false);
    this.otpId.set('');
    this.timeRemaining.set(0);
    this.attemptsRemaining.set(0);
    this.canResend.set(false);
    this.clearMessages();
    
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
  }

  onBackToLogin(): void {
    this.router.navigate(['/login']);
  }

  // Private methods
  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private startCountdown(): void {
    this.updateOTPStatus();
    
    this.countdownInterval = setInterval(() => {
      this.updateOTPStatus();
      
      if (this.timeRemaining() <= 0) {
        clearInterval(this.countdownInterval);
        this.canResend.set(true);
      }
    }, 1000);
  }

  private updateOTPStatus(): void {
    const status = this.otpService.getOTPStatus(this.email().trim(), this.purpose());
    this.timeRemaining.set(status.timeRemaining);
    this.attemptsRemaining.set(status.attemptsRemaining);
    this.canResend.set(!status.hasValidOTP);
  }

  private handleSuccessfulVerification(): void {
    // Handle successful verification based on purpose
    switch (this.purpose()) {
      case 'login':
        // Redirect to appropriate dashboard based on user role
        this.router.navigate(['/admin']);
        break;
      case 'registration':
        // Redirect to registration completion
        this.router.navigate(['/register']);
        break;
      case 'password-reset':
        // Redirect to password reset form
        this.router.navigate(['/login']);
        break;
      case 'vote-verification':
        // Redirect to voting interface
        this.router.navigate(['/user']);
        break;
      default:
        this.router.navigate(['/admin']);
    }
  }

  // Helper methods for template
  formatTimeRemaining(): string {
    const minutes = Math.floor(this.timeRemaining() / 60);
    const seconds = this.timeRemaining() % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  getPurposeDisplayName(purpose: string): string {
    const purposeMap: { [key: string]: string } = {
      'login': 'Login Verification',
      'registration': 'Registration Verification',
      'password-reset': 'Password Reset',
      'vote-verification': 'Vote Verification'
    };
    return purposeMap[purpose] || purpose;
  }
}

