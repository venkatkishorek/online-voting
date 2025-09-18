import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { VotingService } from './services/voting.service';
import { AuthService } from './services/auth.service';
import { CandidateService } from './services/candidate.service';
import { ElectionService } from './services/election.service';
import { OtpService } from './services/otp.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    VotingService,
    AuthService,
    CandidateService,
    ElectionService,
    OtpService
  ]
};
