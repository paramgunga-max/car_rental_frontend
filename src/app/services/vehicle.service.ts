import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class VehicleService {
  private base = 'https://localhost:7007/api/Vehicle';
  constructor(private http: HttpClient) {}
  getAll(): Observable<any> { return this.http.get<any>(this.base); }
}
