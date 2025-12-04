import { Component, NgModule, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BookingService } from '../../services/booking-service';
import { Chart, registerables } from 'chart.js';
import { CurrencyPipe,DatePipe,CommonModule } from '@angular/common';
;
// Register Chart.js components
Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CurrencyPipe,DatePipe,CommonModule],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css'],
})
export class Dashboard implements OnInit {
  router = inject(Router);
  bookingSrv = inject(BookingService);

  carList = signal<any[]>([]);
  bookingList = signal<any[]>([]);

  totalVehicles = signal(0);
  availableVehicles = signal(0);
  totalBookings = signal(0);
  totalRevenue = signal(0);

  ngOnInit(): void {
    this.loadData();
  }

  addVehicle() {
    this.router.navigate(['/vehicles']);
  }

  addBooking() {
    this.router.navigate(['/booking']);
  }
  addCustomer() {
    this.router.navigate(['/customer']);
  }

  loadData() {
    this.bookingSrv.getAllCars().subscribe({
      next: (res: any) => {
        this.carList.set(res);
        this.totalVehicles.set(res.length);

        // After loading cars, load bookings
        this.bookingSrv.getAllBooking().subscribe({
          next: (bookingRes: any) => {
            // Ensure totalBillAmount is calculated
            bookingRes.forEach((b: any) => {
              if (!b.totalBillAmount) {
                const car = this.carList().find(c => c.carId === b.carId);
                const rate = car ? Number(car.dailyRate) : 0;
                b.totalBillAmount = rate - (rate * (b.discount || 0)) / 100;
              }
            });

            this.bookingList.set(bookingRes);

            // Metrics
            this.totalBookings.set(bookingRes.length);
            this.availableVehicles.set(this.totalVehicles() - this.totalBookings());

            const totalRev = bookingRes.reduce((sum: number, b: any) => sum + (b.totalBillAmount || 0), 0);
            this.totalRevenue.set(totalRev);

            // Render revenue chart
            this.renderRevenueChart();
          },
          error: (err) => alert('Failed to load bookings: ' + err.message),
        });
      },
      error: (err) => alert('Failed to load cars: ' + err.message),
    });
  }
  formatCompact(value: number): string {
  if (value >= 1_000_000_000) return 'MUR ' + (value / 1_000_000_000).toFixed(1) + 'B';
  if (value >= 1_000_000) return 'MUR ' + (value / 1_000_000).toFixed(1) + 'M';
  if (value >= 1_000) return 'MUR ' + (value / 1_000).toFixed(1) + 'K';
  return 'MUR ' + value;
}


  renderRevenueChart() {
    const ctx = document.getElementById('revenueChart') as HTMLCanvasElement;
    if (!ctx) return;

    const sortedBookings = [...this.bookingList()].sort(
      (a, b) => new Date(a.bookingDate).getTime() - new Date(b.bookingDate).getTime()
    );

    const labels = sortedBookings.map(b => b.bookingDate);
    const data = sortedBookings.map(b => b.totalBillAmount || 0);

    new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Revenue',
            data,
            borderColor: 'rgba(75, 192, 192, 1)',
            backgroundColor: 'rgba(75, 192, 192, 0.2)',
            fill: true,
            tension: 0.3,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: true } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }
}
