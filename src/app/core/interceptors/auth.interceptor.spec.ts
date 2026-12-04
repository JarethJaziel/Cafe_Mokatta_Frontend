import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';
import { AlertService } from '../services/alert.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;
  let authServiceMock: { getToken: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let alertServiceMock: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authServiceMock = {
      getToken: vi.fn(() => 'jwt-test-token'),
      logout: vi.fn(),
    };
    alertServiceMock = {
      error: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach Bearer Authorization header when token is present', () => {
    http.get('/api/inventory').subscribe();
    const req = httpMock.expectOne('/api/inventory');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-test-token');
    req.flush([]);
  });

  it('should omit Authorization header when token is absent', () => {
    authServiceMock.getToken.mockReturnValue(null);
    http.get('/api/tickets/1/pdf').subscribe();
    const req = httpMock.expectOne('/api/tickets/1/pdf');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('should logout, notify error, and redirect on 401/403', () => {
    const navSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.get('/api/inventory').subscribe({
      error: () => {},
    });
    const req = httpMock.expectOne('/api/inventory');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceMock.logout).toHaveBeenCalled();
    expect(alertServiceMock.error).toHaveBeenCalledWith(
      'Error',
      'Your session expired, please login again.'
    );
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });
});
