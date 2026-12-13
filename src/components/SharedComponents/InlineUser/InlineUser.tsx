// Directly imported, not from index.js to avoid circular dependency
import Body3 from "components/SharedComponents/Typography/Body3";
import React from "react";

import InlineUserBase from "./InlineUserBase";

interface Props {
  // Realm's observation.user is "User?" and the API can omit it; every read is guarded
  user?: {
    id: number;
    icon_url?: string | null;
    login?: string | null;
  } | null;
  isConnected: boolean;
}

const InlineUser = ( { user, isConnected }: Props ) => (
  <InlineUserBase
    user={user}
    isConnected={isConnected}
    TextComponent={Body3}
    testID="InlineUser"
  />
);

export default InlineUser;
