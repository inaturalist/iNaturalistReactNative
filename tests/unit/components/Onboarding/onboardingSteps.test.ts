import { getStepProgress } from "components/Onboarding/onboardingSteps";

describe( "getStepProgress", ( ) => {
  it( "returns null for steps without a progress bar", ( ) => {
    expect( getStepProgress( "welcome" ) ).toBeNull( );
    expect( getStepProgress( "signup_email" ) ).toBeNull( );
    expect( getStepProgress( "signup_credentials" ) ).toBeNull( );
    expect( getStepProgress( "signup_username" ) ).toBeNull( );
  } );

  it( "returns the fraction of the eight steps completed before arriving", ( ) => {
    expect( getStepProgress( "obs_story" ) ).toBe( 1 / 8 );
    expect( getStepProgress( "impact" ) ).toBe( 4 / 8 );
    expect( getStepProgress( "location_explainer" ) ).toBe( 7 / 8 );
  } );

  it( "counts only the four replayed steps in a replay, filling the bar on the last", ( ) => {
    expect( getStepProgress( "obs_story", true ) ).toBe( 1 / 4 );
    expect( getStepProgress( "research_grade", true ) ).toBe( 3 / 4 );
    expect( getStepProgress( "impact", true ) ).toBe( 1 );
  } );
} );
