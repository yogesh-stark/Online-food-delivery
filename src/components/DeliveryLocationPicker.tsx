import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { LocateFixed, MapPin, Navigation, Search } from 'lucide-react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { TIRUVOTTIYUR_ORIGIN } from '../types/order';
import { calculateDeliveryFee } from '../utils/menuLogic';

export interface SelectedDeliveryLocation {
  lat: number;
  lng: number;
  address: string;
  distanceKm: number;
  roundedDistanceKm: number;
  durationMinutes: number;
  deliverable: boolean;
  feeInr: number;
  rejectionReason?: string;
}

interface DeliveryLocationPickerProps {
  subtotalInr: number;
  freeDeliveryThresholdInr: number;
  selectedLocation: SelectedDeliveryLocation | null;
  onLocationResolved: (location: SelectedDeliveryLocation) => void;
}

function RoutePolylineOverlay({
  destination,
  subtotalInr,
  freeDeliveryThresholdInr,
  onRouteComputed,
  onRouteError,
}: {
  destination: { lat: number; lng: number } | null;
  subtotalInr: number;
  freeDeliveryThresholdInr: number;
  onRouteComputed: (result: {
    distanceKm: number;
    durationMinutes: number;
    deliverable: boolean;
    feeInr: number;
    roundedDistanceKm: number;
    rejectionReason?: string;
  }) => void;
  onRouteError: (msg: string) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastKeyRef = useRef<string | null>(null);
  const onRouteComputedRef = useRef(onRouteComputed);
  const onRouteErrorRef = useRef(onRouteError);

  useEffect(() => {
    onRouteComputedRef.current = onRouteComputed;
    onRouteErrorRef.current = onRouteError;
  });

  const destKey = destination
    ? `${destination.lat.toFixed(6)},${destination.lng.toFixed(6)}`
    : '';

  useEffect(() => {
    if (!destKey || !destination) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastKeyRef.current = null;
      return;
    }

    if (!routesLib || !map) return;

    const reqKey = `${destKey}:${subtotalInr}:${freeDeliveryThresholdInr}`;
    if (lastKeyRef.current === reqKey) return;
    lastKeyRef.current = reqKey;

    let cancelled = false;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    const request: google.maps.routes.ComputeRoutesRequest = {
      origin: { lat: TIRUVOTTIYUR_ORIGIN.lat, lng: TIRUVOTTIYUR_ORIGIN.lng },
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    routesLib.Route.computeRoutes(request)
      .then(({ routes }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          onRouteErrorRef.current('Unable to find a driving road route to that pin.');
          return;
        }
        const primary = routes[0];
        const newPolylines = primary.createPolylines();
        newPolylines.forEach((p) => {
          p.setOptions({
            strokeColor: '#E85D04',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          p.setMap(map);
        });
        polylinesRef.current = newPolylines;
        if (primary.viewport) {
          map.fitBounds(primary.viewport);
        }

        const meters = primary.distanceMeters ?? 0;
        const distanceKm = Number((meters / 1000).toFixed(2));
        const durationMinutes = Math.max(
          1,
          Math.round((primary.durationMillis ?? 0) / 60000)
        );
        const slab = calculateDeliveryFee(
          distanceKm,
          subtotalInr >= freeDeliveryThresholdInr ? subtotalInr : Math.min(subtotalInr, 499)
        );
        onRouteComputedRef.current({
          distanceKm,
          durationMinutes,
          deliverable: slab.deliverable,
          feeInr:
            subtotalInr >= freeDeliveryThresholdInr && slab.deliverable
              ? 0
              : slab.feeInr,
          roundedDistanceKm: slab.roundedKm,
          rejectionReason: slab.reason,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('429') ||
          msg.includes('OVER_QUERY_LIMIT')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteErrorRef.current('Unable to compute driving distance right now.');
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, destKey, subtotalInr, freeDeliveryThresholdInr]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

export function DeliveryLocationPicker({
  subtotalInr,
  freeDeliveryThresholdInr,
  selectedLocation,
  onLocationResolved,
}: DeliveryLocationPickerProps) {
  const placesLib = useMapsLibrary('places');
  const [searchText, setSearchText] = useState('');
  const [pinCoords, setPinCoords] = useState<{ lat: number; lng: number } | null>(
    selectedLocation
      ? { lat: selectedLocation.lat, lng: selectedLocation.lng }
      : null
  );
  const [resolvedAddress, setResolvedAddress] = useState(
    selectedLocation?.address || ''
  );
  const [geoLoading, setGeoLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const { suggestions, error: acError, retry, resetSession } =
    useAutocompleteSuggestions(searchText);

  const reverseLookupAddress = async (lat: number, lng: number) => {
    try {
      const res = await fetch('/api/geocode/reverse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      });
      if (res.status === 429) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        return `Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)}`;
      }
      if (res.ok) {
        const data = (await res.json()) as { formattedAddress?: string };
        if (data.formattedAddress) {
          return data.formattedAddress;
        }
      }
    } catch {
      // Fallback to coordinate label if geocode proxy unavailable
    }
    return `Pin in Tiruvottiyur (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
  };

  const handleSelectPrediction = async (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    setRouteError(null);
    const place = suggestion.placePrediction.toPlace();
    try {
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      if (place.location) {
        const lat = place.location.lat();
        const lng = place.location.lng();
        const addr =
          place.formattedAddress ||
          String(place.displayName || '') ||
          suggestion.placePrediction.text.text;
        setResolvedAddress(addr);
        setPinCoords({ lat, lng });
        setSearchText('');
        resetSession();
      }
    } catch {
      setRouteError('Unable to load details for that selected place.');
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setRouteError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setRouteError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const addr = await reverseLookupAddress(lat, lng);
        setResolvedAddress(addr);
        setPinCoords({ lat, lng });
        setGeoLoading(false);
      },
      () => {
        setRouteError(
          'Location permission denied. Search your street above or click directly on the map.'
        );
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleMapClick = async (ev: { detail: { latLng: google.maps.LatLngLiteral | null } }) => {
    const pt = ev.detail.latLng;
    if (!pt) return;
    setRouteError(null);
    setPinCoords({ lat: pt.lat, lng: pt.lng });
    const addr = await reverseLookupAddress(pt.lat, pt.lng);
    setResolvedAddress(addr);
  };

  return (
    <div className="space-y-3">
      {/* Address Search & Current Location */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#0B192C]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search delivery street or landmark in Tiruvottiyur"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search street, Theradi, Kaladipet, Wimco Nagar..."
            className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 bg-white text-sm text-[#0B192C] focus:outline-none focus:border-[#E85D04]"
          />
          {suggestions.length > 0 && (
            <ul
              role="listbox"
              aria-label="Suggested delivery locations"
              className="absolute left-0 right-0 top-full mt-1 z-30 bg-white rounded-xl border border-[#0B192C]/15 shadow-xl max-h-56 overflow-y-auto divide-y divide-[#0B192C]/8"
            >
              {suggestions.map((suggestion) => {
                const pred = suggestion.placePrediction;
                if (!pred) return null;
                return (
                  <li key={pred.placeId || pred.text.text}>
                    <button
                      type="button"
                      onClick={() => void handleSelectPrediction(suggestion)}
                      className="w-full text-left px-3.5 py-2.5 text-xs text-[#0B192C] hover:bg-[#FAF8F5] flex items-start gap-2 cursor-pointer"
                    >
                      <MapPin
                        className="w-3.5 h-3.5 text-[#E85D04] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{pred.text.text}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={geoLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B192C] text-white text-xs font-semibold hover:bg-[#13294B] transition-colors shrink-0 cursor-pointer disabled:opacity-60"
        >
          <LocateFixed className="w-4 h-4 text-[#FFB703]" aria-hidden="true" />
          <span>{geoLoading ? 'Locating...' : 'Use Current Location'}</span>
        </button>
      </div>

      {acError && (
        <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center justify-between">
          <span>Address autocomplete unavailable. Click the map to drop a pin.</span>
          <button
            type="button"
            onClick={retry}
            className="font-semibold underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Interactive Google Map */}
      <div className="h-[290px] w-full rounded-2xl overflow-hidden border border-[#0B192C]/15 relative bg-[#FAF8F5]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={{
            lat: TIRUVOTTIYUR_ORIGIN.lat,
            lng: TIRUVOTTIYUR_ORIGIN.lng,
          }}
          defaultZoom={13}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={(e) => void handleMapClick(e)}
          className="w-full h-full"
        >
          <AdvancedMarker
            position={{
              lat: TIRUVOTTIYUR_ORIGIN.lat,
              lng: TIRUVOTTIYUR_ORIGIN.lng,
            }}
            title="Nanban Atho Kadai (Kitchen Origin)"
          >
            <Pin
              background="#0B192C"
              borderColor="#FFB703"
              glyphColor="#FFB703"
            />
          </AdvancedMarker>

          {pinCoords && (
            <AdvancedMarker
              position={pinCoords}
              title="Your Delivery Pin"
              draggable
              onDragEnd={(e) => {
                if (e.latLng) {
                  const lat = e.latLng.lat();
                  const lng = e.latLng.lng();
                  setPinCoords({ lat, lng });
                  void reverseLookupAddress(lat, lng).then(setResolvedAddress);
                }
              }}
            >
              <Pin
                background="#E85D04"
                borderColor="#FFFFFF"
                glyphColor="#FFFFFF"
              />
            </AdvancedMarker>
          )}

          <RoutePolylineOverlay
            destination={pinCoords}
            subtotalInr={subtotalInr}
            freeDeliveryThresholdInr={freeDeliveryThresholdInr}
            onRouteComputed={(res) => {
              setRouteError(null);
              if (pinCoords) {
                onLocationResolved({
                  lat: pinCoords.lat,
                  lng: pinCoords.lng,
                  address: resolvedAddress,
                  ...res,
                });
              }
            }}
            onRouteError={(msg) => setRouteError(msg)}
          />
        </GoogleMap>
      </div>

      <p className="text-xs text-[#0B192C]/65 flex items-center gap-1.5">
        <Navigation className="w-3.5 h-3.5 text-[#E85D04]" aria-hidden="true" />
        <span>
          Tap anywhere on the map or drag the orange pin to adjust your exact
          delivery doorstep.
        </span>
      </p>

      {routeError && (
        <div
          role="alert"
          className="text-xs font-medium text-red-900 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
        >
          {routeError}
        </div>
      )}
    </div>
  );
}
