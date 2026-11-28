import { BadRequestException, ConflictException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateFormattedDateWithTime, CreatePagination, MongooseExceptionError } from '../../common/helpers/common.helper.js';
import { CreateStockAdjustmentDto, StockAdjustmentQueryDto, UpdateStockAdjustmentDto } from './stock-adjustment.dto.js';
import { StockAdjustment, StockAdjustmentDocument } from './stock-adjustment.schema.js';
import { Products, ProductsDocument } from '../products/products.schema.js';
import { isObjectIdOrHexString, Model, QueryFilter } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class StockAdjustmentService {
    constructor(
        @InjectModel(StockAdjustment.name) private readonly StockAdjustmentModel: Model<StockAdjustmentDocument>,
        @InjectModel(Products.name) private readonly ProductModel: Model<ProductsDocument>
    ) { }

    async create(payload: CreateStockAdjustmentDto) {
        try {
            const findProductById = await this.ProductModel.findById(payload.products_id).lean();
            if (!findProductById) throw new NotFoundException('Product Not Found By ID');
            if (findProductById.status !== 'active') throw new ConflictException('Product Is Inactive, Activate It First');

            const response = await this.StockAdjustmentModel.db.transaction(async (session) => {
                const [stock_adjustment] = await this.StockAdjustmentModel.create([{
                    date_and_time: payload.date_and_time,
                    date_and_time_formatted: CreateFormattedDateWithTime(payload.date_and_time),
                    products_id: payload.products_id,
                    quantity: payload.quantity,
                    reason_for_adjustment: payload.reason_for_adjustment,
                    notes: payload.notes
                }], { session });

                // update product quantity synchronization
                const update_product_quantity = await this.ProductModel.updateOne({ _id: payload.products_id }, { $inc: { quantity: -stock_adjustment.quantity } }, { session });
                if (update_product_quantity.matchedCount === 0) { throw new NotFoundException('The Product Quantity Could Not Be Updated.') };

                return stock_adjustment
            })

            if (response) {
                return {
                    success: true,
                    message: "Stock Adjustment Created Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            try { MongooseExceptionError(error) } catch (err) { if (err instanceof HttpException) throw err }
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async show(query: StockAdjustmentQueryDto) {
        const { limit, page, products_id, reason_for_adjustment } = query;
        const filter: QueryFilter<StockAdjustmentDocument> = {};

        try {
            if (products_id) {
                if (!isObjectIdOrHexString(products_id)) throw new BadRequestException('Invalid Products ID');
                filter.products_id = products_id;
            }

            const [stock_adjustment, count] = await Promise.all([
                this.StockAdjustmentModel.find(filter)
                    .populate('products_id', 'product_model product_name')
                    .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                this.StockAdjustmentModel.countDocuments(filter)
            ]);

            const response = stock_adjustment.map(({ products_id, ...stock }: any) => {
                return {
                    ...stock,
                    products_id: products_id?._id ?? null,
                    product_model: products_id?.product_model ?? null,
                    product_name: products_id?.product_name ?? null
                }
            })

            if (response) {
                return {
                    success: response.length > 0 ? true : false,
                    message: response.length > 0 ? "Stock Adjustment Fetched Success" : "Stock Adjustment Not Found",
                    pagination: CreatePagination(page, limit, count),
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async read(id: string) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Stock Adjustment ID');
            const response = await this.StockAdjustmentModel.findById(id).populate('products_id', 'product_model product_name')
            if (!response) throw new NotFoundException('Purchase Not Found By ID')
            const { products_id, ...rest } = response as any;

            return {
                success: true,
                message: "Stock Adjustment Fetched Success",
                payload: {
                    ...rest,
                    products_id: products_id?._id ?? null,
                    product_name: products_id?.product_name ?? null,
                    product_model: products_id?.product_model ?? null
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async update(id: string, payload: UpdateStockAdjustmentDto) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Stock Adjustment ID');
            const [findStockAdjustmentById, findProductById] = await Promise.all([
                this.StockAdjustmentModel.findById(id).lean(),
                this.ProductModel.findById(payload.products_id).lean()
            ])

            if (!findStockAdjustmentById) throw new NotFoundException('Stock Adjustment Not Found By ID');
            if (!findProductById) throw new NotFoundException('Product Not Found By ID');
            if (findProductById.status !== 'active') throw new ConflictException('Product Is Inactive, Activate It First');

            const response = await this.StockAdjustmentModel.db.transaction(async (session) => {

                const stock_adjustment = await this.StockAdjustmentModel.findByIdAndUpdate(id, {
                    date_and_time: payload.date_and_time,
                    date_and_time_formatted: CreateFormattedDateWithTime(payload.date_and_time),
                    products_id: payload.products_id,
                    quantity: payload.quantity,
                    reason_for_adjustment: payload.reason_for_adjustment,
                    notes: payload.notes
                }, { new: true, runValidators: true, session }).lean();

                return stock_adjustment
            })

            if (response) {
                return {
                    success: true,
                    message: "Purchase Updated Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            try { MongooseExceptionError(error) } catch (err) { if (err instanceof HttpException) throw err }
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async remove(id: string) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Purchase ID');
            const response = await this.StockAdjustmentModel.db.transaction(async (session) => {
                const findStockAdjustmentById = await this.StockAdjustmentModel.findById(id).session(session).lean();
                if (!findStockAdjustmentById) throw new NotFoundException('Stock Adjustment Not Found By ID');

                // update product quantity synchronization
                const update_product_quantity = await this.ProductModel.updateOne({ _id: findStockAdjustmentById.products_id }, { $inc: { quantity: findStockAdjustmentById.quantity } }, { session });
                if (update_product_quantity.matchedCount === 0) { throw new NotFoundException('The Product Quantity Could Not Be Updated.') };

                const stock_adjustment = await this.StockAdjustmentModel.findByIdAndDelete(id, { session }).lean();
                return stock_adjustment
            })

            if (response) {
                return {
                    success: true,
                    message: "Stock Adjustment Removed Success"
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException('Internal Server Error');
        }
    }
}
