import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

export type LanguageCode = 'en' | 'hi' | 'es' | 'fr';

interface UserSettingsState {
  language: LanguageCode;
  notifications: {
    general: boolean;
    email: boolean;
    sms: boolean;
  };
}

@Component({
  selector: 'app-usersettings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './usersettings.component.html',
  styleUrls: ['./usersettings.component.css']
})
export class UsersettingsComponent {
  private readonly storageKey = 'user-settings';

  public settings = signal<UserSettingsState>(this.loadSettings());
  public isSaving = signal(false);
  public saveMessage = signal('');

  public languages: { code: LanguageCode; label: string }[] = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी (Hindi)' },
    { code: 'es', label: 'Español (Spanish)' },
    { code: 'fr', label: 'Français (French)' },
  ];

  public languageLabel = computed(() => this.languages.find(l => l.code === this.settings().language)?.label || 'English');

  public save(): void {
    this.isSaving.set(true);
    setTimeout(() => {
      this.saveToStorage();
      this.isSaving.set(false);
      this.saveMessage.set('Settings saved');
      setTimeout(() => this.saveMessage.set(''), 2000);
    }, 600);
  }

  public reset(): void {
    this.settings.set({
      language: 'en',
      notifications: { general: true, email: true, sms: false },
    });
    this.save();
  }

  private loadSettings(): UserSettingsState {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return { language: 'en', notifications: { general: true, email: true, sms: false } };
      const parsed = JSON.parse(raw);
      return {
        language: (parsed.language as LanguageCode) ?? 'en',
        notifications: {
          general: !!parsed.notifications?.general,
          email: !!parsed.notifications?.email,
          sms: !!parsed.notifications?.sms,
        },
      };
    } catch {
      return { language: 'en', notifications: { general: true, email: true, sms: false } };
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.settings()));
    } catch {}
  }
}

