import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let service: ProductService;
  let httpMock: HttpTestingController;
  const baseUrl = 'https://mokattapi-production.up.railway.app/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created and fetch products and categories', () => {
    expect(service).toBeTruthy();

    service.getProducts().subscribe();
    const prodReq = httpMock.expectOne(`${baseUrl}/products`);
    expect(prodReq.request.method).toBe('GET');
    prodReq.flush([]);

    service.getCategories().subscribe();
    const catReq = httpMock.expectOne(`${baseUrl}/categories`);
    expect(catReq.request.method).toBe('GET');
    catReq.flush([]);
  });
});
