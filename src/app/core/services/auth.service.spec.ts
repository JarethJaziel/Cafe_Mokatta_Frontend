import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let httpMock: HttpTestingController;
  let router: Router;
  const baseUrl = 'https://mokattapi-production.up.railway.app/api';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should persist token and user in localStorage and update signals on login', () => {
    const service = TestBed.inject(AuthService);
    const spyNav = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    expect(service.isAuthenticated()).toBe(false);

    service.login({ email: 'qa@mokatta.com', password: 'secret' }).subscribe();
    const req = httpMock.expectOne(`${baseUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush({
      accessToken: 'jwt.abc.xyz',
      tokenType: 'Bearer',
      user: { id: 'u1', name: 'QA', email: 'qa@mokatta.com' },
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.getToken()).toBe('jwt.abc.xyz');
    expect(localStorage.getItem('mokatta_jwt_token')).toBe('jwt.abc.xyz');
    expect(JSON.parse(localStorage.getItem('mokatta_user') || '{}').email).toBe('qa@mokatta.com');

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('mokatta_jwt_token')).toBeNull();
    expect(spyNav).toHaveBeenCalledWith(['/login']);
  });

  it('should handle malformed JSON in localStorage safely', () => {
    localStorage.setItem('mokatta_jwt_token', 'tok-123');
    localStorage.setItem('mokatta_user', '{invalid-json');

    const service = TestBed.inject(AuthService);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()).toBeNull();
  });
});
