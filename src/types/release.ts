export interface ReleasePackageFile {
  path: string;
  bytes: number;
}

export interface ReleaseMetadata {
  version: string;
  generatedAt: string;
  platform: string;
  architecture: string;
  packages: ReleasePackageFile[];
}

export interface ReleasePlatformArtifact {
  version: string;
  platform: string;
  architecture: string;
  packages: ReleasePackageFile[];
}

export interface ReleaseArtifactsMetadata {
  version: string;
  generatedAt: string;
  artifacts: ReleasePlatformArtifact[];
}

export interface ReleaseInputFile {
  url: URL;
  relativePath: string;
}
