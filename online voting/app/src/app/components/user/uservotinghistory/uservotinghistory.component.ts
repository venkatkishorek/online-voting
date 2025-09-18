import { Component, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../../services/voting.service';
import { Poll, Vote } from '../../../models/poll.model';

interface VoteWithPoll {
  vote: Vote;
  poll: Poll | undefined;
}

@Component({
  selector: 'app-uservotinghistory',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './uservotinghistory.component.html',
  styleUrls: ['./uservotinghistory.component.css']
})
export class UservotinghistoryComponent {
  public readonly votes$ = computed(() => this.votingService.votes$());
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());

  public readonly userVotes = computed<VoteWithPoll[]>(() => {
    const user = this.currentUser$();
    if (!user) return [];
    const allVotes = this.votes$();
    const polls = this.polls$();
    return allVotes
      .filter(v => v.userId === user.id)
      .map(v => ({ vote: v, poll: polls.find(p => p.id === v.pollId) }))
      .sort((a, b) => b.vote.timestamp.getTime() - a.vote.timestamp.getTime());
  });

  constructor(private votingService: VotingService) {}

  public formatDate(date: Date): string {
    return new Date(date).toLocaleString();
  }
}

