import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreatePagination, CreateSearchRegex, MongooseExceptionError } from '../../common/constants/inventory.constants.js';
import { CreateWarehouseDto, UpdateWarehouseDto, WarehouseQueryDto } from './warehouse.dto.js';
import { isObjectIdOrHexString, Model, QueryFilter } from 'mongoose';
import { Warehouse, WarehouseDocument } from './warehouse.schema.js';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class WarehouseService {
    constructor(
        @InjectModel(Warehouse.name) private readonly WarehouseModel: Model<WarehouseDocument>
    ) { }

    async create(payload: CreateWarehouseDto) {
        try {
            const [findManagerByPhone] = await Promise.all([
                this.WarehouseModel.exists({ manager_phone: { $regex: `^${CreateSearchRegex(payload.manager_phone)}$`, $options: 'i' } }),
            ])

            if (findManagerByPhone) throw new ConflictException('Manager Phone Already Exists');

            const response = await this.WarehouseModel.create({
                warehouse_name: payload.warehouse_name,
                warehouse_address: payload.warehouse_address,
                manager_name: payload.manager_name,
                manager_phone: payload.manager_phone,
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

            const [response, count] = await Promise.all([
                this.WarehouseModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                this.WarehouseModel.countDocuments(filter)
            ]);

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
            const response = await this.WarehouseModel.findById(id).lean();
            if (!response) throw new NotFoundException('Warehouse Not Found By ID')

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
                this.WarehouseModel.exists({ manager_phone: { $regex: `^${CreateSearchRegex(payload.manager_phone)}$`, $options: 'i' }, _id: { $ne: id } }),
            ])

            if (!findWarehouseById) throw new NotFoundException('Warehouse Not Found By ID');
            if (findManagerByPhone) throw new ConflictException('Manager Phone Already Exists');

            const response = await this.WarehouseModel.findByIdAndUpdate(id, {
                warehouse_name: payload.warehouse_name,
                warehouse_address: payload.warehouse_address,
                manager_name: payload.manager_name,
                manager_phone: payload.manager_phone,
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
