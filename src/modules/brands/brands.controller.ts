import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import { MongooseObjectIdPipe } from '../../common/pipes/mongoose-object-id.pipe.js';
import { BrandsQueryDto, CreateBrandsDto, UpdateBrandsDto } from './brands.dto.js';
import { BrandsService } from './brands.service.js';

@Controller('brands')
export class BrandsController {
    constructor(private readonly Brands: BrandsService) { }

    @Post()
    create(@Body() payload: CreateBrandsDto) {
        return this.Brands.create(payload);
    }

    @Get()
    show(@Query() query: BrandsQueryDto) {
        return this.Brands.show(query);
    }

    @Get(':id')
    read(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.Brands.read(id);
    }

    @Put(':id')
    update(@Param('id', MongooseObjectIdPipe) id: string, @Body() payload: UpdateBrandsDto) {
        return this.Brands.update(id, payload);
    }

    @Delete(':id')
    remove(@Param('id', MongooseObjectIdPipe) id: string) {
        return this.Brands.remove(id);
    }
}
