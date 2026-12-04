import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CategoryManagerComponent } from './category-manager.component';
import { ProductService } from '../../services/product.service';
import { AlertService } from '../../../../core/services/alert.service';

describe('CategoryManager', () => {
  let component: CategoryManagerComponent;
  let fixture: ComponentFixture<CategoryManagerComponent>;

  const productServiceMock = {
    createCategory: vi.fn(() => of({ id: 'cat-1', name: 'Cafes', active: true, createdAt: '' })),
  };
  const alertServiceMock = {
    warning: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoryManagerComponent],
      providers: [
        { provide: ProductService, useValue: productServiceMock },
        { provide: AlertService, useValue: alertServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CategoryManagerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and warn on empty category name', () => {
    expect(component).toBeTruthy();
    component.form.name = '   ';
    component.save();
    expect(alertServiceMock.warning).toHaveBeenCalled();
  });
});
