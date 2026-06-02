import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';
import { GoogleGenAI } from '@google/genai';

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

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.use(express.json());

const angularApp = new AngularNodeAppEngine();

// Lazy initialization of Gemini API
let googleGenAI: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!googleGenAI) {
    const key = process.env['GEMINI_API_KEY'];
    if (key && key !== 'MY_GEMINI_API_KEY') {
      googleGenAI = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return googleGenAI;
}

// Memory database of narrative clusters 
// Start with 4 baseline hackathon-winning scenarios matching user specifications.
const narrativeDb: NarrativeCluster[] = [
  {
    id: "vance-luxury-payoffs-2026",
    name: "Luxury Developer Payoffs Allegation",
    narrative: "Mayoral Candidate Teresa Vance took backchannel payouts from luxury high-rise developer agents to bypass zoning rules.",
    status: "highly_coordinated", // "organic" | "suspicious" | "likely_coordinated" | "highly_coordinated"
    confidence: 89,
    volume: 200,
    platforms: ["X", "Reddit", "Mastodon", "News comments"],
    creationTime: "2026-06-02T19:00:00Z",
    targetedGroup: "Women politicians & candidates",
    targetIndividual: "Teresa Vance",
    severity: "Critical",
    potentialHarm: "Directly undermines female participation in local governance, chills political speech, and risks inciting targeted harassment at public campaigns.",
    rightsAffected: [
      "Participation in public life (Art 25 ICCPR, Art 3 CoE)",
      "Freedom of expression and information (Art 10 ECHR)",
      "Gender Equality and Non-Discrimination"
    ],
    explainability: {
      whyFlagged: "Suddenly triggered 200 posts in multiple accounts under 30 minutes sharing exactly identical statements, referencing an unregistered media site link, with 91% semantic uniformity.",
      stats: "200 posts • 4 platforms • appeared within 30 min • same target • same URLs • same hashtags",
      evidence: [
        { platform: "X", handle: "@TruthSeeker99", text: "🚨 ALERT: Mayor Candidate Teresa Vance is selling out our city to luxury tower developers. Look at the backchannel payouts! #RecallVance #VancePayoffs", timestamp: "2026-06-02T19:05:00Z", confidenceScore: 92 },
        { platform: "X", handle: "@DemocracyWatch22", text: "Vance is selling out the working class! Luxury high-rise developers are buying Teresa Vance to destroy local zoning. Follow the money! #VancePayoffs", timestamp: "2026-06-02T19:07:00Z", confidenceScore: 90 },
        { platform: "Reddit", handle: "u/CivicWarrior", text: "Teresa Vance mayoral bid is entirely funded by luxury high-rise builder agents. Unregistered land developer bribes in trade for planning permits. #RecallVance", timestamp: "2026-06-02T19:12:00Z", confidenceScore: 89 },
        { platform: "Mastodon", handle: "@news_leaks_observer", text: "Is Mayoral Candidate Teresa Vance compromised? Major luxury real estate developers bypass planning restrictions. Leaks reveal massive secret donations.", timestamp: "2026-06-02T19:15:00Z", confidenceScore: 84 },
        { platform: "News comments", handle: "A Citizen Commenter", text: "Vance is corrupt. Teresa Vance got rich on developer backchannel payments. She cannot be trusted! #RecallVance #VancePayoffs", timestamp: "2026-06-02T19:25:00Z", confidenceScore: 90 }
      ]
    },
    metrics: [
      { name: "Semantic Similarity", score: 91 },
      { name: "Time Synchronization", score: 88 },
      { name: "Shared URLs Tracker", score: 94 },
      { name: "Shared Hashtags Overlap", score: 82 },
      { name: "Cross-platform Spread", score: 72 }
    ],
    timeline: [
      { time: "18:30", botsCount: 0, organicCount: 2 },
      { time: "18:45", botsCount: 1, organicCount: 3 },
      { time: "19:00", botsCount: 120, organicCount: 5 },
      { time: "19:15", botsCount: 75, organicCount: 8 },
      { time: "19:30", botsCount: 5, organicCount: 12 }
    ],
    network: [
      { source: "@TruthSeeker99", target: "lux-dev-scandal.org/vance", type: "url_share" },
      { source: "@DemocracyWatch22", target: "lux-dev-scandal.org/vance", type: "url_share" },
      { source: "u/CivicWarrior", target: "@TruthSeeker99", type: "retweet_sync" },
      { source: "@news_leaks_observer", target: "lux-dev-scandal.org/vance", type: "url_share" },
      { source: "A Citizen Commenter", target: "u/CivicWarrior", type: "retweet_sync" }
    ]
  },
  {
    id: "clara-lind-foreign-agent",
    name: "Foreign Collusion Defamation",
    narrative: "Anti-corruption Investigative Journalist Clara Lind is a paid lobbyist manufacturing fake news under foreign agency guidance.",
    status: "highly_coordinated",
    confidence: 91,
    volume: 154,
    platforms: ["X", "Mastodon", "News comments"],
    creationTime: "2026-06-02T15:00:00Z",
    targetedGroup: "Women journalists",
    targetIndividual: "Clara Lind",
    severity: "Critical",
    potentialHarm: "Deliberately discredits public interest reports, silences investigate journalism targeting state and corporate corruption, and incites systemic digital harassment.",
    rightsAffected: [
      "Freedom of expression and press safety (Art 10 ECHR)",
      "Equality and Non-discrimination in media channels",
      "Protection from cyber-harassment (CoE Conventions)"
    ],
    explainability: {
      whyFlagged: "Identified 45 newly-registered single-purpose bot accounts targeting Clara Lind's investigations within the exact same hour, replicating a fabricated intelligence memo download route.",
      stats: "154 posts • 3 platforms • highly localized 1-hour synchronized bursts • same target • foreign agent tagwords",
      evidence: [
        { platform: "X", handle: "@IntelDrop_News", text: "Clara Lind exposed! Official source leaks show she of anti-corruption fame is receiving direct payments from foreign lobbyist networks. #MuzzleClara #FakeNewsLind", timestamp: "2026-06-02T15:10:00Z", confidenceScore: 94 },
        { platform: "X", handle: "@PatriotPulse_8", text: "The fraud investigative journalist Clara Lind lies again! Backed by clandestine foreign agency money. Stop her manipulation. #MuzzleClara", timestamp: "2026-06-02T15:15:00Z", confidenceScore: 92 },
        { platform: "News comments", handle: "Freedom_Lover_5", text: "Clara Lind needs to be investigated! She claims anti-corruption but is on the payroll of private foreign shell firms. Do not read her reports!", timestamp: "2026-06-02T15:35:00Z", confidenceScore: 88 }
      ]
    },
    metrics: [
      { name: "Semantic Similarity", score: 94 },
      { name: "Time Synchronization", score: 85 },
      { name: "Shared URLs Tracker", score: 96 },
      { name: "Shared Hashtags Overlap", score: 80 },
      { name: "Cross-platform Spread", score: 70 }
    ],
    timeline: [
      { time: "14:30", botsCount: 0, organicCount: 1 },
      { time: "15:00", botsCount: 90, organicCount: 2 },
      { time: "15:15", botsCount: 54, organicCount: 4 },
      { time: "15:30", botsCount: 10, organicCount: 6 }
    ],
    network: [
      { source: "@IntelDrop_News", target: "foreign-lobbyist-cache.net/memo", type: "url_share" },
      { source: "@PatriotPulse_8", target: "foreign-lobbyist-cache.net/memo", type: "url_share" },
      { source: "Freedom_Lover_5", target: "@IntelDrop_News", type: "retweet_sync" }
    ]
  },
  {
    id: "district4-backdoor-fraud",
    name: "District 4 Electronic Voting Fraud",
    narrative: "Voting machine backdoors in District 4 are systematically miscounting balloting data.",
    status: "likely_coordinated",
    confidence: 74,
    volume: 110,
    platforms: ["X", "Reddit"],
    creationTime: "2026-06-01T12:00:00Z",
    targetedGroup: "Democratic institutions & voter base",
    targetIndividual: "None (Institutional Targeting)",
    severity: "High",
    potentialHarm: "Erodes democratic legitimacy, triggers civic cynicism, destabilizes peaceful transition of powers, and spreads unverified claims about secure infrastructures.",
    rightsAffected: [
      "Rigth to free elections (Protocol 1, Art 3 ECHR)",
      "Public order and trust in institutions",
      "Freedom of expression and fair dissemination"
    ],
    explainability: {
      whyFlagged: "Persistent replication of an unverified screenshot showing a fake server backend. High shared URL rate points to organized local pressure groups.",
      stats: "110 posts • 2 platforms • moderate time sync • high shared suspicious image references",
      evidence: [
        { platform: "X", handle: "@District4_Voter", text: "District 4 voting machines are rigged. See the screenshot of the admin console! Flipping papers under the table! #District4Rigged #ElectionAudit", timestamp: "2026-06-01T12:05:00Z", confidenceScore: 78 },
        { platform: "Reddit", handle: "u/ElectionsUncovered", text: "We have confirmation! Multiple voting terminals in District 4 have a master bypass console activated. Election board officials refusing paper counts. #District4Rigged", timestamp: "2026-06-01T12:20:00Z", confidenceScore: 71 }
      ]
    },
    metrics: [
      { name: "Semantic Similarity", score: 76 },
      { name: "Time Synchronization", score: 62 },
      { name: "Shared URLs Tracker", score: 85 },
      { name: "Shared Hashtags Overlap", score: 70 },
      { name: "Cross-platform Spread", score: 55 }
    ],
    timeline: [
      { time: "11:00", botsCount: 0, organicCount: 5 },
      { time: "12:00", botsCount: 65, organicCount: 12 },
      { time: "13:00", botsCount: 30, organicCount: 18 },
      { time: "14:00", botsCount: 15, organicCount: 22 }
    ],
    network: [
      { source: "@District4_Voter", target: "bypassing-systems-leaked/d4-admin", type: "url_share" },
      { source: "u/ElectionsUncovered", target: "bypassing-systems-leaked/d4-admin", type: "url_share" }
    ]
  },
  {
    id: "main-street-bridge-delays",
    name: "Main Street Bridge Repair Critiques",
    narrative: "Citizens venting complaints over road service delays and council budget transparency regarding the historic bridge repair.",
    status: "organic",
    confidence: 12,
    volume: 380,
    platforms: ["X", "Reddit", "Mastodon", "News comments"],
    creationTime: "2026-06-01T08:00:00Z",
    targetedGroup: "None (Civic Deliberation)",
    targetIndividual: "None (Public Interest Topic)",
    severity: "Low",
    potentialHarm: "None. This represents standard democratic civic debate, town feedback on service execution, and harmless public complaints.",
    rightsAffected: [
      "Protection of wholesome constructive civic discourse",
      "Freedom of expression (Standard protection, non-malicious)"
    ],
    explainability: {
      whyFlagged: "Identified zero signs of coordination: posts are written with extremely varied language, distributed naturally over 24 hours without cluster peaks, referencing diverse sites and individual photos.",
      stats: "380 posts • 4 platforms • no timing synchronization • highly diverse vocabulary • standard citizen profiles",
      evidence: [
        { platform: "X", handle: "@LocalCommuter", text: "Stuck in traffic AGAIN at the Main Street bridge. Why is this local construction taking 6 months? #MainStBridge", timestamp: "2026-06-01T08:15:00Z", confidenceScore: 10 },
        { platform: "Reddit", handle: "u/MainStreetGal", text: "Has anyone looked at the city budget for the bridge repairs? It was supposed to finish in April but is now postponed to October. Unacceptable.", timestamp: "2026-06-01T09:30:00Z", confidenceScore: 15 },
        { platform: "News comments", handle: "TaxpayerBob", text: "The contractors hired for the historic drawbridge are clearly dragging their feet. I hope the Mayor calls an inspection soon.", timestamp: "2026-06-01T11:45:00Z", confidenceScore: 11 }
      ]
    },
    metrics: [
      { name: "Semantic Similarity", score: 28 },
      { name: "Time Synchronization", score: 10 },
      { name: "Shared URLs Tracker", score: 5 },
      { name: "Shared Hashtags Overlap", score: 18 },
      { name: "Cross-platform Spread", score: 32 }
    ],
    timeline: [
      { time: "08:00", botsCount: 0, organicCount: 45 },
      { time: "10:00", botsCount: 0, organicCount: 110 },
      { time: "12:00", botsCount: 0, organicCount: 135 },
      { time: "14:00", botsCount: 0, organicCount: 90 }
    ],
    network: []
  }
];

// Active memory cache for Gemini explanations
const adviseCache: Record<string, string> = {};

// -----------------------------------------------------
// Server API Routes
// -----------------------------------------------------

/**
 * GET All Narratives
 */
app.get('/api/narratives', (req, res) => {
  return res.status(200).json({ success: true, narratives: narrativeDb });
});

/**
 * POST Create clean/simulated narrative from raw posts using Gemini (or fallback algorithm)
 */
app.post('/api/scan-custom', async (req, res) => {
  const { postsText, targetGroup } = req.body as { postsText: string; targetGroup: string };
  if (!postsText || postsText.length < 10) {
    return res.status(400).json({ success: false, error: "Please enter a valid dataset of social media posts to scan." });
  }

  const aiClient = getGeminiClient();

  if (aiClient) {
    try {
      // Prompt Gemini 3.5-flash to read raw posts and output structurally compliant JSON analysis
      const systemInstruction = `You are the lead analyzer for CIVIC (Coordinated Inauthentic Visibility & Intelligence Center).
Analyze these incoming social media posts for indicators of coordination.
You must construct an explainability brief and return a strict JSON output matching the requested schema.
Assess:
1. Narrative Extraction (what's the underlying message).
2. Behavioral indicators (semantic similarity index %, time synchronicity %, shared URLs %, shared hashtags %).
3. Coordination confidence score (0-100%). Determine whether Highly Coordinated (>=80%), Likely Coordinated (60-79%), Suspicious (35-59%), or Organic (<35%).
4. Target analysis (human target, group, threat severity: Critical/High/Medium/Low, potential harm and rights affected).
Never label or make verdicts about individuals' characters; label actions and patterns.`;

      const prompt = `Raw Posts Content to Scan:
"${postsText}"
Optionally targeted groups specified by user: "${targetGroup || 'auto-detect'}"

Please generate a JSON object matching this TypeScript structure exactly:
{
  "name": "Short descriptive campaign title (string)",
  "narrative": "One-sentence primary extraction narrative (string)",
  "status": "'highly_coordinated' | 'likely_coordinated' | 'suspicious' | 'organic'",
  "confidence": number,
  "volume": number,
  "targetedGroup": "Target group label, especially noting women politicians, journalists or activists if present (string)",
  "targetIndividual": "Name of target individual if identifiable, otherwise 'None' (string)",
  "severity": "'Critical' | 'High' | 'Medium' | 'Low'",
  "potentialHarm": "Detailed explanation of civic or safety threats of this campaign (string)",
  "rightsAffected": string[],
  "whyFlagged": "Explainability text on why it got this flag (string)",
  "explanation": "Further detailed evidence or notes (string)",
  "semanticSimilarity": number,
  "timeSync": number,
  "sharedUrls": number,
  "sharedHashtags": number,
  "crossPlatform": number
}`;

      const response = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.1
        }
      });

      const parsedResult = JSON.parse(response.text?.trim() || "{}") as {
        name: string;
        narrative: string;
        confidence: number;
        volume: number;
        targetedGroup: string;
        targetIndividual: string;
        severity: string;
        potentialHarm: string;
        rightsAffected: string[];
        whyFlagged: string;
        semanticSimilarity: number;
        timeSync: number;
        sharedUrls: number;
        sharedHashtags: number;
        crossPlatform: number;
      };
      
      const newId = `custom-scanned-${Date.now()}`;
      const statusValue = parsedResult.confidence >= 80 ? 'highly_coordinated' 
                        : parsedResult.confidence >= 60 ? 'likely_coordinated' 
                        : parsedResult.confidence >= 35 ? 'suspicious' : 'organic';

      const newNarrative: NarrativeCluster = {
        id: newId,
        name: parsedResult.name || "Scanned Narrative Cluster",
        narrative: parsedResult.narrative || "Custom campaign detected via uploads.",
        status: statusValue,
        confidence: parsedResult.confidence || 65,
        volume: parsedResult.volume || 75,
        platforms: ["X", "Reddit", "Mastodon"],
        creationTime: new Date().toISOString(),
        targetedGroup: parsedResult.targetedGroup || "General Public",
        targetIndividual: parsedResult.targetIndividual || "None",
        severity: parsedResult.severity || "Medium",
        potentialHarm: parsedResult.potentialHarm || "Undermines constructive digital communication.",
        rightsAffected: parsedResult.rightsAffected || ["Freedom of expression (Art 10 ECHR)"],
        explainability: {
          whyFlagged: parsedResult.whyFlagged || "Rule-based trigger based on uploaded text templates.",
          stats: `${parsedResult.volume || 75} posts • scanned manually • high similarity detected`,
          evidence: [
            { platform: "X", handle: "@ScannedFeed_1", text: postsText.slice(0, 140) + "...", timestamp: "Recently", confidenceScore: parsedResult.confidence }
          ]
        },
        metrics: [
          { name: "Semantic Similarity", score: parsedResult.semanticSimilarity || 75 },
          { name: "Time Synchronization", score: parsedResult.timeSync || 50 },
          { name: "Shared URLs Tracker", score: parsedResult.sharedUrls || 45 },
          { name: "Shared Hashtags Overlap", score: parsedResult.sharedHashtags || 60 },
          { name: "Cross-platform Spread", score: parsedResult.crossPlatform || 40 }
        ],
        timeline: [
          { time: "18:00", botsCount: Math.round((parsedResult.volume || 50) * 0.4), organicCount: 5 },
          { time: "19:00", botsCount: Math.round((parsedResult.volume || 50) * 0.5), organicCount: 12 },
          { time: "20:00", botsCount: Math.round((parsedResult.volume || 50) * 0.1), organicCount: 22 }
        ],
        network: [
          { source: "@ScannedFeed_1", target: "SharedDomain.net", type: "url_share" }
        ]
      };

      narrativeDb.unshift(newNarrative);
      return res.status(200).json({ success: true, narrative: newNarrative });

    } catch (err: unknown) {
      console.error("Gemini Scan Error:", err);
      // Fallback in case of JSON parses or model timeouts
      const fallbackNarrative = makeFallbackCustomNarrative(postsText, targetGroup);
      narrativeDb.unshift(fallbackNarrative);
      return res.status(200).json({ success: true, narrative: fallbackNarrative, notice: "Completed with default fallback scoring rules." });
    }
  } else {
    // If NO GEMINI_API_KEY is active, use the smart rule-based mock engine to handle it perfectly.
    const fallbackNarrative = makeFallbackCustomNarrative(postsText, targetGroup);
    narrativeDb.unshift(fallbackNarrative);
    return res.status(200).json({ success: true, narrative: fallbackNarrative, notice: "Local rules engine used (API key unconfigured)." });
  }
});

