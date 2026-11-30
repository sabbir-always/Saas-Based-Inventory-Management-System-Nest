import { Products, ProductsSchema } from '../products/products.schema.js';
import { Warehouse, WarehouseSchema } from './warehouse.schema.js';
import { WarehouseController } from './warehouse.controller.js';
import { WarehouseService } from './warehouse.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';

@Module({
  imports: [MongooseModule.forFeature([{ name: Warehouse.name, schema: WarehouseSchema }, { name: Products.name, schema: ProductsSchema }])],
  controllers: [WarehouseController],
  providers: [WarehouseService]
})
export class WarehouseModule { }
