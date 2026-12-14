// Planning contract only. No production integration or settlement is implied.
export type RoomVertical = 'capital' | 'logistics' | 'specialist';
export type PricingTier = 'starter' | 'growth' | 'network';
export type DemoState = 'blocked' | 'ready_for_review' | 'sample_packet_generated';
export type Stack = 0 | 1 | 2 | 3;
export interface BriefState {
  product: RoomVertical;
  products: readonly RoomVertical[];
  /** Compatibility hint only when exact products are not yet known. */
  families?: 1 | 2 | 3;
  /** Integer 0–100; 0 means under $1M, 100 means $100M or more. */
  volume: number;
  stack: Stack;
}
export interface SampleRule {
  id: string;
  label: string;
  outcome: 'missing' | 'documented';
  note: string;
}
export interface SampleHandoff {
  fictional: true;
  reference: string;
  vertical: RoomVertical;
  state: DemoState;
  decisionOwner: string;
  evidence: readonly { label: string; present: boolean }[];
  rules: readonly SampleRule[];
  nextStep: string;
}
export type EventName =
  | 'hero_cta_click'
  | 'receipt_demo_state_change'
  | 'packet_inspector_open'
  | 'intake_step_completed'
  | 'pilot_brief_copied'
  | 'pilot_request_submitted';
