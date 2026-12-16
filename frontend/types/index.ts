export type PublicationType = 'online' | 'windows' | 'android';
export type InstallerPlatform = 'windows' | 'android';
export type SolutionStatus = 'active' | 'deploying' | 'maintenance' | 'draft';
export type PortalTab = 'home' | 'automations' | 'systems' | 'apps';

export interface Installer {
  id: number;
  solution_id: number;
  platform?: InstallerPlatform;
  file_name: string;
  version: string;
  file_size: string;
  release_date: string;
  public_url: string;
  changelog: string | null;
  checksum_sha256: string | null;
  is_latest: number | boolean;
  created_at: string;
  updated_at: string;
}

export interface VersionHistoryEntry {
  id: number;
  solution_id: number;
  installer_id: number | null;
  version: string;
  release_notes: string;
  released_at: string;
}

export interface Solution {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  icon: string;
  description: string;
  long_description: string;
  publication_type: PublicationType;
  status: SolutionStatus;
  version: string;
  access_url: string;
  is_published: boolean;
  featured: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
  latest_installer: Installer | null;
  installers: Installer[];
  latest_apk: Installer | null;
  apks: Installer[];
  version_history: VersionHistoryEntry[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  published_count?: number;
  total_count?: number;
}

export interface EcosystemIndicators {
  total: number;
  automations: number;
  systems: number;
  apps: number;
  deploying: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  active?: number;
  created_at?: string;
}
