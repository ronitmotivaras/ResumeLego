import mongoose from 'mongoose';

const collectionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
    },
    templateType: {
      type: String,
      enum: [
        'skills',
        'projects',
        'experience',
        'education',
        'summary',
        'entries',
        'simple',
      ],
      default: 'entries',
    },
    isStarter: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const Collection = mongoose.model('Collection', collectionSchema);
export default Collection;
