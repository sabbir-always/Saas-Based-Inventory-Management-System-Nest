import { CreateExpensesDto, ExpensesQueryDto, UpdateExpensesDto } from './expenses.dto.js';
import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { MongooseObjectIdPipe } from '../../common/pipes/mongoose-object-id.pipe.js';
import { ExpensesService } from './expenses.service.js';

@Controller('expenses')
export class ExpensesController {
    constructor(private readonly Expenses: ExpensesService) { }

    @Post()
    create(@Body() payload: CreateExpensesDto) {
        return this.Expenses.create(payload);
    }

    @Get()
    show(@Query() query: ExpensesQueryDto) {
        return this.Expenses.show(query);
    }

    @Get(':id')
    read(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.Expenses.read(id);
    }

    @Put(':id')
    update(@Param('id', MongooseObjectIdPipe) id: string, @Body() payload: UpdateExpensesDto) {
        return this.Expenses.update(id, payload);
    }

    @Delete(':id')
    remove(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.Expenses.remove(id);
    }
}
