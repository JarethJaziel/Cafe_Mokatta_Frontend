import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Dashboard } from './dashboard.component';
import { DashboardService } from '../../services/dashboard.service';
import { AlertService } from '../../../../core/services/alert.service';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  const dashboardServiceMock = {
    getStats: vi.fn(() => of([{ title: 'Total Sales', value: '$0', change: 'Today' }])),
    getRecentOrders: vi.fn(() => of([])),
    getTopProducts: vi.fn(() => of([])),
  };

  const alertServiceMock = {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: DashboardService, useValue: dashboardServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and load metrics on init', () => {
    expect(component).toBeTruthy();
    expect(dashboardServiceMock.getStats).toHaveBeenCalled();
    expect(dashboardServiceMock.getRecentOrders).toHaveBeenCalled();
    expect(dashboardServiceMock.getTopProducts).toHaveBeenCalled();
    expect(component.stats?.length).toBe(1);
  });
});
