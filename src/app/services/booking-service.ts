import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private bookingApi = 'https://localhost:7007/api/Booking';
  private carApi = 'https://localhost:7007/api/Vehicle';

  constructor(private http: HttpClient) {}

  // Get all bookings
  getAllBooking(): Observable<any> {
    return this.http.get(this.bookingApi);
  }

  // Get all cars for dropdown
  getAllCars(): Observable<any> {
    return this.http.get(this.carApi);
  }

  // Save or update booking
  saveBooking(booking: any): Observable<any> {
    if (booking.bookingID && booking.bookingID > 0) {
      // Update
      return this.http.put(`${this.bookingApi}/${booking.bookingID}`, booking);
    } else {
      // Create
      return this.http.post(this.bookingApi, booking);
    }
  }

  // Delete booking
  deleteBooking(bookingID: number): Observable<any> {
    return this.http.delete(`${this.bookingApi}/${bookingID}`);
  }
  
}
