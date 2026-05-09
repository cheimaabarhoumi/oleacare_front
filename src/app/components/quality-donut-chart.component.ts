import { Component, OnInit, Input } from '@angular/core';
import { ChartConfiguration } from 'chart.js';

@Component({
  selector: 'app-quality-donut-chart',
  templateUrl: './quality-donut-chart.component.html',
  styleUrls: ['./quality-donut-chart.component.scss']
})
export class QualityDonutChartComponent implements OnInit {
  @Input() predictionId: string = '';

  qualityScore: number = 75;
  chartConfig: ChartConfiguration<'doughnut'> = {
    type: 'doughnut',
    data: {
      labels: ['Bonne qualité', 'Moyenne qualité', 'Mauvaise qualité', 'Abîmée'],
      datasets: [
        {
          data: [60, 20, 12, 8],
          backgroundColor: ['#7aba78', '#f0c040', '#e07b54', '#c0392b'],
          borderColor: '#fff',
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            font: {
              size: 12,
              weight: '500'
            },
            padding: 16,
            usePointStyle: true,
            pointStyle: 'circle'
          }
        },
        tooltip: {
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleFont: {
            size: 13,
            weight: 'bold'
          },
          bodyFont: {
            size: 12
          },
          padding: 12,
          cornerRadius: 8,
          callbacks: {
            label: function (context) {
              const label = context.label || '';
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce((a: number, b: any) => a + (typeof b === 'number' ? b : 0), 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return `${label}: ${value} (${percentage}%)`;
            }
          }
        }
      }
    }
  };

  constructor() {}

  ngOnInit(): void {
    this.loadQualityData();
  }

  loadQualityData(): void {
    // This would typically call a service to fetch real prediction quality data
    // For now, using mock data
  }
}
