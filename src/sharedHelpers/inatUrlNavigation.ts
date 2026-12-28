import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { StackActions } from "@react-navigation/native";
import { searchObservations } from "api/observations";
import { searchProjects } from "api/projects";
import { getJWT } from "components/LoginSignUp/AuthenticationService";

// Links tapped inside the app. URLs the OS opens the app with are handled
// separately, and more narrowly, by components/hooks/useLinking.
const ALLOWED_HOSTS = [
  "www.inaturalist.org",
  "inaturalist.org",
  "api.inaturalist.org",
  "staging.inaturalist.org",
];

const RESERVED_PEOPLE_SEGMENTS = new Set( ["new", "leaderboard"] );

export type InatUrlTarget =
  | { type: "observation"; id: string }
  | { type: "taxon"; id: string }
  | { type: "project"; id: string }
  | { type: "user"; id: string }
  | { type: "post"; id: string };

function parseNumericId( segment: string ): number | null {
  // Matches IDs like "1234" and also slugs that start with a number ID "1234-taxon-name"
  const match = segment.match( /^(\d+)/ );
  if ( !match ) {
    return null;
  }
  return Number( match[1] );
}

export function parseInatUrl( href: string ): InatUrlTarget | null {
  const { host, pathname } = new URL( href );
  if ( !ALLOWED_HOSTS.includes( host ) ) {
    return null;
  }

  const segments = pathname.split( "/" ).filter( Boolean );
  if ( segments.length < 2 ) {
    return null;
  }

  const [resource, firstSegment] = segments;

  switch ( resource ) {
    case "observations":
      return { type: "observation", id: firstSegment };
    case "taxa":
      return { type: "taxon", id: firstSegment };
    case "blog":
    case "posts":
      return { type: "post", id: firstSegment };
    case "projects":
      return { type: "project", id: firstSegment };
    case "people": {
      // Only /people/:login_or_id shall pass.
      // Collection routes (new, leaderboard) or deeper member routes (followers, following,
      // edit, etc.) fall through to the browser.
      if ( segments.length !== 2 ) {
        return null;
      }
      if ( RESERVED_PEOPLE_SEGMENTS.has( firstSegment ) ) {
        return null;
      }
      return { type: "user", id: firstSegment };
    }
    default:
      return null;
  }
}

// We use dispatch(StackActions.push(...)) instead of navigation.push() so the
// Rozenite control's nav ref can call this outside of a Screen. They behave the same.
export async function openInatUrl(
  parsed: InatUrlTarget,
  navigation: NavigationProp<ParamListBase>,
): Promise<boolean> {
  const { type, id } = parsed;
  switch ( type ) {
    case "taxon": {
      const taxonID = parseNumericId( id );
      if ( taxonID ) {
        navigation.dispatch( StackActions.push( "TaxonDetails", { id: taxonID } ) );
        return true;
      }
      return false;
    }
    case "post": {
      const postId = parseNumericId( id );
      if ( postId ) {
        navigation.dispatch( StackActions.push( "PostDetails", { id: postId } ) );
        return true;
      }
      return false;
    }
    case "project": {
      const projectId = parseNumericId( id );
      if ( projectId ) {
        navigation.dispatch( StackActions.push( "ProjectDetails", { id: projectId } ) );
        return true;
      }
      // Currently, ProjectDetails can not handle slugs as nav param to display a project.
      // Lookup of a project ID by a given slug is adapted from observations below.
      const searchParams = {
        q: id,
        fields: {
          slug: true,
        },
      };
      const apiToken = await getJWT( );
      const options = {
        api_token: apiToken,
      };
      const { results } = await searchProjects( searchParams, options );
      const project = results?.find( ( result: { slug?: string } ) => result.slug === id );
      if ( project?.id ) {
        navigation.dispatch( StackActions.push( "ProjectDetails", { id: project.id } ) );
        return true;
      }
      return false;
    }
    case "observation": {
      const observationId = parseNumericId( id );
      // Currently, ObsDetails can only handle a uuid as nav param. So, we do the same thing we do
      // in useLinking, get a UUID for the ID from the link via the API.
      const searchParams = { id: observationId };
      const apiToken = await getJWT( );
      const options = {
        api_token: apiToken,
      };
      const { results } = await searchObservations( searchParams, options );
      const uuid = results?.[0]?.uuid;

      if ( uuid ) {
        navigation.dispatch( StackActions.push( "ObsDetails", { uuid } ) );
        return true;
      }
      return false;
    }
    case "user": {
      const userId = parseNumericId( id );
      if ( userId ) {
        navigation.dispatch( StackActions.push( "UserProfile", { userId } ) );
        return true;
      }
      return false;
    }
    default:
      return false;
  }
}
