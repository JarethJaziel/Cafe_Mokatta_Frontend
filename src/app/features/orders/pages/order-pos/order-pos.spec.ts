import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import Swal from 'sweetalert2';
import { OrderPos } from './order-pos.component';
import { ProductService } from '../../../products/services/product.service';
import { PosService } from '../../services/pos.service';
import { AlertService } from '../../../../core/services/alert.service';
import { ProductResponse } from '../../../../core/models/Product.model';

describe('OrderPos', () => {
  let component: OrderPos;
  let fixture: ComponentFixture<OrderPos>;

  const menuProducts: ProductResponse[] = [
    {
      id: 'prod-1',
      name: 'Latte Vainilla',
      description: 'Espresso y leche cremosa',
      price: 65.5,
      categoryId: 'cat-1',
      categoryName: 'Cafe',
      imageUrl: '',
      available: true,
      active: true,
      createdAt: '2026-12-03T10:00:00Z',
    },
    {
      id: 'prod-2',
      name: 'Brownie Cacao',
      description: 'Horneado',
      price: 45,
      categoryId: 'cat-2',
      categoryName: 'Postres',
      imageUrl: '',
      available: true,
      active: true,
      createdAt: '2026-12-03T10:00:00Z',
    },
  ];

  let posServiceMock: { createOrder: ReturnType<typeof vi.fn> };
  let alertServiceMock: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    posServiceMock = {
      createOrder: vi.fn(() => of({ id: 'ord-123', total: 131 })),
    };
    alertServiceMock = {
      success: vi.fn(),
      error: vi.fn(),
    };

    vi.spyOn(Swal, 'fire').mockResolvedValue({} as any);

    await TestBed.configureTestingModule({
      imports: [OrderPos],
      providers: [
        { provide: ProductService, useValue: { getProducts: vi.fn(() => of(menuProducts)) } },
        { provide: PosService, useValue: posServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OrderPos);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should add, increment, decrement items and compute subtotal accurately', () => {
    component.addToCart(menuProducts[0]);
    component.addToCart(menuProducts[0]);
    component.addToCart(menuProducts[1]);

    expect(component.getQty('prod-1')).toBe(2);
    expect(component.getQty('prod-2')).toBe(1);
    expect(component.subtotal).toBe('176.00');

    component.decreaseQty(menuProducts[1]);
    expect(component.getQty('prod-2')).toBe(0);
    expect(component.subtotal).toBe('131.00');
  });

  it('should build QR ticket URL encoding order id', () => {
    const qrUrl = component.getQrUrl('ord-999');
    expect(qrUrl).toContain('quickchart.io/qr');
    expect(qrUrl).toContain(encodeURIComponent('ord-999/pdf'));
  });

  it('should submit payment, clear cart and open success feedback', () => {
    component.addToCart(menuProducts[0]);
    component.processPayment('CASH');

    expect(posServiceMock.createOrder).toHaveBeenCalledWith({
      paymentMethod: 'CASH',
      items: [{ productId: 'prod-1', quantity: 1 }],
    });
    expect(alertServiceMock.success).toHaveBeenCalledWith('Orden creada', 'Pago realizado con CASH');
    expect(component.cart.length).toBe(0);
    expect(Swal.fire).toHaveBeenCalled();
  });
});
