import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';

import { AuthService } from '../../shared/services/auth.service';
import { VerificationComponent } from './verification.component';

describe('VerificationComponent', () => {
  let authService: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;

  const create = (platformId = 'browser') => {
    TestBed.configureTestingModule({
      imports: [VerificationComponent],
      providers: [
        { provide: PLATFORM_ID, useValue: platformId },
        { provide: ActivatedRoute, useValue: { params: of({ verifyId: 'some-code' }) } },
        { provide: Router, useValue: router },
        { provide: AuthService, useValue: authService }
      ]
    });

    const fixture = TestBed.createComponent(VerificationComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    authService = jasmine.createSpyObj<AuthService>('AuthService', ['verify']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
  });

  it('should not claim success before the API has answered', () => {
    const response = new Subject<any>();
    authService.verify.and.returnValue(response);
    const fixture = create();
    expect(fixture.nativeElement.textContent).toContain('Verifying');
    expect(fixture.nativeElement.textContent).not.toContain('success');

    response.next({});
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('successfully completed');
    expect(router.navigate).toHaveBeenCalledWith(['/app']);
  });

  it('should show the reason when verification fails', () => {
    authService.verify.and.returnValue(throwError(() => 'Code has expired'));
    const fixture = create();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toBe('Code has expired');
    expect(fixture.nativeElement.textContent).not.toContain('success');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should not use up the code while rendering on the server', () => {
    const fixture = create('server');

    expect(authService.verify).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Verifying');
  });
});
