import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ClassesRoutingModule } from './classes-routing.module';
import { ClassListComponent } from './pages/class-list/class-list.component';

@NgModule({
  imports: [CommonModule, ClassesRoutingModule, ClassListComponent]
})
export class ClassesModule { }
