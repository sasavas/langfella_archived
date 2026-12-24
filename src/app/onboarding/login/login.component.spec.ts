import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../shared/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['login']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, NoopAnimationsModule],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const alertText = () => fixture.nativeElement.querySelector('[role="alert"]')?.textContent;

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(alertText()).toBeUndefined();
  });

  it('should show why the request failed and clear it on the next try', () => {
    authService.login.and.returnValue(throwError(() => 'Wrong email or password'));
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBe('Wrong email or password');

    authService.login.and.returnValue(of());
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBeUndefined();
  });
});
