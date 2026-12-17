import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, UrlSerializer } from '@angular/router';
import { TrailingSlashSerializer } from './core/trailing-slash';
import { provideClientHydration } from '@angular/platform-browser';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: UrlSerializer, useClass: TrailingSlashSerializer },
    /* pages are built as ready HTML (prerender); the browser then takes them over without redrawing */
    provideClientHydration(),
  ],
};
