import type { MatchV2Module } from "components/Match/V2/modules";
import React from "react";

import ModuleStub from "./ModuleStub";
import { always } from "./visibility";

const PhotosStub = ( ) => <ModuleStub moduleKey="photos" />;

// MOB-2016
const photosModule: MatchV2Module = {
  key: "photos",
  isVisible: always,
  Component: PhotosStub,
};

export default photosModule;
