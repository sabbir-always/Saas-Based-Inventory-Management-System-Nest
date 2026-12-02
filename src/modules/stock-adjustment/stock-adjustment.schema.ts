import { HydratedDocument, Types } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
export type StockAdjustmentDocument = HydratedDocument<StockAdjustment>;

export const ADJUSTMENT_REASON_TYPES = {
    increase: ['found', 'correction', 'return', 'others'],
    decrease: ['damaged', 'expired', 'lost', 'theft', 'correction', 'others'],
} as const;

@Schema({ timestamps: true })
export class StockAdjustment {
    @Prop({ type: Date, default: Date.now })
    date_and_time: Date;

    @Prop({ type: String, default: null })
    date_and_time_formatted: string | null;

    @Prop({ type: Types.ObjectId, ref: 'Products', required: true })
    products_id: Types.ObjectId;

    @Prop({ type: Number, required: true, min: 1 })
    quantity: number;

    @Prop({ type: String, required: true, enum: ['increase', 'decrease'] })
    adjustment_types: 'increase' | 'decrease';

    @Prop({
        type: String,
        required: true,
        enum: ['damaged', 'expired', 'lost', 'theft', 'found', 'correction', 'return', 'others'],
        validate: {
            validator: function (this: StockAdjustmentDocument, value: string) {
                const allowedReasons: readonly string[] = ADJUSTMENT_REASON_TYPES[this.adjustment_types] ?? [];
                return allowedReasons.includes(value);
            },
            message: (props: any) => `"${props.value}" ei adjustment type er jonno valid reason na`,
        },
    })
    adjustment_reason: 'damaged' | 'expired' | 'lost' | 'theft' | 'found' | 'correction' | 'return' | 'others';

    @Prop({ type: String, trim: true, minLength: 3, maxLength: 200, default: null, set: (value: string | null) => (value && value.trim() !== '' ? value : null) })
    notes: string | null;
}

export const StockAdjustmentSchema = SchemaFactory.createForClass(StockAdjustment);