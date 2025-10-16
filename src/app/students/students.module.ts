import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { StudentsRoutingModule } from './students-routing.module';
import { StudentListComponent } from './pages/student-list/student-list.component';

@NgModule({
  imports: [CommonModule, StudentsRoutingModule, StudentListComponent]
})
export class StudentsModule { }
