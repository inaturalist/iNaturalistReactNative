import { DocumentDirectoryPath } from "@dr.pogodin/react-native-fs";

// shouldFetchObservationLocation tells camera, gallery and share photos apart by which of these
// directories a photo's originalPhotoUri is in, so staging a source elsewhere changes whether a
// new observation fetches GPS. A new media directory also needs clearing in
// sharedHelpers/clearCaches.ts (run at launch) and in signOut, or its files are never deleted.

export const computerVisionPath = `${DocumentDirectoryPath}/computerVisionSuggestions`;

// note: when changing naming from gallery to photoLibrary in issue MOB-431,
// this galleryPhotos path was intentionally left as-is, to avoid any issues
// with cleaning caches
export const photoLibraryPhotosPath = `${DocumentDirectoryPath}/galleryPhotos`;

export const photoUploadPath = `${DocumentDirectoryPath}/photoUploads`;

export const rotatedOriginalPhotosPath = `${DocumentDirectoryPath}/rotatedOriginalPhotos`;

export const sentinelFilePath = `${DocumentDirectoryPath}/sentinelFiles`;

export const soundUploadPath = `${DocumentDirectoryPath}/soundUploads`;

export const rollbackPhotosPath = `${DocumentDirectoryPath}/rollbackPhotos`;
