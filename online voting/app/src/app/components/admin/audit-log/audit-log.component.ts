import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { VotingService } from '../../../services/voting.service';
import { AuthService } from '../../../services/auth.service';

export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  userId: string;
  username: string;
  action: string;
  details: string;
  ipAddress?: string;
  userAgent?: string;
  severity: 'info' | 'warning' | 'error' | 'success';
}

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './audit-log.component.html',
  styleUrls: ['./audit-log.component.css']
})
export class AuditLogComponent implements OnInit {
  public readonly polls$ = computed(() => this.votingService.polls$());
  public readonly currentUser$ = computed(() => this.authService.currentUser$());
  
  public auditLogs = signal<AuditLogEntry[]>([]);
  public filteredLogs = signal<AuditLogEntry[]>([]);
  public searchTerm = signal('');
  public selectedSeverity = signal<string>('all');
  public selectedDateRange = signal<string>('all');
  public isLoading = signal(false);
  public showFilters = signal(false);

  // Pagination
  public currentPage = signal(1);
  public itemsPerPage = signal(20);
  public totalPages = signal(0);

  // Computed properties for template
  public readonly successLogsCount = computed(() => 
    this.filteredLogs().filter(log => log.severity === 'success').length
  );
  
  public readonly warningLogsCount = computed(() => 
    this.filteredLogs().filter(log => log.severity === 'warning').length
  );
  
  public readonly errorLogsCount = computed(() => 
    this.filteredLogs().filter(log => log.severity === 'error').length
  );

  constructor(
    private votingService: VotingService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadAuditLogs();
    this.setupRealtimeUpdates();
  }

  loadAuditLogs(): void {
    this.isLoading.set(true);
    
    // Simulate loading delay
    setTimeout(() => {
      const logs = this.generateSampleAuditLogs();
      this.auditLogs.set(logs);
      this.applyFilters();
      this.isLoading.set(false);
    }, 1000);
  }

  setupRealtimeUpdates(): void {
    // Simulate real-time updates every 30 seconds
    setInterval(() => {
      if (Math.random() > 0.7) { // 30% chance of new log entry
        this.addRandomAuditLog();
      }
    }, 30000);
  }

  addRandomAuditLog(): void {
    const actions = [
      'User Login',
      'Poll Created',
      'Poll Updated',
      'Poll Deleted',
      'Vote Cast',
      'User Logout',
      'Settings Updated',
      'Data Exported'
    ];

    const severities: ('info' | 'warning' | 'error' | 'success')[] = ['info', 'warning', 'error', 'success'];
    
    const newLog: AuditLogEntry = {
      id: this.generateId(),
      timestamp: new Date(),
      userId: this.generateId(),
      username: `user_${Math.floor(Math.random() * 1000)}`,
      action: actions[Math.floor(Math.random() * actions.length)],
      details: `Random audit log entry ${Math.floor(Math.random() * 1000)}`,
      ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      severity: severities[Math.floor(Math.random() * severities.length)]
    };

    this.auditLogs.update(logs => [newLog, ...logs]);
    this.applyFilters();
  }

  generateSampleAuditLogs(): AuditLogEntry[] {
    const logs: AuditLogEntry[] = [];
    const now = new Date();
    
    // Generate sample logs for the past 30 days
    for (let i = 0; i < 150; i++) {
      const timestamp = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000);
      const actions = [
        'User Login', 'User Logout', 'Poll Created', 'Poll Updated', 
        'Poll Deleted', 'Vote Cast', 'Settings Updated', 'Data Exported',
        'Failed Login Attempt', 'Password Changed', 'Account Created'
      ];
      
      const severities: ('info' | 'warning' | 'error' | 'success')[] = ['info', 'warning', 'error', 'success'];
      const severity = severities[Math.floor(Math.random() * severities.length)];
      
      logs.push({
        id: this.generateId(),
        timestamp,
        userId: this.generateId(),
        username: `user_${Math.floor(Math.random() * 100)}`,
        action: actions[Math.floor(Math.random() * actions.length)],
        details: `Sample audit log entry ${i + 1}`,
        ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        severity
      });
    }
    
    return logs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
    this.applyFilters();
  }

  onSeverityChange(severity: string): void {
    this.selectedSeverity.set(severity);
    this.currentPage.set(1);
    this.applyFilters();
  }

  onDateRangeChange(range: string): void {
    this.selectedDateRange.set(range);
    this.currentPage.set(1);
    this.applyFilters();
  }

  applyFilters(): void {
    let filtered = [...this.auditLogs()];

    // Search filter
    const searchTerm = this.searchTerm().toLowerCase();
    if (searchTerm) {
      filtered = filtered.filter(log => 
        log.username.toLowerCase().includes(searchTerm) ||
        log.action.toLowerCase().includes(searchTerm) ||
        log.details.toLowerCase().includes(searchTerm) ||
        log.ipAddress?.toLowerCase().includes(searchTerm)
      );
    }

    // Severity filter
    const severity = this.selectedSeverity();
    if (severity !== 'all') {
      filtered = filtered.filter(log => log.severity === severity);
    }

    // Date range filter
    const dateRange = this.selectedDateRange();
    const now = new Date();
    if (dateRange !== 'all') {
      const days = parseInt(dateRange);
      const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(log => log.timestamp >= cutoffDate);
    }

    this.filteredLogs.set(filtered);
    this.updatePagination();
  }

  updatePagination(): void {
    const totalItems = this.filteredLogs().length;
    const totalPages = Math.ceil(totalItems / this.itemsPerPage());
    this.totalPages.set(totalPages);
    
    if (this.currentPage() > totalPages) {
      this.currentPage.set(1);
    }
  }

  getPaginatedLogs(): AuditLogEntry[] {
    const startIndex = (this.currentPage() - 1) * this.itemsPerPage();
    const endIndex = startIndex + this.itemsPerPage();
    return this.filteredLogs().slice(startIndex, endIndex);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const total = this.totalPages();
    const current = this.currentPage();
    
    const start = Math.max(1, current - 2);
    const end = Math.min(total, current + 2);
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  }

  toggleFilters(): void {
    this.showFilters.set(!this.showFilters());
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.selectedSeverity.set('all');
    this.selectedDateRange.set('all');
    this.currentPage.set(1);
    this.applyFilters();
  }

  exportLogs(): void {
    const logs = this.filteredLogs();
    const csvContent = this.convertToCSV(logs);
    this.downloadCSV(csvContent, 'audit-logs.csv');
  }

  private convertToCSV(logs: AuditLogEntry[]): string {
    const headers = ['Timestamp', 'Username', 'Action', 'Details', 'Severity', 'IP Address'];
    const rows = logs.map(log => [
      log.timestamp.toISOString(),
      log.username,
      log.action,
      log.details,
      log.severity,
      log.ipAddress || ''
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

  getSeverityClass(severity: string): string {
    switch (severity) {
      case 'success': return 'severity-success';
      case 'warning': return 'severity-warning';
      case 'error': return 'severity-error';
      case 'info': return 'severity-info';
      default: return 'severity-info';
    }
  }

  getSeverityIcon(severity: string): string {
    switch (severity) {
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'error': return '❌';
      case 'info': return 'ℹ️';
      default: return 'ℹ️';
    }
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }
}
