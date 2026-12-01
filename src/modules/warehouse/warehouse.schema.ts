import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type WarehouseDocument = HydratedDocument<Warehouse>;

@Schema({ timestamps: true })
export class Warehouse {
    @Prop({ type: Date, default: Date.now })
    date_and_time: Date;

    @Prop({ type: String, default: null })
    date_and_time_formatted: string | null;

    @Prop({ type: String, required: true, trim: true, minLength: 2, maxLength: 50 })
    warehouse_name: string;

    @Prop({ type: String, required: true, trim: true, minLength: 2, maxLength: 100 })
    warehouse_address: string;

    @Prop({ type: String, required: true, trim: true, minLength: 2, maxLength: 20 })
    warehouse_owner_name: string;

    @Prop({ type: String, required: true, trim: true, minLength: 11, maxLength: 11 })
    warehouse_owner_phone: string;

    @Prop({ type: Number, min: 0, default: 0 })
    number_of_products: number; //auto-complete

    @Prop({ type: String, trim: true, minLength: 3, maxLength: 200, default: null, set: (value: string | null) => (value && value.trim() !== '' ? value : null) })
    notes: string | null;

    @Prop({ type: String, enum: ['active', 'inactive'], default: 'active' })
    status: 'active' | 'inactive';
}

export const WarehouseSchema = SchemaFactory.createForClass(Warehouse);