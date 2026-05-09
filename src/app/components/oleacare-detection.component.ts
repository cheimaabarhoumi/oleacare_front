/**
 * OleaCare Detection Component
 * Example component for using ML API in frontend
 */

import { Component, OnInit } from '@angular/core';
import { OleaCareMLService, SensorData } from '@app/services/oleacare-ml.service';

@Component({
  selector: 'app-oleacare-detection',
  templateUrl: './oleacare-detection.component.html',
  styleUrls: ['./oleacare-detection.component.scss']
})
export class OleaCareDetectionComponent implements OnInit {
  
  // File upload
  selectedFile: File | null = null;
  previewUrl: string | null = null;

  // Loading state
  loading = false;
  apiConnected = false;

  // Results
  detectionResult: any = null;
  predictionResult: any = null;
  summary: any = null;
  uiMessage = '';
  uiMessageType: 'success' | 'error' = 'success';

  // Sensor data form
  sensorData: SensorData = {
    temperature: 24.5,
    humidity: 65.0,
    soil_moisture: 45.0,
    light: 800,
    terrain_hectares: 1.5,
    nitrogen_N: 40,
    phosphorus_P: 20,
    potassium_K: 30,
    pH: 7,
    pressure_hpa: 1013,
    season: 'summer'
  };

  // Color mapping
  qualityColors = {
    good: '#27AE60',
    medium: '#F39C12',
    bad: '#E67E22',
    damaged: '#E74C3C'
  };

  constructor(private mlService: OleaCareMLService) {}

  ngOnInit(): void {
    this.checkApiHealth();
  }

  /**
   * Check if API is running
   */
  checkApiHealth(): void {
    this.mlService.health().subscribe(
      () => {
        this.apiConnected = true;
        this.setMessage('Service ML disponible.', 'success');
      },
      () => {
        this.apiConnected = false;
        this.setMessage('Service ML indisponible. Vérifiez le service Python.', 'error');
      }
    );
  }

  /**
   * Handle file selection
   */
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      
      // Create preview
      const reader = new FileReader();
      reader.onload = () => {
        this.previewUrl = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  /**
   * Predict from sensors only
   */
  predictSensors(): void {
    if (!this.apiConnected) {
      this.setMessage('API ML non connectée.', 'error');
      return;
    }

    this.loading = true;
    this.uiMessage = '';
    this.mlService.predictSensors(this.sensorData).subscribe(
      (response) => {
        this.predictionResult = response.result || null;
        this.loading = false;
        this.setMessage('Prédiction capteurs terminée.', 'success');
      },
      (error) => {
        this.loading = false;
        this.setMessage(`Échec prédiction: ${error?.message || 'Erreur inconnue'}`, 'error');
      }
    );
  }

  /**
   * Detect olives in image
   */
  detectImage(): void {
    if (!this.selectedFile) {
      this.setMessage('Veuillez sélectionner une image.', 'error');
      return;
    }

    if (!this.apiConnected) {
      this.setMessage('API ML non connectée.', 'error');
      return;
    }

    this.loading = true;
    this.uiMessage = '';
    this.mlService.detectImage(this.selectedFile).subscribe(
      (response) => {
        this.detectionResult = response.result;
        this.summary = this.mlService.getDetectionSummary(
          this.detectionResult
        );
        this.loading = false;
        this.setMessage('Détection image terminée.', 'success');
      },
      (error) => {
        this.loading = false;
        this.setMessage(`Échec détection: ${error?.message || 'Erreur inconnue'}`, 'error');
      }
    );
  }

  /**
   * Full pipeline: detect + predict
   */
  predictAndDetect(): void {
    if (!this.selectedFile) {
      this.setMessage('Veuillez sélectionner une image.', 'error');
      return;
    }

    if (!this.apiConnected) {
      this.setMessage('API ML non connectée.', 'error');
      return;
    }

    this.loading = true;
    this.uiMessage = '';
    this.mlService.predictAndDetect(this.selectedFile, this.sensorData).subscribe(
      (response) => {
        const result = response.result;
        this.detectionResult = result.detection;
        this.predictionResult = result.prediction;
        this.summary = this.mlService.getDetectionSummary(
          this.detectionResult
        );
        this.loading = false;
        this.setMessage('Analyse complète terminée.', 'success');
      },
      (error) => {
        this.loading = false;
        this.setMessage(`Échec analyse: ${error?.message || 'Erreur inconnue'}`, 'error');
      }
    );
  }

  private setMessage(message: string, type: 'success' | 'error'): void {
    this.uiMessage = message;
    this.uiMessageType = type;
  }

  /**
   * Download detection image
   */
  downloadDetectionImage(): void {
    if (this.detectionResult?.output_image_url) {
      const link = document.createElement('a');
      link.href = this.detectionResult.output_image_url;
      link.download = 'detection_result.jpg';
      link.click();
    }
  }

  /**
   * Get quality percentage bar width
   */
  getProgressBarWidth(value: number): string {
    return `${Math.min(value, 100)}%`;
  }

  /**
   * Get quality badge color
   */
  getQualityBadgeClass(quality: string): string {
    const mapping: { [key: string]: string } = {
      good: 'badge-success',
      medium: 'badge-warning',
      bad: 'badge-danger',
      damaged: 'badge-danger'
    };
    return mapping[quality] || 'badge-secondary';
  }
}