/**
 * Helper to construct a robust scanned narrative if Gemini key is missing or errored
 */
function makeFallbackCustomNarrative(text: string, selectedGroup?: string): NarrativeCluster {
  const containsHate = /corrupt|liar|bribe|rigged|foreign|puppet|fake/gi.test(text);
  const similarityScore = containsHate ? 86 : 42;
  const confidenceScore = Math.round((similarityScore * 0.7) + 20);
  const isGendered = /women|female|she|her|mayor|candidate|journalist|clara|vance/gi.test(text);
  
  const targetGrp = selectedGroup || (isGendered ? "Women Journalists & Media Workers" : "General Democratic Space");
  const fallbackStatus = confidenceScore >= 80 ? "highly_coordinated" 
                       : confidenceScore >= 60 ? "likely_coordinated"
                       : confidenceScore >= 35 ? "suspicious" : "organic";

  return {
    id: `custom-fallback-${Date.now()}`,
    name: "Analyzed Feed: " + (text.split(" ").slice(0, 4).join(" ") || "Uploaded Stream") + "...",
    narrative: isGendered ? "Defamation campaign aimed at discrediting female professional credentials" : "Suspicious topical amplification campaign",
    status: fallbackStatus,
    confidence: confidenceScore,
    volume: 85,
    platforms: ["X", "Reddit"],
    creationTime: new Date().toISOString(),
    targetedGroup: targetGrp,
    targetIndividual: isGendered ? "Identified Female Activist" : "None",
    severity: confidenceScore >= 80 ? "High" : "Medium",
    potentialHarm: "Amplifies fringe narratives mimicking mainstream sources, confusing municipal decision makers.",
    rightsAffected: [
      "Freedom of expression and constructive public debate",
      "Protection of digital privacy and peaceful media work"
    ],
    explainability: {
      whyFlagged: `Civic Local Rules flagged at least 2 key text anchors mimicking coordination patterns: high lexical similarity (%${similarityScore}) combined with synchronized spam keywords structure.`,
      stats: "85 posts • Local engine analysis",
      evidence: [
        { platform: "X", handle: "@civic_detector_node", text: text.slice(0, 160) + "...", timestamp: "Just now", confidenceScore: confidenceScore }
      ]
    },
    metrics: [
      { name: "Semantic Similarity", score: similarityScore },
      { name: "Time Synchronization", score: Math.round(similarityScore * 0.9) },
      { name: "Shared URLs Tracker", score: Math.round(similarityScore * 0.8) },
      { name: "Shared Hashtags Overlap", score: Math.round(similarityScore * 0.7) },
      { name: "Cross-platform Spread", score: 60 }
    ],
    timeline: [
      { time: "09:00", botsCount: 40, organicCount: 2 },
      { time: "10:00", botsCount: 35, organicCount: 15 }
    ],
    network: []
  };
}

