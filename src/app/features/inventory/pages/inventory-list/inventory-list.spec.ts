import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { InventoryList } from './inventory-list.component';
import { InventoryService } from '../../services/inventory.service';
import { AlertService } from '../../../../core/services/alert.service';
import { IngredientResponse } from '../../../../core/models/Inventory.model';

describe('InventoryList', () => {
  let component: InventoryList;
  let fixture: ComponentFixture<InventoryList>;

  const sampleItems: IngredientResponse[] = [
    {
      id: '1',
      name: 'Cafe en Grano Arabica',
      quantity: 10,
      unit: 'kg',
      minStock: 2,
      active: true,
      lowStock: false,
      updatedAt: '2026-12-03T10:00:00Z',
    },
    {
      id: '2',
      name: 'Canela Molida',
      quantity: 0.5,
      unit: 'kg',
      minStock: 2,
      active: true,
      lowStock: true,
      updatedAt: '2026-12-03T10:00:00Z',
    },
  ];

  let inventoryServiceMock: {
    getItems: ReturnType<typeof vi.fn>;
    adjustStock: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    toggleActive: ReturnType<typeof vi.fn>;
  };

  let alertServiceMock: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    warning: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    inventoryServiceMock = {
      getItems: vi.fn(() => of(sampleItems)),
      adjustStock: vi.fn(() => of(sampleItems[0])),
      create: vi.fn(() => of(sampleItems[0])),
      update: vi.fn(() => of(sampleItems[0])),
      toggleActive: vi.fn(() => of(undefined)),
    };
    alertServiceMock = {
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
    };

    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [InventoryList],
      providers: [
        { provide: InventoryService, useValue: inventoryServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InventoryList);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should load items on init and render rows', () => {
    expect(component).toBeTruthy();
    expect(component.items.length).toBe(2);
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Cafe en Grano Arabica');
    expect(rows[1].textContent).toContain('Critical');
  });

  it('should call adjustStock when prompt accepts positive number', () => {
    vi.spyOn(window, 'prompt').mockReturnValue('2.5');
    component.adjustStock('1', 'ADD');

    expect(inventoryServiceMock.adjustStock).toHaveBeenCalledWith('1', {
      type: 'ADD',
      amount: 2.5,
    });
    expect(alertServiceMock.success).toHaveBeenCalledWith('Stock actualizado');
  });

  it('should show error alert when overdraft fails', () => {
    vi.spyOn(window, 'prompt').mockReturnValue('999');
    inventoryServiceMock.adjustStock.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Cannot subtract more than current stock' } }))
    );

    component.adjustStock('1', 'SUBTRACT');

    expect(alertServiceMock.error).toHaveBeenCalledWith(
      'Error al ajustar stock',
      'Cannot subtract more than current stock'
    );
  });

  it('should warn if required fields are empty on save()', () => {
    component.resetForm();
    component.save();
    expect(alertServiceMock.warning).toHaveBeenCalled();
    expect(inventoryServiceMock.create).not.toHaveBeenCalled();
  });
});
