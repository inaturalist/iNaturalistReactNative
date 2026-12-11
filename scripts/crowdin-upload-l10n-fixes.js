/* eslint no-console: 0 */

// Sends translation fixes made in this repo back to Crowdin.
//
// Translations normally flow one way: Crowdin -> nightly pull PR -> repo. If
// we fix a translation in src/i18n/l10n/*.ftl directly, the next pull
// overwrites the fix unless Crowdin has it too. This script finds the
// messages that changed between two git refs, builds a small FTL file per
// locale with only those messages, and uploads each one to Crowdin as an
// auto-approved translation of /ReactNative/strings.ftl. Only the changed
// messages are sent, so every other translation in Crowdin is left alone.
//
// Dry run by default (needs no Crowdin credentials):
//   npx babel-node scripts/crowdin-upload-l10n-fixes.js --from <ref> --to <ref>
// Upload (needs CROWDIN_PROJECT_ID and CROWDIN_PERSONAL_TOKEN):
//   npx babel-node scripts/crowdin-upload-l10n-fixes.js --from <ref> --to <ref> --upload
//
// To send one merged PR's changes, use --from '<merge commit>^1' --to <merge commit>
// (quote the ^ so zsh doesn't treat it as a glob).

import {
  parse as parseFtl,
  Resource,
  serialize as serializeFtl,
} from "@fluent/syntax";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import yargs from "yargs";

import { SUPPORTED_REGIONAL_LOCALES } from "./i18ncli/ftl";

const L10N_DIR = "src/i18n/l10n";
const CROWDIN_SOURCE_PATH = "/ReactNative/strings.ftl";
// Read env vars through a variable: babel.config.js uses
// transform-inline-environment-variables, which bakes `process.env.X` into the
// compiled (and cached) code, so a direct read would ignore the current shell
const { env } = process;
const API_BASE = env.CROWDIN_API_BASE || "https://api.crowdin.com/api/v2";

const { argv } = yargs( process.argv.slice( 2 ) )
  .usage( "$0 --from <ref> --to <ref> [--locale es --locale fr] [--upload]" )
  .option( "from", {
    type: "string",
    demandOption: true,
    description: "Git ref before the fix",
  } )
  .option( "to", {
    type: "string",
    default: "HEAD",
    description: "Git ref after the fix",
  } )
  .option( "locale", {
    type: "array",
    string: true,
    description: "Only these repo locales (e.g. es, pt-BR); default is every changed locale",
  } )
  .option( "out-dir", {
    type: "string",
    description: "Also write the per-locale FTL files here for inspection",
  } )
  .option( "upload", {
    type: "boolean",
    default: false,
    description: "Actually upload to Crowdin; without this, only report what would be sent",
  } )
  .strict( );

function git( ...args ) {
  return execFileSync( "git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 } );
}

function localesAtRef( ref ) {
  return git( "ls-tree", "--name-only", `${ref}:${L10N_DIR}` )
    .split( "\n" )
    .filter( name => name.endsWith( ".ftl" ) )
    .map( name => path.basename( name, ".ftl" ) )
    // en.ftl is a copy of the source strings, not a Crowdin translation
    .filter( locale => locale !== "en" );
}

function ftlAtRef( ref, locale ) {
  try {
    return git( "show", `${ref}:${L10N_DIR}/${locale}.ftl` );
  } catch ( _error ) {
    return null;
  }
}

// Returns a Map of message/term id -> entry, with comments removed so that
// comment-only differences don't count as changes
function entriesById( ftlText, label ) {
  const entries = new Map( );
  if ( !ftlText ) return entries;
  parseFtl( ftlText, { withSpans: false } ).body.forEach( entry => {
    if ( entry.type === "Junk" ) {
      console.warn( `⚠️  ${label}: unparseable FTL, skipping: ${entry.content.slice( 0, 80 )}` );
      return;
    }
    if ( entry.type !== "Message" && entry.type !== "Term" ) return;
    entry.comment = null;
    const id = entry.type === "Term"
      ? `-${entry.id.name}`
      : entry.id.name;
    entries.set( id, entry );
  } );
  return entries;
}

function changedEntries( locale, from, to ) {
  const before = entriesById( ftlAtRef( from, locale ), `${locale}@${from}` );
  const after = entriesById( ftlAtRef( to, locale ), `${locale}@${to}` );
  const changed = [];
  const serializeEntry = entry => serializeFtl( new Resource( [entry] ) );
  after.forEach( ( entry, id ) => {
    const old = before.get( id );
    if ( !old || serializeEntry( old ) !== serializeEntry( entry ) ) {
      changed.push( entry );
    }
  } );
  const removed = [...before.keys( )].filter( id => !after.has( id ) );
  return { changed, removed };
}

// Inverse of normalizeFileNames in scripts/i18ncli/ftl.js: Crowdin locales
// always have a region, and the repo drops it except for supported regional
// locales
function repoLocaleForCrowdinLocale( crowdinLocale ) {
  const [lng, region] = crowdinLocale.split( "-" );
  if ( !region || SUPPORTED_REGIONAL_LOCALES.includes( crowdinLocale ) ) {
    return crowdinLocale;
  }
  return lng;
}

async function crowdin( method, endpoint, { json, body, headers = {} } = {} ) {
  const response = await fetch( `${API_BASE}${endpoint}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.CROWDIN_PERSONAL_TOKEN}`,
      ...( json
        ? { "Content-Type": "application/json" }
        : {} ),
      ...headers,
    },
    body: json
      ? JSON.stringify( json )
      : body,
  } );
  const text = await response.text( );
  if ( !response.ok ) {
    throw new Error( `Crowdin ${method} ${endpoint} failed: ${response.status} ${text}` );
  }
  return text
    ? JSON.parse( text )
    : {};
}