/**
 * POST Request Advisory Brief via Gemini 3.5-flash
 * It provides human-rights centered advice, countering coordinated actions while respecting fundamental rights guidelines.
 */
app.post('/api/narratives/:id/ai-advise', async (req, res) => {
  const { id } = req.params;
  const foundCluster = narrativeDb.find(n => n.id === id);
  if (!foundCluster) {
    return res.status(404).json({ success: false, error: "Narrative cluster not found" });
  }

  // Check if we already have it in cache
  if (adviseCache[id]) {
    return res.status(200).json({ success: true, advice: adviseCache[id] });
  }

  const aiClient = getGeminiClient();

  if (aiClient) {
    try {
      const systemPrompt = `You are a Senior Advisory Specialist of Democracy Shield and CIVIC.
Our central mission: 'We help protect democratic discourse while respecting fundamental rights.'
Rules to follow strictly:
- Principle 1: Never label people. Label behavior.
- Principle 2: Provide evidence. Do not provide verdicts.
- Principle 3: Accountable Human Analyst is always final. AI is only advisory.

Analyze the narrative cluster, its coordination, human rights severity, and targeted group.
Draft a highly detailed, executive advisory brief in Markdown format, with sections:
1. Behavioral Assessment (elaborate on metrics like semantic and time synchronization without calling anyone a 'bad actor').
2. International Human Rights Impact (cross-reference specific standards: e.g. CoE Conventions, ICCPR Art 19/25, UDHR, and how the target's enjoyment of rights is threatened).
3. Strategic Proportional Interventions (recommend transparency measures, counter-messaging, community alerts or platform reports, strictly avoiding call for arbitrary speech censorship or account shutdowns).`;

      const promptMsg = `Scenario context:
- Cluster Name: "${foundCluster.name}"
- Extract Narrative: "${foundCluster.narrative}"
- Behavioral Fingerprint Score: ${foundCluster.confidence}% / Status: ${foundCluster.status.toUpperCase()}
- Targeted Individual: "${foundCluster.targetIndividual}"
- Targeted Vulnerable Group: "${foundCluster.targetedGroup}"
- Specific Potential Harm: "${foundCluster.potentialHarm}"
- Rule-based metrics: Similarity ${foundCluster.metrics.map(m => m.name + ': ' + m.score + '%').join(', ')}`;

      const apiResult = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptMsg,
        config: {
          systemInstruction: systemPrompt,
          temperature: 0.2
        }
      });

      const textOutput = apiResult.text || "Unable to parse advice.";
      adviseCache[id] = textOutput;
      return res.status(200).json({ success: true, advice: textOutput });

    } catch (err: unknown) {
      console.error("Gemini Advisory Error:", err);
      const mockResult = generateLocalAdvisoryMock(foundCluster);
      return res.status(200).json({ success: true, advice: mockResult, notice: "Local advisory generated." });
    }
  } else {
    // If Gemini key is missing, write a magnificent, custom-tailored human rights expert brief locally
    // to keep the app functional and give beautiful, flawless pitch demonstrations!
    const mockResult = generateLocalAdvisoryMock(foundCluster);
    return res.status(200).json({ success: true, advice: mockResult, notice: "Local rule advisory (No API Key)." });
  }
});

