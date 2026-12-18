import Body2 from "components/SharedComponents/Typography/Body2";
import { View } from "components/styledComponents";
import type { PropsWithChildren } from "react";
import React from "react";

import { useOnboardingCompact } from "./onboardingCompact";

// A line of text that ends an onboarding step's scrolling content. On steps that
// pass fitsToScreen, it's pushed to the bottom of the screen when there's spare room
const OnboardingFooterNote = ( { children }: PropsWithChildren ) => {
  const compact = useOnboardingCompact( );
  return (
    <>
      <View className="min-h-[12px] grow" />
      <Body2 className={compact
        ? undefined
        : "mb-[6px]"}
      >
        {children}
      </Body2>
    </>
  );
};

export default OnboardingFooterNote;
