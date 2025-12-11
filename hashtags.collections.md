hashtags schema:
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Model } from 'mongoose';
import slugify from 'slugify';

export type HashtagDocument = HydratedDocument<Hashtag>;

@Schema({ timestamps: true })
export class Hashtag {
	@Prop(String)
	nameUz: string;

	@Prop(String)
	nameRu: string;

	@Prop(String)
	nameEn: string;

	@Prop({ type: Number, default: 0 })
	productCount: number;

	@Prop(String)
	image: string;

	@Prop(String)
	imageUz: string;

	@Prop(String)
	imageRu: string;

	@Prop({ type: Number, default: 0 })
	searchCount: number;

	@Prop({ type: Number, default: 0 })
	priority: number;

	@Prop(String)
	slug: string;

	@Prop({ type: Boolean, default: false })
	isDeleted: boolean;
}

export const HashtagSchema = SchemaFactory.createForClass(Hashtag);

HashtagSchema.pre('save', async function (next) {
	this.slug = slugify(this.nameRu, { lower: true });

	const HashtagModel = this.constructor as Model<HashtagDocument>;
	let shop = await HashtagModel.findOne({ slug: this.slug }).allowDiskUse(true);

	let count = 1;
	while (shop && !shop._id.equals(this._id)) {
		this.slug = `${slugify(this.nameRu, { lower: true })}-${count}`;
		count++;
		shop = await HashtagModel.findOne({ slug: this.slug }).allowDiskUse(true);
	}
	next();
});

HashtagSchema.index({ slug: 1 }, { background: true, unique: true });



hashtags Collections:

{
  "_id": {
    "$oid": "647885a9607e7f686210e5a7"
  },
  "nameUz": "Hamyonbop",
  "nameRu": "Бюджетные",
  "nameEn": "Budget",
  "productCount": 193,
  "image": "2025/06/26/1750921166932-Image scooter-4x.webp",
  "imageUz": "2025/06/26/1750921166932-Image scooter-4x.webp",
  "imageRu": "2025/06/26/1750921166932-Image scooter-4x.webp",
  "searchCount": 54,
  "isDeleted": false,
  "createdAt": {
    "$date": "2023-06-01T11:48:57.797Z"
  },
  "updatedAt": {
    "$date": "2025-12-11T10:00:04.429Z"
  },
  "__v": 0,
  "slug": "byudzhetnye",
  "priority": 9
}