import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { QuboProblem } from '../solvers';

interface SolutionMapProps {
  problem: QuboProblem;
  bestState: string;
}

export default function SolutionMap({ problem, bestState }: SolutionMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Center map on the San Francisco Bay Area by default
    const map = L.map(mapContainerRef.current, {
      center: [37.78, -122.35],
      zoom: 10,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    // Clean, high-contrast dark-mode styled base map (CartoDB Positron or similar)
    // Here we use CartoDB Dark Matter or Positron to look extremely premium.
    // Let's use Voyager or Positron which fits a highly professional light/dark balance.
    // "Voyager" or "Positron" gives a pristine, clean, and elegant canvas.
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(map);

    mapInstanceRef.current = map;
    layersGroupRef.current = L.layerGroup().addTo(map);

    // Zoom controls styling
    map.zoomControl.setPosition('bottomright');

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update markers and paths whenever the problem or bestState changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layersGroup = layersGroupRef.current;
    if (!map || !layersGroup) return;

    // Clear previous layers
    layersGroup.clearLayers();

    const decoded = problem.decode(bestState);
    const activeNodeIds = decoded.activeNodeIds;

    const coordinates: L.LatLngExpression[] = [];

    // Helper for creating custom HTML markers with Tailwind
    const createCustomIcon = (
      label: string,
      isActive: boolean,
      type: string,
      extraClass = ''
    ) => {
      const colorClass = isActive
        ? 'bg-emerald-500 border-white text-white shadow-lg shadow-emerald-500/50 ring-4 ring-emerald-500/20 animate-pulse'
        : 'bg-slate-300 border-slate-400 text-slate-600 shadow-sm';

      const ringPulse = isActive && type !== 'zone'
        ? '<span class="absolute -inset-1.5 rounded-full bg-emerald-500/30 animate-ping"></span>'
        : '';

      const typeLabel = type.toUpperCase();

      return L.divIcon({
        className: 'custom-leaflet-icon',
        html: `
          <div class="relative flex flex-col items-center">
            ${ringPulse}
            <div class="w-7 h-7 flex items-center justify-center rounded-full border-2 ${colorClass} font-bold text-[10px] transition-all duration-300 ${extraClass}">
              ${typeLabel[0]}
            </div>
            <div class="absolute top-8 whitespace-nowrap bg-slate-900/90 text-white font-medium text-[10px] px-2 py-0.5 rounded shadow-md border border-slate-700 pointer-events-none z-50">
              ${label}
            </div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
    };

    // 1. DATA-CENTER BATTERY SITING VISUALIZATION
    if (problem.id === 'datacenter') {
      problem.nodes.forEach((node, idx) => {
        if (!node.lat || !node.lng) return;
        const sIdx = idx * 2;
        const lIdx = idx * 2 + 1;
        const isSmall = bestState[sIdx] === '1';
        const isLarge = bestState[lIdx] === '1';
        const isActive = isSmall || isLarge;

        let batteryInfo = 'No Battery';
        let sizeMultiplier = '';
        if (isSmall) {
          batteryInfo = 'Small (10 MW)';
          sizeMultiplier = 'scale-110';
        }
        if (isLarge) {
          batteryInfo = 'Large (30 MW)';
          sizeMultiplier = 'scale-125 border-emerald-400 border-dashed';
        }

        const icon = createCustomIcon(
          `${node.label} (${batteryInfo})`,
          isActive,
          node.type,
          sizeMultiplier
        );

        const latLng: L.LatLngExpression = [node.lat, node.lng];
        L.marker(latLng, { icon }).addTo(layersGroup);
        coordinates.push(latLng);

        // Draw battery capacity zones
        if (isActive) {
          const radius = isLarge ? 8000 : 4000;
          L.circle(latLng, {
            radius,
            color: '#10b981',
            weight: 1.5,
            fillColor: '#10b981',
            fillOpacity: 0.1,
            dashArray: '4, 4',
          }).addTo(layersGroup);
        }
      });
    }

    // 2. DISASTER SHELTER ASSIGNMENT VISUALIZATION
    else if (problem.id === 'disaster') {
      const zonePositions: Record<string, L.LatLngExpression> = {};
      const shelterPositions: Record<string, L.LatLngExpression> = {};

      // Draw shelters first
      problem.nodes.forEach(node => {
        if (!node.lat || !node.lng) return;
        const latLng: L.LatLngExpression = [node.lat, node.lng];

        if (node.type === 'shelter') {
          shelterPositions[node.id] = latLng;
          const isActive = activeNodeIds.includes(node.id);
          const icon = createCustomIcon(node.label, isActive, node.type, 'scale-110');
          L.marker(latLng, { icon }).addTo(layersGroup);
          coordinates.push(latLng);
        } else {
          zonePositions[node.id] = latLng;
        }
      });

      // Draw zones and connect them
      const zonesInfo = [
        { id: 'marin', label: 'Marin Zone', sIdx: 0, sSF: 1 },
        { id: 'richmond', label: 'Richmond Zone', sIdx: 2, sSF: 3 },
        { id: 'sanmateo', label: 'San Mateo Zone', sIdx: 4, sSF: 5 },
      ];

      zonesInfo.forEach(z => {
        const zoneLatLng = zonePositions[z.id];
        if (!zoneLatLng) return;

        const toBerk = bestState[z.sIdx] === '1';
        const toSF = bestState[z.sSF] === '1';
        const isActive = toBerk || toSF;

        const assignedShelterId = toBerk ? 'berkeley_sh' : toSF ? 'sf_sh' : null;
        const shelterLatLng = assignedShelterId ? shelterPositions[assignedShelterId] : null;

        const icon = createCustomIcon(
          z.label + (assignedShelterId ? ` ➔ ${assignedShelterId === 'sf_sh' ? 'SF' : 'Berk'}` : ' (Unassigned)'),
          isActive,
          'zone'
        );
        L.marker(zoneLatLng, { icon }).addTo(layersGroup);
        coordinates.push(zoneLatLng);

        // Draw line to assigned shelter
        if (shelterLatLng) {
          L.polyline([zoneLatLng, shelterLatLng], {
            color: '#10b981',
            weight: 3,
            opacity: 0.8,
            dashArray: '6, 6',
            lineCap: 'round',
          }).addTo(layersGroup);
        }
      });
    }

    // 3. DRONE DEFENSE VISUALIZATION
    else if (problem.id === 'drone') {
      problem.nodes.forEach((node, idx) => {
        if (!node.lat || !node.lng) return;
        const isActive = bestState[idx] === '1';

        const icon = createCustomIcon(node.label, isActive, node.type);
        const latLng: L.LatLngExpression = [node.lat, node.lng];
        L.marker(latLng, { icon }).addTo(layersGroup);
        coordinates.push(latLng);

        // Draw sensor coverage circles
        if (isActive) {
          L.circle(latLng, {
            radius: 9000, // 9km coverage bubble
            color: '#10b981',
            weight: 2,
            fillColor: '#10b981',
            fillOpacity: 0.15,
          }).addTo(layersGroup);
        }
      });
    }

    // 5. PORT OF OAKLAND BERTH ALLOCATION VISUALIZATION
    else if (problem.id === 'berth') {
      const shipNodes = problem.nodes.filter(n => n.type === 'ship');
      const berthNodes = problem.nodes.filter(n => n.type === 'berth');

      const berthPositions: Record<string, L.LatLngExpression> = {};

      // Draw berths
      berthNodes.forEach(berth => {
        if (!berth.lat || !berth.lng) return;
        const latLng: L.LatLngExpression = [berth.lat, berth.lng];
        berthPositions[berth.id] = latLng;

        const isActive = activeNodeIds.includes(berth.id);
        const icon = createCustomIcon(berth.label, isActive, berth.type, 'scale-110 font-bold');
        L.marker(latLng, { icon }).addTo(layersGroup);
        coordinates.push(latLng);
      });

      // Draw ships and their assignment paths
      const shipsData = [
        { id: 'ship_a', label: 'Evergreen (Slot 1)', q57: 0, q68: 1, startOffset: [-0.02, -0.02] },
        { id: 'ship_b', label: 'Maersk (Slot 1)', q57: 2, q68: 3, startOffset: [0.02, -0.015] },
        { id: 'ship_c', label: 'Cosco (Slot 2)', q57: 4, q68: 5, startOffset: [-0.015, 0.025] },
        { id: 'ship_d', label: 'Hapag-Lloyd (Slot 2)', q57: 6, q68: 7, startOffset: [0.02, 0.02] },
      ];

      shipsData.forEach(s => {
        const to57 = bestState[s.q57] === '1';
        const to68 = bestState[s.q68] === '1';
        const isActive = to57 || to68;

        const assignedBerthId = to57 ? 'berth_57' : to68 ? 'berth_68' : null;
        const berthLatLng = assignedBerthId ? berthPositions[assignedBerthId] : null;

        // Position incoming ship in the Bay, with slightly offset coordinates to prevent overlap
        const anchorLatLng = berthPositions['berth_57'] || [37.795, -122.33];
        const shipLatLng: L.LatLngExpression = [
          (anchorLatLng as number[])[0] + s.startOffset[0],
          (anchorLatLng as number[])[1] + s.startOffset[1],
        ];

        const icon = createCustomIcon(
          s.label + (assignedBerthId ? ` ➔ ${assignedBerthId === 'berth_57' ? 'Berth 57' : 'Berth 68'}` : ' (Anchored)'),
          isActive,
          'ship'
        );
        L.marker(shipLatLng, { icon }).addTo(layersGroup);
        coordinates.push(shipLatLng);

        if (berthLatLng) {
          L.polyline([shipLatLng, berthLatLng], {
            color: '#10b981',
            weight: 2,
            opacity: 0.7,
            dashArray: '5, 5',
          }).addTo(layersGroup);
        }
      });
    }

    // Auto-fit bounds with small padding
    if (coordinates.length > 0) {
      const bounds = L.latLngBounds(coordinates);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 13 });
    }
  }, [problem, bestState]);

  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
      <div id="solution-map-container" ref={mapContainerRef} className="w-full h-full" style={{ minHeight: '340px' }} />
      <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-md text-white font-medium text-[10px] px-2.5 py-1.5 rounded-lg border border-slate-700 shadow-md z-999 pointer-events-none flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>OpenStreetMap Live Routing Map</span>
      </div>
    </div>
  );
}
