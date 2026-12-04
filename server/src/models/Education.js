import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    institution: { type: String, required: true, trim: true },
    degree: { type: String, required: true, trim: true },
    field: { type: String, trim: true, default: '' },
    startDate: { type: String, trim: true, default: '' },
    endDate: { type: String, trim: true, default: '' },
    grade: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

const Education = mongoose.model('Education', educationSchema);
export default Education;
