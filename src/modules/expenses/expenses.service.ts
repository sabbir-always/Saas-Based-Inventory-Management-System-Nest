import { CreateFormattedDateWithTime, CreatePagination, CreateSearchRegex, MongooseExceptionError } from '../../common/helpers/common.helper.js';
import { BadRequestException, HttpException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { Expenses, ExpensesDocument } from './expenses.schema.js';
import { CreateExpensesDto, ExpensesQueryDto, UpdateExpensesDto } from './expenses.dto.js';
import { InjectModel } from '@nestjs/mongoose';
import { isObjectIdOrHexString, Model } from 'mongoose';
import { QueryFilter } from 'mongoose';

@Injectable()
export class ExpensesService {
    constructor(
        @InjectModel(Expenses.name) private readonly ExpensesModel: Model<ExpensesDocument>
    ) { }

    async create(payload: CreateExpensesDto) {
        try {
            const response = await this.ExpensesModel.create({
                date_and_time: payload.date_and_time,
                date_and_time_formatted: CreateFormattedDateWithTime(payload.date_and_time),
                expense_name: payload.expense_name,
                amount: payload.amount,
                expense_method: payload.expense_method,
                notes: payload.notes
            });

            if (response) {
                return {
                    success: true,
                    message: "Categories Created Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            try { MongooseExceptionError(error) } catch (err) { if (err instanceof HttpException) throw err }
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async show(query: ExpensesQueryDto) {
        const { limit, page, from_date, to_date, search, expense_method } = query;
        const filter: QueryFilter<ExpensesDocument> = {};

        try {
            if (search) { filter.$or = [{ expense_name: { $regex: CreateSearchRegex(search), $options: 'i' } }] }
            if (expense_method && ['cash', 'bkash', 'nagad', 'bank', 'cheque', 'others'].includes(expense_method)) { filter.expense_method = expense_method };

            if (from_date || to_date) {
                const dateFilter: Record<string, Date> = {};
                if (from_date) dateFilter.$gte = new Date(from_date);
                if (to_date) dateFilter.$lte = new Date(to_date);
                filter.date_and_time = dateFilter;
            }

            const [response, count] = await Promise.all([
                this.ExpensesModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
                this.ExpensesModel.countDocuments(filter)
            ]);

            if (response) {
                return {
                    success: response.length > 0 ? true : false,
                    message: response.length > 0 ? "Expense Fetched Success" : "Expense Not Found",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Expense ID');
            const response = await this.ExpensesModel.findById(id).lean();
            if (!response) throw new NotFoundException('Expense Not Found By ID')

            if (response) {
                return {
                    success: true,
                    message: "Expense Fetched Success",
                    payload: response
                }
            }

        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }

    async update(id: string, payload: UpdateExpensesDto) {
        try {
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Expense ID');
            const findExpenseById = await this.ExpensesModel.findById(id).lean();
            if (!findExpenseById) throw new NotFoundException('Expense Not Found By ID');

            const response = await this.ExpensesModel.findByIdAndUpdate(id, {
                date_and_time: payload.date_and_time,
                date_and_time_formatted: CreateFormattedDateWithTime(payload.date_and_time),
                expense_name: payload.expense_name,
                amount: payload.amount,
                expense_method: payload.expense_method,
                notes: payload.notes
            }, { new: true, runValidators: true });

            if (response) {
                return {
                    success: true,
                    message: "Expense Updated Success",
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
            if (!isObjectIdOrHexString(id)) throw new BadRequestException('Invalid Expense ID');
            const findExpenseById = await this.ExpensesModel.findById(id).lean();
            if (!findExpenseById) throw new NotFoundException('Expense Not Found By ID');
            const response = await this.ExpensesModel.findByIdAndDelete(id).lean();

            if (response) {
                return {
                    success: true,
                    message: "Expense Deleted Success"
                }
            }
        } catch (error: any) {
            if (error instanceof HttpException) throw error;
            throw new InternalServerErrorException(error.message ?? "Internal Server Error");
        }
    }
}
