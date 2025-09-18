export interface Election {
  id: string;
  title: string;
  description: string;
  type: ElectionType;
  status: ElectionStatus;
  startDate: Date;
  endDate: Date;
  timezone: string;
  positions: ElectionPosition[];
  candidates: string[]; // Candidate IDs
  voters: string[]; // User IDs who can vote
  settings: ElectionSettings;
  results?: ElectionResults;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string; // Admin user ID
}

export interface ElectionPosition {
  id: string;
  title: string;
  description: string;
  maxSelections: number; // How many candidates can be selected for this position
  isRequired: boolean;
  candidates: string[]; // Candidate IDs for this position
}

export interface ElectionSettings {
  allowMultipleVotes: boolean;
  requireVoterRegistration: boolean;
  showResultsBeforeEnd: boolean;
  allowWriteInCandidates: boolean;
  requirePhotoId: boolean;
  votingInstructions: string;
  customFields: CustomField[];
}

export interface CustomField {
  id: string;
  name: string;
  type: 'text' | 'number' | 'select' | 'checkbox';
  required: boolean;
  options?: string[]; // For select type
  placeholder?: string;
}

export interface ElectionResults {
  totalVotes: number;
  totalVoters: number;
  participationRate: number;
  positionResults: PositionResult[];
  generatedAt: Date;
}

export interface PositionResult {
  positionId: string;
  positionTitle: string;
  candidateResults: CandidateResult[];
  totalVotes: number;
  winner?: string; // Candidate ID
}

export interface CandidateResult {
  candidateId: string;
  candidateName: string;
  votes: number;
  percentage: number;
  isWinner: boolean;
}

export interface CreateElectionRequest {
  title: string;
  description: string;
  type: ElectionType;
  startDate: Date;
  endDate: Date;
  timezone: string;
  positions: Omit<ElectionPosition, 'id'>[];
  settings: ElectionSettings;
}

export interface UpdateElectionRequest {
  title?: string;
  description?: string;
  type?: ElectionType;
  status?: ElectionStatus;
  startDate?: Date;
  endDate?: Date;
  timezone?: string;
  positions?: ElectionPosition[];
  settings?: ElectionSettings;
  voters?: string[];
  candidates?: string[];
}

export interface ElectionVote {
  id: string;
  electionId: string;
  voterId: string;
  positionVotes: PositionVote[];
  submittedAt: Date;
  ipAddress?: string;
  userAgent?: string;
}

export interface PositionVote {
  positionId: string;
  candidateIds: string[]; // Can be multiple for positions that allow multiple selections
  writeInCandidates?: string[]; // For write-in votes
}

export type ElectionType = 'general' | 'primary' | 'runoff' | 'special' | 'referendum';
export type ElectionStatus = 'draft' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled';

export interface ElectionStatistics {
  totalElections: number;
  activeElections: number;
  completedElections: number;
  totalVotes: number;
  totalVoters: number;
  averageParticipationRate: number;
  upcomingElections: Election[];
  recentElections: Election[];
}
