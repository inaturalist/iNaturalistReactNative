import type { NavigationAction } from "@react-navigation/native";
import { useNavigation, usePreventRemove } from "@react-navigation/native";
import ProjectListItem from "components/ProjectList/ProjectListItem";
import {
  NON_TRADITIONAL_PROJECT_TYPES,
} from "components/Projects/helpers/isTraditionalProject";
import {
  Body1,
  Body2,
  Body3,
  Button,
  ButtonBar,
  CustomFlashList,
  INatIcon,
  WarningSheet,
} from "components/SharedComponents";
import { SharedStackBottomInsetViewWrapper } from "components/SharedComponents/ViewWrapper";
import { Pressable, View } from "components/styledComponents";
import { RealmContext } from "providers/contexts";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import type { ListRenderItem } from "react-native";
import Project from "realmModels/Project";
import type { RealmProject } from "realmModels/types";
import areObservationFieldValuesEqual from "sharedHelpers/areObservationFieldValuesEqual";
import buildProjectObservationSelection, {
  areProjectIdSetsEqual,
} from "sharedHelpers/buildProjectObservationSelection";
import sortByTitle from "sharedHelpers/sortByTitle";
import validateProjectFieldsForObservation from "sharedHelpers/validateProjectFieldsForObservation";
import validateProjectRulesForObservation from "sharedHelpers/validateProjectRulesForObservation";
import useStore from "stores/useStore";
import { getShadow } from "styles/global";
import colors from "styles/tailwindColors";

import useSyncJoinedProjects from "./hooks/useSyncJoinedProjects";
import ObservationFieldInput from "./ObservationFieldInput";
import ProjectRuleRow from "./ProjectRuleRow";

const { useQuery, useRealm } = RealmContext;

const DROP_SHADOW = getShadow( {
  offsetHeight: -3,
  shadowOpacity: 0.2,
} );

const ItemSeparator = ( ) => <View className="border-b border-lightGray" />;

function getCompletedProjectIds(
  selectedProjectIds: Set<number>,
  invalidProjectIds: Set<number>,
): Set<number> {
  return new Set(
    [...selectedProjectIds].filter(
      projectId => !invalidProjectIds.has( projectId ),
    ),
  );
}

