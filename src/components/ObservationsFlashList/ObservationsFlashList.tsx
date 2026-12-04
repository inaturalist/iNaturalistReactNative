/* eslint-disable react/no-unused-prop-types */
import { useNavigation } from "@react-navigation/native";
import type { FlashListRef } from "@shopify/flash-list";
import {
  ActivityIndicator,
  Body3,
  CustomFlashList,
  CustomRefreshControl,
  InfiniteScrollLoadingWheel,
} from "components/SharedComponents";
import { View } from "components/styledComponents";
import { RealmContext } from "providers/contexts";
import React, {
  useCallback,
  useMemo,
  useState,
} from "react";
import type {
  LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, StyleProp, ViewStyle,
} from "react-native";
import { Animated } from "react-native";
import RealmObservation from "realmModels/Observation";
import type { RealmObservation as RealmObservationType } from "realmModels/types";
import {
  useCurrentUser,
  useFeatureFlag,
  useGridLayout,
  useLayoutPrefs,
  useNavigateToObsEdit,
  useTranslation,
} from "sharedHooks";
import { FeatureFlag } from "stores/createFeatureFlagSlice";
import useStore from "stores/useStore";

import ObsPressable from "./ObsPressable";

const { useRealm } = RealmContext;

const AnimatedFlashList = Animated.createAnimatedComponent( CustomFlashList );

// unlike the other FlashList Component props, Separator does _not_ accept an Element
const ItemSeparator = () => <View className="border-b border-lightGray" />;

interface Props {
  contentContainerStyle?: StyleProp<ViewStyle>;
  data: ( { uuid: string } )[];
  dataCanBeFetched?: boolean;
  fetchFromLastObservation?: ( observationId?: number ) => void;
  explore: boolean;
  handlePullToRefresh: () => void;
  handleIndividualUploadPress: ( observationUuid: string ) => void;
  hideLoadingWheel?: boolean;
  hideMetadata?: boolean;
  hideObsUploadStatus?: boolean;
  hideObsStatus?: boolean;
  isSimpleObsStatus?: boolean;
  hideRGLabel?: boolean;
  isConnected: boolean;
  layout: "list" | "grid";
  obsListKey: string;
  onEndReached: () => void;
  onLayout?: ( event: LayoutChangeEvent ) => void;
  onScroll?: ( event: NativeSyntheticEvent<NativeScrollEvent> ) => void;
  // this ref is being forwarded to the underlying CustomFlashList and used as an imperative handle
  // so the parent can control behavior like scrolling
  // TODO: type data / observations
  ref?: React.Ref<FlashListRef<( { uuid: string} )>>;
  listHeaderContent?: React.ReactElement | null;
  showNoResults?: boolean;
  testID: string;
}

