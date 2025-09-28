import { baseFloatData } from './csvData';
import { FloatTimeSeriesData } from '../types/argo';

// This utility generates mock time-series data for float comparison.
// It uses the user-provided CSV data as a base and applies a deterministic,
// pseudo-random variation to each data point to create a unique series for each float.

// Simple hashing function to create a deterministic "random" seed from the WMO string
const hashCode = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
};

// A simple pseudo-random number generator (LCG).
// It's not cryptographically secure, but perfect for creating deterministic mock data.
function createSeededRandom(seed: number) {
  return function() {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280; // Returns a value between 0 and 1
  };
}

export const generateFloatTimeSeries = (
  floatWmo: string,
  points: number = 12
): FloatTimeSeriesData[] => {
  if (baseFloatData.length === 0) {
    return [];
  }

  const seed = hashCode(floatWmo);
  const random = createSeededRandom(seed); // Create a seeded random function unique to this float

  // Filter for 2019 data and take the last `points` number of records from it.
  const data2019 = baseFloatData.filter(d => d.date.includes('2019'));
  const dataSlice = data2019.slice(-points);


  const data: FloatTimeSeriesData[] = dataSlice.map(record => {
    // Generate a unique variation for EACH point in the series using the seeded generator
    const tempVariation = (random() - 0.5) * 2; // Varies between -1.0 and 1.0
    const saltVariation = (random() - 0.5) * 0.5; // Varies between -0.25 and 0.25

    const newTemperature = parseFloat((record.temperature + tempVariation).toFixed(2));
    const newSalinity = parseFloat((record.salinity + saltVariation).toFixed(2));
    
    return {
      date: record.date,
      temperature: newTemperature,
      salinity: newSalinity,
    };
  });

  return data;
};
