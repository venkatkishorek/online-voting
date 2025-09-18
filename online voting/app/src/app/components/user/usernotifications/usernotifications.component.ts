import { Component, computed, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../../services/voting.service';
import { Poll } from '../../../models/poll.model';

export interface UserNotification {
  id: string;
  type: 'new-election' | 'deadline' | 'system';
  title: string;
  message: string;
  createdAt: Date;
  read: boolean;
}

@Component({
  selector: 'app-usernotifications',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './usernotifications.component.html',
  styleUrls: ['./usernotifications.component.css']
})
export class UsernotificationsComponent {
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());

  private persisted = signal<UserNotification[]>(this.loadFromStorage());

  public readonly generated = computed<UserNotification[]>(() => {
    const now = new Date();
    const polls: Poll[] = this.polls$();
    const items: UserNotification[] = [];

    for (const poll of polls) {
      // New election (created within last 48 hours)
      const hoursSinceCreated = (now.getTime() - new Date(poll.createdAt).getTime()) / 36e5;
      if (hoursSinceCreated <= 48) {
        items.push({
          id: `new-${poll.id}`,
          type: 'new-election',
          title: 'New Poll Created',
          message: `${poll.title} is now open for participation`,
          createdAt: new Date(poll.createdAt),
          read: false,
        });
      }

      // Deadline (expires within next 24 hours)
      if (poll.expiresAt) {
        const hrsToExpire = (new Date(poll.expiresAt).getTime() - now.getTime()) / 36e5;
        if (hrsToExpire > 0 && hrsToExpire <= 24) {
          items.push({
            id: `deadline-${poll.id}`,
            type: 'deadline',
            title: 'Voting Deadline Approaching',
            message: `${poll.title} ends in ${Math.ceil(hrsToExpire)} hours`,
            createdAt: now,
            read: false,
          });
        }
      }
    }

    return items;
  });

  public readonly notifications = computed<UserNotification[]>(() => {
    // Merge generated with persisted read states
    const persistedMap = new Map(this.persisted().map(n => [n.id, n] as const));
    const merged = this.generated().map(g => {
      const p = persistedMap.get(g.id);
      return p ? { ...g, read: p.read } : g;
    });
    // Include any system notifications saved only in persisted
    for (const p of this.persisted()) {
      if (p.type === 'system' && !merged.find(m => m.id === p.id)) {
        merged.push(p);
      }
    }
    // Sort newest first
    return merged.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  });

  public readonly unreadCount = computed(() => this.notifications().filter(n => !n.read).length);

  constructor(private votingService: VotingService) {
    effect(() => {
      this.saveToStorage(this.notifications());
    });
  }

  public markAllRead(): void {
    this.persisted.set(this.notifications().map(n => ({ ...n, read: true })));
  }

  public toggleRead(id: string): void {
    const list = this.notifications().map(n => (n.id === id ? { ...n, read: !n.read } : n));
    this.persisted.set(list);
  }

  public addSystemMessage(title: string, message: string): void {
    const sys: UserNotification = {
      id: `sys-${Date.now()}`,
      type: 'system',
      title,
      message,
      createdAt: new Date(),
      read: false,
    };
    this.persisted.set([sys, ...this.notifications()]);
  }

  private loadFromStorage(): UserNotification[] {
    try {
      const raw = localStorage.getItem('user-notifications');
      if (!raw) return [];
      const data = JSON.parse(raw);
      return data.map((n: any) => ({ ...n, createdAt: new Date(n.createdAt) }));
    } catch {
      return [];
    }
  }

  private saveToStorage(list: UserNotification[]): void {
    try {
      localStorage.setItem('user-notifications', JSON.stringify(list));
    } catch {}
  }
}

