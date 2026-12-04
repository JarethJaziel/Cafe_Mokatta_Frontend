import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ProductDetail } from './product-detail.component';
import { ProductService } from '../../services/product.service';

describe('ProductDetail', () => {
  let component: ProductDetail;
  let fixture: ComponentFixture<ProductDetail>;

  const productServiceMock = {
    getProduct: vi.fn(() =>
      of({
        id: 'prod-1',
        name: 'Latte Vainilla',
        description: 'Cafe espresso con leche',
        price: 65,
        categoryId: 'cat-1',
        categoryName: 'Cafe',
        imageUrl: '',
        available: true,
        active: true,
        createdAt: '2026-12-03T10:00:00Z',
      })
    ),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductDetail],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'prod-1' }) } },
        },
        { provide: ProductService, useValue: productServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductDetail);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create and load product by route id', () => {
    expect(component).toBeTruthy();
    expect(productServiceMock.getProduct).toHaveBeenCalledWith('prod-1');
    expect(component.product?.name).toBe('Latte Vainilla');
  });
});
