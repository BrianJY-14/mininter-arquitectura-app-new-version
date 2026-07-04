export type GitHubContentItem = {
  name: string;
  path: string;
  sha: string;
  size: number;
  type: "file" | "dir" | "symlink" | "submodule";
  download_url: string | null;
  html_url: string;
};

export type GitHubFileVersion = {
  id: string;
  source: "current" | "backup" | "commit";
  label: string;
  message: string;
  path?: string;
  ref?: string;
  shortSha?: string;
  author?: string;
  html_url?: string;
  size?: number;
};

export type RepositoryComponent = {
  id: string;
  name: string;
  type: string;
  admPhase: string;
  domain: string;
  version: string;
  status: string;
  owner: string;
  source?: string;
  relation?: string;
  updatedAt?: string;
  path: string;
};

export type SearchDocument = {
  id: string;
  name: string;
  path: string;
  type?: string;
  admPhase?: string;
  domain?: string;
  version?: string;
  status?: string;
  text?: string;
  snippets?: string[];
};

export type SearchResult = SearchDocument & {
  score: number;
  snippet: string;
};
