import 'zone.js';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/interceptors/auth.interceptor';
import { errorInterceptor } from './app/core/interceptors/error.interceptor';
import { SessionService } from './app/core/services/session.service';

bootstrapApplication(AppComponent, {
  providers: [
    provideRouter(routes),
    // Order matters: errorInterceptor wraps responses from inner interceptors
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
    importProvidersFrom(BrowserAnimationsModule),
    SessionService
  ]
}).catch(err => console.error(err));
