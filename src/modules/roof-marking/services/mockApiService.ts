/**
 * Mock API Service
 * Simulates backend API calls using static JSON files
 */

export interface CalibrationRequest {
  lineId: string;
  pixelLength: number;
  actualLength: number;
  actualUnit: string;
  startPoint: { x: number; y: number };
  endPoint: { x: number; y: number };
  id: string;
}

export interface CalibrationResponse {
  id: string;
  status: 'success' | 'error';
  message: string;
  scaleFactor: number;
  unit: string;
  confidence: number;
  timestamp: number;
  metadata: {
    processedAt: string;
    version: string;
    algorithm: string;
  };
}

export interface MeasurementsResponse {
  id: string;
  status: 'success' | 'error';
  message: string;
  lines: Array<{
    id: string;
    pixelLength: number;
    actualLength: number;
    unit: string;
    confidence: number;
  }>;
  totalArea: number;
  areaUnit: string;
  timestamp: number;
  metadata: {
    processedAt: string;
    version: string;
    algorithm: string;
  };
}

class MockApiService {
  private calibrationResponsePath = '/api/calibration-response.json';
  private measurementsResponsePath = '/api/measurements-response.json';

  async sendCalibration(calibration: CalibrationRequest): Promise<CalibrationResponse> {
    console.log('📤 Mock API: Sending calibration request', calibration);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    try {
      const response = await fetch(this.calibrationResponsePath);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json() as CalibrationResponse;
      console.log('✅ Mock API: Calibration response received', data);
      return data;
    } catch (error) {
      console.error('❌ Mock API: Calibration request failed', error);
      
      // Fallback response if file not found
      return {
        id: calibration.id,
        status: 'success',
        message: 'Calibration processed (mock)',
        scaleFactor: calibration.pixelLength / calibration.actualLength,
        unit: calibration.actualUnit,
        confidence: 0.9,
        timestamp: Date.now(),
        metadata: {
          processedAt: new Date().toISOString(),
          version: '1.0',
          algorithm: 'mock-calibration',
        },
      };
    }
  }

  async getMeasurements(lineIds: string[], scaleFactor: number): Promise<MeasurementsResponse> {
    console.log('📤 Mock API: Requesting measurements for lines', lineIds);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    try {
      const response = await fetch(this.measurementsResponsePath);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json() as MeasurementsResponse;
      console.log('✅ Mock API: Measurements response received', data);
      return data;
    } catch (error) {
      console.error('❌ Mock API: Measurements request failed', error);
      
      // Fallback response if file not found
      return {
        id: `meas-${Date.now()}`,
        status: 'success',
        message: 'Measurements calculated (mock)',
        lines: lineIds.map((id, i) => ({
          id,
          pixelLength: 100 + i * 50,
          actualLength: (100 + i * 50) / scaleFactor,
          unit: 'feet',
          confidence: 0.95,
        })),
        totalArea: 2400,
        areaUnit: 'square feet',
        timestamp: Date.now(),
        metadata: {
          processedAt: new Date().toISOString(),
          version: '1.0',
          algorithm: 'mock-measurements',
        },
      };
    }
  }
}

export const mockApiService = new MockApiService();
