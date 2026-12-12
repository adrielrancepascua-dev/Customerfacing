import { useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

/**
 * Delivery pin picker. Customers tap/drag to drop a pin; staff later open the
 * exact spot in Google Maps from the back office.
 *  - With VITE_GOOGLE_MAPS_API_KEY set → Google Maps.
 *  - Otherwise → OpenStreetMap via Leaflet (free, no key).
 */
export interface LatLng {
  lat: number;
  lng: number;
}

interface MapPickerProps {
  value: LatLng | null;
  center: LatLng;
  onChange: (value: LatLng) => void;
  invalid?: boolean;
}

const GOOGLE_KEY = String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();

const PIN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="48" viewBox="0 0 36 48"><path d="M18 47C18 47 34 29.5 34 18A16 16 0 0 0 2 18c0 11.5 16 29 16 29z" fill="#8d1a21" stroke="#fbf6ee" stroke-width="2"/><circle cx="18" cy="18" r="6" fill="#fbf6ee"/></svg>`;

export function googleMapsLink(point: LatLng): string {
  return `https://www.google.com/maps/search/?api=1&query=${point.lat.toFixed(6)},${point.lng.toFixed(6)}`;
}

type Engine = {
  setPin: (point: LatLng) => void;
  pan: (point: LatLng, zoom?: number) => void;
  destroy: () => void;
};

async function createLeaflet(node: HTMLDivElement, center: LatLng, initial: LatLng | null, onPick: (p: LatLng) => void): Promise<Engine> {
  const L = await import('leaflet');
  const map = L.map(node, { zoomControl: true, attributionControl: true, scrollWheelZoom: false }).setView(
    [initial?.lat ?? center.lat, initial?.lng ?? center.lng],
    initial ? 16 : 13,
  );
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map);
  const icon = L.divIcon({ html: PIN_SVG, className: '', iconSize: [36, 48], iconAnchor: [18, 46] });
  let marker: import('leaflet').Marker | null = null;

  const setPin = (point: LatLng) => {
    if (!marker) {
      marker = L.marker([point.lat, point.lng], { icon, draggable: true, autoPan: true }).addTo(map);
      marker.on('dragend', () => {
        const pos = marker!.getLatLng();
        onPick({ lat: pos.lat, lng: pos.lng });
      });
    } else {
      marker.setLatLng([point.lat, point.lng]);
    }
  };
  if (initial) setPin(initial);
  map.on('click', (event: import('leaflet').LeafletMouseEvent) => {
    const point = { lat: event.latlng.lat, lng: event.latlng.lng };
    setPin(point);
    onPick(point);
  });
  setTimeout(() => map.invalidateSize(), 150);
  return {
    setPin,
    pan: (point, zoom) => map.setView([point.lat, point.lng], zoom ?? map.getZoom()),
    destroy: () => map.remove(),
  };
}

type GoogleLike = {
  maps: {
    Map: new (node: HTMLElement, options: Record<string, unknown>) => {
      addListener: (event: string, cb: (e: { latLng: { lat: () => number; lng: () => number } }) => void) => void;
      panTo: (p: LatLng) => void;
      setZoom: (z: number) => void;
    };
    Marker: new (options: Record<string, unknown>) => {
      setPosition: (p: LatLng) => void;
      getPosition: () => { lat: () => number; lng: () => number };
      addListener: (event: string, cb: () => void) => void;
      setMap: (map: unknown) => void;
    };
  };
};