const ObservationsFlashList = ( {
  contentContainerStyle: contentContainerStyleProp = {},
  data,
  dataCanBeFetched,
  explore,
  fetchFromLastObservation,
  handlePullToRefresh,
  handleIndividualUploadPress,
  hideLoadingWheel,
  hideMetadata,
  hideObsUploadStatus,
  hideObsStatus,
  isSimpleObsStatus,
  hideRGLabel,
  isConnected,
  layout,
  obsListKey = "unknown",
  onEndReached,
  onLayout,
  onScroll,
  ref,
  listHeaderContent,
  showNoResults,
  testID,
}: Props ) => {
  const {
    isDefaultMode,
  } = useLayoutPrefs( );
  const realm = useRealm( );
  const currentUser = useCurrentUser( );
  const navigation = useNavigation( );
  const navigateToObsEdit = useNavigateToObsEdit( );
  const matchV2Enabled = useFeatureFlag( FeatureFlag.MatchV2Enabled );
  const uploadQueue = useStore( state => state.uploadQueue );
  const totalUploadProgress = useStore( state => state.totalUploadProgress );
  const [refreshing, setRefreshing] = useState( false );

  const onRefresh = async ( ) => {
    setRefreshing( true );
    await handlePullToRefresh( );
    setRefreshing( false );
  };

  const {
    flashListStyle,
    gridItemStyle,
    numColumns,
  } = useGridLayout( layout );
  const { t } = useTranslation( );

  const renderItem = useCallback( ( { item }: { item: { uuid: string; empty: boolean } } ) => {
    // Empty box
    if ( item.empty ) {
      return (
        <View
          className="rounded-[15px] border-dotted border-4 border-lightGray"
          style={gridItemStyle}
        />
      );
    }
    const { uuid } = item;
    const onUploadButtonPress = ( ) => handleIndividualUploadPress( uuid );
    // TODO: may want push this into one connected wrapper that serves list, grid, and small-grid
    // layouts (probably folded into ObsPressable) that subscribes to the upload store with
    // narrow selectors, the way MyObservations/SmallGridObsItemContainer now does. Computing it
    // here means every visible cell re-renders on every upload progress tick.
    const obsNeedsSync = RealmObservation.isUnsyncedObservation( realm, item );
    const obsUploadState = totalUploadProgress.find( o => o.uuid === uuid );
    const uploadProgress = obsNeedsSync
      ? obsUploadState?.totalProgress || 0
      : obsUploadState?.totalProgress;

    const queued = uploadQueue.includes( uuid );

    const onItemPress = ( ) => {
      const realmObservation = realm.objectForPrimaryKey<RealmObservationType>(
        "Observation",
        uuid,
      );
      const neverUploaded = !!realmObservation && !realmObservation.wasSynced( );
      // Advanced mode: anything with unsynced changes opens in ObsEdit
      const opensInObsEditInAdvancedMode = obsNeedsSync && !isDefaultMode;
      // MOB-2041: with Match V2, Match is only for drafts, so a never-uploaded observation
      // reopens in ObsEdit instead of SavedMatch
      const opensInObsEditWithMatchV2 = matchV2Enabled && neverUploaded;
      if (
        realmObservation
        && ( opensInObsEditInAdvancedMode || opensInObsEditWithMatchV2 )
      ) {
        navigateToObsEdit( realmObservation );
      } else {
        // Uniquely identify the list this observation appears in so we can ensure
        // ObsDetails doesn't get pushed onto the stack twice after multiple taps
        navigation.navigate( {
          key: `Obs-${obsListKey}-${uuid}`,
          name: "ObsDetails",
          params: { uuid },
        } );
      }
    };

    return (
      <ObsPressable
        currentUser={currentUser}
        explore={explore}
        gridItemStyle={gridItemStyle}
        hideMetadata={hideMetadata}
        hideObsUploadStatus={hideObsUploadStatus}
        hideObsStatus={hideObsStatus}
        isSimpleObsStatus={isSimpleObsStatus}
        hideRGLabel={hideRGLabel}
        layout={layout}
        apiObservation={explore
          ? item
          : undefined}
        uuid={uuid}
        onItemPress={onItemPress}
        onUploadButtonPress={onUploadButtonPress}
        queued={queued}
        unsynced={obsNeedsSync}
        uploadProgress={uploadProgress}
      />
    );
  }, [
    currentUser,
    explore,
    gridItemStyle,
    handleIndividualUploadPress,
    hideMetadata,
    hideObsUploadStatus,
    hideObsStatus,
    isSimpleObsStatus,
    hideRGLabel,
    isDefaultMode,
    layout,
    matchV2Enabled,
    navigateToObsEdit,
    navigation,
    obsListKey,
    realm,
    totalUploadProgress,
    uploadQueue,
  ] );

  const itemSeparatorComponent = useMemo( ( ) => {
    if ( layout === "grid" ) {
      return null;
    }
    return ItemSeparator;
  }, [layout] );

  const footerContent = useMemo( ( ) => (
    <InfiniteScrollLoadingWheel
      explore={explore}
      hideLoadingWheel={hideLoadingWheel}
      isConnected={isConnected}
      layout={layout}
    />
  ), [
    explore,
    hideLoadingWheel,
    isConnected,
    layout,
  ] );

  const isEmpty = data.length === 0;

  const contentContainerStyle = useMemo( ( ) => {
    // flexGrow so the content container fills the available height when
    // there's no data -- otherwise it shrinks to fit only the empty state,
    // and the centering below has no room to center within.
    // Grid's extra padding (item gutters, tab bar clearance) only matters
    // when there are grid items to space out -- skip it while empty so the
    // empty state doesn't need to compensate for padding it doesn't need.
    if ( layout === "list" || isEmpty ) {
      return { flexGrow: 1, ...contentContainerStyleProp };
    }
    return {
      flexGrow: 1,
      ...flashListStyle,
      ...contentContainerStyleProp,
    };
  }, [
    contentContainerStyleProp,
    flashListStyle,
    isEmpty,
    layout,
  ] );

  const emptyContent = useMemo( ( ) => (
    <View className="flex-1 items-center justify-center">
      {showNoResults
        ? (
          <Body3 className="text-center px-10">
            {t( "No-results-found-try-different-search" )}
          </Body3>
        )
        : (
          <ActivityIndicator size={50} testID="ObservationsFlashList.loading" />
        )}
    </View>
  ), [
    showNoResults,
    t,
  ] );

  // only used id as a fallback key because after upload
  // react thinks we've rendered a second item w/ a duplicate key
  const keyExtractor = item => item.uuid || item.id;

  const onMomentumScrollEnd = useCallback( ( ) => {
    if ( dataCanBeFetched ) {
      onEndReached( );
    }
  }, [dataCanBeFetched, onEndReached] );

  const handleEndReached = useCallback( ( ) => {
    if ( !dataCanBeFetched || explore ) return;

    if ( fetchFromLastObservation && data.length > 0 ) {
      const lastItem = data[data.length - 1];
      if ( lastItem?.uuid && !lastItem?.empty ) {
        const lastObs = realm.objectForPrimaryKey( "Observation", lastItem.uuid );
        const lastId = lastObs?.id;
        if ( lastId ) {
          fetchFromLastObservation( lastId );
          return;
        }
      }
    }

    onEndReached( );
  }, [dataCanBeFetched, explore, fetchFromLastObservation, data, onEndReached, realm] );

  const refreshControl = (
    <CustomRefreshControl
      accessibilityLabel={t( "Pull-to-refresh-and-sync-observations" )}
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  );

  return (
    <AnimatedFlashList
      ItemSeparatorComponent={itemSeparatorComponent}
      ListEmptyComponent={emptyContent}
      ListFooterComponent={footerContent}
      ListHeaderComponent={listHeaderContent}
      contentContainerStyle={contentContainerStyle}
      data={data}
      ref={ref}
      key={numColumns}
      keyExtractor={keyExtractor}
      numColumns={numColumns}
      onLayout={onLayout}
      onEndReached={handleEndReached}
      onMomentumScrollEnd={onMomentumScrollEnd}
      onScroll={onScroll}
      renderItem={renderItem}
      refreshControl={refreshControl}
      testID={testID}
    />
  );
};

export default ObservationsFlashList;
