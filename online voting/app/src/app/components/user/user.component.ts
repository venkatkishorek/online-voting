import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../services/voting.service';
import { Poll } from '../../models/poll.model';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.css']
})
export class UserComponent implements OnInit {
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());
  
  public selectedPoll = signal<Poll | null>(null);
  public selectedOption = signal<string>('');
  public showLoginForm = signal(false);
  public userName = signal('');
  public userEmail = signal('');

  // Computed properties for template
  public readonly activePollsCount = computed(() => 
    this.polls$().filter(p => p.isActive).length
  );

  constructor(private votingService: VotingService) {}

  ngOnInit(): void {
    // Initialize user if not exists
    if (!this.currentUser$()) {
      this.showLoginForm.set(true);
    }
  }

  login(): void {
    if (!this.userName().trim() || !this.userEmail().trim()) {
      alert('Please enter your name and email');
      return;
    }

    const user = {
      id: this.generateUserId(),
      username: this.userName().trim(),
      email: this.userEmail().trim(),
      password: 'temp_password', // This will be handled by auth service
      role: 'user' as const,
      createdAt: new Date(),
      isActive: true,
      hasVoted: []
    };

    this.votingService.login(user);
    this.showLoginForm.set(false);
    this.userName.set('');
    this.userEmail.set('');
  }

  selectPoll(poll: Poll): void {
    this.selectedPoll.set(poll);
    this.selectedOption.set('');
  }

  closePollDetails(): void {
    this.selectedPoll.set(null);
    this.selectedOption.set('');
  }

  selectOption(optionId: string): void {
    this.selectedOption.set(optionId);
  }

  submitVote(): void {
    const poll = this.selectedPoll();
    const optionId = this.selectedOption();
    
    if (!poll || !optionId) {
      alert('Please select an option to vote');
      return;
    }

    const success = this.votingService.vote(poll.id, optionId);
    
    if (success) {
      alert('Vote submitted successfully!');
      this.closePollDetails();
    } else {
      alert('You have already voted on this poll or the poll is inactive');
    }
  }

  // Logout is handled by the global navigation

  hasUserVoted(poll: Poll): boolean {
    const user = this.currentUser$();
    return user ? user.hasVoted.includes(poll.id) : false;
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

  canVote(poll: Poll): boolean {
    return poll.isActive && 
           (!poll.expiresAt || new Date() < poll.expiresAt) && 
           !this.hasUserVoted(poll);
  }

  private generateUserId(): string {
    return 'user_' + Math.random().toString(36).substr(2, 9);
  }
}