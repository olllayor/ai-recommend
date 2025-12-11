product-schema:

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Model, Schema as Schemas } from 'mongoose';
import { ProductStatus } from '../shared/products.enum';
import slugify from 'slugify';
import { AppType } from '@shared/enum/app-type';
import { ObjectId } from 'bson';

export type ProductDocument = HydratedDocument<Product>;
@Schema({ timestamps: true })
export class Product {
	@Prop({ type: String, required: true })
	name: string;

	@Prop({ type: String, required: true })
	dbId: string;

	@Prop({ type: [String], required: true })
	categories: string[];

	@Prop({ type: [String], required: true })
	regions: string[];

	@Prop({ type: String, enum: AppType })
	type: string;

	@Prop({ type: [Number], required: true })
	quantityOfCategories: number[];

	@Prop(String)
	description: string;

	@Prop({ type: Number, required: true })
	cost: number;

	@Prop({ type: Boolean, default: false })
	isDiscount: boolean;

	@Prop(Number)
	discountCost: number;

	@Prop([String])
	files: string[];

	@Prop([String])
	smallFiles: string[];

	@Prop([String])
	hashtag: string[];

	@Prop({ type: [String], required: true })
	ancestorsOfCategories: string[];

	@Prop(Boolean)
	isDiscountByBuchet: boolean;

	@Prop(Number)
	discountPercentageByBuchet: number;

	@Prop(Number)
	discountCostByBuchet: number;

	@Prop(Number)
	currentCost: number;

	@Prop(String)
	rejectedComment: string;

	@Prop(String)
	component: string;

	@Prop(Boolean)
	isExpress: boolean;

	@Prop(Boolean)
	isCoupon: boolean;

	@Prop(Number)
	preparationTime: number;

	@Prop(Date)
	sellDate: Date;

	@Prop(Number)
	quantity: number;

	@Prop(ObjectId)
	variationId: ObjectId;

	@Prop(String)
	variationName: string;

	@Prop(Boolean)
	isVariation: boolean;

	@Prop(Boolean)
	isCustom: boolean;

	@Prop(Number)
	group: number;

	@Prop({ type: { nameUz: String, nameRu: String, description: String }, _id: false })
	gptResult: { nameUz: string; nameRu: string; description: string };

	@Prop({
		type: [{ attId: String, key: String, value: String, isHidden: Boolean, group: Number, priority: Number }],
		_id: false,
	})
	attributes: { attId: string; key: string; value: string; isHidden: boolean; group: number; priority: number }[];

	@Prop({
		type: [
			{ name: { uz: String, ru: String, en: String }, value: Schemas.Types.Mixed, type: String, dynamicId: String },
		],
		_id: false,
	})
	fields: [
		{ name: { uz: string; ru: string; en: string }; value: Schemas.Types.Mixed; type: string; dynamicId: string },
	];

	@Prop({ type: { type: String, default: 'Point' }, coordinates: [Number] })
	location: { type: string; coordinates: [number, number] };

	@Prop({ type: { service: String, cost: Number, bgColor: String, expiredAt: Date } })
	couponDetails: { service: string; cost: number; bgColor: string; expiredAt: Date };

	@Prop({
		type: {
			'1': { type: Number, default: 0 },
			'2': { type: Number, default: 0 },
			'3': { type: Number, default: 0 },
			'4': { type: Number, default: 0 },
			'5': { type: Number, default: 0 },
		},
		default: { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 },
		_id: false,
	})
	stars: { '1': number; '2': number; '3': number; '4': number; '5': number };

	@Prop(String)
	ICPSCode: string;

	@Prop(String)
	packageCode: string;

	@Prop({ type: Number, default: 0 })
	ratingScore: number;

	@Prop({ type: Number, default: 0 })
	commentsCount: number;

	@Prop({ type: Number, default: 0 })
	averageRating: number;

	@Prop({ type: { name: String, height: Number, width: Number }, _id: false })
	size: { name: string; height: number; width: number };

	@Prop({ type: Number, default: 0 })
	sold: number;

	@Prop({ type: Number, default: 0 })
	views: number;

	@Prop({ type: Number, default: 0 })
	searchCount: number;

	@Prop({ type: String, enum: ProductStatus, default: ProductStatus.INACTIVE })
	status: ProductStatus;

	@Prop({ type: Number, default: undefined })
	priority: Number;

	@Prop({ type: Boolean })
	isPremium: boolean;

	@Prop(Number)
	nightSort: number;

