import { Products, ProductsSchema } from '../products/products.schema.js';
import { BrandsController } from './brands.controller.js';
import { Brands, BrandsSchema } from './brands.schema.js';
import { BrandsService } from './brands.service.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Module } from '@nestjs/common';

@Module({
  imports: [MongooseModule.forFeature([{ name: Brands.name, schema: BrandsSchema }, { name: Products.name, schema: ProductsSchema }])],
  controllers: [BrandsController],
  providers: [BrandsService]
})
export class BrandsModule { }
