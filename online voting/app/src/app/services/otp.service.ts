import { Injectable, signal, computed } from '@angular/core';
import { OTPRequest, OTPVerification, OTPResponse, OTPVerificationResponse, OTPRecord, OTPConfig } from '../models/otp.model';

@Injectable({
  providedIn: 'root'
})
export class OtpService {
  private otpRecords = signal<OTPRecord[]>([]);
  private config = signal<OTPConfig>({
    length: 6,
    expiryMinutes: 5,
    maxAttempts: 3,
    allowResend: true,
    resendCooldownMinutes: 1
  });

  // Computed signals
  public readonly otpRecords$ = computed(() => this.otpRecords());
  public readonly config$ = computed(() => this.config());

  constructor() {
    this.loadDataFromStorage();
  }

  // Generate OTP
  generateOTP(request: OTPRequest): OTPResponse {
    const { email, purpose } = request;

    // Check if there's an existing valid OTP for this email and purpose
    const existingOTP = this.otpRecords().find(record => 
      record.email === email && 
      record.purpose === purpose && 
      !record.isUsed && 
      record.expiresAt > new Date()
    );

    if (existingOTP) {
      const timeLeft = Math.ceil((existingOTP.expiresAt.getTime() - new Date().getTime()) / 60000);
      return {
        success: false,
        message: `OTP already sent. Please wait ${timeLeft} minutes before requesting a new one.`
      };
    }

    // Check resend cooldown
    const lastOTP = this.otpRecords().find(record => 
      record.email === email && 
      record.purpose === purpose
    );

    if (lastOTP) {
      const timeSinceLastOTP = (new Date().getTime() - lastOTP.createdAt.getTime()) / 60000;
      if (timeSinceLastOTP < this.config().resendCooldownMinutes) {
        const cooldownLeft = Math.ceil(this.config().resendCooldownMinutes - timeSinceLastOTP);
        return {
          success: false,
          message: `Please wait ${cooldownLeft} minute(s) before requesting a new OTP.`
        };
      }
    }

    // Generate new OTP
    const otp = this.generateRandomOTP(this.config().length);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + (this.config().expiryMinutes * 60 * 1000));

    const otpRecord: OTPRecord = {
      id: this.generateId(),
      email,
      otp,
      purpose,
      createdAt: now,
      expiresAt,
      isUsed: false,
      attempts: 0,
      maxAttempts: this.config().maxAttempts
    };

    this.otpRecords.update(records => [...records, otpRecord]);
    this.saveDataToStorage();

    // In a real application, you would send the OTP via SMS or email here
    console.log(`OTP for ${email} (${purpose}): ${otp}`);

    return {
      success: true,
      message: `OTP sent to ${email}. Valid for ${this.config().expiryMinutes} minutes.`,
      otpId: otpRecord.id,
      expiresAt
    };
  }

  // Verify OTP
  verifyOTP(verification: OTPVerification): OTPVerificationResponse {
    const { email, otp, purpose } = verification;

    const otpRecord = this.otpRecords().find(record => 
      record.email === email && 
      record.purpose === purpose && 
      !record.isUsed
    );

    if (!otpRecord) {
      return {
        success: false,
        message: 'No OTP found for this email and purpose.',
        isValid: false
      };
    }

    // Check if OTP has expired
    if (otpRecord.expiresAt <= new Date()) {
      this.markOTPAsUsed(otpRecord.id);
      return {
        success: false,
        message: 'OTP has expired. Please request a new one.',
        isValid: false
      };
    }

    // Check if max attempts exceeded
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      this.markOTPAsUsed(otpRecord.id);
      return {
        success: false,
        message: 'Maximum verification attempts exceeded. Please request a new OTP.',
        isValid: false
      };
    }

    // Increment attempts
    this.incrementAttempts(otpRecord.id);

    // Verify OTP
    if (otpRecord.otp === otp) {
      this.markOTPAsUsed(otpRecord.id);
      return {
        success: true,
        message: 'OTP verified successfully.',
        isValid: true
      };
    } else {
      const remainingAttempts = otpRecord.maxAttempts - (otpRecord.attempts + 1);
      return {
        success: false,
        message: `Invalid OTP. ${remainingAttempts} attempt(s) remaining.`,
        isValid: false
      };
    }
  }

  // Resend OTP
  resendOTP(email: string, purpose: 'login' | 'registration' | 'password-reset' | 'vote-verification'): OTPResponse {
    return this.generateOTP({ email, purpose });
  }

  // Get OTP status
  getOTPStatus(email: string, purpose: 'login' | 'registration' | 'password-reset' | 'vote-verification'): {
    hasValidOTP: boolean;
    timeRemaining: number;
    attemptsRemaining: number;
  } {
    const otpRecord = this.otpRecords().find(record => 
      record.email === email && 
      record.purpose === purpose && 
      !record.isUsed
    );

    if (!otpRecord) {
      return {
        hasValidOTP: false,
        timeRemaining: 0,
        attemptsRemaining: 0
      };
    }

    const timeRemaining = Math.max(0, Math.ceil((otpRecord.expiresAt.getTime() - new Date().getTime()) / 60000));
    const attemptsRemaining = Math.max(0, otpRecord.maxAttempts - otpRecord.attempts);

    return {
      hasValidOTP: timeRemaining > 0 && attemptsRemaining > 0,
      timeRemaining,
      attemptsRemaining
    };
  }

  // Clean up expired OTPs
  cleanupExpiredOTPs(): void {
    const now = new Date();
    this.otpRecords.update(records => 
      records.filter(record => record.expiresAt > now)
    );
    this.saveDataToStorage();
  }

  // Update configuration
  updateConfig(newConfig: Partial<OTPConfig>): void {
    this.config.update(current => ({ ...current, ...newConfig }));
    this.saveDataToStorage();
  }

  // Private helper methods
  private generateRandomOTP(length: number): string {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
      otp += digits[Math.floor(Math.random() * digits.length)];
    }
    return otp;
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private markOTPAsUsed(otpId: string): void {
    this.otpRecords.update(records => 
      records.map(record => 
        record.id === otpId ? { ...record, isUsed: true } : record
      )
    );
    this.saveDataToStorage();
  }

  private incrementAttempts(otpId: string): void {
    this.otpRecords.update(records => 
      records.map(record => 
        record.id === otpId ? { ...record, attempts: record.attempts + 1 } : record
      )
    );
    this.saveDataToStorage();
  }

  private loadDataFromStorage(): void {
    try {
      const otpData = localStorage.getItem('voting-otp-records');
      const configData = localStorage.getItem('voting-otp-config');

      if (otpData) {
        const records = JSON.parse(otpData).map((record: any) => ({
          ...record,
          createdAt: new Date(record.createdAt),
          expiresAt: new Date(record.expiresAt)
        }));
        this.otpRecords.set(records);
      }

      if (configData) {
        this.config.set(JSON.parse(configData));
      }
    } catch (error) {
      console.error('Error loading OTP data from storage:', error);
    }
  }

  private saveDataToStorage(): void {
    try {
      localStorage.setItem('voting-otp-records', JSON.stringify(this.otpRecords()));
      localStorage.setItem('voting-otp-config', JSON.stringify(this.config()));
    } catch (error) {
      console.error('Error saving OTP data to storage:', error);
    }
  }
}

