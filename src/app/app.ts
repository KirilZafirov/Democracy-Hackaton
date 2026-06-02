import { ChangeDetectionStrategy, Component, OnInit, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DatePipe } from '@angular/common';

export interface NarrativeMetric {
  name: string;
  score: number;
}

export interface TimelinePoint {
  time: string;
  botsCount: number;
  organicCount: number;
}

export interface NetworkEdge {
  source: string;
  target: string;
  type: string;
}

export interface EvidencePost {
  platform: string;
  handle: string;
  text: string;
  timestamp: string;
  confidenceScore: number;
}

export interface ExplainabilityDetails {
  whyFlagged: string;
  stats: string;
  evidence: EvidencePost[];
}

export interface NarrativeCluster {
  id: string;
  name: string;
  narrative: string;
  status: string;
  confidence: number;
  volume: number;
  platforms: string[];
  creationTime: string;
  targetedGroup: string;
  targetIndividual: string;
  severity: string;
  potentialHarm: string;
  rightsAffected: string[];
  explainability: ExplainabilityDetails;
  metrics: NarrativeMetric[];
  timeline: TimelinePoint[];
  network: NetworkEdge[];
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [ReactiveFormsModule, MatIconModule, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  private http = inject(HttpClient);

  // States with explicit type safety
  narratives = signal<NarrativeCluster[]>([]);
  selectedId = signal<string | null>(null);
  selectedTab = signal<string>('metrics'); // 'metrics' | 'timeline' | 'evidence' | 'rights'
  genderFilter = signal<string>('all'); // 'all' | 'politicians' | 'journalists' | 'activists'
  searchTerm = signal<string>('');
  aiAdvisoryReport = signal<string>('');
  
  // Loading and simulating triggers
  isGeneratingReport = signal<boolean>(false);
  isSimulating = signal<boolean>(false);
  isScanningCustom = signal<boolean>(false);

  // Reactive Sandbox Form (Replaces ngModel in compliance with framework rules)
  customScanForm = new FormGroup({
    postsText: new FormControl('', [Validators.required, Validators.minLength(15)]),
    targetGroup: new FormControl('Women politicians & candidates')
  });

  // Computed filtered list
  filteredNarratives = computed(() => {
    let list = this.narratives();
    const filter = this.genderFilter();
    const search = this.searchTerm().trim().toLowerCase();

    if (filter !== 'all') {
      list = list.filter(n => {
        const group = (n.targetedGroup || '').toLowerCase();
        if (filter === 'politicians') {
          return group.includes('politician') || group.includes('candidate');
        }
        if (filter === 'journalists') {
          return group.includes('journalist') || group.includes('media');
        }
        if (filter === 'activists') {
          return group.includes('activist') || group.includes('leader');
        }
        return true;
      });
    }

    if (search) {
      list = list.filter(n => 
        n.name.toLowerCase().includes(search) || 
        n.narrative.toLowerCase().includes(search) || 
        (n.targetIndividual || '').toLowerCase().includes(search) ||
        (n.targetedGroup || '').toLowerCase().includes(search)
      );
    }

    return list;
  });

  // Computed selected narrative details
  selectedNarrative = computed(() => {
    const currentId = this.selectedId();
    if (!currentId) return null;
    return this.narratives().find(n => n.id === currentId) || null;
  });

  ngOnInit() {
    this.loadNarratives();
  }

  loadNarratives() {
    this.http.get<{ success: boolean; narratives: NarrativeCluster[] }>('/api/narratives').subscribe({
      next: (res) => {
        if (res.success && res.narratives?.length > 0) {
          this.narratives.set(res.narratives);
          // Auto select first narrative if idle
          if (!this.selectedId()) {
            this.selectedId.set(res.narratives[0].id);
          }
        }
      },
      error: (err) => console.error("CIVIC fetch narratives failed:", err)
    });
  }

  // Filter modifiers
  setGenderFilter(filter: string) {
    this.genderFilter.set(filter);
  }

  onSearchInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
  }

