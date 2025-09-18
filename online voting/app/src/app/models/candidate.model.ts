export interface Candidate {
  id: string;
  name: string;
  email: string;
  party: string;
  position: string;
  bio: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  votes: number;
}

export interface CreateCandidateRequest {
  name: string;
  email: string;
  party: string;
  position: string;
  bio: string;
  imageUrl?: string;
}

export interface UpdateCandidateRequest {
  name?: string;
  email?: string;
  party?: string;
  position?: string;
  bio?: string;
  imageUrl?: string;
  isActive?: boolean;
}



