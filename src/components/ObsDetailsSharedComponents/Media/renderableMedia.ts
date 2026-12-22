interface SoundFields {
  file_url?: string | null;
}

interface PhotoFields {
  url?: string | null;
  localFilePath?: string | null;
  hidden?: boolean | null;
}

// SoundContainer cannot play or describe a sound without a file
export const isRenderableSound = ( sound: SoundFields ) => (
  typeof sound.file_url === "string" && sound.file_url.length > 0
);

// PhotoContainer needs an image source, unless it is showing the hidden-content notice
export const isRenderablePhoto = ( photo: PhotoFields ) => (
  !!photo.url || !!photo.localFilePath || !!photo.hidden
);
