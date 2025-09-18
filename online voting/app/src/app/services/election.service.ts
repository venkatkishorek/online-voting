import { Injectable, signal, computed } from '@angular/core';
import { Election, CreateElectionRequest, UpdateElectionRequest, ElectionVote, ElectionStatistics, ElectionStatus, ElectionType } from '../models/election.model';

@Injectable({
  providedIn: 'root'
})
export class ElectionService {
  private readonly STORAGE_KEY = 'voting_elections';
  private readonly VOTES_STORAGE_KEY = 'voting_election_votes';

  // Signals for reactive state management
  private readonly elections = signal<Election[]>([]);
  private readonly votes = signal<ElectionVote[]>([]);

  // Computed properties
  public readonly allElections$ = computed(() => this.elections());
  public readonly activeElections$ = computed(() => 
    this.elections().filter(election => election.status === 'active')
  );
  public readonly scheduledElections$ = computed(() => 
    this.elections().filter(election => election.status === 'scheduled')
  );
  public readonly completedElections$ = computed(() => 
    this.elections().filter(election => election.status === 'completed')
  );
  public readonly draftElections$ = computed(() => 
    this.elections().filter(election => election.status === 'draft')
  );

  // Statistics
  public readonly statistics$ = computed(() => this.calculateStatistics());

  constructor() {
    this.loadElectionsFromStorage();
    this.loadVotesFromStorage();
    this.initializeDefaultElections();
  }

  // CRUD Operations
  createElection(request: CreateElectionRequest): Election {
    const newElection: Election = {
      id: this.generateId(),
      title: request.title,
      description: request.description,
      type: request.type,
      status: 'draft',
      startDate: request.startDate,
      endDate: request.endDate,
      timezone: request.timezone,
      positions: request.positions.map(pos => ({
        ...pos,
        id: this.generateId()
      })),
      candidates: [],
      voters: [],
      settings: request.settings,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'admin' // In a real app, this would be the current user ID
    };

    this.elections.update(elections => [...elections, newElection]);
    this.saveElectionsToStorage();
    return newElection;
  }

  updateElection(id: string, request: UpdateElectionRequest): boolean {
    const electionIndex = this.elections().findIndex(e => e.id === id);
    if (electionIndex === -1) return false;

    this.elections.update(elections => 
      elections.map(election => 
        election.id === id 
          ? { 
              ...election, 
              ...request, 
              updatedAt: new Date(),
              positions: request.positions ? request.positions.map(pos => ({
                ...pos,
                id: pos.id || this.generateId()
              })) : election.positions
            }
          : election
      )
    );
    this.saveElectionsToStorage();
    return true;
  }

  deleteElection(id: string): boolean {
    const electionIndex = this.elections().findIndex(e => e.id === id);
    if (electionIndex === -1) return false;

    // Also delete associated votes
    this.votes.update(votes => votes.filter(vote => vote.electionId !== id));

    this.elections.update(elections => 
      elections.filter(election => election.id !== id)
    );
    this.saveElectionsToStorage();
    this.saveVotesToStorage();
    return true;
  }

  getElectionById(id: string): Election | undefined {
    return this.elections().find(election => election.id === id);
  }

  // Election Management
  startElection(id: string): boolean {
    const election = this.getElectionById(id);
    if (!election || election.status !== 'scheduled') return false;

    return this.updateElection(id, { 
      status: 'active',
      startDate: new Date()
    });
  }

  pauseElection(id: string): boolean {
    const election = this.getElectionById(id);
    if (!election || election.status !== 'active') return false;

    return this.updateElection(id, { status: 'paused' });
  }

  resumeElection(id: string): boolean {
    const election = this.getElectionById(id);
    if (!election || election.status !== 'paused') return false;

    return this.updateElection(id, { status: 'active' });
  }

  endElection(id: string): boolean {
    const election = this.getElectionById(id);
    if (!election || !['active', 'paused'].includes(election.status)) return false;

    return this.updateElection(id, { 
      status: 'completed',
      endDate: new Date()
    });
  }

