import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  Filter, 
  Download, 
  Calendar,
  MapPin,
  Thermometer,
  Droplets,
  Activity,
  CheckCircle,
  Globe
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, Legend } from 'recharts';
import { motion } from 'framer-motion';

// Simple hashing function to create a deterministic "random" seed
const hashCode = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
};

// A simple pseudo-random number generator
function createSeededRandom(seed: number) {
  return function() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

const generateAnalysisData = (region: string, timeRange: string, parameter: string) => {
  const seed = hashCode(region + timeRange + parameter);
  const random = createSeededRandom(seed);

  const baseValues = {
    temperature: { unit: '°C', surface: 25, deep: 4, avg: 14, range: 5, correlationParam: 'oxygen', correlationBase: 200, correlationFactor: -5 },
    salinity: { unit: 'PSU', surface: 34.5, deep: 34.8, avg: 34.7, range: 0.5, correlationParam: 'temperature', correlationBase: 15, correlationFactor: 0.1 },
    oxygen: { unit: 'μmol/kg', surface: 250, deep: 180, avg: 215, range: 40, correlationParam: 'temperature', correlationBase: 20, correlationFactor: -4 },
  };

  const paramConfig = baseValues[parameter as keyof typeof baseValues];

  const trendData = Array.from({ length: 12 }, (_, i) => {
    const month = new Date(2024, i).toLocaleString('default', { month: 'short' });
    return {
      month,
      surface: parseFloat((paramConfig.surface + (random() - 0.5) * paramConfig.range).toFixed(1)),
      deep: parseFloat((paramConfig.deep + (random() - 0.5) * (paramConfig.range / 2)).toFixed(1)),
      avg: parseFloat((paramConfig.avg + (random() - 0.5) * (paramConfig.range / 1.5)).toFixed(1)),
    };
  });

  const distributionData = [0, 100, 500, 1000, 2000].map(depth => ({
    depth,
    pacific: parseFloat((paramConfig.avg + (random() - 0.5) * paramConfig.range * 0.2).toFixed(2)),
    atlantic: parseFloat((paramConfig.avg + (random() - 0.5) * paramConfig.range * 0.3).toFixed(2)),
    indian: parseFloat((paramConfig.avg + (random() - 0.5) * paramConfig.range * 0.25).toFixed(2)),
  }));

  const regionalStats = [
    { region: 'N. Pacific', floats: Math.floor(400 + random() * 450) },
    { region: 'N. Atlantic', floats: Math.floor(300 + random() * 300) },
    { region: 'Indian Ocean', floats: Math.floor(250 + random() * 300) },
    { region: 'Southern Ocean', floats: Math.floor(200 + random() * 200) },
    { region: 'Mediterranean', floats: Math.floor(150 + random() * 150) },
  ];

  const correlationData = Array.from({ length: 20 }, () => {
    const xVal = paramConfig.correlationBase + (random() - 0.5) * 20;
    return {
      x: parseFloat(xVal.toFixed(1)),
      y: parseFloat((paramConfig.avg + (xVal - paramConfig.correlationBase) * paramConfig.correlationFactor + (random() - 0.5) * paramConfig.range).toFixed(1)),
    };
  });

  const summaryStats = {
    totalProfiles: Math.floor(10000 + random() * 40000),
    dataQuality: parseFloat((97 + random() * 2.5).toFixed(1)),
    coverageArea: parseFloat((85 + random() * 10).toFixed(1)),
    bgcSensors: Math.floor(1000 + random() * 500),
  };

  return { 
    trendData, 
    distributionData, 
    regionalStats, 
    correlationData, 
    summaryStats, 
    unit: paramConfig.unit,
    correlationParam: paramConfig.correlationParam
  };
};


export const AnalysisPage: React.FC = () => {
  const [selectedRegion, setSelectedRegion] = useState('global');
  const [selectedTimeRange, setSelectedTimeRange] = useState('1year');
  const [selectedParameter, setSelectedParameter] = useState('temperature');

  const analysisData = useMemo(() => 
    generateAnalysisData(selectedRegion, selectedTimeRange, selectedParameter),
    [selectedRegion, selectedTimeRange, selectedParameter]
  );

  const regions = [
    { value: 'global', label: 'Global Ocean' },
    { value: 'pacific', label: 'Pacific Ocean' },
    { value: 'atlantic', label: 'Atlantic Ocean' },
    { value: 'indian', label: 'Indian Ocean' },
    { value: 'southern', label: 'Southern Ocean' },
  ];

  const timeRanges = [
    { value: '3months', label: 'Last 3 Months' },
    { value: '6months', label: 'Last 6 Months' },
    { value: '1year', label: 'Last Year' },
    { value: '5years', label: 'Last 5 Years' },
  ];

  const parameters = [
    { value: 'temperature', label: 'Temperature', icon: Thermometer },
    { value: 'salinity', label: 'Salinity', icon: Droplets },
    { value: 'oxygen', label: 'Oxygen', icon: Activity },
  ];

  const handleExport = () => {
    const dataToExport = {
      analysisDate: new Date().toISOString(),
      filters: {
        region: selectedRegion,
        timeRange: selectedTimeRange,
        parameter: selectedParameter,
      },
      ...analysisData
    };

    const jsonString = JSON.stringify(dataToExport, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis_report_${selectedParameter}_${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const parameterDetails = parameters.find(p => p.value === selectedParameter);
  const correlationParamDetails = parameters.find(p => p.value === analysisData.correlationParam);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <TrendingUp className="h-8 w-8 text-primary-500 mr-3" />
            Ocean Data Analysis
          </h1>
          <p className="text-gray-600 mt-1">Deep insights into global ocean conditions and trends</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-2 mt-4 sm:mt-0">
          <button 
            onClick={handleExport}
            className="flex items-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Analysis
          </button>
          <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
            <Filter className="h-4 w-4 mr-2" />
            Advanced Filters
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
              <MapPin className="h-4 w-4 mr-1" />
              Region
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {regions.map(region => (
                <option key={region.value} value={region.value}>{region.label}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
              <Calendar className="h-4 w-4 mr-1" />
              Time Range
            </label>
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {timeRanges.map(range => (
                <option key={range.value} value={range.value}>{range.label}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Parameter</label>
            <div className="flex gap-2">
              {parameters.map(param => {
                const Icon = param.icon;
                return (
                  <button
                    key={param.value}
                    onClick={() => setSelectedParameter(param.value)}
                    className={`flex items-center px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedParameter === param.value
                        ? 'bg-primary-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <Icon className="h-4 w-4 mr-1" />
                    {param.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Main Analysis Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          key={`${selectedParameter}-trends`}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">{parameterDetails?.label} Trends</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analysisData.trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} unit={analysisData.unit} />
                <Tooltip formatter={(value: number) => `${value.toFixed(1)} ${analysisData.unit}`} />
                <Legend />
                <Line type="monotone" dataKey="surface" stroke="#ef4444" strokeWidth={2} name={`Surface (${analysisData.unit})`} />
                <Line type="monotone" dataKey="deep" stroke="#3b82f6" strokeWidth={2} name={`Deep (${analysisData.unit})`} />
                <Line type="monotone" dataKey="avg" stroke="#10b981" strokeWidth={2} name={`Average (${analysisData.unit})`} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          key={`${selectedParameter}-distribution`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">{parameterDetails?.label} by Ocean Basin</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analysisData.distributionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="depth" tick={{ fontSize: 12 }} unit="m" />
                <YAxis tick={{ fontSize: 12 }} unit={analysisData.unit} domain={['dataMin - 0.5', 'dataMax + 0.5']}/>
                <Tooltip formatter={(value: number) => `${value.toFixed(2)} ${analysisData.unit}`} />
                <Legend />
                <Area type="monotone" dataKey="pacific" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} name="Pacific" />
                <Area type="monotone" dataKey="atlantic" stackId="1" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} name="Atlantic" />
                <Area type="monotone" dataKey="indian" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.6} name="Indian" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          key={`${selectedParameter}-regional`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Regional Float Coverage</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysisData.regionalStats} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis dataKey="region" type="category" tick={{ fontSize: 12 }} width={80} />
                <Tooltip />
                <Bar dataKey="floats" fill="#3b82f6" name="Active Floats" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          key={`${selectedParameter}-correlation`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">{`${correlationParamDetails?.label} vs ${parameterDetails?.label}`}</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart data={analysisData.correlationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="x" name={correlationParamDetails?.label} unit={correlationParamDetails?.value === 'temperature' ? '°C' : ''} tick={{ fontSize: 12 }} />
                <YAxis dataKey="y" name={parameterDetails?.label} unit={analysisData.unit} tick={{ fontSize: 12 }} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter data={analysisData.correlationData} fill="rgb(37, 150, 190)" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Summary Cards */}
      <motion.div
        key={`${selectedParameter}-summary`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-4"
      >
        <div className="bg-gradient-to-br from-blue-50 to-primary-50 rounded-lg p-6 border border-primary-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-primary-600">Total Profiles</p>
              <p className="text-2xl font-bold text-primary-900">{analysisData.summaryStats.totalProfiles.toLocaleString()}</p>
            </div>
            <TrendingUp className="h-8 w-8 text-primary-500" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-6 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600">Data Quality</p>
              <p className="text-2xl font-bold text-green-900">{analysisData.summaryStats.dataQuality}%</p>
            </div>
            <CheckCircle className="h-8 w-8 text-green-500" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-lg p-6 border border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-600">Coverage Area</p>
              <p className="text-2xl font-bold text-orange-900">{analysisData.summaryStats.coverageArea}%</p>
            </div>
            <Globe className="h-8 w-8 text-orange-500" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-lg p-6 border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-600">BGC Sensors</p>
              <p className="text-2xl font-bold text-purple-900">{analysisData.summaryStats.bgcSensors.toLocaleString()}</p>
            </div>
            <Droplets className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </motion.div>
    </div>
  );
};
