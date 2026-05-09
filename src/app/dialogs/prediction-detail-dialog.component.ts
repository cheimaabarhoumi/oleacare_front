import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import {
  Prediction,
  PredictionAnalyzedImage,
  PredictionDetection,
  PredictionSensorSnapshot,
} from '../models';

interface DetailMetric {
  label: string;
  value: string;
  accent?: 'primary' | 'success' | 'warning' | 'neutral';
}

@Component({
  selector: 'app-prediction-detail-dialog',
  templateUrl: './prediction-detail-dialog.component.html',
  styleUrls: ['./prediction-detail-dialog.component.scss']
})
export class PredictionDetailDialogComponent {
  readonly sensorItems = [
    { key: 'temperature', label: 'Température', unit: '°C', icon: 'device_thermostat' },
    { key: 'humidity', label: 'Humidité', unit: '%', icon: 'humidity_high' },
    { key: 'soil_moisture', label: 'Humidité du sol', unit: '%', icon: 'water_drop' },
    { key: 'light', label: 'Lumière', unit: 'lux', icon: 'wb_sunny' },
    { key: 'terrain_hectares', label: 'Surface', unit: 'ha', icon: 'crop_square' },
  ];

  constructor(
    public dialogRef: MatDialogRef<PredictionDetailDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public prediction: Prediction
  ) {}

  close(): void {
    this.dialogRef.close();
  }

  get detection(): PredictionDetection | null {
    return this.prediction?.yolo_detection || null;
  }

  get analyzedImage(): PredictionAnalyzedImage | null {
    return this.prediction?.analyzed_image || null;
  }

  get sensorSnapshot(): PredictionSensorSnapshot | null {
    return this.prediction?.sensor_snapshot || null;
  }

  get hasImage(): boolean {
    return !!this.analyzedImage?.dataUrl;
  }

  get hasDetection(): boolean {
    return !!this.detection;
  }

  get hasSensorSnapshot(): boolean {
    if (!this.sensorSnapshot) {
      return false;
    }

    return this.sensorItems.some((item) => this.sensorSnapshot?.[item.key] != null);
  }

  get detectionConfidencePercent(): number {
    const confidence = this.detection?.avg_confidence;

    if (confidence == null) {
      return 0;
    }

    return confidence <= 1 ? confidence * 100 : confidence;
  }

  get modeLabel(): string {
    switch (this.prediction?.analysis_mode) {
      case 'predict_and_detect':
        return 'Détection + prédiction';
      case 'detect_only':
        return 'Détection image';
      case 'predict_only':
        return 'Prédiction capteurs';
      default:
        return 'Analyse ML';
    }
  }

  get heroMetrics(): DetailMetric[] {
    return [
      {
        label: 'Qualité',
        value: `${this.formatNumber(this.prediction?.quality_score, '1.1-1')}/10`,
        accent: 'primary',
      },
      {
        label: 'Maturité',
        value: `${this.formatPercent(this.prediction?.maturity_index)}%`,
        accent: 'success',
      },
      {
        label: 'Huile prédite',
        value: `${this.formatNumber(this.prediction?.total_oil_liters, '1.1-1')} L`,
        accent: 'warning',
      },
      {
        label: 'Détections',
        value: `${this.detection?.total_detected ?? 0}`,
        accent: 'neutral',
      },
    ];
  }

  get sensorCards(): Array<{ label: string; unit: string; value: string; icon: string }> {
    return this.sensorItems
      .filter((item) => this.sensorSnapshot?.[item.key] != null)
      .map((item) => ({
        label: item.label,
        unit: item.unit,
        value: this.formatNumber(this.sensorSnapshot?.[item.key], '1.1-1'),
        icon: item.icon,
      }));
  }

  get detectionItems(): Array<{ color: string; quality: string; confidence: string; area: string }> {
    return (this.detection?.detections || []).map((item) => ({
      color: this.formatText(item.color),
      quality: this.formatText(item.quality),
      confidence: `${this.formatPercent(item.confidence)}%`,
      area: item.bbox?.area != null ? this.formatNumber(item.bbox.area, '1.0-0') : '—',
    }));
  }

  get qualityStats(): Array<{ label: string; value: number; tone: string }> {
    const stats = this.detection?.statistics || {};

    return [
      { label: 'Bonne qualité', value: Number(stats.good_quality || 0), tone: 'good' },
      { label: 'Qualité moyenne', value: Number(stats.medium_quality || 0), tone: 'medium' },
      { label: 'Faible qualité', value: Number(stats.bad_quality || 0), tone: 'bad' },
      { label: 'Endommagées', value: Number(stats.damaged || 0), tone: 'damaged' },
    ];
  }

  formatText(value?: string | null): string {
    if (!value) {
      return '—';
    }

    return value
      .replace(/_/g, ' ')
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  formatNumber(value: unknown, digits: string = '1.0-2'): string {
    if (value == null || value === '') {
      return '—';
    }

    const numericValue = Number(value);

    if (Number.isNaN(numericValue)) {
      return '—';
    }

    return new Intl.NumberFormat('fr-FR', this.parseDigits(digits)).format(numericValue);
  }

  formatPercent(value: unknown): string {
    if (value == null || value === '') {
      return '0';
    }

    const numericValue = Number(value);

    if (Number.isNaN(numericValue)) {
      return '0';
    }

    const normalized = numericValue <= 1 ? numericValue * 100 : numericValue;
    return this.formatNumber(normalized, '1.0-1');
  }

  private parseDigits(digits: string): Intl.NumberFormatOptions {
    const [integerPart, decimalPart] = digits.split('.');
    const [, maxFraction] = (decimalPart || '0-0').split('-');
    const minFractionDigits = Number((decimalPart || '0-0').split('-')[0] || 0);
    const maxFractionDigits = Number(maxFraction || minFractionDigits || 0);

    return {
      minimumIntegerDigits: Number(integerPart || 1),
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits,
    };
  }
}
