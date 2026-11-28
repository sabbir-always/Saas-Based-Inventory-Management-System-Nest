import { StockAdjustment, StockAdjustmentSchema } from './stock-adjustment.schema.js';
import { StockAdjustmentController } from './stock-adjustment.controller.js';
import { Products, ProductsSchema } from '../products/products.schema.js';
import { StockAdjustmentService } from './stock-adjustment.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';

@Module({
  imports: [MongooseModule.forFeature([{ name: StockAdjustment.name, schema: StockAdjustmentSchema }, { name: Products.name, schema: ProductsSchema }])],
  controllers: [StockAdjustmentController],
  providers: [StockAdjustmentService]
})
export class StockAdjustmentModule { }
