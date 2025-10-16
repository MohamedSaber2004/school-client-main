import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { ClassDetailComponent } from './class-detail.component';
import { ClassService } from '../../../core/services/class.service';
import { AuthService } from '../../../core/services/auth.service';
import { SchoolClass } from '../../../core/models/school-class.model';

describe('ClassDetailComponent', () => {
    let component: ClassDetailComponent;
    let fixture: ComponentFixture<ClassDetailComponent>;
    let mockClassService: jasmine.SpyObj<ClassService>;
    let mockAuthService: jasmine.SpyObj<AuthService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockSnackBar: jasmine.SpyObj<MatSnackBar>;
    let mockDialog: jasmine.SpyObj<MatDialog>;
    let mockActivatedRoute: any;

    const mockClass: SchoolClass = {
        id: '1',
        name: 'Class A',
        teacherName: 'Mr. Smith'
    };

    beforeEach(async () => {
        mockClassService = jasmine.createSpyObj('ClassService', ['getClass', 'deleteClass']);
        mockAuthService = jasmine.createSpyObj('AuthService', ['isAdmin', 'isTeacher']);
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
            imports: [ClassDetailComponent],
            providers: [
                { provide: ClassService, useValue: mockClassService },
                { provide: AuthService, useValue: mockAuthService },
                { provide: Router, useValue: mockRouter },
                { provide: MatSnackBar, useValue: mockSnackBar },
                { provide: MatDialog, useValue: mockDialog },
                { provide: ActivatedRoute, useValue: mockActivatedRoute }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(ClassDetailComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should load class on init', () => {
        mockClassService.getClass.and.returnValue(of(mockClass));

        component.ngOnInit();

        expect(component.schoolClass()).toEqual(mockClass);
        expect(component.isLoading()).toBe(false);
        expect(component.hasError()).toBe(false);
    });

    it('should handle error when loading class fails', () => {
        mockClassService.getClass.and.returnValue(throwError(() => new Error('Failed')));

        component.ngOnInit();

        expect(component.hasError()).toBe(true);
        expect(component.isLoading()).toBe(false);
        expect(mockSnackBar.open).toHaveBeenCalled();
    });

    it('should navigate back to class list', () => {
        component.onBack();

        expect(mockRouter.navigate).toHaveBeenCalledWith(['/classes']);
    });
});
