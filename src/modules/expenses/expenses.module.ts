import { Expenses, ExpensesSchema } from './expenses.schema.js';
import { ExpensesController } from './expenses.controller.js';
import { ExpensesService } from './expenses.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';

@Module({
  imports: [MongooseModule.forFeature([{ name: Expenses.name, schema: ExpensesSchema }])],
  controllers: [ExpensesController],
  providers: [ExpensesService]
})
export class ExpensesModule { }
