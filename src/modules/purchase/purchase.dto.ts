import { Transform, Type } from 'class-transformer';
import { IsDateString, IsInt, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

export class PaginationDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page: number = 1;

    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
    limit: number = 10;
}

export class CreatePurchaseDto {
    @IsNotEmpty() @IsDateString()
    date_and_time: string;

    @IsMongoId() @IsNotEmpty()
    products_id: string;

    @IsMongoId() @IsNotEmpty()
    suppliers_id: string;

    @Type(() => Number) @IsInt() @Min(1)
    quantity: number;

    @Type(() => Number) @IsNotEmpty() @IsNumber({ maxDecimalPlaces: 2 }) @Min(1)
    price: number;

    @Type(() => Number) @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0)
    shipping_cost: number;

    @ValidateIf((value) => value.notes !== undefined && value.notes !== null && value.notes.trim() !== '')
    @IsOptional() @IsString() @MinLength(3) @MaxLength(200)
    notes: string;
}

export class UpdatePurchaseDto extends CreatePurchaseDto { }

export class PurchaseQueryDto extends PaginationDto {
    @Transform(({ value }) => (value === '' ? undefined : value))
    @IsOptional() @IsDateString()
    from_date: string;

    @Transform(({ value }) => (value === '' ? undefined : value))
    @IsOptional() @IsDateString()
    to_date: string;

    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsOptional() @IsString() @MaxLength(100)
    search: string;

    @Transform(({ value }) => (value === '' || value === null ? undefined : value))
    @IsOptional() @IsMongoId()
    products_id: string;

    @Transform(({ value }) => (value === '' || value === null ? undefined : value))
    @IsOptional() @IsMongoId()
    suppliers_id: string;
}