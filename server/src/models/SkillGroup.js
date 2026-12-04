import mongoose from 'mongoose';

const skillGroupSchema = new mongoose.Schema(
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
    },
    skillIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Skill',
      },
    ],
  },
  { timestamps: true }
);

const SkillGroup = mongoose.model('SkillGroup', skillGroupSchema);
export default SkillGroup;
