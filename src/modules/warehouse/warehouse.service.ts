import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreateFormattedDateOnly, CreatePagination, CreateSearchRegex, MongooseExceptionError } from '../../common/constants/inventory.constants.js';
import { CreateWarehouseDto, UpdateWarehouseDto, WarehouseQueryDto } from './warehouse.dto.js';
import { Suppliers, SuppliersDocument } from '../suppliers/suppliers.schema.js';
import { isObjectIdOrHexString, Model, QueryFilter } from 'mongoose';
import { Warehouse, WarehouseDocument } from './warehouse.schema.js';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class WarehouseService {
    constructor(
        @InjectModel(Warehouse.name) private readonly WarehouseModel: Model<WarehouseDocument>,
        @InjectModel(Suppliers.name) private readonly SuppliersModel: Model<SuppliersDocument>
    ) { }

    async create(payload: CreateWarehouseDto) {
        try {
            const [findManagerByPhone] = await Promise.all([
                this.WarehouseModel.exists({ warehouse_owner_phone: { $regex: `^${CreateSearchRegex(payload.warehouse_owner_phone)}$`, $options: 'i' } }),
            ])

            if (findManagerByPhone) throw new ConflictException('Manager Phone Already Exists');

            const response = await this.WarehouseModel.create({
                date_and_time: payload.date_and_time,
                date_and_time_formatted: CreateFormattedDateOnly(payload.date_and_time),
                warehouse_name: payload.warehouse_name,
                warehouse_address: payload.warehouse_address,
                warehouse_owner_name: payload.warehouse_owner_name,
                warehouse_owner_phone: payload.warehouse_owner_phone,
                notes: payload.notes
            });

            if (response) {
                return {
                    success: true,
                    message: "Warehouse Created Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            try { MongooseExceptionError(error) } catch (err) { if (err instanceof HttpException) throw err }
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async show(query: WarehouseQueryDto) {
        const { limit, page, search, status } = query;
        const filter: QueryFilter<WarehouseDocument> = {};

        try {
            if (search) { filter.$or = [{ warehouse_name: { $regex: CreateSearchRegex(search), $options: 'i' } }] }
            if (status && ["active", "inactive"].includes(status)) { filter.status = status };

            const [warehouses, count] = await Promise.all([
                this.WarehouseModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                this.WarehouseModel.countDocuments(filter)
            ]);

            const response = await Promise.all(warehouses.map(async (warehouse) => {
                const supplier = await this.SuppliersModel.countDocuments({ warehouse_id: String(warehouse._id) });
                return { ...warehouse, number_of_supplier: supplier };
            }))

            if (response) {
                return {
                    success: response.length > 0 ? true : false,
                    message: response.length > 0 ? "Warehouse Fetched Success" : "Warehouse Not Found",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Supplier ID');
            const warehouse = await this.WarehouseModel.findById(id).lean();
            if (!warehouse) throw new NotFoundException('Warehouse Not Found By ID')

            const supplier = await this.SuppliersModel.countDocuments({ warehouse_id: id });
            const response = { ...warehouse, number_of_supplier: supplier };

            if (response) {
                return {
                    success: true,
                    message: "Warehouse Fetched Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async update(id: string, payload: UpdateWarehouseDto) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Warehouse ID');
            const [findWarehouseById, findManagerByPhone] = await Promise.all([
                this.WarehouseModel.findById(id).lean(),
                this.WarehouseModel.exists({ warehouse_owner_phone: { $regex: `^${CreateSearchRegex(payload.warehouse_owner_phone)}$`, $options: 'i' }, _id: { $ne: id } }),
            ])

            if (!findWarehouseById) throw new NotFoundException('Warehouse Not Found By ID');
            if (findManagerByPhone) throw new ConflictException('Manager Phone Already Exists');

            const response = await this.WarehouseModel.findByIdAndUpdate(id, {
                date_and_time: payload.date_and_time,
                date_and_time_formatted: CreateFormattedDateOnly(payload.date_and_time),
                warehouse_name: payload.warehouse_name,
                warehouse_address: payload.warehouse_address,
                warehouse_owner_name: payload.warehouse_owner_name,
                warehouse_owner_phone: payload.warehouse_owner_phone,
                notes: payload.notes,
                status: payload.status
            }, { new: true, runValidators: true });

            if (response) {
                return {
                    success: true,
                    message: "Warehouse Updated Success",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Customer ID');
            const [findWarehouseById] = await Promise.all([
                this.WarehouseModel.findById(id).lean()
            ]);

            if (!findWarehouseById) throw new NotFoundException('Warehouse Not Found By ID');
            if (findWarehouseById.status === "active") throw new ForbiddenException('Cannot Delete Active Customer. Please Deactivate First.');

            const response = await this.WarehouseModel.findByIdAndDelete(id).lean();

            if (response) {
                return {
                    success: true,
                    message: "Customers Deleted Success"
                }
            }
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }
}
