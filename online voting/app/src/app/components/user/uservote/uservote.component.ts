import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../../services/voting.service';
import { Poll, PollOption } from '../../../models/poll.model';

@Component({
  selector: 'app-uservote',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './uservote.component.html',
  styleUrls: ['./uservote.component.css']
})
export class UservoteComponent implements OnInit {
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());
  
  // Component state
  public selectedPoll = signal<Poll | null>(null);
  public selectedOption = signal<string>('');
  public showResults = signal(false);
  public searchTerm = signal('');
  public filterStatus = signal<'all' | 'active' | 'expired' | 'voted'>('all');
  public isLoading = signal(false);
  public showSuccessMessage = signal(false);
  public showErrorMessage = signal(false);
  public message = signal('');

  // Computed properties
  public readonly filteredPolls = computed(() => {
    const polls = this.polls$();
    const search = this.searchTerm().toLowerCase();
    const status = this.filterStatus();
    const user = this.currentUser$();

    return polls.filter(poll => {
      // Search filter
      const matchesSearch = !search || 
        poll.title.toLowerCase().includes(search) ||
        poll.description.toLowerCase().includes(search);

      // Status filter
      let matchesStatus = true;
      switch (status) {
        case 'active':
          matchesStatus = poll.isActive && (!poll.expiresAt || new Date() < poll.expiresAt);
          break;
        case 'expired':
          matchesStatus = !poll.isActive || (poll.expiresAt ? new Date() >= poll.expiresAt : false);
          break;
        case 'voted':
          matchesStatus = user ? user.hasVoted.includes(poll.id) : false;
          break;
        case 'all':
        default:
          matchesStatus = true;
      }

      return matchesSearch && matchesStatus;
    });
  });

  public readonly activePollsCount = computed(() => 
    this.polls$().filter(p => p.isActive && (!p.expiresAt || new Date() < p.expiresAt)).length
  );

  public readonly votedPollsCount = computed(() => {
    const user = this.currentUser$();
    return user ? user.hasVoted.length : 0;
  });

  public readonly totalPollsCount = computed(() => this.polls$().length);

  constructor(private votingService: VotingService) {}

  ngOnInit(): void {
    // Check if user is logged in
    if (!this.currentUser$()) {
      this.showErrorMessage.set(true);
      this.message.set('Please log in to vote on polls.');
      setTimeout(() => this.showErrorMessage.set(false), 5000);
    }
  }

  // Poll selection and voting
  public selectPoll(poll: Poll): void {
    this.selectedPoll.set(poll);
    this.selectedOption.set('');
    this.showResults.set(false);
  }

  public closePollDetails(): void {
    this.selectedPoll.set(null);
    this.selectedOption.set('');
    this.showResults.set(false);
  }

  public selectOption(optionId: string): void {
    this.selectedOption.set(optionId);
  }

  public submitVote(): void {
    const poll = this.selectedPoll();
    const optionId = this.selectedOption();
    
    if (!poll || !optionId) {
      this.showErrorMessage.set(true);
      this.message.set('Please select an option to vote.');
      setTimeout(() => this.showErrorMessage.set(false), 3000);
      return;
    }

    this.isLoading.set(true);

    // Simulate API delay
    setTimeout(() => {
      const success = this.votingService.vote(poll.id, optionId);
      
      if (success) {
        this.showSuccessMessage.set(true);
        this.message.set('Vote submitted successfully!');
        this.showResults.set(true);
        setTimeout(() => this.showSuccessMessage.set(false), 3000);
      } else {
        this.showErrorMessage.set(true);
        this.message.set('Failed to submit vote. You may have already voted on this poll.');
        setTimeout(() => this.showErrorMessage.set(false), 5000);
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  public viewResults(poll: Poll): void {
    this.selectedPoll.set(poll);
    this.showResults.set(true);
  }

  // Poll status helpers
  public getPollStatus(poll: Poll): string {
    if (!poll.isActive) return 'Inactive';
    if (poll.expiresAt && new Date() > poll.expiresAt) return 'Expired';
    return 'Active';
  }

  public getPollStatusClass(poll: Poll): string {
    const status = this.getPollStatus(poll);
    switch (status) {
      case 'Active': return 'status-active';
      case 'Inactive': return 'status-inactive';
      case 'Expired': return 'status-expired';
      default: return 'status-unknown';
    }
  }

  public hasUserVoted(poll: Poll): boolean {
    const user = this.currentUser$();
    return user ? user.hasVoted.includes(poll.id) : false;
  }

  public canVote(poll: Poll): boolean {
    return poll.isActive && 
           (!poll.expiresAt || new Date() < poll.expiresAt) && 
           !this.hasUserVoted(poll);
  }

  public getTimeRemaining(poll: Poll): string {
    if (!poll.expiresAt) return 'No expiry';
    
    const now = new Date();
    const expiry = new Date(poll.expiresAt);
    const diff = expiry.getTime() - now.getTime();
    
    if (diff <= 0) return 'Expired';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}d ${hours}h left`;
    if (hours > 0) return `${hours}h ${minutes}m left`;
    return `${minutes}m left`;
  }

  // Search and filter
  public onSearchChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm.set(target.value);
  }

  public onFilterChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.filterStatus.set(target.value as any);
  }

  public clearFilters(): void {
    this.searchTerm.set('');
    this.filterStatus.set('all');
  }

  // Results helpers
  public getWinningOption(poll: Poll): PollOption | null {
    if (poll.options.length === 0) return null;
    
    return poll.options.reduce((winner, current) => 
      current.votes > winner.votes ? current : winner
    );
  }

  public getOptionRank(option: PollOption, poll: Poll): number {
    const sortedOptions = [...poll.options].sort((a, b) => b.votes - a.votes);
    return sortedOptions.findIndex(o => o.id === option.id) + 1;
  }

  public getRankIcon(rank: number): string {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `${rank}.`;
    }
  }

  // Utility methods
  public formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  public getPollProgress(poll: Poll): number {
    if (poll.totalVotes === 0) return 0;
    const maxVotes = Math.max(...poll.options.map(o => o.votes));
    return (maxVotes / poll.totalVotes) * 100;
  }
}
