import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ProductManager } from './product-manager.component';
import { ProductService } from '../../services/product.service';
import { AlertService } from '../../../../core/services/alert.service';

describe('ProductManager', () => {
  let component: ProductManager;
  let fixture: ComponentFixture<ProductManager>;

  const productServiceMock = {
    getProducts: vi.fn(() => of([])),
    getCategories: vi.fn(() => of([])),
    createProduct: vi.fn(() => of({})),
    updateProduct: vi.fn(() => of({})),
    toggleAvailable: vi.fn(() => of(undefined)),
    toggleActive: vi.fn(() => of(undefined)),
  };
  const alertServiceMock = {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductManager],
      providers: [
        { provide: ProductService, useValue: productServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductManager);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and load products and categories', () => {
    expect(component).toBeTruthy();
    expect(productServiceMock.getProducts).toHaveBeenCalled();
    expect(productServiceMock.getCategories).toHaveBeenCalled();
  });
});
