import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StudentResultados } from './student-resultados';

describe('StudentResultados', () => {
  let component: StudentResultados;
  let fixture: ComponentFixture<StudentResultados>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentResultados],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentResultados);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
