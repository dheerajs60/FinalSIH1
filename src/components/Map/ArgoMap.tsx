import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Plus, MinusCircle } from 'lucide-react';
import { ArgoFloat } from '../../types/argo';
import 'leaflet/dist/leaflet.css';

// Fix for default markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const comparisonColors = ['#f97316', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1', '#f59e0b'];

const createFloatIcon = (status: string, hasBGC: boolean, comparisonColor?: string) => {
  const defaultColor = status === 'active' ? (hasBGC ? '#10b981' : '#3b82f6') : '#ef4444';
  const color = comparisonColor || defaultColor;
  
  return L.divIcon({
    html: `<div style="background-color: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); transition: background-color 0.3s ease;"></div>`,
    className: 'custom-float-marker',
    iconSize: [12, 12],
    iconAnchor: [6, 6]
  });
};

interface ArgoMapProps {
  floats: ArgoFloat[];
  loading: boolean;
  comparisonList: ArgoFloat[];
  onFloatSelect: (float: ArgoFloat) => void;
  onAddToComparison: (float: ArgoFloat) => void;
  onRemoveFromComparison: (float: ArgoFloat) => void;
}

export const ArgoMap: React.FC<ArgoMapProps> = ({ floats, loading, comparisonList, onFloatSelect, onAddToComparison, onRemoveFromComparison }) => {
  // Filter out floats with invalid coordinates
  const validFloats = floats.filter(float => 
    typeof float.latitude === 'number' && 
    typeof float.longitude === 'number' &&
    !isNaN(float.latitude) && 
    !isNaN(float.longitude) &&
    float.latitude >= -90 && 
    float.latitude <= 90 &&
    float.longitude >= -180 && 
    float.longitude <= 180
  );

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden h-full">
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">ARGO Float Locations</h3>
        <p className="text-sm text-gray-500">{validFloats.length} floats displayed</p>
      </div>
      
      <div className="h-[600px] relative">
        {loading && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center z-10">
            <p className="text-gray-500 animate-pulse">Loading map data...</p>
          </div>
        )}
        <MapContainer
          center={[20, 50]}
          zoom={3}
          style={{ height: '100%', width: '100%' }}
          className="z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {validFloats.map((float) => {
            const comparisonIndex = comparisonList.findIndex(f => f.id === float.id);
            const isCompared = comparisonIndex !== -1;
            const comparisonColor = isCompared ? comparisonColors[comparisonIndex % comparisonColors.length] : undefined;

            return (
              <Marker
                key={float.id}
                position={[float.latitude, float.longitude]}
                icon={createFloatIcon(float.status, float.hasBGC, comparisonColor)}
                eventHandlers={{
                  click: () => onFloatSelect(float)
                }}
              >
                <Popup>
                  <div className="p-1 w-40">
                    <h4 className="font-semibold">Float {float.wmo}</h4>
                    <p className="text-sm text-gray-600">Status: {float.status}</p>
                    <p className="text-sm text-gray-600">
                      BGC: {float.hasBGC ? 'Yes' : 'No'}
                    </p>
                    <div className="mt-2 flex space-x-1">
                       <button
                          onClick={(e) => { e.stopPropagation(); onFloatSelect(float); }}
                          className="flex-1 text-xs px-2 py-1 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
                        >
                          Details
                        </button>
                        {isCompared ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); onRemoveFromComparison(float); }}
                            className="flex-1 text-xs px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 flex items-center justify-center"
                          >
                            <MinusCircle className="w-3 h-3 mr-1"/> Remove
                          </button>
                        ) : (
                          <button
                            onClick={(e) => { e.stopPropagation(); onAddToComparison(float); }}
                            className="flex-1 text-xs px-2 py-1 bg-primary-500 text-white rounded hover:bg-primary-600 flex items-center justify-center"
                          >
                            <Plus className="w-3 h-3 mr-1"/> Compare
                          </button>
                        )}
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};