async function crowdinContext( ) {
  const projectId = env.CROWDIN_PROJECT_ID;
  if ( !projectId || !env.CROWDIN_PERSONAL_TOKEN ) {
    throw new Error( "Set CROWDIN_PROJECT_ID and CROWDIN_PERSONAL_TOKEN to upload" );
  }
  const project = await crowdin( "GET", `/projects/${projectId}` );
  const languagesByRepoLocale = {};
  project.data.targetLanguages.forEach( language => {
    const repoLocale = repoLocaleForCrowdinLocale( language.locale );
    languagesByRepoLocale[repoLocale] = languagesByRepoLocale[repoLocale] || [];
    languagesByRepoLocale[repoLocale].push( language );
  } );

  const files = await crowdin( "GET", `/projects/${projectId}/files?limit=500` );
  const sourceFile = files.data
    .map( item => item.data )
    .find( file => file.path === CROWDIN_SOURCE_PATH );
  if ( !sourceFile ) {
    throw new Error( `Couldn't find ${CROWDIN_SOURCE_PATH} in Crowdin project ${projectId}` );
  }
  return { projectId, languagesByRepoLocale, fileId: sourceFile.id };
}

function crowdinLanguageFor( context, repoLocale ) {
  const matches = context.languagesByRepoLocale[repoLocale] || [];
  if ( matches.length !== 1 ) {
    const found = matches.map( language => language.id ).join( ", " ) || "none";
    throw new Error( `Expected one Crowdin language for ${repoLocale}, found ${found}` );
  }
  return matches[0];
}

async function uploadTranslation( context, language, locale, ftlText ) {
  const storage = await crowdin( "POST", "/storages", {
    body: ftlText,
    headers: {
      "Content-Type": "application/octet-stream",
      "Crowdin-API-FileName": `${locale}.ftl`,
    },
  } );
  await crowdin( "POST", `/projects/${context.projectId}/translations/${language.id}`, {
    json: {
      storageId: storage.data.id,
      fileId: context.fileId,
      importEqSuggestions: false,
      autoApproveImported: true,
    },
  } );
}

async function main( ) {
  const locales = ( argv.locale || localesAtRef( argv.to ) ).sort( );
  const fixes = locales
    .map( locale => ( { locale, ...changedEntries( locale, argv.from, argv.to ) } ) )
    .filter( fix => fix.changed.length > 0 || fix.removed.length > 0 );

  if ( fixes.length === 0 ) {
    console.log( `No translation changes between ${argv.from} and ${argv.to}` );
    return;
  }

  if ( argv.outDir ) fs.mkdirSync( argv.outDir, { recursive: true } );
  const context = argv.upload
    ? await crowdinContext( )
    : null;

  let failures = 0;
  // Sequential on purpose: keeps Crowdin rate limits and the log readable
  // eslint-disable-next-line no-restricted-syntax
  for ( const { locale, changed, removed } of fixes ) {
    if ( removed.length > 0 ) {
      console.warn(
        `⚠️  ${locale}: ${removed.length} message(s) removed; removals are not sent to Crowdin`
        + ` (${removed.slice( 0, 5 ).join( ", " )}${removed.length > 5
          ? ", …"
          : ""})`,
      );
    }
    if ( changed.length === 0 ) continue; // eslint-disable-line no-continue

    const ftlText = serializeFtl( new Resource( changed ) );
    if ( argv.outDir ) {
      fs.writeFileSync( path.join( argv.outDir, `${locale}.ftl` ), ftlText );
    }
    const ids = changed.map( entry => entry.id.name );
    const summary = `${changed.length} message(s): ${ids.slice( 0, 5 ).join( ", " )}${ids.length > 5
      ? ", …"
      : ""}`;

    if ( !context ) {
      console.log( `${locale}: would upload ${summary}` );
      continue; // eslint-disable-line no-continue
    }
    try {
      const language = crowdinLanguageFor( context, locale );
      // eslint-disable-next-line no-await-in-loop
      await uploadTranslation( context, language, locale, ftlText );
      console.log( `✅ ${locale} → ${language.id}: uploaded ${summary}` );
    } catch ( error ) {
      failures += 1;
      console.error( `❌ ${locale}: ${error.message}` );
    }
  }

  const total = fixes.reduce( ( sum, fix ) => sum + fix.changed.length, 0 );
  console.log( `\n${total} changed message(s) in ${fixes.length} locale(s)${context
    ? ""
    : " (dry run; pass --upload to send to Crowdin)"}` );
  if ( failures > 0 ) process.exit( 1 );
}

main( ).catch( error => {
  console.error( error );
  process.exit( 1 );
} );
