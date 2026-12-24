import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';

import { AuthService } from './auth.service';

describe('AuthService logout', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);

    localStorage.setItem('user', JSON.stringify({ email: 'a@b.co', userId: '1', _jwt: 'token' }));
    service.autoLogin();
  });

  afterEach(() => {
    localStorage.removeItem('user');
    http.verify();
  });

  const logoutRequest = () => http.expectOne((request) => request.url.endsWith('/Users/logout'));

  it('should end the local session when the request succeeds', () => {
    service.logout().subscribe();
    logoutRequest().flush({});

    expect(service.user.value).toBeNull();
    expect(service.token).toBe('');
  });

  it('should end the local session and report the error when the token has expired', () => {
    let error: unknown;
    service.logout().subscribe({ error: (err) => (error = err) });
    logoutRequest().flush({ detail: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(error).toBe('Token expired');
    expect(service.user.value).toBeNull();
    expect(service.token).toBe('');
  });

  it('should end the local session when the API is unreachable', () => {
    service.logout().subscribe({ error: () => {} });
    logoutRequest().error(new ProgressEvent('error'));

    expect(service.user.value).toBeNull();
    expect(service.token).toBe('');
  });
});
