export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8082';

export type Language = 'es' | 'en';

export interface ProfileDto {
  id: number;
  fullName: string;
  title: string;
  email?: string;
  bio?: string;
  githubUrl?: string;
  linkedinUrl?: string;
}

export interface MoonDto {
  name: string;
  model3dGlb: string;
}

export interface PlanetDto {
  id: number;
  name: string;
  description: string;
  model3dGlb?: string;
  repositoryUrl?: string | null;
  liveUrl?: string | null;
  planetSeed?: number;
  moons?: MoonDto[];
}

export type GalaxyType = 'experience' | 'study' | 'loose-project';

export interface GalaxyDto {
  id: number;
  name: string;
  description: string;
  type: GalaxyType;
  startDate?: string | null;
  endDate?: string | null;
  xpPoints?: number | null;
  company?: string | null;
  institution?: string | null;
  title?: string | null;
  planets?: PlanetDto[];
}

export interface NavigationDto {
  profile: ProfileDto;
  galaxies: GalaxyDto[];
}

async function withFallback<T>(fetcher: () => Promise<T>, fallbackImporter: () => Promise<T>): Promise<T> {
  try {
    return await fetcher();
  } catch (error) {
    console.warn('API unavailable, using local sample data.', error);
    return fallbackImporter();
  }
}

async function requestJson<T>(path: string, lang: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Accept-Language': lang },
  });

  if (!response.ok) {
    throw new Error(`GET ${path} failed with ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function fetchNavigation(lang: string = 'es'): Promise<NavigationDto> {
  return withFallback(
    () => requestJson<NavigationDto>('/navigation', lang),
    async () => (await import('../data/sample-navigation.json')).default as NavigationDto,
  );
}

export async function fetchProjects(lang: string = 'es'): Promise<PlanetDto[]> {
  return withFallback(
    () => requestJson<PlanetDto[]>('/projects', lang),
    async () => {
      const nav = (await import('../data/sample-navigation.json')).default as NavigationDto;
      return nav.galaxies.flatMap((galaxy) =>
        (galaxy.planets ?? []).map((planet) => ({ ...planet, galaxyName: galaxy.name } as PlanetDto)),
      );
    },
  );
}

export async function fetchProfiles(lang: string = 'es'): Promise<ProfileDto[]> {
  return withFallback(
    () => requestJson<ProfileDto[]>('/profiles', lang),
    async () => {
      const nav = (await import('../data/sample-navigation.json')).default as NavigationDto;
      return [nav.profile];
    },
  );
}

export async function fetchExperiences(lang: string = 'es'): Promise<GalaxyDto[]> {
  return withFallback(
    () => requestJson<GalaxyDto[]>('/experiences', lang),
    async () => {
      const nav = (await import('../data/sample-navigation.json')).default as NavigationDto;
      return nav.galaxies.filter((galaxy) => galaxy.type === 'experience');
    },
  );
}

export async function fetchStudies(lang: string = 'es'): Promise<GalaxyDto[]> {
  return withFallback(
    () => requestJson<GalaxyDto[]>('/studies', lang),
    async () => {
      const nav = (await import('../data/sample-navigation.json')).default as NavigationDto;
      return nav.galaxies.filter((galaxy) => galaxy.type === 'study');
    },
  );
}
