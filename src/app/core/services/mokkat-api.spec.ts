import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MokkatAPIService } from './mokkat-api.service';

describe('MokkatAPIService', () => {
  let service: MokkatAPIService;
  let httpMock: HttpTestingController;
  const baseUrl = 'https://mokattapi-production.up.railway.app/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MokkatAPIService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should issue GET with query params and PATCH without body cleanly', () => {
    service.get('inventory', { filter: 'active' }).subscribe();
    const getReq = httpMock.expectOne(`${baseUrl}/inventory?filter=active`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush([]);

    service.patchNoBody('inventory/123/toggle-active').subscribe();
    const patchReq = httpMock.expectOne(`${baseUrl}/inventory/123/toggle-active`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toBeNull();
    patchReq.flush(null);
  });
});
