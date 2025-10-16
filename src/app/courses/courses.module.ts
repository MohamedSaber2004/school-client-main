import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { CoursesRoutingModule } from './courses-routing.module';
import { CourseListComponent } from './pages/course-list/course-list.component';

@NgModule({
  imports: [CommonModule, CoursesRoutingModule, CourseListComponent]
})
export class CoursesModule { }
