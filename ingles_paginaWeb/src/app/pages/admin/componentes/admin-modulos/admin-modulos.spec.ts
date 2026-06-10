import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminModulos } from './admin-modulos';

describe('AdminModulos', () => {
  let component: AdminModulos;
  let fixture: ComponentFixture<AdminModulos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminModulos],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminModulos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
