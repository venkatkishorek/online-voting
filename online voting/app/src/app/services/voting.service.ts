import { Injectable, signal, computed } from '@angular/core';
import { Poll, PollOption, Vote } from '../models/poll.model';
import { User } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class VotingService {
  private polls = signal<Poll[]>([]);
  private votes = signal<Vote[]>([]);
  private currentUser = signal<User | null>(null);

  // Computed signals
  public readonly polls$ = computed(() => this.polls());
  public readonly votes$ = computed(() => this.votes());
  public readonly currentUser$ = computed(() => this.currentUser());

  constructor() {
    this.loadDataFromStorage();
    this.initializeDefaultData();
  }

  // Poll management
  createPoll(pollData: Omit<Poll, 'id' | 'totalVotes' | 'createdAt'>): Poll {
    const newPoll: Poll = {
      ...pollData,
      id: this.generateId(),
      totalVotes: 0,
      createdAt: new Date(),
      options: pollData.options.map(option => ({
        ...option,
        votes: 0,
        percentage: 0
      }))
    };
    
    this.polls.update(polls => [...polls, newPoll]);
    this.saveDataToStorage();
    return newPoll;
  }

  updatePoll(pollId: string, updates: Partial<Poll>): boolean {
    const pollIndex = this.polls().findIndex(p => p.id === pollId);
    if (pollIndex === -1) return false;

    this.polls.update(polls => {
      const updatedPolls = [...polls];
      updatedPolls[pollIndex] = { ...updatedPolls[pollIndex], ...updates };
      return updatedPolls;
    });
    
    this.saveDataToStorage();
    return true;
  }

  deletePoll(pollId: string): boolean {
    const pollExists = this.polls().some(p => p.id === pollId);
    if (!pollExists) return false;

    this.polls.update(polls => polls.filter(p => p.id !== pollId));
    this.votes.update(votes => votes.filter(v => v.pollId !== pollId));
    this.saveDataToStorage();
    return true;
  }

  // Voting functionality
  vote(pollId: string, optionId: string): boolean {
    const user = this.currentUser();
    if (!user) return false;

    // Check if user already voted on this poll
    if (user.hasVoted.includes(pollId)) {
      return false;
    }

    const poll = this.polls().find(p => p.id === pollId);
    if (!poll || !poll.isActive) return false;

    const option = poll.options.find(o => o.id === optionId);
    if (!option) return false;

    // Create vote record
    const vote: Vote = {
      id: this.generateId(),
      pollId,
      optionId,
      userId: user.id,
      timestamp: new Date()
    };

    // Update votes
    this.votes.update(votes => [...votes, vote]);

    // Update poll statistics
    this.updatePollStatistics(pollId);

    // Update user's voted polls
    this.updateUserVotedPolls(user.id, pollId);

    this.saveDataToStorage();
    return true;
  }

  // User management (deprecated - now handled by AuthService)
  login(user: User): void {
    this.currentUser.set(user);
    this.saveDataToStorage();
  }

  logout(): void {
    this.currentUser.set(null);
    this.saveDataToStorage();
  }

  // Helper methods
  private updatePollStatistics(pollId: string): void {
    const pollVotes = this.votes().filter(v => v.pollId === pollId);
    const totalVotes = pollVotes.length;

    this.polls.update(polls => {
      return polls.map(poll => {
        if (poll.id !== pollId) return poll;

        const updatedOptions = poll.options.map(option => {
          const optionVotes = pollVotes.filter(v => v.optionId === option.id).length;
          const percentage = totalVotes > 0 ? (optionVotes / totalVotes) * 100 : 0;
          
          return {
            ...option,
            votes: optionVotes,
            percentage: Math.round(percentage * 100) / 100
          };
        });

        return {
          ...poll,
          options: updatedOptions,
          totalVotes
        };
      });
    });
  }

  private updateUserVotedPolls(userId: string, pollId: string): void {
    const user = this.currentUser();
    if (user && user.id === userId) {
      const updatedUser = {
        ...user,
        hasVoted: [...user.hasVoted, pollId]
      };
      this.currentUser.set(updatedUser);
    }
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private loadDataFromStorage(): void {
    try {
      const pollsData = localStorage.getItem('voting-polls');
      const votesData = localStorage.getItem('voting-votes');
      const userData = localStorage.getItem('voting-user');

      if (pollsData) {
        const polls = JSON.parse(pollsData).map((poll: any) => ({
          ...poll,
          createdAt: new Date(poll.createdAt),
          expiresAt: poll.expiresAt ? new Date(poll.expiresAt) : undefined
        }));
        this.polls.set(polls);
      }

      if (votesData) {
        const votes = JSON.parse(votesData).map((vote: any) => ({
          ...vote,
          timestamp: new Date(vote.timestamp)
        }));
        this.votes.set(votes);
      }

      if (userData) {
        this.currentUser.set(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Error loading data from storage:', error);
    }
  }

  private saveDataToStorage(): void {
    try {
      localStorage.setItem('voting-polls', JSON.stringify(this.polls()));
      localStorage.setItem('voting-votes', JSON.stringify(this.votes()));
      if (this.currentUser()) {
        localStorage.setItem('voting-user', JSON.stringify(this.currentUser()));
      }
    } catch (error) {
      console.error('Error saving data to storage:', error);
    }
  }

  private initializeDefaultData(): void {
    if (this.polls().length === 0) {
      // Create sample polls
      const samplePolls: Poll[] = [
        {
          id: '1',
          title: 'Best Programming Language 2024',
          description: 'Which programming language do you think is the best for web development?',
          options: [
            { id: '1-1', text: 'JavaScript/TypeScript', votes: 0, percentage: 0 },
            { id: '1-2', text: 'Python', votes: 0, percentage: 0 },
            { id: '1-3', text: 'Java', votes: 0, percentage: 0 },
            { id: '1-4', text: 'C#', votes: 0, percentage: 0 }
          ],
          isActive: true,
          createdAt: new Date(),
          totalVotes: 0,
          createdBy: 'admin'
        },
        {
          id: '2',
          title: 'Favorite Framework',
          description: 'What is your favorite frontend framework?',
          options: [
            { id: '2-1', text: 'Angular', votes: 0, percentage: 0 },
            { id: '2-2', text: 'React', votes: 0, percentage: 0 },
            { id: '2-3', text: 'Vue.js', votes: 0, percentage: 0 },
            { id: '2-4', text: 'Svelte', votes: 0, percentage: 0 }
          ],
          isActive: true,
          createdAt: new Date(),
          totalVotes: 0,
          createdBy: 'admin'
        }
      ];

      this.polls.set(samplePolls);
      this.saveDataToStorage();
    }
  }
}
