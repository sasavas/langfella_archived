import { Component } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { LogoBasicComponent } from '../shared/components/logo-basic/logo-basic.component';
import { MatIconModule } from '@angular/material/icon';


@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [RouterOutlet, LogoBasicComponent, MatIconModule, RouterLink],
  templateUrl: './onboarding.component.html',
  styleUrl: './onboarding.component.scss'
})
export class OnboardingComponent {
  web: boolean = true;

  constructor() {}
}
