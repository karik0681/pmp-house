import { Routes } from '@angular/router';
import { LayoutComponent } from './site/layout.component';
import { SiteComponent } from './site/site.component';
import { ReferencesComponent } from './references/references.component';
import { ReferenceDetailComponent } from './references/reference-detail.component';
import { MontageComponent } from './montage/montage.component';
import { ModelsPageComponent } from './site/models-page.component';
import { ModelPageComponent } from './site/model-page.component';
import { CapsulesPageComponent } from './site/capsules-page.component';
import { CityPageComponent } from './site/city-page.component';
import { ContactPageComponent } from './site/contact-page.component';
import { PrivacyComponent } from './site/privacy.component';
import { TermsComponent } from './site/terms.component';
import { LoginComponent } from './admin/login.component';
import { SetupComponent } from './admin/setup.component';
import { AdminComponent } from './admin/admin.component';
import { authGuard, setupGuard } from './admin/auth.service';

export const routes: Routes = [
  { path: 'admin/login', component: LoginComponent },
  { path: 'admin/setup', component: SetupComponent, canActivate: [setupGuard] },
  { path: 'admin', component: AdminComponent, canActivate: [authGuard] },
  /* public pages share the header, the footer and the WhatsApp button */
  {
    path: '', component: LayoutComponent, children: [
      { path: '', component: SiteComponent },
      /* a landing address for ads: the home page, scrolled to the 3D configurator (its canonical link stays the home page) */
      { path: 'konfigurator', component: SiteComponent, data: { scroll: 'konfigurator' } },
      { path: 'modely', component: ModelsPageComponent },
      { path: 'modely/:slug', component: ModelPageComponent },
      { path: 'mobilni-domky', component: CapsulesPageComponent },
      { path: 'reference', component: ReferencesComponent },
      { path: 'reference/:slug', component: ReferenceDetailComponent },
      { path: 'montaz', component: MontageComponent },
      { path: 'kontakt', component: ContactPageComponent },
      /* one landing page per branch city */
      { path: 'obytne-kontejnery/:city', component: CityPageComponent },
      { path: 'ochrana-udaju', component: PrivacyComponent },
      { path: 'obchodni-podminky', component: TermsComponent },
    ],
  },
  { path: '**', redirectTo: '' },
];
