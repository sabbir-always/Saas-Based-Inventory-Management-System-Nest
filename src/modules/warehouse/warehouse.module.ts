import { Suppliers, SuppliersSchema } from '../suppliers/suppliers.schema.js';
import { Warehouse, WarehouseSchema } from './warehouse.schema.js';
import { WarehouseController } from './warehouse.controller.js';
import { WarehouseService } from './warehouse.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';

@Module({
  imports: [MongooseModule.forFeature([{ name: Warehouse.name, schema: WarehouseSchema }, { name: Suppliers.name, schema: SuppliersSchema }])],
  controllers: [WarehouseController],
  providers: [WarehouseService]
})
export class WarehouseModule { }
