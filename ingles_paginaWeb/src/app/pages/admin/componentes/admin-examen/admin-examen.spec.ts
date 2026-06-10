import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminExamen } from './admin-examen';

describe('AdminExamen', () => {
  let component: AdminExamen;
  let fixture: ComponentFixture<AdminExamen>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminExamen],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminExamen);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
