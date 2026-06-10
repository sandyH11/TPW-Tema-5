import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminResultados } from './admin-resultados';

describe('AdminResultados', () => {
  let component: AdminResultados;
  let fixture: ComponentFixture<AdminResultados>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminResultados],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminResultados);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
