import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreatePagination, CreateSearchRegex, MongooseExceptionError } from '../../common/constants/inventory.constants.js';
import { CreateUnittypesDto, UnittypesQueryDto, UpdateUnittypesDto } from './unittypes.dto.js';
import { Products, ProductsDocument } from '../products/products.schema.js';
import { isObjectIdOrHexString, Model, QueryFilter } from 'mongoose';
import { Unittypes, UnittypesDocument } from './unittypes.schema.js';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class UnittypesService {
    constructor(
        @InjectModel(Unittypes.name) private readonly UnittypesModel: Model<UnittypesDocument>,
        @InjectModel(Products.name) private readonly ProductsModel: Model<ProductsDocument>
    ) { }

    async create(payload: CreateUnittypesDto) {
        try {
            const findUnittypesByName = await this.UnittypesModel.exists({ unittypes_name: { $regex: `^${CreateSearchRegex(payload.unittypes_name)}$`, $options: 'i' } });
            if (findUnittypesByName) throw new ConflictException('Unittypes Name Already Exists');

            const response = await this.UnittypesModel.create({
                unittypes_name: payload.unittypes_name
            });

            if (response) {
                return {
                    success: true,
                    message: "Unittypes Created Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            try { MongooseExceptionError(error) } catch (err) { if (err instanceof HttpException) throw err }
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async show(query: UnittypesQueryDto) {
        const { limit, page, search, status } = query;
        const filter: QueryFilter<UnittypesDocument> = {};

        try {
            if (search) { filter.$or = [{ unittypes_name: { $regex: CreateSearchRegex(search), $options: 'i' } }] }
            if (status && ["active", "inactive"].includes(status)) { filter.status = status };

            const [unittypes, count] = await Promise.all([
                this.UnittypesModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                this.UnittypesModel.countDocuments(filter)
            ]);

            const response = await Promise.all(unittypes.map(async (unit) => {
                const productCounts = await this.ProductsModel.countDocuments({ unittypes_id: String(unit._id) });
                return { ...unit, number_of_products: productCounts };
            }))

            if (response) {
                return {
                    success: response.length > 0 ? true : false,
                    message: response.length > 0 ? "Unittypes Fetched Success" : "Unittypes Not Found",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Unittypes ID');
            const unittypes = await this.UnittypesModel.findById(id).lean();
            if (!unittypes) throw new NotFoundException('Unittypes Not Found By ID')

            const productCounts = await this.ProductsModel.countDocuments({ unittypes_id: id });
            const response = { ...unittypes, number_of_products: productCounts };

            if (response) {
                return {
                    success: true,
                    message: "Unittypes Fetched Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async update(id: string, payload: UpdateUnittypesDto) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Unittypes ID');
            const [findUnittypesById, findUnittypesName] = await Promise.all([
                this.UnittypesModel.findById(id).lean(),
                this.UnittypesModel.exists({ unittypes_name: { $regex: `^${CreateSearchRegex(payload.unittypes_name)}$`, $options: 'i' }, _id: { $ne: id } }),
            ])

            if (!findUnittypesById) throw new NotFoundException('Unittypes Not Found By ID');
            if (findUnittypesName) throw new ConflictException('Unittypes Name Already Exists');

            const response = await this.UnittypesModel.findByIdAndUpdate(id, {
                unittypes_name: payload.unittypes_name,
                status: payload.status
            }, { new: true, runValidators: true });

            if (response) {
                return {
                    success: true,
                    message: "Unittypes Updated Success",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Unittypes ID');
            const [findUnittypesById, UnittypesHasProduct] = await Promise.all([
                this.UnittypesModel.findById(id).lean(),
                this.ProductsModel.exists({ unittypes_id: id })
            ]);

            if (!findUnittypesById) throw new NotFoundException('Unittypes Not Found By ID');
            if (UnittypesHasProduct) throw new ConflictException('Unittypes Has Product, Delete Or Move Them First');
            if (findUnittypesById.status === "active") throw new ForbiddenException('Cannot Delete Active Unittypes. Please Deactivate First.');

            const response = await this.UnittypesModel.findByIdAndDelete(id).lean();

            if (response) {
                return {
                    success: true,
                    message: "Unittypes Deleted Success"
                }
            }
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }
}
