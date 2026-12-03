import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  LineStation,
  RiderType,
  RoutePreference,
  RouteResult,
  Station,
  StationAlias,
  SupportedLanguage,
} from '@metrovoice/shared';

export interface SavedPlace {
  id: string;
  label: string;
  stationId: string;
  stationName: string;
}

export interface RecentSearch {
  originId: string;
  destId: string;
  originName: string;
  destName: string;
  timestamp: number;
}

interface AppState {
  language: SupportedLanguage;
  riderType: RiderType;
  preference: RoutePreference;
  voiceSpeed: number;
  ttsMuted: boolean;
  themeMode: 'night' | 'day';
  autoFillFromVoice: boolean;
  dpdpAccepted: boolean;
  userEmail: string | null;
  userName: string | null;
  userPhone: string | null;
  isGuest: boolean;
  _hasHydrated: boolean;
  originId: string;
  destId: string;
  lastRoute: RouteResult | null;
  savedPlaces: SavedPlace[];
  recentSearches: RecentSearch[];
  customStations: Station[];
  customLineStations: LineStation[];
  customAliases: StationAlias[];
  setLanguage: (lang: SupportedLanguage) => void;
  setRiderType: (rider: RiderType) => void;
  setPreference: (pref: RoutePreference) => void;
  setVoiceSpeed: (speed: number) => void;
  toggleTtsMuted: () => void;
  toggleThemeMode: () => void;
  setAutoFillFromVoice: (enabled: boolean) => void;
  acceptDpdp: () => void;
  setAuthUser: (email: string | null, isGuest?: boolean, name?: string | null, phone?: string | null) => void;
  setOriginId: (id: string) => void;
  setDestId: (id: string) => void;
  setLastRoute: (route: RouteResult | null) => void;
  setHasHydrated: (state: boolean) => void;
  upsertSavedPlace: (place: SavedPlace) => void;
  addRecentSearch: (search: Omit<RecentSearch, 'timestamp'>) => void;
  addCustomStation: (station: Station, lineStation: LineStation, aliases: StationAlias[]) => void;
  addCustomAlias: (alias: StationAlias) => void;
  removeCustomStation: (stationId: string) => void;
  clearLocalData: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      language: 'en',
      riderType: 'regular',
      preference: 'fastest',
      voiceSpeed: 1.0,
      ttsMuted: false,
      themeMode: 'night',
      autoFillFromVoice: true,
      dpdpAccepted: false,
      userEmail: null,
      userName: null,
      userPhone: null,
      isGuest: false,
      _hasHydrated: false,
      originId: 'stn-vanaz',
      destId: 'stn-swargate',
      lastRoute: null,
      savedPlaces: [
        { id: 'home', label: 'Home', stationId: 'stn-vanaz', stationName: 'Vanaz' },
        { id: 'work', label: 'Work', stationId: 'stn-hinjawadi-p1', stationName: 'Hinjawadi Phase I (Pallod)' },
      ],
      recentSearches: [],
      customStations: [],
      customLineStations: [],
      customAliases: [],
      setLanguage: (language) => set({ language }),
      setRiderType: (riderType) => set({ riderType }),
      setPreference: (preference) => set({ preference }),
      setVoiceSpeed: (voiceSpeed) => set({ voiceSpeed: Math.min(1.8, Math.max(0.6, voiceSpeed)) }),
      toggleTtsMuted: () => set((s) => ({ ttsMuted: !s.ttsMuted })),
      toggleThemeMode: () => set((s) => ({ themeMode: s.themeMode === 'night' ? 'day' : 'night' })),
      setAutoFillFromVoice: (autoFillFromVoice) => set({ autoFillFromVoice }),
      acceptDpdp: () => set({ dpdpAccepted: true }),
      setAuthUser: (userEmail, isGuest = false, userName = null, userPhone = null) =>
        set({
          userEmail,
          isGuest,
          userName: userName ?? (userEmail ? userEmail.split('@')[0] : null),
          userPhone,
        }),
      setOriginId: (originId) => set({ originId }),
      setDestId: (destId) => set({ destId }),
      setLastRoute: (lastRoute) => set({ lastRoute }),
      setHasHydrated: (_hasHydrated) => set({ _hasHydrated }),
      upsertSavedPlace: (place) =>
        set((s) => ({
          savedPlaces: [...s.savedPlaces.filter((p) => p.id !== place.id), place],
        })),
      addRecentSearch: (search) =>
        set((s) => ({
          recentSearches: [
            { ...search, timestamp: Date.now() },
            ...s.recentSearches.filter((r) => !(r.originId === search.originId && r.destId === search.destId)),
          ].slice(0, 5),
        })),
      addCustomStation: (station, lineStation, aliases) =>
        set((s) => ({
          customStations: [...s.customStations.filter((x) => x.id !== station.id), station],
          customLineStations: [...s.customLineStations.filter((x) => x.station_id !== station.id), lineStation],
          customAliases: [...s.customAliases.filter((x) => x.station_id !== station.id), ...aliases],
        })),
      addCustomAlias: (alias) =>
        set((s) => ({
          customAliases: [...s.customAliases, alias],
        })),
      removeCustomStation: (stationId) =>
        set((s) => ({
          customStations: s.customStations.filter((x) => x.id !== stationId),
          customLineStations: s.customLineStations.filter((x) => x.station_id !== stationId),
          customAliases: s.customAliases.filter((x) => x.station_id !== stationId),
        })),
      clearLocalData: () =>
        set({
          dpdpAccepted: false,
          recentSearches: [],
          savedPlaces: [],
          customStations: [],
          customLineStations: [],
          customAliases: [],
        }),
    }),
    {
      name: 'metrovoice-pune-store',
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