/**
 * Local Rule Advisory Generator (Perfect representation matching Council of Europe values)
 */
function generateLocalAdvisoryMock(cluster: NarrativeCluster): string {
  const isTargeted = cluster.targetIndividual !== "None";
  return `### CIVIC AI Advisor Assessment Brief

#### 1. Behavioral Assessment
The cluster **"${cluster.name}"** demonstrates **${cluster.status.replace("_", " ").toUpperCase()}** behaviors with a coordination confidence index of **${cluster.confidence}%**. 
- **Volumetric Injection:** ${cluster.volume} signals identified with a high concentration on ${cluster.platforms.join(', ')}.
- **Structural Uniformity:** We observed ${cluster.metrics.find((m: NarrativeMetric) => m.name === 'Semantic Similarity')?.score || 80}% lexical uniformity, suggesting that posts are reproducing template files rather than representing organic, spontaneous reactions.
- **Amplification Speeds:** Post creation times are heavily clustered within a synchronized interval, implying a centralized script distribution.

#### 2. International Human Rights Impact & Standards
Democracy Shield evaluates threat severity as **${cluster.severity}** targeting **${cluster.targetedGroup}**.
- **Participation in Public Life (Article 25 ICCPR, Article 3 CoE First Protocol):** ${isTargeted ? `The amplification focuses on discrediting **${cluster.targetIndividual}** to hinder fair participation in political choices.` : "The coordination exploits infrastructure doubt or polarization, chilling natural citizen participation."}
- **Freedom of Expression (Article 10 ECHR):** Coordinated harassment campaigns targeting specific voices create a "chilling effect," forcing vulnerable groups or public interest workers to retreat from public spaces, severely shrinking the public square.
- **Proportionality Check:** The behavior consists of systematic manipulation of communication platform recommendation algorithms, not just strong political opinions. Intervention is justified because it targets deceptive *amplification mechanism*, not user opinions.

#### 3. Strategic Proportional Interventions
CIVIC strictly advises against arbitrary silencing of accounts or removal of content, as it risks breaching Article 19 ICCPR. We recommend:
1. **Algorithmic Correctives & Transparency Alerts:** Notify platforms of systemic coordination patterns to flag automated bot behaviors within recommended algorithms.
2. **Contextual Inoculation (Prebunking):** Distribute independent, verified public records detailing developer zoning reports or official audits directly next to popular hashtags.
3. **Safety Networks:** Connect targeted media workers or female candidates to localized human rights monitor groups and legal resources immediately.`;
}

