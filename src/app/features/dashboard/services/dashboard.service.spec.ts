import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  let service: DashboardService;
  let httpMock: HttpTestingController;
  const baseUrl = 'https://mokattapi-production.up.railway.app/api';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(DashboardService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should map today stats DTO into three metric cards', () => {
    let statsResult: any[] = [];
    service.getStats().subscribe((stats) => (statsResult = stats));

    const req = httpMock.expectOne(`${baseUrl}/reports/today`);
    expect(req.request.method).toBe('GET');
    req.flush({ totalSales: 1250, ordersCount: 15, avgOrderValue: 83.33 });

    expect(statsResult).toEqual([
      { title: 'Total Sales', value: '$1250', change: 'Today' },
      { title: 'Orders', value: '15', change: 'Today' },
      { title: 'Avg. Order', value: '$83.33', change: 'Today' },
    ]);
  });
});