let googleLoader: Promise<GoogleLike> | null = null;
function loadGoogle(): Promise<GoogleLike> {
  const existing = (window as unknown as { google?: GoogleLike }).google;
  if (existing?.maps) return Promise.resolve(existing);
  googleLoader ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_KEY)}`;
    script.async = true;
    script.onload = () => resolve((window as unknown as { google: GoogleLike }).google);
    script.onerror = () => reject(new Error('Google Maps failed to load'));
    document.head.appendChild(script);
  });
  return googleLoader;
}

async function createGoogle(node: HTMLDivElement, center: LatLng, initial: LatLng | null, onPick: (p: LatLng) => void): Promise<Engine> {
  const google = await loadGoogle();
  const map = new google.maps.Map(node, {
    center: initial ?? center,
    zoom: initial ? 16 : 13,
    disableDefaultUI: true,
    zoomControl: true,
    gestureHandling: 'greedy',
    clickableIcons: false,
  });
  let marker: InstanceType<GoogleLike['maps']['Marker']> | null = null;
  const setPin = (point: LatLng) => {
    if (!marker) {
      marker = new google.maps.Marker({
        position: point,
        map,
        draggable: true,
        icon: { url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(PIN_SVG)}` },
      });
      marker.addListener('dragend', () => {
        const pos = marker!.getPosition();
        onPick({ lat: pos.lat(), lng: pos.lng() });
      });
    } else {
      marker.setPosition(point);
    }
  };
  if (initial) setPin(initial);
  map.addListener('click', (event) => {
    const point = { lat: event.latLng.lat(), lng: event.latLng.lng() };
    setPin(point);
    onPick(point);
  });
  return {
    setPin,
    pan: (point, zoom) => {
      map.panTo(point);
      if (zoom) map.setZoom(zoom);
    },
    destroy: () => marker?.setMap(null),
  };
}

export default function MapPicker({ value, center, onChange, invalid }: MapPickerProps) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const onChangeRef = useRef(onChange);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [failed, setFailed] = useState(false);
  onChangeRef.current = onChange;

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    let cancelled = false;
    const create = GOOGLE_KEY ? createGoogle : createLeaflet;
    create(node, center, value, (point) => onChangeRef.current(point))
      .then((engine) => {
        if (cancelled) engine.destroy();
        else engineRef.current = engine;
      })
      .catch(() => setFailed(true));
    return () => {
      cancelled = true;
      engineRef.current?.destroy();
      engineRef.current = null;
    };
    // The map is created once per branch centre; pin changes are pushed imperatively.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.lat, center.lng]);

  function locate() {
    if (!navigator.geolocation) {
      setGeoError('Your browser cannot share its location. Tap the map instead.');
      return;
    }
    setLocating(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        engineRef.current?.setPin(point);
        engineRef.current?.pan(point, 17);
        onChange(point);
        setLocating(false);
      },
      () => {
        setGeoError('We could not get your location. Tap the map to drop the pin instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  return (
    <div>
      <div className={`relative overflow-hidden border ${invalid ? 'border-danger' : 'border-line'}`}>
        <div ref={nodeRef} className="h-[300px] w-full bg-paper sm:h-[360px]" role="application" aria-label="Map — tap to drop the delivery pin" />
        {failed ? (
          <div className="absolute inset-0 flex items-center justify-center bg-paper p-6 text-center text-[14px] text-muted">
            The map could not load. Please type the full address and landmark below — our staff will call to confirm.
          </div>
        ) : null}
        {!value && !failed ? (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
            <span className="flex items-center gap-1.5 bg-maroon px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-cream shadow-lg">
              <MapPin className="h-3.5 w-3.5" /> Tap the map to drop a pin
            </span>
          </div>
        ) : null}
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="absolute bottom-3 right-3 z-[500] flex items-center gap-2 bg-white px-3.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.16em] text-maroon shadow-[0_6px_20px_-6px_rgba(0,0,0,0.35)] disabled:opacity-60"
        >
          <LocateFixed className="h-4 w-4" strokeWidth={1.8} />
          {locating ? 'Locating…' : 'Use my location'}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
        {value ? (
          <span className="text-success">
            Pin dropped · {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          </span>
        ) : (
          <span className="text-muted">Drag the pin to adjust it.</span>
        )}
        {value ? (
          <a href={googleMapsLink(value)} target="_blank" rel="noreferrer" className="font-bold uppercase tracking-[0.14em] text-maroon underline-offset-4 hover:underline">
            Check in Google Maps
          </a>
        ) : null}
      </div>
      {geoError ? <p className="mt-1 text-[12px] text-warning">{geoError}</p> : null}
    </div>
  );
}
