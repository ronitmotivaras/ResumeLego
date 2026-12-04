import mongoose from 'mongoose';

const collectionItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collection',
      required: true,
      index: true,
    },
    title: { type: String, trim: true, default: '' },
    subtitle: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    link: { type: String, trim: true, default: '' },
    bullets: [{ type: String, trim: true }],
    text: { type: String, trim: true, default: '' },
    date: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

const CollectionItem = mongoose.model('CollectionItem', collectionItemSchema);
export default CollectionItem;
