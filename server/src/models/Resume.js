import mongoose from 'mongoose';

const fontStyleSchema = new mongoose.Schema(
  {
    family: { type: String, default: 'Inter' },
    size: { type: Number, default: 10 },
    weight: { type: String, default: '400' },
  },
  { _id: false }
);

const sectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'header',
        'summary',
        'skills',
        'projects',
        'experience',
        'education',
        'collection',
        'custom',
      ],
      required: true,
    },
    collectionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collection',
      default: null,
    },
    title: { type: String, required: true, trim: true },
    visible: { type: Boolean, default: true },
    order: { type: Number, required: true },
    config: {
      skillGroupIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SkillGroup' }],
      skillDisplayMode: { type: String, enum: ['grouped', 'single'], default: 'grouped' },
      hiddenSkillIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Skill' }],
      summaryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Summary', default: null },
      projectIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Project' }],
      experienceIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Experience' }],
      educationIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Education' }],
      itemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CollectionItem' }],
      hiddenDetailsIds: [{ type: String }],
      visibleFields: {
        email: { type: Boolean, default: true },
        phone: { type: Boolean, default: true },
        location: { type: Boolean, default: true },
        linkedin: { type: Boolean, default: true },
        github: { type: Boolean, default: true },
        portfolio: { type: Boolean, default: true },
      },
      summaryOverride: { type: String, default: '' },
      content: { type: String, default: '' },
    },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: 'Untitled Resume',
    },
    templateId: {
      type: String,
      enum: ['classic', 'modern'],
      default: 'classic',
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    sections: [sectionSchema],
    theme: {
      pageSize: { type: String, default: 'A4' },
      margins: {
        top: { type: Number, default: 14 },
        right: { type: Number, default: 16 },
        bottom: { type: Number, default: 14 },
        left: { type: Number, default: 16 },
      },
      accentColor: { type: String, default: '#1e293b' },
      fonts: {
        name: {
          type: fontStyleSchema,
          default: () => ({ family: 'Inter', size: 22, weight: '700' }),
        },
        sectionHeading: {
          type: fontStyleSchema,
          default: () => ({ family: 'Inter', size: 12, weight: '700' }),
        },
        subHeading: {
          type: fontStyleSchema,
          default: () => ({ family: 'Inter', size: 10.5, weight: '600' }),
        },
        body: {
          type: fontStyleSchema,
          default: () => ({ family: 'Inter', size: 9.5, weight: '400' }),
        },
        small: {
          type: fontStyleSchema,
          default: () => ({ family: 'Inter', size: 8.5, weight: '400' }),
        },
      },
      lineHeight: { type: Number, default: 1.35 },
      sectionSpacing: { type: Number, default: 12 },
    },
  },
  { timestamps: true }
);

const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;
