export interface OTPRequest {
  email: string;
  purpose: 'login' | 'registration' | 'password-reset' | 'vote-verification';
}

export interface OTPVerification {
  email: string;
  otp: string;
  purpose: 'login' | 'registration' | 'password-reset' | 'vote-verification';
}

export interface OTPResponse {
  success: boolean;
  message: string;
  otpId?: string;
  expiresAt?: Date;
}

export interface OTPVerificationResponse {
  success: boolean;
  message: string;
  isValid: boolean;
}

export interface OTPRecord {
  id: string;
  email: string;
  otp: string;
  purpose: 'login' | 'registration' | 'password-reset' | 'vote-verification';
  createdAt: Date;
  expiresAt: Date;
  isUsed: boolean;
  attempts: number;
  maxAttempts: number;
}

export interface OTPConfig {
  length: number;
  expiryMinutes: number;
  maxAttempts: number;
  allowResend: boolean;
  resendCooldownMinutes: number;
}

