import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type BrandsDocument = HydratedDocument<Brands>;

@Schema({ timestamps: true })
export class Brands {
    @Prop({ type: String, required: true, trim: true, minLength: 2, maxLength: 20 })
    brands_name: string;

    @Prop({ type: Number, min: 0, default: 0 })
    number_of_products: number; //auto-complete

    @Prop({ type: String, enum: ['active', 'inactive'], default: 'active' })
    status: 'active' | 'inactive';
}

export const BrandsSchema = SchemaFactory.createForClass(Brands);