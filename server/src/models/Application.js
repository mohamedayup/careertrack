
const mongoose = require('mongoose');

const STATUSES = [
  'Applied',
  'Interview',
  'Assessment',
  'Offer',
  'Rejected',
  'Withdrawn',
];

const JOB_TYPES = [
  'Full-time',
  'Part-time',
  'Internship',
  'Contract',
  'Freelance',
];

// Each activity event belongs to its parent Application document.
const activitySchema = new mongoose.Schema({
  eventType: {
    type: String,
    enum: [
      'created',
      'status_changed',
      'details_updated',
      'replaced',
    ],
    required: true,
  },
  message: {
    type: String,
    required: true,
    maxlength: 250,
  },
  fromStatus: {
    type: String,
    enum: STATUSES,
    default: undefined,
  },
  toStatus: {
    type: String,
    enum: STATUSES,
    default: undefined,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const applicationSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      minlength: [1, 'Company name cannot be empty'],
      maxlength: [200, 'Company name must be at most 200 characters'],
    },

    jobTitle: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
      minlength: [1, 'Job title cannot be empty'],
      maxlength: [200, 'Job title must be at most 200 characters'],
    },

    location: {
      type: String,
      trim: true,
      maxlength: [200, 'Location must be at most 200 characters'],
      default: undefined,
    },

    jobType: {
      type: String,
      enum: {
        values: JOB_TYPES,
        message: '`{VALUE}` is not a valid job type',
      },
      default: undefined,
    },

    jobUrl: {
      type: String,
      trim: true,
      validate: {
        validator(value) {
          if (value === undefined || value === null || value === '') {
            return true;
          }

          try {
            const url = new URL(value);
            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'jobUrl must be a valid http(s) URL',
      },
      default: undefined,
    },

    salary: {
      type: String,
      trim: true,
      maxlength: [100, 'Salary must be at most 100 characters'],
      default: undefined,
    },

    appliedDate: {
      type: Date,
      required: [true, 'Applied date is required'],
      default: Date.now,
    },

    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: '`{VALUE}` is not a valid status',
      },
      default: 'Applied',
    },

    notes: {
      type: String,
      trim: true,
      maxlength: [5000, 'Notes must be at most 5000 characters'],
      default: undefined,
    },

    interviewDate: {
      type: Date,
      default: undefined,
    },

    // Server-generated history. Never accept this from client requests.
    activity: {
      type: [activitySchema],
      default: [],
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      immutable: true,
    },
  },
  { timestamps: true }
);

// Owner-scoped listing, sorting, filtering, and stats.
applicationSchema.index({ userId: 1 });
applicationSchema.index({ userId: 1, appliedDate: -1 });
applicationSchema.index({ userId: 1, status: 1 });

const Application =
  mongoose.models.Application ||
  mongoose.model('Application', applicationSchema);

Application.STATUSES = STATUSES;
Application.JOB_TYPES = JOB_TYPES;

module.exports = Application;
