import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ElectionService } from '../../../services/election.service';
import { CandidateService } from '../../../services/candidate.service';
import { Election, CreateElectionRequest, UpdateElectionRequest, ElectionStatus, ElectionType } from '../../../models/election.model';

@Component({
  selector: 'app-election',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './election.component.html',
  styleUrls: ['./election.component.css']
})
export class ElectionComponent implements OnInit {
  // Services
  constructor(
    private electionService: ElectionService,
    private candidateService: CandidateService
  ) {}

  // Signals for reactive state management
  public readonly elections$ = computed(() => this.electionService.allElections$());
  public readonly activeElections$ = computed(() => this.electionService.activeElections$());
  public readonly scheduledElections$ = computed(() => this.electionService.scheduledElections$());
  public readonly completedElections$ = computed(() => this.electionService.completedElections$());
  public readonly draftElections$ = computed(() => this.electionService.draftElections$());
  public readonly statistics$ = computed(() => this.electionService.statistics$());
  
  // Component state
  public readonly showCreateForm = signal(false);
  public readonly showEditForm = signal(false);
  public readonly editingElection = signal<Election | null>(null);
  public readonly searchQuery = signal('');
  public readonly selectedStatus = signal('all');
  public readonly selectedType = signal('all');
  public readonly isLoading = signal(false);
  public readonly errorMessage = signal('');
  public readonly successMessage = signal('');