	@Prop(String)
	billzId: string;

	@Prop(String)
	slug: string;

	@Prop({ type: Boolean, default: false })
	isClosed: boolean;

	@Prop(Boolean)
	isHidden: boolean;

	@Prop(Number)
	sortingScore: number;

	@Prop({ type: Boolean, default: false })
	isDeleted: boolean;

	@Prop(Boolean)
	isAvailable: boolean;

	@Prop(Date)
	availableAt: Date;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.pre(['save', 'updateOne'], async function (next) {
	try {
		const stars = [this.stars[1], this.stars[2], this.stars[3], this.stars[4], this.stars[5]];

		const totalStars: any = stars.reduce((sum: number, value: number) => sum + value, 0);
		this.averageRating = totalStars * this.ratingScore + this.sold;

		let slug = this.name;

		for (const attribute of this.attributes) {
			slug += `-${attribute.key}-${attribute.value}`;
		}

		this.slug = slugify(slug, { lower: true });

		const ProductModel = this.constructor as Model<ProductDocument>;
		let product = await ProductModel.findOne({ slug: this.slug }).allowDiskUse(true);

		let count = 1;
		while (product && !product._id.equals(this._id)) {
			this.slug = `${slugify(slug, { lower: true })}-${count}`;
			count++;
			product = await ProductModel.findOne({ slug: this.slug }).allowDiskUse(true);
		}

		next();
	} catch (error) {}
});

ProductSchema.index({ slug: 1 }, { background: true, unique: true });
ProductSchema.index({ variationId: 1 }, { background: true, sparse: true });
ProductSchema.index({ isDeleted: 1, dbId: 1 }, { background: true, sparse: true });
ProductSchema.index({ billzId: 1 }, { background: true, unique: true, sparse: true });
ProductSchema.index({ 'attributes.key': 1, 'attributes.value': 1 }, { background: true, sparse: true });


---------------------------------------------------------------------------# Product Collections(example of one product)

{
  "_id": {
    "$oid": "64d5c64ad8649d0b346023fc"
  },
  "name": "Raffaello",
  "dbId": "647f03153f57ce74a56f0ebd",
  "categories": [
    "6478468ee7453dfb7e42fd6c",
    "640452632620f32267bd97a2",
    "6478455ee7453dfb7e42fd46"
  ],
  "regions": [
    "646f88b22718984636df5c9c"
  ],
  "quantityOfCategories": [
    8,
    3,
    1
  ],
  "description": "Композиция со сладким комплиментом 🥥",
  "cost": 350000,
  "files": [
    "2023/08/11/1691731530184-image_picker_B76249C5-B41E-44B4-8B61-1F614843951E-43710-000007E1721DFEA7.webp"
  ],
  "hashtag": [
    "64788662607e7f686210e5ad",
    "64788623607e7f686210e5aa",
    "647885a9607e7f686210e5a7",
    "6478853e607e7f686210e5a4"
  ],
  "ancestorsOfCategories": [
    "6478468ee7453dfb7e42fd6c",
    "640452632620f32267bd97a2",
    "6478455ee7453dfb7e42fd46"
  ],
  "isDiscount": false,
  "discountCost": 0,
  "preparationTime": 60,
  "sellDate": {
    "$date": "2023-08-26T23:59:59.000Z"
  },
  "stars": {
    "1": 0,
    "2": 0,
    "3": 0,
    "4": 0,
    "5": 0,
    "_id": {
      "$oid": "64d5c64ad8649d0b346023fb"
    }
  },
  "ratingScore": 0,
  "commentsCount": 0,
  "averageRating": 0,
  "sold": 0,
  "views": 0,
  "searchCount": 0,
  "status": "BLOCKED",
  "isDeleted": true,
  "createdAt": {
    "$date": "2023-08-11T05:25:30.424Z"
  },
  "updatedAt": {
    "$date": "2024-03-19T10:05:19.595Z"
  },
  "__v": 0,
  "smallFiles": [
    "2023/10/07/1696681511015-image_picker_B76249C5-B41E-44B4-8B61-1F614843951E-43710-000007E1721DFEA7.webp"
  ],
  "percentage": 0,
  "slug": "raffaello",
  "location": {
    "type": "Point",
    "coordinates": [
      69.34428102943694,
      41.32134128746361
    ]
  },
  "nightSort": 5,
  "type": "BUCHET",
  "ICPSCode": "00603002001000000",
  "isClosed": false,
  "currentCost": 350000,
  "packageCode": "1002356"
}

