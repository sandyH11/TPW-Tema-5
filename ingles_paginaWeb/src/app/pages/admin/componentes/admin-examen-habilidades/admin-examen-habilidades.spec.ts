import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminExamenHabilidades } from './admin-examen-habilidades';

describe('AdminExamenHabilidades', () => {
  let component: AdminExamenHabilidades;
  let fixture: ComponentFixture<AdminExamenHabilidades>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminExamenHabilidades],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminExamenHabilidades);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
