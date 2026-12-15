import { useEffect, useRef } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { TIRUVOTTIYUR_ORIGIN, type RiderTrackingRecord } from '../types/order';

interface OrderTrackingMapProps {
  deliveryLat: number;
  deliveryLng: number;
  riderTracking: RiderTrackingRecord | null;
}

function TrackingRouteOverlay({
  destinationLat,
  destinationLng,
}: {
  destinationLat: number;
  destinationLng: number;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastKeyRef = useRef<string | null>(null);

  const key = `${destinationLat.toFixed(6)},${destinationLng.toFixed(6)}`;

  useEffect(() => {
    if (!map || !routesLib) return;
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;

    let cancelled = false;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    routesLib.Route.computeRoutes({
      origin: { lat: TIRUVOTTIYUR_ORIGIN.lat, lng: TIRUVOTTIYUR_ORIGIN.lng },
      destination: { lat: destinationLat, lng: destinationLng },
      travelMode: 'DRIVING',
      fields: ['path', 'viewport'],
    })
      .then(({ routes }) => {
        if (cancelled || !routes?.length) return;
        const primary = routes[0];
        const lines = primary.createPolylines();
        lines.forEach((line) => {
          line.setOptions({
            strokeColor: '#0B192C',
            strokeWeight: 5,
            strokeOpacity: 0.85,
          });
          line.setMap(map);
        });
        polylinesRef.current = lines;
        if (primary.viewport) {
          map.fitBounds(primary.viewport);
        }
      })
      .catch(() => {
        // Map pins remain rendered even if route polyline fails
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, key, destinationLat, destinationLng]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

export function OrderTrackingMap({
  deliveryLat,
  deliveryLng,
  riderTracking,
}: OrderTrackingMapProps) {
  return (
    <div className="h-[300px] w-full rounded-2xl overflow-hidden border border-[#0B192C]/15 bg-[#FAF8F5]">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: deliveryLat, lng: deliveryLng }}
        defaultZoom={14}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        <AdvancedMarker
          position={{
            lat: TIRUVOTTIYUR_ORIGIN.lat,
            lng: TIRUVOTTIYUR_ORIGIN.lng,
          }}
          title="Nanban Atho Kadai"
        >
          <Pin
            background="#0B192C"
            borderColor="#FFB703"
            glyphColor="#FFB703"
          />
        </AdvancedMarker>

        <AdvancedMarker
          position={{ lat: deliveryLat, lng: deliveryLng }}
          title="Delivery Address"
        >
          <Pin
            background="#E85D04"
            borderColor="#FFFFFF"
            glyphColor="#FFFFFF"
          />
        </AdvancedMarker>

        {riderTracking && (
          <AdvancedMarker
            position={{ lat: riderTracking.lat, lng: riderTracking.lng }}
            title={`Delivery Partner: ${riderTracking.driverName}`}
          >
            <Pin
              background="#059669"
              borderColor="#FFFFFF"
              glyphColor="#FFFFFF"
            />
          </AdvancedMarker>
        )}

        <TrackingRouteOverlay
          destinationLat={deliveryLat}
          destinationLng={deliveryLng}
        />
      </GoogleMap>
    </div>
  );
}
