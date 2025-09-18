import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CandidateService } from '../../../services/candidate.service';
import { Candidate, CreateCandidateRequest, UpdateCandidateRequest } from '../../../models/candidate.model';

@Component({
  selector: 'app-candidate',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './candidate.component.html',
  styleUrls: ['./candidate.component.css']
})
export class CandidateComponent implements OnInit {
  // Signals for reactive state management
  public readonly candidates$ = computed(() => this.candidateService.allCandidates$());
  public readonly activeCandidates$ = computed(() => this.candidateService.activeCandidates$());
  public readonly candidatesByPosition$ = computed(() => this.candidateService.candidatesByPosition$());
  
  // Component state
  public readonly showCreateForm = signal(false);
  public readonly showEditForm = signal(false);
  public readonly editingCandidate = signal<Candidate | null>(null);
  public readonly searchQuery = signal('');
  public readonly selectedPosition = signal('all');
  public readonly selectedParty = signal('all');
  public readonly isLoading = signal(false);
  public readonly errorMessage = signal('');
  public readonly successMessage = signal('');

  // Form data
  public readonly newCandidate = signal<CreateCandidateRequest>({
    name: '',
    email: '',
    party: '',
    position: '',
    bio: '',
    imageUrl: ''
  });

  // Statistics
  public readonly totalCandidates = computed(() => this.candidateService.getTotalCandidates());
  public readonly activeCandidatesCount = computed(() => this.candidateService.getActiveCandidatesCount());
  public readonly totalVotes = computed(() => this.candidateService.getTotalVotes());
  public readonly topCandidates = computed(() => this.candidateService.getCandidatesByVoteCount().slice(0, 5));

  // Filtered candidates
  public readonly filteredCandidates = computed(() => {
    let candidates = this.candidates$();
    
    // Filter by search query
    if (this.searchQuery()) {
      candidates = this.candidateService.searchCandidates(this.searchQuery());
    }
    
    // Filter by position
    if (this.selectedPosition() !== 'all') {
      candidates = candidates.filter(c => c.position === this.selectedPosition());
    }
    
    // Filter by party
    if (this.selectedParty() !== 'all') {
      candidates = candidates.filter(c => c.party === this.selectedParty());
    }
    
    return candidates;
  });

  // Available positions and parties
  public readonly positions = ['President', 'Mayor', 'Governor', 'Senator', 'Representative'];
  public readonly parties = computed(() => {
    const uniqueParties = [...new Set(this.candidates$().map(c => c.party))];
    return uniqueParties.sort();
  });

  constructor(private candidateService: CandidateService) {}

  ngOnInit(): void {
    // Component initialization
  }

  // Form management
  toggleCreateForm(): void {
    this.showCreateForm.update(show => !show);
    this.showEditForm.set(false);
    this.editingCandidate.set(null);
    this.clearMessages();
    this.resetForm();
  }

  toggleEditForm(candidate: Candidate): void {
    this.editingCandidate.set(candidate);
    this.showEditForm.set(true);
    this.showCreateForm.set(false);
    this.clearMessages();
  }

  cancelEdit(): void {
    this.showEditForm.set(false);
    this.editingCandidate.set(null);
    this.clearMessages();
    this.resetForm();
  }

