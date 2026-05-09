import { Component, OnInit, Input } from '@angular/core';
import { ChartConfiguration } from 'chart.js';

@Component({
  selector: 'app-sensor-chart',
  templateUrl: './sensor-chart.component.html',
  styleUrls: ['./sensor-chart.component.scss']
})
export class SensorChartComponent implements OnInit {
  @Input() terrainId: string = '';

  chartConfig: ChartConfiguration<'line'> = {
    type: 'line',
    data: {
      labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
      datasets: [
        {
          label: 'Temperature (°C)',
          data: [22, 24, 23, 26, 25, 27, 24],
          borderColor: '#e07b54',
          backgroundColor: 'rgba(224, 123, 84, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: '#e07b54',
          pointBorderColor: '#fff',
          pointBorderWidth: 2
        },
        {
          label: 'Humidity (%)',
          data: [60, 65, 58, 70, 68, 72, 64],
          borderColor: '#5b9bd5',
          backgroundColor: 'rgba(91, 155, 213, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: '#5b9bd5',
          pointBorderColor: '#fff',
          pointBorderWidth: 2
        },
        {
          label: 'Soil Moisture (%)',
          data: [40, 42, 39, 45, 44, 47, 41],
          borderColor: '#7aba78',
          backgroundColor: 'rgba(122, 186, 120, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: '#7aba78',
          pointBorderColor: '#fff',
          pointBorderWidth: 2
        },
        {
          label: 'Light (lux/10)',
          data: [75, 80, 70, 85, 82, 88, 78],
          borderColor: '#f0c040',
          backgroundColor: 'rgba(240, 192, 64, 0.1)',
          tension: 0.4,
          fill: true,
          pointRadius: 4,
          pointBackgroundColor: '#f0c040',
          pointBorderColor: '#fff',
          pointBorderWidth: 2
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
          displayColors: true
        }
      },
      scales: {
        x: {
          grid: {
            display: false
          },
          ticks: {
            font: {
              size: 12
            }
          }
        },
        y: {
          beginAtZero: true,
          grid: {
            color: 'rgba(0, 0, 0, 0.05)'
          },
          ticks: {
            font: {
              size: 12
            }
          }
        }
      }
    }
  };

  constructor() {}

  ngOnInit(): void {
    this.loadSensorData();
  }

  loadSensorData(): void {}
}