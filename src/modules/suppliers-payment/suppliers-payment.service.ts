import { BadRequestException, ConflictException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateFormattedDateWithTime, CreatePagination, MongooseExceptionError } from '../../common/constants/inventory.constants.js';
import { CreateSupplierPaymentDto, SupplierPaymentQueryDto, UpdateSupplierPaymentDto } from './suppliers-payment.dto.js';
import { SupplierPayment, SupplierPaymentDocument } from './suppliers-payment.schema.js';
import { Suppliers, SuppliersDocument } from '../suppliers/suppliers.schema.js';
import { Purchase, PurchaseDocument } from '../purchase/purchase.schema.js';
import { isObjectIdOrHexString, Model } from 'mongoose';
import { InjectModel } from '@nestjs/mongoose';
import { QueryFilter } from 'mongoose';

@Injectable()
export class SuppliersPaymentService {
    constructor(
        @InjectModel(SupplierPayment.name) private readonly SupplierPaymentModel: Model<SupplierPaymentDocument>,
        @InjectModel(Purchase.name) private readonly PurchaseModel: Model<PurchaseDocument>,
        @InjectModel(Suppliers.name) private readonly SupplierModel: Model<SuppliersDocument>
    ) { }

    async create(payload: CreateSupplierPaymentDto) {
        try {
            const findPurchaseById = await this.PurchaseModel.findById(payload.purchases_id).lean();
            if (!findPurchaseById) throw new NotFoundException('Purchase Not Found By ID');

            const findSuppliersById = await this.SupplierModel.findById(findPurchaseById?.suppliers_id).lean()
            if (!findSuppliersById) throw new NotFoundException('Suppliers Not Found By ID');
            if (findSuppliersById.status !== 'active') throw new ConflictException('Supplier Is Inactive, Activate It First');

            const response = await this.SupplierPaymentModel.db.transaction(async (session) => {
                const [supplier_payment] = await this.SupplierPaymentModel.create([{
                    date_and_time: payload.date_and_time,
                    date_and_time_formatted: CreateFormattedDateWithTime(payload.date_and_time),
                    purchase_id: payload.purchases_id,
                    amount: payload.amount,
                    payment_method: payload.payment_method,
                    notes: payload.notes
                }], { session });

                return supplier_payment
            })

            if (response) {
                return {
                    success: true,
                    message: "Supplier Payment Created Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            try { MongooseExceptionError(error) } catch (err) { if (err instanceof HttpException) throw err }
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async show(query: SupplierPaymentQueryDto) {
        const { limit, page, purchases_id } = query;
        const filter: QueryFilter<SupplierPaymentDocument> = {};

        try {
            if (purchases_id) {
                if (!isObjectIdOrHexString(purchases_id)) throw new BadRequestException('Invalid Purchases ID');
                filter.purchase_id = purchases_id;
            }

            const [supplier_payments, count] = await Promise.all([
                this.SupplierPaymentModel.find(filter)
                    .populate({
                        path: 'purchase_id',
                        select: 'date_and_time_formatted quantity grand_total paid_amount current_dues products_id suppliers_id',
                        populate: [
                            { path: 'products_id', select: 'product_model product_name' },
                            { path: 'suppliers_id', select: 'supplier_name' }
                        ]
                    })
                    .sort({ date_and_time: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                this.SupplierPaymentModel.countDocuments(filter)
            ]);

            const response = supplier_payments.map(({ purchase_id, ...rest }: any) => {
                return {
                    ...rest,
                    purchase_id: purchase_id?._id ?? null,
                    purchase_date: purchase_id?.date_and_time_formatted ?? null,
                    purchase_quantity: purchase_id?.quantity ?? null,
                    purchase_grand_total: purchase_id?.grand_total ?? null,
                    purchase_paid_amount: purchase_id?.paid_amount ?? null,
                    purchase_current_dues: purchase_id?.current_dues ?? null,
                    products_id: purchase_id?.products_id?._id ?? null,
                    product_model: purchase_id?.products_id?.product_model ?? null,
                    product_name: purchase_id?.products_id?.product_name ?? null,
                    suppliers_id: purchase_id?.suppliers_id?._id ?? null,
                    supplier_name: purchase_id?.suppliers_id?.supplier_name ?? null
                }
            })

            if (response) {
                return {
                    success: response.length > 0 ? true : false,
                    message: response.length > 0 ? "Supplier Payment Fetched Success" : "Supplier Payment Not Found",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Supplier Payment ID');
            const response = await this.SupplierPaymentModel.findById(id)
                .populate({
                    path: 'purchase_id',
                    select: 'date_and_time_formatted quantity grand_total paid_amount current_dues products_id suppliers_id',
                    populate: [
                        { path: 'products_id', select: 'product_model product_name' },
                        { path: 'suppliers_id', select: 'supplier_name' }
                    ]
                }).lean();

            if (!response) throw new NotFoundException('Supplier Payment Not Found By ID')
            const { purchase_id, ...rest } = response as any;

            return {
                success: true,
                message: "Supplier Payment Fetched Success",
                payload: {
                    ...rest,
                    purchase_id: purchase_id?._id ?? null,
                    purchase_date: purchase_id?.date_and_time_formatted ?? null,
                    purchase_quantity: purchase_id?.quantity ?? null,
                    purchase_grand_total: purchase_id?.grand_total ?? null,
                    purchase_paid_amount: purchase_id?.paid_amount ?? null,
                    purchase_current_dues: purchase_id?.current_dues ?? null,
                    products_id: purchase_id?.products_id?._id ?? null,
                    product_model: purchase_id?.products_id?.product_model ?? null,
                    product_name: purchase_id?.products_id?.product_name ?? null,
                    suppliers_id: purchase_id?.suppliers_id?._id ?? null,
                    supplier_name: purchase_id?.suppliers_id?.supplier_name ?? null
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async update(id: string, payload: UpdateSupplierPaymentDto) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Supplier Payment ID');
            const findSupplierPaymentById = await this.SupplierPaymentModel.findById(id).lean();
            if (!findSupplierPaymentById) throw new NotFoundException('Supplier Payment Not Found By ID');
            if (String(findSupplierPaymentById.purchase_id) !== String(payload.purchases_id)) throw new ConflictException('Purchase Cannot Be Changed, Delete This Payment And Create A New One');

            const findPurchaseById = await this.PurchaseModel.findById(findSupplierPaymentById.purchase_id).lean();
            if (!findPurchaseById) throw new NotFoundException('Purchase Not Found By ID');

            const findSuppliersById = await this.SupplierModel.findById(findPurchaseById.suppliers_id).lean();
            if (!findSuppliersById) throw new NotFoundException('Suppliers Not Found By ID');
            if (findSuppliersById.status !== 'active') throw new ConflictException('Supplier Is Inactive, Activate It First');

            const response = await this.SupplierPaymentModel.db.transaction(async (session) => {
                const supplier_payment = await this.SupplierPaymentModel.findByIdAndUpdate(id, {
                    date_and_time: payload.date_and_time,
                    date_and_time_formatted: CreateFormattedDateWithTime(payload.date_and_time),
                    purchase_id: payload.purchases_id,
                    amount: payload.amount,
                    payment_method: payload.payment_method,
                    notes: payload.notes
                }, { new: true, runValidators: true, session }).lean();

                return supplier_payment
            })

            if (response) {
                return {
                    success: true,
                    message: "Supplier Payment Updated Success",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Supplier Payment ID');
            const findSupplierPaymentById = await this.SupplierPaymentModel.findById(id).lean();
            if (!findSupplierPaymentById) throw new NotFoundException('Supplier Payment Not Found By ID');

            const response = await this.SupplierPaymentModel.findByIdAndDelete(id).lean();

            if (response) {
                return {
                    success: true,
                    message: "Supplier Payment Removed Success"
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }
}
