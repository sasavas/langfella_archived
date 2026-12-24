import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../shared/services/auth.service';
import { SignUpComponent } from './sign-up.component';

describe('SignUpComponent', () => {
  let component: SignUpComponent;
  let fixture: ComponentFixture<SignUpComponent>;
  let authService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['signup']);

    await TestBed.configureTestingModule({
      imports: [SignUpComponent, NoopAnimationsModule],
      providers: [provideRouter([]), { provide: AuthService, useValue: authService }]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SignUpComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  const alertText = () => fixture.nativeElement.querySelector('[role="alert"]')?.textContent;

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(alertText()).toBeUndefined();
  });

  it('should show why the request failed and clear it on the next try', () => {
    authService.signup.and.returnValue(throwError(() => 'Email is already registered'));
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBe('Email is already registered');

    authService.signup.and.returnValue(of());
    component.submit();
    fixture.detectChanges();
    expect(alertText()).toBeUndefined();
  });
});
