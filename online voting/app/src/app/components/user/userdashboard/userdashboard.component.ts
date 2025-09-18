import { Component, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../../services/voting.service';

@Component({
  selector: 'app-userdashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './userdashboard.component.html',
  styleUrls: ['./userdashboard.component.css']
})
export class UserdashboardComponent {
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.votingService.currentUser$());

  public readonly activePollsCount = computed(() =>
    this.polls$().filter(p => p.isActive && (!p.expiresAt || new Date() < p.expiresAt)).length
  );

  public readonly totalVotes = computed(() =>
    this.polls$().reduce((acc, p) => acc + p.totalVotes, 0)
  );

  constructor(private votingService: VotingService) {}
}

