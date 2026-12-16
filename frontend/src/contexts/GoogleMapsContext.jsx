// Stub — Google Maps has been replaced with Leaflet + OpenStreetMap.
// This file is kept so that any stale import of useGoogleMaps() does not
// crash the build; components have been migrated individually.
import { createContext, useContext } from 'react';

const Ctx = createContext({});
export function GoogleMapsProvider({ children }) { return children; }
export function useGoogleMaps() { return useContext(Ctx); }
