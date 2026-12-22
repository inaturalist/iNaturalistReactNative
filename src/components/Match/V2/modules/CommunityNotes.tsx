import type { ApiExemplarIdentification } from "api/types";
import { useMatchV2 } from "components/Match/V2/MatchV2Context";
import type { MatchV2Module } from "components/Match/V2/modules";
import {
  Body2, Body3, Heading3, UserIcon,
} from "components/SharedComponents";
import { buildUserTextHtml } from "components/SharedComponents/UserText";
import { ScrollView, View } from "components/styledComponents";
import React, { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import sanitizeHtml from "sanitize-html";
import useTranslation from "sharedHooks/useTranslation";

// The only entities sanitize-html leaves in text
const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": "\"",
};

// Notes are written as Markdown with some HTML. The cards show plain text, so
// they're rendered as UserText would be and then lose their tags. Links keep
// only their text, and a link that is just a web address goes entirely
export const noteText = ( body?: string | null ) => {
  const html = buildUserTextHtml( body ?? "" )
    .replace( /<a [^>]*>\s*(https?:\/\/|www\.)[^<]*<\/a>/gi, " " )
    .replace( /<br\s*\/?>/gi, " " );
  return sanitizeHtml( html, { allowedTags: [] } )
    .replace( /&(amp|lt|gt|quot);/g, entity => ENTITIES[entity] )
    .replace( /\s+/g, " " )
    .trim( );
};

// Designed for about 100 characters; anything longer is cut off here
const NOTE_LINES = 5;

// The design's width on a phone. Narrower screens shrink the card so the
// next one still shows at the edge, the only sign the row scrolls
const MAX_CARD_WIDTH = 290;
// The row's px-[15px] and gap-2.5 before the next card, plus what shows of it
const NEXT_CARD_PEEK = 30;
const SPACE_BESIDE_CARD = 15 + 10 + NEXT_CARD_PEEK;

export const noteCardWidth = ( windowWidth: number ) => (
  Math.min( MAX_CARD_WIDTH, windowWidth - SPACE_BESIDE_CARD )
);

interface NoteProps {
  note: ApiExemplarIdentification;
  text: string;
  width: number;
}

const Note = ( { note, text, width }: NoteProps ) => {
  const user = note.identification?.user;
  return (
    <View
      testID={`MatchV2.communityNotes.note.${note.id}`}
      className="p-4 gap-3 border border-lightGray rounded-2xl"
      style={{ width }}
    >
      <View className="flex-row items-center gap-2">
        <UserIcon size={24} uri={user?.icon_url ?? undefined} />
        {user?.login && (
          <Body3 numberOfLines={1} className="shrink">{`@${user.login}`}</Body3>
        )}
      </View>
      <Body2 numberOfLines={NOTE_LINES}>{text}</Body2>
    </View>
  );
};

const CommunityNotes = ( ) => {
  const { t } = useTranslation( );
  const { data } = useMatchV2( );
  const { width: windowWidth } = useWindowDimensions( );
  const cardWidth = noteCardWidth( windowWidth );
  const exemplarIdentifications = data.exemplarIdentifications.data;
  const notes = useMemo(
    ( ) => ( exemplarIdentifications ?? [] )
      .map( note => ( { note, text: noteText( note.identification?.body ) } ) )
      .filter( ( { text } ) => text.length > 0 ),
    [exemplarIdentifications],
  );
  // Nothing while loading, on error, or when nobody has written a note
  if ( notes.length === 0 ) return null;

  return (
    <View testID="MatchV2.module.communityNotes" className="gap-3">
      <Heading3 className="mx-[15px]">{t( "Community-Notes" )}</Heading3>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="px-[15px] gap-2.5"
      >
        {notes.map( ( { note, text } ) => (
          <Note key={note.id} note={note} text={text} width={cardWidth} />
        ) )}
      </ScrollView>
    </View>
  );
};

// MOB-2024
const communityNotesModule: MatchV2Module = {
  key: "communityNotes",
  isVisible: state => state.kind === "species" && !state.isOffline,
  Component: CommunityNotes,
};

export default communityNotesModule;