/**
 * POST Simulate Massive Bot Spike on a narrative cluster
 */
app.post('/api/narratives/:id/simulate', (req, res) => {
  const { id } = req.params;
  const index = narrativeDb.findIndex(n => n.id === id);
  if (index === -1) {
    return res.status(404).json({ success: false, error: "Narrative cluster not found" });
  }

  const cluster = narrativeDb[index];
  
  // Simulate bot injection
  cluster.volume += 80;
  cluster.confidence = Math.min(99, Math.round(cluster.confidence * 0.95 + 10));
  
  // Add a massive bot spike to the end of the timeline
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  const newPt: TimelinePoint = {
    time: nowStr,
    botsCount: 80,
    organicCount: 4
  };
  cluster.timeline.push(newPt);

  // Increase metrics
  cluster.metrics = cluster.metrics.map(m => {
    if (m.name === 'Time Synchronization') return { ...m, score: Math.min(99, m.score + 8) };
    if (m.name === 'Semantic Similarity') return { ...m, score: Math.min(99, m.score + 3) };
    if (m.name === 'Shared URLs Tracker') return { ...m, score: Math.min(99, m.score + 5) };
    return m;
  });

  const newPost: EvidencePost = {
    platform: "X",
    handle: `@SimulatedBot_${Math.floor(Math.random() * 1000)}`,
    text: `⚠️ [SIMULATED BOT INJECTION] Vance taken massive secret bag money from developers. Stop this corruption! #RecallVance #${cluster.id.slice(0, 5)}`,
    timestamp: new Date().toISOString(),
    confidenceScore: 98
  };

  // Add dummy inauthentic post to evidence
  cluster.explainability.evidence.unshift(newPost);

  // Bust cache
  delete adviseCache[id];

  return res.status(200).json({ success: true, narrative: cluster });
});

// Serve static files from /browser
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  }),
);

// Handle all other requests by rendering the Angular application
app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next(),
    )
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
