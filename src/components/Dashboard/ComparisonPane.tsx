import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { X, Loader, Trash2 } from 'lucide-react';
import { ArgoFloat, FloatTimeSeriesData } from '../../types/argo';
import { generateFloatTimeSeries } from '../../utils/mockData';

interface ComparisonPaneProps {
  comparisonList: ArgoFloat[];
  onRemove: (float: ArgoFloat) => void;
  onClear: () => void;
}

const colors = ['#f97316', '#8b5cf6', '#ec4899', '#14b8a6', '#6366f1', '#f59e0b'];

export const ComparisonPane: React.FC<ComparisonPaneProps> = ({ comparisonList, onRemove, onClear }) => {
  const [comparisonData, setComparisonData] = useState<{ [wmo: string]: FloatTimeSeriesData[] }>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (comparisonList.length === 0) {
        setComparisonData({});
        return;
      }
      setLoading(true);
      const data: { [wmo: string]: FloatTimeSeriesData[] } = {};
      for (const float of comparisonList) {
        data[float.wmo] = generateFloatTimeSeries(float.wmo);
      }
      await new Promise(res => setTimeout(res, 200));
      setComparisonData(data);
      setLoading(false);
    };

    fetchData();
  }, [comparisonList]);

  const mergedChartData = useMemo(() => {
    if (Object.keys(comparisonData).length === 0) return [];
    
    const allDates = [...new Set(Object.values(comparisonData).flat().map(d => d.date))];
    allDates.sort((a, b) => {
        const [monthA, yearA] = a.split(' ');
        const [monthB, yearB] = b.split(' ');
        const dateA = new Date(`${monthA} 1, ${yearA}`);
        const dateB = new Date(`${monthB} 1, ${yearB}`);
        return dateA.getTime() - dateB.getTime();
    });

    return allDates.map(date => {
      const entry: { [key: string]: any } = { date };
      comparisonList.forEach(float => {
        const floatDataPoint = comparisonData[float.wmo]?.find(d => d.date === date);
        entry[`${float.wmo}_temp`] = floatDataPoint?.temperature;
        entry[`${float.wmo}_salt`] = floatDataPoint?.salinity;
      });
      return entry;
    });
  }, [comparisonData, comparisonList]);

  const renderComparisonChart = (title: string, yAxisLabel: string, unit: string, dataKeySuffix: 'temp' | 'salt') => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="text-md font-semibold text-gray-800 mb-4">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={mergedChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9ca3af" />
            <YAxis
              tick={{ fontSize: 10 }}
              stroke="#9ca3af"
              label={{ value: yAxisLabel, angle: -90, position: 'insideLeft', offset: 10, fontSize: 12 }}
              unit={unit}
              domain={['dataMin - 0.5', 'dataMax + 0.5']}
            />
            <Tooltip
              contentStyle={{ fontSize: 12, padding: '4px 8px' }}
              labelStyle={{ fontWeight: 'bold' }}
              formatter={(value: number, name: string) => [`${value.toFixed(2)} ${unit}`, `Float ${name.split(' ')[0]}`]}
            />
            <Legend wrapperStyle={{fontSize: "12px"}} />
            {comparisonList.map((float, index) => (
              <Line
                key={float.wmo}
                type="monotone"
                dataKey={`${float.wmo}_${dataKeySuffix}`}
                name={`${float.wmo}`}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                dot={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return (
    <AnimatePresence>
      {comparisonList.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="mt-6"
        >
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Float Comparison</h2>
              <button
                onClick={onClear}
                className="flex items-center px-3 py-1 text-sm border border-gray-300 rounded-full hover:bg-gray-100"
              >
                <Trash2 className="w-3 h-3 mr-1" />
                Clear All
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-4 border-b border-gray-200 pb-4">
              {comparisonList.map((float, index) => (
                <div
                  key={float.id}
                  className="flex items-center bg-gray-100 rounded-full pl-3 pr-2 py-1 text-sm"
                >
                  <span
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: colors[index % colors.length] }}
                  ></span>
                  <span className="font-medium text-gray-700">Float {float.wmo}</span>
                  <button onClick={() => onRemove(float)} className="ml-2 p-0.5 rounded-full hover:bg-gray-300">
                    <X className="w-3 h-3 text-gray-600" />
                  </button>
                </div>
              ))}
            </div>

            {loading ? (
              <div className="h-72 flex items-center justify-center text-gray-500">
                <Loader className="w-6 h-6 animate-spin mr-2" />
                <span>Loading comparison data...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {renderComparisonChart('Temperature Comparison', 'Temp (°C)', '°C', 'temp')}
                {renderComparisonChart('Salinity Comparison', 'Salinity (PSU)', 'PSU', 'salt')}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