  // Form data
  public readonly newElection = signal<CreateElectionRequest & { positions: any[] }>({
    title: '',
    description: '',
    type: 'general',
    startDate: new Date(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    timezone: 'UTC',
    positions: [],
    settings: {
      allowMultipleVotes: false,
      requireVoterRegistration: true,
      showResultsBeforeEnd: false,
      allowWriteInCandidates: false,
      requirePhotoId: false,
      votingInstructions: '',
      customFields: []
    }
  });

  // Available options
  public readonly electionTypes: ElectionType[] = ['general', 'primary', 'runoff', 'special', 'referendum'];
  public readonly electionStatuses: ElectionStatus[] = ['draft', 'scheduled', 'active', 'paused', 'completed', 'cancelled'];
  public readonly availableCandidates$ = computed(() => this.candidateService.allCandidates$());

  // Filtered elections
  public readonly filteredElections = computed(() => {
    let elections = this.elections$();
    
    // Filter by search query
    if (this.searchQuery()) {
      elections = this.electionService.searchElections(this.searchQuery());
    }
    
    // Filter by status
    if (this.selectedStatus() !== 'all') {
      elections = elections.filter(e => e.status === this.selectedStatus());
    }
    
    // Filter by type
    if (this.selectedType() !== 'all') {
      elections = elections.filter(e => e.type === this.selectedType());
    }
    
    return elections;
  });

  ngOnInit(): void {
    // Component initialization
  }

  // Form management
  toggleCreateForm(): void {
    this.showCreateForm.update(show => !show);
    this.showEditForm.set(false);
    this.editingElection.set(null);
    this.clearMessages();
    this.resetForm();
  }

  toggleEditForm(election: Election): void {
    this.editingElection.set(election);
    this.showEditForm.set(true);
    this.showCreateForm.set(false);
    this.clearMessages();
    this.populateForm(election);
  }

  cancelEdit(): void {
    this.showEditForm.set(false);
    this.editingElection.set(null);
    this.clearMessages();
    this.resetForm();
  }

  // CRUD operations
  createElection(): void {
    const election = this.newElection();
    
    if (!this.validateElection(election)) {
      return;
    }

    this.isLoading.set(true);
    this.clearMessages();

    try {
      this.electionService.createElection(election);
      this.successMessage.set('Election created successfully!');
      this.resetForm();
      this.showCreateForm.set(false);
    } catch (error) {
      this.errorMessage.set('Failed to create election. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  updateElection(): void {
    const election = this.editingElection();
    if (!election) return;

    const updates: UpdateElectionRequest = {
      title: this.newElection().title,
      description: this.newElection().description,
      type: this.newElection().type,
      startDate: this.newElection().startDate,
      endDate: this.newElection().endDate,
      timezone: this.newElection().timezone,
      positions: this.newElection().positions,
      settings: this.newElection().settings
    };

    if (!this.validateElection(updates)) {
      return;
    }

    this.isLoading.set(true);
    this.clearMessages();

    try {
      const success = this.electionService.updateElection(election.id, updates);
      if (success) {
        this.successMessage.set('Election updated successfully!');
        this.cancelEdit();
      } else {
        this.errorMessage.set('Failed to update election. Please try again.');
      }
    } catch (error) {
      this.errorMessage.set('Failed to update election. Please try again.');
    } finally {
      this.isLoading.set(false);
    }
  }

  deleteElection(election: Election): void {
    if (confirm(`Are you sure you want to delete "${election.title}"? This action cannot be undone.`)) {
      const success = this.electionService.deleteElection(election.id);
      if (success) {
        this.successMessage.set('Election deleted successfully!');
      } else {
        this.errorMessage.set('Failed to delete election. Please try again.');
      }
    }
  }

  // Election management
  startElection(election: Election): void {
    const success = this.electionService.startElection(election.id);
    if (success) {
      this.successMessage.set('Election started successfully!');
    } else {
      this.errorMessage.set('Failed to start election. Please try again.');
    }
  }

  pauseElection(election: Election): void {
    const success = this.electionService.pauseElection(election.id);
    if (success) {
      this.successMessage.set('Election paused successfully!');
    } else {
      this.errorMessage.set('Failed to pause election. Please try again.');
    }
  }

  resumeElection(election: Election): void {
    const success = this.electionService.resumeElection(election.id);
    if (success) {
      this.successMessage.set('Election resumed successfully!');
    } else {
      this.errorMessage.set('Failed to resume election. Please try again.');
    }
  }

  endElection(election: Election): void {
    if (confirm(`Are you sure you want to end "${election.title}"? This action cannot be undone.`)) {
      const success = this.electionService.endElection(election.id);
      if (success) {
        this.successMessage.set('Election ended successfully!');
      } else {
        this.errorMessage.set('Failed to end election. Please try again.');
      }
    }
  }

  // Form handling
  onFormFieldChange(field: keyof CreateElectionRequest, value: any): void {
    this.newElection.update(election => ({
      ...election,
      [field]: field === 'startDate' || field === 'endDate' ? new Date(value) : value
    }));
    this.clearMessages();
  }

  onSettingsChange(field: keyof any, value: any): void {
    this.newElection.update(election => ({
      ...election,
      settings: {
        ...election.settings,
        [field]: value
      }
    }));
    this.clearMessages();
  }

  onSearchChange(query: string): void {
    this.searchQuery.set(query);
  }

  onStatusChange(status: string): void {
    this.selectedStatus.set(status);
  }

  onTypeChange(type: string): void {
    this.selectedType.set(type);
  }

  // Position management
  addPosition(): void {
    this.newElection.update(election => ({
      ...election,
      positions: [
        ...election.positions,
        {
          title: '',
          description: '',
          maxSelections: 1,
          isRequired: true,
          candidates: []
        }
      ]
    }));
  }

  removePosition(index: number): void {
    this.newElection.update(election => ({
      ...election,
      positions: election.positions.filter((_, i) => i !== index)
    }));
  }

  updatePosition(index: number, field: string, value: any): void {
    this.newElection.update(election => ({
      ...election,
      positions: election.positions.map((pos, i) => 
        i === index ? { ...pos, [field]: value } : pos
      )
    }));
  }

  // Validation
  private validateElection(election: CreateElectionRequest | UpdateElectionRequest): boolean {
    if (!election.title?.trim()) {
      this.errorMessage.set('Title is required');
      return false;
    }

    if (!election.description?.trim()) {
      this.errorMessage.set('Description is required');
      return false;
    }

    if (!election.startDate) {
      this.errorMessage.set('Start date is required');
      return false;
    }

    if (!election.endDate) {
      this.errorMessage.set('End date is required');
      return false;
    }

    if (new Date(election.startDate) >= new Date(election.endDate)) {
      this.errorMessage.set('End date must be after start date');
      return false;
    }

    if (!election.positions || election.positions.length === 0) {
      this.errorMessage.set('At least one position is required');
      return false;
    }

    for (let i = 0; i < election.positions.length; i++) {
      const position = election.positions[i];
      if (!position.title?.trim()) {
        this.errorMessage.set(`Position ${i + 1} title is required`);
        return false;
      }
      if (position.maxSelections < 1) {
        this.errorMessage.set(`Position ${i + 1} must allow at least 1 selection`);
        return false;
      }
    }

    return true;
  }

  // Utility methods
  private resetForm(): void {
    this.newElection.set({
      title: '',
      description: '',
      type: 'general',
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      timezone: 'UTC',
      positions: [],
      settings: {
        allowMultipleVotes: false,
        requireVoterRegistration: true,
        showResultsBeforeEnd: false,
        allowWriteInCandidates: false,
        requirePhotoId: false,
        votingInstructions: '',
        customFields: []
      }
    });
  }

  private populateForm(election: Election): void {
    this.newElection.set({
      title: election.title,
      description: election.description,
      type: election.type,
      startDate: election.startDate,
      endDate: election.endDate,
      timezone: election.timezone,
      positions: election.positions.map(pos => ({
        id: pos.id,
        title: pos.title,
        description: pos.description,
        maxSelections: pos.maxSelections,
        isRequired: pos.isRequired,
        candidates: pos.candidates
      })),
      settings: election.settings
    });
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  // Display helpers
  getStatusColor(status: ElectionStatus): string {
    const colors: { [key in ElectionStatus]: string } = {
      'draft': '#718096',
      'scheduled': '#3182ce',
      'active': '#38a169',
      'paused': '#d69e2e',
      'completed': '#805ad5',
      'cancelled': '#e53e3e'
    };
    return colors[status] || '#718096';
  }

  getTypeColor(type: ElectionType): string {
    const colors: { [key in ElectionType]: string } = {
      'general': '#667eea',
      'primary': '#38a169',
      'runoff': '#d69e2e',
      'special': '#805ad5',
      'referendum': '#e53e3e'
    };
    return colors[type] || '#718096';
  }

  getStatusIcon(status: ElectionStatus): string {
    const icons: { [key in ElectionStatus]: string } = {
      'draft': '📝',
      'scheduled': '⏰',
      'active': '🟢',
      'paused': '⏸️',
      'completed': '✅',
      'cancelled': '❌'
    };
    return icons[status] || '❓';
  }

  formatDate(date: Date): string {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  isElectionActive(election: Election): boolean {
    const now = new Date();
    const startDate = new Date(election.startDate);
    const endDate = new Date(election.endDate);
    return election.status === 'active' && now >= startDate && now <= endDate;
  }

  isElectionUpcoming(election: Election): boolean {
    const now = new Date();
    const startDate = new Date(election.startDate);
    return election.status === 'scheduled' && startDate > now;
  }

  isElectionPast(election: Election): boolean {
    const now = new Date();
    const endDate = new Date(election.endDate);
    return election.status === 'completed' || (election.status === 'active' && endDate < now);
  }

  // Export functionality
  exportElections(): void {
    const elections = this.filteredElections();
    const csvContent = this.convertToCSV(elections);
    this.downloadCSV(csvContent, 'elections.csv');
  }

  private convertToCSV(elections: Election[]): string {
    const headers = ['Title', 'Type', 'Status', 'Start Date', 'End Date', 'Positions', 'Voters', 'Created At'];
    const rows = elections.map(e => [
      e.title,
      e.type,
      e.status,
      this.formatDate(e.startDate),
      this.formatDate(e.endDate),
      e.positions.length.toString(),
      e.voters.length.toString(),
      this.formatDate(e.createdAt)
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
