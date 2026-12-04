import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { InventoryService } from './inventory.service';

describe('InventoryService', () => {
  let service: InventoryService;
  let httpMock: HttpTestingController;
  const baseUrl = 'https://mokattapi-production.up.railway.app/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(InventoryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch all and low-stock ingredients', () => {
    service.getItems().subscribe();
    const allReq = httpMock.expectOne(`${baseUrl}/inventory`);
    expect(allReq.request.method).toBe('GET');
    allReq.flush([]);

    service.getLowStock().subscribe();
    const lowReq = httpMock.expectOne(`${baseUrl}/inventory/low-stock`);
    expect(lowReq.request.method).toBe('GET');
    lowReq.flush([]);
  });

  it('should send POST create, PATCH update, PATCH adjust and toggle-active', () => {
    service
      .create({ name: 'Cafe Arabica', quantity: 10, unit: 'kg', minStock: 2 })
      .subscribe();
    const createReq = httpMock.expectOne(`${baseUrl}/inventory`);
    expect(createReq.request.method).toBe('POST');
    createReq.flush({ id: 'ing-1' });

    service.update('ing-1', { minStock: 4 }).subscribe();
    const patchReq = httpMock.expectOne(`${baseUrl}/inventory/ing-1`);
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({ id: 'ing-1', minStock: 4 });

    service.adjustStock('ing-1', { type: 'SUBTRACT', amount: 2 }).subscribe();
    const adjReq = httpMock.expectOne(`${baseUrl}/inventory/ing-1/adjust`);
    expect(adjReq.request.method).toBe('PATCH');
    expect(adjReq.request.body).toEqual({ type: 'SUBTRACT', amount: 2 });
    adjReq.flush({ id: 'ing-1', quantity: 8 });

    service.toggleActive('ing-1').subscribe();
    const toggleReq = httpMock.expectOne(`${baseUrl}/inventory/ing-1/toggle-active`);
    expect(toggleReq.request.method).toBe('PATCH');
    expect(toggleReq.request.body).toBeNull();
    toggleReq.flush(null);
  });
});
