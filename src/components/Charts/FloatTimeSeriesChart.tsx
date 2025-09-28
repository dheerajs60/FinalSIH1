import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { FloatTimeSeriesData } from '../../types/argo';

interface FloatTimeSeriesChartProps {
  data: FloatTimeSeriesData[];
}

export const FloatTimeSeriesChart: React.FC<FloatTimeSeriesChartProps> = ({ data }) => {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="text-md font-semibold text-gray-800 mb-4">
        12-Month Historical Data
      </h3>
      
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9ca3af" />
            <YAxis 
              yAxisId="left" 
              orientation="left" 
              stroke="#ef4444"
              tick={{ fontSize: 10 }}
              domain={['dataMin - 1', 'dataMax + 1']}
              label={{ value: 'Temp (°C)', angle: -90, position: 'insideLeft', fill: '#ef4444', fontSize: 12 }}
            />
            <YAxis 
              yAxisId="right" 
              orientation="right" 
              stroke="#3b82f6"
              tick={{ fontSize: 10 }}
              domain={['dataMin - 0.2', 'dataMax + 0.2']}
              label={{ value: 'Salinity (PSU)', angle: 90, position: 'insideRight', fill: '#3b82f6', fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{ fontSize: 12, padding: '4px 8px' }}
              labelStyle={{ fontWeight: 'bold' }}
            />
            <Legend wrapperStyle={{fontSize: "12px"}} verticalAlign="top" height={36}/>
            <Line 
              yAxisId="left"
              type="monotone" 
              dataKey="temperature" 
              stroke="#ef4444"
              name="Temperature"
              strokeWidth={2} 
              dot={false}
            />
            <Line 
              yAxisId="right"
              type="monotone" 
              dataKey="salinity" 
              stroke="#3b82f6"
              name="Salinity"
              strokeWidth={2} 
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
