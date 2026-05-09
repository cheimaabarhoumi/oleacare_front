import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PredictionService {
  private apiUrl = 'http://localhost:3000/api';

  constructor(private http: HttpClient) {}

  // Save prediction to MongoDB via backend
  createPrediction(terrainId: string, data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/predictions/${terrainId}`, data);
  }

  // Get all predictions for a terrain
  getPredictions(terrainId: string, page = 1, limit = 10): Observable<any> {
    return this.http.get(
      `${this.apiUrl}/predictions/${terrainId}?page=${page}&limit=${limit}`
    );
  }

  // Get latest prediction for a terrain
  getLatestPrediction(terrainId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/predictions/${terrainId}/latest`);
  }

  // Get prediction statistics for a terrain
  getPredictionStats(terrainId: string): Observable<any> {
    return this.http.get(`${this.apiUrl}/predictions/${terrainId}/statistics`);
  }

  // Get ALL predictions for the logged-in farmer (all terrains)
  getAllMyPredictions(): Observable<any> {
    return this.http.get(`${this.apiUrl}/predictions`);
  }

  // Keep old predict method for ML service call
  predict(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/predictions/generate`, data);
  }
}