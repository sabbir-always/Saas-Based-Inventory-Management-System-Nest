import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { CreatePagination, CreateSearchRegex, MongooseExceptionError } from '../../common/constants/inventory.constants.js';
import { BrandsQueryDto, CreateBrandsDto, UpdateBrandsDto } from './brands.dto.js';
import { Products, ProductsDocument } from '../products/products.schema.js';
import { isObjectIdOrHexString, Model, QueryFilter } from 'mongoose';
import { Brands, BrandsDocument } from './brands.schema.js';
import { InjectModel } from '@nestjs/mongoose';

@Injectable()
export class BrandsService {
    constructor(
        @InjectModel(Brands.name) private readonly BrandsModel: Model<BrandsDocument>,
        @InjectModel(Products.name) private readonly ProductsModel: Model<ProductsDocument>
    ) { }

    async create(payload: CreateBrandsDto) {
        try {
            const findBrandsByName = await this.BrandsModel.exists({ brands_name: { $regex: `^${CreateSearchRegex(payload.brands_name)}$`, $options: 'i' } });
            if (findBrandsByName) throw new ConflictException('Brands Name Already Exists');

            const response = await this.BrandsModel.create({
                brands_name: payload.brands_name
            });

            if (response) {
                return {
                    success: true,
                    message: "Brands Created Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            try { MongooseExceptionError(error) } catch (err) { if (err instanceof HttpException) throw err }
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async show(query: BrandsQueryDto) {
        const { limit, page, search, status } = query;
        const filter: QueryFilter<BrandsDocument> = {};

        try {
            if (search) { filter.$or = [{ brands_name: { $regex: CreateSearchRegex(search), $options: 'i' } }] }
            if (status && ["active", "inactive"].includes(status)) { filter.status = status };

            const [brands, count] = await Promise.all([
                this.BrandsModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                this.BrandsModel.countDocuments(filter)
            ]);

            const response = await Promise.all(brands.map(async (brand) => {
                const productCounts = await this.ProductsModel.countDocuments({ brands_id: String(brand._id) });
                return { ...brand, number_of_products: productCounts };
            }))

            if (response) {
                return {
                    success: response.length > 0 ? true : false,
                    message: response.length > 0 ? "Brands Fetched Success" : "Brands Not Found",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Brands ID');
            const brands = await this.BrandsModel.findById(id).lean();
            if (!brands) throw new NotFoundException('Brands Not Found By ID')

            const productCounts = await this.ProductsModel.countDocuments({ brands_id: id });
            const response = { ...brands, number_of_products: productCounts };

            if (response) {
                return {
                    success: true,
                    message: "Brands Fetched Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async update(id: string, payload: UpdateBrandsDto) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Brands ID');
            const [findBrandsById, findBrandsName] = await Promise.all([
                this.BrandsModel.findById(id).lean(),
                this.BrandsModel.exists({ brands_name: { $regex: `^${CreateSearchRegex(payload.brands_name)}$`, $options: 'i' }, _id: { $ne: id } }),
            ])

            if (!findBrandsById) throw new NotFoundException('Brands Not Found By ID');
            if (findBrandsName) throw new ConflictException('Brands Name Already Exists');

            const response = await this.BrandsModel.findByIdAndUpdate(id, {
                brands_name: payload.brands_name,
                status: payload.status
            }, { new: true, runValidators: true });

            if (response) {
                return {
                    success: true,
                    message: "Brands Updated Success",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Brands ID');
            const [findBrandsById, BrandsHasProduct] = await Promise.all([
                this.BrandsModel.findById(id).lean(),
                this.ProductsModel.exists({ brands_id: id })
            ]);

            if (!findBrandsById) throw new NotFoundException('Brands Not Found By ID');
            if (BrandsHasProduct) throw new ConflictException('Brands Has Product, Delete Or Move Them First');
            if (findBrandsById.status === "active") throw new ForbiddenException('Cannot Delete Active Brands. Please Deactivate First.');

            const response = await this.BrandsModel.findByIdAndDelete(id).lean();

            if (response) {
                return {
                    success: true,
                    message: "Brands Deleted Success"
                }
            }
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }
}
