import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { TitleCasePipe } from '../../pipes/title-case.pipe';
import { CurrencyFormatPipe } from '../../pipes/currency-format.pipe';
import { CarModel } from '../../model/car';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [FormsModule, TitleCasePipe, CurrencyFormatPipe, CommonModule],
  templateUrl: './vehicles.html',
  styleUrls: ['./vehicles.css'],
})
export class Vehicles implements OnInit {
  // Inject HttpClient
  http = inject(HttpClient);

  // Backend API URL
  private readonly API_URL = 'https://localhost:7007/api/Vehicle';

  // Signals for reactive state
  carList = signal<CarModel[]>([]);
  newCarObj = signal<CarModel>(new CarModel());
  loading = signal(false);
  selectedCars = signal<number[]>([]);
  searchText = signal('');

    maxYear = new Date().getFullYear(); // <-- add this

  ngOnInit(): void {
    this.getAllCars();
  }

  /** Fetch all vehicles */
  getAllCars() {
    this.loading.set(true);
    this.http.get<CarModel[]>(this.API_URL).subscribe({
      next: (res) => {
        this.carList.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error fetching vehicles:', err);
        this.loading.set(false);
        alert('Failed to load vehicles');
      },
    });
  }

  /** Save a new vehicle */
  onSaveCar() {
    this.loading.set(true);
    this.http.post<CarModel>(this.API_URL, this.newCarObj()).subscribe({
      next: () => {
        alert('Vehicle Created Successfully');
        this.newCarObj.set(new CarModel());
        this.getAllCars();
      },
      error: (err) => {
        console.error('Error creating vehicle:', err);
        alert('Failed to create vehicle');
        this.loading.set(false);
      },
    });
  }

  /** Load a vehicle for editing */
  onEdit(data: CarModel) {
    this.newCarObj.set({ ...data });
  }

  /** Update an existing vehicle */
  onUpdateCar() {
    if (!this.newCarObj().carId) return alert('Invalid vehicle ID');
    this.loading.set(true);
    this.http
      .put(`${this.API_URL}/${this.newCarObj().carId}`, this.newCarObj())
      .subscribe({
        next: () => {
          alert('Vehicle Updated Successfully');
          this.newCarObj.set(new CarModel());
          this.getAllCars();
        },
        error: (err) => {
          console.error('Error updating vehicle:', err);
          alert('Failed to update vehicle');
          this.loading.set(false);
        },
      });
  }

  /** Cancel editing */
  onCancelEdit() {
    this.newCarObj.set(new CarModel());
  }

  /** Delete a vehicle by ID */
  onDeleteCarById(id: number) {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;
    this.loading.set(true);
    this.http.delete(`${this.API_URL}/${id}`).subscribe({
      next: () => {
        alert('Vehicle Deleted Successfully');
        this.getAllCars();
      },
      error: (err) => {
        console.error('Error deleting vehicle:', err);
        alert('Failed to delete vehicle');
        this.loading.set(false);
      },
    });
  }

  /** Toggle single selection */
  toggleSelection(id: number) {
    const selected = this.selectedCars();
    if (selected.includes(id)) {
      this.selectedCars.set(selected.filter((x) => x !== id));
    } else {
      this.selectedCars.set([...selected, id]);
    }
  }

  /** Select or deselect all vehicles */
  toggleSelectAll(event: Event) {
    const checked = (event.target as HTMLInputElement).checked;
    if (checked) {
      this.selectedCars.set(this.carList().map((c) => c.carId));
    } else {
      this.selectedCars.set([]);
    }
  }

  /** Bulk delete selected vehicles */
  deleteSelected() {
    const ids = this.selectedCars();
    if (!ids.length) return;
    if (!confirm(`Delete ${ids.length} selected vehicles?`)) return;

    this.loading.set(true);
    const deletes = ids.map((id) => this.http.delete(`${this.API_URL}/${id}`));
    forkJoin(deletes).subscribe({
      next: () => {
        alert('Selected vehicles deleted');
        this.selectedCars.set([]);
        this.getAllCars();
      },
      error: (err) => {
        console.error('Error deleting selected vehicles:', err);
        alert('Failed to delete some vehicles');
        this.loading.set(false);
      },
    });
  }
}
