import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProductList } from './product-list.component';
import { ProductService } from '../../services/product.service';
import { AlertService } from '../../../../core/services/alert.service';

describe('ProductList', () => {
  let component: ProductList;
  let fixture: ComponentFixture<ProductList>;

  const productServiceMock = {
    getProducts: vi.fn(() => of([])),
  };
  const alertServiceMock = {
    error: vi.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductList],
      providers: [
        provideRouter([]),
        { provide: ProductService, useValue: productServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductList);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and fetch product list', () => {
    expect(component).toBeTruthy();
    expect(productServiceMock.getProducts).toHaveBeenCalled();
  });
});
