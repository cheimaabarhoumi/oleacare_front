import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';
import { DialogService } from '../services/dialog.service';
import { Kit, Terrain } from '../models';

@Component({
  selector: 'app-farmer-overview',
  templateUrl: './farmer-overview.component.html',
  styleUrls: ['./farmer-overview.component.scss']
})
export class FarmerOverviewComponent implements OnInit {
  terrains: Terrain[] = [];
  kits: Kit[] = [];
  loading = true;
  error = '';

  constructor(
    private apiService: ApiService,
    private dialogService: DialogService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadTerrains();
  }

  async loadTerrains(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      const [terrainsResponse, kitsResponse] = await Promise.all([
        this.apiService.getTerrains().toPromise(),
        this.apiService.getMyKits().toPromise(),
      ]);

      this.terrains = terrainsResponse?.data || [];
      this.kits = kitsResponse?.data || [];
    } catch (error) {
      this.error = `You don't have any terrain yet. Please create one to get started.`;
      this.terrains = [];
      this.kits = [];
    } finally {
      this.loading = false;
    }
  }

  async openCreateTerrainDialog(): Promise<void> {
    const result = await this.dialogService.openTerrainDialog();
    if (result) {
      try {
        await this.apiService.createTerrain(result).toPromise();
        this.showSuccess('Terrain créé avec succès');
        this.loadTerrains();
      } catch (error) {
        this.showError('Erreur lors de la création du terrain');
      }
    }
  }

  async openEditTerrainDialog(terrain: Terrain): Promise<void> {
    const result = await this.dialogService.openTerrainDialog(terrain);
    if (result) {
      try {
        await this.apiService.updateTerrain(terrain._id!, result).toPromise();
        this.showSuccess('Terrain mis à jour avec succès');
        this.loadTerrains();
      } catch (error) {
        this.showError('Erreur lors de la mise à jour du terrain');
      }
    }
  }

  async deleteTerrain(terrainId: string): Promise<void> {
    const terrain = this.terrains.find((t) => t._id === terrainId);
    if (!terrain) return;

    const confirmed = await this.dialogService.openDeleteConfirm(terrain.name);
    if (confirmed) {
      try {
        await this.apiService.deleteTerrain(terrainId).toPromise();
        this.showSuccess('Terrain supprimé avec succès');
        this.loadTerrains();
      } catch (error) {
        this.showError('Erreur lors de la suppression du terrain');
      }
    }
  }

  viewTerrain(terrain: Terrain): void {
    this.router.navigate(['/farmer/terrain', terrain._id]);
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'Fermer', { duration: 4000, horizontalPosition: 'end', verticalPosition: 'top' });
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'Fermer', { duration: 4000, horizontalPosition: 'end', verticalPosition: 'top', panelClass: ['error-snackbar'] });
  }

  navigateToPredictions(terrainId: string): void {
    this.router.navigate(['/farmer/predictions', terrainId]);
  }

  getTerrainArea(terrain: Terrain): number | null {
    return terrain.surface_hectares ?? terrain.area ?? null;
  }

  getTerrainLocation(terrain: Terrain): string {
    const latitude = terrain.location?.latitude ?? terrain.coordinates?.latitude;
    const longitude = terrain.location?.longitude ?? terrain.coordinates?.longitude;

    if (latitude === undefined || longitude === undefined) {
      return 'Non spécifié';
    }

    return `${latitude}, ${longitude}`;
  }

  getKitTerrainName(kit: Kit): string {
    return (kit.terrainId as any)?.name || 'Non affecté';
  }

  getKitStatusLabel(status: Kit['status']): string {
    switch (status) {
      case 'active': return 'Actif';
      case 'assigned': return 'Affecté';
      case 'offline': return 'Hors ligne';
      case 'maintenance': return 'Maintenance';
      default: return 'En stock';
    }
  }

  getKitStatusClass(status: Kit['status']): string {
    return `status-${status}`;
  }
}