  // Operations and simulations
  simulateBotSpike() {
    const currentId = this.selectedId();
    if (!currentId) return;

    this.isSimulating.set(true);
    this.http.post<{ success: boolean; narrative: NarrativeCluster }>(`/api/narratives/${currentId}/simulate`, {}).subscribe({
      next: (res) => {
        this.isSimulating.set(false);
        if (res.success && res.narrative) {
          // Update narrative item in list
          this.narratives.update(list => list.map(n => n.id === currentId ? res.narrative : n));
          // Clear generated report as metadata shifted
          this.aiAdvisoryReport.set('');
        }
      },
      error: (err) => {
        this.isSimulating.set(false);
        console.error("Simulation failed:", err);
      }
    });
  }

  draftAIActionBrief() {
    const currentId = this.selectedId();
    if (!currentId) return;

    this.isGeneratingReport.set(true);
    this.aiAdvisoryReport.set('');

    this.http.post<{ success: boolean; advice: string }>(`/api/narratives/${currentId}/ai-advise`, {}).subscribe({
      next: (res) => {
        this.isGeneratingReport.set(false);
        if (res.success && res.advice) {
          this.aiAdvisoryReport.set(res.advice);
        }
      },
      error: (err) => {
        this.isGeneratingReport.set(false);
        this.aiAdvisoryReport.set("### Scan Timeout\nFailed to reach the Gemini server-side agent. Standard localized briefing applies.");
        console.error("Explanatory advice error:", err);
      }
    });
  }

  scanReactiveFeed() {
    if (this.customScanForm.invalid) return;

    this.isScanningCustom.set(true);
    const formValue = this.customScanForm.value;

    this.http.post<{ success: boolean; narrative: NarrativeCluster }>('/api/scan-custom', {
      postsText: formValue.postsText,
      targetGroup: formValue.targetGroup
    }).subscribe({
      next: (res) => {
        this.isScanningCustom.set(false);
        if (res.success && res.narrative) {
          // Add newly evaluated narrative onto top of watchlist
          this.narratives.update(list => [res.narrative, ...list]);
          this.selectedId.set(res.narrative.id);
          
          // Reset custom form inputs
          this.customScanForm.get('postsText')?.reset();
          
          // Reset tabs
          this.selectedTab.set('metrics');
          this.aiAdvisoryReport.set('');
        }
      },
      error: (err) => {
        this.isScanningCustom.set(false);
        console.error("Custom scan failed:", err);
      }
    });
  }

  printDossier() {
    window.print();
  }

  // Basic markdown utility renderer for presentation in HTML safely
  parseMarkdown(md: string): string {
    if (!md) return '';
    
    let html = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
      
    // Format headers
    html = html.replace(/^### (.*$)/gim, '<h4 class="text-sm font-bold text-sky-400 mt-4 mb-2 flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-sky-400"></span> $1</h4>');
    html = html.replace(/^#### (.*$)/gim, '<h5 class="text-xs font-bold text-emerald-400 mt-3 mb-1 font-mono">$1</h5>');
    html = html.replace(/^## (.*$)/gim, '<h3 class="text-base font-extrabold text-blue-300 mt-5 mb-3">$1</h3>');
    
    // Bold tags
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>');
    
    // Bullet tags
    html = html.replace(/^\s*-\s*(.*$)/gim, '<li class="ml-4 list-disc text-slate-300 mt-1">$1</li>');
    html = html.replace(/^\s*\*\s*(.*$)/gim, '<li class="ml-4 list-disc text-slate-300 mt-1">$1</li>');
    html = html.replace(/^\s*\d+\.\s*(.*$)/gim, '<li class="ml-4 list-decimal text-slate-300 mt-1">$1</li>');
    
    // Convert lines split to HTML breaks
    html = html.replace(/\n/g, '<br>');
    
    return html;
  }
}
