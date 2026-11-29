import { CreateStockAdjustmentDto, StockAdjustmentQueryDto, UpdateStockAdjustmentDto } from './stock-adjustment.dto.js';
import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { MongooseObjectIdPipe } from '../../common/pipes/mongoose-object-id.pipe.js';
import { StockAdjustmentService } from './stock-adjustment.service.js';

@Controller('stock-adjustment')
export class StockAdjustmentController {
    constructor(private readonly StockAdjustment: StockAdjustmentService) { }

    @Post()
    create(@Body() payload: CreateStockAdjustmentDto) {
        return this.StockAdjustment.create(payload);
    }

    @Get()
    show(@Query() query: StockAdjustmentQueryDto) {
        return this.StockAdjustment.show(query);
    }

    @Get(':id')
    read(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.StockAdjustment.read(id);
    }

    @Put(':id')
    update(@Param('id', MongooseObjectIdPipe) id: string, @Body() payload: UpdateStockAdjustmentDto) {
        return this.StockAdjustment.update(id, payload);
    }

    @Delete(':id')
    remove(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.StockAdjustment.remove(id);
    }
}
