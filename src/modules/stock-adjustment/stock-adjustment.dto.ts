import { Transform, Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, MinLength, Validate, ValidateIf, ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';
import { ADJUSTMENT_REASON_TYPES } from './stock-adjustment.schema.js';

@ValidatorConstraint({ name: 'reasonMatchesType', async: false })
class ReasonMatchesTypeConstraint implements ValidatorConstraintInterface {
    validate(reason: string, args: ValidationArguments) {
        const { adjustment_types } = args.object as { adjustment_types: 'increase' | 'decrease' };
        const allowedReasons: readonly string[] = ADJUSTMENT_REASON_TYPES[adjustment_types] ?? [];
        return allowedReasons.includes(reason);
    }

    defaultMessage(args: ValidationArguments) {
        const { adjustment_types } = args.object as { adjustment_types: 'increase' | 'decrease' };
        const allowedReasons = ADJUSTMENT_REASON_TYPES[adjustment_types] ?? [];
        return `"${args.value}" "${adjustment_types}" adjustment er jonno valid reason na. Allowed: ${allowedReasons.join(', ')}`;
    }
}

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

    @IsIn(['increase', 'decrease'])
    adjustment_types: 'increase' | 'decrease';

    @IsIn(['damaged', 'expired', 'lost', 'theft', 'found', 'correction', 'return', 'others'])
    @Validate(ReasonMatchesTypeConstraint)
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