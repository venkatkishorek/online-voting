import { Injectable, signal, computed } from '@angular/core';
import { Candidate, CreateCandidateRequest, UpdateCandidateRequest } from '../models/candidate.model';

@Injectable({
  providedIn: 'root'
})
export class CandidateService {
  private readonly STORAGE_KEY = 'voting_candidates';

  // Signals for reactive state management
  private readonly candidates = signal<Candidate[]>([]);

  // Computed properties
  public readonly allCandidates$ = computed(() => this.candidates());
  public readonly activeCandidates$ = computed(() => 
    this.candidates().filter(candidate => candidate.isActive)
  );
  public readonly candidatesByPosition$ = computed(() => {
    const candidates = this.candidates();
    const grouped: { [position: string]: Candidate[] } = {};
    
    candidates.forEach(candidate => {
      if (!grouped[candidate.position]) {
        grouped[candidate.position] = [];
      }
      grouped[candidate.position].push(candidate);
    });
    
    return grouped;
  });

  constructor() {
    this.loadCandidatesFromStorage();
    this.initializeDefaultCandidates();
  }

  // CRUD Operations
  createCandidate(request: CreateCandidateRequest): Candidate {
    const newCandidate: Candidate = {
      id: this.generateId(),
      name: request.name,
      email: request.email,
      party: request.party,
      position: request.position,
      bio: request.bio,
      imageUrl: request.imageUrl || this.getDefaultImageUrl(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      votes: 0
    };

    this.candidates.update(candidates => [...candidates, newCandidate]);
    this.saveCandidatesToStorage();
    return newCandidate;
  }

  updateCandidate(id: string, request: UpdateCandidateRequest): boolean {
    const candidateIndex = this.candidates().findIndex(c => c.id === id);
    if (candidateIndex === -1) return false;

    this.candidates.update(candidates => 
      candidates.map(candidate => 
        candidate.id === id 
          ? { ...candidate, ...request, updatedAt: new Date() }
          : candidate
      )
    );
    this.saveCandidatesToStorage();
    return true;
  }

  deleteCandidate(id: string): boolean {
    const candidateIndex = this.candidates().findIndex(c => c.id === id);
    if (candidateIndex === -1) return false;

    this.candidates.update(candidates => 
      candidates.filter(candidate => candidate.id !== id)
    );
    this.saveCandidatesToStorage();
    return true;
  }

  getCandidateById(id: string): Candidate | undefined {
    return this.candidates().find(candidate => candidate.id === id);
  }

  toggleCandidateStatus(id: string): boolean {
    const candidate = this.getCandidateById(id);
    if (!candidate) return false;

    return this.updateCandidate(id, { isActive: !candidate.isActive });
  }

  addVote(candidateId: string): boolean {
    const candidate = this.getCandidateById(candidateId);
    if (!candidate) return false;

    this.candidates.update(candidates =>
      candidates.map(c =>
        c.id === candidateId
          ? { ...c, votes: c.votes + 1, updatedAt: new Date() }
          : c
      )
    );
    this.saveCandidatesToStorage();
    return true;
  }

  removeVote(candidateId: string): boolean {
    const candidate = this.getCandidateById(candidateId);
    if (!candidate || candidate.votes <= 0) return false;

    this.candidates.update(candidates =>
      candidates.map(c =>
        c.id === candidateId
          ? { ...c, votes: Math.max(0, c.votes - 1), updatedAt: new Date() }
          : c
      )
    );
    this.saveCandidatesToStorage();
    return true;
  }

  // Search and filter
  searchCandidates(query: string): Candidate[] {
    const searchTerm = query.toLowerCase();
    return this.candidates().filter(candidate =>
      candidate.name.toLowerCase().includes(searchTerm) ||
      candidate.party.toLowerCase().includes(searchTerm) ||
      candidate.position.toLowerCase().includes(searchTerm) ||
      candidate.email.toLowerCase().includes(searchTerm)
    );
  }

  getCandidatesByPosition(position: string): Candidate[] {
    return this.candidates().filter(candidate => 
      candidate.position.toLowerCase() === position.toLowerCase()
    );
  }

  // Statistics
  getTotalCandidates(): number {
    return this.candidates().length;
  }

  getActiveCandidatesCount(): number {
    return this.activeCandidates$().length;
  }

  getTotalVotes(): number {
    return this.candidates().reduce((total, candidate) => total + candidate.votes, 0);
  }

  getCandidatesByVoteCount(): Candidate[] {
    return [...this.candidates()].sort((a, b) => b.votes - a.votes);
  }

  // Private helper methods
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private getDefaultImageUrl(): string {
    const avatars = [
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face'
    ];
    return avatars[Math.floor(Math.random() * avatars.length)];
  }

  private loadCandidatesFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const candidates = JSON.parse(stored).map((c: any) => ({
          ...c,
          createdAt: new Date(c.createdAt),
          updatedAt: new Date(c.updatedAt)
        }));
        this.candidates.set(candidates);
      }
    } catch (error) {
      console.error('Error loading candidates from storage:', error);
    }
  }

  private saveCandidatesToStorage(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.candidates()));
    } catch (error) {
      console.error('Error saving candidates to storage:', error);
    }
  }

  private initializeDefaultCandidates(): void {
    if (this.candidates().length === 0) {
      const defaultCandidates: CreateCandidateRequest[] = [
        {
          name: 'John Smith',
          email: 'john.smith@example.com',
          party: 'Progressive Party',
          position: 'President',
          bio: 'Experienced leader with 10 years in public service. Committed to transparency and innovation.',
          imageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face'
        },
        {
          name: 'Sarah Johnson',
          email: 'sarah.johnson@example.com',
          party: 'Conservative Alliance',
          position: 'President',
          bio: 'Dedicated to traditional values and economic growth. Former business executive.',
          imageUrl: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face'
        },
        {
          name: 'Michael Chen',
          email: 'michael.chen@example.com',
          party: 'Green Future',
          position: 'Mayor',
          bio: 'Environmental advocate with focus on sustainable development and community engagement.',
          imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face'
        },
        {
          name: 'Emily Davis',
          email: 'emily.davis@example.com',
          party: 'Liberal Democrats',
          position: 'Mayor',
          bio: 'Community organizer and education advocate. Committed to social justice and equality.',
          imageUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face'
        }
      ];

      defaultCandidates.forEach(candidate => {
        this.createCandidate(candidate);
      });
    }
  }
}



