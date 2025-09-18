import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.css']
})
export class LandingComponent {
  public currentYear: number = new Date().getFullYear();
  public features = [
    { icon: '🗳️', title: 'Secure Voting', desc: 'Cast votes with confidence using our secure system.' },
    { icon: '📊', title: 'Real-time Results', desc: 'See results update instantly as votes are cast.' },
    { icon: '🔐', title: 'OTP Verification', desc: 'Enhanced verification for safe and fair elections.' },
  ];
}
