import type { ApiUser } from "api/types";
import classnames from "classnames";
import ActivityHeaderKebabMenu from "components/ObsDetails/ActivityTab/ActivityHeaderKebabMenu";
import WithdrawIDSheet from "components/ObsDetails/Sheets/WithdrawIDSheet";
import {
  ActivityIndicator,
  Body4, DateDisplay,
  INatIcon, InlineUser, TextInputSheet, WarningSheet,
} from "components/SharedComponents";
import {
  View,
} from "components/styledComponents";
import { t } from "i18next";
import React, { useCallback, useState } from "react";
import type { Geoprivacy } from "realmModels/geoprivacy";
import colors from "styles/tailwindColors";

type IdentificationCategory = "improving" | "maverick" | "leading" | "supporting";

// An identification or a comment, either from Realm (as plain JSON) or from the API
interface ActivityHeaderItem {
  // ActivityHeader
  body?: string | null;
  // Only set on identifications
  category?: IdentificationCategory | null;
  created_at?: string | null;
  // Only the API returns this, Realm doesn't store it
  updated_at?: string | null;
  vision?: boolean | null;
  // ActivityHeaderKebabMenu
  current: boolean;
  // DisplayTaxon and its children, via WithdrawIDSheet. Only set on identifications
  taxon?: {
    default_photo?: { url?: string | null } | null;
    iconic_taxon_name?: string | null;
    id?: number;
    isIconic?: boolean | null;
    name?: string | null;
    preferred_common_name?: string | null;
    rank?: string | null;
    rank_level?: number | null;
  } | null;
  // InlineUser
  user?: {
    id: number;
    icon_url?: string | null;
    login?: string | null;
  } | null;
}

interface Props {
  classNameMargin?: string;
  currentUser: boolean;
  deleteComment: ( ) => void;
  flagged: boolean;
  mentionSuggestions?: ApiUser[];
  idWithdrawn?: boolean;
  isConnected: boolean;
  item: ActivityHeaderItem;
  loading: boolean;
  showStatus?: boolean;
  updateCommentBody: ( comment: string | undefined ) => void;
  updateIdentification: ( identification: { current: boolean } ) => void;
  geoprivacy: Geoprivacy;
  taxonGeoprivacy: Geoprivacy;
  belongsToCurrentUser: boolean;
}

const ActivityHeader = ( {
  classNameMargin,
  currentUser,
  deleteComment,
  flagged,
  mentionSuggestions,
  idWithdrawn,
  isConnected,
  item,
  loading,
  showStatus = true,
  updateCommentBody,
  updateIdentification,
  geoprivacy,
  taxonGeoprivacy,
  belongsToCurrentUser,
}: Props ) => {
  const [showEditCommentSheet, setShowEditCommentSheet] = useState( false );
  const [showDeleteCommentSheet, setShowDeleteCommentSheet] = useState( false );
  const [showWithdrawIDSheet, setShowWithdrawIDSheet] = useState( false );
  const { category, user, vision } = item;

  const itemType = item.category
    ? "Identification"
    : "Comment";

  const renderIcon = useCallback( () => {
    if ( idWithdrawn ) {
      return (
        <View className="opacity-50">
          <INatIcon name="ban" size={22} />
        </View>
      );
    }

    if ( vision ) return <INatIcon name="sparkly-label" size={22} />;
    if ( flagged ) return <INatIcon name="flag" color={colors.warningYellow} size={22} />;
    return null;
  }, [
    flagged,
    idWithdrawn,
    vision,
  ] );

  const renderStatus = useCallback( () => {
    if ( !showStatus ) return null;

    if ( flagged ) {
      return (
        <Body4 maxFontSizeMultiplier={1}>
          {t( "Flagged" )}
        </Body4>
      );
    }
    if ( idWithdrawn ) {
      return (
        <Body4 maxFontSizeMultiplier={1}>
          { t( "ID-Withdrawn" )}
        </Body4>
      );
    }
    if ( category ) {
      let categoryText;
      switch ( category ) {
        case "improving":
          categoryText = t( "improving--identification" );
          break;
        case "maverick":
          categoryText = t( "maverick--identification" );
          break;
        case "leading":
          categoryText = t( "leading--identification" );
          break;
        default:
          categoryText = t( "supporting--identification" );
      }
      return (
        <Body4 maxFontSizeMultiplier={1}>
          { categoryText }
        </Body4>
      );
    }
    return (
      <Body4 />
    );
  }, [
    category,
    flagged,
    idWithdrawn,
    showStatus,
  ] );

  return (
    <View className={classnames( "flex-row justify-between", classNameMargin )}>
      {/*
        TS error: InlineUser's user prop doesn't accept null or a missing user, which both
        Realm and the API types allow. InlineUser's type was kept narrow on purpose in #4369.
      */}
      <InlineUser user={user} isConnected={isConnected} />
      <View className="flex-row items-center gap-x-[15px] -mr-[15px]">
        {renderIcon()}
        {renderStatus()}
        {/*
          Note that even though the date is conditionally rendered, we need to
          wrap it in a View that's always there so the gap-x-[] can be
          calculated
        */}
        <View>
          {item.created_at && (
            <DateDisplay
              asDifference
              belongsToCurrentUser={belongsToCurrentUser}
              dateString={item.updated_at || item.created_at}
              geoprivacy={geoprivacy}
              hideIcon
              maxFontSizeMultiplier={1}
              taxonGeoprivacy={taxonGeoprivacy}
            />
          )}
        </View>
        {
          loading
            ? (
              <View className="mr-[20px]">
                <ActivityIndicator size={10} />
              </View>
            )
            : (
              <ActivityHeaderKebabMenu
                currentUser={currentUser}
                itemType={itemType}
                current={item.current}
                setShowWithdrawIDSheet={setShowWithdrawIDSheet}
                updateIdentification={updateIdentification}
                setShowEditCommentSheet={setShowEditCommentSheet}
                setShowDeleteCommentSheet={setShowDeleteCommentSheet}
              />
            )
        }
        {( currentUser && showWithdrawIDSheet ) && (
          <WithdrawIDSheet
            onPressClose={() => setShowWithdrawIDSheet( false )}
            // TS error: WithdrawIDSheet's taxon prop doesn't accept null or a missing taxon,
            // though it handles both
            taxon={item.taxon}
            updateIdentification={updateIdentification}
          />
        )}

        {( currentUser && showEditCommentSheet ) && (
          <TextInputSheet
            mentionsEnabled
            mentionSuggestions={mentionSuggestions}
            onPressClose={() => setShowEditCommentSheet( false )}
            headerText={t( "EDIT-COMMENT" )}
            initialInput={item.body ?? undefined}
            confirm={textInput => updateCommentBody( textInput )}
          />
        )}
        {( currentUser && showDeleteCommentSheet ) && (
          <WarningSheet
            onPressClose={( ) => setShowDeleteCommentSheet( false )}
            headerText={t( "DELETE-COMMENT--question" )}
            confirm={deleteComment}
            loading={false}
            buttonText={t( "DELETE" )}
            handleSecondButtonPress={( ) => setShowDeleteCommentSheet( false )}
            secondButtonText={t( "CANCEL" )}
          />
        )}
      </View>
    </View>
  );
};

export default ActivityHeader;
