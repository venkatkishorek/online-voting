import { Component, OnInit, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { VotingService } from '../../../services/voting.service';
import { AuthService } from '../../../services/auth.service';
import { Poll, Vote } from '../../../models/poll.model';
import { User } from '../../../models/auth.model';

@Component({
  selector: 'app-vote',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vote.component.html',
  styleUrls: ['./vote.component.css']
})
export class VoteComponent implements OnInit {
  public selectedPoll = signal<Poll | null>(null);
  public selectedOption = signal<string>('');
  public isLoading = signal(false);
  public successMessage = signal('');
  public errorMessage = signal('');
  public showResults = signal(false);
  public searchTerm = signal('');
  public filterStatus = signal<'all' | 'active' | 'expired'>('all');

  constructor(
    private votingService: VotingService,
    private authService: AuthService,
    private router: Router
  ) {
    // Effect to clear messages when poll selection changes
    effect(() => {
      this.selectedPoll();
      this.clearMessages();
    });
  }

  ngOnInit(): void {
    // Check if user is authenticated
    if (!this.authService.isAuthenticated$()) {
      this.router.navigate(['/login']);
      return;
    }
  }

  // Computed properties
  public readonly currentUser = computed(() => this.authService.currentUser$());
  public readonly allPolls = computed(() => this.votingService.polls$());
  
  public readonly filteredPolls = computed(() => {
    const polls = this.allPolls();
    const search = this.searchTerm().toLowerCase();
    const status = this.filterStatus();
    
    return polls.filter(poll => {
      const matchesSearch = poll.title.toLowerCase().includes(search) || 
                           poll.description.toLowerCase().includes(search);
      
      let matchesStatus = true;
      if (status === 'active') {
        matchesStatus = poll.isActive && !this.isPollExpired(poll);
      } else if (status === 'expired') {
        matchesStatus = !poll.isActive || this.isPollExpired(poll);
      }
      
      return matchesSearch && matchesStatus;
    });
  });

  public readonly activePollsCount = computed(() => 
    this.filteredPolls().filter(poll => 
      poll.isActive && (!poll.expiresAt || poll.expiresAt > new Date())
    ).length
  );

  public readonly totalVotes = computed(() => 
    this.filteredPolls().reduce((total, poll) => total + poll.totalVotes, 0)
  );

  public readonly hasVotedOnPoll = computed(() => {
    const user = this.currentUser();
    const poll = this.selectedPoll();
    return user && poll ? user.hasVoted.includes(poll.id) : false;
  });

  public readonly canVote = computed(() => {
    const poll = this.selectedPoll();
    const user = this.currentUser();
    if (!poll || !user) return false;
    
    const isActive = poll.isActive && (!poll.expiresAt || poll.expiresAt > new Date());
    const hasNotVoted = !user.hasVoted.includes(poll.id);
    const hasSelectedOption = this.selectedOption().trim() !== '';
    
    return isActive && hasNotVoted && hasSelectedOption;
  });

  public readonly pollExpired = computed(() => {
    const poll = this.selectedPoll();
    return poll ? (poll.expiresAt && poll.expiresAt <= new Date()) : false;
  });

  // Helper methods for template
  public isPollExpired(poll: Poll): boolean {
    return poll.expiresAt ? poll.expiresAt <= new Date() : false;
  }

  public isPollDisabled(poll: Poll): boolean {
    return !poll.isActive || this.isPollExpired(poll);
  }

  public getPollButtonText(poll: Poll): string {
    return this.isPollExpired(poll) ? 'Expired' : 'Vote Now';
  }

  // Event handlers
  onPollSelect(poll: Poll): void {
    this.selectedPoll.set(poll);
    this.selectedOption.set('');
    this.showResults.set(false);
    this.clearMessages();
  }

  onOptionSelect(optionId: string): void {
    this.selectedOption.set(optionId);
    this.clearMessages();
  }

  onVote(): void {
    const poll = this.selectedPoll();
    const optionId = this.selectedOption();
    
    if (!poll || !optionId || !this.canVote()) {
      this.errorMessage.set('Please select a valid option to vote.');
      return;
    }

    this.isLoading.set(true);
    this.clearMessages();

    // Simulate API delay
    setTimeout(() => {
      const success = this.votingService.vote(poll.id, optionId);
      
      if (success) {
        this.successMessage.set('Your vote has been recorded successfully!');
        this.showResults.set(true);
        this.selectedOption.set('');
        
        // Update the selected poll with new data
        const updatedPoll = this.votingService.polls$().find(p => p.id === poll.id);
        if (updatedPoll) {
          this.selectedPoll.set(updatedPoll);
        }
      } else {
        this.errorMessage.set('Failed to record your vote. Please try again.');
      }
      
      this.isLoading.set(false);
    }, 1000);
  }

  onViewResults(): void {
    this.showResults.set(true);
  }

  onBackToPolls(): void {
    this.selectedPoll.set(null);
    this.selectedOption.set('');
    this.showResults.set(false);
    this.clearMessages();
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
  }

  onFilterChange(value: string): void {
    this.filterStatus.set(value as 'all' | 'active' | 'expired');
  }

  onRefreshPolls(): void {
    // Force refresh by triggering a re-computation
    this.votingService.polls$();
  }

  // Helper methods
  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }

  getTimeRemaining(expiresAt: Date): string {
    const now = new Date();
    const diff = expiresAt.getTime() - now.getTime();
    
    if (diff <= 0) return 'Expired';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}d ${hours}h ${minutes}m`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }

  getPollStatus(poll: Poll): { status: string; color: string; icon: string } {
    if (!poll.isActive) {
      return { status: 'Inactive', color: '#e53e3e', icon: '⏸️' };
    }
    
    if (poll.expiresAt && poll.expiresAt <= new Date()) {
      return { status: 'Expired', color: '#a0aec0', icon: '⏰' };
    }
    
    return { status: 'Active', color: '#38a169', icon: '🟢' };
  }

  getPercentageBarWidth(percentage: number): string {
    return `${Math.min(percentage, 100)}%`;
  }

  getOptionRank(option: any, poll: Poll): number {
    const sortedOptions = [...poll.options].sort((a, b) => b.votes - a.votes);
    return sortedOptions.findIndex(o => o.id === option.id) + 1;
  }

  getRankIcon(rank: number): string {
    const icons = ['🥇', '🥈', '🥉'];
    return rank <= 3 ? icons[rank - 1] : `#${rank}`;
  }
}
