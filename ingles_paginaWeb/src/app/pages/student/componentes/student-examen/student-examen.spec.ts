import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StudentExamen } from './student-examen';

describe('StudentExamen', () => {
  let component: StudentExamen;
  let fixture: ComponentFixture<StudentExamen>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StudentExamen],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentExamen);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
