import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../services/voting.service';
import { Poll } from '../../models/poll.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());
  
  public selectedPoll = signal<Poll | null>(null);
  public showCreatePoll = signal(false);

  // Computed properties for template
  public readonly activePollsCount = computed(() => 
    this.polls$().filter(p => p.isActive).length
  );
  
  public readonly totalVotes = computed(() => 
    this.polls$().reduce((sum, p) => sum + p.totalVotes, 0)
  );
  
  public readonly averageVotesPerPoll = computed(() => {
    const polls = this.polls$();
    return polls.length > 0 ? Math.round(this.totalVotes() / polls.length) : 0;
  });

  constructor(private votingService: VotingService) {}

  ngOnInit(): void {
    // Auto-refresh data every 5 seconds for live updates
    setInterval(() => {
      // The service already handles real-time updates through signals
    }, 5000);
  }

  selectPoll(poll: Poll): void {
    this.selectedPoll.set(poll);
  }

  closePollDetails(): void {
    this.selectedPoll.set(null);
  }

  toggleCreatePoll(): void {
    this.showCreatePoll.set(!this.showCreatePoll());
  }

  getPollStatus(poll: Poll): string {
    if (!poll.isActive) return 'Inactive';
    if (poll.expiresAt && new Date() > poll.expiresAt) return 'Expired';
    return 'Active';
  }

  getPollStatusClass(poll: Poll): string {
    const status = this.getPollStatus(poll);
    switch (status) {
      case 'Active': return 'status-active';
      case 'Inactive': return 'status-inactive';
      case 'Expired': return 'status-expired';
      default: return 'status-unknown';
    }
  }
}