  // Candidate Management
  addCandidateToElection(electionId: string, candidateId: string, positionId?: string): boolean {
    const election = this.getElectionById(electionId);
    if (!election) return false;

    const updatedElection = { ...election };
    
    // Add to general candidates list
    if (!updatedElection.candidates.includes(candidateId)) {
      updatedElection.candidates.push(candidateId);
    }

    // Add to specific position if provided
    if (positionId) {
      const position = updatedElection.positions.find(p => p.id === positionId);
      if (position && !position.candidates.includes(candidateId)) {
        position.candidates.push(candidateId);
      }
    }

    return this.updateElection(electionId, updatedElection);
  }

  removeCandidateFromElection(electionId: string, candidateId: string): boolean {
    const election = this.getElectionById(electionId);
    if (!election) return false;

    const updatedElection = { ...election };
    
    // Remove from general candidates list
    updatedElection.candidates = updatedElection.candidates.filter(id => id !== candidateId);

    // Remove from all positions
    updatedElection.positions = updatedElection.positions.map(position => ({
      ...position,
      candidates: position.candidates.filter(id => id !== candidateId)
    }));

    return this.updateElection(electionId, updatedElection);
  }

  // Voter Management
  addVoterToElection(electionId: string, voterId: string): boolean {
    const election = this.getElectionById(electionId);
    if (!election) return false;

    if (election.voters.includes(voterId)) return true; // Already added

    return this.updateElection(electionId, {
      voters: [...election.voters, voterId]
    });
  }

  removeVoterFromElection(electionId: string, voterId: string): boolean {
    const election = this.getElectionById(electionId);
    if (!election) return false;

    return this.updateElection(electionId, {
      voters: election.voters.filter(id => id !== voterId)
    });
  }

  // Voting
  submitVote(electionId: string, voterId: string, positionVotes: any[]): boolean {
    const election = this.getElectionById(electionId);
    if (!election || election.status !== 'active') return false;

    // Check if voter has already voted
    const existingVote = this.votes().find(v => v.electionId === electionId && v.voterId === voterId);
    if (existingVote) return false;

    const newVote: ElectionVote = {
      id: this.generateId(),
      electionId,
      voterId,
      positionVotes,
      submittedAt: new Date(),
      ipAddress: '127.0.0.1', // In a real app, get actual IP
      userAgent: navigator.userAgent
    };

    this.votes.update(votes => [...votes, newVote]);
    this.saveVotesToStorage();
    return true;
  }

  hasUserVoted(electionId: string, voterId: string): boolean {
    return this.votes().some(vote => vote.electionId === electionId && vote.voterId === voterId);
  }

  getUserVote(electionId: string, voterId: string): ElectionVote | undefined {
    return this.votes().find(vote => vote.electionId === electionId && vote.voterId === voterId);
  }

  // Results and Statistics
  getElectionResults(electionId: string): any {
    const election = this.getElectionById(electionId);
    if (!election) return null;

    const electionVotes = this.votes().filter(vote => vote.electionId === electionId);
    const results = {
      totalVotes: electionVotes.length,
      totalVoters: election.voters.length,
      participationRate: election.voters.length > 0 ? (electionVotes.length / election.voters.length) * 100 : 0,
      positionResults: election.positions.map(position => {
        const positionVotes = electionVotes.flatMap(vote => 
          vote.positionVotes.filter(pv => pv.positionId === position.id)
        );

        const candidateResults = position.candidates.map(candidateId => {
          const votes = positionVotes.filter(pv => pv.candidateIds.includes(candidateId)).length;
          return {
            candidateId,
            candidateName: `Candidate ${candidateId}`, // In real app, get from candidate service
            votes,
            percentage: positionVotes.length > 0 ? (votes / positionVotes.length) * 100 : 0,
            isWinner: false // Will be calculated after all candidates
          };
        });

        // Determine winner
        const maxVotes = Math.max(...candidateResults.map(cr => cr.votes));
        candidateResults.forEach(cr => {
          cr.isWinner = cr.votes === maxVotes && cr.votes > 0;
        });

        return {
          positionId: position.id,
          positionTitle: position.title,
          candidateResults,
          totalVotes: positionVotes.length
        };
      }),
      generatedAt: new Date()
    };

    return results;
  }

  // Search and Filter
  searchElections(query: string): Election[] {
    const searchTerm = query.toLowerCase();
    return this.elections().filter(election =>
      election.title.toLowerCase().includes(searchTerm) ||
      election.description.toLowerCase().includes(searchTerm) ||
      election.type.toLowerCase().includes(searchTerm)
    );
  }