  // CRUD operations
  createCandidate(): void {
    const candidate = this.newCandidate();
    
    if (!this.validateCandidate(candidate)) {
      return;
    }

    this.isLoading.set(true);
    this.clearMessages();

    try {
      this.candidateService.createCandidate(candidate);
      this.successMessage.set('Candidate created successfully!');
      this.resetForm();
      this.showCreateForm.set(false);
    } catch (error) {
      this.errorMessage.set('Failed to create candidate. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  updateCandidate(): void {
    const candidate = this.editingCandidate();
    if (!candidate) return;

    const updates: UpdateCandidateRequest = {
      name: this.newCandidate().name,
      email: this.newCandidate().email,
      party: this.newCandidate().party,
      position: this.newCandidate().position,
      bio: this.newCandidate().bio,
      imageUrl: this.newCandidate().imageUrl
    };

    if (!this.validateCandidate(updates)) {
      return;
    }

    this.isLoading.set(true);
    this.clearMessages();

    try {
      const success = this.candidateService.updateCandidate(candidate.id, updates);
      if (success) {
        this.successMessage.set('Candidate updated successfully!');
        this.cancelEdit();
      } else {
        this.errorMessage.set('Failed to update candidate. Please try again.');
      }
    } catch (error) {
      this.errorMessage.set('Failed to update candidate. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  deleteCandidate(candidate: Candidate): void {
    if (confirm(`Are you sure you want to delete ${candidate.name}? This action cannot be undone.`)) {
      const success = this.candidateService.deleteCandidate(candidate.id);
      if (success) {
        this.successMessage.set('Candidate deleted successfully!');
      } else {
        this.errorMessage.set('Failed to delete candidate. Please try again.');
      }
    }
  }

  toggleCandidateStatus(candidate: Candidate): void {
    const success = this.candidateService.toggleCandidateStatus(candidate.id);
    if (success) {
      const status = candidate.isActive ? 'deactivated' : 'activated';
      this.successMessage.set(`Candidate ${status} successfully!`);
    } else {
      this.errorMessage.set('Failed to update candidate status. Please try again.');
    }
  }

  // Form handling
  onFormFieldChange(field: keyof CreateCandidateRequest, value: string): void {
    this.newCandidate.update(candidate => ({
      ...candidate,
      [field]: value
    }));
    this.clearMessages();
  }

  onEditFormFieldChange(field: keyof CreateCandidateRequest, value: string): void {
    this.newCandidate.update(candidate => ({
      ...candidate,
      [field]: value
    }));
    this.clearMessages();
  }

  onSearchChange(query: string): void {
    this.searchQuery.set(query);
  }

  onPositionChange(position: string): void {
    this.selectedPosition.set(position);
  }

  onPartyChange(party: string): void {
    this.selectedParty.set(party);
  }

  // Validation
  private validateCandidate(candidate: CreateCandidateRequest | UpdateCandidateRequest): boolean {
    if (!candidate.name?.trim()) {
      this.errorMessage.set('Name is required');
      return false;
    }

    if (!candidate.email?.trim()) {
      this.errorMessage.set('Email is required');
      return false;
    }

    if (!this.isValidEmail(candidate.email)) {
      this.errorMessage.set('Please enter a valid email address');
      return false;
    }

    if (!candidate.party?.trim()) {
      this.errorMessage.set('Party is required');
      return false;
    }

    if (!candidate.position?.trim()) {
      this.errorMessage.set('Position is required');
      return false;
    }

    if (!candidate.bio?.trim()) {
      this.errorMessage.set('Bio is required');
      return false;
    }

    return true;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Utility methods
  private resetForm(): void {
    this.newCandidate.set({
      name: '',
      email: '',
      party: '',
      position: '',
      bio: '',
      imageUrl: ''
    });
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  // Statistics helpers
  getVotePercentage(candidate: Candidate): number {
    const total = this.totalVotes();
    return total > 0 ? Math.round((candidate.votes / total) * 100) : 0;
  }

  getPositionColor(position: string): string {
    const colors: { [key: string]: string } = {
      'President': '#e53e3e',
      'Mayor': '#3182ce',
      'Governor': '#38a169',
      'Senator': '#d69e2e',
      'Representative': '#805ad5'
    };
    return colors[position] || '#718096';
  }

  // Export functionality
  exportCandidates(): void {
    const candidates = this.filteredCandidates();
    const csvContent = this.convertToCSV(candidates);
    this.downloadCSV(csvContent, 'candidates.csv');
  }

  private convertToCSV(candidates: Candidate[]): string {
    const headers = ['Name', 'Email', 'Party', 'Position', 'Bio', 'Votes', 'Status', 'Created At'];
    const rows = candidates.map(c => [
      c.name,
      c.email,
      c.party,
      c.position,
      c.bio.replace(/,/g, ';'),
      c.votes.toString(),
      c.isActive ? 'Active' : 'Inactive',
      c.createdAt.toLocaleDateString()
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  private downloadCSV(content: string, filename: string): void {
    const blob = new Blob([content], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
  }
}



