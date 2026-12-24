import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AuthService } from '../../shared/services/auth.service';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  let authService: jasmine.SpyObj<AuthService>;

  const create = (verificationCode: string) => {
    TestBed.configureTestingModule({
      imports: [ResetPasswordComponent, NoopAnimationsModule],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { params: of({ verificationCode }) } },
        { provide: AuthService, useValue: authService }
      ]
    });

    const fixture = TestBed.createComponent(ResetPasswordComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['resetPassword', 'verifyPasswordReset']);
  });

  it('should create', () => {
    expect(create('reset').componentInstance).toBeTruthy();
  });

  it('should show why the reset email could not be sent', () => {
    authService.resetPassword.and.returnValue(throwError(() => 'Unknown email'));
    const fixture = create('reset');
    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toBe('Unknown email');
  });

  it('should show why the new password was rejected', () => {
    authService.verifyPasswordReset.and.returnValue(throwError(() => 'Code has expired'));
    const fixture = create('some-code');
    fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toBe('Code has expired');
  });
});
