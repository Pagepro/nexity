export interface ChatPromptItem {
  label: string;
  prompt: string;
}

export interface RoutePromptSet {
  path: string;
  prompts: ChatPromptItem[];
}

export interface VerifiedFactItem {
  topic: string;
  label: string;
  summary: string;
  highlights: string[];
  sourcePath: string | null;
}

/** What the browser gets. The model, the instructions and the facts stay on the server. */
export interface ChatAssistantPublicConfig {
  isEnabled: boolean;
  title: string;
  subtitle: string;
  dockPlaceholder: string;
  welcomeMessage: string;
  defaultPrompts: ChatPromptItem[];
  routePrompts: RoutePromptSet[];
}

export interface ChatAssistantServerConfig extends ChatAssistantPublicConfig {
  model: string;
  systemInstructions: string;
  verifiedFacts: VerifiedFactItem[];
  demoHandoffHeading: string;
  demoHandoffDescription: string;
}

export interface PricingPlan {
  name: string;
  monthlyPrice: string;
  yearlyPrice: string | null;
  priceSuffix: string | null;
  badge: string | null;
  features: string[];
  /** The monthly price as a number, null when it is not one ("Custom"). */
  monthlyRate: number | null;
  seatLimit: number | "unlimited" | null;
}

/** A year on one plan under each billing period, already formatted ("$2,988"). */
export interface YearlyCost {
  monthlyBilling: string;
  annualBilling: string;
  saving: string;
  savingPercent: number;
  /** Annual total divided by the monthly-billing total, for the bar. */
  annualShare: number;
}

export interface PricingEstimate {
  seats: number;
  recommendedPlan: string;
  monthlyEstimate: string;
  billingNote: string;
  seatLimit: number | "unlimited" | null;
  yearlyCost: YearlyCost | null;
}

export interface PricingOutput {
  sourcePath: string;
  footnote: string | null;
  plans: PricingPlan[];
  requestedPlanName: string | null;
  estimate: PricingEstimate | null;
}

export interface CaseStudyCard {
  id: string;
  title: string;
  category: string | null;
  excerpt: string | null;
  path: string;
  metrics: { value: string; label: string }[];
}

export interface CaseStudiesOutput {
  caseStudies: CaseStudyCard[];
}

export interface IntegrationsOutput {
  totalCount: number;
  /** How many of the tools the visitor named were checked; 0 when they named none. */
  requestedCount: number;
  matched: { name: string; category: string }[];
  missingRequested: string[];
  sourcePath: string;
}

export interface BenchmarkIndustryCard {
  name: string;
  path: string;
  cycle: string;
  /** The cycle as a number, for the bars that compare industries. */
  cycleDays: number;
  winRate: string;
  dealValue: string;
  stakeholders: string;
  deals: string;
  /** "Longer +16%" against a year earlier, "" when that quarter has no figures. */
  trend: string;
}

export interface BenchmarksOutput {
  sourcePath: string;
  edition: string;
  industry: BenchmarkIndustryCard | null;
  industries: BenchmarkIndustryCard[];
}

export interface VerifiedFactsOutput {
  facts: VerifiedFactItem[];
}

export interface SiteKnowledgeHit {
  type: "faq" | "page" | "post" | "podcast";
  title: string;
  path: string;
  snippet: string;
}

export interface SiteKnowledgeOutput {
  hits: SiteKnowledgeHit[];
}

export interface DemoHandoffOutput {
  heading: string;
  description: string;
  teamContext: string;
  conversationSummary: string;
  route: string;
}

export interface ContentGapOutput {
  isLogged: boolean;
  question: string;
  note: string;
}

export interface FollowUpsOutput {
  questions: string[];
}

export interface TeamSummaryOutput {
  title: string;
  points: { label: string; value: string }[];
  openQuestions: string[];
  nextStep: string;
  sourcePaths: string[];
  siteUrl: string;
  createdOn: string;
}

export interface ChatToolOutputs {
  getPricingAndEstimate: PricingOutput;
  findCaseStudies: CaseStudiesOutput;
  checkIntegrations: IntegrationsOutput;
  getIndustryBenchmarks: BenchmarksOutput;
  getVerifiedFacts: VerifiedFactsOutput;
  searchSiteKnowledge: SiteKnowledgeOutput;
  offerDemoHandoff: DemoHandoffOutput;
  logContentGap: ContentGapOutput;
  suggestFollowUps: FollowUpsOutput;
  summariseForTeam: TeamSummaryOutput;
}

export type ChatToolName = keyof ChatToolOutputs;
