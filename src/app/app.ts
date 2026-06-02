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
  
  // Custom Epic 2 File Upload & Summary states
  uploadedFileName = signal<string | null>(null);
  uploadedSummary = signal<string | null>(null);
  
  // Custom Epic 3 Table Sort states
  viewMode = signal<'cards' | 'table'>('cards'); // 'cards' | 'table'
  sortBy = signal<string>('confidence'); // 'confidence' | 'volume' | 'creationTime' | 'name' | 'severity'
  sortDir = signal<'asc' | 'desc'>('desc');

  // Loading and simulating triggers
  isGeneratingReport = signal<boolean>(false);
  isSimulating = signal<boolean>(false);
  isScanningCustom = signal<boolean>(false);

  // Reactive Sandbox Form (Replaces ngModel in compliance with framework rules)
  customScanForm = new FormGroup({
    postsText: new FormControl('', [Validators.required, Validators.minLength(15)]),
    targetGroup: new FormControl('Women politicians & candidates')
  });

  // Pre-compiled metrics counters so templates don't require illegal arrow functions (US-005)
  highCoordRiskCount = computed(() => this.narratives().filter(n => n.confidence >= 80).length);
  genderedCampaignsCount = computed(() => this.narratives().filter(n => (n.targetedGroup || '').toLowerCase().includes('women')).length);
  needsReviewCount = computed(() => this.narratives().filter(n => n.confidence >= 35 && n.confidence < 80).length);

  // Computed filtered & sorted list
  filteredNarratives = computed(() => {
    let list = this.narratives();
    const filter = this.genderFilter();
    const search = this.searchTerm().trim().toLowerCase();
    const sortField = this.sortBy();
    const dir = this.sortDir();

    // 1. Filter by target group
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

    // 2. Filter by search term
    if (search) {
      list = list.filter(n => 
        n.name.toLowerCase().includes(search) || 
        n.narrative.toLowerCase().includes(search) || 
        (n.targetIndividual || '').toLowerCase().includes(search) ||
        (n.targetedGroup || '').toLowerCase().includes(search)
      );
    }

    // 3. Sort List
    list = [...list].sort((a, b) => {
      let valA: string | number = '';
      let valB: string | number = '';

      if (sortField === 'confidence') {
        valA = a.confidence;
        valB = b.confidence;
      } else if (sortField === 'volume') {
        valA = a.volume;
        valB = b.volume;
      } else if (sortField === 'creationTime') {
        valA = new Date(a.creationTime).getTime();
        valB = new Date(b.creationTime).getTime();
      } else if (sortField === 'name') {
        valA = a.name.toLowerCase();
        valB = b.name.toLowerCase();
      } else if (sortField === 'severity') {
        const priority: Record<string, number> = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
        valA = priority[a.severity] || 0;
        valB = priority[b.severity] || 0;
      }

      if (valA < valB) return dir === 'asc' ? -1 : 1;
      if (valA > valB) return dir === 'asc' ? 1 : -1;
      return 0;
    });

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

  // Obfuscate usernames into hashes to protect identities (US-013)
  getAnonymizedHandle(handle: string): string {
    if (!handle) return '';
    if (handle.startsWith('@SimulatedBot_') || handle.startsWith('@civic_') || handle.startsWith('Hash_')) {
      return handle;
    }
    const clean = handle.replace(/^[@u/]/, '');
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = clean.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hex = Math.abs(hash).toString(16).slice(0, 5).toUpperCase();
    return `Hash_usr_${hex}`;
  }

  // Parse CSV or JSON on load (Epic 2: US-003 / US-004)
  onFileUpload(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    
    const file = input.files[0];
    this.uploadedFileName.set(file.name);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;
      
      let parsedText = '';
      let numRecords = 0;
      const platformsDetected = new Set<string>();
      
      if (file.name.endsWith('.json')) {
        try {
          const json = JSON.parse(text);
          if (Array.isArray(json)) {
            numRecords = json.length;
            parsedText = json.map(item => {
              if (item.platform) platformsDetected.add(item.platform);
              return item.text || item.post || item.content || JSON.stringify(item);
            }).join('\n');
          } else {
            numRecords = 1;
            parsedText = json.text || json.post || json.content || text;
            if (json.platform) platformsDetected.add(json.platform);
          }
        } catch {
          parsedText = text;
          numRecords = text.split('\n').filter(l => l.trim()).length;
        }
      } else if (file.name.endsWith('.csv')) {
        const lines = text.split('\n').filter(l => l.trim());
        numRecords = Math.max(0, lines.length - 1);
        parsedText = lines.slice(1).map(line => {
          const cols = line.split(',');
          const textCol = cols.find(c => c.length > 15) || cols[0] || line;
          return textCol.replace(/^"|"$/g, '');
        }).join('\n');
        
        if (text.toLowerCase().includes('twitter') || text.toLowerCase().includes(',x,')) platformsDetected.add('X');
        if (text.toLowerCase().includes('reddit')) platformsDetected.add('Reddit');
        if (text.toLowerCase().includes('mastodon')) platformsDetected.add('Mastodon');
      } else {
        parsedText = text;
        numRecords = text.split('\n').filter(l => l.trim()).length;
      }
      
      if (platformsDetected.size === 0) {
        platformsDetected.add('X');
        platformsDetected.add('Reddit');
      }
      
      const pList = Array.from(platformsDetected).join(', ');
      this.customScanForm.get('postsText')?.setValue(parsedText);
      this.uploadedSummary.set(`Parsed ${numRecords} posts across: [${pList}]. Loaded from "${file.name}".`);
    };
    
    reader.readAsText(file);
  }

  // Sort and direction control (US-006)
  setSort(column: string) {
    if (this.sortBy() === column) {
      this.sortDir.set(this.sortDir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortBy.set(column);
      this.sortDir.set('desc');
    }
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
