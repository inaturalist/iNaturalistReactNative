export type OnboardingExitSheet = "demo" | "signup";

interface OnboardingStepConfig {
  id: string;
  // The step's analytics position from the onboarding tracking spec. Fixed per
  // step rather than derived from its index, so positions stay the same when
  // steps (like the demo steps at 3-5) are absent
  position: number;
  showsProgress: boolean;
  blocksBack: boolean;
  // The exit sheet the step's close button opens; steps without one have no
  // close button
  exitSheet?: OnboardingExitSheet;
}

// The first-run onboarding flow, in order. Each id is the step's analytics
// screen_id and its route name. Kept free of component imports so step
// screens can import it without a cycle. blocksBack disables both the iOS
// swipe-back gesture and the Android hardware back button.
export const ONBOARDING_STEPS = [
  {
    id: "welcome",
    position: 1,
    showsProgress: false,
    blocksBack: false,
  },
  {
    id: "obs_story",
    position: 2,
    showsProgress: true,
    exitSheet: "demo",
    blocksBack: false,
  },
  {
    id: "community_id",
    position: 6,
    showsProgress: true,
    exitSheet: "demo",
    blocksBack: false,
  },
  {
    id: "research_grade",
    position: 7,
    showsProgress: true,
    exitSheet: "demo",
    blocksBack: false,
  },
  {
    id: "impact",
    position: 8,
    showsProgress: true,
    exitSheet: "demo",
    blocksBack: false,
  },
  {
    id: "signup_email",
    position: 9,
    showsProgress: false,
    exitSheet: "signup",
    blocksBack: false,
  },
  {
    id: "signup_credentials",
    position: 10,
    showsProgress: false,
    exitSheet: "signup",
    blocksBack: false,
  },
  // Only after Apple or Google sign-in creates an account, shown in place of
  // signup_credentials, so it shares that step's position
  {
    id: "signup_username",
    position: 10,
    showsProgress: false,
    blocksBack: true,
  },
  {
    id: "location_explainer",
    position: 11,
    showsProgress: true,
    blocksBack: true,
  },
] as const satisfies readonly OnboardingStepConfig[];

export type OnboardingStep = typeof ONBOARDING_STEPS[number];
export type OnboardingStepId = OnboardingStep["id"];

const ONBOARDING_STEP_IDS: readonly string[] = ONBOARDING_STEPS.map( step => step.id );

type DemoStep = Extract<OnboardingStep, { exitSheet: "demo" }>;
export type DemoStepId = DemoStep["id"];

// The education steps, which Settings can replay once onboarding is done
export const DEMO_STEPS = ONBOARDING_STEPS.filter(
  ( step ): step is DemoStep => "exitSheet" in step && step.exitSheet === "demo",
);

export const isLastDemoStep = ( id: OnboardingStepId ): boolean => (
  DEMO_STEPS[DEMO_STEPS.length - 1].id === id
);

// The step each exit sheet leads to once the user confirms it
export const EXIT_SHEET_DESTINATIONS = {
  demo: "signup_email",
  signup: "location_explainer",
} as const satisfies Record<OnboardingExitSheet, OnboardingStepId>;

export const isOnboardingStepId = ( name: string ): name is OnboardingStepId => (
  ONBOARDING_STEP_IDS.includes( name )
);

const stepIndex = ( id: OnboardingStepId ) => (
  ONBOARDING_STEPS.findIndex( step => step.id === id )
);

export const getExitSheet = ( id: OnboardingStepId ): OnboardingExitSheet | null => {
  const step: OnboardingStepConfig = ONBOARDING_STEPS[stepIndex( id )];
  return step.exitSheet ?? null;
};

export const getNextStepId = ( id: OnboardingStepId ): OnboardingStepId | null => (
  ONBOARDING_STEPS[stepIndex( id ) + 1]?.id ?? null
);

export const getStepPosition = ( id: OnboardingStepId ): number => (
  ONBOARDING_STEPS[stepIndex( id )].position
);

export const getStepBlocksBack = ( id: OnboardingStepId ): boolean => (
  ONBOARDING_STEPS[stepIndex( id )].blocksBack
);

// Steps shown in place of one another share a position, so they count once
const STEP_POSITIONS: readonly number[] = [
  ...new Set( ONBOARDING_STEPS.map( step => step.position ) ),
];

// Fraction of the flow completed on arriving at this step. A replay counts
// only its own steps, including the current one, so its last step fills the bar.
export const getStepProgress = ( id: OnboardingStepId, isReplay = false ): number | null => {
  if ( isReplay ) {
    return ( DEMO_STEPS.findIndex( step => step.id === id ) + 1 ) / DEMO_STEPS.length;
  }
  const step = ONBOARDING_STEPS[stepIndex( id )];
  if ( !step.showsProgress ) return null;
  return STEP_POSITIONS.indexOf( step.position ) / STEP_POSITIONS.length;
};
