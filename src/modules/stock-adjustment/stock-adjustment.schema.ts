import { HydratedDocument, Types } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
export type StockAdjustmentDocument = HydratedDocument<StockAdjustment>;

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

    @Prop({ type: String, required: true, enum: ['damaged', 'expired', 'lost', 'theft', 'found', 'correction', 'return', 'others'] })
    adjustment_reason: 'damaged' | 'expired' | 'lost' | 'theft' | 'found' | 'correction' | 'return' | 'others';

    @Prop({ type: String, trim: true, minLength: 3, maxLength: 200, default: null, set: (value: string | null) => (value && value.trim() !== '' ? value : null) })
    notes: string | null;
}

export const StockAdjustmentSchema = SchemaFactory.createForClass(StockAdjustment);