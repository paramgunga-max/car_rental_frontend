import { Component, OnInit, inject } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerService } from '../../services/customer.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [ReactiveFormsModule, CommonModule, FormsModule, MatIconModule],
  templateUrl: './customer.html',
  styleUrls: ['./customer.css']
})
export class CustomerComponent implements OnInit {

  customerSrv = inject(CustomerService);

  customerList: any[] = [];
  selectedCustomers: number[] = [];
  loading = false;
  editingCustomerId: number | null = null;
  searchQuery = '';

  customerForm: FormGroup = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]),
    city: new FormControl('', [Validators.required, Validators.pattern('^[a-zA-Z ]+$')]),
    email: new FormControl('', [Validators.required, Validators.email]),
    phone: new FormControl('', [Validators.required, Validators.pattern('^[0-9]{8,15}$')])
  });

  ngOnInit(): void {
    this.loadCustomers();
  }

  // ---------------- Load Customers ----------------
  loadCustomers() {
    this.loading = true;
    this.customerSrv.getCustomers().subscribe({
      next: (res) => {
        this.customerList = res.map((c: any) => ({ ...c, selected: false }));
        this.selectedCustomers = [];
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  // ---------------- Add / Update Customer ----------------
  saveCustomer() {
    if (this.customerForm.invalid) {
      this.customerForm.markAllAsTouched();
      return;
    }

    const data = { ...this.customerForm.value };

    if (this.editingCustomerId !== null) {
      // include customerId for backend validation
      data.customerId = this.editingCustomerId;

      this.customerSrv.updateCustomer(this.editingCustomerId, data).subscribe({
        next: () => {
          this.resetForm();
          this.loadCustomers();
        },
        error: (err) => console.error('Update failed', err)
      });
    } else {
      this.customerSrv.addCustomer(data).subscribe({
        next: () => {
          this.resetForm();
          this.loadCustomers();
        },
        error: (err) => console.error('Add failed', err)
      });
    }
  }

  // ---------------- Edit / Cancel ----------------
  editCustomer(customer: any) {
    this.editingCustomerId = customer.customerId;
    this.customerForm.patchValue({
      name: customer.name,
      city: customer.city,
      email: customer.email,
      phone: customer.phone
    });
  }

  cancelEdit() {
    this.resetForm();
  }

  // ---------------- Delete ----------------
  deleteCustomer(id: number) {
    if (!confirm('Delete this customer?')) return;

    this.customerSrv.deleteCustomer(id).subscribe({
      next: () => this.loadCustomers(),
      error: (err) => console.error('Delete failed', err)
    });
  }

  // ---------------- Multi-Select ----------------
  toggleSelectAll(event: any) {
    const checked = event.target.checked;
    this.customerList.forEach(c => c.selected = checked);
    this.updateSelection();
  }

  onSelectionChange() {
    this.updateSelection();
  }

  updateSelection() {
    this.selectedCustomers = this.customerList
      .filter(c => c.selected)
      .map(c => c.customerId);
  }

  deleteSelected() {
    if (!confirm(`Delete ${this.selectedCustomers.length} selected customers?`)) return;

    let completed = 0;
    this.selectedCustomers.forEach(id => {
      this.customerSrv.deleteCustomer(id).subscribe({
        next: () => {
          completed++;
          if (completed === this.selectedCustomers.length) {
            this.loadCustomers();
          }
        },
        error: (err) => console.error('Delete failed', err)
      });
    });
  }

  // ---------------- Search ----------------
  filteredCustomers() {
    if (!this.searchQuery) return this.customerList;
    return this.customerList.filter(c =>
      c.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
      c.city.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
      c.phone.includes(this.searchQuery)
    );
  }

  // ---------------- Reset Form ----------------
  resetForm() {
    this.customerForm.reset();
    this.editingCustomerId = null;
  }

}
