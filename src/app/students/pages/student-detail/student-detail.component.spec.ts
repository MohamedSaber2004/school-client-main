import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { StudentDetailComponent } from './student-detail.component';
import { StudentService } from '../../../core/services/student.service';
import { AuthService } from '../../../core/services/auth.service';
import { Student } from '../../../core/models/student.model';

describe('StudentDetailComponent', () => {
    let component: StudentDetailComponent;
    let fixture: ComponentFixture<StudentDetailComponent>;
    let mockStudentService: jasmine.SpyObj<StudentService>;
    let mockAuthService: jasmine.SpyObj<AuthService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockSnackBar: jasmine.SpyObj<MatSnackBar>;
    let mockDialog: jasmine.SpyObj<MatDialog>;
    let mockActivatedRoute: any;

    const mockStudent: Student = {
        id: 1,
        name: 'John Doe',
        email: 'john.doe@example.com',
        classId: 1,
        className: 'Class A'
    };

    beforeEach(async () => {
        mockStudentService = jasmine.createSpyObj('StudentService', ['getStudent', 'deleteStudent']);
        mockAuthService = jasmine.createSpyObj('AuthService', ['getUserRole']);
        mockRouter = jasmine.createSpyObj('Router', ['navigate']);
        mockSnackBar = jasmine.createSpyObj('MatSnackBar', ['open']);
        mockDialog = jasmine.createSpyObj('MatDialog', ['open']);
        mockActivatedRoute = {
            snapshot: {
                paramMap: {
                    get: jasmine.createSpy('get').and.returnValue('1')
                }
            }
        };

        await TestBed.configureTestingModule({
            imports: [StudentDetailComponent],
            providers: [
                { provide: StudentService, useValue: mockStudentService },
                { provide: AuthService, useValue: mockAuthService },
                { provide: Router, useValue: mockRouter },
                { provide: MatSnackBar, useValue: mockSnackBar },
                { provide: MatDialog, useValue: mockDialog },
                { provide: ActivatedRoute, useValue: mockActivatedRoute }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(StudentDetailComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should load student on init', () => {
        mockStudentService.getStudent.and.returnValue(of(mockStudent));

        component.ngOnInit();

        expect(component.student()).toEqual(mockStudent);
        expect(component.isLoading()).toBe(false);
        expect(component.hasError()).toBe(false);
    });

    it('should handle error when loading student fails', () => {
        mockStudentService.getStudent.and.returnValue(throwError(() => new Error('Failed')));

        component.ngOnInit();

        expect(component.hasError()).toBe(true);
        expect(component.isLoading()).toBe(false);
        expect(mockSnackBar.open).toHaveBeenCalled();
    });

    it('should navigate back to student list', () => {
        component.onBack();

        expect(mockRouter.navigate).toHaveBeenCalledWith(['/students']);
    });

    it('should check if user is admin', () => {
        mockAuthService.getUserRole.and.returnValue('Admin');

        expect(component.isAdmin()).toBe(true);
    });

    it('should check if user is not admin', () => {
        mockAuthService.getUserRole.and.returnValue('Student');

        expect(component.isAdmin()).toBe(false);
    });
});
