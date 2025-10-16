import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { CourseDetailComponent } from './course-detail.component';
import { CourseService } from '../../../core/services/course.service';
import { AuthService } from '../../../core/services/auth.service';
import { Course } from '../../../core/models/course.model';

describe('CourseDetailComponent', () => {
    let component: CourseDetailComponent;
    let fixture: ComponentFixture<CourseDetailComponent>;
    let mockCourseService: jasmine.SpyObj<CourseService>;
    let mockAuthService: jasmine.SpyObj<AuthService>;
    let mockRouter: jasmine.SpyObj<Router>;
    let mockSnackBar: jasmine.SpyObj<MatSnackBar>;
    let mockDialog: jasmine.SpyObj<MatDialog>;
    let mockActivatedRoute: any;

    const mockCourse: Course = {
        id: '1',
        name: 'Mathematics',
        description: 'Advanced Mathematics Course'
    };

    beforeEach(async () => {
        mockCourseService = jasmine.createSpyObj('CourseService', ['getCourse', 'deleteCourse']);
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
            imports: [CourseDetailComponent],
            providers: [
                { provide: CourseService, useValue: mockCourseService },
                { provide: AuthService, useValue: mockAuthService },
                { provide: Router, useValue: mockRouter },
                { provide: MatSnackBar, useValue: mockSnackBar },
                { provide: MatDialog, useValue: mockDialog },
                { provide: ActivatedRoute, useValue: mockActivatedRoute }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(CourseDetailComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should load course on init', () => {
        mockCourseService.getCourse.and.returnValue(of(mockCourse));

        component.ngOnInit();

        expect(component.course()).toEqual(mockCourse);
        expect(component.isLoading()).toBe(false);
        expect(component.hasError()).toBe(false);
    });

    it('should handle error when loading course fails', () => {
        mockCourseService.getCourse.and.returnValue(throwError(() => new Error('Failed')));

        component.ngOnInit();

        expect(component.hasError()).toBe(true);
        expect(component.isLoading()).toBe(false);
        expect(mockSnackBar.open).toHaveBeenCalled();
    });

    it('should navigate back to course list', () => {
        component.onBack();

        expect(mockRouter.navigate).toHaveBeenCalledWith(['/courses']);
    });
});