const AddToProjects = ( ) => {
  const { i18n, t } = useTranslation( );
  const navigation = useNavigation( );
  useSyncJoinedProjects( );
  const realm = useRealm( );
  const joinedProjectsCollection = useQuery(
    {
      type: Project,
      query: projects => projects
        .filtered( "NOT (project_type IN $0)", NON_TRADITIONAL_PROJECT_TYPES ),
    },
    [],
  );
  const currentObservation = useStore( state => state.currentObservation );
  const updateObservationKeys = useStore( state => state.updateObservationKeys );

  const initialSelectedProjectIds = useMemo(
    ( ) => new Set(
      ( currentObservation?.projectObservations ?? [] )
        .filter( po => !po._pendingRemoval && !po._pending_deletion )
        .map( po => po.projectId ),
    ),
    [currentObservation?.projectObservations],
  );

  const [selectedProjectIds, setSelectedProjectIds] = useState(
    () => initialSelectedProjectIds,
  );
  // Field inputs write to Zustand as the user edits, so keep what the fields held when the
  // screen opened to tell whether anything changed
  const [initialObservationFieldValues] = useState(
    () => currentObservation?.observationFieldValues,
  );
  const [observationUuid] = useState( ( ) => currentObservation?.uuid );
  // The navigation action held back while the Missing info sheet is showing
  const [blockedAction, setBlockedAction] = useState<NavigationAction | null>( null );

  const joinedProjects = useMemo(
    ( ) => sortByTitle(
      joinedProjectsCollection.map( jp => Project.mapRealmToPojo( jp, realm ) ),
      i18n.language,
    ),
    [i18n.language, joinedProjectsCollection, realm],
  );

  const validationResult = useMemo(
    () => {
      const selectedProjects = joinedProjects.filter( jp => selectedProjectIds.has( jp.id ) );
      const fields = validateProjectFieldsForObservation( currentObservation, selectedProjects );
      const rules = validateProjectRulesForObservation( currentObservation, selectedProjects );
      return {
        fieldErrors: fields.errors,
        invalidProjectIds: new Set(
          [...fields.errors, ...rules.errors].map( error => error.projectId ),
        ),
        ruleGroups: rules.groups,
      };
    },
    [currentObservation, joinedProjects, selectedProjectIds],
  );
  const selectionIsValid = validationResult.invalidProjectIds.size === 0;
  const selectionUnchanged = areProjectIdSetsEqual(
    selectedProjectIds,
    initialSelectedProjectIds,
  );
  const fieldValuesUnchanged = areObservationFieldValuesEqual(
    initialObservationFieldValues,
    currentObservation?.observationFieldValues,
  );

  // Sharing photos into the app replaces the observation in the store before this screen is
  // removed. Reads the store directly because that can happen before the next render.
  const isObservationReplaced = useCallback(
    ( ) => useStore.getState( ).currentObservation?.uuid !== observationUuid,
    [observationUuid],
  );

  const commitProjectSelection = useCallback( ( projectIds: Set<number> ) => {
    const { projectObservations } = buildProjectObservationSelection(
      currentObservation?.projectObservations,
      projectIds,
    );
    updateObservationKeys( {
      projectObservations,
    } );
  }, [currentObservation, updateObservationKeys] );

  // Every way off this screen (SAVE, back button, swipe, reset) ends up in one of the two
  // handlers below. A valid selection is committed without canceling the navigation, because
  // canceling and repeating it would animate twice after an iOS swipe.
  useEffect( ( ) => navigation.addListener( "beforeRemove", ( ) => {
    if ( selectionIsValid && !selectionUnchanged && !isObservationReplaced( ) ) {
      commitProjectSelection( selectedProjectIds );
    }
  } ), [
    commitProjectSelection,
    isObservationReplaced,
    navigation,
    selectedProjectIds,
    selectionIsValid,
    selectionUnchanged,
  ] );

  usePreventRemove( !selectionIsValid, ( { data } ) => {
    if ( isObservationReplaced( ) ) {
      navigation.dispatch( data.action );
    } else {
      setBlockedAction( data.action );
    }
  } );

  const listHeaderComponent = useMemo(
    ( ) => (
      <View className="px-4 pt-5 pb-6">
        <Body1>{t( "Traditional-Projects" )}</Body1>
        <Body2 className="mt-2">
          {t(
            "You-can-manually-add-observations-to-Traditional-Projects-you-have-joined",
          )}
        </Body2>
      </View>
    ),
    [t],
  );

  const listEmptyComponent = useMemo(
    ( ) => (
      <View className="px-20 items-center">
        <Body1 className="text-center">
          {t( "You-havent-joined-any-Traditional-Projects-yet" )}
        </Body1>
      </View>
    ),
    [t],
  );

  const listFooterComponent = useMemo(
    () => (
      <View className="px-4 pt-6 pb-6">
        <Body1>{t( "Collection-and-Umbrella-Projects" )}</Body1>
        <Body2 className="mt-2">
          {t(
            "For-most-other-projects-observations-will-automatically-be-included",
          )}
        </Body2>
        <Body2 className="mt-4">
          {t( "You-cant-add-or-remove-observations-from-collection-and-umbrella-projects" )}
        </Body2>
        <Body2 className="mt-4">
          {t( "To-view-this-observations-Collection-and-Umbrella-Projects" )}
        </Body2>
      </View>
    ),
    [t],
  );

  const toggleProject = useCallback( ( projectId: number ) => {
    setSelectedProjectIds( previousSelectedProjectIds => {
      const nextSelectedProjectIds = new Set( previousSelectedProjectIds );
      if ( nextSelectedProjectIds.has( projectId ) ) {
        nextSelectedProjectIds.delete( projectId );
      } else {
        nextSelectedProjectIds.add( projectId );
      }
      return nextSelectedProjectIds;
    } );
  }, [] );

  const onSave = useCallback( ( ) => {
    navigation.goBack( );
  }, [navigation] );

  const onKeepEditing = useCallback( ( ) => {
    setBlockedAction( null );
  }, [] );

  const onLeave = useCallback( ( ) => {
    if ( !blockedAction ) { return; }
    setBlockedAction( null );

    const completedProjectIds = getCompletedProjectIds(
      selectedProjectIds,
      validationResult.invalidProjectIds,
    );
    if ( !areProjectIdSetsEqual( completedProjectIds, initialSelectedProjectIds ) ) {
      commitProjectSelection( completedProjectIds );
    }

    // Repeating the same action gets past usePreventRemove, a new goBack( ) would not
    navigation.dispatch( blockedAction );
  }, [
    blockedAction,
    commitProjectSelection,
    initialSelectedProjectIds,
    navigation,
    selectedProjectIds,
    validationResult.invalidProjectIds,
  ] );

  const renderExpanded = useCallback(
    ( item: RealmProject, projectValid: boolean ) => {
      const hasRequiredFields = item.projectObservationFields.some( pof => pof.required );
      const ruleGroups = validationResult.ruleGroups
        .filter( group => group.projectId === item.id );

      return (
        <View className="bg-lightGrayOpaque">
          {( hasRequiredFields || ruleGroups.length > 0 ) && (
            !projectValid
              ? (
                <View className="px-4 py-2.5 flex-row justify-center items-center">
                  <INatIcon
                    name="triangle-exclamation"
                    color={colors.warningRed}
                    size={19}
                  />
                  <Body3 className="ml-2.5">
                    {t( "To-add-to-this-project-all-required-fields-must-be-filled" )}
                  </Body3>
                </View>
              )
              : (
                <View className="px-4 py-2.5 flex-row justify-center items-center">
                  <INatIcon
                    name="checkmark-circle"
                    color={colors.inatGreen}
                    size={19}
                  />
                  <Body3 className="ml-2.5">
                    {t( "All-required-fields-have-been-filled" )}
                  </Body3>
                </View>
              )
          )}
          {ruleGroups.map( group => (
            <ProjectRuleRow key={group.operator} group={group} />
          ) )}
          {item.projectObservationFields.map( pof => (
            <ObservationFieldInput
              key={pof.id}
              projectObservationField={pof}
              isValid={!validationResult.fieldErrors.some(
                error => error.obsFieldId === pof.obsField?.id,
              )}
            />
          ) )}
        </View>
      );
    },
    [validationResult, t],
  );

  const renderRightIcon = useCallback(
    ( isSelected: boolean, projectValid: boolean ) => {
      if ( isSelected ) {
        if ( projectValid ) {
          return (
            <INatIcon name="checkmark-circle" color={colors.darkGray} size={24} />
          );
        }
        return (
          <INatIcon
            name="circle-dots-pencil"
            color={colors.darkGray}
            size={24}
          />
        );
      }
      return <INatIcon name="circle" color={colors.darkGray} size={24} />;
    },
    [],
  );

  const renderProject: ListRenderItem<RealmProject> = useCallback(
    ( { item } ) => {
      const isSelected = selectedProjectIds.has( item.id );
      const canExpand = item.projectObservationFields.length > 0
        || validationResult.ruleGroups.some( group => group.projectId === item.id );
      const projectValid = !validationResult.invalidProjectIds.has( item.id );

      return (
        <View>
          <Pressable
            className="flex-row items-center px-4 py-2"
            onPress={() => toggleProject( item.id )}
            testID={`AddToProjects.project.${item.id}`}
            accessible
            accessibilityRole="switch"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={item.title || undefined}
          >
            <View className="flex-1 mr-2.5">
              <ProjectListItem item={item} />
            </View>
            {renderRightIcon( isSelected, projectValid )}
          </Pressable>
          {canExpand && isSelected && renderExpanded( item, projectValid )}
        </View>
      );
    },
    [renderExpanded, renderRightIcon, selectedProjectIds, toggleProject, validationResult],
  );

  return (
    <SharedStackBottomInsetViewWrapper testID="add-to-projects">
      <CustomFlashList
        testID="AddToProjects.list"
        ListEmptyComponent={listEmptyComponent}
        ListHeaderComponent={listHeaderComponent}
        ListFooterComponent={listFooterComponent}
        data={joinedProjects}
        extraData={validationResult}
        keyExtractor={( project: RealmProject ) => String( project.id )}
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        renderItem={renderProject}
        ItemSeparatorComponent={ItemSeparator}
      />
      <View
        className="bg-white"
        style={DROP_SHADOW}
      >
        <ButtonBar>
          <Button
            testID="AddToProjects.saveButton"
            maxFontSizeMultiplier={1}
            text={t( "SAVE" )}
            onPress={onSave}
            level="neutral"
            disabled={selectionUnchanged && fieldValuesUnchanged}
          />
        </ButtonBar>
      </View>
      {blockedAction && (
        <WarningSheet
          buttonText={t( "LEAVE" )}
          confirm={onLeave}
          handleSecondButtonPress={onKeepEditing}
          headerText={t( "MISSING-INFO" )}
          loading={false}
          onPressClose={onKeepEditing}
          secondButtonText={t( "KEEP-EDITING" )}
          testID="MissingInfoSheet"
          text={t( "One-or-more-projects-still-need-required-info" )}
        />
      )}
    </SharedStackBottomInsetViewWrapper>
  );
};

export default AddToProjects;
