import type { ApiExemplarIdentification } from "api/types";
import { buildUserTextHtml } from "components/SharedComponents/UserText";
import truncate from "lodash/truncate";
import htmlToPlainText from "sharedHelpers/htmlToPlainText";

import type { IdTip } from "./types";

// Notes are written as Markdown with some HTML. The cards show plain text, so
// they're rendered as UserText would be and then lose their tags. Links keep
// only their text, and a link that is just a web address goes entirely
export const noteText = ( body?: string | null ) => {
  const html = buildUserTextHtml( body ?? "" )
    .replace( /<a [^>]*>\s*(https?:\/\/|www\.)[^<]*<\/a>/gi, " " );
  return htmlToPlainText( html );
};

// More than a card has room for. Many notes run longer, and a screen reader
// would read all of it
const MAX_TIP_LENGTH = 300;

// The top note with something to read, for a card with room for just one
export const topIdTip = ( notes: ApiExemplarIdentification[] ): IdTip | null => {
  for ( const { identification } of notes ) {
    const text = noteText( identification?.body );
    if ( text ) {
      return {
        text: truncate( text, { length: MAX_TIP_LENGTH, separator: " " } ),
        login: identification?.user?.login,
        iconUrl: identification?.user?.icon_url ?? undefined,
      };
    }
  }
  return null;
};
