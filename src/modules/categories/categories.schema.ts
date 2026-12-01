import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
export type CategoriesDocument = HydratedDocument<Categories>;

@Schema({ timestamps: true })
export class Categories {
    @Prop({ type: String, required: true, trim: true, minLength: 3, maxLength: 30 })
    categories_name: string;

    @Prop({ type: String, enum: ['active', 'inactive'], default: 'active' })
    status: 'active' | 'inactive';
}

export const CategoriesSchema = SchemaFactory.createForClass(Categories);