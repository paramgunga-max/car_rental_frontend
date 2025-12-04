import { Component, inject, OnInit, QueryList, ViewChildren, ElementRef, signal } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { BookingService } from '../../services/booking-service';
import { CustomerService } from '../../services/customer.service';
import { CurrencyPipe, UpperCasePipe, CommonModule } from '@angular/common';
import { CityPipe } from '../../pipes/city.pipe';
import { DateFormatPipe } from '../../pipes/date-format.pipe';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe, DateFormatPipe, UpperCasePipe, CityPipe, CommonModule],
  templateUrl: './booking.html',
  styleUrls: ['./booking.css']
})
export class Booking implements OnInit {
  bookingSrv = inject(BookingService);
  customerSrv = inject(CustomerService);

  carList = signal<any[]>([]);
  customerList = signal<any[]>([]);
  filteredCustomers = signal<any[]>([]);
  bookingList = signal<any[]>([]);
  loading = signal(false);
  totalBillAmount = signal(0);
  editing = signal(false);

  errorMessage = signal('');
  successMessage = signal('');

  unavailableDates: string[] = [];
  minDate: string = new Date().toISOString().split('T')[0];

  bookingForm: FormGroup = new FormGroup({
    bookingID: new FormControl(0),

    customerName: new FormControl('', [
      Validators.required,
      Validators.pattern(/^[A-Za-z ]+$/),
      Validators.minLength(2)
    ]),

    customerCity: new FormControl('', [
      Validators.required,
      Validators.pattern(/^[A-Za-z ]+$/)
    ]),

    mobilePhone: new FormControl('', [
      Validators.required,
      Validators.pattern(/^[0-9]{8}$/)
    ]),

    email: new FormControl('', [
      Validators.required,
      Validators.email
    ]),

    carId: new FormControl('', [
      Validators.required
    ]),

    bookingDate: new FormControl('', [
      Validators.required
    ]),

    discount: new FormControl(0, [
      Validators.min(0),
      Validators.max(100),
      Validators.pattern(/^[0-9]+$/)
    ]),
  });

  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  ngOnInit(): void {
    this.getCarList();
    this.getCustomers();
    this.getBookings();

    this.bookingForm.get('customerName')?.valueChanges.subscribe(value => this.onCustomerSearch(value));
    this.bookingForm.get('carId')?.valueChanges.subscribe(value => this.onCarChange(value));
    this.bookingForm.get('discount')?.valueChanges.subscribe(() => this.updateTotal());
  }

  getCarList() {
    this.loading.set(true);
    this.bookingSrv.getAllCars().subscribe({
      next: (res: any) => {
        this.carList.set(res);
        this.loading.set(false);
        this.updateTotal();
      },
      error: () => this.loading.set(false)
    });
  }

  getCustomers() {
    this.customerSrv.getCustomers().subscribe({
      next: res => this.customerList.set(res),
      error: err => console.error(err)
    });
  }

  getBookings() {
    this.loading.set(true);
    this.bookingSrv.getAllBooking().subscribe({
      next: (res: any) => {
        res.forEach((b: any) => {
          if (!b.totalBillAmount) {
            const car = this.carList().find(c => c.carId == b.carId);
            const rate = car ? Number(car.dailyRate) : 0;
            b.totalBillAmount = rate - (rate * (b.discount || 0)) / 100;
          }
        });
        this.bookingList.set(res);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onCustomerSearch(value: string) {
    if (!value) {
      this.filteredCustomers.set([]);
      return;
    }
    const filtered = this.customerList().filter(c =>
      c.name.toLowerCase().includes(value.toLowerCase())
    );
    this.filteredCustomers.set(filtered);
  }

  selectCustomer(customer: any) {
    this.bookingForm.patchValue({
      customerName: customer.name,
      customerCity: customer.city,
      mobilePhone: customer.phone,
      email: customer.email
    });
    this.filteredCustomers.set([]);
  }

  updateTotal() {
    const carId = this.bookingForm.get('carId')?.value;
    const discount = Number(this.bookingForm.get('discount')?.value) || 0;
    const car = this.carList().find(c => c.carId == carId);
    const rate = car ? Number(car.dailyRate) : 0;
    this.totalBillAmount.set(rate - (rate * discount) / 100);
  }

  onCarChange(carId: any) {
    this.updateTotal();
    const bookingsForCar = this.bookingList().filter(b => b.carId == carId);
    this.unavailableDates = bookingsForCar.map(b => new Date(b.bookingDate).toISOString().split('T')[0]);

    const selectedDate = this.bookingForm.get('bookingDate')?.value;
    if (selectedDate && this.unavailableDates.includes(selectedDate)) {
      this.bookingForm.get('bookingDate')?.setValue('');
    }
  }

  onBookingDateChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const selectedDate = input.value;
    if (this.unavailableDates.includes(selectedDate)) {
      this.errorMessage.set('This date is already booked. Please choose another date.');
      this.bookingForm.get('bookingDate')?.setValue('');
    } else {
      this.errorMessage.set('');
    }
  }

  onSave() {
    const formValue = { ...this.bookingForm.value, totalBillAmount: this.totalBillAmount() };
    this.bookingSrv.saveBooking(formValue).subscribe({
      next: () => {
        this.successMessage.set('Booking saved successfully!');
        this.errorMessage.set('');
        this.resetForm();
        this.getBookings();
      },
      error: err => this.errorMessage.set('Failed to save booking: ' + err.message)
    });
  }

  onEdit(item: any) {
    this.bookingForm.patchValue(item);
    this.updateTotal();
    this.editing.set(true);
  }

  onUpdate() {
    const formValue = { ...this.bookingForm.value, totalBillAmount: this.totalBillAmount() };
    this.bookingSrv.saveBooking(formValue).subscribe({
      next: () => {
        this.successMessage.set('Booking updated successfully!');
        this.errorMessage.set('');
        this.resetForm();
        this.editing.set(false);
        this.getBookings();
      },
      error: err => this.errorMessage.set('Failed to update booking: ' + err.message)
    });
  }

  onCancel() {
    this.resetForm();
    this.editing.set(false);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  onDelete(bookingID: number) {
    if (!confirm('Are you sure?')) return;
    this.bookingSrv.deleteBooking(bookingID).subscribe({
      next: () => {
        this.successMessage.set('Booking deleted successfully!');
        this.errorMessage.set('');
        this.getBookings();
      },
      error: err => this.errorMessage.set('Failed to delete: ' + err.message)
    });
  }

  resetForm() {
    this.bookingForm.reset({ discount: 0, bookingID: 0 });
    this.totalBillAmount.set(0);
    this.unavailableDates = [];
  }

  onArrowKey(event: KeyboardEvent) {
    const inputs = this.inputFields.toArray();
    const index = inputs.findIndex(input => input.nativeElement === event.target);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = (index + 1) % inputs.length;
      inputs[nextIndex].nativeElement.focus();
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIndex = (index - 1 + inputs.length) % inputs.length;
      inputs[prevIndex].nativeElement.focus();
    }
  }
}
