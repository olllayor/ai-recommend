Categories Schema:

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { AppType } from '@shared/enum/app-type';
import { HydratedDocument, Model } from 'mongoose';
import slugify from 'slugify';
import { CategoryDimensionalType } from '../shared/categories.enum';

export type CategoryDocument = HydratedDocument<Category>;

@Schema({ timestamps: true })
export class Category {
	@Prop(String)
	nameUz: string;

	@Prop(String)
	nameRu: string;

	@Prop(String)
	nameEn: string;

	@Prop({ type: { uz: String, ru: String, en: String } })
	description: {
		uz: string;
		ru: string;
		en: string;
	};

	@Prop({ type: String })
	parentId: string;

	@Prop({ type: [String], default: [] })
	ancestors: string[];

	@Prop({ type: String, enum: AppType })
	type: string;

	@Prop(String)
	icon: string;

	@Prop({ type: String })
	ICPSCode: string;

	@Prop({ type: String, default: '1002356' })
	packageCode: string;

	@Prop({ enum: CategoryDimensionalType })
	dimensionalType: CategoryDimensionalType;

	@Prop({ type: Boolean })
	isParent: boolean;

	@Prop({ type: Number, default: 0 })
	searchCount: number;

	@Prop({ type: Number, default: 0 })
	productCount: number;

	@Prop({ type: Number, default: 0 })
	priority: number;

	@Prop(String)
	bgColor: string;

	@Prop(String)
	slug: string;

	@Prop({ type: Boolean, default: false })
	isDeleted: boolean;
}

export const CategorySchema = SchemaFactory.createForClass(Category);

CategorySchema.pre('save', async function (next) {
	this.slug = slugify(this.nameRu, { lower: true });

	const ShopModel = this.constructor as Model<CategoryDocument>;
	let shop = await ShopModel.findOne({ slug: this.slug }).allowDiskUse(true);

	let count = 1;
	while (shop && !shop._id.equals(this._id)) {
		this.slug = `${slugify(this.nameRu, { lower: true })}-${count}`;
		count++;
		shop = await ShopModel.findOne({ slug: this.slug }).allowDiskUse(true);
	}
	next();
});

CategorySchema.index({ slug: 1 }, { background: true, unique: true });


Categories Collections 
{
  "_id": {
    "$oid": "640452632620f32267bd97a4"
  },
  "nameUz": "Matiola",
  "nameRu": "Маттиола",
  "nameEn": "Matiola",
  "ancestors": [
    "640452632620f32267bd97a1"
  ],
  "path": "/Matiola,Матьола,Mathiola",
  "icon": "2024/10/10/1728566414359-Pic (38).webp",
  "isDeleted": false,
  "createdAt": {
    "$date": "2023-03-05T08:27:15.585Z"
  },
  "updatedAt": {
    "$date": "2025-12-11T10:00:04.482Z"
  },
  "__v": 0,
  "searchCount": 17,
  "productCount": 0,
  "slug": "matola",
  "type": "BUCHET",
  "dimensionalType": "DATE",
  "ICPSCode": "00603002001000000",
  "parentId": "640452632620f32267bd97a1",
  "priority": 0,
  "packageCode": "1002356",
  "bgColor": "8b5cf6"
}