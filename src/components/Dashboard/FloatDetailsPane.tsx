import React from 'react';
import { motion } from 'framer-motion';
import { X, PlusCircle, MinusCircle } from 'lucide-react';
import { ArgoFloat, ArgoProfile, FloatTimeSeriesData } from '../../types/argo';
import { FloatDetails } from './FloatDetails';
import { ProfileChart } from '../Charts/ProfileChart';
import { TSChart } from '../Charts/TSChart';
import { FloatTimeSeriesChart } from '../Charts/FloatTimeSeriesChart';

interface FloatDetailsPaneProps {
  float: ArgoFloat;
  profile: ArgoProfile | null;
  timeSeriesData: FloatTimeSeriesData[] | null;
  loadingProfile: boolean;
  onClose: () => void;
  onAddToComparison: (float: ArgoFloat) => void;
  onRemoveFromComparison: (float: ArgoFloat) => void;
  isCompared: boolean;
}

export const FloatDetailsPane: React.FC<FloatDetailsPaneProps> = ({
  float,
  profile,
  timeSeriesData,
  loadingProfile,
  onClose,
  onAddToComparison,
  onRemoveFromComparison,
  isCompared,
}) => {
  const handleCompareClick = () => {
    if (isCompared) {
      onRemoveFromComparison(float);
    } else {
      onAddToComparison(float);
    }
  };

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      className="bg-white rounded-lg shadow-sm border border-gray-200 h-full flex flex-col max-h-[calc(100vh-150px)]"
    >
      <div className="flex items-center justify-between p-4 border-b border-gray-200 flex-shrink-0">
        <h2 className="text-lg font-bold text-gray-900">Float {float.wmo}</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleCompareClick}
            className={`flex items-center px-3 py-1 text-sm rounded-full transition-colors ${
              isCompared
                ? 'text-red-600 border border-red-200 hover:bg-red-50'
                : 'text-primary-600 border border-primary-200 hover:bg-primary-50'
            }`}
          >
            {isCompared ? (
              <MinusCircle className="w-4 h-4 mr-1" />
            ) : (
              <PlusCircle className="w-4 h-4 mr-1" />
            )}
            {isCompared ? 'Remove' : 'Compare'}
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>
      </div>

      <div className="p-4 overflow-y-auto space-y-4">
        <FloatDetails float={float} />
        
        {timeSeriesData && (
          <FloatTimeSeriesChart data={timeSeriesData} />
        )}

        {loadingProfile && !profile && (
          <div className="bg-white rounded-lg p-6 text-center">
            <p className="text-gray-500 animate-pulse">Loading profile data...</p>
          </div>
        )}

        {profile && (
          <div className="space-y-4">
            <h3 className="text-md font-semibold text-gray-800 pt-2">
              Latest Profile Data
            </h3>
            <ProfileChart profile={profile} parameter="temperature" />
            <ProfileChart profile={profile} parameter="salinity" />
            {profile.oxygens && profile.oxygens.length > 0 && (
              <ProfileChart profile={profile} parameter="oxygen" />
            )}
            <TSChart profile={profile} />
          </div>
        )}

        {!loadingProfile && !profile && !timeSeriesData && (
           <div className="bg-white rounded-lg p-6 text-center">
            <p className="text-gray-500">No data available for this float.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};
