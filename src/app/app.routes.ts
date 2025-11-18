import { Routes } from '@angular/router';
import { Layout } from './pages/layout/layout';
import { Vehicles } from './pages/vehicles/vehicles';
import { Dashboard } from './pages/dashboard/dashboard';
import { Login } from './pages/login/login';
import { Booking } from './pages/booking/booking';
import { CustomerComponent } from './pages/customer/customer';
export const routes: Routes = [
    {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
    },
    {
        path: 'login',
        component: Login
    },
    {
        path: '',
        component : Layout,
        children:[
           
            {
                path: 'vehicles',
                component: Vehicles
            },
            {
                path :'booking',
                component: Booking
            },{
                path: 'dashboard',
                component: Dashboard
            },
            {
                path: 'customer',
                component: CustomerComponent
            }
        ]

    }
];
