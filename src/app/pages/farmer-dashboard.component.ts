import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../services/auth.service';
import { ApiService } from '../services/api.service';
import { SocketService } from '../services/socket.service';
import { DialogService } from '../services/dialog.service';
import { Terrain, Kit, Alert } from '../models';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { PredictionService } from '../services/prediction.service';
import { ChartConfiguration } from 'chart.js';

@Component({
  selector: 'app-farmer-dashboard',
  templateUrl: './farmer-dashboard.component.html',
  styleUrls: ['./farmer-dashboard.component.scss']
})
export class FarmerDashboardComponent implements OnInit, OnDestroy {
  terrains: Terrain[] = [];
  kits: Kit[] = [];
  alerts: Alert[] = [];
  recentAlerts: Alert[] = [];
  unreadAlertCount = 0;
  kitTerrainSelection: { [kitId: string]: string } = {};
  updatingKitId: string | null = null;
  loading = true;
  error = '';
  currentUser: any = null;
  predictions: any[] = [];
  latestPrediction: any = null;
  insights: any[] = [];
  qualityChartConfig: any = null;
  quantityChartConfig: any = null;
  predictionStats: any = null;
  recentPredictions: any[] = [];
  latestSensorData: any = null;
  loadingPredictions = false;
  selectedTerrainId: string = '';
  selectedTerrainSensorData: any[] = [];
  selectedTerrainPrediction: any = null;
  loadingTerrainStats = false;
  temperatureChartConfig: ChartConfiguration<'line'> | null = null;
  humidityChartConfig: ChartConfiguration<'line'> | null = null;
  soilMoistureChartConfig: ChartConfiguration<'line'> | null = null;
  sensorHistoryChartConfig: ChartConfiguration<'line'> | null = null;
  sensorChartDemoMode = false;
  private destroy$ = new Subject<void>();

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private socketService: SocketService,
    private router: Router,
    private dialogService: DialogService,
    private snackBar: MatSnackBar,
    private predictionService: PredictionService
  ) {
    this.currentUser = this.authService.getCurrentUser();
  }



  ngOnInit(): void {
    this.loadData();
    this.connectSocket();
    this.loadDashboardStats();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.socketService.disconnect();
  }

  loadData(): void {
    this.loading = true;
    this.error = '';

    Promise.all([
      this.apiService.getTerrains().toPromise(),
      this.apiService.getMyKits().toPromise(),
      this.apiService.getAlerts().toPromise(),
      this.apiService.getUnreadAlertCount().toPromise()
    ]).then(([terrainsResponse, kitsResponse, alertsResponse, countResponse]) => {
      if (terrainsResponse?.success && terrainsResponse.data) {
        this.terrains = terrainsResponse.data;
        if (this.terrains.length > 0) {
          const firstId = this.terrains[0]._id || this.terrains[0].id;
          this.onTerrainSelected(firstId);
        }
      }
      if (kitsResponse?.success && kitsResponse.data) {
        this.kits = kitsResponse.data;
        this.kits.forEach((kit) => {
          const kitId = this.getKitId(kit);
          const terrain: any = kit.terrainId as any;
          this.kitTerrainSelection[kitId] = terrain?._id || terrain?.id || '';
        });
      }
      if (alertsResponse?.success && alertsResponse.data) {
        this.alerts = alertsResponse.data;
        this.recentAlerts = this.alerts.slice(0, 3);
      }
      if (countResponse?.success && countResponse.data) {
        this.unreadAlertCount = countResponse.data.unreadCount;
      }
      this.loading = false;
    }).catch(error => {
      this.error = 'Failed to load data';
      this.loading = false;
      this.showError('Failed to load data');
    });
  }

  connectSocket(): void {
    this.socketService.connect();

    this.socketService.alert$
      .pipe(takeUntil(this.destroy$))
      .subscribe(alert => {
        if (alert) {
          this.alerts.unshift(alert);
          this.recentAlerts = this.alerts.slice(0, 3);
          this.unreadAlertCount++;
        }
      });

    this.socketService.sensorData$
      .pipe(takeUntil(this.destroy$))
      .subscribe((reading) => {
        if (!reading || !this.selectedTerrainId) {
          return;
        }

        const readingTerrainId = typeof reading.terrainId === 'string'
          ? reading.terrainId
          : (reading.terrainId as any)?._id;

        if (readingTerrainId !== this.selectedTerrainId) {
          return;
        }

        this.selectedTerrainSensorData = [
          reading,
          ...this.selectedTerrainSensorData.filter((item) => item._id !== reading._id),
        ].slice(0, 50);

        this.updateSensorCharts();
      });

    this.socketService.prediction$
      .pipe(takeUntil(this.destroy$))
      .subscribe((prediction) => {
        if (!prediction || !this.selectedTerrainId) {
          return;
        }

        const predictionTerrainId = typeof prediction.terrainId === 'string'
          ? prediction.terrainId
          : (prediction.terrainId as any)?._id;

        if (predictionTerrainId === this.selectedTerrainId) {
          this.selectedTerrainPrediction = prediction;
        }
      });
  }

  // Terrain Management
  async openCreateTerrainDialog(): Promise<void> {
    const result = await this.dialogService.openTerrainDialog();
    if (result) {
      try {
        const response = await this.apiService.createTerrain(result).toPromise();
        this.showSuccess('Terrain created successfully');
        this.loadData();
      } catch (error) {
        this.showError('Failed to create terrain');
      }
    }
  }

  async openEditTerrainDialog(terrain: Terrain): Promise<void> {
    const result = await this.dialogService.openTerrainDialog(terrain);
    if (result) {
      try {
        const response = await this.apiService.updateTerrain(terrain._id!, result).toPromise();
        this.showSuccess('Terrain updated successfully');
        this.loadData();
      } catch (error) {
        this.showError('Failed to update terrain');
      }
    }
  }

  async deleteTerrain(terrain: Terrain): Promise<void> {
    const confirmed = await this.dialogService.openDeleteConfirm(terrain.name);
    if (confirmed) {
      try {
        await this.apiService.deleteTerrain(terrain._id!).toPromise();
        this.showSuccess('Terrain deleted successfully');
        this.loadData();
      } catch (error) {
        this.showError('Failed to delete terrain');
      }
    }
  }

  viewTerrain(terrain: Terrain): void {
    this.router.navigate(['/farmer/terrain', terrain._id]);
  }

  getKitId(kit: Kit): string {
    return (kit._id || kit.id || '') as string;
  }

  async saveKitTerrainAssignment(kit: Kit): Promise<void> {
    const kitId = this.getKitId(kit);
    const terrainId = this.kitTerrainSelection[kitId];

    if (!kitId || !terrainId) {
      this.showError('Please select a terrain first');
      return;
    }

    this.updatingKitId = kitId;
    try {
      const response = await this.apiService.assignMyKitToTerrain(kitId, terrainId).toPromise();
      if (response?.success && response.data) {
        const updated = response.data;
        const index = this.kits.findIndex((current) => this.getKitId(current) === kitId);
        if (index >= 0) this.kits[index] = updated;
      }
      this.showSuccess('Kit assignment updated successfully');
    } catch (error: any) {
      this.showError(error?.error?.message || 'Failed to update kit assignment');
    } finally {
      this.updatingKitId = null;
    }
  }

  async unassignKitTerrain(kit: Kit): Promise<void> {
    const kitId = this.getKitId(kit);
    if (!kitId) return;

    this.updatingKitId = kitId;
    try {
      const response = await this.apiService.unassignMyKitFromTerrain(kitId).toPromise();
      if (response?.success && response.data) {
        const updated = response.data;
        const index = this.kits.findIndex((current) => this.getKitId(current) === kitId);
        if (index >= 0) this.kits[index] = updated;
      }
      this.kitTerrainSelection[kitId] = '';
      this.showSuccess('Kit unassigned from terrain');
    } catch (error: any) {
      this.showError(error?.error?.message || 'Failed to unassign kit');
    } finally {
      this.updatingKitId = null;
    }
  }

  getAssignedTerrainName(kit: Kit): string {
    const terrain: any = kit.terrainId as any;
    return terrain?.name || 'Not assigned to a terrain';
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  markAlertAsRead(alert: Alert): void {
    if (!alert.read) {
      this.apiService.markAlertAsRead(alert._id).subscribe({
        next: () => {
          alert.read = true;
          this.unreadAlertCount--;
        }
      });
    }
  }

  markAllAlertsAsRead(): void {
    this.alerts.forEach(alert => {
      if (!alert.read) {
        this.apiService.markAlertAsRead(alert._id).subscribe();
      }
    });
    this.unreadAlertCount = 0;
  }

  navigateToAlerts(): void {
    this.router.navigate(['/farmer/alerts']);
  }

  navigateToPredictions(): void {
    this.router.navigate(['/farmer/predictions', this.terrains[0]._id || this.terrains[0].id]);
  }

  getTerrainArea(terrain: Terrain): number | null {
    return terrain.surface_hectares ?? terrain.area ?? null;
  }

  getTerrainLocation(terrain: Terrain): string {
    const latitude = terrain.location?.latitude ?? terrain.coordinates?.latitude;
    const longitude = terrain.location?.longitude ?? terrain.coordinates?.longitude;

    if (latitude === undefined || longitude === undefined) {
      return 'Location not set';
    }

    return `${latitude}, ${longitude}`;
  }

  getKitLastUpdate(kit: Kit): Date | null {
    return (kit.lastSeen as Date) || (kit.lastUpdate as Date) || (kit.createdAt as Date) || null;
  }

  getKitStatusColor(status: string): string {
    switch (status) {
      case 'active': return 'primary';
      case 'in_stock': return 'accent';
      case 'offline': return 'warn';
      default: return 'primary';
    }
  }


  predictLive(data: any) {

    this.predictionService.predict(data).subscribe(res => {

      const prediction = res.data;

      this.latestPrediction = prediction;

      this.predictions.unshift(prediction);

    });

  }

  getAlertTypeIcon(type: string): string {
    switch (type) {
      case 'harvest': return 'local_offer';
      case 'weather': return 'cloud';
      case 'maintenance': return 'build';
      case 'alert': return 'warning';
      default: return 'info';
    }
  }

  getPredictionsCount(): number {
    return this.insights.filter((item: any) => !!item.prediction).length;
  }

  getAverageQualityScore(): string {
    const scores = this.insights.map((item: any) => item.prediction?.quality_score).filter(Boolean);
    if (!scores.length) return 'N/A';
    return (scores.reduce((a: number, b: number) => a + b) / scores.length).toFixed(1);
  }

  getBestHarvestInsight(): any {
    return this.insights.find((item: any) => item.prediction?.readiness_level === 'ready');
  }

  getHarvestReadiness(prediction: any): string {
    if (!prediction) return 'Pas de prédiction';
    switch (prediction.readiness_level) {
      case 'ready': return 'Prêt à récolter';
      case 'soon': return 'Récolte proche';
      default: return 'Pas encore prêt';
    }
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 4000, horizontalPosition: 'end', verticalPosition: 'top' });
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 4000, horizontalPosition: 'end', verticalPosition: 'top', panelClass: ['error-snackbar'] });
  }

  loadDashboardStats(): void {
    this.loadingPredictions = true;
    this.predictionService.getAllMyPredictions().subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          this.recentPredictions = res.data.slice(0, 5);
          if (res.data.length > 0) {
            const total = res.data.length;
            this.predictionStats = {
              total: total,
              avgQuality: (res.data.reduce((s: number, p: any) => 
                s + (p.quality_score || 0), 0) / total).toFixed(1),
              avgConfidence: (res.data.reduce((s: number, p: any) => 
                s + (p.confidence || 0), 0) / total).toFixed(1),
              avgOilYield: (res.data.reduce((s: number, p: any) => 
                s + (p.total_oil_liters || 0), 0) / total).toFixed(1),
            };
          }
        }
        this.loadingPredictions = false;
      },
      error: () => { this.loadingPredictions = false; }
    });
  }

  onTerrainSelected(terrainId: string): void {
    this.selectedTerrainId = terrainId;
    this.selectedTerrainSensorData = [];
    this.selectedTerrainPrediction = null;
    this.temperatureChartConfig = null;
    this.humidityChartConfig = null;
    this.soilMoistureChartConfig = null;
    this.sensorHistoryChartConfig = null;
    this.sensorChartDemoMode = false;

    if (!terrainId) return;
    this.loadingTerrainStats = true;
    this.socketService.joinTerrain(terrainId);

    this.apiService.getLatestSensorData(terrainId).subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          this.selectedTerrainSensorData = res.data;
          if (this.selectedTerrainSensorData.length > 0) {
            this.updateSensorCharts();
          } else {
            this.buildFallbackSensorCharts();
          }
        } else {
          this.buildFallbackSensorCharts();
        }
        this.loadingTerrainStats = false;
      },
      error: () => {
        this.buildFallbackSensorCharts();
        this.loadingTerrainStats = false;
      }
    });

    this.apiService.getLatestPrediction(terrainId).subscribe({
      next: (res) => {
        if (res?.success && res.data) {
          this.selectedTerrainPrediction = res.data;
        }
      },
      error: () => {}
    });
  }

  getSelectedTerrainName(): string {
    const terrain = this.terrains.find((item) => (item._id || item.id) === this.selectedTerrainId);
    return terrain?.name || 'Terrain';
  }

  getLatestSensorValue(key: 'temperature' | 'humidity_air' | 'soil_moisture' | 'light'): number | null {
    if (!this.selectedTerrainSensorData?.length) {
      return null;
    }

    const latest = this.selectedTerrainSensorData[0];
    const value = latest?.[key];
    return typeof value === 'number' ? value : null;
  }

  getLatestSensorTimestamp(): Date | null {
    if (!this.selectedTerrainSensorData?.length) {
      return null;
    }

    return this.selectedTerrainSensorData[0]?.timestamp || null;
  }

  private updateSensorCharts(): void {
    if (!this.selectedTerrainSensorData?.length) {
      return;
    }

    this.sensorChartDemoMode = false;

    const sortedData = [...this.selectedTerrainSensorData]
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .slice(-20);

    const labels = sortedData.map((item) => new Date(item.timestamp).toLocaleTimeString());
    const temperatures = sortedData.map((item) => item.temperature ?? 0);
    const humidities = sortedData.map((item) => item.humidity_air ?? 0);
    const soilMoistures = sortedData.map((item) => item.soil_moisture ?? 0);
    const lights = sortedData.map((item) => (item.light ?? 0) / 10);
    const historyData = sortedData.slice(-7);
    const historyLabels = historyData.map((_, index) => `Day ${index + 1}`);

    const baseOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true }
      }
    };

    this.temperatureChartConfig = {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Température (°C)',
          data: temperatures,
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 2
        }]
      },
      options: baseOptions
    } as ChartConfiguration<'line'>;

    this.humidityChartConfig = {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Humidité (%)',
          data: humidities,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 2
        }]
      },
      options: baseOptions
    } as ChartConfiguration<'line'>;

    this.soilMoistureChartConfig = {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Humidité sol (%)',
          data: soilMoistures,
          borderColor: '#16a34a',
          backgroundColor: 'rgba(22, 163, 74, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 2
        }]
      },
      options: baseOptions
    } as ChartConfiguration<'line'>;

    this.sensorHistoryChartConfig = {
      type: 'line',
      data: {
        labels: historyLabels,
        datasets: [
          {
            label: 'Temperature (°C)',
            data: historyData.map((item) => item.temperature ?? 0),
            borderColor: '#e07b54',
            backgroundColor: 'rgba(224, 123, 84, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#e07b54',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          },
          {
            label: 'Humidity (%)',
            data: historyData.map((item) => item.humidity_air ?? 0),
            borderColor: '#5b9bd5',
            backgroundColor: 'rgba(91, 155, 213, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#5b9bd5',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          },
          {
            label: 'Soil Moisture (%)',
            data: historyData.map((item) => item.soil_moisture ?? 0),
            borderColor: '#6cb06e',
            backgroundColor: 'rgba(108, 176, 110, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#6cb06e',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          },
          {
            label: 'Light (lux/10)',
            data: historyData.map((item) => (item.light ?? 0) / 10),
            borderColor: '#e1ad2b',
            backgroundColor: 'rgba(225, 173, 43, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#e1ad2b',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 10,
              padding: 16,
            }
          }
        },
        scales: {
          x: { grid: { color: 'rgba(148, 163, 184, 0.15)' } },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.2)' },
          }
        }
      }
    } as ChartConfiguration<'line'>;
  }

  private buildFallbackSensorCharts(): void {
    this.sensorChartDemoMode = true;

    const labels = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
    const temperatures = [22, 24, 23, 26, 25, 27, 24];
    const humidities = [60, 65, 58, 70, 68, 72, 64];
    const soilMoistures = [40, 42, 39, 45, 44, 47, 41];
    const lights = [75, 80, 70, 85, 82, 88, 78];

    const miniBaseOptions: any = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true }
      }
    };

    this.temperatureChartConfig = {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Température (°C)',
          data: temperatures,
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 2
        }]
      },
      options: miniBaseOptions
    } as ChartConfiguration<'line'>;

    this.humidityChartConfig = {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Humidité (%)',
          data: humidities,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 2
        }]
      },
      options: miniBaseOptions
    } as ChartConfiguration<'line'>;

    this.soilMoistureChartConfig = {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Humidité sol (%)',
          data: soilMoistures,
          borderColor: '#16a34a',
          backgroundColor: 'rgba(22, 163, 74, 0.12)',
          fill: true,
          tension: 0.35,
          borderWidth: 2,
          pointRadius: 2
        }]
      },
      options: miniBaseOptions
    } as ChartConfiguration<'line'>;

    this.sensorHistoryChartConfig = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Temperature (°C)',
            data: temperatures,
            borderColor: '#e07b54',
            backgroundColor: 'rgba(224, 123, 84, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#e07b54',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          },
          {
            label: 'Humidity (%)',
            data: humidities,
            borderColor: '#5b9bd5',
            backgroundColor: 'rgba(91, 155, 213, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#5b9bd5',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          },
          {
            label: 'Soil Moisture (%)',
            data: soilMoistures,
            borderColor: '#6cb06e',
            backgroundColor: 'rgba(108, 176, 110, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#6cb06e',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          },
          {
            label: 'Light (lux/10)',
            data: lights,
            borderColor: '#e1ad2b',
            backgroundColor: 'rgba(225, 173, 43, 0.08)',
            tension: 0.38,
            fill: true,
            borderWidth: 2.5,
            pointRadius: 4,
            pointHoverRadius: 5,
            pointBackgroundColor: '#e1ad2b',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              usePointStyle: true,
              boxWidth: 10,
              padding: 16,
            }
          }
        },
        scales: {
          x: { grid: { color: 'rgba(148, 163, 184, 0.15)' } },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.2)' },
          }
        }
      }
    } as ChartConfiguration<'line'>;
  }
}
