import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../services/voting.service';
import { Poll, PollOption } from '../../models/poll.model';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());
  
  public showCreateForm = signal(false);
  public editingPoll = signal<Poll | null>(null);
  public newPoll = signal({
    title: '',
    description: '',
    options: [{ text: '' }, { text: '' }],
    isActive: true,
    expiresAt: ''
  });

  // Computed properties for template
  public readonly activePollsCount = computed(() => 
    this.polls$().filter(p => p.isActive).length
  );
  
  public readonly totalVotes = computed(() => 
    this.polls$().reduce((sum, p) => sum + p.totalVotes, 0)
  );

  constructor(private votingService: VotingService) {}

  ngOnInit(): void {
    // Initialize admin user if not exists
    if (!this.currentUser$()) {
      this.votingService.login({
        id: 'admin',
        username: 'Admin User',
        email: 'admin@voting.com',
        password: 'admin123',
        role: 'admin',
        createdAt: new Date(),
        isActive: true,
        hasVoted: []
      });
    }
  }

  toggleCreateForm(): void {
    this.showCreateForm.set(!this.showCreateForm());
    if (!this.showCreateForm()) {
      this.resetForm();
    }
  }

  addOption(): void {
    this.newPoll.update(poll => ({
      ...poll,
      options: [...poll.options, { text: '' }]
    }));
  }

  removeOption(index: number): void {
    if (this.newPoll().options.length > 2) {
      this.newPoll.update(poll => ({
        ...poll,
        options: poll.options.filter((_, i) => i !== index)
      }));
    }
  }

  updateOption(index: number, value: string): void {
    this.newPoll.update(poll => ({
      ...poll,
      options: poll.options.map((option, i) => 
        i === index ? { ...option, text: value } : option
      )
    }));
  }

  createPoll(): void {
    const pollData = this.newPoll();
    
    if (!pollData.title.trim() || !pollData.description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    const validOptions = pollData.options.filter(option => option.text.trim());
    if (validOptions.length < 2) {
      alert('Please provide at least 2 options');
      return;
    }

    const pollOptions: PollOption[] = validOptions.map(option => ({
      id: '',
      text: option.text.trim(),
      votes: 0,
      percentage: 0
    }));

    this.votingService.createPoll({
      title: pollData.title.trim(),
      description: pollData.description.trim(),
      options: pollOptions,
      isActive: pollData.isActive,
      expiresAt: pollData.expiresAt ? new Date(pollData.expiresAt) : undefined,
      createdBy: 'admin'
    });

    this.resetForm();
    this.showCreateForm.set(false);
  }

  editPoll(poll: Poll): void {
    this.editingPoll.set(poll);
    this.newPoll.set({
      title: poll.title,
      description: poll.description,
      options: poll.options.map(option => ({ text: option.text })),
      isActive: poll.isActive,
      expiresAt: poll.expiresAt ? poll.expiresAt.toISOString().slice(0, 16) : ''
    });
    this.showCreateForm.set(true);
  }

  updatePoll(): void {
    const pollData = this.newPoll();
    const poll = this.editingPoll();
    
    if (!poll) return;

    if (!pollData.title.trim() || !pollData.description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    const validOptions = pollData.options.filter(option => option.text.trim());
    if (validOptions.length < 2) {
      alert('Please provide at least 2 options');
      return;
    }

    const pollOptions: PollOption[] = validOptions.map(option => ({
      id: this.generateId(),
      text: option.text.trim(),
      votes: 0,
      percentage: 0
    }));

    this.votingService.updatePoll(poll.id, {
      title: pollData.title.trim(),
      description: pollData.description.trim(),
      options: pollOptions,
      isActive: pollData.isActive,
      expiresAt: pollData.expiresAt ? new Date(pollData.expiresAt) : undefined
    });

    this.resetForm();
    this.editingPoll.set(null);
    this.showCreateForm.set(false);
  }

  togglePollStatus(poll: Poll): void {
    this.votingService.updatePoll(poll.id, { isActive: !poll.isActive });
  }

  deletePoll(poll: Poll): void {
    if (confirm(`Are you sure you want to delete "${poll.title}"? This action cannot be undone.`)) {
      this.votingService.deletePoll(poll.id);
    }
  }

  resetForm(): void {
    this.newPoll.set({
      title: '',
      description: '',
      options: [{ text: '' }, { text: '' }],
      isActive: true,
      expiresAt: ''
    });
    this.editingPoll.set(null);
  }

  cancelEdit(): void {
    this.resetForm();
    this.showCreateForm.set(false);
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

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}
