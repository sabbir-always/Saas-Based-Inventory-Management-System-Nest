import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

export class PaginationDto {
    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page: number = 1;

    @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
    limit: number = 10;
}

export class CreateStockAdjustmentDto {
    @IsNotEmpty() @IsDateString()
    date_and_time: string;

    @IsMongoId() @IsNotEmpty()
    products_id: string;

    @Type(() => Number) @IsInt() @Min(1)
    quantity: number;

    @IsIn(['damaged', 'expired', 'lost', 'theft', 'found', 'correction', 'return', 'others'])
    adjustment_reason: 'damaged' | 'expired' | 'lost' | 'theft' | 'found' | 'correction' | 'return' | 'others';

    @ValidateIf((value) => value.notes !== undefined && value.notes !== null && value.notes.trim() !== '')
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
    @IsOptional() @IsIn(['damaged', 'expired', 'lost', 'theft', 'found', 'correction', 'return', 'others'])
    adjustment_reason: 'damaged' | 'expired' | 'lost' | 'theft' | 'found' | 'correction' | 'return' | 'others';
}
