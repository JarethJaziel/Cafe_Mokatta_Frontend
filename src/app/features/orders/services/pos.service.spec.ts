import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PosService } from './pos.service';

describe('PosService', () => {
  let service: PosService;
  let httpMock: HttpTestingController;
  const baseUrl = 'https://mokattapi-production.up.railway.app/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PosService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create order via POST /orders and list orders via GET /orders', () => {
    const payload = {
      paymentMethod: 'CASH' as const,
      items: [{ productId: 'prod-1', quantity: 2 }],
    };

    service.createOrder(payload).subscribe();
    const postReq = httpMock.expectOne(`${baseUrl}/orders`);
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual(payload);
    postReq.flush({ id: 'ord-1', total: 130 });

    service.getOrders().subscribe();
    const getReq = httpMock.expectOne(`${baseUrl}/orders`);
    expect(getReq.request.method).toBe('GET');
    getReq.flush([]);
  });
});
