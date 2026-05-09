import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { ApiService } from '../services/api.service';
import { OleaCareMLService, DetectionResult, PredictionResult, SensorData } from '../services/oleacare-ml.service';
import { Prediction } from '../models';
import { PredictionDetailDialogComponent } from '../dialogs/prediction-detail-dialog.component';

@Component({
  selector: 'app-predictions',
  templateUrl: './predictions.component.html',
  styleUrls: ['./predictions.component.scss']
})
export class PredictionsComponent implements OnInit {
  // Existing properties
  predictions: Prediction[] = [];
  terrainId: string | null = null;
  loading = true;
  error = '';
  livePrediction: any = null;
  currentPage = 0;
  pageSize = 10;
  total = 0;

  // ML Service properties
  selectedImage: File | null = null;
  imagePreview: string | null = null;
  mlLoading = false;
  mlError = '';
  detectionResult: DetectionResult | null = null;
  predictionResult: PredictionResult | null = null;
  mlResultTimestamp: string = '';
  
  // Sensor data
  sensorData: SensorData = {
    temperature: 24.5,
    humidity: 65.0,
    soil_moisture: 45.0,
    light: 800,
    terrain_hectares: 1.5
  };

  apiConnected = false;
  showMLResults = false;

  displayedColumns: string[] = ['createdAt', 'quality_grade', 'maturity_index', 'quality_score', 'total_oil_liters', 'optimal_harvest_date', 'yolo_detection', 'actions'];

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private mlService: OleaCareMLService,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.terrainId = this.route.snapshot.paramMap.get('terrainId');
    if (this.terrainId) {
      this.loadPredictions();
    }
    this.checkMLApiHealth();
  }

  // ML API Health Check
  checkMLApiHealth(): void {
    this.mlService.health().subscribe({
      next: () => {
        this.apiConnected = true;
        console.log('ML API connected');
      },
      error: (err) => {
        this.apiConnected = false;
        console.warn('ML API not available:', err);
      }
    });
  }

  // Image Upload Handler
  onImageSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      this.selectedImage = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagePreview = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  // Predict and Detect
  predictAndDetect(): void {
    if (!this.selectedImage) {
      this.mlError = 'Veuillez sélectionner une image';
      return;
    }

    this.mlLoading = true;
    this.mlError = '';
    this.detectionResult = null;
    this.predictionResult = null;

    this.mlService.predictAndDetect(this.selectedImage, this.sensorData).subscribe({
      next: (response) => {
        if (response.status === 'success') {
          this.detectionResult = response.result.detection;
          this.predictionResult = response.result.prediction;
          this.mlResultTimestamp = response.result.timestamp;
          this.showMLResults = true;

          // Save both prediction and detection
          if (this.terrainId) {
            this.savePredictionToDatabase(
              this.predictionResult,
              this.detectionResult
            );
          }
        }
        this.mlLoading = false;
      },
      error: (err) => {
        this.mlError = err.message || 'Erreur lors de la détection';
        this.mlLoading = false;
      }
    });
  }

  // Detect Image Only
  detectImageOnly(): void {
    if (!this.selectedImage) {
      this.mlError = 'Veuillez sélectionner une image';
      return;
    }

    this.mlLoading = true;
    this.mlError = '';
    this.detectionResult = null;

    this.mlService.detectImage(this.selectedImage).subscribe({
      next: (response) => {
        if (response.status === 'success') {
          this.detectionResult = response.result;
          this.predictionResult = null;
          this.mlResultTimestamp = new Date().toISOString();
          this.showMLResults = true;

          // Save detection with minimal prediction placeholders
          if (this.terrainId) {
            this.savePredictionToDatabase(null, this.detectionResult);
          }
        }
        this.mlLoading = false;
      },
      error: (err) => {
        this.mlError = err.message || 'Erreur lors de la détection';
        this.mlLoading = false;
      }
    });
  }

  // Predict Sensors Only
  predictSensorsOnly(): void {
    this.mlLoading = true;
    this.mlError = '';
    this.predictionResult = null;

    this.mlService.predictSensors(this.sensorData).subscribe({
      next: (response) => {
        if (response.status === 'success') {
          this.predictionResult = response.result;
          this.detectionResult = null;
          this.mlResultTimestamp = new Date().toISOString();
          this.showMLResults = true;

          // Save prediction to database
          if (this.terrainId && this.predictionResult) {
            this.savePredictionToDatabase(this.predictionResult, null);
          }
        }
        this.mlLoading = false;
      },
      error: (err) => {
        this.mlError = err.message || 'Erreur lors de la prédiction';
        this.mlLoading = false;
      }
    });
  }

  // Clear Results
  clearResults(): void {
    this.detectionResult = null;
    this.predictionResult = null;
    this.showMLResults = false;
    this.selectedImage = null;
    this.imagePreview = null;
    this.mlError = '';
  }

  runLivePrediction(): void {
    if (!this.terrainId) return;
    this.loading = true;
    this.error = '';

    const payload = {
      temperature: 25,
      humidity: 60,
      soil_moisture: 40,
      light: 800,
      terrain_hectares: 1.0,
      saison: 'Summer'
    };

    this.apiService.predictLive(payload).subscribe({
      next: (r) => {
        console.log("API RESPONSE =", r);

        this.livePrediction = r.data || r;

        console.log("LIVE PREDICTION =", this.livePrediction);
        this.loading = false;
      },
      error: (err) => {
        console.error("ERROR =", err);
        this.error = 'Failed to call ML service';
        this.loading = false;
      }
    });
  }

  loadPredictions(): void {
    if (!this.terrainId) return;

    this.loading = true;
    this.error = '';

    this.apiService.getAllPredictions(
      this.terrainId,
      this.currentPage * this.pageSize,
      this.pageSize
    ).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.predictions = response.data;
          this.total = response.pagination?.total || 0;
        }
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to load predictions';
        this.loading = false;
      }
    });
  }

  getQualityColor(grade: string): string {
    switch (grade) {
      case 'Extra_Vierge': return '#4a5d23';
      case 'Vierge': return '#86975e';
      case 'Lampante': return '#86975e';
      default: return '#f0efe8';
    }
  }

  onPageChange(event: any): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadPredictions();
  }

  openPredictionDetails(prediction: Prediction): void {
    this.dialog.open(PredictionDetailDialogComponent, {
      width: 'min(1320px, 98vw)',
      maxWidth: '98vw',
      maxHeight: '96vh',
      autoFocus: false,
      panelClass: 'prediction-detail-dialog-panel',
      data: prediction,
    });
  }

  getDetectionConfidence(detection: Prediction['yolo_detection']): number {
    const confidence = detection?.avg_confidence;

    if (confidence == null) {
      return 0;
    }

    return confidence <= 1 ? confidence * 100 : confidence;
  }

  getAnalysisModeLabel(mode?: string): string {
    switch (mode) {
      case 'predict_and_detect':
        return 'Détection + Prédiction';
      case 'detect_only':
        return 'Détection seule';
      case 'predict_only':
        return 'Prédiction seule';
      default:
        return 'Analyse ML';
    }
  }

  private resolveAnalysisMode(prediction: PredictionResult | null, detection: DetectionResult | null): string {
    if (prediction && detection) {
      return 'predict_and_detect';
    }

    if (detection) {
      return 'detect_only';
    }

    return 'predict_only';
  }

  // Save ML prediction result to database
  savePredictionToDatabase(prediction: PredictionResult | null, detection: any | null = null): void {
    if (!this.terrainId) {
      console.warn('No terrainId available to save prediction');
      return;
    }

    // Default prediction fields — used when only detection was run
    const predictionData: any = {
      maturity_index: prediction?.maturity_index ?? 0,
      quality_grade: prediction?.quality_grade ?? 'Vierge',
      quality_score: prediction?.quality_score ?? 0,
      acidity: prediction?.acidity ?? 0,
      total_oil_liters: prediction?.total_oil_liters ?? 0,
      oil_value_TND: prediction?.oil_value_TND ?? 0,
      optimal_harvest_date: prediction?.optimal_harvest_date ?? new Date().toISOString(),
      confidence: prediction?.confidence ?? 0,
      sensor_snapshot: {
        ...this.sensorData,
      },
      analysis_mode: this.resolveAnalysisMode(prediction, detection),
      analysis_timestamp: this.mlResultTimestamp || new Date().toISOString(),
    };

    if (this.imagePreview) {
      predictionData.analyzed_image = {
        dataUrl: this.imagePreview,
        fileName: this.selectedImage?.name || null,
        mimeType: this.selectedImage?.type || null,
      };
    }

    // Attach detection data if available
    if (detection) {
      predictionData.yolo_detection = {
        total_detected: detection.total_detected ?? 0,
        avg_confidence: detection.avg_confidence ?? 0,
        dominant_color: detection.dominant_color ?? 'unknown',
        detections: detection.detections ?? [],
        statistics: detection.statistics ?? null,
      };
    }

    this.apiService.savePrediction(this.terrainId, predictionData).subscribe({
      next: (response) => {
        if (response.success) {
          console.log('Result saved successfully:', response.data);
          // Reload predictions to show the new one
          this.loadPredictions();
        }
      },
      error: (err) => {
        console.error('Failed to save result:', err);
      }
    });
  }
}
