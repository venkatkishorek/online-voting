export interface Poll {
  id: string;
  title: string;
  description: string;
  options: PollOption[];
  isActive: boolean;
  createdAt: Date;
  expiresAt?: Date;
  totalVotes: number;
  createdBy: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  percentage: number;
}

export interface Vote {
  id: string;
  pollId: string;
  optionId: string;
  userId: string;
  timestamp: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  hasVoted: string[]; // Array of poll IDs the user has voted on
}
