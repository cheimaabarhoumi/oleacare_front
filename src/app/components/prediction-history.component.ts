import { Component, OnInit, Input, OnChanges, SimpleChanges } from '@angular/core';
import { ApiService } from '../services/api.service';
import { Prediction } from '../models';
import { ChartConfiguration } from 'chart.js';

@Component({
  selector: 'app-prediction-history',
  templateUrl: './prediction-history.component.html',
  styleUrls: ['./prediction-history.component.scss']
})
export class PredictionHistoryComponent implements OnInit, OnChanges {
  @Input() terrainId: string | null = null;

  predictions: Prediction[] = [];
  statistics: any = {
    totalPredictions: 0,
    averageQualityScore: 0,
    averageMaturityIndex: 0,
    averageOilYield: 0,
    averageConfidence: 0,
    qualityDistribution: {},
    recentPredictions: [],
    bestHarvestDate: null,
  };

  loading = true;
  error = '';
  currentPage = 0;
  pageSize = 5;
  total = 0;

  // Chart configurations
  qualityScoreTrendChart: ChartConfiguration<'line'> | null = null;
  oilYieldTrendChart: ChartConfiguration<'line'> | null = null;
  confidenceTrendChart: ChartConfiguration<'line'> | null = null;
  qualityDistributionChart: ChartConfiguration<'doughnut'> | null = null;

  constructor(private apiService: ApiService) {}

  ngOnInit(): void {
    if (this.terrainId) {
      this.refreshData();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['terrainId'] && !changes['terrainId'].firstChange) {
      this.refreshData();
    }
  }

  loadStatistics(): void {
    if (!this.terrainId) return;

    this.apiService.getPredictionStatistics(this.terrainId).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.statistics = response.data;
        }
      },
      error: (err) => {
        console.error('Failed to load prediction statistics:', err);
      }
    });
  }

  loadPredictions(): void {
    if (!this.terrainId) return;

    this.loading = true;
    this.error = '';

    // Get all predictions without pagination to build charts
    this.apiService.getAllPredictions(this.terrainId, 0, 1000).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.predictions = response.data;
          this.total = response.pagination?.total || 0;
          // Sort by date
          this.predictions.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          this.buildTrendCharts();
          this.buildQualityDistributionChart();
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
      case 'Lampante': return '#d4a574';
      default: return '#f0efe8';
    }
  }

  getQualityLabel(grade: string): string {
    switch (grade) {
      case 'Extra_Vierge': return 'Extra Virgin';
      case 'Vierge': return 'Virgin';
      case 'Lampante': return 'Lampante';
      default: return grade;
    }
  }

  getConfidenceLevel(confidence: number): string {
    if (confidence >= 85) return 'High';
    if (confidence >= 70) return 'Medium';
    return 'Low';
  }

  getConfidenceColor(confidence: number): string {
    if (confidence >= 85) return '#10b981';
    if (confidence >= 70) return '#f59e0b';
    return '#ef4444';
  }

  onPageChange(event: any): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadPredictions();
  }

  buildTrendCharts(): void {
    if (this.predictions.length === 0) return;

    // Prepare data for charts
    const labels = this.predictions.map(p => this.formatDate(p.createdAt));
    const qualityScores = this.predictions.map(p => p.quality_score || 0);
    const oilYields = this.predictions.map(p => p.total_oil_liters || 0);
    const confidences = this.predictions.map(p => p.confidence || 0);

    // Quality Score Trend
    this.qualityScoreTrendChart = {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Quality Score',
            data: qualityScores,
            borderColor: '#7aba78',
            backgroundColor: 'rgba(122, 186, 120, 0.1)',
            tension: 0.4,
            fill: true,
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: '#7aba78',
            pointBorderColor: '#fff',
            pointBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          title: { display: true, text: 'Quality Score Trend' }
        },
        scales: {
          y: { beginAtZero: true, max: 10 }
        }
      }
    };

    // Oil Yield Trend
    this.oilYieldTrendChart = {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Oil Yield (L)',
            data: oilYields,
            borderColor: '#e07b54',
            backgroundColor: 'rgba(224, 123, 84, 0.1)',
            tension: 0.4,
            fill: true,
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: '#e07b54',
            pointBorderColor: '#fff',
            pointBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          title: { display: true, text: 'Oil Yield Progression' }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    };

    // Confidence Trend
    this.confidenceTrendChart = {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Confidence (%)',
            data: confidences,
            borderColor: '#5b9bd5',
            backgroundColor: 'rgba(91, 155, 213, 0.1)',
            tension: 0.4,
            fill: true,
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: '#5b9bd5',
            pointBorderColor: '#fff',
            pointBorderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'top' },
          title: { display: true, text: 'Prediction Confidence Trend' }
        },
        scales: {
          y: { beginAtZero: true, max: 100 }
        }
      }
    };
  }

  buildQualityDistributionChart(): void {
    if (Object.keys(this.statistics.qualityDistribution || {}).length === 0) return;

    const grades = Object.keys(this.statistics.qualityDistribution);
    const counts = Object.values(this.statistics.qualityDistribution);
    const colors = grades.map(g => this.getQualityColor(g));

    this.qualityDistributionChart = {
      type: 'doughnut',
      data: {
        labels: grades.map(g => this.getQualityLabel(g)),
        datasets: [
          {
            data: counts as number[],
            backgroundColor: colors,
            borderColor: '#fff',
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: true, position: 'right' },
          title: { display: true, text: 'Quality Grade Distribution' }
        }
      }
    };
  }

  formatDate(date: any): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString();
  }

  refreshData(): void {
    this.predictions = [];
    this.statistics = {
      totalPredictions: 0,
      averageQualityScore: 0,
      averageMaturityIndex: 0,
      averageOilYield: 0,
      averageConfidence: 0,
      qualityDistribution: {},
      recentPredictions: [],
      bestHarvestDate: null,
    };
    this.qualityScoreTrendChart = null;
    this.oilYieldTrendChart = null;
    this.confidenceTrendChart = null;
    this.qualityDistributionChart = null;

    this.loadStatistics();
    this.loadPredictions();
  }
}
