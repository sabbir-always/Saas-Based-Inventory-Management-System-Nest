import { CreateWarehouseDto, UpdateWarehouseDto, WarehouseQueryDto } from './warehouse.dto.js';
import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { MongooseObjectIdPipe } from '../../common/pipes/mongoose-object-id.pipe.js';
import { WarehouseService } from './warehouse.service.js';

@Controller('warehouse')
export class WarehouseController {
    constructor(private readonly Warehouse: WarehouseService) { }

    @Post()
    create(@Body() payload: CreateWarehouseDto) {
        return this.Warehouse.create(payload);
    }

    @Get()
    show(@Query() query: WarehouseQueryDto) {
        return this.Warehouse.show(query);
    }

    @Get(':id')
    read(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.Warehouse.read(id);
    }

    @Put(':id')
    update(@Param('id', MongooseObjectIdPipe) id: string, @Body() payload: UpdateWarehouseDto) {
        return this.Warehouse.update(id, payload);
    }

    @Delete(':id')
    remove(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.Warehouse.remove(id);
    }
}