  getElectionsByStatus(status: ElectionStatus): Election[] {
    return this.elections().filter(election => election.status === status);
  }

  getElectionsByType(type: ElectionType): Election[] {
    return this.elections().filter(election => election.type === type);
  }

  getUpcomingElections(): Election[] {
    const now = new Date();
    return this.elections().filter(election => 
      election.status === 'scheduled' && 
      new Date(election.startDate) > now
    );
  }

  // Private helper methods
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  private calculateStatistics(): ElectionStatistics {
    const elections = this.elections();
    const votes = this.votes();
    
    const activeElections = elections.filter(e => e.status === 'active');
    const completedElections = elections.filter(e => e.status === 'completed');
    const upcomingElections = this.getUpcomingElections();
    const recentElections = elections
      .filter(e => e.status === 'completed')
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);

    const totalVotes = votes.length;
    const totalVoters = new Set(votes.map(v => v.voterId)).size;
    const averageParticipationRate = elections.length > 0 
      ? elections.reduce((sum, e) => {
          const electionVotes = votes.filter(v => v.electionId === e.id);
          const participationRate = e.voters.length > 0 ? (electionVotes.length / e.voters.length) * 100 : 0;
          return sum + participationRate;
        }, 0) / elections.length
      : 0;

    return {
      totalElections: elections.length,
      activeElections: activeElections.length,
      completedElections: completedElections.length,
      totalVotes,
      totalVoters,
      averageParticipationRate,
      upcomingElections,
      recentElections
    };
  }

  private loadElectionsFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const elections = JSON.parse(stored).map((e: any) => ({
          ...e,
          startDate: new Date(e.startDate),
          endDate: new Date(e.endDate),
          createdAt: new Date(e.createdAt),
          updatedAt: new Date(e.updatedAt)
        }));
        this.elections.set(elections);
      }
    } catch (error) {
      console.error('Error loading elections from storage:', error);
    }
  }

  private saveElectionsToStorage(): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.elections()));
    } catch (error) {
      console.error('Error saving elections to storage:', error);
    }
  }

  private loadVotesFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.VOTES_STORAGE_KEY);
      if (stored) {
        const votes = JSON.parse(stored).map((v: any) => ({
          ...v,
          submittedAt: new Date(v.submittedAt)
        }));
        this.votes.set(votes);
      }
    } catch (error) {
      console.error('Error loading votes from storage:', error);
    }
  }

  private saveVotesToStorage(): void {
    try {
      localStorage.setItem(this.VOTES_STORAGE_KEY, JSON.stringify(this.votes()));
    } catch (error) {
      console.error('Error saving votes to storage:', error);
    }
  }

  private initializeDefaultElections(): void {
    if (this.elections().length === 0) {
      const defaultElections: CreateElectionRequest[] = [
        {
          title: '2024 General Election',
          description: 'Annual general election for all positions',
          type: 'general',
          startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
          endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 2 weeks from now
          timezone: 'UTC',
          positions: [
            {
              title: 'President',
              description: 'Chief Executive Officer',
              maxSelections: 1,
              isRequired: true,
              candidates: []
            },
            {
              title: 'Mayor',
              description: 'City Mayor',
              maxSelections: 1,
              isRequired: true,
              candidates: []
            }
          ],
          settings: {
            allowMultipleVotes: false,
            requireVoterRegistration: true,
            showResultsBeforeEnd: false,
            allowWriteInCandidates: true,
            requirePhotoId: false,
            votingInstructions: 'Please select your preferred candidate for each position.',
            customFields: []
          }
        },
        {
          title: 'Student Council Election',
          description: 'Election for student council representatives',
          type: 'special',
          startDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
          timezone: 'UTC',
          positions: [
            {
              title: 'Student President',
              description: 'Student body president',
              maxSelections: 1,
              isRequired: true,
              candidates: []
            }
          ],
          settings: {
            allowMultipleVotes: false,
            requireVoterRegistration: false,
            showResultsBeforeEnd: true,
            allowWriteInCandidates: false,
            requirePhotoId: false,
            votingInstructions: 'Vote for your preferred student council representative.',
            customFields: []
          }
        }
      ];

      defaultElections.forEach(election => {
        this.createElection(election);
      });
    }
  }
}
