import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class PaginationDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page: number = 1;

    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
    limit: number = 10;
}

export class CreateStockAdjustmentDto {
    @IsOptional() @IsDateString()
    date_and_time: string;

    @IsMongoId() @IsNotEmpty()
    products_id: string;

    @Type(() => Number) @IsInt() @Min(1)
    quantity: number;

    @IsIn(['damaged', 'expired', 'lost', 'theft', 'found', 'correction', 'return', 'other'])
    reason_for_adjustment: 'damaged' | 'expired' | 'lost' | 'theft' | 'found' | 'correction' | 'return' | 'other';

    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsOptional() @IsString() @MinLength(3) @MaxLength(200)
    notes: string;
}

export class UpdateStockAdjustmentDto extends CreateStockAdjustmentDto { }

export class StockAdjustmentQueryDto extends PaginationDto {
    @Transform(({ value }) => (value === '' ? undefined : value))
    @IsOptional() @IsDateString()
    from_date: string;

    @Transform(({ value }) => (value === '' ? undefined : value))
    @IsOptional() @IsDateString()
    to_date: string;

    @Transform(({ value }) => (value === '' || value === null ? undefined : value))
    @IsOptional() @IsMongoId()
    products_id: string;

    @Transform(({ value }) => (value === '' || value === null ? undefined : value))
    @IsOptional() @IsIn(['damaged', 'expired', 'lost', 'theft', 'found', 'correction', 'return', 'other'])
    reason_for_adjustment: 'damaged' | 'expired' | 'lost' | 'theft' | 'found' | 'correction' | 'return' | 'other';
}
