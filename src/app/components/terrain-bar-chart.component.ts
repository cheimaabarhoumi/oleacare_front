import { Component, OnInit } from '@angular/core';
import { ChartConfiguration } from 'chart.js';

@Component({
  selector: 'app-terrain-bar-chart',
  templateUrl: './terrain-bar-chart.component.html',
  styleUrls: ['./terrain-bar-chart.component.scss']
})
export class TerrainBarChartComponent implements OnInit {

  chartConfig: ChartConfiguration<'bar'> = {
    type: 'bar',
    data: {
      labels: ['Terrain 1', 'Terrain 2'],
      datasets: [
        {
          label: 'Hectares',
          data: [9, 6],
          backgroundColor: '#7d9b6b',
          borderColor: '#6b8b5a',
          borderWidth: 1,
          borderRadius: 8,
          barThickness: 60
        }
      ]
    },
    options: {
      indexAxis: 'x',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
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
            label: function(context) {
              return ` ${context.parsed.y} hectares`;
            }
          }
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

  ngOnInit(): void {}

}